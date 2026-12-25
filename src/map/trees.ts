import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campuses, type CampusId, type Point } from './campus'
import { edgeDistance, inRing, type Ground, type MapData } from './geo'
import { trace } from './paint'
import { walkAlong } from './props'
import { shift, type Street } from './street'
import { clearWays, type Way } from './ways'
import { YARDS } from './yards'
import { local, OAK_SPAN } from './avenue'
import { CHERRY, WOODS } from './nature/woods'
import { Crowd, within } from './lighten'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
/** 나무 종류: 잎나무, 벚나무, 은행나무, 소나무, 낮은 덤불, 향나무, 옆으로 퍼진 소나무, 메타세쿼이아, 성긴 길가 나무, 좁고 높은 은행나무, 버즘나무, 붉은 단풍나무, 층층이 뾰족한 대왕참나무, 좁고 뾰족한 푸른 향나무 */
export type Kind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15
const KINDS: Kind[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
/** 높이를 직접 준 나무: x, 높이, z, 종류, 크기. 화분과 돋운 화단에 쓴다 */
export type Plant = [number, number, number, Kind, number]
interface Tree { x: number; y: number; z: number; s: number; h: number; turn: number; kind: Kind; hue: number; deep?: boolean }
const inOaks = (p: Point) => { const [s] = local(p); return s > OAK_SPAN[0] && s < OAK_SPAN[1] }
const REACH = 115, FULL = 360, WIDE = 240, MID = 620, CELL = 200, PATCH = 18 / 256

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
  private readonly index: number[] = []
  /** 가까운 나무: 보이는 것만 추려 그린다. 뒤는 쓰는 개수 */
  private readonly crowds: [Crowd, number][] = []
  private hidden: number[] = []
  private readonly matrix = new THREE.Matrix4()
  private season: Season = 'summer'
  constructor(campus: CampusId, data: MapData, street: Street, private readonly ground: Ground, buildings: Point[][], private readonly blocked: (x: number, z: number) => boolean, private readonly light: boolean, private readonly level: (x: number, z: number) => number, plants: Plant[] = [], ways: Way[] = []) {
    this.plant(campus, data, street, buildings)
    plants.forEach(([x, y, z, kind, s], i) => { const hue = (i * .618 + .3) % 1; this.list.push({ x, y: y + .15, z, s: s * (.94 + hue * .12), h: .95 + hue * .1, turn: i * 2.4, kind, hue }) }); this.list = clearWays(this.list, ways, level, (x, z) => !blocked(x, z))
    const make = (kind: Kind, detail: boolean, count: number, look: THREE.Material, form: THREE.BufferGeometry) => { const mesh = new THREE.InstancedMesh(form, look, count); mesh.castShadow = detail || !light; mesh.receiveShadow = true; mesh.count = detail ? 0 : count; mesh.frustumCulled = !detail; mesh.userData.kind = kind; mesh.setColorAt(0, new THREE.Color()); const falls = ![3, 4, 5, 6, 14].includes(kind); if (detail || falls) mesh.customDepthMaterial = shadow(detail, falls ? look.userData.thin : { value: 0 }); this.group.add(mesh); return mesh }
    const cells = new Map<string, number[]>(); const wild = (t: Tree) => (t.kind === 0 || t.kind === 3) && (t.deep || !inRing(t.x, t.z, data.site) && edgeDistance(t.x, t.z, data.site) > 90) // 숲속과 캠퍼스에서 먼 숲은 줄기 없이
    this.list.forEach((t, i) => { const key = [t.kind, wild(t) ? 1 : 0, Math.floor(t.x / CELL), Math.floor(t.z / CELL)].join(), have = cells.get(key); if (have) have.push(i); else cells.set(key, [i]) })
    const plain = leaves(false), forms = KINDS.map(kind => shape(kind, false)), close = leaves(true), rough: Partial<Record<Kind, THREE.BufferGeometry>> = { 0: shape(0, false, true), 3: shape(3, false, true) }
    for (const items of cells.values()) { const { kind } = this.list[items[0]], mesh = make(kind, false, items.length, plain, wild(this.list[items[0]]) ? rough[kind]! : forms[kind]); this.far.push(mesh); items.forEach((i, at) => { this.home[i] = mesh; this.index[i] = at; this.put(mesh, i, at, 1) }); mesh.computeBoundingSphere() }
    this.full = KINDS.map(kind => make(kind, true, FULL, close, shape(kind, true))); this.half = light ? [] : KINDS.map(kind => make(kind, true, MID, close, shape(kind, true, false, .3))); this.crowds.push(...[...this.full, ...this.half].map((mesh): [Crowd, number] => [new Crowd(mesh), 0])); this.setSeason('summer')
  }
  private put(mesh: THREE.InstancedMesh, i: number, at: number, on: number) { const t = this.list[i]; mesh.setMatrixAt(at, this.matrix.compose(new THREE.Vector3(t.x, t.y - .15, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean(t), t.turn, 0, 'XYZ')), new THREE.Vector3(t.s * on * (.86 + t.hue * .3), t.s * t.h * on, t.s * on * (1.14 - t.hue * .28)))) }
  private paint(mesh: THREE.InstancedMesh, i: number, at: number) {
    const t = this.list[i], c = new THREE.Color(), h = t.hue, season = this.season
    if (t.kind === 4) c.setHSL(.268 + h * .05, .36, .185 + h * .08); else if (t.kind === 14) c.setHSL(.3 + h * .03, .33, .19 + h * .05); else if (t.kind === 13) c.setHSL(.39 + h * .05, .15, .27 + h * .06); else if (t.kind === 5) c.setHSL(.33 + h * .05, .3, .2 + h * .06); else if (t.kind === 3 || t.kind === 6) c.setHSL(.285 + h * .06, .3, .185 + h * .075); else if (season === 'winter') c.setHSL(.08, .14, .36 + h * .08)
    else if (t.kind === 11) c.setHSL((season === 'autumn' ? .985 : .99) + h * .055, season === 'autumn' ? .66 : .34, (season === 'autumn' ? .36 : .17) + h * .06)
    else if (season === 'spring') { if (t.kind === 1) c.setHSL(.95 + h * .02, .62, .84 + h * .06); else c.setHSL(.23 + h * .04, .42, .4 + h * .08) }
    else if (season === 'autumn') { if (t.kind === 2 || t.kind === 9) c.setHSL(.125 + h * .02, .8, .47 + h * .06); else if (t.kind === 1) c.setHSL(.02 + h * .05, .6, .36 + h * .08); else c.setHSL(.04 + h * .13, .52, .34 + h * .08) }
    else if (t.kind === 8 || t.kind === 12 || t.kind === 15) c.setHSL(.245 + h * .035, .46, .33 + h * .08)
    else if (t.kind === 9) c.setHSL(.248 + h * .035, .48, .32 + h * .09)
    else c.setHSL((t.kind === 2 ? .262 : t.kind === 7 ? .262 : .25) + h * .055, t.kind === 7 ? .36 : .43, (t.kind === 2 ? .215 : t.kind === 7 ? .205 : .245) + h * .095)
    mesh.setColorAt(at, c)
  }
  setSeason(season: Season) {
    this.season = season; this.list.forEach((_, i) => this.paint(this.home[i], i, this.index[i])); this.far.forEach(mesh => { if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true })
    for (const mesh of [...this.far, ...this.full, ...this.half]) (mesh.material as THREE.Material).userData.thin.value = season === 'winter' ? !this.far.includes(mesh) ? 1.01 : .62 : 0
    const at = this.last; this.last = null; if (at) this.focus(...at)
  }
  private readonly tiny = tuft()
  private readonly bush = shape(4, false)
  /** 화면과 그림자에 드는 가까운 나무만 그린다 */
  cull(view: THREE.Frustum | null, sun: THREE.Frustum | null) { for (const [crowd, all] of this.crowds) if (all) crowd.cull(all, view, sun) }
  /** 먼 구역의 떨기나무는 몇 점으로만 보이니 네 면짜리로 바꿔 그린다 */
  thin(eye: THREE.Vector3) {
    for (const mesh of this.far) if (mesh.userData.kind === 4 && mesh.boundingSphere) { const { center, radius } = mesh.boundingSphere, form = eye.distanceTo(center) - radius > 260 ? this.tiny : this.bush; if (mesh.geometry !== form) mesh.geometry = form }
  }
  private last: Point | null = null
  /** 걷는 사람 둘레의 나무만 자세한 모양으로 바꾼다 */
  focus(x: number, z: number, on = true) {
    if (this.light && this.list.length > 4000 && !on) return
    if (this.last && on && Math.hypot(this.last[0] - x, this.last[1] - z) < 14) return
    const touched = new Set(this.hidden.map(i => this.home[i])); for (const i of this.hidden) this.put(this.home[i], i, this.index[i], 1); this.hidden = []; this.last = on ? [x, z] : null
    const tiers = [{ meshes: this.full, cap: this.light ? 90 : FULL, reach: REACH, counts: KINDS.map(() => 0) }, { meshes: this.half, cap: this.light ? 0 : MID, reach: WIDE, counts: KINDS.map(() => 0) }]
    // 낮은 풀은 순서를 뒤로 미뤄 나무가 먼저 자세해지게
    if (on) {
      const near = this.list.map((t, i): [number, number] => [i, Math.hypot(t.x - x, t.z - z) * (t.kind === 4 ? t.s < .4 ? 2.5 : 1.4 : 1)]).filter(p => p[1] < WIDE).sort((a, b) => a[1] - b[1]); let done = 0
      for (const { meshes, cap, reach, counts } of tiers) for (let k = 0; k < cap && done < near.length && near[done][1] < reach; k++, done++) { const i = near[done][0], { kind } = this.list[i]; this.put(this.home[i], i, this.index[i], 0); this.put(meshes[kind], i, counts[kind], 1); this.paint(meshes[kind], i, counts[kind]); counts[kind]++; this.hidden.push(i); touched.add(this.home[i]) }
    }
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true
    for (const { meshes, counts } of tiers) for (const kind of KINDS) { const mesh = meshes[kind]; if (!mesh) continue; const crowd = this.crowds.find(([c]) => c.mesh === mesh)!; if (!crowd[1] && !counts[kind]) continue; crowd[1] = mesh.count = counts[kind]; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
  }
  /** 줄기에 부딪히는지 */
  private stems: Map<number, number[]> | null = null
  /** 길찾기용: 멀리 있어 아직 줄기를 안 그린 나무까지 따져, 줄기가 r 안에 있는지 */
  stands(x: number, z: number, r: number) {
    const key = (i: number, j: number) => i * 4096 + j, i = Math.floor(x / 4), j = Math.floor(z / 4)
    if (!this.stems) { this.stems = new Map(); this.list.forEach((t, n) => { if (t.kind === 4) return; const k = key(Math.floor(t.x / 4), Math.floor(t.z / 4)), cell = this.stems!.get(k); if (cell) cell.push(n); else this.stems!.set(k, [n]) }) }
    for (let a = i - 1; a <= i + 1; a++) for (let c = j - 1; c <= j + 1; c++) for (const n of this.stems.get(key(a, c)) ?? []) { const t = this.list[n]; if (Math.hypot(x - t.x, z - t.z) < r + .17 * t.s) return true }
    return false
  }
  /** 떨기나 낮은 가지 속인지 */
  bushy(x: number, z: number, level: number) { return this.list.some(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4 && t.kind === 4 && t.y < level + 1.8 && t.y + 1.9 * t.s > level && Math.hypot(t.x - x, t.z - z) < 1.2 * t.s + .4) }
  trunk(x: number, z: number, r: number): Point | null { for (const i of this.hidden) { const t = this.list[i], d = Math.hypot(x - t.x, z - t.z), m = r + .17 * t.s; if (t.kind !== 4 && d < m && d > .001) return [t.x + (x - t.x) / d * m, t.z + (z - t.z) / d * m] } return null }

  private plant(campus: CampusId, data: MapData, street: Street, buildings: Point[][]) {
    let seed = 7; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, { list, ground } = this, yard = YARDS[campus], own = (x: number, z: number, kind: Kind, s: number, tall = 1) => list.push({ x, y: this.level(x, z), z, s, h: (.95 + random() * .12) * tall, turn: random() * 6.3, kind, hue: random() })
    for (const t of yard.trees) own(...t)
    for (const h of yard.hedges) for (const p of walkAlong(h.line, h.gap ?? h.size * 1.15, .1)) own(p[0] + random() * .1, p[1] + random() * .1, 4, h.size * (.9 + random() * .25))
    const bare = within(yard.clear), gate = campuses[campus].gate.at, add = (x: number, z: number, kind: Kind, s = .8 + random() * .5) => { if (!this.blocked(x, z) && !bare(x, z) && Math.hypot(x - gate[0], z - gate[1]) > 9) list.push({ x, y: ground.at(x, z), z, s, h: .9 + random() * .25, turn: random() * 6.3, kind, hue: random() }) }
    // 길가 나무
    const row = (line: Point[], gap: number, kind: Kind, s: number) => { for (const p of walkAlong(line, gap, 4)) if (!(kind === 12 && inOaks(p)) && !(campus === 'human' && street.stops.some(o => Math.hypot(o.x - p[0], o.z - p[1]) < 2.9)) && !street.crossings.some(c => Math.hypot(c.x - p[0], c.z - p[1]) < c.w / 2 + 4) && !street.lanes.some(l => l.w >= 5 && l.box[0] < p[0] && l.box[2] > p[0] && l.box[1] < p[1] && l.box[3] > p[1] && near(l.p, p) < l.w / 2 + .5)) add(...p, kind, s * (.9 + random() * .25)) }
    for (const l of street.lanes) { if (campus === 'human' && l.k === 'tertiary') for (const s of [-1, 1]) row(shift(l.p, s * (l.w / 2 + 1.5)), 8.5, l.drawn ? s > 0 || l.w < 9 ? 10 : 12 : 8, l.drawn ? 1 : .95); if (campus === 'nature' && l.campus && l.w >= 9) for (const s of [-1, 1]) row(shift(l.p, s * (l.w / 2 + l.side + .8)), 7.5, 1, .95) }
    if (campus === 'nature') for (const l of street.lanes) if (l.w >= 5 && l.w < 9) for (const s of [-1, 1]) for (const p of walkAlong(shift(l.p, s * (l.w / 2 + l.side + 2.4)), 6.8, 3)) if (CHERRY.some(ring => inRing(p[0], p[1], ring)) && !street.lanes.some(o => o.box[0] - 2 < p[0] && o.box[2] + 2 > p[0] && o.box[1] - 2 < p[1] && o.box[3] + 2 > p[1] && near(o.p, p) < o.w / 2 + 1)) { const pine = p[0] < -122 && p[1] < -100 && inRing(p[0], p[1], CHERRY[1]) && [[-5, 5.6], [-3.4, 7]].some(([a, c]) => near(l.p, [p[0] + a, p[1] + c]) < 2.6); add(...p, pine ? 3 : 1, (pine ? 1.3 : p[0] > 120 && p[1] > 20 && (p[0] > 214 || p[1] > 140.6 - p[0] * .2) ? 1.5 : 1.05) + random() * .3) }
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
    const mask = c.getImageData(0, 0, size, size).data, tries = campus === 'nature' ? 60000 : 16000
    const free = (x: number, z: number) => mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] > 0, woods = campus === 'nature' ? WOODS : [], roofs = buildings.map(ring => ({ ring, at: [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))] }))
    for (const { ring, gap, pine, mown } of woods) {
      const step = gap * (this.light ? 1.6 : 1), xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
      for (let z = Math.min(...zs); z < Math.max(...zs); z += step) for (let x = Math.min(...xs); x < Math.max(...xs); x += step) { const px = x + (random() - .5) * step * .9, pz = z + (random() - .5) * step * .9; if (!inRing(px, pz, ring) || !free(px, pz)) continue; const n = list.length, size = 1.35 + random() * .65; if (roofs.some(({ at: [x0, z0, x1, z1], ring: roof }) => px > x0 - 7 && px < x1 + 7 && pz > z0 - 7 && pz < z1 + 7 && edgeDistance(px, pz, roof) < size * 3.2 + .6)) continue; const rim = edgeDistance(px, pz, ring) < 9 || [[8, 0], [-8, 0], [0, 8], [0, -8]].some(([a, c]) => !free(px + a, pz + c)); add(px, pz, random() < pine ? 3 : 0, size); if (list.length > n && !rim) list[n].deep = true
        if (!this.light && !mown) for (let i = rim ? 3 : random() < .5 ? 1 : 0; i--;) { const bx = px + (random() - .5) * step, bz = pz + (random() - .5) * step; if (free(bx, bz) && free(bx + 3, bz) && free(bx - 3, bz) && free(bx, bz + 3) && free(bx, bz - 3)) add(bx, bz, 4, rim ? 1.35 + random() * 1.15 : .8 + random() * .9) } }
    }
    const wooded = within(woods.map(w => w.ring)), limit = list.length + (this.light ? 3500 : campus === 'nature' ? 12000 : 14000)
    for (let i = 0; i < tries && list.length < limit; i++) { const x = data.box[0] + random() * span, z = data.box[1] + random() * span, chance = mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] / 255; if (random() < chance * .55 && !wooded(x, z)) add(x, z, random() < (chance > .8 ? .3 : .12) ? 3 : inRing(x, z, data.site) && random() < .25 ? 1 : 0, .75 + random() * .7 + (chance > .8 ? .25 : 0)) }
  }
}
/** 저마다 조금씩 기운 줄기. 소나무가 더 기운다 */
const lean = (t: Tree) => (t.kind === 4 || t.kind === 5 || t.kind === 7 || t.kind >= 13 ? .02 : t.kind === 3 ? .16 : .09) * Math.sin(t.hue * 97 + t.turn * 13)
function near(line: Point[], p: Point) { let best = 1e9; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t)) } return best }

