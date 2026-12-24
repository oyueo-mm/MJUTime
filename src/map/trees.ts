import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campuses, type CampusId, type Point } from './campus'
import { edgeDistance, inRing, type Ground, type MapData } from './geo'
import { trace } from './paint'
import { walkAlong } from './props'
import { shift, type Street } from './street'
import { YARDS } from './yards'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
/** 나무 종류: 잎나무, 벚나무, 은행나무, 소나무, 낮은 덤불, 향나무, 옆으로 퍼진 소나무, 메타세쿼이아 */
export type Kind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
const KINDS: Kind[] = [0, 1, 2, 3, 4, 5, 6, 7]
interface Tree { x: number; y: number; z: number; s: number; h: number; turn: number; kind: Kind; hue: number }
const REACH = 70, FULL = 180, CELL = 200

/** 멀리 있는 나무는 가볍게, 걷는 사람 둘레만 자세히 그린다. 길가 나무 말고는 자리를 어림한 장식. */
export class Trees {
  readonly group = new THREE.Group()
  private readonly list: Tree[] = []
  /** 먼 나무는 구역마다 따로 묶어 화면 밖 구역을 통째로 건너뛴다 */
  private readonly far: THREE.InstancedMesh[] = []
  private readonly home: THREE.InstancedMesh[] = []
  private readonly full: THREE.InstancedMesh[]
  private readonly index: number[] = []
  private hidden: number[] = []
  private readonly matrix = new THREE.Matrix4()
  private season: Season = 'summer'
  constructor(campus: CampusId, data: MapData, street: Street, private readonly ground: Ground, buildings: Point[][], private readonly blocked: (x: number, z: number) => boolean, private readonly light: boolean, private readonly level: (x: number, z: number) => number) {
    this.plant(campus, data, street, buildings)
    const make = (kind: Kind, detail: boolean, count: number, look: THREE.Material, form: THREE.BufferGeometry) => { const mesh = new THREE.InstancedMesh(form, look, count); mesh.castShadow = detail || !light; mesh.receiveShadow = true; mesh.count = detail ? 0 : count; mesh.frustumCulled = !detail; mesh.userData.kind = kind; mesh.setColorAt(0, new THREE.Color()); this.group.add(mesh); return mesh }
    const cells = new Map<string, number[]>(); const wild = (t: Tree) => (t.kind === 0 || t.kind === 3) && !inRing(t.x, t.z, data.site) && edgeDistance(t.x, t.z, data.site) > 90 // 캠퍼스에서 먼 숲은 줄기 없이
    this.list.forEach((t, i) => { const key = [t.kind, wild(t) ? 1 : 0, Math.floor(t.x / CELL), Math.floor(t.z / CELL)].join(), have = cells.get(key); if (have) have.push(i); else cells.set(key, [i]) })
    const plain = leaves(false), forms = KINDS.map(kind => shape(kind, false)), close = leaves(true), rough: Partial<Record<Kind, THREE.BufferGeometry>> = { 0: shape(0, false, true), 3: shape(3, false, true) }
    for (const items of cells.values()) { const { kind } = this.list[items[0]], mesh = make(kind, false, items.length, plain, wild(this.list[items[0]]) ? rough[kind]! : forms[kind]); this.far.push(mesh); items.forEach((i, at) => { this.home[i] = mesh; this.index[i] = at; this.put(mesh, i, at, 1) }); mesh.computeBoundingSphere() }
    this.full = KINDS.map(kind => make(kind, true, FULL, close, shape(kind, true))); this.setSeason('summer')
  }
  private put(mesh: THREE.InstancedMesh, i: number, at: number, on: number) { const t = this.list[i]; mesh.setMatrixAt(at, this.matrix.compose(new THREE.Vector3(t.x, t.y - .15, t.z), new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t.turn), new THREE.Vector3(t.s * on, t.s * t.h * on, t.s * on))) }
  private paint(mesh: THREE.InstancedMesh, i: number, at: number) {
    const t = this.list[i], c = new THREE.Color(), h = t.hue, season = this.season
    if (t.kind === 4) c.setHSL(.27 + h * .06, .38, .2 + h * .08); else if (t.kind === 5) c.setHSL(.33 + h * .05, .3, .2 + h * .06); else if (t.kind === 3 || t.kind === 6) c.setHSL(.3 + h * .05, .28, .2 + h * .07); else if (season === 'winter') c.setHSL(.08, .14, .36 + h * .08)
    else if (season === 'spring') { if (t.kind === 1) c.setHSL(.95 + h * .02, .62, .84 + h * .06); else c.setHSL(.23 + h * .04, .42, .4 + h * .08) }
    else if (season === 'autumn') { if (t.kind === 2) c.setHSL(.125 + h * .02, .8, .47 + h * .06); else if (t.kind === 1) c.setHSL(.02 + h * .05, .6, .36 + h * .08); else c.setHSL(.04 + h * .13, .52, .34 + h * .08) }
    else c.setHSL((t.kind === 2 ? .235 : .255) + h * .05, .36, .25 + h * .11)
    mesh.setColorAt(at, c)
  }
  setSeason(season: Season) {
    this.season = season; this.list.forEach((_, i) => this.paint(this.home[i], i, this.index[i])); this.far.forEach(mesh => { if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true })
    for (const mesh of [...this.far, ...this.full]) (mesh.material as THREE.Material).userData.thin.value = season === 'winter' ? .62 : 0
    const at = this.last; this.last = null; if (at) this.focus(...at)
  }
  private last: Point | null = null
  /** 걷는 사람 둘레의 나무만 자세한 모양으로 바꾼다 */
  focus(x: number, z: number, on = true) {
    if (this.light && this.list.length > 4000 && !on) return
    if (this.last && on && Math.hypot(this.last[0] - x, this.last[1] - z) < 14) return
    const touched = new Set(this.hidden.map(i => this.home[i])); for (const i of this.hidden) this.put(this.home[i], i, this.index[i], 1); this.hidden = []; this.last = on ? [x, z] : null
    const counts = KINDS.map(() => 0)
    if (on) { const near = this.list.map((t, i): [number, number] => [i, Math.hypot(t.x - x, t.z - z)]).filter(p => p[1] < REACH).sort((a, b) => a[1] - b[1]).slice(0, this.light ? 90 : FULL); for (const [i] of near) { const { kind } = this.list[i]; this.put(this.home[i], i, this.index[i], 0); this.put(this.full[kind], i, counts[kind], 1); this.paint(this.full[kind], i, counts[kind]); counts[kind]++; this.hidden.push(i); touched.add(this.home[i]) } }
    for (const mesh of touched) mesh.instanceMatrix.needsUpdate = true
    for (const kind of KINDS) { const mesh = this.full[kind]; if (!mesh.count && !counts[kind]) continue; mesh.count = counts[kind]; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
  }
  /** 줄기에 부딪히는지 */
  trunk(x: number, z: number, r: number): Point | null { for (const i of this.hidden) { const t = this.list[i], d = Math.hypot(x - t.x, z - t.z), m = r + .28 * t.s; if (t.kind !== 4 && d < m && d > .001) return [t.x + (x - t.x) / d * m, t.z + (z - t.z) / d * m] } return null }

  private plant(campus: CampusId, data: MapData, street: Street, buildings: Point[][]) {
    let seed = 7; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, { list, ground } = this, yard = YARDS[campus], own = (x: number, z: number, kind: Kind, s: number) => list.push({ x, y: this.level(x, z), z, s, h: .95 + random() * .12, turn: random() * 6.3, kind, hue: random() })
    for (const t of yard.trees) own(...t)
    for (const h of yard.hedges) for (const p of walkAlong(h.line, h.gap ?? h.size * 1.15, .1)) own(p[0] + random() * .1, p[1] + random() * .1, 4, h.size * (.9 + random() * .25))
    const gate = campuses[campus].gate.at, add = (x: number, z: number, kind: Kind, s = .8 + random() * .5) => { if (!this.blocked(x, z) && !yard.clear.some(ring => inRing(x, z, ring)) && Math.hypot(x - gate[0], z - gate[1]) > 9) list.push({ x, y: ground.at(x, z), z, s, h: .9 + random() * .25, turn: random() * 6.3, kind, hue: random() }) }
    // 길가 나무
    const row = (line: Point[], gap: number, kind: Kind, s: number) => { for (const p of walkAlong(line, gap, 4)) if (!street.crossings.some(c => Math.hypot(c.x - p[0], c.z - p[1]) < c.w / 2 + 4) && !street.lanes.some(l => l.w >= 5 && l.box[0] < p[0] && l.box[2] > p[0] && l.box[1] < p[1] && l.box[3] > p[1] && near(l.p, p) < l.w / 2 + .5)) add(...p, kind, s * (.9 + random() * .25)) }
    for (const l of street.lanes) { if (campus === 'human' && l.k === 'tertiary') for (const s of [-1, 1]) row(shift(l.p, s * (l.w / 2 + 1.7)), 8.5, 0, .62); if (campus === 'nature' && l.campus && l.w >= 9) for (const s of [-1, 1]) row(shift(l.p, s * (l.w / 2 + l.side + .8)), 7.5, 1, .95) }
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
    const mask = c.getImageData(0, 0, size, size).data, tries = campus === 'nature' ? 60000 : 16000, limit = list.length + (this.light ? 3500 : 14000)
    for (let i = 0; i < tries && list.length < limit; i++) { const x = data.box[0] + random() * span, z = data.box[1] + random() * span, chance = mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] / 255; if (random() < chance * .55) add(x, z, random() < (chance > .8 ? .3 : .12) ? 3 : inRing(x, z, data.site) && random() < .25 ? 1 : 0, .75 + random() * .7 + (chance > .8 ? .25 : 0)) }
  }
}
function near(line: Point[], p: Point) { let best = 1e9; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t)) } return best }

