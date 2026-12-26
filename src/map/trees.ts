import * as THREE from 'three'
import { turned } from './weather'
import { campuses, type CampusId, type Point } from './campus'
import { edgeDistance, inRing, type Ground, type MapData } from './geo'
import { trace } from './paint'
import { walkAlong } from './props'
import { shift, type Street } from './street'
import { low, clearWays, type Way } from './ways'
import { YARDS } from './yards'
import { local, OAK_SPAN } from './avenue'
import { CHERRY, WOODS } from './nature/woods'
import { Crowd, within } from './lighten'
import { CLOCK, EARLY, EVER, KINDS, SOLID, SPAN, leaves, shadow, shape, type Kind } from './plants'

export type { Kind } from './plants'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
/** 높이를 직접 준 나무: x, 높이, z, 종류, 크기. 화분과 돋운 화단에 쓴다 */
export type Plant = [number, number, number, Kind, number]
interface Tree { x: number; y: number; z: number; s: number; h: number; turn: number; kind: Kind; hue: number; deep?: boolean; /** 산울타리 한 칸이 땅을 따라 기우는 정도 */ rise?: number }
const inOaks = (p: Point) => { const [s] = local(p); return s > OAK_SPAN[0] && s < OAK_SPAN[1] }
const REACH = 115, FULL = 360, WIDE = 240, MID = 620, CELL = 200, PLAIN = [650, 950], FIRST = -1e4, EVERGREEN: Kind[] = [3, 4, 5, 6, 13, 14, 16, 17]
/** 봄여름에도 선명하게 붉은 단풍나무(다른 단풍은 여름에 검붉다): 복지관 앞. 색은 거리뷰에서 */
const CRIMSON: Point[] = [[5.1, -175.2]], BLAZE: Record<Season, [number, number, number]> = { spring: [.012, .74, .38], summer: [.02, .68, .33], autumn: [.004, .78, .36], winter: [.02, .74, .37] }
/** 가벼운 모드에서 바꿔 그리는 수: 아주 자세한 나무, 그 바깥의 나무, 떨기. 떨기가 나무 몫을 차지하면 스무 걸음 앞에서 나무가 바뀌어 보인다 */
const ROOM = 1.5, FEW = { near: 90, mid: 150, low: 50 }
/** 먼 나무 모양 한 벌: 가까운 구역부터 */
type Forms = [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry]