/** 잎은 흰색으로 두고 나무마다 색을 곱한다. 줄기는 leaf 값 0으로 구분. */
/** 떨기나무: 땅에 묻힌 아랫면을 빼고 밑동을 땅속까지 내린다. 수가 많아 이것만으로 삼각형이 크게 준다 */
function bare(g: THREE.BufferGeometry) {
  // 꼭짓점이 바로 위를 보게 세우면 아랫면 다섯을 뺀 자리가 고른 오각형이 된다
  g.translate(0, -.75, 0).rotateY(-.75).rotateX(-Math.atan((1 + Math.sqrt(5)) / 2))
  const p = g.getAttribute('position'), low: number[] = [], out = new THREE.BufferGeometry()
  for (let i = 0; i < p.count; i += 3) low.push((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3)
  const line = [...low].sort((a, b) => a - b)[4], keep = low.flatMap((y, i) => y > line ? [i * 3, i * 3 + 1, i * 3 + 2] : [])
  for (const i of keep) if (p.getY(i) < 0) p.setXYZ(i, p.getX(i) * .66, -.95, p.getZ(i) * .66)
  for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap(i => Array.from({ length: a.itemSize }, (_, j) => a.getComponent(i, j))), a.itemSize))
  return out.translate(0, .75, 0)
}
/** 멀리서 보는 떨기나무: 덩어리와 같은 크기의 네 면 */
function tuft() {
  const g = new THREE.OctahedronGeometry(1, 0), p = g.getAttribute('position'), spots: number[] = [], normals: number[] = [], leaf: number[] = []
  for (let i = 0; i < p.count; i += 3) if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > 0) for (let k = i; k < i + 3; k++) { const top = p.getY(k) > .5, x = p.getX(k), z = p.getZ(k); spots.push(x * 1.12, top ? 1.72 : -.1, z * 1.12); const n = new THREE.Vector3(x, top ? 1 : .35, z).normalize(); normals.push(n.x, n.y, n.z); leaf.push(1, 1) }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); out.setAttribute('leaf', new THREE.Float32BufferAttribute(leaf, 2)); return out
}
function shape(name: Kind, detail: boolean, rough = false, full = 1): THREE.BufferGeometry {
  const plane = name === 10, kind = plane ? 0 : name === 11 || name === 15 ? 1 : name, bark = plane ? 3 : 1 // 버즘나무: 넓은잎나무에 희끗한 굵은 줄기. 11은 여름에도 붉은 단풍나무, 15는 벚꽃이 피지 않는 넓게 벌어진 느티나무
  const mark = (g: THREE.BufferGeometry, leaf: number, tone: number, uv?: number[]) => { const flat = g.index ? g.toNonIndexed() : g; if (!detail || !leaf) flat.computeVertexNormals(); const n = flat.getAttribute('position').count, v = new Float32Array(n * 2); for (let i = 0; i < n; i++) { v[i * 2] = leaf; v[i * 2 + 1] = tone } flat.setAttribute('leaf', new THREE.BufferAttribute(v, 2)); if (detail) flat.setAttribute('uv', new THREE.Float32BufferAttribute(uv ?? Array(n * 2).fill(PATCH / 10), 2)); else flat.deleteAttribute('uv'); return flat }
  const needle = kind === 3 || kind === 6 // 소나무는 솔잎 그림을 쓴다
  let seed = 7 + kind * 31; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  /** 잎 덩어리. 가까이서는 어두운 속과 그 겉에 꽂은 잎 다발 */
  const lumps: number[][] = [], blob = (r: number, x: number, y: number, z: number, tone: number, flat = 1) => {
    if (detail) lumps.push([r, x, y, z, tone, flat]); const g = new THREE.IcosahedronGeometry(detail ? r * (kind === 14 ? .72 : kind >= 8 ? .2 : kind === 4 ? .5 : .36) : r, detail ? 1 : 0), p = g.getAttribute('position'), n = g.getAttribute('normal'); if (detail) for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r + .3, p.getZ(i) / r)
    g.scale(1, flat, 1).rotateY(x * 2 + y); const made = mark(g.translate(x, y, z), 1, detail ? tone * .5 : tone)
    if (!detail) { const q = made.getAttribute('position'), m = made.getAttribute('normal'), v = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { o.set(q.getX(i) - x, (q.getY(i) - y) / flat + r * .25, q.getZ(i) - z).normalize(); v.fromBufferAttribute(m, i).lerp(o, .8).normalize(); m.setXYZ(i, v.x, v.y, v.z) } } // 멀리서도 각져 보이지 않게
    return made
  }
  const size = [1.15, 1.1, .95, .95, .62, .6, .9, .95, .8, .78, 1, 1, .66, .27, .36][kind], sprays = () => {
    if (!detail) return []; const position: number[] = [], normal: number[] = [], uv: number[] = [], leaf: number[] = [], low = Math.min(...lumps.map(l => l[2] - l[0] * l[5])), high = Math.max(...lumps.map(l => l[2] + l[0] * l[5])), mid = lumps.reduce((m, l) => m + l[2] / lumps.length, 0)
    for (const [r, x, y, z, tone, flat] of lumps) for (let i = 0, count = Math.round(full * (kind >= 8 ? 13 : 21) * r * r * (.4 + .6 * flat) / size / size); i < count; i++) {
      const up = 1 - 2 * (i + .5) / count, a = i * 2.39996 + random(), d = Math.sqrt(1 - up * up), out = new THREE.Vector3(Math.cos(a) * d, up, Math.sin(a) * d), k = r * (kind < 3 ? .5 + random() * .68 : .7 + random() * .36), c = new THREE.Vector3(x + out.x * k, y + out.y * k * flat, z + out.z * k)
      if (lumps.some(l => l[1] !== x && ((c.x - l[1]) ** 2 + ((c.y - l[2]) / l[5]) ** 2 + (c.z - l[3]) ** 2) < (l[0] * .7) ** 2)) continue
      const face = out.clone().add(new THREE.Vector3(random() - .5, random() - .2, random() - .5).multiplyScalar(1.5)).normalize(), u = new THREE.Vector3(random() - .5, random() - .5, random() - .5).cross(face).normalize(), v = face.clone().cross(u), half = size * (.42 + random() * .24) * (full < 1 ? 1.62 : 1), n = new THREE.Vector3(c.x, (c.y - mid) * 1.1 + .7, c.z).normalize().lerp(out, .45).normalize(), shade = tone * (.62 + .46 * (c.y - low) / (high - low)) * (.86 + random() * .28)
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { position.push(c.x + (u.x * s + v.x * t) * half, c.y + (u.y * s + v.y * t) * half, c.z + (u.z * s + v.z * t) * half); normal.push(n.x, n.y, n.z); uv.push((needle ? .5 : 0) + (PATCH + (1 - PATCH) * (s + 1) / 2) / 2, (1 - PATCH) * (t + 1) / 2 + PATCH); leaf.push(2, shade) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('leaf', new THREE.Float32BufferAttribute(leaf, 2)); return [g]
  }
  const join = (parts: THREE.BufferGeometry[]) => mergeGeometries([...parts, ...sprays()])
  const trunk = (r: number, h: number) => mark(new THREE.CylinderGeometry(r * .6, r, h, detail ? 8 : 4, 1, true).translate(0, h / 2, 0), 0, 1), limb = (x: number, y: number, z: number, len: number, lean: number, turn: number, thick = .09) => mark(new THREE.CylinderGeometry(thick * .22, thick, len, 5, 1, true).translate(0, len / 2, 0).rotateZ(lean).rotateY(turn).translate(x, y, z), 0, .9)
  /** 두 번 굽은 줄기. 갈라지는 가지가 잎 사이로 보인다 */
  const bent = (w: number, h: number, bend: number, tone = 1) => { const g = new THREE.CylinderGeometry(w * .55, w, h, 7, 4, true).translate(0, h / 2, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const f = p.getY(i) / h; p.setX(i, p.getX(i) + Math.sin(f * 2.6) * bend); p.setZ(i, p.getZ(i) + Math.sin(f * 4.4) * bend * .5) } return mark(g, 0, tone) }
  const fork = (y: number, len: number, angle: number, w: number, n: number) => Array.from({ length: n }, (_, i) => i).flatMap(i => { const place = (g: THREE.BufferGeometry) => mark(g.rotateZ(angle * (.8 + (i % 3) * .2)).rotateY(i * 6.283 / n + .5).translate(0, y + (i % 2) * .25, 0), 0, bark); return [place(new THREE.CylinderGeometry(w * .3, w, len, 5, 1, true).translate(0, len / 2, 0)), ...[[.38, .55, 0], [.55, -.6, 2], [.75, .5, 4]].map(([at, tilt, turn]) => place(new THREE.CylinderGeometry(w * .08, w * .42, len * .55, 3, 1, true).translate(0, len * .275, 0).rotateZ(tilt).rotateY(turn + i).translate(0, len * at, 0)))] })
  const twigs = detail ? [0, 1, 2, 3, 4].map(i => limb(0, 2.5 + i * .3, 0, 1.7, .6, i * 1.26)) : []
  if (rough) return kind === 3 ? mergeGeometries([blob(2.1, .1, 6.6, 0, .95, 1)]) : mergeGeometries([blob(2.7, .3, 4.6, 0, .95, 1.05)])
  if (kind === 4) return join(detail ? [blob(.95, 0, .75, 0, 1, .95), blob(.6, .5, .6, .4, .92), blob(.6, -.5, .55, -.35, .9)] : [bare(blob(1, 0, .75, 0, 1))])
  if (kind === 13) return join([trunk(.07, .5), blob(.48, 0, .85, 0, .88, 1.4), blob(.44, 0, 1.6, 0, .96, 1.5), blob(.32, 0, 2.35, 0, 1.03, 1.7), blob(.16, 0, 3.05, 0, 1.1, 2.2)])
  if (kind === 14) return join([bent(.13, 3.5, .14), ...(detail ? [limb(0, 1.4, 0, 1.1, 1.05, 0), limb(0, 1.5, 0, 1.1, 1, 3.4), limb(0, 2.1, 0, 1.1, 1, 1.6), limb(0, 2.3, 0, 1.1, .95, 4.6)] : []), // 층층이 다듬은 향나무
    blob(1.02, .1, 3.75, 0, 1.04, .62), blob(.72, .85, 3, .3, .97, .5), blob(.7, -.8, 2.85, -.3, .95, .5), blob(.64, .1, 2.55, -.85, .9, .5), blob(.62, -.15, 2.3, .85, .88, .5), blob(.55, .8, 1.95, -.4, .84, .48), blob(.5, -.8, 1.75, .35, .82, .48)])
  if (kind === 5) return join([trunk(.12, .8), blob(.95, 0, 1.3, 0, .9, 1.1), blob(.8, 0, 2.4, 0, .97, 1.2), blob(.55, 0, 3.5, 0, 1.03, 1.35), blob(.28, 0, 4.4, 0, 1.08, 1.6)])
  if (kind === 7) return join(detail // 메타세쿼이아: 곧은 줄기에 아래가 넓은 뾰족한 원뿔
    ? [bent(.17, 12, .03), ...[3.4, 4.2, 5.1, 6, 7, 8].flatMap((h, i) => [limb(0, h, 0, 1.9 - i * .22, 1.2, i * 2.4), limb(0, h + .3, 0, 1.8 - i * .22, 1.15, i * 2.4 + 2.7)]), ...[0, 1, 2].map(i => blob(1.02, Math.cos(i * 2.1) * 1.05, 4 + i * .25, Math.sin(i * 2.1) * 1.05, .84, .85)), ...[0, 1, 2].map(i => blob(.98, Math.cos(i * 2.1 + 1) * .82, 5.6 + i * .25, Math.sin(i * 2.1 + 1) * .82, .9, 1)), ...[0, 1].map(i => blob(.95, Math.cos(i * 3.1) * .5, 7.2 + i * .4, Math.sin(i * 3.1) * .5, .96, 1.05)), blob(1, 0, 8.7, 0, 1, 1.15), blob(.76, 0, 9.9, 0, 1.03, 1.3), blob(.52, 0, 11, 0, 1.07, 1.5), blob(.28, 0, 12, 0, 1.1, 1.8)]
    : [mark(new THREE.CylinderGeometry(.08, .17, 6, 4, 1, true).translate(0, 3, 0), 0, 1), ...[[1.7, 4.2, 5.3, .66], [1.35, 4, 7.3, .74], [.85, 4.6, 10, .82]].map(([r, h, y, tone], i) => mark(new THREE.ConeGeometry(r, h, 7, 1, true).rotateY(i).translate(0, y, 0), 1, tone))])
  if (kind === 6) return join([...(detail ? [bent(.19, 3.6, .26, 2), limb(0, 1.7, 0, 2.6, 1.1, 0), limb(0, 1.9, 0, 2.5, 1, 2.1), limb(0, 2.1, 0, 2.4, 1, 4.2)] : [mark(new THREE.CylinderGeometry(.12, .2, 3.4, 3, 1, true).translate(.12, 1.7, 0), 0, 2)]), blob(1.6, 0, 3.6, 0, 1, .42), blob(1.45, 2, 2.9, .3, .92, .36), blob(1.35, -1.2, 3, 1.7, .9, .38), blob(1.35, -1, 2.8, -1.8, .9, .38), blob(1, .9, 4.2, -.4, 1.05, .45)])
  if (kind === 3) { // 소나무: 붉은 줄기, 위쪽에 모인 잎
    if (detail) return join([bent(.15, 7.4, .35, 2), ...fork(5, 1.9, 1.05, .05, 5), blob(1.7, .3, 7.8, 0, 1.05, .45), blob(1.4, 1.6, 6.8, .6, .95, .38), blob(1.45, -1.4, 6.5, -.6, .92, .38), blob(1.2, .3, 5.7, -1.6, .85, .38), blob(1.05, -.5, 5.2, 1.6, .85, .36)])
    return join([mark(new THREE.CylinderGeometry(.1, .17, 5.4, 3, 1, true).translate(0, 2.7, 0), 0, 2), blob(2.1, .2, 7.2, 0, 1, .6), blob(1.7, -.4, 5.5, .3, .85, .5)])
  }
  // 가늘고 성긴 길가 나무
  if (kind === 8) return join(detail ? [trunk(.13, 5.6), ...twigs, limb(0, 3.9, 0, 1.5, .5, 1), limb(0, 4.3, 0, 1.4, .5, 3.4), blob(1.15, .3, 4, .2, .9, .9), blob(1.05, -.6, 4.9, -.4, .95, .9), blob(1, .6, 5.6, -.3, 1, .95), blob(.8, -.1, 6.7, .2, 1.05, 1.1), blob(.75, -.8, 3.6, .7, .88, .8), blob(.7, .9, 4.6, .8, .95, .8)] : [trunk(.15, 4), blob(1.15, 0, 4.4, 0, .95, 1.2), blob(.8, .1, 6.1, 0, 1.03, 1.3)])
  // 대왕참나무: 곧은 줄기에 옆으로 뻗은 가지가 층층이, 위로 갈수록 좁다
  if (kind === 12) { const tiers = [[1.45, 2.3], [1.5, 2.95], [1.32, 3.6], [1.12, 4.25], [.92, 4.9], [.7, 5.5], [.48, 6.1], [.3, 6.6]] // 대왕참나무: 납작한 가지가 층층이, 사이가 비친다
    return join(detail ? [trunk(.1, 6.9), ...tiers.slice(0, 7).flatMap(([r, y], i) => [0, 1, 2, 3].map(j => limb(0, y - .1, 0, r * .9, 1.42, i * .9 + j * 1.571, .035))), ...tiers.flatMap(([r, y], i) => i > 5 ? [blob(r * 1.1, 0, y + .1, 0, 1.06, .9)] : [0, 1, 2, 3].map(j => { const a = i * .9 + j * 1.571; return blob(r * .52, Math.cos(a) * r * .66, y + (j % 2) * .16, -Math.sin(a) * r * .66, .9 + i * .03, .34) }))] : [trunk(.12, 4), mark(new THREE.ConeGeometry(1.35, 2.6, 7, 1, true).translate(0, 3.5, 0), 1, .84), mark(new THREE.ConeGeometry(1, 3.2, 7, 1, true).rotateY(.6).translate(0, 5.5, 0), 1, .96)]) }
  if (kind === 9) return join(detail ? [bent(.14, 9.6, .14), limb(0, 2.7, 0, 1.9, .75, .4), limb(0, 3.2, 0, 1.8, .7, 2.5), limb(0, 3.9, 0, 1.7, .65, 4.4), limb(0, 5, 0, 1.5, .5, 1.3), limb(0, 6, 0, 1.4, .5, 3.6), blob(1.2, .2, 3.7, .2, .86, 1), blob(.95, 1.1, 4.3, -.3, .92, .9), blob(.95, -.9, 4.1, .7, .9, .9), blob(.9, -.4, 4.6, -1.05, .9, .9), blob(1.1, .1, 5.6, .1, .96, 1.1), blob(.8, -.8, 6, -.3, .98, 1), blob(.8, .75, 6.3, .5, 1, 1), blob(.95, 0, 7.4, 0, 1.03, 1.2), blob(.7, .1, 8.9, -.1, 1.07, 1.3), blob(.42, 0, 10, 0, 1.1, 1.5)] : [trunk(.18, 4), blob(1.6, 0, 4.4, 0, .9, 1.05), blob(1.25, .1, 6.7, 0, 1, 1.25), blob(.7, 0, 9, 0, 1.06, 1.6)])
  if (kind === 2) return join(detail ? [bent(.19, 6, .1), ...twigs, blob(1.9, 0, 4.2, 0, .88, 1.05), blob(1.6, .3, 5.9, .2, 1, 1.1), blob(1.15, -.2, 7.5, 0, 1.05, 1.2), blob(1.35, 1.25, 4, -.6, .9), blob(1.35, -1.2, 4.3, .7, .92), blob(1.3, -.3, 3.7, 1.3, .86), blob(1.3, .2, 3.8, -1.35, .86), blob(1, .9, 5.7, .7, .98), blob(1, -.8, 6, -.6, 1)] : [trunk(.22, 3), blob(2, 0, 4.4, 0, .9, 1.1), blob(1.4, .1, 6.7, 0, 1.03, 1.3)])
  if (kind === 1) return join(detail // 벚나무: 낮게 갈라져 옆으로 벌어진다
    ? [bent(.17, 2.3, .16), ...fork(1.8, 3.3, .72, .1, 5), blob(1.5, .2, 5.7, .1, 1.04, .75), blob(1.45, 2.1, 5, .5, .98, .68), blob(1.35, -1.9, 4.9, -.9, .95, .68), blob(1.3, .5, 4.7, 2.2, .96, .66), blob(1.3, -.4, 4.9, -2.1, .94, .66), blob(1, 2.9, 4.1, -.9, .9, .62), blob(1, -2.8, 4.2, .7, .92, .62), blob(.95, 1.3, 6.1, -1.1, 1.06, .7), blob(.9, -1.2, 6, 1.2, 1.05, .7)]
    : [mark(new THREE.CylinderGeometry(.1, .17, 3.2, 4, 1, true).translate(0, 1.6, 0), 0, 1), blob(2.5, 0, 5.2, 0, 1, .72), blob(1.8, 1.7, 4.7, .8, .92, .66), blob(1.8, -1.6, 4.6, -.9, .88, .66)])
  return join(detail
    ? [bent(plane ? .23 : .15, 5.2, .22, bark), ...fork(2.6, 2.2, .62, plane ? .1 : .07, 5), blob(1.45, .1, 6.7, 0, 1.06, .95), blob(1.5, 1.3, 5.4, .5, 1, .85), blob(1.4, -1.3, 5.6, -.6, .98, .88), blob(1.35, .3, 4.5, 1.6, .92, .78), blob(1.3, -.3, 4.7, -1.6, .92, .8), blob(.95, 2.3, 4.5, -.7, .9, .78), blob(.95, -2.1, 4.2, .9, .88, .78), blob(1, .8, 7.6, -.5, 1.1, .95), blob(.85, -.9, 7.3, .8, 1.06, .95)]
    : [mark(new THREE.CylinderGeometry(plane ? .15 : .1, plane ? .26 : .18, 3.4, 3, 1, true).translate(0, 1.7, 0), 0, bark), blob(2.15, 0, 5.3, 0, .98, 1), blob(1.6, 1.3, 4.6, .7, .9, .85), blob(1.55, -.7, 6.6, -.7, 1.05, .95)])
}
/** 잎 다발 그림. 왼쪽 위 귀퉁이는 줄기와 속이 쓰는 꽉 찬 칸 */
let spray: THREE.CanvasTexture | null = null
function sprig() {
  if (spray) return spray; const paper = document.createElement('canvas'); paper.width = 512; paper.height = 256; const c = paper.getContext('2d')!; let seed = 11; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 270; i++) { const a = random() * Math.PI * 2, d = Math.pow(random(), .62) * 108, x = 134 + Math.cos(a) * d, y = 134 + Math.sin(a) * d, tone = Math.round(125 + i / 270 * 90 + random() * 40); c.save(); c.translate(x, y); c.rotate(a + (random() - .5) * 2); c.scale(.68, .74); c.fillStyle = `rgb(${tone},${tone},${Math.round(tone * .94)})`; c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-2, -9 - random() * 3, 15, 0); c.quadraticCurveTo(-2, 9 + random() * 3, -13, 0); c.fill(); c.restore() }
  // 오른쪽 반은 솔잎: 가지 끝마다 부챗살로 뻗은 바늘
  c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = random() * Math.PI * 2, d = Math.pow(random(), .6) * 84, x = 390 + Math.cos(a) * d, y = 134 + Math.sin(a) * d, tone = 105 + i / 46 * 70; for (let j = 0; j < 24; j++) { const turn = a + (random() - .5) * 3.4, len = 20 + random() * 17, t = Math.round(tone + random() * 60); c.strokeStyle = `rgb(${t},${t},${Math.round(t * .95)})`; c.lineWidth = 1.7 + random() * .9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(turn) * len, y + Math.sin(turn) * len); c.stroke() } }
  c.fillStyle = '#d8d8d8'; c.clearRect(256, 0, 18, 256); c.clearRect(0, 0, 20, 256); c.fillRect(0, 0, 8, 256)
  spray = new THREE.CanvasTexture(paper); spray.colorSpace = THREE.SRGBColorSpace; spray.anisotropy = 4; return spray
}
/** 그림자. 겨울에는 진 잎의 그림자도 뺀다 */
function shadow(detail: boolean, thin: { value: number }) {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, ...(detail ? { map: sprig(), alphaTest: .4, side: THREE.DoubleSide } : {}) })
  material.onBeforeCompile = shader => {
    shader.uniforms.thin = thin
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 leaf;varying vec2 vLeaf;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf=leaf;vP=position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float thin;varying vec2 vLeaf;varying vec3 vP;').replace('#include <map_fragment>', `if(vLeaf.x>.5&&${detail ? 'thin>.1' : 'fract(sin(dot(floor(vP*3.),vec3(12.9,78.2,37.7)))*43758.5)<thin'})discard;\n#include <map_fragment>`)
  }
  material.customProgramCacheKey = () => `shade${detail}`; return material
}
/** 잎: 가까이서는 다발 그림을 오려 쓰고, 멀리서는 얼룩만 준다 */
function leaves(detail: boolean) {
  const thin = { value: 0 }, material = new THREE.MeshStandardMaterial({ roughness: 1, side: detail ? THREE.DoubleSide : THREE.FrontSide, ...(detail ? { map: sprig(), alphaTest: .4 } : {}) }); material.userData.thin = thin
  const hash = 'float th(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float tn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z);}'
  material.onBeforeCompile = shader => {
    shader.uniforms.thin = thin
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 leaf;varying vec2 vLeaf;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf=leaf;vP=position+vec3(instanceMatrix[3].xz*.37,0.);').replace('#include <color_vertex>', '#include <color_vertex>\nvColor=mix(leaf.y>2.5?vec3(.5,.45,.385):leaf.y>1.5?vec3(.34,.235,.175):vec3(.235,.205,.175),vColor*leaf.y,min(leaf.x,1.));')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform float thin;varying vec2 vLeaf;varying vec3 vP;${hash}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nif(vLeaf.x<.5&&vLeaf.y>2.5){float q=tn(vP*vec3(9.,4.5,9.));diffuseColor.rgb*=mix(vec3(.5,.52,.48),vec3(1.12),smoothstep(.34,.52,q));}\nif(vLeaf.x>.5){float bare=thin*(1.-step(max(vColor.r,vColor.b)*1.1,vColor.g));${detail ? 'float n=tn(vP*1.3);if(vLeaf.x>1.5&&fract(vLeaf.y*91.7)<bare||vLeaf.x<1.5&&bare>.1)discard;if(vLeaf.x<1.5&&tn(vP*6.)<.5)discard;diffuseColor.rgb*=.78+n*.44;' : 'float n=tn(vP*1.7);if(n<bare*.85)discard;float m=tn(vP*5.);diffuseColor.rgb*=mix(vec3(1.),vec3(.95,1.,.84),step(max(vColor.r,vColor.b)*1.1,vColor.g))*(.23+n*.27+m*.28);'}}`)
  }
  // 잎은 빛이 비쳐 그늘 쪽도 노란 초록으로 밝다
  { const compile = material.onBeforeCompile; material.onBeforeCompile = (shader, renderer) => { compile.call(material, shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nif(vLeaf.x>.5){float green=smoothstep(1.,1.25,vColor.g/max(vColor.r,vColor.b));reflectedLight.indirectDiffuse*=mix(1.05+vColor*1.5,${detail ? 'vec3(1.5,1.7,1.05)' : 'vec3(1.32,1.47,.98)'},green);reflectedLight.directDiffuse*=mix(vec3(1.),vec3(1.02,1.08,.88),green);}`) } }
  if (detail) { const compile = material.onBeforeCompile; material.onBeforeCompile = (shader, renderer) => { compile.call(material, shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>', 'if(diffuseColor.a<mix(.42,.2,clamp(log2(max(fwidth(vMapUv.x)*2.,fwidth(vMapUv.y))*256.)/4.,0.,1.)))discard;') } }
  material.customProgramCacheKey = () => `leaf${detail}`; return material
}