/** 잎은 흰색으로 두고 나무마다 색을 곱한다. 줄기는 leaf 값 0으로 구분. */
function shape(kind: Kind, detail: boolean, rough = false): THREE.BufferGeometry {
  const mark = (g: THREE.BufferGeometry, leaf: number, tone: number) => { const flat = g.index ? g.toNonIndexed() : g; if (!detail || !leaf) flat.computeVertexNormals(); flat.deleteAttribute('uv'); const n = flat.getAttribute('position').count, v = new Float32Array(n * 2); for (let i = 0; i < n; i++) { v[i * 2] = leaf; v[i * 2 + 1] = tone } flat.setAttribute('leaf', new THREE.BufferAttribute(v, 2)); return flat }
  const blob = (r: number, x: number, y: number, z: number, tone: number, flat = 1) => {
    const g = new THREE.IcosahedronGeometry(r, detail ? 2 : 0), p = g.getAttribute('position'), n = g.getAttribute('normal'); if (detail) for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r, b = p.getY(i) / r, c = p.getZ(i) / r, k = 1 + .13 * Math.sin(a * 5 + x * 3) * Math.cos(c * 5 + z) + .1 * Math.sin(b * 7 + a * 4 + y); p.setXYZ(i, a * r * k, b * r * k, c * r * k); n.setXYZ(i, a, b + .25, c) }
    g.scale(1, flat, 1).rotateY(x * 2 + y); return mark(g.translate(x, y, z), 1, tone)
  }
  const trunk = (r: number, h: number) => mark(new THREE.CylinderGeometry(r * .6, r, h, detail ? 8 : 4, 1, true).translate(0, h / 2, 0), 0, 1), limb = (x: number, y: number, z: number, len: number, lean: number, turn: number) => mark(new THREE.CylinderGeometry(.05, .1, len, 5, 1, true).translate(0, len / 2, 0).rotateZ(lean).rotateY(turn).translate(x, y, z), 0, .9)
  const twigs = detail ? [0, 1, 2, 3, 4].map(i => limb(0, 2.1 + i * .3, 0, 2.6, .75, i * 1.26)) : []
  if (rough) return kind === 3 ? mergeGeometries([blob(2.1, .1, 6.6, 0, .95, 1)]) : mergeGeometries([blob(2.7, .3, 4.6, 0, .95, 1.05)])
  if (kind === 4) return mergeGeometries(detail ? [blob(.95, 0, .75, 0, 1, .95), blob(.6, .5, .6, .4, .92), blob(.6, -.5, .55, -.35, .9)] : [blob(1, 0, .75, 0, 1)])
  if (kind === 5) return mergeGeometries([trunk(.12, .8), blob(.95, 0, 1.3, 0, .9, 1.1), blob(.8, 0, 2.4, 0, .97, 1.2), blob(.55, 0, 3.5, 0, 1.03, 1.35), blob(.28, 0, 4.4, 0, 1.08, 1.6)])
  if (kind === 7) return mergeGeometries([trunk(.24, 9), blob(1.7, 0, 4, 0, .86, .95), blob(1.6, .2, 5.7, .1, .92, 1), blob(1.35, -.1, 7.6, 0, .98, 1.05), blob(1, .1, 9.4, 0, 1.04, 1.15), blob(.6, 0, 11, 0, 1.1, 1.4)])
  if (kind === 6) return mergeGeometries([trunk(.2, 3.2), ...(detail ? [limb(0, 1.7, 0, 2.6, 1.1, 0), limb(0, 1.9, 0, 2.5, 1, 2.1), limb(0, 2.1, 0, 2.4, 1, 4.2)] : []), blob(1.6, 0, 3.6, 0, 1, .42), blob(1.45, 2, 2.9, .3, .92, .36), blob(1.35, -1.2, 3, 1.7, .9, .38), blob(1.35, -1, 2.8, -1.8, .9, .38), blob(1, .9, 4.2, -.4, 1.05, .45)])
  if (kind === 3) { // 소나무: 붉은 줄기, 위쪽에 모인 잎
    if (detail) return mergeGeometries([trunk(.2, 7.2), blob(1.9, .2, 7.6, 0, 1, .5), blob(1.5, 1.4, 6.6, .5, .9, .45), blob(1.5, -1.3, 6.2, -.5, .85, .45), blob(1.2, .3, 5.5, -1.4, .8, .45), blob(1, -.4, 5, 1.3, .78, .45)])
    return mergeGeometries([trunk(.24, 5), blob(2.1, .2, 7.2, 0, 1, .6), blob(1.7, -.4, 5.5, .3, .85, .5)])
  }
  if (kind === 2) return mergeGeometries(detail ? [trunk(.17, 4), ...twigs, blob(1.9, 0, 4.2, 0, .88, 1.05), blob(1.6, .3, 5.9, .2, 1, 1.1), blob(1.15, -.2, 7.5, 0, 1.05, 1.2), blob(1.1, 1.2, 4.2, -.6, .92), blob(1.1, -1.1, 4.6, .7, .94)] : [trunk(.22, 3), blob(2, 0, 4.4, 0, .9, 1.1), blob(1.4, .1, 6.7, 0, 1.03, 1.3)])
  const wide = kind === 1 ? 1.12 : 1
  return mergeGeometries(detail ? [trunk(.24, 3.6), ...twigs, blob(1.9 * wide, 0, 5.3, 0, 1, .9), blob(1.5 * wide, 1.6 * wide, 4.6, .5, .93, .85), blob(1.5 * wide, -1.4 * wide, 4.5, -.7, .9, .85), blob(1.4 * wide, .3, 4.4, 1.7 * wide, .92, .85), blob(1.35 * wide, -.2, 4.6, -1.7 * wide, .9, .85), blob(1.2, .5, 6.4, -.3, 1.06, .85)] : [trunk(.3, 3.2), blob(2.5 * wide, 0, 5.1, 0, 1), blob(1.8 * wide, 1.4, 4.3, .7, .89), blob(1.7 * wide, -1.1, 4.1, -1, .84)])
}
/** 잎 덩어리: 가까이서는 잔잎처럼 뚫리고 얼룩진다 */
function leaves(detail: boolean) {
  const thin = { value: 0 }, material = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: !detail, side: detail ? THREE.DoubleSide : THREE.FrontSide }); material.userData.thin = thin
  const hash = 'float th(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float tn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z);}'
  material.onBeforeCompile = shader => {
    shader.uniforms.thin = thin
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 leaf;varying vec2 vLeaf;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf=leaf;vP=position+vec3(instanceMatrix[3].xz*.37,0.);').replace('#include <color_vertex>', '#include <color_vertex>\nvColor=mix(vec3(.33,.24,.18),vColor*leaf.y,leaf.x);')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform float thin;varying vec2 vLeaf;varying vec3 vP;${hash}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nif(vLeaf.x>.5){${detail ? 'float n=tn(vP*4.2)*.55+tn(vP*11.)*.45,rim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));if(n<.36+thin*.4+rim*rim*.3)discard;diffuseColor.rgb*=.5+n*.95;' : 'float n=tn(vP*1.7);if(n<thin*.85)discard;diffuseColor.rgb*=.8+n*.4;'}}`)
  }
  material.customProgramCacheKey = () => `leaf${detail}`; return material
}