/** 멀리 있는 나무는 가볍게, 걷는 사람 둘레만 자세히 그린다. 길가 나무 말고는 자리를 어림한 장식. */
export class Trees {
  readonly group = new THREE.Group()
  list: Tree[] = []
  /** 먼 나무는 구역마다 따로 묶어 화면 밖 구역을 통째로 건너뛴다 */
  private readonly far: THREE.InstancedMesh[] = []
  private readonly home: THREE.InstancedMesh[] = []
  private readonly full: THREE.InstancedMesh[]
  /** 자세한 나무 바로 바깥: 잎 다발을 듬성듬성 크게 꽂은 나무 */
  private readonly half: THREE.InstancedMesh[]
  private readonly coats: { mid: THREE.Material; flat: THREE.Material; depths: THREE.Material[] }
  private readonly index: number[] = []
  /** 가까운 나무: 보이는 것만 추려 그린다. 뒤는 쓰는 개수 */
  private readonly crowds: [Crowd, number][] = []
  private hidden: number[] = []
  /** 자세히 그리는 나무와 그 모양: 2 아주 자세한 것, 1 그 바깥 */
  private tier = new Map<number, 1 | 2>()
  /** 바꿔 그리기가 끝나는 때 */
  private until = 0
  private readonly matrix = new THREE.Matrix4()
  private season: Season = 'summer'
  constructor(campus: CampusId, data: MapData, street: Street, private readonly ground: Ground, buildings: Point[][], private readonly blocked: (x: number, z: number) => boolean, private readonly light: boolean, private readonly level: (x: number, z: number) => number, plants: Plant[] = [], ways: Way[] = [], glow?: { map: THREE.Texture; box: THREE.Vector3 }) {
    this.summer = campus === 'nature'; this.plant(campus, data, street, buildings)
    plants.forEach(([x, y, z, kind, s], i) => { const hue = (i * .618 + .3) % 1; this.list.push({ x, y: y + .15, z, s: s * (.94 + hue * .12), h: .95 + hue * .1, turn: i * 2.4, kind, hue }) }); this.list = clearWays(this.list, ways, level, (x, z) => !blocked(x, z))
    const make = (kind: Kind, detail: boolean, count: number, look: THREE.Material, form: THREE.BufferGeometry) => { const mesh = new THREE.InstancedMesh(form, look, count); mesh.castShadow = detail || !light; mesh.receiveShadow = true; mesh.count = detail ? 0 : count; mesh.frustumCulled = !detail; mesh.userData.kind = kind; mesh.setColorAt(0, new THREE.Color()); mesh.customDepthMaterial = depths[EVERGREEN.includes(kind) ? 1 : 0]; this.group.add(mesh); return mesh }
    const lamps = glow && { ...glow, level: this.lit }, look = leaves('near', { value: 0 }, lamps), thin = look.userData.thin, mid = leaves('mid', thin, lamps), flat = SOLID ? leaves('far', thin, lamps) : mid, depths = [shadow(thin), shadow(EVER), shadow(EVER, true)]; this.coats = { mid, flat, depths }; const spare = { looks: [mid, flat], shades: depths }
    const cells = new Map<string, number[]>(), wide = (kind: Kind) => kind > (campus === 'human' ? 10 : 4) ? CELL * 2 : CELL; // 드문 종류는 구역을 넓게 잡아 그리는 횟수를 줄인다
    const bare = this.list.map(t => (t.kind === 0 || t.kind === 3) && (t.deep || !inRing(t.x, t.z, data.site) && edgeDistance(t.x, t.z, data.site) > 90)) // 숲속과 캠퍼스에서 먼 숲은 줄기 없이
    this.list.forEach((t, i) => { const key = [t.kind, bare[i] ? 1 : 0, Math.floor(t.x / wide(t.kind)), Math.floor(t.z / wide(t.kind))].join(), have = cells.get(key); if (have) have.push(i); else cells.set(key, [i]) })
    // 먼 나무는 세 벌: 잎을 오려 쓰는 것, 더 멀면 오려 내지 않는 다섯모, 네모
    const pair = (kind: Kind, rough: boolean): Forms => [0, 5, 4].map(corners => shape(kind, false, rough, 1, false, corners)) as Forms, forms = KINDS.map(kind => pair(kind, false)), rough: Partial<Record<Kind, Forms>> = { 0: pair(0, true), 3: pair(3, true) }
    for (const items of cells.values()) { const { kind } = this.list[items[0]], set = bare[items[0]] ? rough[kind]! : forms[kind], mesh = make(kind, false, items.length, mid, set[0]); mesh.userData.forms = set; Object.assign(mesh.userData, spare); this.far.push(mesh); items.forEach((i, at) => { this.home[i] = mesh; this.index[i] = at; this.put(mesh, i, at, 1) }); mesh.computeBoundingSphere() }
    this.full = KINDS.map(kind => make(kind, true, (light ? FEW.near : FULL) * ROOM, look, shape(kind, true))); this.half = KINDS.map(kind => make(kind, true, (light ? FEW.mid + FEW.low : MID) * ROOM, mid, shape(kind, true, false, .3))); if (EARLY) { this.full.forEach(mesh => { mesh.renderOrder = FIRST * 3 }); this.half.forEach(mesh => { mesh.renderOrder = FIRST * 2 }) } this.crowds.push(...[...this.full, ...this.half].map((mesh): [Crowd, number] => [new Crowd(mesh), 0])); this.setSeason('summer')
  }
  /** when: 나타나기(+)나 사라지기(-) 시작한 때. 0이면 늘 있다 */
  private put(mesh: THREE.InstancedMesh, i: number, at: number, on: number, when = 0) { const t = this.list[i]; this.matrix.compose(new THREE.Vector3(t.x, t.y - .15, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean(t), t.turn, 0, 'XYZ')), t.kind === 17 ? new THREE.Vector3(t.s * on, t.s * t.h * on, t.s * on) : new THREE.Vector3(t.s * on * (.86 + t.hue * .3), t.s * t.h * on, t.s * on * (1.14 - t.hue * .28))); if (t.rise) this.matrix.elements[1] = t.rise * t.s * on; this.matrix.elements[3] = when; mesh.setMatrixAt(at, this.matrix) }
  /** 자연캠 여름 잎: 2025년 거리뷰 열여섯 자리의 평균색에 맞춰 푸른 기를 더하고 노란 기를 뺀다 */
  private readonly summer: boolean
  private paint(mesh: THREE.InstancedMesh, i: number, at: number) {
    const t = this.list[i], c = new THREE.Color(), h = t.hue, season = this.season
    if (t.kind === 4 || t.kind === 17) c.setHSL(.268 + h * .05, .34, .16 + h * .065); else if (t.kind === 14) c.setHSL(.3 + h * .03, .33, .19 + h * .05); else if (t.kind === 13 && t.s > 1.5) c.setHSL(.27 + h * .04, .34, .2 + h * .06); /* 크게 자란 향나무는 누런 풀빛 */ else if (t.kind === 13) c.setHSL(.39 + h * .05, .15, .27 + h * .06); else if (t.kind === 5) c.setHSL(.33 + h * .05, .28, .165 + h * .05); else if (t.kind === 3 || t.kind === 6 || t.kind === 16) c.setHSL(.275 + h * .05, .27, .155 + h * .06); else if (season === 'winter') c.setHSL(.08, .14, .36 + h * .08)
    else if (t.kind === 11 && CRIMSON.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < 1)) c.setHSL(...BLAZE[season])
    else if (t.kind === 11) season === 'autumn' ? c.setHSL(...turned(t.kind, h)) : c.setHSL(h < .25 ? .04 + h * .1 : .085 + h * .045, .34, .185 + h * .05)
    else if (season === 'spring') { if (t.kind === 1) c.setHSL(.952 + h * .02, .86, .87 + h * .05); else c.setHSL(.205 + h * .045, .48, .44 + h * .1) }
    else if (season === 'autumn') c.setHSL(...turned(t.kind, h))
    else if (t.kind === 8 || t.kind === 12 || t.kind === 15 || t.kind === 18) c.setHSL(.25 + h * .04, .46, .37 + h * .09)
    else if (t.kind === 9) c.setHSL(.248 + h * .035, .48, .32 + h * .09)
    else c.setHSL((t.kind === 2 ? .262 : t.kind === 7 ? .262 : .25) + h * .055, t.kind === 7 ? .34 : .39, (t.kind === 2 ? .185 : t.kind === 7 ? .205 : .205) + h * .085)
    if (this.summer && season === 'summer' && t.kind !== 11) { if (EVERGREEN.includes(t.kind)) { c.r *= 1.08; c.b *= 1.1 } else { const l = .88 + (h * 7.3 % 1) * .3; c.r *= .92 * l; c.g *= .87 * l; c.b *= 1.12 * l } }
    else if (!this.summer && season === 'summer' && (t.kind === 0 || t.kind === 2 || t.kind === 10)) c.multiplyScalar(t.kind === 10 ? 1.3 : .8 + (h * 7.3 % 1) * .22) // 인문캠 큰 나무는 거리뷰에서 더 짙다
    mesh.setColorAt(at, c)
  }
  private readonly lit = { value: 0 }
  /** 밤에 길가 등이 나무를 비추는 세기 */
  setLights(level: number) { this.lit.value = level * 2.2 }
  setSeason(season: Season) {
    this.season = season; for (const mesh of this.far) this.dress(mesh, mesh.geometry === (mesh.userData.forms as Forms)[0])
    this.list.forEach((_, i) => this.paint(this.home[i], i, this.index[i])); this.far.forEach(mesh => { if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true })
    ;(this.full[0].material as THREE.Material).userData.thin.value = season === 'winter' ? 1 : 0
    const at = this.last; this.last = null; if (at) this.focus(...at)
  }
  private readonly tiny = shape(4, false, true, 1, false, 4)
  /** 화면과 그림자에 드는 가까운 나무만 그린다 */
  cull(view: THREE.Frustum | null, sun: THREE.Frustum | null) { for (const [crowd, all] of this.crowds) if (all) crowd.cull(all, view, sun) }
  /** 나무를 가까운 것부터, 땅과 건물보다 먼저 그려 가려질 바닥을 칠하지 않게 한다. 먼 구역은 오려 내지 않는 잎으로, 떨기나무는 몇 점으로만 보이니 잎 다발 둘로 바꿔 그린다 */
  thin(eye: THREE.Vector3) {
    for (const mesh of this.far) if (mesh.boundingSphere) {
      const { kind, forms } = mesh.userData as { kind: Kind; forms: Forms }, { center, radius } = mesh.boundingSphere, away = eye.distanceTo(center) - radius, step = away > PLAIN[1] ? 2 : away > PLAIN[0] ? 1 : 0
      const form = kind === 4 && away > 260 ? this.tiny : forms[step]; if (mesh.geometry !== form) { mesh.geometry = form; this.dress(mesh, form === forms[0]) }
      if (EARLY) mesh.renderOrder = FIRST + away
    }
  }
  /** 잎을 오려 쓸지, 통째로 쓸지. 잎이 진 나무는 멀어도 잔가지 그림을 오려 써야 비쳐 보인다 */
  private dress(mesh: THREE.InstancedMesh, near: boolean) {
    const { mid, flat, depths } = this.coats, ever = EVERGREEN.includes(mesh.userData.kind), cut = near || flat === mid || this.season === 'winter' && !ever
    mesh.material = cut ? mid : flat; mesh.customDepthMaterial = depths[!cut ? 2 : ever ? 1 : 0]
  }
  private last: Point | null = null
  /** 걷는 사람 둘레의 나무만 자세한 모양으로 바꾼다 */
  focus(x: number, z: number, on = true) {
    if (this.light && this.list.length > 4000 && !on) return
    if (this.last && on && Math.hypot(this.last[0] - x, this.last[1] - z) < 14) return
    const { light, last } = this, before = this.tier, now = Math.max(CLOCK.value, .001), soft = on && last && Math.hypot(last[0] - x, last[1] - z) < 45 ? now : 0, low = (i: number) => light && (this.list[i].kind === 4 || this.list[i].kind === 17)
    const after = this.tier = new Map<number, 1 | 2>(), touched = new Set<THREE.InstancedMesh>(); this.last = on ? [x, z] : null
    const tiers: { cap: number; reach: number; bush: boolean; as: 1 | 2 }[] = light ? [{ as: 2, cap: FEW.near, reach: REACH, bush: false }, { as: 1, cap: FEW.mid, reach: REACH, bush: false }, { as: 1, cap: FEW.low, reach: REACH, bush: true }] : [{ as: 2, cap: FULL, reach: REACH, bush: false }, { as: 1, cap: MID, reach: WIDE, bush: false }]
    if (on) {
      // 낮은 풀은 순서를 뒤로 미뤄 나무가 먼저 자세해지게. 가벼운 모드에서는 숲속 나무도 길가 나무에 가리니 뒤로
      const near = this.list.map((t, i): [number, number] => [i, Math.hypot(t.x - x, t.z - z) * (t.kind === 4 ? t.s < .4 ? 2.5 : 1.4 : light && t.deep ? 1.7 : 1)]).filter(p => p[1] < WIDE).sort((a, b) => a[1] - b[1]), rows = [near.filter(p => !low(p[0])), near.filter(p => low(p[0]))], done = [0, 0]
      for (const { as, cap, reach, bush } of tiers) { const row = rows[+bush]; for (let k = 0; k < cap && done[+bush] < row.length && row[done[+bush]][1] < reach; k++, done[+bush]++) after.set(row[done[+bush]][0], as) }
    }
    // 먼 모양: 자세해지는 나무는 사라지고, 멀어진 나무는 나타난다
    const home = (i: number, on: number, when: number) => { this.put(this.home[i], i, this.index[i], on, when); touched.add(this.home[i]) }
    for (const i of after.keys()) if (!before.has(i) && soft) home(i, 1, -soft); else home(i, 0, 0)
    for (const i of before.keys()) if (!after.has(i)) home(i, 1, soft)
    this.hidden = [...after.keys()]; this.until = soft && soft + SPAN; this.lay(soft ? before : null, soft)
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true
  }
  /** 가까운 나무를 묶음에 채운다. before가 있으면 모양이 바뀐 나무는 예전 모양과 섞어 가며 바꾼다 */
  private lay(before: Map<number, 1 | 2> | null, when: number) {
    const sets = { 1: this.half, 2: this.full }, many = { 1: KINDS.map(() => 0), 2: KINDS.map(() => 0) }
    const add = (i: number, as: 1 | 2, when: number) => { const { kind } = this.list[i], mesh = sets[as][kind], at = many[as][kind]; if (at >= mesh.instanceMatrix.count) return; this.put(mesh, i, at, 1, when); this.paint(mesh, i, at); many[as][kind]++ }
    for (const [i, as] of this.tier) add(i, as, before && before.get(i) !== as ? when : 0)
    if (before) for (const [i, as] of before) if (this.tier.get(i) !== as) add(i, as, -when)
    for (const as of [1, 2] as const) for (const kind of KINDS) { const mesh = sets[as][kind], crowd = this.crowds.find(([c]) => c.mesh === mesh)!; if (!crowd[1] && !many[as][kind]) continue; crowd[1] = mesh.count = many[as][kind]; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
  }
  /** 시계를 맞춘다. 모양이 바뀌는 중이면 참(다시 그려야 한다) */
  tick(now: number) {
    CLOCK.value = now / 1000; if (!this.until) return false
    if (CLOCK.value >= this.until) { this.until = 0; for (const i of this.hidden) { this.put(this.home[i], i, this.index[i], 0); this.home[i].instanceMatrix.needsUpdate = true } this.lay(null, 0) }
    return true
  }
  /** 줄기에 부딪히는지 */
  private stems: Map<number, number[]> | null = null
  /** 길찾기용: 멀리 있어 아직 줄기를 안 그린 나무까지 따져, 줄기가 r 안에 있는지 */
  stands(x: number, z: number, r: number) {
    const key = (i: number, j: number) => i * 4096 + j, i = Math.floor(x / 4), j = Math.floor(z / 4)
    if (!this.stems) { this.stems = new Map(); this.list.forEach((t, n) => { if (t.kind === 4 || t.kind === 17) return; const k = key(Math.floor(t.x / 4), Math.floor(t.z / 4)), cell = this.stems!.get(k); if (cell) cell.push(n); else this.stems!.set(k, [n]) }) }
    for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const n of this.stems.get(key(a, c)) ?? []) { const t = this.list[n]; if (Math.hypot(x - t.x, z - t.z) < r + .17 * t.s) return true }
    return false
  }
  /** 떨기나 낮은 가지 속인지 */
  bushy(x: number, z: number, level: number) { return this.list.some(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4 && t.kind === 4 && t.y < level + 1.8 && t.y + 1.9 * t.s > level && Math.hypot(t.x - x, t.z - z) < 1.2 * t.s + .4) }
  trunk(x: number, z: number, r: number): Point | null { for (const i of this.hidden) { const t = this.list[i], d = Math.hypot(x - t.x, z - t.z), m = r + .17 * t.s; if (t.kind !== 4 && d < m && d > .001) return [t.x + (x - t.x) / d * m, t.z + (z - t.z) / d * m] } return null }

  private plant(campus: CampusId, data: MapData, street: Street, buildings: Point[][]) {
    // 비탈에서 줄기의 아래쪽 모서리가 뜨지 않게 줄기 둘레의 가장 낮은 땅까지 묻는다. 마당 위의 나무와 떨기는 그대로
    const foot = (x: number, z: number, kind: Kind, s: number) => { const y = this.level(x, z), r = .24 * s, at = (dx: number, dz: number) => this.ground.at(x + dx, z + dz); return low(kind) || y > at(0, 0) + .05 ? y : Math.max(y - .7, Math.min(y, at(r, 0), at(-r, 0), at(0, r), at(0, -r)) - .03) }
    let seed = 7; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, { list } = this, yard = YARDS[campus], own = (x: number, z: number, kind: Kind, s: number, tall = 1) => list.push({ x, y: foot(x, z, kind, s), z, s, h: (.95 + random() * .12) * tall, turn: random() * 6.3, kind, hue: random() })
    for (const t of yard.trees) own(...t)
    for (const h of yard.hedges) if (h.flat) { const wide = h.size; for (let i = 1; i < h.line.length; i++) { const [a, b] = [h.line[i - 1], h.line[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / wide / .92)); for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; const end = (g: number) => this.level(a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g), low = end(j / n), high = end((j + 1) / n), rise = (high - low) / d * n; list.push({ x, y: (low + high) / 2, z, s: wide, h: h.flat / wide, rise: Math.abs(rise) < .5 ? rise : 0, turn: -Math.atan2(b[1] - a[1], b[0] - a[0]), kind: 17, hue: .5 + .16 * Math.sin(x * .9 + z * .55) }) } } } else for (const p of walkAlong(h.line, h.gap ?? h.size * 1.15, .1)) own(p[0] + random() * .1, p[1] + random() * .1, 4, h.size * (.9 + random() * .25))
    const bare = within(yard.clear), gate = campuses[campus].gate.at, add = (x: number, z: number, kind: Kind, s = .8 + random() * .5, tall = 1) => { if (!this.blocked(x, z) && !bare(x, z) && Math.hypot(x - gate[0], z - gate[1]) > 9) list.push({ x, y: foot(x, z, kind, s), z, s, h: (.9 + random() * .25) * tall, turn: random() * 6.3, kind, hue: random() }) }
    // 길가 나무
    const row = (line: Point[], gap: number, kind: Kind, s: number, tall = 1) => { for (const p of walkAlong(line, gap, 4)) if (!(kind === 12 && inOaks(p)) && !(campus === 'human' && street.stops.some(o => Math.hypot(o.x - p[0], o.z - p[1]) < 2.9)) && !street.crossings.some(c => Math.hypot(c.x - p[0], c.z - p[1]) < c.w / 2 + 4) && !street.lanes.some(l => l.w >= 5 && l.box[0] < p[0] && l.box[2] > p[0] && l.box[1] < p[1] && l.box[3] > p[1] && near(l.p, p) < l.w / 2 + .5)) add(...p, kind === 12 && p[0] > -118 ? 10 : kind, s * (.9 + random() * .25), kind === 12 && p[0] > -118 ? 1.42 : tall) } // 도서관 골목 동쪽은 양쪽 다 버즘나무
    for (const l of street.lanes) { if (campus === 'human' && l.k === 'tertiary') for (const s of [-1, 1]) row(shift(l.p, s * (l.w / 2 + 1.5)), 8.5, l.drawn ? s > 0 || l.w < 9 ? 10 : 12 : 8, l.drawn ? s > 0 ? .8 : 1 : .95, l.drawn && s > 0 ? 1.42 : 1); if (campus === 'nature' && l.campus && l.w >= 9) for (const s of [-1, 1]) row(shift(l.p, s * (l.w / 2 + l.side + .8)), 7.5, 1, .95) }
    if (campus === 'nature') for (const l of street.lanes) if (l.w >= 5 && l.w < 9) for (const s of [-1, 1]) for (const p of walkAlong(shift(l.p, s * (l.w / 2 + l.side + 2.4)), 6.8, 3)) if (CHERRY.some(ring => inRing(p[0], p[1], ring)) && !street.lanes.some(o => o.box[0] - 2 < p[0] && o.box[2] + 2 > p[0] && o.box[1] - 2 < p[1] && o.box[3] + 2 > p[1] && near(o.p, p) < o.w / 2 + 1)) { const pine = p[0] < -122 && p[1] < -100 && inRing(p[0], p[1], CHERRY[1]) && [[-5, 5.6], [-3.4, 7]].some(([a, c]) => near(l.p, [p[0] + a, p[1] + c]) < 2.6); add(...p, pine ? 16 : 1, (pine ? .72 : p[0] > 120 && p[1] > 20 && (p[0] > 214 || p[1] > 140.6 - p[0] * .2) ? 1.5 : 1.05) + random() * .3) }
    if (campus === 'human') { for (const [x, z] of [[-232, 311], [-229, 315], [-225, 325], [-219, 328], [-228, 322], [-222, 331], [-209, 320], [-203, 317], [-234, 304]]) add(x, z, 3, 1.05); for (let x = -392; x < -304; x += 8.5) add(x, 294.5, 2, .85); for (const [x, z] of [[-342, 428], [-334, 425], [-318, 427], [-346, 440], [-336, 446], [-322, 443], [-264, 336], [-265, 346], [-265, 356], [-272, 374], [-284, 380]]) add(x, z, 0, .7) }
    else for (const [x, z] of [[122, -44], [130, -38], [138, -48], [146, -42], [88, -52], [92, -44], [84, -60], [98, -58], [30, -60], [38, -52], [18, -50], [26, -40], [54, -26], [44, -20], [150, -22], [156, -30], [160, -12], [92, -20]]) add(x, z, random() < .4 ? 3 : 1, .9)
    // 숲: 녹지 모양을 그려 두고 그 안에 흩뿌린다
    const span = data.box[2] - data.box[0], size = Math.round(span / 2), canvas = document.createElement('canvas'); canvas.width = canvas.height = size
    const c = canvas.getContext('2d', { willReadFrequently: true })!; c.scale(.5, .5); c.translate(-data.box[0], -data.box[1]); c.lineJoin = c.lineCap = 'round'
    const draw = (ring: Point[], color: string, line: number, close = true) => { trace(ring, c, close); c.lineWidth = line; c.strokeStyle = c.fillStyle = color; if (close) c.fill(); if (line) c.stroke() }
    c.fillStyle = campus === 'nature' ? '#2c2c2c' : '#000'; c.fillRect(data.box[0], data.box[1], span, span)
    if (campus === 'nature') { draw(data.site, '#5a5a5a', 0); draw([[-640, -90], [-300, -150], [-80, -90], [-70, 40], [-120, 90], [-240, 150], [-420, 200], [-640, 160]], '#fff', 0); draw([[250, 60], [700, 40], [700, 730], [-660, 730], [-560, 240], [-420, 300], [-250, 440], [-60, 460], [0, 260], [100, 160], [230, 110]], '#eee', 0) }
    for (const a of data.areas) if (['wood', 'scrub'].includes(a.k)) draw(a.p, '#fff', 0); else if (['park', 'garden', 'grass'].includes(a.k)) draw(a.p, '#666', 0)
    if (campus === 'human') { draw(data.site, '#222', 0); draw([[-420, 240], [-262, 190], [-248, 178], [-246, 246], [-300, 254], [-420, 272]], '#aaa', 0); draw([[-205, 312], [-160, 290], [-140, 262], [-126, 262], [-128, 272], [-176, 312], [-206, 336]], '#ccc', 0) }
    for (const a of data.areas) if (['pitch', 'track', 'water', 'parking', 'farmland', 'allotments', 'playground'].includes(a.k)) draw(a.p, '#000', a.k === 'track' ? 30 : 6)
    for (const ring of buildings) draw(ring, '#000', 8)
    for (const l of street.lanes) draw(l.p, '#000', l.w + l.side * 2 + 3, false)
    const mask = c.getImageData(0, 0, size, size).data, tries = campus === 'nature' ? 52000 : 16000
    const free = (x: number, z: number) => mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] > 0, woods = campus === 'nature' ? WOODS : [], roofs = buildings.map(ring => ({ ring, at: [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))] }))
    for (const { ring, gap, pine, mown, leaf = 0 } of woods) {
      const step = gap * (this.light ? 1.6 : 1), xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
      for (let z = Math.min(...zs); z < Math.max(...zs); z += step) for (let x = Math.min(...xs); x < Math.max(...xs); x += step) { const px = x + (random() - .5) * step * .9, pz = z + (random() - .5) * step * .9; if (!inRing(px, pz, ring) || !free(px, pz)) continue; const n = list.length, size = 1.35 + random() * .65; if (roofs.some(({ at: [x0, z0, x1, z1], ring: roof }) => px > x0 - 7 && px < x1 + 7 && pz > z0 - 7 && pz < z1 + 7 && edgeDistance(px, pz, roof) < size * 3.2 + .6)) continue; const rim = edgeDistance(px, pz, ring) < 9 || [[8, 0], [-8, 0], [0, 8], [0, -8]].some(([a, c]) => !free(px + a, pz + c)); add(px, pz, random() < pine ? 3 : leaf, size); if (list.length > n && !rim) list[n].deep = true
        if (!this.light && !mown) for (let i = rim ? 1 : random() < .3 ? 1 : 0; i--;) { const bx = px + (random() - .5) * step, bz = pz + (random() - .5) * step; if (free(bx, bz) && free(bx + 3, bz) && free(bx - 3, bz) && free(bx, bz + 3) && free(bx, bz - 3)) add(bx, bz, 4, rim ? .8 + random() * .9 : .6 + random() * .7) } }
    }
    const wooded = within(woods.map(w => w.ring)), limit = list.length + (this.light ? 3500 : campus === 'nature' ? 12000 : 14000)
    for (let i = 0; i < tries && list.length < limit; i++) { const x = data.box[0] + random() * span, z = data.box[1] + random() * span, chance = mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] / 255; if (random() < chance * .55 && !wooded(x, z)) add(x, z, random() < (chance > .8 ? .3 : .12) ? 3 : inRing(x, z, data.site) && random() < .25 ? 1 : 0, .75 + random() * .7 + (chance > .8 ? .25 : 0)) }
  }
}
/** 저마다 조금씩 기운 줄기. 소나무가 더 기운다 */
const lean = (t: Tree) => t.kind === 17 ? 0 : (t.kind === 4 || t.kind === 5 || t.kind === 7 || t.kind >= 13 ? .02 : t.kind === 3 ? .16 : .09) * Math.sin(t.hue * 97 + t.turn * 13)
function near(line: Point[], p: Point) { let best = 1e9; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t)) } return best }
