import * as THREE from 'three'
import type { Place, Point, SkinId } from './campus'
import { Builder, toShape } from './builder'
import { FLOOR, SKINS, skin } from './skin'
import { area, inRing, middle, type Ground, type MapData } from './geo'
import { buildLibrary, buildMcc } from './landmarks'
import { plate } from './plate'

/** 걸어 올라갈 수 있는 바닥 */
export interface Deck { ring: Point[]; at: (x: number, z: number) => number }
/** 막힌 덩어리. bottom 아래로는 지나갈 수 있다. */
export interface Solid { ring: Point[]; top: number; bottom?: number }
export interface Model { place: Place; group: THREE.Group; materials: THREE.MeshStandardMaterial[]; rings: Point[][]; center: Point; base: number; top: number; /** 지붕 테두리 높이 */ roof: number; decks: Deck[]; solids: Solid[] }

const F = FLOOR
interface Walls { base: number; top: number; bay: number; id?: number; shop?: (a: Point, b: Point) => boolean; only?: (i: number) => boolean; foot: (p: Point) => number; /** 땅까지 내린다 */ down?: boolean }
/** 벽면. 창은 skin.ts가 그린다. */
export function walls(rings: Point[][], o: Walls) {
  const position: number[] = [], normal: number[] = [], skins: number[] = [], along: number[] = [], foot: number[] = [], height = o.top - o.base
  for (const source of rings) {
    const ring = area(source) > 0 ? [...source].reverse() : source, flip = ring !== source; let walked = 0
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]); if (length < .05) return
      const index = flip ? (ring.length - 2 - i + ring.length) % ring.length : i; if (o.only && !o.only(index)) return
      const bays = length < Math.min(2, o.bay * .8) ? 0 : Math.max(1, Math.round(length / o.bay)), W = bays ? length / bays : 0, u: Point = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], n: Point = [-u[1], u[0]], parts = Math.max(1, Math.ceil(length / 9)), shop = o.shop?.(a, b) ? 1 : 0, start = Math.ceil(walked / Math.max(W, 1)) * W
      for (let k = 0; k < parts; k++) {
        const s = [length * k / parts, length * (k + 1) / parts], p = s.map((d): Point => [a[0] + u[0] * d, a[1] + u[1] * d]), g = p.map(q => o.foot(q) - o.base), y0 = o.down ? g.map(v => Math.min(0, v) - 1.6) : [0, 0]
        for (const [e, up] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const y = up ? height : y0[e]; position.push(p[e][0], o.base + y, p[e][1]); normal.push(n[0], 0, n[1]); skins.push(start + s[e], y, W, height); along.push(u[0], u[1], shop, o.id ?? 0); foot.push(o.down ? g[e] : -99) }
      }
      walked = start + length
    })
  }
  const g = new THREE.BufferGeometry(); for (const [name, values, size] of [['position', position, 3], ['normal', normal, 3], ['skin', skins, 4], ['along', along, 4], ['foot', foot, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(values, size)); return g
}

/** 네모난 건물의 긴 변을 기준으로 한 좌표. s는 긴 쪽 0~1, t는 짧은 쪽 0~1 */
export function frame(ring: Point[]) {
  const n = ring.length; let first = 0, long = 0
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > long) { long = d; first = i } }
  const a = ring[first], b = ring[(first + 1) % n], u: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], side = area(ring) > 0 ? 1 : -1, v: Point = [-u[1] * side, u[0] * side]
  const depth = Math.max(...ring.map(p => (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1])), angle = -Math.atan2(u[1], u[0])
  const at = (s: number, t: number): Point => [a[0] + u[0] * long * s + v[0] * depth * t, a[1] + u[1] * long * s + v[1] * depth * t]
  return { long, depth, angle, at, part: (s0: number, s1: number, t0: number, t1: number): Point[] => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)] }
}
const scaled = (ring: Point[], k: number): Point[] => { const m = middle(ring); return ring.map(([x, z]) => [m[0] + (x - m[0]) * k, m[1] + (z - m[1]) * k]) }
/** 두 점이 어느 쪽에 있는지로 면을 고른다: 남쪽이면 1 */
const sideOf = (f: ReturnType<typeof frame>, dx: number, dz: number) => { const a = f.at(.5, 0), b = f.at(.5, 1); return (b[0] - a[0]) * dx + (b[1] - a[1]) * dz > 0 ? 1 : 0 }

