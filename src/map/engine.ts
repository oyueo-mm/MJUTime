import * as THREE from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { byId, campuses, placesOf, spotsOf, type CampusId, type Place, type Point } from './campus'
import type { Hello } from './cats'
import { FAR, Rig, type View } from './controls'
import { area, edgeDistance, heart, inRing, loadMap, type MapData } from './geo'
import { brew } from './grain'
import type { Path } from './route'
import { nearness, SITES } from './spots'
import { MOODS, Sky, type Time } from './sky'
import { rest, sharpen } from './sketch'
import { VIEWS } from './tour'
import type { Season } from './trees'
import { readStreet } from './street'
import { onArrival } from './late'
import { within } from './ways'
import { Warmer } from './warm'
import { landTime, swoop, Walker } from './walker'
import { buildWorld, type Model, type Spot as Ground, type World } from './world'

export interface EngineEvents { onSelect: (id: string | null) => void; onNear: (id: string | null) => void; /** 고양이를 만났다 */ onCat: (id: string) => void; /** 못 만난 고양이가 가까이서 운다 */ onHear: (id: string) => void; /** 손이 닿는 고양이 */ onCatNear: (id: string | null) => void; /** 쓰다듬는 중의 일. 그만두면 null */ onPet: (state: Petting | null) => void; /** 고양이와 친구가 됐다 */ onFriend: (id: string) => void; onHeading: (degrees: number) => void; onPose: (x: number, z: number, yaw: number) => void; onTour: (left: number | null) => void; /** 따라가던 길 끝에 닿았을 때 */ onArrive: () => void; onTouch: () => void; /** 마우스가 시선에 묶였는지 */ onLock: (on: boolean) => void; /** 달리기를 켜거나 껐을 때 */ onRun: (on: boolean) => void; onFly: (on: boolean) => void; /** 지도에서 고른 자리로 걸으러 갈 때 */ onDrop: (at: Point | string) => void; /** 그래픽 장치가 끊겼을 때 */ onLost: () => void }
/** 쓰다듬는 고양이. love 0~1, joy 좋아하는 곳을 만지는 중, trick 장기를 보이는 중 */
export interface Petting { id: string; love: number; joy: boolean; trick: boolean }
/** 다시 열 때 돌아갈 자리 */
export type Spot = { walk: true; x: number; z: number; yaw: number; pitch: number; up?: number } | { walk: false; pose: Partial<Pose> }
type Pose = View & { lift: number }
/** 이름표를 다는 것: 건물이거나 건물이 아닌 명소. own은 그 건물, 또는 명소가 올라앉은 건물 */
interface Tag { place: Place; at: [number, number, number]; model?: Model; own?: Model; /** 그곳 바닥의 가장 낮은 곳과 높은 곳 */ low: number; high: number }
const TOUR = 7.5, WALK = 4.6, RUN = 11, FLY = 30, DASH = 62, UP = 26, RAD = Math.PI / 180
/** 화면이 숨 쉴 틈. setTimeout은 겹치면 4ms씩 늦어져 쓰지 않는다 */
const breath = () => new Promise<void>(done => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); done() }; port2.postMessage(0) }), STALE = new Error('stale')
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 겹친 이름표가 비켜 설 자리. 가까운 것부터, 되도록 위아래로 */
const ASIDE = [0, -26, 26, -52, 52, -78, 78].flatMap(dx => Array.from({ length: 17 }, (_, i) => [dx, (i - 8) * 26])).sort((a, b) => Math.hypot(a[0] * 1.5, a[1]) - Math.hypot(b[0] * 1.5, b[1]))

