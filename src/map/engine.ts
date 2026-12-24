import * as THREE from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { byId, campuses, type CampusId, type Point } from './campus'
import { edgeDistance, loadMap } from './geo'
import { buildWorld, type World } from './world'

export interface EngineEvents { onSelect: (id: string | null) => void; onNear: (id: string | null) => void; onHeading: (degrees: number) => void }
interface Pose { position: THREE.Vector3; target: THREE.Vector3 }
const EYE = 1.7
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 화면이 바뀔 때만 그린다. 가만히 두면 GPU를 쓰지 않는다. */
export class Engine {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 1, 4000)
  private readonly controls: MapControls
  private readonly sun = new THREE.DirectionalLight('#ffefd2', 2.6)
  private readonly labels = new Map<string, HTMLButtonElement>()
  private readonly light = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4
  private readonly observer: ResizeObserver
  private readonly abort = new AbortController()
  private world: World | null = null
  private campus: CampusId = 'human'
  private ticket = 0
  private frame = 0
  private last = 0
  private dirty = true
  private flight: { from: Pose; to: Pose; start: number; duration: number } | null = null
  private selected: string | null = null
  private walking = false
  private yaw = 0
  private pitch = 0
  private near: string | null = null
  private readonly keys = new Set<string>()
  private stick: Point = [0, 0]
  private spin = false
  private inset = { left: 0, bottom: 0 }

  constructor(private readonly host: HTMLElement, private readonly layer: HTMLElement, private readonly events: EngineEvents) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.light ? 1.5 : 2))
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.02
    host.append(this.renderer.domElement)
    this.scene.background = new THREE.Color('#dcebf3'); this.scene.fog = new THREE.Fog('#dcebf3', 700, 1900)
    this.scene.add(new THREE.HemisphereLight('#e6f1ff', '#9c9a80', 1.55), this.sun, this.sun.target)
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.light ? 2048 : 4096); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .8
    this.controls = new MapControls(this.camera, this.renderer.domElement)
    Object.assign(this.controls, { enableDamping: !reduced(), dampingFactor: .12, minDistance: 45, maxDistance: 1100, maxPolarAngle: 1.45, zoomToCursor: true })
    this.controls.addEventListener('change', () => { this.dirty = true })
    this.controls.addEventListener('start', () => { this.flight = null; this.spin = false })
    this.listen()
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(host); this.resize()
    this.frame = requestAnimationFrame(this.tick)
  }

  async load(campus: CampusId) {
    const ticket = ++this.ticket, data = await loadMap(campus)
    if (ticket !== this.ticket) return false
    this.clear(); this.campus = campus
    const world = this.world = buildWorld(campus, data, this.light)
    this.scene.add(world.scene)
    const [x0, z0, x1, z1] = data.box, x = (x0 + x1) / 2, z = (z0 + z1) / 2, half = (x1 - x0) / 2 * .8, y = world.ground.at(x, z)
    this.sun.target.position.set(x, y, z); this.sun.position.set(x - 420, y + 620, z + 380)
    Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 50, far: 1900 }); this.sun.shadow.camera.updateProjectionMatrix()
    for (const [id, model] of world.models) {
      const label = document.createElement('button'); label.type = 'button'; label.className = 'map-label'; label.textContent = model.place.name; label.tabIndex = -1
      label.addEventListener('click', () => this.events.onSelect(id)); this.layer.append(label); this.labels.set(id, label)
    }
    this.home(true); this.shadows(); return true
  }
  private clear() {
    this.labels.forEach(label => label.remove()); this.labels.clear(); this.selected = null
    if (this.world) { this.scene.remove(this.world.scene); this.world.dispose(); this.world = null }
  }
  private shadows() { this.renderer.shadowMap.needsUpdate = true; this.dirty = true }

  /** 정보창이 가리는 만큼 화면 중심을 옮긴다. */
  setInset(left: number, bottom: number) { this.inset = { left, bottom }; this.resize() }
  home(instant = false) {
    const { at, distance, heading, tilt } = campuses[this.campus].view
    this.fly(this.pose(at, this.camera.aspect < 1 ? distance * 1.8 : distance, heading, tilt), instant)
  }
  private pose(at: Point, distance: number, heading: number, tilt: number, lift = 8): Pose {
    const target = new THREE.Vector3(at[0], (this.world?.ground.at(...at) ?? 0) + lift, at[1]), h = heading * Math.PI / 180, t = tilt * Math.PI / 180
    return { target, position: new THREE.Vector3(Math.sin(h) * Math.cos(t), Math.sin(t), Math.cos(h) * Math.cos(t)).multiplyScalar(distance).add(target) }
  }
  private fly(to: Pose, instant = false) {
    if (instant || reduced()) { this.flight = null; this.camera.position.copy(to.position); this.controls.target.copy(to.target); this.controls.update(); this.dirty = true; return }
    this.flight = { from: { position: this.camera.position.clone(), target: this.controls.target.clone() }, to, start: performance.now(), duration: 1100 }
  }
  select(id: string | null, move = true, spin = false) {
    this.paintSelection(this.selected, false); this.selected = id; this.paintSelection(id, true); this.dirty = true; this.spin = false
    const model = id ? this.world?.models.get(id) : null
    if (!model || !move || this.walking) return
    const reach = Math.max(...model.rings.flat().map(p => Math.hypot(p[0] - model.center[0], p[1] - model.center[1]))), offset = this.camera.position.clone().sub(this.controls.target)
    const heading = Math.atan2(offset.x, offset.z) * 180 / Math.PI
    this.fly(this.pose(model.center, Math.max(150, reach * 3.4 + (model.top - model.base) * 1.6) * (this.camera.aspect < 1 ? 1.35 : 1), heading, 33, (model.top - model.base) / 2)); this.spin = spin && !reduced()
  }
  private paintSelection(id: string | null, on: boolean) {
    const model = id ? this.world?.models.get(id) : null
    model?.materials.forEach(material => { material.emissive.set(on ? '#1d5fd1' : '#000000'); material.emissiveIntensity = on ? .3 : 1 })
    if (id) this.labels.get(id)?.classList.toggle('is-selected', on)
  }
  setYear(year: number | null) { this.world?.setYear(year); this.shadows() }
  zoom(factor: number) { this.fly({ target: this.controls.target.clone(), position: this.camera.position.clone().sub(this.controls.target).multiplyScalar(factor).clampLength(45, 1100).add(this.controls.target) }) }
  /** 위에서 보기 ↔ 비스듬히 보기 */
  flat(on: boolean) {
    const target = this.controls.target, distance = this.camera.position.distanceTo(target)
    this.fly(this.pose([target.x, target.z], distance, on ? 0 : campuses[this.campus].view.heading, on ? 89.5 : 38))
  }
  north() { const offset = this.camera.position.clone().sub(this.controls.target), flat = Math.hypot(offset.x, offset.z); this.fly({ target: this.controls.target.clone(), position: new THREE.Vector3(0, offset.y, flat).add(this.controls.target) }) }

  /** 걷기. id를 주면 그 건물 앞에서 시작. */
  walk(on: boolean, id?: string) {
    if (!on) { if (!this.walking) return; this.walking = false; this.keys.clear(); this.stick = [0, 0]; this.camera.fov = 42; this.camera.near = 1; this.camera.updateProjectionMatrix(); this.controls.enabled = true; this.setNear(null); this.home(true); return }
    if (!this.world) return
    let { at, look } = campuses[this.campus].gate
    const model = id ? this.world.models.get(id) : null
    if (model) { const spot = this.spotNear(model.center, model.rings); if (spot) { at = spot; look = model.center } }
    this.flight = null; this.spin = false; this.walking = true; this.controls.enabled = false
    this.camera.fov = 62; this.camera.near = .2; this.camera.updateProjectionMatrix()
    this.yaw = Math.atan2(-(look[0] - at[0]), -(look[1] - at[1])); this.pitch = .06
    this.place(at)
  }
  private spotNear(center: Point, rings: Point[][]): Point | null {
    const gate = campuses[this.campus].gate.at, first = Math.atan2(gate[1] - center[1], gate[0] - center[0])
    for (let turn = 0; turn < 24; turn++) {
      const angle = first + (turn % 2 ? 1 : -1) * Math.ceil(turn / 2) * Math.PI / 12
      for (let r = 8; r < 140; r += 3) {
        const p: Point = [center[0] + Math.cos(angle) * r, center[1] + Math.sin(angle) * r]
        if (!this.world!.blocked(...p) && Math.min(...rings.map(ring => edgeDistance(...p, ring))) > 14) return p
      }
    }
    return null
  }
  private place([x, z]: Point) {
    this.camera.position.set(x, this.world!.ground.at(x, z) + EYE, z); this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.dirty = true
    let best: string | null = null, distance = 45
    for (const [id, model] of this.world!.models) for (const ring of model.rings) { const d = edgeDistance(x, z, ring); if (model.group.visible && d < distance) { distance = d; best = id } }
    this.setNear(best)
  }
  private setNear(id: string | null) { if (id !== this.near) { this.near = id; this.events.onNear(id) } }
  setStick(x: number, y: number) { this.stick = [x, y] }

  private listen() {
    const canvas = this.renderer.domElement, signal = this.abort.signal; let down: { x: number; y: number; id: number; moved: number } | null = null
    canvas.addEventListener('pointerdown', event => { down = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: 0 }; if (this.walking) canvas.setPointerCapture(event.pointerId) }, { signal })
    canvas.addEventListener('pointermove', event => {
      if (!down || down.id !== event.pointerId) return
      const dx = event.clientX - down.x, dy = event.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); down.x = event.clientX; down.y = event.clientY
      if (this.walking) { this.yaw += dx * .0042; this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch + dy * .0036)); this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.dirty = true }
    }, { signal })
    canvas.addEventListener('pointerup', event => { if (down && down.moved < 8 && !this.walking) this.pick(event); down = null }, { signal })
    canvas.addEventListener('pointercancel', () => { down = null }, { signal })
    canvas.addEventListener('webglcontextrestored', () => this.shadows(), { signal })
    const typing = (event: KeyboardEvent) => event.target instanceof HTMLInputElement
    addEventListener('keydown', event => { if (this.walking && !typing(event)) { this.keys.add(event.code); if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault() } }, { signal })
    addEventListener('keyup', event => this.keys.delete(event.code), { signal }); addEventListener('blur', () => this.keys.clear(), { signal })
  }
  private pick(event: PointerEvent) {
    if (!this.world) return
    const rect = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2), this.camera)
    const hit = ray.intersectObjects([...this.world.models.values()].filter(m => m.group.visible).map(m => m.group), true)[0]
    this.events.onSelect(hit?.object.userData.place ?? null)
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now
    if (!this.world || document.hidden) return
    if (this.walking) this.step(dt)
    else {
      if (this.flight) {
        const { from, to, start, duration } = this.flight, t = Math.min(1, Math.max(0, (now - start) / duration)), e = t * t * (3 - 2 * t)
        this.camera.position.lerpVectors(from.position, to.position, e); this.controls.target.lerpVectors(from.target, to.target, e); this.dirty = true; if (t === 1) this.flight = null
      } else if (this.spin) { this.camera.position.sub(this.controls.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * .07).add(this.controls.target); this.dirty = true }
      this.controls.update()
      const floor = this.world.ground.at(this.camera.position.x, this.camera.position.z) + 6
      if (this.camera.position.y < floor) { this.camera.position.y = floor; this.dirty = true }
    }
    if (!this.dirty) return
    this.dirty = false; this.renderer.render(this.scene, this.camera); this.placeLabels()
    const view = this.camera.getWorldDirection(new THREE.Vector3()); this.events.onHeading(Math.atan2(view.x, -view.z) * 180 / Math.PI)
  }
  private step(dt: number) {
    const has = (...codes: string[]) => codes.some(code => this.keys.has(code)) ? 1 : 0
    const turn = has('KeyQ') - has('KeyE'); if (turn) { this.yaw += turn * dt * 1.8; this.dirty = true }
    const side = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + this.stick[0], ahead = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') - this.stick[1], length = Math.hypot(side, ahead)
    if (length < .08) { if (turn) this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); return }
    const speed = (has('ShiftLeft', 'ShiftRight') ? 14 : 6) * dt / Math.max(1, length), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    const dx = (side * cos - ahead * sin) * speed, dz = (-side * sin - ahead * cos) * speed, { x, z } = this.camera.position, blocked = this.world!.blocked
    // 벽에 막히면 벽을 따라 미끄러진다
    const next = ([[x + dx, z + dz], [x + dx, z], [x, z + dz]] as Point[]).find(p => !blocked(...p)); if (next) this.place(next)
  }
  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.host, used: number[][] = [], v = new THREE.Vector3()
    const items = [...this.labels].map(([id, label]) => {
      const model = this.world!.models.get(id)!; v.set(model.center[0], model.top + 5, model.center[1]); const distance = v.distanceTo(this.camera.position); v.project(this.camera)
      return { id, label, model, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, distance, behind: v.z > 1 }
    }).sort((a, b) => Number(b.id === this.selected) - Number(a.id === this.selected) || (a.model.place.opened ? 0 : 1) - (b.model.place.opened ? 0 : 1) || a.distance - b.distance)
    for (const { id, label, model, x, y, distance, behind } of items) {
      const half = model.place.name.length * 7 + 14, box = [x - half, y - 30, x + half, y + 4]
      const show = !behind && !(this.walking && id !== this.near && this.world!.covered(this.camera.position, model)) && model.group.visible && distance < (this.walking ? 170 : 1500) && x > half && x < w - half && y > 30 && y < h && !used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])
      label.style.visibility = show ? 'visible' : 'hidden'; if (show) { used.push(box); label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)` }
    }
  }
  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return
    this.renderer.setSize(w, h); this.camera.aspect = w / h
    this.camera.setViewOffset(w, h, -this.inset.left / 2, this.inset.bottom / 2, w, h); this.camera.updateProjectionMatrix(); this.dirty = true
  }
  debug() {
    const p = this.camera.position
    return { campus: this.campus, models: [...this.world?.models ?? []].filter(([, m]) => m.group.visible).map(([id]) => id), missing: this.world ? [...byId.values()].filter(place => place.campus === this.campus && !this.world!.models.has(place.id)).map(place => place.id) : [], camera: [p.x, p.y, p.z], walking: this.walking, flying: Boolean(this.flight), near: this.near, blocked: this.world?.blocked(p.x, p.z), calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }
  }
  dispose() { cancelAnimationFrame(this.frame); this.ticket++; this.abort.abort(); this.observer.disconnect(); this.clear(); this.controls.dispose(); this.renderer.dispose(); this.renderer.domElement.remove() }
}