export function buildPlace(place: Place, data: MapData, ground: Ground): Model | null {
  const rings = place.rings ?? (place.osm ?? []).map(id => data.buildings.find(b => b.id === id)?.p).filter((ring): ring is Point[] => Boolean(ring))
  if (!rings.length) return null
  const group = new THREE.Group(), all = rings.flat(), b = new Builder(), look = SKINS[place.skin], decks: Deck[] = [], solids: Solid[] = []; let base: number, top: number, roofAt: number | null = null
  const foot = (p: Point) => ground.at(...p)
  if (place.id === 'h-mcc' || place.id === 'h-library') {
    const built = place.id === 'h-mcc' ? buildMcc(rings[0], ground) : buildLibrary(rings[0], ground); group.add(...built.meshes); base = built.base; top = built.top; roofAt = built.roof; decks.push(...built.decks); solids.push(...built.solids)
  } else {
    const levels = all.map(p => foot(p)), low = Math.min(...levels), high = Math.max(...levels), y = base = low + (high - low) * .6, id = place.no ? Number(place.no) : place.id.length
    top = base + place.floors * F
    const wall = (parts: Point[][], from: number, to: number, name: SkinId = place.skin, o: { only?: (i: number) => boolean; down?: boolean } = {}) => { const mesh = new THREE.Mesh(walls(parts, { base: from, top: to, bay: SKINS[name].bay, foot, id, down: from === y, ...o }), skin(name)); group.add(mesh) }
    const rail = (points: Point[], at: number, h = 1.1, tone = '#c9cdcc', close = true) => points.forEach((p, i) => { const q = points[(i + 1) % points.length]; if (!close && i === points.length - 1) return; const d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; for (const k of [h, h * .55]) b.box(d, .06, .06, m[0], at + k, m[1], tone, a); for (let k = 0; k <= d; k += 2) b.box(.06, h, .06, p[0] + (q[0] - p[0]) * k / d, at + h / 2, p[1] + (q[1] - p[1]) * k / d, tone) })
    const lip = (ring: Point[], to: number, h: number, tone: string, out = .15) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1]; b.box(Math.hypot(dx, dz) + .3 + out, h, .3 + out, (p[0] + q[0]) / 2, to + h / 2 - .05, (p[1] + q[1]) / 2, tone, -Math.atan2(dz, dx)) })
    const roof = (parts: Point[][], to: number, tone = look.roof, edge = look.band, h = .9) => { for (const ring of parts) { b.add(new THREE.ShapeGeometry(toShape(ring)).rotateX(-Math.PI / 2).translate(0, to, 0), tone); if (h) lip(ring, to, h, edge) } }
    const block = (parts: Point[][], from: number, to: number, name: SkinId = place.skin) => { wall(parts, from, to, name); roof(parts, to, SKINS[name].roof, SKINS[name].band) }
    const f = frame(rings[0]), put = (s: number, t: number, w: number, h: number, d: number, at: number, tone: string, g = f) => { const [x, z] = g.at(s, t); b.box(w, h, d, x, at, z, tone, g.angle) }
    const no = (p: Point, at: number, dx: number, dz: number, tone = '#3b4045', size = 3, text = place.no ?? '') => { const mesh = plate(text, size, tone); const d = Math.hypot(dx, dz); mesh.position.set(p[0] + dx / d * .12, at, p[1] + dz / d * .12); mesh.rotation.y = Math.atan2(dx, dz); group.add(mesh) }
    /** 입구: 문, 차양, 디딤판을 그 자리 땅 높이에 맞춘다. */
    const door = (s: number, t: 0 | 1, w = 6, tone = '#e9ebe8', deep = 3.2, g = f) => {
      const k = t ? 1 : -1, p = g.at(s, t), o = g.at(s, t + k * deep / g.depth), out: Point = [o[0] - p[0], o[1] - p[1]], d = Math.hypot(...out), n: Point = [out[0] / d, out[1] / d], u: Point = [n[1], -n[0]], q = (a: number, v: number): Point => [p[0] + u[0] * a + n[0] * v, p[1] + u[1] * a + n[1] * v], lv = foot(q(0, deep)), a = -Math.atan2(u[1], u[0]), box = (a0: number, v: number, bw: number, bh: number, bd: number, h: number, c: string) => { const [x, z] = q(a0, v); b.box(bw, bh, bd, x, lv + h, z, c, a) }
      box(0, .05, w, 3, .3, 1.5, '#3d6167'); for (let i = 0; i <= 4; i++) box(-w / 2 + w * i / 4, .22, .09, 3, .1, 1.5, '#dfe3e2'); box(0, .22, w, .1, .1, 2.35, '#dfe3e2')
      box(0, deep / 2, w + 1.6, .35, deep, 3.25, tone); for (const s1 of [-1, 1]) box(s1 * (w / 2 + .3), deep - .35, .3, 3.1, .3, 1.55, tone); box(0, deep / 2 + .3, w + 2.2, .3, deep + .6, 0, '#c4c1b8'); box(0, deep + .9, w + 3, .3, .7, -.13, '#b6b3aa')
    }
    const cone = (ring: Point[], from: number, rise: number, tone: string, keep = 0) => {
      const [x, z] = middle(ring), values: number[] = [], order = area(ring) > 0 ? [...ring].reverse() : ring, up = (p: Point): number[] => [x + (p[0] - x) * keep, from + rise, z + (p[1] - z) * keep]
      order.forEach((p, i) => { const q = order[(i + 1) % order.length]; values.push(p[0], from, p[1], q[0], from, q[1], ...up(q)); if (keep) values.push(p[0], from, p[1], ...up(q), ...up(p)) })
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); b.add(g, tone)
    }
    /** 옥상 계단실, 실외기, 물탱크 */
    const plant = (parts: Point[][], to: number, tone = look.wall) => { for (const ring of parts) {
      const m = middle(ring), size = Math.abs(area(ring)), g = frame(ring); if (size < 250) continue
      const p = [.3, .5, .7].map(s => g.at(s, .5)).filter(q => inRing(...q, ring))
      if (p[0]) { b.box(6.5, 2.9, Math.min(5.5, g.depth * .5), p[0][0], to + 1.45, p[0][1], tone, g.angle); b.box(7, .22, Math.min(6, g.depth * .55), p[0][0], to + 2.95, p[0][1], '#c5c7c4', g.angle) }
      for (let i = 0; i < Math.min(9, size / 160); i++) { const q = g.at(.45 + i * .055, i % 2 ? .36 : .62); if (inRing(...q, ring)) { b.box(1.9, 1.35, .9, q[0], to + .72, q[1], '#d4d7d5', g.angle); b.box(1.4, .9, .06, q[0] - Math.sin(g.angle) * -.47, to + .8, q[1] + Math.cos(g.angle) * .47, '#7b8285', g.angle) } }
      if (size > 700 && inRing(...m, ring)) { const q = g.at(.82, .5); if (inRing(...q, ring)) b.add(new THREE.CylinderGeometry(1.5, 1.6, 2.4, 14).translate(q[0], to + 1.3, q[1]), '#d9dcda') }
    } }
    const south = sideOf(f, 0, 1) as 0 | 1, east = sideOf(f, 1, 0) as 0 | 1
    switch (place.id) {
      case 'h-main': {
        block(rings, y, top); plant(rings, top); const s = f.at(0, 0)[0] < f.at(1, 0)[0] ? .74 : .26, [x, z] = f.at(s, south ? .94 : .06)
        const sign = plate('명지대학교', 4.2, '#1d3f86'); sign.position.set(x, top + 3.4, z + .3); sign.rotation.y = Math.abs(f.angle) > Math.PI / 2 ? f.angle + Math.PI : f.angle; group.add(sign)
        for (let i = 0; i <= 10; i++) put(s + (i - 5) * 2.4 / f.long, south ? .94 : .06, .14, 5.6, .14, top + 2.8, '#b9bfc2'); for (const h of [.9, 5.5]) put(s, south ? .94 : .06, 24, .14, .14, top + h, '#b9bfc2')
        door(.5, south, 12, '#f5f2ea', 6); door(.2, south, 5); break
      }
      case 'h-student': block(rings, y, top); plant(rings, top); door(.4, south, 7, '#f6f5f0', 4); no(f.at(.92, south), top - 2.6, 0, 1); break
      case 'h-mirae': { block(rings, y, top); const w = f.at(0, 0)[0] < f.at(1, 0)[0] ? [0, .6] : [.4, 1], cap = f.part(w[0], w[1], .04, .96); wall([cap], top, top + F, 'shed'); roof([cap], top + F, '#c9cccb', '#d9dcdb'); solids.push({ ring: rings[0], top: top + F }); door(.6, south, 5); break }
      case 'h-intl': { block(rings, y, top); wall([scaled(rings[0], .985)], top, top + 2.8, 'shed'); roof([scaled(rings[0], .985)], top + 2.8, '#d9dad8', '#8d959b', .5); const end = rings[0].reduce((a, p) => p[1] > a[1] ? p : a), mate = [...rings[0]].filter(p => p !== end).reduce((a, p) => p[1] > a[1] ? p : a); no([(end[0] + mate[0]) / 2, Math.max(end[1], mate[1]) + .1], top - 3.2, 0, 1, '#3b4045', 4); door(.55, east, 7, '#5f8fb8', 4); break }
      case 'h-admin': block(rings, y, top); plant(rings, top); door(.5, south, 6, '#f5f6f3', 3.4); no(f.at(.9, south), top - 2.2, 0, 1); break
      case 'h-dorm': wall(rings, y, top - F); wall(rings, top - F, top, 'white'); roof(rings, top, '#d8d6cf', '#cfdccb'); plant(rings, top, '#e9e4d9'); break
      case 'n-create': { // 유리 상자 위에 더 큰 흰 상자
        const lower = f.part(.06, .94, .1, .9), lift = y + 2 * F, ring = rings[0]
        wall([lower], y, lift, 'glass', { down: true }); b.volume(ring, lift - .5, lift, '#f6f7f5'); wall([ring], lift, top, 'slits'); roof([ring], top, '#cfd0c9', '#ffffff', 1.3)
        b.volume(f.part(.24, .8, .3, .74), top + .1, top + 1, '#7fb4d0'); for (let i = 0; i <= 16; i++) put(.24 + .56 * i / 16, .52, .12, .2, f.depth * .44, top + 1.05, '#eef2f2'); for (let i = 0; i <= 5; i++) put(.52, .3 + .44 * i / 5, f.long * .56, .2, .12, top + 1.06, '#eef2f2')
        const deepEnd = f.at(0, .5)[0] < f.at(1, .5)[0] ? 0 : 1 // 서남쪽 끝은 옥상까지 뚫린 깊은 틀
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put(Math.abs(deepEnd - (.035 + j * .04)), .18 + i * .21, f.long * .028, .1, f.depth * .13, top + .06, '#59676c')
        for (const e of [0, 1]) { put(e ? 1.002 : -.002, .5, .3, top - lift - 1.6, f.depth * .86, (lift + top) / 2, '#5f868c'); for (let i = 0; i <= 5; i++) put(e ? 1.004 : -.004, .07 + .86 * i / 5, .5, top - lift - 1.4, .25, (lift + top) / 2, '#f4f5f2') }
        for (const s of [.04, .2, .36, .52, .68, .84, .96]) for (const t of [.05, .95]) { const p = f.at(s, t), g = foot(p); b.box(.8, lift - g + .5, .8, p[0], (lift + g) / 2 - .3, p[1], '#f4f5f2', f.angle) }
        door(.12, south, 6); no(f.at(deepEnd ? .9 : .1, south), top - 4, ...dirOf(f, south), '#3b4045', 4); break
      }
      case 'n-myeongjin': {
        wall(rings, y, y + F, 'glass', { down: true }); wall(rings, y + F, top, 'frames'); roof(rings, top, '#dadcd8', '#ffffff', 1.2); lip(rings[0], y + F - .2, .7, '#ffffff', 1.2)
        const well = f.part(.36, .66, .3, .66), [x, z] = middle(well); b.volume(scaled(well, 1.14), top, top + 1.2, '#eef0ee'); cone(well, top + 1.2, 2.2, '#8cc0c4'); void x; void z; put(.16, .22, 8, 2.8, 5, top + 1.4, '#e6e9e8'); put(.84, .8, 9, 2.8, 7, top + 1.4, '#e6e9e8')
        door(.5, south, 8, '#fbfbf8', 4); door(.5, south ? 0 : 1, 8, '#fbfbf8', 4); no(f.at(.93, south), top - 2, ...dirOf(f, south)); break
      }
      case 'n-eng1': block(rings, y, top); plant(rings, top, '#c9cbc8'); door(.45, south, 7); no(f.at(.03, south), top - 2, ...dirOf(f, south), '#f4f5f3', 3); break
      case 'n-chapel': {
        const ring = rings[0], arc = scaled(ring, 1.015); wall(rings, y, y + F, 'stone', { down: true }); wall([arc], y + F, top, 'solid'); roof([arc], top, '#a9adab', '#dcdfdf', 1); solids.push({ ring, top })
        const inner = scaled(ring, .66); wall([inner], top, top + 3.4, 'solid'); roof([inner], top + 3.4, '#9ea3a1', '#cfd2d0', .5)
        const line = area(arc) > 0 ? [...arc].reverse() : arc, long = line.map((p, i) => ({ p, q: line[(i + 1) % line.length] })), tone = '#6f7f86' // 둥근 창
        for (const { p, q } of long) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Point = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], m = Math.max(1, Math.round(d / (d > 30 ? 5 : 7))); for (let i = 0; i < m; i++) for (const h of d > 30 ? [.35, .72] : [.6]) { const x = p[0] + (q[0] - p[0]) * (i + .5) / m, z = p[1] + (q[1] - p[1]) * (i + .5) / m, turn = Math.atan2(n[0], n[1]); b.add(new THREE.CylinderGeometry(.75, .75, .16, 18).rotateX(Math.PI / 2).rotateY(turn).translate(x + n[0] * .04, y + F + (top - y - F) * h, z + n[1] * .04), '#3d6167'); b.add(new THREE.TorusGeometry(.82, .1, 6, 20).rotateY(turn).translate(x + n[0] * .1, y + F + (top - y - F) * h, z + n[1] * .1), tone) } }
        no([line[0][0], line[0][1]], top - 2, line[0][0] - middle(ring)[0], line[0][1] - middle(ring)[1]); break
      }
      case 'n-gym': { // 팔각. 아래는 기둥, 가운데 흰 띠, 짙은 처마, 낮은 지붕과 꼭대기 창
        const ring = rings[0], inner = scaled(ring, .93), eave = y + 4 * F - 1; wall([inner], y, y + F, 'glass', { down: true }); b.volume(ring, y + F - .3, y + F, '#dfe0dc'); wall([ring], y + F, y + F * 2, 'glass'); wall([scaled(ring, 1.012)], y + F * 2, eave - 1.6, 'solid'); wall([ring], eave - 1.6, eave, 'glass')
        for (const p of ring) for (const q of [p]) { const g = foot(q); b.box(1, y + F - g + 1, 1, q[0], (y + F + g) / 2 - .5, q[1], '#e6e6e1') }; ring.forEach((p, i) => { const q = ring[(i + 1) % 8]; for (const k of [.25, .5, .75]) { const x = p[0] + (q[0] - p[0]) * k, z = p[1] + (q[1] - p[1]) * k, g = foot([x, z]); b.box(.8, y + F - g + 1, .8, x, (y + F + g) / 2 - .5, z, '#e6e6e1') } })
        const out = scaled(ring, 1.045), [x, z] = middle(ring); b.volume(out, eave, eave + 1.3, '#3c4656'); cone(scaled(ring, 1.03), eave + 1.3, 5.2, '#a9a798', .13); b.add(new THREE.CylinderGeometry(4.6, 4.8, 2, 8).translate(x, eave + 7.4, z), '#5f868c'); b.add(new THREE.CylinderGeometry(1, 5.4, 1.2, 8).translate(x, eave + 9, z), '#98968a')
        roofAt = eave; top = eave + 9.6; { const w = ring.reduce((a, p) => p[0] < a[0] ? p : a), v = ring[(ring.indexOf(w) + 1) % 8], m: Point = [(w[0] + v[0]) / 2, (w[1] + v[1]) / 2]; no(scaled([m, [2 * x - m[0], 2 * z - m[1]]], 1.03)[0], y + F * 2.7, m[0] - x, m[1] - z, '#2d3340', 3.4) } break
      }
      case 'n-culture': { block(rings, y, top); const hole: Point[] = [[322, -70], [331, -56], [322, -50], [313, -64]]; b.volume(hole, top + .05, top + .2, '#4d565a'); lip(hole, top, 1.2, '#ebe6da'); for (const p of [rings[0][0], rings[0][5], rings[0][8]]) { const m = middle(rings[0]), q: Point = [p[0] + (m[0] - p[0]) * .06, p[1] + (m[1] - p[1]) * .06]; b.box(5, top - y + 3.4, 5, q[0], (y + top) / 2 + 1.2, q[1], '#e3dccb', f.angle) } no(f.at(.5, south), top - 1.4, ...dirOf(f, south)); break }
      case 'n-science': { // 짙은 돌기둥 사이에 유리 격자
        block(rings, y, top); for (const t of [0, 1]) for (let i = 0; i <= 5; i++) put(i / 5, t, 2.2, top - y + 1.6, 1.3, (y + top) / 2 + .8, '#4b5156')
        put(.5, .5, f.long * .5, 3, f.depth * .3, top + 1.5, '#8b9296'); for (const s of [.32, .44, .56, .68]) { const [x, z] = f.at(s, .34); b.add(new THREE.CylinderGeometry(1.5, 1.5, 3.4, 14).translate(x, top + 1.8, z), '#eceeed') } for (const t of [.72, .8]) put(.5, t, f.long * .7, .7, .7, top + 1.2, '#c9cfd0'); rail(f.part(.02, .98, .03, .97), top + .8)
        door(.5, east, 7); no(f.at(.06, east), top - 1.8, ...dirOf(f, east), '#f1f3f2'); break
      }
      case 'n-bangmok': { // 계단처럼 물러난 밑단 위 배 모양 덩어리
        const ring = area(rings[0]) > 0 ? [...rings[0]].reverse() : rings[0], waist = y + F * 1.7; wall([ring], y, y + F * .85, 'solid', { down: true }); roof([ring], y + F * .85, '#d9d3c4', '#ebe6da', .3); wall([scaled(ring, .84)], y + F * .85, waist, 'glass'); solids.push({ ring, top: top + 2 })
        const small = scaled(ring, .8), wide = scaled(ring, 1.16); b.loft(small, wide, waist, top + 1.5, '#565c62'); b.volume(small, waist - .2, waist + .1, '#474c51'); b.volume(wide, top + 1.5, top + 2, '#757b80'); top += 2; roofAt = y + F * .85
        ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; for (const k of [0, .5]) { const x = p[0] + (q[0] - p[0]) * k, z = p[1] + (q[1] - p[1]) * k; b.box(.7, waist - y - F * .85, .7, x + (middle(ring)[0] - x) * .08, (waist + y + F * .85) / 2, z + (middle(ring)[1] - z) * .08, '#ebe6da') } })
        const g = frame(wide); for (const s of [.2, .35, .5, .65, .8]) for (const t of [.02, .98]) { const [x, z] = g.at(s, t); b.box(3, 1.3, .5, x, top - 3, z, '#8cc0c4', g.angle) } break
      }
      case 'n-eng2': { // 위는 흰 타일, 아래 세 층은 짙은 돌
        wall(rings, y, y + 3 * F, 'slate', { down: true }); wall(rings, y + 3 * F, top, 'tiles'); roof(rings, top, '#e2e4e1', '#ffffff'); plant(rings, top, '#efefeb')
        const w = 1 - east as 0 | 1, n = Math.round(f.long / 6.6); for (let i = 0; i <= n; i++) put(i / n, w ? 1.02 : -.02, .55, top - y - 3 * F, .9, (top + y + 3 * F) / 2, '#9fa5a8')
        const e = east ? 1.16 : -.16, p = f.at(.62, e), g = foot(p); b.box(9, top - g + 2, 6.4, p[0], (top + g) / 2 + .6, p[1], '#5f868c', f.angle); for (let k = 0; k < 9; k++) b.box(9.3, .35, 6.7, p[0], g + 1 + (top - g) * k / 8.4, p[1], '#dfe3e2', f.angle)
        door(.3, east, 6); no(f.at(.05, east), top - 2, ...dirOf(f, east)); break
      }
      case 'n-eng5': { // 위 네 층 흰 벽에 좁은 창, 아래는 짙은 벽돌
        wall(rings, y, y + 3 * F, 'darkbase', { down: true }); wall(rings, y + 3 * F, top, 'tall'); roof(rings, top, '#dcddd8', '#f7f6f2'); for (const [x, z] of [[27.5, -65.5], [47.5, -34]]) { const g = foot([x - 3, z + 2]); b.box(5.4, top - g + 3, 6, x, (top + g) / 2 + 1, z, '#4d4a4a', f.angle); b.box(2.4, top - g - 3, 6.2, x, (top + g) / 2, z, '#3d6167', f.angle) }
        const p: Point = [74.4, -13.4], u: Point = [Math.cos(f.angle), -Math.sin(f.angle)], g = foot([p[0] + 4, p[1] + 6]), end = Math.sign(u[1]) || 1; for (let i = 0; i < 7; i++) { const x = p[0] + u[0] * end * 1.2, z = p[1] + u[1] * end * 1.2; b.box(2.6, .3, 17, x, g + F * (i + 1), z, '#d8d7d1', f.angle) } for (const s of [-1, 1]) b.box(2.8, 7 * F + .6, .7, p[0] + u[0] * end * 1.2 + u[1] * s * 8.4, g + 3.5 * F, p[1] + u[1] * end * 1.2 - u[0] * s * 8.4, '#cfcec8', f.angle)
        for (let i = 0; i < 5; i++) { const x = p[0] + u[0] * end * (3 + i * .8), z = p[1] + u[1] * end * (3 + i * .8); b.box(.85, 1.4, 18, x, g + .55 - i * .18, z, '#cbc8bf', f.angle) }
        plant([f.part(.05, .95, .1, .9)], top, '#eceae4'); no([51.5, -53], top - 2.4, ...dirOf(f, south ? 0 : 1)); door(.35, 1 - south as 0 | 1, 6); break
      }
      case 'n-hambak': {
        const main: Point[] = [[109.7, 46.9], [120.5, 64.1], [173.6, 30.8], [162.7, 13.5]], annex: Point[] = [[129.1, 58.7], [137.4, 71.9], [173.6, 49], [165.4, 36]], g = frame(main); block([main], y, top); plant([main], top); wall([annex], y, y + 2 * F, 'slabs', { down: true }); roof([annex], y + 2 * F, '#6f7a74', '#e5e6e2')
        solids.push({ ring: main, top }, { ring: annex, top: y + 2 * F }); no(g.at(.05, sideOf(g, 0, -1)), top - 2.2, ...dirOf(g, sideOf(g, 0, -1) as 0 | 1)); break
      }
      case 'n-eng3': { wall(rings, y, y + F, 'base', { down: true }); wall(rings, y + F, top, 'brick'); roof(rings, top, '#c1bbb0', '#d9d2c6'); plant(rings, top, '#b27a63'); door(.5, east, 8, '#e4e0d5', 4); no(f.at(.08, east), top - 2.2, ...dirOf(f, east), '#f3efe6'); break }
      case 'n-eng4': { block(rings, y, top); const out = scaled(rings[0], 1.05); b.volume(out, top + .9, top + 1.3, '#9ba3a4'); for (const s of [0, 1]) for (let k = 0; k < place.floors; k++) { put(s ? 1.03 : -.03, .5, 1.6, .12, f.depth * .6, y + (k + 1) * F, '#8c9295'); put(s ? 1.05 : -.05, .5, .1, 1, f.depth * .6, y + (k + 1) * F + .5, '#8c9295') } no(f.at(.5, south), top - 1, ...dirOf(f, south)); break }
      case 'n-design': { block(rings, y, top); plant(rings, top); for (const ring of rings.slice(0, 2)) { const g = frame(ring), s = sideOf(g, 0, 1) as 0 | 1; door(.5, s, 6, '#efe8d8', 3, g); for (let i = 1; i < 8; i++) put(i / 8, s ? 1.01 : -.01, .5, top - y, .6, (y + top) / 2, '#efe8d8', g) } no(f.at(.1, south), top - 1.6, ...dirOf(f, south)); break }
      case 'n-coop': { const [a, c] = rings.length > 1 ? rings : [rings[0], rings[0]], hi = top; block([a], y, hi); const g = frame(a); b.volume(g.part(.3, .75, .1, .5), hi, hi + 3, '#e6dcc4'); if (c !== a) { wall([c], y, hi - F, 'teal', { down: true }); roof([c], hi - F, '#c8c0ae', '#efe8d6') } solids.push(...rings.map((ring, i) => ({ ring, top: i ? hi - F : hi })))
        const n = sideOf(g, 0, -1) as 0 | 1, p = g.at(.6, n), dir = dirOf(g, n), d = Math.hypot(...dir); for (const [h, k] of [[0, .5], [F, .5]] as const) { b.box(8.4, .5, .9, p[0] + dir[0] / d * .3, hi - 1.2 - h - k * 0, p[1] + dir[1] / d * .3, '#27497e', g.angle) } b.box(8.4, .5, .9, p[0] + dir[0] / d * .3, hi - 1.2 - 2 * F, p[1] + dir[1] / d * .3, '#27497e', g.angle); for (const s of [-1, 1]) b.box(.5, 2 * F + .5, .9, p[0] + dir[0] / d * .3 + Math.cos(g.angle) * s * 4, hi - 1.2 - F, p[1] + dir[1] / d * .3 - Math.sin(g.angle) * s * 4, '#27497e', g.angle)
        no(g.at(.2, n), hi - 1.8, ...dir); break }
      case 'n-hybrid': { const office = f.part(0, .3, 0, 1), hall = f.part(.3, 1, 0, 1); wall([hall], y, top + 2, 'shed', { down: true }); wall([office], y, top, 'cream', { down: true }); roof([office], top, '#b9b5aa', '#d6d2c6'); roof([hall], top + 2, '#a8503f', '#b76250', .4); put(.65, .5, f.long * .7, .8, 1.4, top + 2.5, '#9a4738'); no(f.at(.12, south), top - 1.6, ...dirOf(f, south)); break }
      case 'n-lab18': { wall(rings, y, y + F * 1.1, 'glass', { down: true }); roofAt = y + F * 1.1; for (const ring of rings) { const g = frame(ring), n = Math.max(1, Math.round(g.long / 13)); for (let i = 0; i < n; i++) { const p = g.at((i + .5) / n, .5), sheet = new THREE.PlaneGeometry(g.long / n * 1.02, g.depth * 1.05, 10, 10), q = sheet.getAttribute('position'); for (let k = 0; k < q.count; k++) { const u = q.getX(k) / (g.long / n), v = q.getY(k) / g.depth; q.setZ(k, 2.4 - (u * u * 8 - v * v * 7)) } sheet.computeVertexNormals(); b.add(sheet.rotateX(-Math.PI / 2).rotateY(g.angle).translate(p[0], y + F * 1.1, p[1]), '#f4f5f3') } } top = y + F * 2; break }
      case 'n-tennis': { block(rings, y, y + F * 1.2); roofAt = y + F * 1.2; for (let i = 0; i < 9; i++) { const p = f.at((i + .5) / 9, .5); b.add(new THREE.CylinderGeometry(f.depth / 2, f.depth / 2, f.long / 9 - .25, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, .36, 1).rotateY(f.angle).translate(p[0], y + F * 1.2, p[1]), i % 2 ? '#f3f5f5' : '#e9edec') } top = y + F * 1.2 + f.depth * .18; break }
      case 'n-dorm1': { wall(rings, y, y + F, 'pinkbase', { down: true }); wall(rings, y + F, top, 'dorm'); roof(rings, top, '#8d9295', '#efe8d8', .4); for (const ring of rings) cone(scaled(ring, 1.02), top + .3, 3.6, '#63686c', .25); break }
      case 'n-dorm4': case 'n-dorm5': { wall(rings, y, y + 3 * F, 'pinkbase', { down: true }); wall(rings, y + 3 * F, top, 'dorm'); roof(rings, top, '#5f9a78', '#efe8d8'); plant(rings, top); for (const t of [0, 1]) { put(.5, t, 3, top - y - F, .5, (y + top) / 2 + F / 2, '#5f868c'); for (const s of [.04, .96]) for (let k = 1; k < place.floors; k++) { put(s, t, 3, .16, 1.5, y + k * F, '#efe8d8'); put(s, t ? 1 + .7 / f.depth : -.7 / f.depth, 3, .9, .08, y + k * F + .5, '#dccfb6') } } door(.5, south, 5); no(f.at(.2, south), top - 1.8, ...dirOf(f, south)); break }
      case 'n-athlete': block(rings, y, top); roof(rings, top + .05, '#5f9a78', '#efe8d8', 0); break
      case 'n-rotc': block(rings, y, top); break
      default: block(rings, y, top); plant(rings, top); if (rings[0].length < 30 && f.long > 14) door(.5, south, Math.min(6, f.long * .3)); if (place.no && f.long > 14) no(f.at(.1, south), top - 1.8, ...dirOf(f, south))
    }
    group.add(...b.finish())
  }
  const materials: THREE.MeshStandardMaterial[] = []
  group.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = object.receiveShadow = true; object.userData.place = place.id; materials.push(object.material as THREE.MeshStandardMaterial) } })
  const main = rings.reduce((a, c) => Math.abs(area(a)) >= Math.abs(area(c)) ? a : c), roof = roofAt ?? base + place.floors * F
  return { place, group, materials, rings, center: middle(main), base, top, roof, decks, solids: solids.length ? solids : rings.map(ring => ({ ring, top: roof })) }
}
/** 짧은 쪽 t면이 바라보는 방향 */
function dirOf(f: ReturnType<typeof frame>, t: number): Point { const a = f.at(.5, .5), c = f.at(.5, t); return [c[0] - a[0], c[1] - a[1]] }
