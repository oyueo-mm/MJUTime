import * as THREE from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { byId, campuses, type CampusId, type Point } from './campus'
import { edgeDistance, loadMap } from './geo'
import type { Path } from './route'
import { MOODS, Sky, type Time } from './sky'
import { buildWorld, type Model, type World } from './world'

export interface EngineEvents { onSelect: (id: string | null) => void; onNear: (id: string | null) => void; onHeading: (degrees: number) => void; onPose: (x: number, z: number, yaw: number) => void; onTour: (left: number | null) => void; onTouch: () => void }
interface Pose { position: THREE.Vector3; target: THREE.Vector3 }
const EYE = 1.7, TOUR = 7.5
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 화면이 바뀔 때만 그린다. 가만히 두면 GPU를 쓰지 않는다. */
export class Engine {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 1, 4500)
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
  private readonly sky = new Sky()
  private readonly fill = new THREE.HemisphereLight()
  private readonly pmrem: THREE.PMREMGenerator
  private readonly airs = new Map<Time, THREE.WebGLRenderTarget>()
  private time: Time = 'day'
  private marks: Map<string, string> | null = null
  private readonly line = new THREE.Group()
  private readonly edge = new THREE.Group()
  private readonly pins: { el: HTMLElement; at: THREE.Vector3 }[] = []
  private readonly spot = new THREE.Mesh(new THREE.RingGeometry(.55, .8, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1d5fd1', transparent: true, opacity: .85, depthTest: false }))
  private goal: Point | null = null
  private tour: { points: Point[]; at: number; next: number } | null = null
  private readonly full: number
  private ratio: number
  private pace = 16
  private settled = 0

  constructor(private readonly host: HTMLElement, private readonly layer: HTMLElement, private readonly events: EngineEvents) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.full = this.ratio = Math.min(devicePixelRatio, this.light ? 1.75 : 2); this.renderer.setPixelRatio(this.full)
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.pmrem = new THREE.PMREMGenerator(this.renderer)
    host.append(this.renderer.domElement)
    this.scene.fog = new THREE.Fog('#dcebf3', 800, 2500); this.spot.visible = false; this.spot.renderOrder = 5
    this.scene.add(this.fill, this.sun, this.sun.target, this.sky.mesh, this.line, this.edge, this.spot)
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.light ? 2048 : 4096); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .8
    this.controls = new MapControls(this.camera, this.renderer.domElement)
    Object.assign(this.controls, { enableDamping: !reduced(), dampingFactor: .12, minDistance: 45, maxDistance: 1500, maxPolarAngle: 1.45, zoomToCursor: true })
    this.controls.addEventListener('change', () => { this.dirty = true })
    this.controls.addEventListener('start', () => { this.flight = null; this.spin = false; this.events.onTouch() })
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
    this.sun.target.position.set(x, y, z)
    Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 20, far: 2000 }); this.sun.shadow.camera.updateProjectionMatrix()
    for (const [id, model] of world.models) {
      const label = document.createElement('button'); label.type = 'button'; label.className = 'map-label'; label.textContent = model.place.name; label.tabIndex = -1
      label.addEventListener('click', () => this.events.onSelect(id)); this.layer.append(label); this.labels.set(id, label)
    }
    this.setTime(this.time); this.home(true); return true
  }
  private clear() {
    this.labels.forEach(label => label.remove()); this.labels.clear(); this.trace(null); this.selected = null; this.marks = null; this.showRoute(null)
    if (this.world) { this.scene.remove(this.world.scene); this.world.dispose(); this.world = null }
  }
  private shadows() { this.renderer.shadowMap.needsUpdate = true; this.dirty = true }

  setTime(time: Time) {
    this.time = time; const mood = MOODS[time], center = this.sun.target.position
    this.sky.set(mood); (this.scene.fog as THREE.Fog).color.set(mood.low); this.renderer.toneMappingExposure = mood.exposure
    this.sun.color.set(mood.sun); this.sun.intensity = mood.power; this.sun.position.set(...mood.from).add(center); this.fill.color.set(mood.upper); this.fill.groundColor.set(mood.lower); this.fill.intensity = mood.fill
    let air = this.airs.get(time)
    if (!air) { const room = new THREE.Scene(); this.sky.mesh.position.set(0, 0, 0); room.add(this.sky.mesh); air = this.pmrem.fromScene(room, .02, 1, 4000); this.airs.set(time, air); this.scene.add(this.sky.mesh) }
    this.scene.environment = air.texture; this.scene.environmentIntensity = mood.air; this.world?.setLights(mood.lights); this.shadows()
  }
  /** 고른 종류의 건물만 이름표를 남기고 색을 올린다. */
  setMarks(marks: Map<string, string> | null) {
    this.marks = marks; for (const [id, label] of this.labels) { label.textContent = marks?.get(id) ?? byId.get(id)!.name; label.classList.toggle('is-mark', Boolean(marks?.has(id))) }
    for (const id of this.world?.models.keys() ?? []) this.paintSelection(id, id === this.selected); this.dirty = true
    if (marks?.size && this.world) this.fit([...marks.keys()].map(id => this.world!.models.get(id)!.center), 42)
  }
  route(from: string, to: string) { return this.world?.route(from, to) ?? null }
  showRoute(path: Path | null, ends: [string, string] = ['', ''], frame = true) {
    for (const child of [...this.line.children] as Line2[]) { child.geometry.dispose(); child.material.dispose(); this.line.remove(child) }
    this.pins.splice(0).forEach(pin => pin.el.remove()); this.dirty = true; if (!path || !this.world) return
    const ground = this.world.ground, spots: number[] = []
    path.points.forEach((p, i) => { const q = path.points[i - 1] ?? p, count = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2.5)); for (let k = i ? 1 : count; k <= count; k++) { const x = q[0] + (p[0] - q[0]) * k / count, z = q[1] + (p[1] - q[1]) * k / count; spots.push(x, ground.at(x, z) + .9, z) } })
    const geometry = () => new LineGeometry().setPositions(spots)
    for (const [color, linewidth, opacity, depthTest, order] of [['#1d5fd1', 6, .35, false, 1], ['#ffffff', 9, 1, true, 2], ['#1d6bff', 6, 1, true, 3]] as const) {
      const line = new Line2(geometry(), new LineMaterial({ color, linewidth, transparent: true, opacity, depthTest, depthWrite: false })); line.renderOrder = order; this.line.add(line)
    }
    const first = path.points[0], last = path.points.at(-1)!
    ;[first, last].forEach((p, i) => { if (!ends[i]) return; const el = document.createElement('span'); el.className = `map-pin ${i ? 'to' : 'from'}`; el.textContent = ends[i]; this.layer.append(el); this.pins.push({ el, at: new THREE.Vector3(p[0], ground.at(...p) + 1, p[1]) }) })
    if (!frame || this.walking) return
    this.fit(path.points, 52)
  }
  /** 점들이 모두 들어오게 본다. 세로 화면에서는 가장 가까이 볼 수 있는 방향으로 돌린다. */
  private fit(points: Point[], tilt: number) {
    const offset = this.camera.position.clone().sub(this.controls.target), now = Math.atan2(offset.x, offset.z), wide = Math.tan(21 * Math.PI / 180), free = 1 - this.inset.bottom / this.host.clientHeight
    const views = (this.camera.aspect < 1 ? Array.from({ length: 24 }, (_, i) => now + i * Math.PI / 12) : [now]).map(heading => {
      const sin = Math.sin(heading), cos = Math.cos(heading), span = (v: number[]) => [(Math.min(...v) + Math.max(...v)) / 2, (Math.max(...v) - Math.min(...v)) / 2 + 35], [u, across] = span(points.map(([x, z]) => x * cos - z * sin)), [w, along] = span(points.map(([x, z]) => x * sin + z * cos))
      return { heading, at: [u * cos + w * sin, w * cos - u * sin] as Point, distance: Math.max(across / (wide * this.camera.aspect) + along * .5, along / (wide * free) * 1.1) }
    })
    const best = views.reduce((a, b) => b.distance < a.distance * .97 ? b : a)
    this.fly(this.pose(best.at, Math.min(1500, Math.max(200, best.distance * 1.1)), best.heading * 180 / Math.PI, tilt))
  }
  plan() { return this.world ? { canvas: this.world.plan, box: this.world.box } : null }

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
    const color = on ? '#c9deff' : id && this.marks?.has(id) ? '#ffdf9e' : '#ffffff'; model?.materials.forEach(material => material.color.set(color))
    if (id) this.labels.get(id)?.classList.toggle('is-selected', on)
    if (id === this.selected) this.trace(on && model ? model : null)
  }
  /** 고른 건물의 지붕과 바닥 테두리 */
  private trace(model: Model | null) {
    for (const child of [...this.edge.children] as Line2[]) { child.geometry.dispose(); child.material.dispose(); this.edge.remove(child) }
    if (!model) return; const ground = this.world!.ground
    for (const ring of model.rings) {
      const roof = [...ring, ring[0]].flatMap(([x, z]) => [x, model.roof + 1.1, z]), foot = [...ring, ring[0]].flatMap((p, i, all) => { const q = all[i + 1]; if (!q) return [p[0], ground.at(...p) + .5, p[1]]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)); return Array.from({ length: n }, (_, k) => { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; return [x, ground.at(x, z) + .5, z] }).flat() })
      for (const [spots, linewidth] of [[roof, 3], [foot, 4]] as const) this.edge.add(new Line2(new LineGeometry().setPositions(spots), new LineMaterial({ color: '#1d6bff', linewidth })))
    }
  }
  setYear(year: number | null) { this.world?.setYear(year); this.shadows() }
  zoom(factor: number) { this.fly({ target: this.controls.target.clone(), position: this.camera.position.clone().sub(this.controls.target).multiplyScalar(factor).clampLength(45, 1500).add(this.controls.target) }) }
  /** 위에서 보기 ↔ 비스듬히 보기 */
  flat(on: boolean) {
    const target = this.controls.target, distance = this.camera.position.distanceTo(target)
    this.fly(this.pose([target.x, target.z], distance, on ? 0 : campuses[this.campus].view.heading, on ? 89.5 : 38))
  }
  north() { const offset = this.camera.position.clone().sub(this.controls.target), flat = Math.hypot(offset.x, offset.z); this.fly({ target: this.controls.target.clone(), position: new THREE.Vector3(0, offset.y, flat).add(this.controls.target) }) }

  /** 걷기. id를 주면 그 건물 앞에서 시작. */
  walk(on: boolean, id?: string) {
    if (!on) { if (!this.walking) return; this.walking = false; this.stop(); this.keys.clear(); this.stick = [0, 0]; this.camera.fov = 42; this.camera.near = 1; this.camera.updateProjectionMatrix(); this.controls.enabled = true; this.setNear(null); this.home(true); return }
    if (!this.world) return
    let { at, look } = campuses[this.campus].gate
    const model = id ? this.world.models.get(id) : null
    if (model) { const spot = this.spotNear(model.center, model.rings); if (spot) { at = spot; look = model.center } }
    this.flight = null; this.spin = false; this.walking = true; this.controls.enabled = false
    this.camera.fov = 62; this.camera.near = .2; this.camera.updateProjectionMatrix()
    this.yaw = Math.atan2(-(look[0] - at[0]), -(look[1] - at[1])); this.pitch = model ? .14 : .06
    this.place(at)
  }
  /** 찾은 길을 눈높이로 따라간다. 직접 움직이면 멈춘다. */
  follow(path: Path) {
    if (!this.world || path.points.length < 2) return
    if (!this.walking) this.walk(true)
    const [a, b] = path.points; this.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); this.pitch = .02; this.tour = { points: path.points, at: 0, next: 1 }; this.place(a); this.events.onTour(path.meters)
  }
  /** 작은 지도나 바닥을 눌러 간다. */
  jump(x: number, z: number) {
    if (!this.world || !this.walking) return
    this.stop(); const { blocked } = this.world, around = Array.from({ length: 12 }, (_, k) => k * Math.PI / 6)
    const spot = [4, 0].flatMap(room => { for (let r = 0; r < 60; r += 2) for (const k of r ? around : [0]) { const p: Point = [x + Math.cos(k) * r, z + Math.sin(k) * r]; if (!blocked(...p) && (!room || around.every(a => !blocked(p[0] + Math.cos(a) * room, p[1] + Math.sin(a) * room)))) return [p] } return [] })[0]
    if (!spot) return
    // 바로 앞이 벽이면 트인 쪽을 본다
    const open = (yaw: number) => { let d = 2; while (d < 40 && !blocked(spot[0] - Math.sin(yaw) * d, spot[1] - Math.cos(yaw) * d)) d += 2; return d }
    if (open(this.yaw) < 14) this.yaw = around.map(a => this.yaw + a).reduce((best, yaw) => open(yaw) > open(best) ? yaw : best)
    this.place(spot)
  }
  private stop() { this.goal = null; this.spot.visible = false; if (this.tour) { this.tour = null; this.events.onTour(null) } }
  private spotNear(center: Point, rings: Point[][]): Point | null {
    const gate = campuses[this.campus].gate.at, first = Math.atan2(gate[1] - center[1], gate[0] - center[0])
    for (let turn = 0; turn < 24; turn++) {
      const angle = first + (turn % 2 ? 1 : -1) * Math.ceil(turn / 2) * Math.PI / 12
      for (let r = 8; r < 140; r += 3) {
        const p: Point = [center[0] + Math.cos(angle) * r, center[1] + Math.sin(angle) * r]
        if (!this.world!.blocked(...p) && Math.min(...rings.map(ring => edgeDistance(...p, ring))) > 20) return p
      }
    }
    return null
  }
  private place([x, z]: Point) {
    this.camera.position.set(x, this.world!.ground.at(x, z) + EYE, z); this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.dirty = true
    let best: string | null = null, distance = 45
    for (const [id, model] of this.world!.models) for (const ring of model.rings) { const d = edgeDistance(x, z, ring); if (model.group.visible && d < distance) { distance = d; best = id } }
    this.setNear(best); this.events.onPose(x, z, this.yaw)
  }
  private setNear(id: string | null) { if (id !== this.near) { this.near = id; this.events.onNear(id) } }
  setStick(x: number, y: number) { this.stick = [x, y] }

  private listen() {
    const canvas = this.renderer.domElement, signal = this.abort.signal; let down: { x: number; y: number; id: number; moved: number } | null = null
    canvas.addEventListener('pointerdown', event => { this.events.onTouch(); down = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: 0 }; if (this.walking) canvas.setPointerCapture(event.pointerId) }, { signal })
    canvas.addEventListener('pointermove', event => {
      if (!down || down.id !== event.pointerId) return
      const dx = event.clientX - down.x, dy = event.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); down.x = event.clientX; down.y = event.clientY
      if (this.walking) { this.yaw += dx * .0042; this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch + dy * .0036)); this.look() }
    }, { signal })
    canvas.addEventListener('pointerup', event => { if (down && down.moved < 8) this.pick(event); down = null }, { signal })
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
    if (this.walking) {
      const [hit] = ray.intersectObjects([this.world.land, ...[...this.world.models.values()].filter(m => m.group.visible).map(m => m.group)], true); if (!hit || hit.distance > 260) return
      this.stop(); this.goal = [hit.point.x, hit.point.z]; this.spot.position.copy(hit.point).y += .15; this.spot.visible = hit.object === this.world.land; this.dirty = true; return
    }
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
    if (!this.dirty) {
      if (this.settled && now - this.settled > 160 && this.ratio !== this.full) { this.renderer.setPixelRatio(this.full); this.renderer.render(this.scene, this.camera); this.settled = 0 } // 멈추면 또렷하게
      return
    }
    if (now - this.settled < 100) { // 움직이는 동안 느리면 해상도를 낮춘다
      this.pace += (Math.min(120, now - this.settled) - this.pace) * .08
      if (this.pace > 27 && this.ratio > .8) { this.ratio = Math.max(.8, this.ratio - .25); this.pace = 18 } else if (this.pace < 13 && this.ratio < this.full) { this.ratio = Math.min(this.full, this.ratio + .125); this.pace = 18 }
    }
    if (this.renderer.getPixelRatio() !== this.ratio) this.renderer.setPixelRatio(this.ratio)
    this.settled = now; this.sky.mesh.position.copy(this.camera.position)
    this.dirty = false; this.renderer.render(this.scene, this.camera); this.placeLabels(); this.placePins()
    const view = this.camera.getWorldDirection(new THREE.Vector3()); this.events.onHeading(Math.atan2(view.x, -view.z) * 180 / Math.PI)
  }
  private look() { this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.dirty = true; const { x, z } = this.camera.position; this.events.onPose(x, z, this.yaw) }
  private turnTo(x: number, z: number, dt: number) { const { position: p } = this.camera, want = Math.atan2(-(x - p.x), -(z - p.z)); this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * 2.6) }
  private step(dt: number) {
    const has = (...codes: string[]) => codes.some(code => this.keys.has(code)) ? 1 : 0
    const turn = has('KeyQ') - has('KeyE'); if (turn) { this.yaw += turn * dt * 1.8; this.look() }
    const side = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + this.stick[0], ahead = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') - this.stick[1], length = Math.hypot(side, ahead)
    if (length < .08) { if (this.tour) this.ride(dt); else if (this.goal) this.approach(dt); return }
    if (this.tour || this.goal) this.stop()
    const speed = (has('ShiftLeft', 'ShiftRight') ? 14 : 6) * dt / Math.max(1, length), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw)
    const dx = (side * cos - ahead * sin) * speed, dz = (-side * sin - ahead * cos) * speed, { x, z } = this.camera.position, blocked = this.world!.blocked
    // 벽에 막히면 벽을 따라 미끄러진다
    const next = ([[x + dx, z + dz], [x + dx, z], [x, z + dz]] as Point[]).find(p => !blocked(...p)); if (next) this.place(next)
  }
  private ride(dt: number) {
    const tour = this.tour!, { x, z } = this.camera.position; let left = TOUR * dt, at: Point = [x, z]
    while (tour.next < tour.points.length) { const p = tour.points[tour.next], d = Math.hypot(p[0] - at[0], p[1] - at[1]); if (d > left) { at = [at[0] + (p[0] - at[0]) * left / d, at[1] + (p[1] - at[1]) * left / d]; break } at = p; left -= d; tour.next++ }
    let ahead = 14, aim = at; for (let i = tour.next, from = at; i < tour.points.length; i++) { const p = tour.points[i], d = Math.hypot(p[0] - from[0], p[1] - from[1]); aim = p; if (d > ahead) { aim = [from[0] + (p[0] - from[0]) * ahead / d, from[1] + (p[1] - from[1]) * ahead / d]; break } ahead -= d; from = p }
    if (aim !== at) this.turnTo(...aim, dt); this.place(at)
    if (tour.next >= tour.points.length) { this.stop(); return }
    let rest = 0, from = at; for (let i = tour.next; i < tour.points.length; i++) { rest += Math.hypot(tour.points[i][0] - from[0], tour.points[i][1] - from[1]); from = tour.points[i] } this.events.onTour(rest)
  }
  private approach(dt: number) {
    const [gx, gz] = this.goal!, { x, z } = this.camera.position, d = Math.hypot(gx - x, gz - z); if (d < 1) { this.stop(); this.dirty = true; return }
    const go = Math.min(d, 9 * dt), dx = (gx - x) / d * go, dz = (gz - z) / d * go, next = ([[x + dx, z + dz], [x + dx, z], [x, z + dz]] as Point[]).find(p => !this.world!.blocked(...p) && Math.hypot(gx - p[0], gz - p[1]) < d - go * .05)
    if (!next) { this.stop(); this.dirty = true; return }
    if (d > 3) this.turnTo(gx, gz, dt); this.place(next)
  }
  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.host, used: number[][] = [], v = new THREE.Vector3()
    const items = [...this.labels].map(([id, label]) => {
      const model = this.world!.models.get(id)!; v.set(model.center[0], model.top + 5, model.center[1]); const distance = v.distanceTo(this.camera.position); v.project(this.camera)
      return { id, label, model, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, distance, behind: v.z > 1 }
    }).sort((a, b) => Number(b.id === this.selected) - Number(a.id === this.selected) || (a.model.place.opened ? 0 : 1) - (b.model.place.opened ? 0 : 1) || a.distance - b.distance)
    for (const { id, label, model, x, y, distance, behind } of items) {
      const half = (label.textContent?.length ?? 0) * 6.5 + 14, box = [x - half, y - 30, x + half, y + 4]
      const show = !behind && !this.pins.some(pin => pin.el.textContent === model.place.name) && (!this.marks || this.marks.has(id) || id === this.selected) && !(this.walking && id !== this.near && this.world!.covered(this.camera.position, model)) && model.group.visible && distance < (this.walking ? 170 : 2600) && x > half && x < w - half && y > 30 && y < h && !used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])
      label.style.visibility = show ? 'visible' : 'hidden'; if (show) { used.push(box); label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)` }
    }
  }
  private placePins() {
    const { clientWidth: w, clientHeight: h } = this.host, v = new THREE.Vector3()
    for (const { el, at } of this.pins) { v.copy(at).project(this.camera); el.style.visibility = v.z > 1 ? 'hidden' : 'visible'; el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)` }
  }
  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return
    this.renderer.setSize(w, h); this.camera.aspect = w / h
    this.camera.setViewOffset(w, h, -this.inset.left / 2, this.inset.bottom / 2, w, h); this.camera.updateProjectionMatrix(); this.dirty = true
  }
  debug() {
    const p = this.camera.position
    return { campus: this.campus, models: [...this.world?.models ?? []].filter(([, m]) => m.group.visible).map(([id]) => id), missing: this.world ? [...byId.values()].filter(place => place.campus === this.campus && !this.world!.models.has(place.id)).map(place => place.id) : [], camera: [p.x, p.y, p.z], walking: this.walking, flying: Boolean(this.flight), yaw: this.yaw, near: this.near, touring: Boolean(this.tour), time: this.time, ratio: this.renderer.getPixelRatio(), pace: this.pace, route: this.line.children.length > 0, blocked: this.world?.blocked(p.x, p.z), calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }
  }
  dispose() { cancelAnimationFrame(this.frame); this.ticket++; this.abort.abort(); this.observer.disconnect(); this.clear(); this.sky.dispose(); this.airs.forEach(air => air.dispose()); this.pmrem.dispose(); this.controls.dispose(); this.renderer.dispose(); this.renderer.domElement.remove() }
}