/** 화면이 바뀔 때만 그린다. 가만히 두면 GPU를 쓰지 않는다. */
export class Engine {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 1, 4500)
  private readonly rig: Rig
  private readonly walker = new Walker(reduced())
  private readonly sun = new THREE.DirectionalLight('#ffefd2', 2.6)
  private readonly labels = new Map<string, HTMLButtonElement>()
  private readonly light: boolean
  private readonly observer: ResizeObserver
  private readonly abort = new AbortController()
  private world: World | null = null
  private campus: CampusId = 'human'
  private ticket = 0
  private frame = 0
  private last = 0
  private dirty = true
  private selected: string | null = null
  private data: MapData | null = null
  private walking = false
  private season: Season = 'summer'
  /** 걷기에 들어갈 때 하늘에서 내려오는 움직임 */
  private drop: { from: THREE.Vector3; turn: THREE.Quaternion; at: number } | null = null
  private wide = 62
  /** 자세한 그림과 그림자를 마지막으로 맞춘 자리 */
  private patch = { x: 1e9, z: 0, size: 0, walking: false }
  /** 날아오를 높이. 닿으면 비운다 */
  private high = -1e9
  private sink = 0
  /** 지도에서 누른 자리와 거기 뜨는 단추 */
  private readonly door = document.createElement('button'); private doorAt: THREE.Vector3 | null = null; private doors = true
  private rested = 0
  private near: string | null = null
  private readonly keys = new Set<string>()
  private stick: Point = [0, 0]
  /** 계속 뛰기(휴대폰 단추, 앞으로 두 번 누르기) */
  private fast = false; private springy = false; private rush = 0
  private spin = false
  private inset = { left: 0, bottom: 0, top: 0 }
  private readonly sky = new Sky()
  private readonly fill = new THREE.HemisphereLight()
  private readonly pmrem: THREE.PMREMGenerator
  private warmer: Warmer | null = null
  private readonly arrival = onArrival(() => { if (this.world) this.shadows() })
  private readonly airs = new Map<Time, THREE.WebGLRenderTarget>()
  private time: Time = 'day'
  private marks: Map<string, string> | null = null
  private readonly line = new THREE.Group()
  private readonly edge = new THREE.Group()
  private readonly pins: { el: HTMLElement; at: THREE.Vector3; id?: string }[] = []
  private readonly spot = new THREE.Mesh(new THREE.RingGeometry(.55, .8, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1d5fd1', transparent: true, opacity: .85, depthTest: false }))
  private goal: Point | null = null
  private tour: { points: Point[]; levels: number[]; next: number } | null = null
  /** 멈췄을 때와 움직일 때의 또렷함 */
  private readonly full: number; private readonly quick: number
  private ratio: number
  private pace = 16; private slowed = 0
  private settled = 0; private flow = false

  constructor(private readonly host: HTMLElement, private readonly layer: HTMLElement, private readonly events: EngineEvents, /** 가장 가벼운 설정 */ lite = false) {
    this.light = lite || matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4
    this.renderer = new THREE.WebGLRenderer(lite ? { antialias: false } : { antialias: true, powerPreference: 'high-performance' })
    this.full = Math.min(devicePixelRatio, lite ? 1 : this.light ? 1.75 : 2); this.quick = this.ratio = Math.min(this.full, 1.5); this.renderer.setPixelRatio(this.full)
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV /* 셰이더마다 그래픽 장치에 되묻고 기다린다 */; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.pmrem = new THREE.PMREMGenerator(this.renderer)
    host.append(this.renderer.domElement)
    this.scene.fog = new THREE.Fog('#dcebf3', 800, 2500); this.spot.visible = false; this.spot.renderOrder = 5
    this.scene.add(this.fill, this.sun, this.sun.target, this.sky.mesh, this.line, this.edge, this.spot)
    this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(this.light ? 2048 : 3072); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .8
    this.rig = new Rig(this.camera, this.renderer.domElement, reduced(), () => { this.spin = false; this.events.onTouch() })
    this.door.type = 'button'; this.door.className = 'map-door'; this.door.textContent = '여기서 걷기'; this.door.style.visibility = 'hidden'; this.layer.append(this.door)
    this.door.addEventListener('click', () => { if (this.meet) this.events.onDrop(`cat:${this.meet}`); else if (this.doorAt) this.events.onDrop([this.doorAt.x, this.doorAt.z]) })
    this.bubble.className = 'map-say'; this.bubble.setAttribute('role', 'status'); this.bubble.hidden = true; this.layer.append(this.bubble)
    this.listen()
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(host); this.resize()
    this.frame = requestAnimationFrame(this.tick)
  }

  /** step에는 얼마나 지었는지 0~1로 알린다 */
  async load(campus: CampusId, step: (done: number) => void = () => undefined) {
    const ticket = ++this.ticket; brew(this.light); sharpen(); const data = await loadMap(campus)
    if (ticket !== this.ticket) return false
    this.clear(); this.data = data
    let steps = 0; const all = placesOf(campus).length + (campus === 'nature' ? 28 : 13) /* 건물 말고 buildWorld가 쉬는 횟수 */
    let told = 0; const pause = async () => { ++steps; const now = performance.now(); if (now - told > 90) { told = now; step(Math.min(.95, steps / all)) } await breath(); if (ticket !== this.ticket) throw STALE }
    let world: World | null = null
    try { const warmer = this.warmer = new Warmer(this.renderer, this.camera, this.scene); world = await buildWorld(campus, data, this.light, pause, reduced(), roots => warmer.add(roots)); await this.compile(world, pause) } catch (error) { if (world) { this.scene.remove(world.scene); world.dispose() } if (error === STALE) return false; throw error }
    this.world = world; world.cats.know(this.met, this.pals); this.campus = campus // 다 지은 뒤에야 바뀐 캠퍼스다
    const [x0, z0, x1, z1] = data.box, x = (x0 + x1) / 2, z = (z0 + z1) / 2, y = world.ground.at(x, z)
    this.sun.target.position.set(x, y, z); this.patch = { x: 1e9, z: 0, size: 0, walking: false }; world.setSeason(this.season)
    this.rig.setSite({ box: data.box, at: world.floor, roof: world.roof })
    for (const [id, model] of world.models) this.tags.set(id, { place: model.place, at: this.crown(model), model, own: model, low: model.base, high: model.top })
    for (const place of spotsOf(campus)) {
      const { at: [x, z], ring, lift } = SITES[place.id], level = world.floor(x, z), own = [...world.models.values()].find(model => model.rings.some(ring => inRing(x, z, ring)))
      const levels = [level, ...(ring ?? []).map(p => world.floor(...p))]; this.tags.set(place.id, { place, at: [x, level + lift, z], own, low: Math.min(...levels), high: Math.max(...levels) })
    }
    for (const [id, { place, model }] of this.tags) {
      const label = document.createElement('button'); label.type = 'button'; label.className = model ? 'map-label' : 'map-label is-spot'; label.textContent = place.name; label.tabIndex = -1
      label.addEventListener('click', () => { if (!this.walking) this.events.onSelect(id) }); this.grab(label, id); this.layer.append(label); this.labels.set(id, label)
    }
    this.setTime(this.time); this.walk(false) /* 걷다가 캠퍼스를 바꿨으면 앞 캠퍼스에서 걷던 자리로 떠오르지 않게 여기서 먼저 멈춘다 */; this.home(true); setTimeout(() => { if (this.world === world) world.settle(this.renderer); rest() }, 1500); return true
  }
  /** 재질을 미리, 한꺼번에 옮긴다. 첫 화면을 그리며 하나씩 옮기면 그동안 굳는다 */
  private async compile(world: World, pause: () => Promise<void>) {
    this.scene.add(world.scene); this.setTime(this.time)
    world.scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined, map = m?.userData?.around as THREE.Texture | undefined; if (!map) return; const air = this.pmrem.fromEquirectangular(map); map.dispose(); delete m!.userData.around; m!.envMap = air.texture; m!.addEventListener('dispose', () => air.dispose()) })
    this.warmer!.add([this.scene], true)
    for (const start = performance.now(); performance.now() - start < 20_000 && !this.renderer.info.programs!.every(program => (program as unknown as { isReady(): boolean }).isReady());) { await new Promise(done => setTimeout(done, 16)); await pause() }
  }
  private clear() {
    this.unpet(); this.setCatNear(null)
    this.labels.forEach(label => label.remove()); this.labels.clear(); this.tags.clear(); this.trace(null); this.selected = null; this.marks = null; this.showRoute(null); this.setDoor(null)
    if (this.world) { this.scene.remove(this.world.scene); this.world.dispose(); this.world = null; this.hush() } this.warmer?.dispose(); this.warmer = null
  }
  private shadows() { this.renderer.shadowMap.needsUpdate = true; this.dirty = true }
  /** 보는 곳에 맞춰 땅 그림과 그림자를 촘촘히 다시 만든다. */
  private refine() {
    const world = this.world!, sky = this.walker.flying, walking = this.walking && !sky, last = this.patch; let { x, z } = this.walking ? this.walker : this.rig.now
    const up = sky ? this.walker.level - world.floor(x, z) : 0, distance = this.walking ? 240 : this.rig.now.distance
    if (sky) { const { yaw } = this.walker, ahead = Math.min(60, 12 + up * .9); x -= Math.sin(yaw) * ahead; z -= Math.cos(yaw) * ahead } // 날 때는 앞쪽을 자세히
    const size = walking ? 110 : sky ? up < (last.size === 220 ? 46 : 34) ? 220 : 340 : [130, 220, 340].find(s => s >= distance * 1.4) ?? 520, gone = Math.hypot(last.x - x, last.z - z)
    if (last.walking === walking && gone < last.size * (walking ? .16 : sky ? .12 : .2) && size === last.size) return
    this.patch = { x, z, size, walking }; if (this.walking || distance < 620) world.focus(x, z, size, this.walking)
    const half = walking ? 95 : Math.max(120, Math.min((world.box[2] - world.box[0]) * .42, distance * 1.25)), view = this.sun.shadow.camera
    Object.assign(view, { left: -half, right: half, top: half, bottom: -half, near: 20, far: 2000 }); view.updateProjectionMatrix(); this.sun.shadow.normalBias = Math.max(.12, half / 900)
    this.sun.target.position.set(x, world.ground.at(x, z), z); this.sun.position.set(...MOODS[this.time].from).add(this.sun.target.position); this.shadows()
  }
  setSeason(season: Season) { this.season = season; this.world?.setSeason(season); this.shadows() }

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
    this.marks = marks; for (const [id, label] of this.labels) { const { name } = byId.get(id)!, mark = marks?.get(id); label.textContent = mark ?? name; if (mark && mark !== name) { const own = document.createElement('small'); own.textContent = name; label.prepend(own) } label.classList.toggle('is-mark', Boolean(marks?.has(id))) }
    for (const id of this.world?.models.keys() ?? []) this.paintSelection(id, id === this.selected); this.dirty = true
    if (marks?.size && this.world) this.fit([...marks.keys()].map(id => { const { model, at } = this.tags.get(id)!; return model?.center ?? [at[0], at[2]] }), 42)
  }
  route(from: string | Ground, to: string | Ground) { return this.world?.route(from, to) ?? null }
  /** 지금 걷는 자리 */
  here(): Ground { const { x, z, level } = this.walker; return { at: [x, z], low: level < this.world!.floor(x, z) - 1 ? Math.max(0, level - this.world!.ground.at(x, z)) : undefined } }
  /** 길 줄. 걸을 때는 눈앞을 가리지 않게 바닥에 가늘게 */
  showRoute(path: Path | null, ends: [string, string] = ['', ''], frame = true) {
    const low = this.walking
    for (const child of [...this.line.children] as Line2[]) { child.geometry.dispose(); child.material.dispose(); this.line.remove(child) }
    this.pins.splice(0).forEach(pin => pin.el.remove()); this.dirty = true; if (!path || !this.world) return
    const { floor } = this.world, spots: number[] = []
    let from = path.levels[0]; path.points.forEach((p, i) => { const q = path.points[i - 1] ?? p, count = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2.5)); for (let k = i ? 1 : count; k <= count; k++) { const x = q[0] + (p[0] - q[0]) * k / count, z = q[1] + (p[1] - q[1]) * k / count; from = k === count ? path.levels[i] : floor(x, z, from + .6); spots.push(x, from + (low ? .16 : .5), z) } })
    const geometry = () => new LineGeometry().setPositions(spots)
    for (const [color, linewidth, opacity, depthTest, order] of low ? [['#1d5fd1', 4, .22, false, 1], ['#1d6bff', 5, .75, true, 3]] as const : [['#1d5fd1', 6, .35, false, 1], ['#ffffff', 9, 1, true, 2], ['#1d6bff', 6, 1, true, 3]] as const) {
      const line = new Line2(geometry(), new LineMaterial({ color, linewidth, transparent: true, opacity, depthTest, depthWrite: false })); line.renderOrder = order; this.line.add(line)
    }
    const first = path.points[0], last = path.points.at(-1)!
    ;[first, last].forEach((p, i) => { if (!ends[i]) return; const el = document.createElement('span'); el.className = `map-pin ${i ? 'to' : 'from'}`; el.textContent = ends[i]; const named = [...this.tags].find(([, tag]) => tag.place.name === ends[i])?.[0]; if (named) this.grab(el, named); this.layer.append(el); this.pins.push({ el, id: named, at: new THREE.Vector3(p[0], path.levels.at(i ? -1 : 0)! + 1, p[1]) }) })
    if (!frame || this.walking) return
    this.fit(path.points, 52)
  }
  /** 점들이 모두 들어오게 본다. 세로 화면에서는 가장 가까이 볼 수 있는 방향으로 돌린다. 눕힌 휴대폰은 낮아서 앞뒤 여유를 줄인다. */
  private fit(points: Point[], tilt: number) {
    const now = this.rig.now.heading, wide = Math.tan(21 * Math.PI / 180), free = 1 - (this.inset.bottom + this.inset.top) / this.host.clientHeight, open = 1 - this.inset.left / this.host.clientWidth
    const views = (this.camera.aspect < 1 ? Array.from({ length: 24 }, (_, i) => now + i * Math.PI / 12) : [now]).map(heading => {
      const sin = Math.sin(heading), cos = Math.cos(heading), span = (v: number[]) => [(Math.min(...v) + Math.max(...v)) / 2, (Math.max(...v) - Math.min(...v)) / 2 + 35], [u, across] = span(points.map(([x, z]) => x * cos - z * sin)), [w, along] = span(points.map(([x, z]) => x * sin + z * cos))
      return { heading, at: [u * cos + w * sin, w * cos - u * sin] as Point, distance: Math.max(across / (wide * this.camera.aspect * open) + along * .5, along / (wide * free) * (this.host.clientHeight < 500 ? .72 : 1.1)) }
    })
    const best = views.reduce((a, b) => b.distance < a.distance * .97 ? b : a)
    this.fly(this.pose(best.at, Math.min(FAR, Math.max(200, best.distance * 1.1)), best.heading / RAD, tilt))
  }
  /** 작은 지도와 큰 지도에 쓰는 바닥 그림과 장소 자리. size는 이름을 먼저 적을 차례 */
  plan() {
    if (!this.world) return null
    const { plan: canvas, box, models } = this.world, built = [...models.values()].filter(m => m.group.visible).map(m => ({ id: m.place.id, name: m.place.name, at: heart(m.center, m.rings), rings: m.rings, size: m.rings.reduce((sum, ring) => sum + Math.abs(area(ring)), 0) }))
    return { canvas, box, places: [...built, ...spotsOf(this.campus).map(({ id, name }) => ({ id, name, at: SITES[id].at, rings: [] as Point[][], size: name === '정문' ? 1e6 : 0, open: true }))] }
  }
  afoot() { const { x, z, yaw } = this.walker; return { x, z, yaw } }

  /** 정보창이 가리는 만큼 화면 중심을 옮긴다. */
  setInset(left: number, bottom: number, top = 0) { this.inset = { left, bottom, top }; this.resize(); this.remeasure() }
  /** 처음 보는 자리. 세로 화면이 유난히 길쭉하면 그만큼 물러선다 */
  private get start() { const { view, tall } = campuses[this.campus], { aspect } = this.camera; return aspect < 1 ? { ...tall, distance: tall.distance * Math.max(1, .48 / aspect) } : view }
  home(instant = false) {
    const { at, distance, heading, tilt } = this.start
    this.fly(this.pose(at, distance, heading, tilt), instant)
  }
  /** 처음 열었을 때: 조금 멀리서 돌아 들어오며 캠퍼스가 다가온다 */
  arrive() {
    if (reduced()) return
    const { heading, tilt } = this.start, { distance } = this.rig.now
    this.rig.fly({ distance: distance * 1.45, heading: (heading - 26) * RAD, tilt: (tilt - 7) * RAD }, 0); this.rig.fly({ distance, heading: heading * RAD, tilt: tilt * RAD }, 2000); this.rig.hurry(3500); this.dirty = true
  }
  private pose(at: Point, distance: number, heading: number, tilt: number, lift = 6): Pose { return { x: at[0], z: at[1], distance, heading: heading * RAD, tilt: tilt * RAD, lift } }
  private fly(to: Partial<Pose>, instant = false) { this.rig.fly(to, instant ? 0 : 1100); this.dirty = true }
  /** 장소의 앞모습이 보이는 낮은 자리로 간다. 테두리는 그리지 않는다 */
  private visit(id: string) {
    const view = VIEWS[id]; if (!view || !this.world) { this.select(id); return }
    this.paintSelection(this.selected, false); this.selected = null; this.trace(null); this.labels.forEach((label, key) => label.classList.toggle('is-selected', key === id)); this.spin = false; this.dirty = true; if (this.walking) return
    const [x, z, distance, heading, tilt, lift] = view.look, now = this.rig.now, far = Math.hypot(x - now.x, z - now.z), long = this.camera.aspect < 1 && distance > 30 ? 1.5 : 1 // 작은 곳은 물러서면 나무에 가린다
    this.rig.fly(this.pose([x, z], distance * long, heading, tilt, lift), Math.min(3200, 1300 + far * 6), now.distance > 250 ? 0 : Math.min(150, 30 + far * .5))
  }
  select(id: string | null, move = true, spin = false) {
    if (id && VIEWS[id] && this.world && !this.world.models.has(id)) { if (move) this.visit(id); return }
    if (id && this.trod?.id !== id) this.trod = null
    this.labels.forEach(label => label.classList.remove('is-selected'))
    this.paintSelection(this.selected, false); this.selected = id; this.paintSelection(id, true); this.dirty = true; this.spin = false
    const model = id ? this.world?.models.get(id) : null
    if (!model || !move || this.walking) return
    const reach = Math.max(...model.rings.flat().map(p => Math.hypot(p[0] - model.center[0], p[1] - model.center[1]))), heading = this.rig.now.heading / RAD
    this.fly(this.pose(model.center, Math.max(150, reach * 3.4 + (model.top - model.base) * 1.6) * (this.camera.aspect < 1 ? Math.max(1.35, .95 / this.camera.aspect) : 1), heading, 33, (model.top - model.base) / 2)); this.spin = spin && !reduced()
  }
  private paintSelection(id: string | null, on: boolean) {
    const model = id ? this.world?.models.get(id) : null
    const color = on ? '#c9deff' : id && this.marks?.has(id) ? '#ffdf9e' : '#ffffff'; model?.materials.forEach(material => { const own = (material.userData.own ??= material.color.clone()) as THREE.Color; material.color.set(color).multiply(own) })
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
  zoom(factor: number) { this.spin = false; this.rig.zoom(factor, undefined, undefined, true) }
  /** 위에서 보기 ↔ 비스듬히 보기 */
  flat(on: boolean) { this.fly({ tilt: (on ? 89.5 : 38) * RAD, heading: on ? 0 : this.start.heading * RAD }) }
  north() { this.fly({ heading: 0 }) }
  /** 왼쪽 끌기로 옮기기 또는 돌리기 */
  setDrag(drag: 'pan' | 'turn') { this.rig.drag = drag }

  /** 걷기. id를 주면 그 건물 앞에서 시작. */
  walk(on: boolean, to?: string | Point) {
    if (!on) {
      if (!this.walking) return
      const { x, z, yaw } = this.walker; this.unpet(); this.setCatNear(null); this.kneel = 0; this.walking = false; this.drop = null; this.stop(); this.unlock(); this.keys.clear(); this.stick = [0, 0]; this.setRun(false); this.walker.flying = false; this.events.onFly(false); this.springy = false; this.rush = 0; this.camera.fov = 42; this.camera.near = 1; this.camera.updateProjectionMatrix(); this.setNear(null)
      this.rig.enabled = true; this.fly({ x, z, distance: 40, heading: yaw, tilt: .5, lift: 2 }, true); this.fly({ x, z, distance: 260, heading: yaw, tilt: .72, lift: 6 }); return // 걷던 자리 위로 떠오른다
    }
    if (!this.world) return
    let { at, look } = campuses[this.campus].gate; this.setDoor(null)
    const meet = typeof to === 'string' && to.startsWith('cat:') ? this.beside(to.slice(4)) : null, id = typeof to === 'string' ? to : null, view = this.rig.now, spot = to && !id ? to as Point : !to && this.strayed() ? [view.x, view.z] as Point : null, model = id ? this.world.models.get(id) : null
    let level: number | undefined; if (model && this.trod?.id === id) { ({ at, level } = this.trod); const yaw = view.heading; look = [at[0] - Math.sin(yaw), at[1] - Math.cos(yaw)] } else if (model) { const entry = this.world.entry(id!), spot = entry ?? this.spotNear(model.center, model.rings); if (spot === entry && entry) { at = entry.at; level = entry.level; look = entry.look } else if (spot) { at = spot as Point; look = model.center } }
    const near = this.rig.now.distance < 900 && !reduced(); this.drop = near ? { from: this.camera.position.clone(), turn: this.camera.quaternion.clone(), at: 0 } : null
    this.spin = false; this.walking = true; this.rig.enabled = false; this.rig.keys.clear(); this.camera.near = .12; this.setFov()
    if (id && !model) { const entry = this.world.entry(id); if (entry) ({ at, level, look } = entry) } if (meet) ({ at, level, look } = meet)
    this.walker.face(Math.atan2(-(look[0] - at[0]), -(look[1] - at[1])), meet ? this.met.has(to!.slice(4) as string) ? -.24 : -.08 : id ? .1 : .02); this.put(at, level)
    if (spot) { this.walker.face(view.heading, .02); this.settle(...spot) }
  }
  /** 세로 화면에서는 위아래로 더 넓게 본다 */
  private setFov() { this.camera.fov = this.camera.aspect < 1 ? Math.min(82, this.wide + 12) : this.wide; this.camera.fov *= (1 + this.rush * .1) * (1 - this.kneel * .3); this.camera.updateProjectionMatrix() }
  /** 도착해서 천천히 돌아볼 쪽 */
  private gaze: { yaw: number; pitch: number } | null = null
  /** 찾은 길을 눈높이로 따라간다. 직접 움직이면 멈춘다. */
  follow(path: Path) {
    if (!this.world || path.points.length < 2) return
    if (!this.walking) this.walk(true)
    const [a, b] = path.points, on = Math.hypot(a[0] - this.walker.x, a[1] - this.walker.z) < 2.5 && !this.walker.flying; this.stop() // 그 자리에 서 있으면 이어서 걷는다
    if (!on) this.walker.face(Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), .02); this.tour = { points: path.points, levels: path.levels, next: on ? 0 : 1 }; if (!on) this.put(a, path.levels[0]); this.events.onTour(path.meters)
  }
  /** 큰 지도에서 고른 장소의 문 앞으로 바로 간다 */
  goto(id: string) {
    const entry = this.world?.entry(id); if (!entry || !this.walking) return
    this.drop = null; this.stop(); if (this.walker.flying) { this.walker.flying = false; this.events.onFly(false) }
    this.walker.face(Math.atan2(-(entry.look[0] - entry.at[0]), -(entry.look[1] - entry.at[1])), .1); this.put(entry.at, entry.level)
  }
  /** 도착한 자리에서 건물 쪽으로 천천히 고개를 돌린다 */
  glance(id: string) {
    const at = this.world?.models.get(id)?.center ?? VIEWS[id]?.face; if (!at) return
    this.gaze = { yaw: Math.atan2(-(at[0] - this.walker.x), -(at[1] - this.walker.z)), pitch: .12 }; this.dirty = true
  }
  /** 작은 지도나 바닥을 눌러 간다. */
  jump(x: number, z: number) {
    if (!this.world || !this.walking) return
    this.drop = null; this.stop(); this.settle(x, z)
  }
  /** 처음 화면에서 옮겨 다녔는지. 그러면 보던 곳에서 걷기를 시작한다 */
  private strayed() { const { at, distance } = this.start, { x, z, distance: d } = this.rig.want; return Math.hypot(x - at[0], z - at[1]) > 25 || d < distance * .75 }
  private settle(x: number, z: number) {
    const { blocked } = this.world!, around = Array.from({ length: 12 }, (_, k) => k * Math.PI / 6)
    const spot = [4, 0].flatMap(room => { for (let r = 0; r < 60; r += 2) for (const k of r ? around : [0]) { const p: Point = [x + Math.cos(k) * r, z + Math.sin(k) * r]; if (!blocked(...p) && (!room || around.every(a => !blocked(p[0] + Math.cos(a) * room, p[1] + Math.sin(a) * room)))) return [p] } return [] })[0]
    if (!spot) return
    // 바로 앞이 벽이면 트인 쪽을 본다
    const open = (yaw: number) => { let d = 2; while (d < 40 && !blocked(spot[0] - Math.sin(yaw) * d, spot[1] - Math.cos(yaw) * d)) d += 2; return d }
    const { yaw } = this.walker; if (open(yaw) < 14) this.walker.face(around.map(a => yaw + a).reduce((best, next) => open(next) > open(best) ? next : best), .02)
    if (this.walker.flying) { this.walker.flying = false; this.events.onFly(false) } this.put(spot)
  }
  private stop() { this.goal = null; this.gaze = null; this.spot.visible = false; if (this.tour) { this.tour = null; this.events.onTour(null) } }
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
  private put(at: Point, level?: number) { this.walker.put(at, this.world!, level); this.patch.x = 1e9; this.seen() }
  /** 걷는 사람 눈에 카메라를 맞춘다 */
  private seen() {
    const { x, z, eye, yaw, pitch } = this.walker, { camera, drop } = this; camera.position.set(x, eye + (this.low - eye) * this.kneel ** 2 * (3 - 2 * this.kneel), z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); this.dirty = true
    if (drop) { const t = Math.min(1, drop.at / .95), e = 1 - (1 - t) ** 3; camera.position.lerpVectors(drop.from, camera.position.clone(), e); camera.quaternion.slerpQuaternions(drop.turn, camera.quaternion.clone(), e) }
    let best: string | null = null, distance = 32
    for (const [id, model] of this.world!.models) if (model.group.visible) for (const ring of model.rings) { let d = edgeDistance(x, z, ring); if (d < 32 && [4, 8, 12, 16, 20, 24, 28].some(ahead => inRing(x - Math.sin(yaw) * ahead, z - Math.cos(yaw) * ahead, ring))) d *= .4 /* 마주 보는 건물을 먼저 친다 */; else d = Math.max(d, 8) /* 등진 건물은 바로 뒤에 있어도 20m 앞의 건물에 진다 */; if (d < distance) { distance = d; best = id } }
    const { flying, level } = this.walker
    for (const [id, { model, low, high }] of this.tags) if (!model && (flying || level > low - 7 && level < high + 7)) { const d = nearness(SITES[id], x, z, yaw); if (d !== null && d < distance) { distance = d; best = id } } // 옥상과 길처럼 위아래로 겹친 곳은 높이로 가른다
    this.setNear(best); this.events.onPose(x, z, yaw)
  }
  private setNear(id: string | null) { if (id !== this.near) { this.near = id; this.events.onNear(id) } }
  setDoors(on: boolean) { this.doors = on; if (!on) this.setDoor(null) }
  private setDoor(at: THREE.Vector3 | null, meet: string | null = null) { this.doorAt = at; this.meet = meet; this.door.textContent = meet ? this.met.has(meet) ? '만나러 가기' : '가까이 가 보기' : '여기서 걷기'; if (!at) this.door.style.visibility = 'hidden'; this.dirty = true }
  get flying() { return this.walker.flying }
  /** 날기를 켜고 끈다. 켜면 건물 위로 떠오른다 */
  setFly(on = !this.walker.flying) {
    if (!this.walking || !this.world || on === this.walker.flying) return
    this.unpet()
    this.stop(); this.drop = null; this.springy = false; this.sink = 0; const { walker, world } = this, { x, z, level } = walker
    if (on) { walker.soar(); this.high = Math.max(world.floor(x, z), world.roof(x, z) ?? -1e9) + UP }
    else {
      const [mx, my, mz] = walker.motion, land = (keep: number, from: Point) => world.perch(from, level, ([tx, tz], y) => { const time = landTime(level - y); return Array.from({ length: 25 }, (_, i) => .01 + i * .04).map((t): [number, number, number] => [swoop(x, tx, mx * keep, t, time), swoop(z, tz, mz * keep, t, time), swoop(level, y, Math.min(0, my), t, time)]) })
      let spot = land(1, walker.coast); if (!spot) { walker.halt(); spot = land(0, [x, z]) } // 벽 쪽으로 날던 중이면 그 자리에서 멈춰 내려앉는다
      if (!spot) { const at = world.push(x, z, .6, world.floor(x, z, level)); spot = { at, level: world.floor(...at, level) } }
      this.high = -1e9; walker.settle(spot.at, spot.level)
    }
    this.events.onFly(on); this.dirty = true
  }
  /** 날 때 내려가기 단추. 올라가기는 holdJump */
  holdSink(on: boolean) { this.sink = on ? 1 : 0 }
  setStick(x: number, y: number) { this.stick = [x, y] }
  hop() { if (!this.walking || this.drop || this.walker.flying || this.walker.landing) return; this.unpet(); if (this.tour || this.goal) this.stop(); this.walker.jump(); this.dirty = true }
  /** 누르고 있으면 땅에 닿을 때마다 다시 뛴다 */
  holdJump(on: boolean) { if (on) this.hop(); this.springy = on && this.walking }
  private get lift() { return (this.springy || this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyC') || this.keys.has('KeyQ') ? 1 : this.sink) }
  /** 한 번 누르면 켜지고 다시 누르면 꺼진다 */
  setRun(on = !this.fast) { if (on === this.fast) return; this.fast = on; this.events.onRun(on) }

  /** 마우스를 시선에 묶는다. Esc로 푼다. */
  lock() { if (this.walking && !this.petting) try { void Promise.resolve(this.renderer.domElement.requestPointerLock()).catch(() => undefined) } catch { /* 막힌 브라우저 */ } }
  private unlock() { if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock() }
  get locked() { return document.pointerLockElement === this.renderer.domElement }

  private listen() {
    const canvas = this.renderer.domElement, signal = this.abort.signal; let down: { x: number; y: number; id: number; moved: number; at: number; name?: string } | null = null
    const look = (dx: number, dy: number, touch: boolean) => { this.gaze = null; const k = (touch ? .0052 : .0032) * this.camera.fov / 62; this.walker.look(-dx * k, -dy * k * (touch ? .8 : 1)); this.dirty = true }
    const press = (event: PointerEvent, name?: string) => {
      if (this.walking) this.events.onTouch()
      if (this.locked) { if (this.walking && event.button === 0) this.touchMiddle(); return }
      if (down) { if (down.id !== event.pointerId) down.moved = 99; return } // 두 손가락은 누르기가 아니다
      down = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: 0, at: event.timeStamp, name }; if (this.walking) { canvas.setPointerCapture(event.pointerId); canvas.style.cursor = 'grabbing' }
    }
    canvas.addEventListener('pointerdown', event => press(event), { signal }); this.press = press
    canvas.addEventListener('pointermove', event => {
      if (this.locked) { if (this.walking) look(event.movementX, event.movementY, false); return }
      if (!down || down.id !== event.pointerId) return
      if (this.petting) { const far = Math.hypot(event.clientX - down.x, event.clientY - down.y); down.moved += far; down.x = event.clientX; down.y = event.clientY; this.rub(event, far / Math.min(this.host.clientWidth, this.host.clientHeight)); return }
      const dx = event.clientX - down.x, dy = event.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); down.x = event.clientX; down.y = event.clientY
      if (this.walking && down.moved > 4) look(dx, dy, true) // 끄는 쪽을 바라본다. F로 고정했을 때와 같은 방향
    }, { signal })
    const up = (event: PointerEvent) => { if (!down || down.id !== event.pointerId) return; const tap = down.moved < (down.name ? 18 : event.pointerType === 'touch' ? 14 : 8) && event.timeStamp - down.at < (down.name ? 900 : 500) && event.button === 0 /* 이름에서 누른 것은 손이 조금 밀려도 누르기 */, { name } = down; down = null; if (this.walking) canvas.style.cursor = this.petting ? 'grab' : ''; if (tap && event.type === 'pointerup') { if (this.petting) this.rub(event, .08); else if (name) { this.labels.get(name)?.blur(); this.events.onSelect(name) } else this.pick(event) } }
    canvas.addEventListener('pointerup', up, { signal }); canvas.addEventListener('pointercancel', up, { signal })
    canvas.addEventListener('wheel', event => { if (!this.walking) return; event.preventDefault(); this.wide = Math.max(28, Math.min(75, this.wide * Math.exp(event.deltaY * .0008))); this.setFov(); this.dirty = true }, { signal, passive: false })
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(this.frame); this.events.onLost() }, { signal })
    document.addEventListener('pointerlockchange', () => { this.dirty = true; this.events.onLock(this.locked) }, { signal })
    const typing = (event: KeyboardEvent) => event.target instanceof HTMLElement && Boolean(event.target.closest('input,select,textarea,.list')), clear = () => { this.keys.clear(); this.rig.keys.clear(); this.springy = false }
    addEventListener('keydown', event => {
      if (typing(event) || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.code === 'Space' && this.walking) { event.preventDefault(); if (!event.repeat) { this.events.onTouch(); this.holdJump(true) } return }
      if (event.key === 'Shift' && this.walking) { if (!event.repeat) { this.events.onTouch(); this.setRun() } return }
      if (event.code === 'KeyR' && this.walking) { if (!event.repeat) { this.events.onTouch(); this.setFly() } return }
      const used = /^(Arrow|Key[WASDQERFC]$|Shift|Page|Equal|Minus|Numpad(Add|Subtract))/.test(event.code); if (!used) return
      if (!event.repeat) this.events.onTouch(); (this.walking ? this.keys : this.rig.keys).add(event.code); this.spin = false; if (!event.code.startsWith('Shift')) event.preventDefault()
    }, { signal })
    addEventListener('keyup', event => { if (event.code === 'Space') { this.springy = false; if (this.walking && !typing(event)) event.preventDefault() } this.keys.delete(event.code); this.rig.keys.delete(event.code) }, { signal }); addEventListener('blur', clear, { signal })
  }
  private press: (event: PointerEvent, name?: string) => void = () => undefined
  /** 걷거나 날 때는 이름표를 눌러 정보를 보고, 이름표에서 끌기 시작해도 둘러본다 */
  private grab(el: HTMLElement, id: string) { el.addEventListener('pointerdown', event => { if (this.walking) this.press(event, id) }) }
  /** 시선을 고정했을 때 화면 가운데에 놓인 이름 */
  private aimed: string | null = null
  /** 시선을 고정한 채 누르면 가운데의 이름이나 고양이가 답한다. 빈 곳이면 열린 정보를 닫는다 */
  private touchMiddle() {
    if (this.aimed) { this.events.onSelect(this.aimed); return }
    this.camera.updateMatrixWorld(); const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(), this.camera); if (!this.poke(ray)) this.events.onSelect(null)
  }
  private poke(ray: THREE.Raycaster) {
    const world = this.world; if (!world) return false
    const groups = [...world.models.values()].filter(m => m.group.visible).map(m => m.group), cat = world.cats.poke(ray, () => ray.intersectObjects([world.land, ...groups], true)[0]?.distance ?? Infinity, this.walking && !this.walker.flying && !this.walker.landing ? this.walker : null); if (!cat) return false
    this.stop(); this.hello(cat); if (cat.near) this.pet(cat.id); return true
  }
  /** 걷다가 정보를 연 이름표 */
  ask(id: string | null) { this.labels.forEach((label, key) => label.classList.toggle('is-asked', key === id)) }
  private calmer = 0
  private trod: { id: string; at: Point; level: number } | null = null
  private aim(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(); this.camera.updateMatrixWorld()
    ray.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2), this.camera); return ray
  }
  private pick(event: PointerEvent) {
    if (!this.world) return
    const ray = this.aim(event)
    if (this.poke(ray)) return; const groups = [...this.world.models.values()].filter(m => m.group.visible).map(m => m.group)
    if (this.walking) {
      const [hit] = ray.intersectObjects([this.world.land, ...groups], true); if (!hit || hit.distance > 260) return
      const { x, z } = hit.point, y = this.world.floor(x, z), flat = hit.object.userData.ground || Math.abs(hit.point.y - y) < .4
      this.stop(); this.goal = [x, z]; this.stuck = 0; this.spot.position.set(x, y + .12, z); this.spot.visible = flat; this.dirty = true; return
    }
    const hit = ray.intersectObjects(groups, true)[0], place = hit?.object.userData.place ?? null, y = hit && this.world.floor(hit.point.x, hit.point.z)
    // MCC관 운동장처럼 밟을 수 있는 옥상을 눌렀으면 거기서 걷는다
    this.trod = hit && Math.abs(hit.point.y - y!) < .4 && !this.world.blocked(hit.point.x, hit.point.z, y) ? { id: place, at: [hit.point.x, hit.point.z], level: y! } : null
    const ground = place || !this.doors ? null : this.rig.cast(event.clientX, event.clientY); this.setDoor(ground); if (ground && event.pointerType === 'touch') { this.door.style.pointerEvents = 'none'; clearTimeout(this.calmer); this.calmer = window.setTimeout(() => { this.door.style.pointerEvents = '' }, 350) } /* 두 번 누르기의 둘째가 단추에 걸리지 않게 */ this.events.onSelect(place)
  }

  private readonly tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now
    if (!this.world || document.hidden) return
    if (this.world.grow(now)) this.dirty = true
    if (this.walking) this.step(dt)
    else { if (this.spin) this.rig.spin(dt * .07); if (this.rig.update(dt) || this.spin) this.dirty = true }
    // 멈추면 그 자리를 자세히. 걷는 동안에는 바로바로.
    if (this.dirty) this.rested = now
    if (this.walking || now - this.rested > 140 && !this.rig.flying) this.refine()
    if (this.world.busy() && this.world.advance(this.renderer, this.dirty ? 1 : 6)) this.dirty = true
    const buses = this.drive(dt); if (buses) this.passing = true
    if (!this.dirty) {
      this.flow = false
      if (this.passed && now - this.passed.at < 200) { this.passed.cost += (Math.min(200, now - this.passed.at) - this.passed.cost) * .2; this.passed.at = 0 } // 버스만 그린 장이 얼마나 걸렸나
      if (this.settled && now - this.settled > 260 && this.renderer.getPixelRatio() !== this.full) { this.renderer.setPixelRatio(this.full); this.renderer.render(this.scene, this.camera); this.settled = 0; return } // 멈추면 또렷하게
      // 버스만 움직일 때는 드문드문(걸을 때 1초 30장, 위에서 볼 때 20장). 느린 기계에서는 더 드물게 그려 쉴 틈을 남긴다
      if (this.passing && now - this.busAt > Math.max(this.walking ? 30 : 48, this.passed.cost * 2.2)) { this.passing = false; this.busAt = now; this.renderer.render(this.scene, this.camera); this.passed.at = now }
      return
    }
    if (this.flow && now - this.settled < 100) { // 잇달아 그리는 동안 느리면 해상도를 낮춘다. 손이 쉬어 안 그린 틈은 느린 것으로 치지 않는다
      this.pace += (Math.min(120, now - this.settled) - this.pace) * .08
      if (this.pace > 24 && this.ratio > .8) { this.ratio = Math.max(.8, this.ratio - .25); this.pace = 17; this.slowed = now } else if (this.pace < 17.5 && this.ratio < this.quick && now - this.slowed > 8000) { this.ratio = Math.min(this.quick, this.ratio + .25); this.pace = 18; this.slowed = now }
    }
    if (this.renderer.getPixelRatio() !== this.ratio) this.renderer.setPixelRatio(this.ratio)
    this.passing = false; this.busAt = now; this.flow = true; this.settled = now; this.sky.mesh.position.copy(this.camera.position)
    this.dirty = false; this.thin(); this.renderer.render(this.scene, this.camera); this.placeLabels(); this.placePins()
    const view = this.camera.getWorldDirection(new THREE.Vector3()); this.events.onHeading(Math.atan2(view.x, -view.z) * 180 / Math.PI)
  }
  private passing = false; private busAt = 0; private readonly passed = { at: 0, cost: 16 }
  /** 버스와 고양이와 잉어를 움직이고, 버스에 닿은 사람은 밀어낸다. 보이는 것이 움직였으면 true */
  private drive(dt: number) {
    const { buses, cats, koi, birds, drift } = this.world!, { walker } = this, afoot = this.walking && !walker.flying && !walker.landing, guest = afoot ? walker : null
    const met = cats.advance(dt, this.camera.position, this.view, guest, this.still), swum = koi?.advance(dt, this.camera.position, this.view, guest, this.still), flown = birds.advance(dt, this.camera.position, this.view, guest, this.still), blown = drift.advance(dt, this.camera.position, this.walking && this.camera.position.y - this.world!.ground.at(this.camera.position.x, this.camera.position.z) < 25, this.still); if (met.hello) this.hello(met.hello); else if (met.call) { this.say(met.call); this.events.onHear(met.call.id) } this.setCatNear(met.near)
    if (this.saying && performance.now() > this.saying.until) this.hush()
    const moved = buses.advance(dt, this.camera.position, this.view, this.sun.position.clone().sub(this.sun.target.position), afoot ? walker : null), out = afoot ? buses.shove(walker.x, walker.z, .45, walker.level) : null
    if (out) { [walker.x, walker.z] = this.world!.push(...out, .5, walker.level); this.seen() }
    return moved || met.moved || flown || blown || Boolean(swum)
  }
  private readonly still = reduced(); private readonly bubble = document.createElement('p'); private saying: { at: THREE.Vector3; until: number } | null = null
  /** 고양이가 말풍선으로 운다 */
  private hello(hello: Hello) { this.met.add(hello.id); this.say(hello); this.events.onCat(hello.id) }
  private say({ say, at }: Hello) { this.bubble.textContent = say; this.bubble.hidden = false; this.saying = { at, until: performance.now() + 2200 }; this.placePins(); this.dirty = true }
  private readonly met = new Set<string>(); private readonly pals = new Set<string>(); private catNear: string | null = null; private meet: string | null = null
  private petting: string | null = null; /** 쪼그려 앉은 만큼 0~1과 그때 눈높이 */ private kneel = 0; private low = 0; private auto = 0; private pops = 0; private told: Petting | null = null
  /** 전에 만난 고양이와 친구들 */
  knowCats(met: Iterable<string>, friends: Iterable<string>) { for (const id of met) this.met.add(id); for (const id of friends) this.pals.add(id); this.world?.cats.know(this.met, this.pals) }
  private setCatNear(id: string | null) { if (id !== this.catNear) { this.catNear = id; this.events.onCatNear(id) } }
  private tell(state: Petting | null) { const old = this.told; if (old && state && old.id === state.id && old.joy === state.joy && old.trick === state.trick && Math.abs(old.love - state.love) < .03 && state.love < 1) return; this.told = state; this.events.onPet(state) }
  /** 쪼그려 앉아 쓰다듬기 시작한다 */
  pet(id = this.catNear) {
    const { cats } = this.world ?? {}, { walker } = this; if (!cats || !id || !this.walking || this.petting || walker.flying || walker.landing || walker.air || !cats.hold(id, walker)) return
    this.stop(); this.setRun(false); this.unlock(); this.drop = null; this.petting = id; this.low = Math.max(walker.level + .66, cats.face!.foot + .5); this.renderer.domElement.style.cursor = 'grab'; this.auto = 0; this.tell({ id, love: 0, joy: false, trick: false }); this.dirty = true
  }
  unpet() { if (!this.petting) return; this.petting = null; this.world?.cats.hold(null); this.renderer.domElement.style.cursor = ''; this.gaze = null; this.tell(null); this.dirty = true }
  /** 단추나 자판으로 이마를 한 번 쓰다듬는다 */
  stroke() { if (!this.petting) return; for (let i = 0; i < 3; i++) this.rub(null, .08); this.auto = .8 } // 느린 기계에서도 누른 만큼은 바로 오른다
  private rub(event: PointerEvent | null, amount: number) {
    const done = this.world?.cats.stroke(event && this.aim(event).ray, amount, this.walker); if (!done) return
    const now = performance.now(); if (now - this.pops > (done.joy ? 260 : 520)) { this.pops = now; this.pop(done.at, done.joy) }
    if (done.done) { this.pals.add(done.id); const thanks = this.world!.cats.thank(); if (thanks) this.say(thanks); for (let i = 0; i < 7; i++) setTimeout(() => this.pop(done.at, true), i * 90); this.events.onFriend(done.id) }
    this.tell({ id: done.id, love: done.love, joy: done.joy, trick: done.love === 1 })
  }
  /** 고양이 위로 하트가 떠오른다 */
  private pop(at: THREE.Vector3, big: boolean) {
    const v = at.clone().project(this.camera); if (v.z > 1) return; const el = document.createElement('span'), size = (big ? 26 : 18) + Math.random() * 8
    el.className = 'map-heart'; el.ariaHidden = 'true'; el.textContent = '♥'; el.style.cssText = `left:${((v.x + 1) / 2 * this.host.clientWidth + (Math.random() - .5) * 90).toFixed(0)}px;top:${((1 - v.y) / 2 * this.host.clientHeight + Math.random() * 24).toFixed(0)}px;font-size:${size.toFixed(0)}px;--way:${((Math.random() - .5) * 50).toFixed(0)}px`; this.layer.append(el); setTimeout(() => el.remove(), 1500)
  }
  /** 쪼그려 앉고 일어서며 고양이 얼굴을 본다 */
  private crouch(dt: number) {
    const want = this.petting ? 1 : 0; if (this.kneel !== want) { this.kneel = reduced() ? want : want ? Math.min(1, this.kneel + dt / .7) : Math.max(0, this.kneel - dt / .45); this.setFov(); this.seen() }
    if (!this.petting) return; const face = this.world!.cats.face; if (!face || Math.hypot(face.at.x - this.walker.x, face.at.z - this.walker.z) > 4.5) { this.unpet(); return }
    const { position: eye } = this.camera, dx = face.at.x - eye.x, dz = face.at.z - eye.z; this.gaze = { yaw: Math.atan2(-dx, -dz), pitch: Math.max(-1.2, Math.atan2(face.at.y - eye.y, Math.hypot(dx, dz)) - (this.camera.aspect < 1 ? .1 : .15)) } // 아래 창에 안 가리게 조금 위에 둔다
    if (this.auto > 0) { this.auto -= dt; this.rub(null, dt * 1.3) } else if (this.told?.joy && performance.now() - this.pops > 1500) this.tell({ ...this.told, joy: false })
    if (this.told?.trick && !this.world!.cats.busy) this.tell({ id: this.petting, love: 0, joy: false, trick: false })
  }
  /** 지도에서 고양이를 찾아간다. 만난 적이 없으면 사는 곳 둘레까지만 */
  seek(id: string) {
    const cat = this.world?.cats.find(id); if (!cat || this.walking) return
    const known = this.met.has(id), far = Math.hypot(cat.x - this.rig.now.x, cat.z - this.rig.now.z), lift = known && this.camera.aspect >= 1 ? .8 : .2 /* 단추가 위의 모아 보기 줄에 안 가리게 */, { yaw, tilt, distance } = cat.roofed ? this.under(cat, id) : this.vista(cat, known, lift); this.spin = false
    this.rig.fly({ x: cat.x, z: cat.z, distance, heading: yaw, tilt: tilt * RAD, lift: cat.y - this.world!.floor(cat.x, cat.z) + lift }, Math.min(3000, 1300 + far * 6), this.rig.now.distance > 250 ? 0 : Math.min(150, 30 + far * .5)); this.setDoor(new THREE.Vector3(cat.x, cat.y + Math.max(.6, distance * .068), cat.z), id)
  }
  private under(cat: { x: number; z: number }, id: string) { const { at: [x, z] } = this.beside(id)!, dx = x - cat.x, dz = z - cat.z; return { yaw: Math.atan2(dx, dz), tilt: 11, distance: Math.max(4, Math.hypot(dx, dz)) } }
  /** 고양이의 얼굴 쪽부터 돌아가며 벽과 잎에 안 가리는 쪽을 찾는다. 가운데는 꼭 트이고, 좌우와 앞도 되도록 트인 곳 */
  private vista(cat: { x: number; y: number; z: number; yaw: number }, known: boolean, lift: number) {
    const { floor, roof, land, models, plants } = this.world!, from = new THREE.Vector3(cat.x, cat.y + .3, cat.z), eye = new THREE.Vector3(), to = new THREE.Vector3(), p = new THREE.Vector3(), ray = new THREE.Raycaster(), near = plants.filter(t => Math.hypot(t.x - cat.x, t.z - cat.z) < 60)
    /** 눈에서 그 점까지 가운데 트인 몫 0~1 */
    const open = (to: THREE.Vector3) => { const long = eye.distanceTo(to), n = Math.ceil(long / (known ? .35 : .9)); let clear = 0; for (let i = 0; i < n; i++) { p.lerpVectors(eye, to, i / n); if (near.some(t => within(t, p.x, p.y, p.z) > -.25) || long * (1 - i / n) > 1.5 && p.y < (roof(p.x, p.z) ?? -1e9)) continue; clear++ } return clear / n }
    const all = (known ? [6, 4.8, 4] : [44, 34, 26, 18, 12]).flatMap((distance, far) => (known ? [12, 20, 30, 42] : [34, 44, 54, 22]).flatMap((tilt, high) => [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2, 2.6, -2.6, 3.1].map(by => {
      const yaw = cat.yaw + by, flat = Math.cos(tilt * RAD) * distance, sin = Math.sin(yaw), cos = Math.cos(yaw), wide = distance * .3; eye.set(cat.x + sin * flat, cat.y + lift + Math.sin(tilt * RAD) * distance, cat.z + cos * flat)
      const low = eye.y; eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 2.2, (roof(eye.x, eye.z) ?? -1e9) + 3) // 지도 카메라가 땅과 지붕 위로 비키는 만큼(controls.ts의 place)
      const side = [[wide, 0], [-wide, 0], [0, wide]].map(([u, v]) => { const x = cat.x + cos * u + sin * v, z = cat.z - sin * u + cos * v; return open(to.set(x, Math.max(cat.y - 2, floor(x, z, cat.y + 1)) + .3, z)) }), middle = open(from)
      return { yaw, tilt, distance, clear: middle === 1, eye: eye.clone(), score: (middle === 1 ? 4 : middle * 2) + side.reduce((sum, v) => sum + (v === 1 ? 1 : v * .6), 0) - Math.abs(by) * .12 - high * .15 - far * .2 - (eye.y > low + .3 ? 2 : 0) }
    }))).sort((a, b) => b.score - a.score)
    const things = [land, ...[...models.values()].map(m => m.group)]
    const good = all.filter(one => one.clear).slice(0, 24).find(one => [0, -.3, .3].every(by => { p.set(from.x + Math.cos(one.yaw) * by, from.y, from.z - Math.sin(one.yaw) * by).sub(one.eye); ray.set(one.eye, p.clone().normalize()); ray.far = p.length() - .6; return !ray.intersectObjects(things, true).length })) // 난간 틈으로 겨우 보이는 곳은 뺀다
    return good ?? all[0]
  }
  /** 고양이가 보이는, 걷기 시작할 자리 */
  private beside(id: string) {
    const cat = this.world!.cats.find(id); if (!cat) return null; const { floor, blocked } = this.world!
    for (const tight of [false, true]) /* 되도록 의자나 탁자에서 떨어져 */ for (const r of this.met.has(id) ? [4, 3.2, 5, 6, 2.4] : [11, 9, 7, 5, 3.5]) for (const by of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2, 3.1]) {
      const at = (d: number): Point => [cat.x + Math.sin(cat.yaw + by) * d, cat.z + Math.cos(cat.yaw + by) * d]; let level = floor(cat.x, cat.z, cat.y) - cat.up, open = true
      for (let d = cat.up ? 1.4 /* 올라앉은 탁자나 선반을 벗어난 데서부터 */ : .9; d <= r && open; d += .12 /* 얇은 난간도 넘지 않게 */) { const p = at(Math.min(d, r)), next = floor(...p, level + .4); open = !blocked(...p, next) && Math.abs(next - level) < .5; level = next }
      const wide = (d: number, room: number) => { const [x, z] = at(d), y = floor(x, z, cat.y + .4); return Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).every(a => !blocked(x + Math.cos(a) * room, z + Math.sin(a) * room, y)) }
      if (open && (tight || wide(r, .7) && wide(r - 1, .8))) return { at: at(r), level: floor(...at(r), level + .3), look: [cat.x, cat.z] as Point }
    }
    return { at: [cat.x, cat.z] as Point, level: undefined, look: [cat.x + Math.sin(cat.yaw), cat.z + Math.cos(cat.yaw)] as Point }
  }
  private hush() { this.saying = null; this.bubble.hidden = true }
  private readonly view = new THREE.Frustum(); private readonly through = new THREE.Matrix4()
  /** 화면에도 그림자에도 안 드는 나무와 차를 빼 둔다 */
  private thin() {
    const { camera, sun } = this; camera.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.through.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); this.world!.thin(camera.position, this.view, sun.shadow.getFrustum())
  }
  private stuck = 0
  private step(dt: number) {
    const { walker } = this, world = this.world!, has = (...codes: string[]) => codes.some(code => this.keys.has(code)) ? 1 : 0
    if (this.drop && (this.drop.at += dt) >= .95) { this.drop = null; this.seen() }
    if (this.springy && !walker.air && !walker.flying) this.hop()
    const spin = walker.flying ? has('ArrowLeft') - has('ArrowRight') : has('KeyQ', 'ArrowLeft') - has('KeyE', 'ArrowRight'); if (spin) { this.gaze = null; walker.look(spin * dt * 1.9, 0) }
    this.crouch(dt); if (this.gaze) { const { yaw, pitch } = this.gaze, k = Math.min(1, dt * 2.6), a = turn(walker.yaw, yaw), b = pitch - walker.pitch; if (Math.abs(a) + Math.abs(b) < .01) this.gaze = null; else walker.look(a * k, b * k) }
    const side = has('KeyD') - has('KeyA') + this.stick[0], ahead = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') - this.stick[1], push = Math.hypot(side, ahead); if (push > .08 || spin) this.unpet(); let moved: boolean
    if (walker.flying) {
      const { lift } = this; if (lift || walker.level > this.high - .3) this.high = -1e9
      const now = walker.glide(dt, push > .08 ? side : 0, push > .08 ? ahead : 0, lift, this.fast ? DASH : FLY, this.high, world); moved = now.moved; if (now.down) { this.sink = 0; this.events.onFly(false) }
    } else if (push > .08) { if (this.tour || this.goal) this.stop(); const speed = this.fast ? RUN * (this.keys.size ? 1 : .8) : WALK; moved = walker.step(dt, side, ahead, speed, world) }
    else if (this.tour) moved = this.ride(dt)
    else if (this.goal) moved = this.approach(dt)
    else moved = walker.step(dt, 0, 0, 0, world)
    const rush = reduced() ? 0 : Math.max(0, Math.min(1, (walker.speed - 6) / (walker.flying ? 30 : 5))); if (Math.abs(rush - this.rush) > .004) { this.rush += (rush - this.rush) * Math.min(1, dt * 6); this.setFov(); this.dirty = true }
    if (moved || this.drop) this.seen()
  }
  private ride(dt: number) {
    const tour = this.tour!, { x, z } = this.walker; let left = TOUR * dt, at: Point = [x, z]
    while (tour.next < tour.points.length) { const p = tour.points[tour.next], d = Math.hypot(p[0] - at[0], p[1] - at[1]); if (d > left) { at = [at[0] + (p[0] - at[0]) * left / d, at[1] + (p[1] - at[1]) * left / d]; break } at = p; left -= d; tour.next++ }
    let ahead = 14, aim = at; for (let i = tour.next, from = at; i < tour.points.length; i++) { const p = tour.points[i], d = Math.hypot(p[0] - from[0], p[1] - from[1]); aim = p; if (d > ahead) { aim = [from[0] + (p[0] - from[0]) * ahead / d, from[1] + (p[1] - from[1]) * ahead / d]; break } ahead -= d; from = p }
    if (this.world!.buses.holds(...at, this.walker.level)) return false // 버스가 지나가기를 기다린다
    if (aim !== at) this.walker.toward(...aim, dt); this.walker.x = at[0]; this.walker.z = at[1]; this.walker.level = this.world!.floor(...at, this.walker.level); this.walker.move(dt, 0, 0, this.world!)
    if (tour.next >= tour.points.length) { this.stop(); this.events.onArrive(); return true }
    let rest = 0, from = at; for (let i = tour.next; i < tour.points.length; i++) { rest += Math.hypot(tour.points[i][0] - from[0], tour.points[i][1] - from[1]); from = tour.points[i] } this.events.onTour(rest); return true
  }
  /** 누른 곳까지 걸어간다. 막히면 멈춘다. */
  private approach(dt: number) {
    const { walker } = this, [gx, gz] = this.goal!, dx = gx - walker.x, dz = gz - walker.z, d = Math.hypot(dx, dz), speed = Math.min(d > 25 ? 9 : 6, d * 2.2 + .6)
    if (d < .5 || this.stuck > .5) { this.stop(); this.dirty = true; return walker.step(dt, 0, 0, 0, this.world!) }
    if (d > 3 && Math.abs(turn(walker.yaw, Math.atan2(-dx, -dz))) > .04) walker.toward(gx, gz, dt)
    const moved = walker.move(dt, dx / d * speed, dz / d * speed, this.world!), rest = Math.hypot(gx - walker.x, gz - walker.z); this.stuck = d - rest < speed * dt * .2 ? this.stuck + dt : 0; return moved
  }
  /** 건물 이름표를 다는 곳. 꺾인 건물은 한가운데가 마당일 수 있어 벽에서 가장 먼 안쪽을 쓴다. 옥상이 층진 곳은 그 자리 높이에 맞춘다 */
  private crown(model: Model): [number, number, number] {
    const [x, z] = heart(model.center, model.rings), roof = this.world!.floor(x, z); return [x, (roof > model.base + 6 ? Math.min(roof, model.top) : model.top) + 5, z]
  }
  private readonly tags = new Map<string, Tag>()
  /** 오른쪽 단추 줄이 차지한 자리. 크기를 자주 재면 느려져 1초마다 다시 본다 */
  private shade() {
    const now = performance.now(); if (this.shadeWalk !== this.walking) { this.shadeWalk = this.walking; this.remeasure() } // 걷기로 바뀐 뒤 단추가 새로 놓이면 한 번 더 잰다
    if (now - this.shadeAt < 1000) return this.shadeBox
    const box = this.host.ownerDocument.querySelector('.tools')?.getBoundingClientRect(), own = this.host.getBoundingClientRect(); this.shadeAt = now
    const page = this.host.ownerDocument, top = (page.querySelector('.chips') ?? page.querySelector('.top'))?.getBoundingClientRect(); this.roofline = top && top.width > own.width * .8 ? top.bottom - own.top : 0 // 세로 휴대폰은 찾기와 모아 보기 줄이 위를 다 가린다
    this.panels = [...page.querySelectorAll('.top, .chips, .modes, .card, .sheet, .spots, .near, .mini, .guide, .hint, .acts, .views, .coach[data-on=true]')].map(el => el.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - own.left, r.top - own.top, r.right - own.left, r.bottom - own.top])
    return this.shadeBox = box?.width ? [box.left - own.left, box.top - own.top, box.right - own.left, box.bottom - own.top] : [1e9, 0, 1e9, 0]
  }
  /** 창이 열리고 닫힌 뒤에 가리는 자리를 다시 잰다 */
  private remeasure() { this.shadeAt = -1e9; window.setTimeout(() => { this.shadeAt = -1e9; this.dirty = true }, 400) }
  private shadeAt = -1e9; private shadeWalk = false; private roofline = 0
  /** 찾기, 메뉴, 창이 차지한 자리. 반쯤 가려진 이름표는 읽을 수 없으니 감춘다 */
  private panels: number[][] = []
  private shadeBox = [1e9, 0, 1e9, 0]
  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.host, used: number[][] = [], v = new THREE.Vector3(), shade = this.shade()
    const items = [...this.labels].map(([id, label]) => {
      const tag = this.tags.get(id)!; v.fromArray(tag.at); const distance = v.distanceTo(this.camera.position); v.project(this.camera)
      const at = (v.x + 1) / 2 * w, own = label.firstElementChild?.textContent?.length ?? 0, half = Math.max(own, (label.textContent?.length ?? 0) - own) * 6.5 + 14, tall = own ? 45 : 30, high = (1 - v.y) / 2 * h, y = this.walking && !tag.model && id === this.near && v.z < 1 && high < 110 && high > -h ? 110 : high // 바로 앞의 높은 조각은 이름표가 화면 위로 나가지 않게
      // 오른쪽 단추 줄에 가리면 그 옆으로 비킨다. 자리에서 너무 멀어지면 그대로 두어 숨긴다
      const wall = y > shade[1] && y - 30 < shade[3] ? shade[0] - 4 : w, marked = Boolean(this.marks?.has(id)) && v.z < 1 && at > -60 && at < w + 60, x = at + half > wall && (at < wall || marked) ? wall - half : at
      return { id, label, tag, x, half, tall, y, distance, marked, behind: v.z > 1 || !marked && at + half > wall && at >= wall }
    }).sort((a, b) => Number(b.id === this.selected) - Number(a.id === this.selected) || (this.walking ? Number(b.id === this.near) - Number(a.id === this.near) : 0) || Number(!a.tag.model) - Number(!b.tag.model) || (a.tag.place.opened ? 0 : 1) - (b.tag.place.opened ? 0 : 1) || a.distance - b.distance)
    let middle: string | null = null; const aiming = this.locked && this.walking
    for (const { id, label, tag, x: aim, half, tall, y: spot, distance, behind, marked } of items) {
      const top = tall + this.roofline + 1, stand = marked && spot > top - 90 ? Math.max(spot, top) : spot // 모아 볼 때는 하나도 빠지지 않게, 화면 가장자리와 먼저 놓인 이름표를 비켜 놓는다
      const clash = (x: number, y: number) => used.some(u => x - half < u[2] && x + half > u[0] && y - tall < u[3] && y + 4 > u[1]), inside = (x: number) => Math.min(Math.max(x, half + 1), w - half - 1)
      const under = (x: number, y: number) => this.panels.some(p => x - half < p[2] - 3 && x + half > p[0] + 3 && y - tall < p[3] - 3 && y > p[1] + 3)
      let x = marked ? inside(aim) : aim, y = stand
      if (marked && (clash(x, y) || under(x, y))) { const free = ASIDE.map(([dx, dy]) => [inside(aim + dx), stand + dy]).find(([x, y]) => y > top - 1 && y < h && !clash(x, y) && !under(x, y)); if (free) [x, y] = free }
      const far = tag.model ? this.walking ? this.walker.flying ? 700 : 170 : 2600 : this.walking ? this.walker.flying ? 450 : 110 : this.marks ? 2600 : 900 // 명소는 가까워져야 뜬다
      const box = [x - half, y - tall, x + half, y + 4]
      const show = !behind && !this.pins.some(pin => pin.el.textContent === tag.place.name) && (!this.marks || this.marks.has(id) || id === this.selected) && (!this.marks || this.walking || this.rig.now.distance > 40 || label.classList.contains('is-selected')) && /* 한 곳에 바짝 다가가면 먼 이름은 접는다 */ (!tag.model || tag.model.group.visible) && distance < far && x > half && x < w - half && y > tall + this.roofline && y < h && !clash(x, y) && (marked || id === this.selected || !under(x, y)) && !((this.walking ? id !== this.near : id !== this.selected && !label.classList.contains('is-selected') && !this.marks && (!tag.model || this.rig.now.tilt < .52)) && this.hides(id, tag)) // 지도에서도 건물 뒤의 명소와, 낮게 볼 때 가린 건물은 이름을 감춘다
      label.style.visibility = show ? 'visible' : 'hidden'; if (show) { if (aiming && box[0] - 8 < w / 2 && box[2] + 8 > w / 2 && box[1] - 10 < h / 2 && box[3] + 10 > h / 2) middle ??= id; used.push(box); label.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)` }
    }
    if (aiming) for (const { el, at, id } of this.pins) { v.copy(at).project(this.camera); if (id && v.z < 1 && Math.abs(v.x) * w / 2 < el.textContent!.length * 6.5 + 20 && Math.abs((1 - v.y) / 2 * h - 15 - h / 2) < 25) middle = id }
    if (middle !== this.aimed) { this.labels.get(this.aimed ?? '')?.classList.remove('is-aimed'); this.aimed = middle; this.labels.get(middle ?? '')?.classList.add('is-aimed') }
  }
  /** 다른 건물에 가렸는지. 매번 재지 않고 0.2초마다 다시 본다 */
  private hides(id: string, { at: [x, y, z], model, own, low }: Tag) { const now = performance.now(), old = this.veil.get(id); if (old && now - old.at < 200) return old.on; const on = this.world!.covered(this.camera.position, model ?? { center: [x, z], top: y - 5 }, model || this.camera.position.y > low ? own : undefined /* 옥상 명소는 아래 길에서 보이지 않는다 */); this.veil.set(id, { on, at: now - Math.random() * 60 }); return on }
  private readonly veil = new Map<string, { on: boolean; at: number }>()
  private placePins() {
    const { clientWidth: w, clientHeight: h } = this.host, v = new THREE.Vector3()
    for (const { el, at } of [...this.pins, ...this.doorAt ? [{ el: this.door, at: this.doorAt }] : [], ...this.saying ? [{ el: this.bubble, at: this.saying.at }] : []]) { v.copy(at).project(this.camera); el.style.visibility = v.z > 1 ? 'hidden' : 'visible'; const x = (v.x + 1) / 2 * w; el.style.transform = `translate(${(el === this.door && w < 760 ? Math.max(66, Math.min(w - 66, x)) : x).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)` }
  }
  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return
    this.renderer.setSize(w, h); this.camera.aspect = w / h; if (this.walking) this.setFov()
    this.camera.setViewOffset(w, h, -this.inset.left / 2, (this.inset.bottom - this.inset.top) / 2, w, h); this.camera.updateProjectionMatrix(); this.dirty = true
  }
  where(): Spot { const w = this.walker; return this.walking ? { walk: true, x: w.x, z: w.z, yaw: w.yaw, pitch: w.pitch, up: w.flying ? w.level : undefined } : { walk: false, pose: (({ x, z, distance, heading, tilt }) => ({ x, z, distance, heading, tilt }))(this.rig.now) } }
  back(spot: Spot) { if (spot.walk !== this.walking) return; if (spot.walk) { this.drop = null; this.walker.face(spot.yaw, spot.pitch); this.put([spot.x, spot.z]); if (spot.up !== undefined) { this.setFly(true); this.walker.face(spot.yaw, spot.pitch); this.walker.level = this.high = spot.up; this.walker.eye = spot.up + 1.62; this.seen() } } else this.fly(spot.pose, true) }
  /** 지금 화면을 그림 파일로 */
  photo() { this.renderer.setPixelRatio(this.full); this.renderer.render(this.scene, this.camera); return new Promise<Blob | null>(done => this.renderer.domElement.toBlob(done, 'image/png')) }
  /** 시험용: 보이는 계단을 모두 걸어 본다 */
  async climb() { const { climbAll } = await import('./climb'), { data } = this; const world = this.world!; world.thin(this.camera.position); const out = climbAll(world, this.renderer, data!.site, world.scene.children.filter(o => o.name === 'trees'), campuses[this.campus].gate.at); this.shadows(); return out }
  /** 시험용: 다리·계단·길·문 앞에 걸린 나무와 떨기 */
  async tangled() { const { tangles } = await import('./tangle'), out = tangles(this.world!, this.renderer, this.data!.site, campuses[this.campus].gate.at, readStreet(this.campus, this.data!).lanes); this.dirty = true; return out }
  debug() {
    const w = this.walker, p = this.walking ? new THREE.Vector3(w.x, w.eye, w.z) : this.camera.position
    return { petting: this.told, kneel: this.kneel, /** 화면에 보이는 고양이와 그 자리(px) */ cats: (this.world?.cats.where() ?? []).map(({ id, doing, at }) => { const v = at.project(this.camera); return { id, doing, x: (v.x + 1) / 2 * this.host.clientWidth, y: (1 - v.y) / 2 * this.host.clientHeight } }), campus: this.campus, models: [...this.world?.models ?? []].filter(([, m]) => m.group.visible).map(([id]) => id), missing: this.world ? placesOf(this.campus).filter(place => !this.world!.models.has(place.id)).map(place => place.id) : [], camera: [p.x, p.y, p.z], walking: this.walking, flying: this.rig.flying, yaw: w.yaw, level: w.level, air: w.air, soaring: w.flying, view: { ...this.rig.now }, season: this.season, near: this.near, touring: Boolean(this.tour), time: this.time, ratio: this.renderer.getPixelRatio(), pace: this.pace, route: this.line.children.length > 0, blocked: this.walking && this.world?.blocked(p.x, p.z, w.level), frames: this.renderer.info.render.frame, calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles }
  }
  dispose() { cancelAnimationFrame(this.frame); this.arrival(); this.ticket++; this.abort.abort(); this.observer.disconnect(); this.clear(); this.sky.dispose(); this.airs.forEach(air => air.dispose()); this.pmrem.dispose(); this.rig.dispose(); this.door.remove(); this.bubble.remove(); this.renderer.dispose(); this.renderer.domElement.remove() }
}
