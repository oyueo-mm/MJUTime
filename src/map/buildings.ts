import * as THREE from 'three'
import type { Place, Point, SkinId } from './campus'
import { Builder, toShape } from './builder'
import { FLOOR, SKINS, skin } from './skin'
import { area, inRing, middle, type Ground, type MapData } from './geo'
import { buildMcc } from './landmarks'
import { buildLibrary, TERRACE } from './library'
import { adminArcade, adminColumns, adminFront, adminHeights, adminHigh, adminLane, adminLow } from './admin'
import { intlEast, intlLane } from './intl'
import { LANE } from './mirae'
import { buildNature } from './nature/buildings'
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
    const built = place.id === 'h-mcc' ? buildMcc(rings[0], ground) : buildLibrary(rings[0], ground); if (place.id === 'h-library') rings[0] = (built as ReturnType<typeof buildLibrary>).ring; group.add(...built.meshes); base = built.base; top = built.top; roofAt = built.roof; decks.push(...built.decks); solids.push(...built.solids)
  } else {
    const levels = all.map(p => foot(p)), low = Math.min(...levels), high = Math.max(...levels), y = base = low + (high - low) * .6, id = place.no ? Number(place.no) : place.id.length
    top = base + place.floors * F
    const wall = (parts: Point[][], from: number, to: number, name: SkinId = place.skin, o: { only?: (i: number) => boolean; down?: boolean } = {}) => { const mesh = new THREE.Mesh(walls(parts, { base: from, top: to, bay: SKINS[name].bay, foot, id, down: from === y, ...o }), skin(name)); group.add(mesh) }
    const rail = (points: Point[], at: number, h = 1.1, tone = '#c9cdcc', close = true) => points.forEach((p, i) => { const q = points[(i + 1) % points.length]; if (!close && i === points.length - 1) return; const d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; for (const k of [h, h * .55]) b.box(d, .06, .06, m[0], at + k, m[1], tone, a); for (let k = 0; k <= d; k += 2) b.box(.06, h, .06, p[0] + (q[0] - p[0]) * k / d, at + h / 2, p[1] + (q[1] - p[1]) * k / d, tone) })
    const lip = (ring: Point[], to: number, h: number, tone: string, out = .15) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1]; b.box(Math.hypot(dx, dz) + .3 + out, h, .3 + out, (p[0] + q[0]) / 2, to + h / 2 - .05, (p[1] + q[1]) / 2, tone, -Math.atan2(dz, dx)) })
    const roof = (parts: Point[][], to: number, tone = look.roof, edge = look.band, h = .9) => { for (const ring of parts) { b.add(new THREE.ShapeGeometry(toShape(ring)).rotateX(-Math.PI / 2).translate(0, to, 0), tone); if (h) lip(ring, to, h, edge) } }
    const block = (parts: Point[][], from: number, to: number, name: SkinId = place.skin) => { wall(parts, from, to, name); roof(parts, to, SKINS[name].roof, SKINS[name].band) }
    /** 바깥쪽이 그 방향을 보는 변만 */
    const facing = (dx: number, dz: number) => (i: number) => { const r = rings[0], p = r[i], q = r[(i + 1) % r.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n: Point = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], out = inRing((p[0] + q[0]) / 2 + n[0] * .4, (p[1] + q[1]) / 2 + n[1] * .4, r) ? -1 : 1; return (n[0] * dx + n[1] * dz) * out > .85 }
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
    const made = place.campus === 'nature' ? buildNature({ place, rings, b, group, solids, F, y, f, frame, foot, wall, lip, roof, plant, no }) : null
    if (made) { base = made.base; top = made.top; roofAt = made.roof ?? null } else switch (place.id) {
      case 'h-main': {
        const end = facing(1, 0); wall(rings, y, top, 'h-main', { only: i => !end(i) }); wall(rings, y, top, 'blank', { only: end }); roof(rings, top) // 동쪽 끝은 흰 판벽에 창 한 줄
        const e1 = f.at(1, 0)[0] > f.at(0, 0)[0] ? 1 : 0, t0 = f.at(e1, .3)[1] > f.at(e1, .7)[1] ? .3 : .7; for (let k = 1; k < place.floors; k++) { put(e1, t0, .16, 2.1, 3.6, y + k * F + 1.9, '#4c5b61'); put(e1, t0, .7, .5, 3.9, y + k * F + .75, '#e2e4e1'); put(e1, .5, .06, .07, f.depth, y + k * F, '#b9bdbb') }
        plant(rings, top); const s = f.at(0, 0)[0] < f.at(1, 0)[0] ? .74 : .26, [x, z] = f.at(s, south ? .94 : .06)
        const sign = plate('명지대학교', 4.2, '#1d3f86'); sign.position.set(x, top + 3.4, z + .3); sign.rotation.y = Math.abs(f.angle) > Math.PI / 2 ? f.angle + Math.PI : f.angle; group.add(sign)
        for (let i = 0; i <= 10; i++) put(s + (i - 5) * 2.4 / f.long, south ? .94 : .06, .14, 5.6, .14, top + 2.8, '#b9bfc2'); for (const h of [.9, 5.5]) put(s, south ? .94 : .06, 24, .14, .14, top + h, '#b9bfc2')
        break
      }
      case 'h-student': { // 층 높이 3.42, 12칸. 가운데 네 칸은 아래 일곱 층이 흙빛
        const e: Point = [-253.8, 277.3], u: Point = [-.99717, .0752], at = (m: number, d = 0): Point => [e[0] + u[0] * m + .0752 * d, e[1] + u[1] * m + .99717 * d]; base = foot([-263, 283]) - 1.2; top = foot([-263, 283]) + 1.4 + 34.2
        block(rings, base, top); wall([[at(10.2, .16), at(20.4, .16), at(20.4, -.4), at(10.2, -.4)]], base, top - 10.26, 'clayface'); plant(rings, top); no(at(15.3, .3), top - 6.9, .0752, 1, '#a9c4d6', 2.4); break
      }
      case 'h-mirae': { // 벽돌 아래층, 하얀 다섯 층, 서쪽 위 두 층은 잿빛 금속판
        const h = (v: number) => foot(LANE) - 39.2 + v, blank = facing(1, 0), body = rings[0], cap: Point[] = [[-457.9, 282.1], [-456.1, 303.8], [-425.2, 301.2], [-426.4, 280.2]]; base = h(40.1); top = h(61.4)
        wall(rings, h(40.1), h(43.5), 'miraebrick', { only: i => !blank(i) }); wall(rings, h(43.5), top, 'h-mirae', { only: i => !blank(i) }); wall(rings, h(40.1), top, 'blank', { only: blank }); b.volume(scaled(body, .997), h(36), h(40.2), '#d9d6cd')
        roof(rings, top, '#8fb596', '#f3f3f0', .6); wall([cap], h(55.3), h(61.7), 'miraetop'); b.volume(cap, h(55.2), h(55.35), '#5b6165'); roof([cap], h(61.7), '#969b9d', '#7f8589', .25)
        for (let i = 0; i < 9; i++) b.box(.08, .05, 20.6, -455 + i * 3.4, h(61.74), 292.2, '#7d8386', .085); b.box(10, 3, 12, -419.5, top + 1.5, 285, '#dfe3dd', .085); b.box(4.6, 1.6, 9, -409.8, top + .8, 289, '#b9c0bd', .085); solids.push({ ring: body, top: h(61.7) }); break }
      case 'h-intl': { // 서쪽 현관이 4층 높이, 동쪽은 그 아래로 두 층 더 있다. 층마다 3.05m
        const T = foot(TERRACE) + 1.24, P = 3.05, L = intlLane((x, z) => ground.at(x, z)), attic = T + 17.35, blank = facing(0, 1), [, , se, sw] = rings[0], at = (s: number): Point => [sw[0] + (se[0] - sw[0]) * s, sw[1] + (se[1] - sw[1]) * s + .06], turn = -Math.atan2(se[1] - sw[1], se[0] - sw[0]), hole = (s: number, h: number, w: number, t: number, tone = '#5b7078') => { const [x, z] = at(s); b.box(w + .16, t + .16, .06, x, h, z, '#fafaf8', turn); b.box(w, t, .1, x, h, z + .02, tone, turn) }
        base = T - 2 * P; top = T + 20.9; wall(rings, base, attic, 'h-intl', { only: i => i === 3 }); wall(rings, T, attic, 'h-intl', { only: i => i === 1 }); wall(rings, L - 1, T, 'blank', { only: i => i === 1 }); wall(rings, Math.min(base, L - 1), attic, 'blank', { only: blank }); intlEast(b, L, T, attic); wall([scaled(rings[0], 1.004)], attic, top, 'intltop'); roof(rings, top, '#dfe1e0', '#8d959b', .3); lip(rings[0], attic - .1, .22, '#6f7679', .25)
        for (let k = 0; k < 6; k++) { const y = T + k * P; hole(.09, y + 1.75, .46, 1.5); hole(.965, y + 1.75, .46, 1.5); hole(.47, y + 1.95, 2.4, .62) } for (let i = 0; i < 6; i++) hole((i + .8) / 6.6, attic + 2, .9, 1.7); no(at(.86), attic - 1.5, se[1] - sw[1], se[0] - sw[0], '#4a74ad', 1.9)
        for (const [e, tall] of [[1.9, 1.7], [5.2, .55], [8.6, .55]]) { const [x, z] = at(tall > 1 ? .955 : .5); b.box(tall > 1 ? .62 : 2.5, tall, .1, x, L + e + .6, z + .05, '#48575d', turn) }
        const core: Point[] = [[-249, 197.5], [-235.4, 197.5], [-235.2, 207.4], [-249, 207.6]], low = Math.min(foot([-249, 198]), foot([-249, 207])) - 1; wall([core], low, top + 1.5, 'blank'); roof([core], top + 1.4, '#7fb592', '#e4e6e4', .2); solids.push({ ring: rings[0], top }, { ring: core, top: top + 1.5 }); b.box(2.4, .5, 4.4, -237, top + .25, 221.4, '#8fb3b0')
        for (let k = 0; k < 6; k++) for (const z of [198.8, 206.2]) b.box(.1, 1.3, .8, -249.04, T + 3 + k * P, z, '#5b7078'); b.box(.12, 2.5, 2.3, -249.04, T + 1.5 + 1.25, 201, '#33464a'); b.box(1.5, .2, 3.4, -249.7, T + 1.5 + 2.85, 201, '#8d959a'); break }
      case 'h-admin': { // 길 쪽은 휜 기둥 줄 뒤로 1·2층이 물러나고, 맨 위는 하얀 틀만 선 테라스
        const L = adminLane((x, z) => ground.at(x, z)), h = adminHeights, first = L + .3, high = L + h.top, last = rings[0].length - 1, front = (i: number) => i > 3 && i < last, plain = (i: number) => i === 1 || i === 3, tower: Point[] = [[-178.4, 273.4], [-174.6, 270.6], [-168.3, 278.6], [-171.6, 281.4]], core: Point[] = [[-202.9, 285.6], [-195.6, 279.5], [-190, 286.6], [-198, 294], [-203, 295]]
        base = L; top = high; b.volume(adminLow, L - 5, first, '#8494a1')
         wall([adminLow], first, L + h.third, 'greywall', { only: front })
        { const rear = (i: number) => !front(i) && !plain(i) && i !== last; wall([adminHigh], L + .15, L + 17.95, 'adminback', { only: rear }); wall([adminHigh], L + 17.95, high, 'greywall', { only: rear }) } wall([adminHigh], L + h.terrace, high, 'h-admin', { only: front }); wall(rings, first, high, 'greywall', { only: plain }); wall(rings, L - 5, high, 'greywall', { only: i => i === last }); wall(rings, L + h.third, L + h.terrace, 'h-admin', { only: front })
        roof([adminHigh], L + h.roof, '#8fb596', '#f3f3f0', .6); for (const ring of [tower, core]) { wall([ring], ring === tower ? L : L + h.roof, L + (ring === core ? 23.2 : 20.3), 'greywall'); roof([ring], L + (ring === core ? 23.1 : 20.2), '#8fb596', '#f3f3f0', .35) }
        const pane = (z: number, y: number, w: number, t: number, tone: string, out: number) => b.box(.1, t, w, -221.2 + (z - 286.6) * .0606 - out, y, z, tone, -.0606); for (let i = 0; i < 5; i++) { const y = L + 2 + i * 3.65; pane(298, y, 1.9, 2.9, '#3c464c', 0); pane(298, y + .5, 1.7, 1.6, '#7d959b', .03); pane(298, y - .9, 1.7, .9, '#566b7a', .03) }
        { const q = (f: number, d = .02): Point => [-202.9 + 7.6 * f - .644 * d, 285.6 - 6.4 * f - .765 * d]; for (let k = 0; k < 7; k++) for (const f of [.2, .7]) { const [x, z] = q(f, k === 5 ? .26 : .02), y = L + 2.4 + k * 3.25; b.box(1.15, 1.1, .1, x, y, z, k > 4 ? '#46576c' : '#4f5f63', .7); b.box(.07, 1.1, .14, x, y, z, '#39434a', .7); b.box(1.25, .07, .14, x, y - .55, z, '#39434a', .7) }
          { const [x, z] = q(.05); b.box(.72, 18.6, .1, x, L + 13, z, '#4c6480', .7); for (let y = 4; y < 22; y += 1.63) b.box(.74, .08, .14, x, L + y, z, '#39434a', .7) } for (const [e, h] of [[0, 1.5], [.5, 1.9], [.9, 1.7]]) b.box(.16, h, .16, -196.9 + e, L + 23.2 + h / 2, 281.6, '#8d9396') }
        group.add(...adminFront(b, L)); for (let i = 0; i < 2; i++) for (let j = 0; j < 9; j++) b.box(1.5, .9, .9, -196.4 + j * 1.5 + i * 1.1, L + h.roof + .5, 299 - j * 1.22 + i * 1.3, '#c9cecd', .69)
        no([-218.8, 309.85], high - 5.3, .05, 1, '#7d9cc0', 2.1); solids.push({ ring: adminLow, top: high }, { ring: rings[0], top: high, bottom: L + 7.2 }, { ring: tower, top: L + 20.3 }, ...adminColumns().map(ring => ({ ring, top: high }))); decks.push({ ring: adminArcade, at: () => L + .15 }); roofAt = high; break }
      case 'h-dorm': { // 앞마당 높이의 하얀 아래층, 벽돌 여섯 층, 하얀 꼭대기와 내민 처마
        const T = foot([-284.4, 230]) + 3.7, low = T + 3.7, high = low + 6 * 3.1; base = T; top = high + 5.4; wall(rings, base - 7, base, 'gymstone'); wall(rings, base, low, 'dormwhite'); wall(rings, low, high, 'h-dorm'); wall(rings, high, top, 'dormwhite'); lip(rings[0], low - .15, .4, '#efece4', .3); lip(rings[0], high - .1, .25, '#efece4', .2)
        roof(rings, top, '#d8d6cf', '#cfdccb'); b.volume(scaled(rings[0], 1.012), top - .3, top + .1, '#dcd9cf')
        const lift: Point[] = [[-322.2, 222.6], [-314.9, 216.7], [-309.8, 222.1], [-317, 229.3]]; wall([lift], base + 6, high, 'h-dorm'); wall([lift], high, top + 2.6, 'dormwhite'); roof([lift], top + 2.6, '#dddbd3', '#efece4', .4) // 뒤로 내민 계단탑
        for (const [x, z, yaw] of [[-293.7, 187, 0], [-295.4, 194.7, -.2], [-297.2, 201.6, -.35], [-299.1, 208.3, -.6], [-302.4, 215.3, -.8], [-307, 220.6, -.9], [-324.2, 234.8, -1.2], [-331.6, 237.7, -1.4], [-339.2, 239.3, -1.5]]) for (const v of [-1, 1]) { b.box(1.5, 1.3, 1.1, x + v * Math.cos(yaw), top + .8, z - v * Math.sin(yaw), '#d3d6d4', yaw); b.box(1.1, .06, .8, x + v * Math.cos(yaw), top + 1.47, z - v * Math.sin(yaw), '#8e9594', yaw) } for (let i = 0; i < 9; i++) b.box(1.6, .9, 1, -296.6 + i * .03, top + .6, 179.4 + i * 1.75, '#a9adab')
        const on = (p: Point, q: Point, s0: number, s1: number, y0: number, y1: number, tone: string, out: number) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], s = (s0 + s1) / 2; b.box(s1 - s0, y1 - y0, .3, p[0] + u[0] * s - u[1] * out, (y0 + y1) / 2, p[1] + u[1] * s + u[0] * out, tone, -Math.atan2(u[1], u[0])) }
        const A: Point = [-291.3, 216.7], B: Point = [-297.2, 225.6], C: Point = [-305.4, 232], D: Point = [-314.2, 238]
        for (let k = 0; k < 5; k++) { on(D, C, 3, 10.6, low + .5 + k * 3.1, low + 2.9 + k * 3.1, '#5f868c', .1); on(D, C, 2.8, 10.6, low + 2.9 + k * 3.1, low + 3.6 + k * 3.1, '#41565a', .14); on(C, B, 0, 4.4, low + .5 + k * 3.1, low + 2.9 + k * 3.1, '#5f868c', .1); on(C, B, 0, 4.6, low + 2.9 + k * 3.1, low + 3.6 + k * 3.1, '#41565a', .14) }
        on(C, B, 5.6, 10.3, low + 3.7, low + 5.9, '#8cc0c4', .1); on(B, A, .1, 10.4, low + 3.7, low + 5.9, '#8cc0c4', .1); on(B, A, 0, 10.6, low + 3.45, low + 3.7, '#efece4', .16)
        on(B, A, .6, 7.4, T, T + 3, '#2f3335', .12); on(B, A, .4, 7.8, T + 3, T + 3.4, '#efece4', 1.4); for (const s of [.8, 7.4]) on(B, A, s - .2, s + .2, T, T + 3, '#efece4', 2.4); break }
      case 'n-create': { // 유리 상자 위에 더 큰 흰 상자
        const lower = f.part(.06, .94, .1, .9), lift = y + F, ring = rings[0]
        wall([lower], y, lift, 'glass', { down: true }); b.volume(ring, lift - .5, lift, '#f6f7f5'); wall([ring], lift, top, 'slits'); roof([ring], top, '#cfd0c9', '#ffffff', 1.3)
        b.volume(f.part(.24, .8, .3, .74), top + .1, top + 1, '#7fb4d0'); for (let i = 0; i <= 16; i++) put(.24 + .56 * i / 16, .52, .12, .2, f.depth * .44, top + 1.05, '#eef2f2'); for (let i = 0; i <= 5; i++) put(.52, .3 + .44 * i / 5, f.long * .56, .2, .12, top + 1.06, '#eef2f2')
        const deepEnd = f.at(0, .5)[0] < f.at(1, .5)[0] ? 0 : 1 // 서남쪽 끝은 옥상까지 뚫린 깊은 틀
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put(Math.abs(deepEnd - (.035 + j * .04)), .18 + i * .21, f.long * .028, .1, f.depth * .13, top + .06, '#59676c')
        // 양 끝은 위로 갈수록 바깥으로 기운다. 긴 면에 뚫린 베란다 두 줄
        for (const e of [0, 1]) { const [a, c, o] = e ? [.985, 1.001, 1.034] : [-.001, .015, -.034]; b.loft(f.part(a, c, -.004, 1.004), e ? f.part(a, o, -.004, 1.004) : f.part(o, c, -.004, 1.004), lift - .5, top + 1.2, '#eef0ee') }
        for (const t of [0, 1]) for (const s of [.77, .84]) for (let k = 1; k < place.floors; k++) { const sx = deepEnd ? 1 - s : s; put(sx, t ? 1.002 : -.002, 3, 2.3, .12, y + k * F + 1.8, '#2b3338'); put(sx, t ? 1.004 : -.004, 3, .7, .12, y + k * F + 1, '#dfe2e0') }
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
        const ring = rings[0], inner = scaled(ring, .93), eave = y + 4 * F - 1; wall([inner], y, y + F, 'gymtile', { down: true }); for (const [h, k, t] of [[-.5, 1.03, 1], [1.5, 1.05, .8]]) b.volume(scaled(ring, k), y + F + h, y + F + h + t, '#d9cfb3'); wall([ring], y + F, y + F * 2, 'gymtile'); wall([scaled(ring, 1.012)], y + F * 2, eave - 1.6, 'gymstone'); wall([ring], eave - 1.6, eave, 'glass')
        const out = scaled(ring, 1.045), [x, z] = middle(ring); b.volume(out, eave, eave + 1.3, '#3c4656'); cone(scaled(ring, 1.03), eave + 1.3, 5.2, '#a9a798', .13); b.add(new THREE.CylinderGeometry(4.6, 4.8, 2, 8).translate(x, eave + 7.4, z), '#5f868c'); b.add(new THREE.CylinderGeometry(1, 5.4, 1.2, 8).translate(x, eave + 9, z), '#98968a')
        roofAt = eave; top = eave + 9.6; { const w = ring.reduce((a, p) => p[0] < a[0] ? p : a), v = ring[(ring.indexOf(w) + 1) % 8], m: Point = [(w[0] + v[0]) / 2, (w[1] + v[1]) / 2]; no(scaled([m, [2 * x - m[0], 2 * z - m[1]]], 1.03)[0], y + F * 2.7, m[0] - x, m[1] - z, '#2d3340', 3.4) } break
      }
      case 'n-culture': { block(rings, y, top); for (const p of [rings[0][0], rings[0][5], rings[0][8]]) { const m = middle(rings[0]), q: Point = [p[0] + (m[0] - p[0]) * .06, p[1] + (m[1] - p[1]) * .06]; b.box(5, top - y + 3.4, 5, q[0], (y + top) / 2 + 1.2, q[1], '#e3dccb', f.angle) } no(f.at(.5, south), top - 1.4, ...dirOf(f, south)); break }
      case 'n-science': { // 짙은 돌기둥 사이에 유리 격자
        wall(rings, y, y + 2 * F, 'grid', { down: true }); wall(rings, y + 2 * F, top, 'balcony'); roof(rings, top, '#a5aaac', '#8d9499')
        for (const t of [0, 1]) { const n = Math.round(f.long / 4.3); for (let i = 0; i <= n; i++) put(i / n, t, 1.05, 2 * F + 1.6, .9, y + F - .8, '#6d757b') } for (const s of [0, 1]) { const n = Math.round(f.depth / 4.3); for (let i = 0; i <= n; i++) put(s, i / n, .9, 2 * F + 1.6, 1.05, y + F - .8, '#6d757b') } lip(rings[0], y + F * 1.02, .16, '#c9cdcd', .1); lip(rings[0], y + 2 * F, .4, '#7d858a', .3)
        put(.5, .5, f.long * .5, 3, f.depth * .3, top + 1.5, '#8b9296'); for (const s of [.32, .44, .56, .68]) { const [x, z] = f.at(s, .34); b.add(new THREE.CylinderGeometry(1.5, 1.5, 3.4, 14).translate(x, top + 1.8, z), '#eceeed') } for (const t of [.72, .8]) put(.5, t, f.long * .7, .7, .7, top + 1.2, '#c9cfd0'); rail(f.part(.02, .98, .03, .97), top + .8)
        door(.5, east, 7); no(f.at(.06, east), top - 1.8, ...dirOf(f, east), '#f1f3f2'); break
      }
      case 'n-bangmok': { // 분홍 돌벽에 짙은 배 모양 덩어리가 걸쳐 있다. 앞마당은 길보다 2m 높다
        const ring = area(rings[0]) > 0 ? [...rings[0]].reverse() : rings[0], hall = foot([53.5, 28.7]) + 2, west: Point[] = [[39, 48], [22.5, 59], [28, 67.4], [44.5, 56.4]], tail: Point[] = [[42.4, 54], [49.6, 55.6], [48.6, 61], [42, 66], [34, 67.6], [31, 60]]
        top = hall + 9.9; wall([west], y, hall + 8.2, 'pinktile', { down: true }); roof([west], hall + 8.2, '#c9bdb2', '#d9c9bd', .3); wall([tail], hall - 3, hall + 4.4, 'glass', { down: true }); { const back: Point[] = [[45.6, 57.4], [56.8, 57.6], [60.4, 63], [47.4, 69.4], [44, 65.4]]; wall([back], hall - 4, hall + 2.7, 'gymcream', { down: true }); roof([back], hall + 2.7, '#d9cfc4', '#e3dacf', .3); solids.push({ ring: back, top: hall + 2.7 }); const side: Point[] = [[29.6, 65], [34.6, 70.6], [41.6, 68.2], [38, 62]]; wall([side], hall - 4, hall + 4.2, 'welfare', { down: true }); solids.push({ ring: side, top: hall + 4.2 }) } b.loft(scaled(ring, .95), ring, hall + 4.3, hall + 5.2, '#5d6469'); wall([ring], hall + 5.2, top, 'drum'); roof([ring], top, '#83898d', '#666d72', .3)
        b.add(new THREE.CylinderGeometry(.5, .5, 5.4, 18).translate(51.6, hall + 1.8, 52.4), '#a79f95'); const gate = -Math.atan2(5.6, 7.2) * .3; b.box(5, 2.7, .3, 45.4, hall + 1.35, 54.4, '#3b3230', gate); b.box(5.4, .5, .4, 45.4, hall + 3, 54.4, '#6d5f58', gate); for (let i = 0; i <= 5; i++) b.box(.08, 2.7, .36, 43 + i * .96, hall + 1.35, 53.7 + i * .29, '#8b8580', gate)
        const [px, pz] = [29.4, 54.4]; b.box(4.2, 1.1, .3, px, hall + .3, pz, '#5d7078', .588); b.box(5, 2.6, .5, 20.6, hall - .6, 60.2, '#d9d0bd', .588)
        solids.push({ ring: west, top: hall + 8.2 }, { ring: tail, top: hall + 4.4 }, { ring, top, bottom: hall + 4.3 }); roofAt = top; no([36.4, 49.7], hall + 6.6, -11, -16.5, '#3f5488', 2.2); break
      }
      case 'n-eng2': { // 위는 흰 타일, 아래 세 층은 짙은 돌
        wall(rings, y, y + 3 * F, 'slate', { down: true }); wall(rings, y + 3 * F, top, 'tiles'); roof(rings, top, '#e2e4e1', '#ffffff'); plant(rings, top, '#efefeb')
        const w = 1 - east as 0 | 1, n = Math.round(f.long / 6.6); for (let i = 0; i <= n; i++) put(i / n, w ? 1.02 : -.02, .55, top - y - 3 * F, .9, (top + y + 3 * F) / 2, '#9fa5a8')
        const e = east ? 1.16 : -.16, p = f.at(.62, e), g = foot(p); b.box(9, top - g + 2, 6.4, p[0], (top + g) / 2 + .6, p[1], '#5f868c', f.angle); for (let k = 0; k < 9; k++) b.box(9.3, .35, 6.7, p[0], g + 1 + (top - g) * k / 8.4, p[1], '#dfe3e2', f.angle)
        door(.3, east, 6); no(f.at(.05, east), top - 2, ...dirOf(f, east)); break
      }
      case 'n-eng5': { // 위 네 층 흰 벽에 좁은 창, 아래는 짙은 벽돌
        wall(rings, y, y + 3 * F, 'darkbase', { down: true }); wall(rings, y + 3 * F, top, 'tall'); roof(rings, top, '#dcddd8', '#f7f6f2'); for (const [x, z] of [[37, -65.6], [57, -34.4]]) { const g = foot([x - 3, z + 2]); b.box(5.4, top - g + 3, 6, x, (top + g) / 2 + 1, z, '#4d4a4a', f.angle); b.box(2.4, top - g - 3, 6.2, x, (top + g) / 2, z, '#3d6167', f.angle) }
        const p: Point = [77.8, -18.8], u: Point = [Math.cos(f.angle), -Math.sin(f.angle)], g = foot([p[0] + 4, p[1] + 6]), end = Math.sign(u[1]) || 1; for (let i = 0; i < 7; i++) { const x = p[0] + u[0] * end * 1.2, z = p[1] + u[1] * end * 1.2; b.box(2.6, .3, 17, x, g + F * (i + 1), z, '#d8d7d1', f.angle) } for (const s of [-1, 1]) b.box(2.8, 7 * F + .6, .7, p[0] + u[0] * end * 1.2 + u[1] * s * 8.4, g + 3.5 * F, p[1] + u[1] * end * 1.2 - u[0] * s * 8.4, '#cfcec8', f.angle)
        for (let i = 0; i < 5; i++) { const x = p[0] + u[0] * end * (3 + i * .8), z = p[1] + u[1] * end * (3 + i * .8); b.box(.85, 1.4, 18, x, g + .55 - i * .18, z, '#cbc8bf', f.angle) }
        plant([f.part(.05, .95, .1, .9)], top, '#eceae4'); no(f.at(.5, 1 - south), top - 2.4, ...dirOf(f, south ? 0 : 1)); door(.35, 1 - south as 0 | 1, 6); break
      }
      case 'n-hambak': {
        const main: Point[] = [[109, 46.4], [121.6, 65], [174.6, 30.4], [162, 10]], annex: Point[] = [[130.4, 60], [138.6, 75], [176.6, 50.4], [167.6, 37]], g = frame(main); block([main], y, top); plant([main], top); wall([annex], y, y + 2 * F, 'slabs', { down: true }); roof([annex], y + 2 * F, '#6f7a74', '#e5e6e2')
        solids.push({ ring: main, top }, { ring: annex, top: y + 2 * F }); no(g.at(.05, sideOf(g, 0, -1)), top - 2.2, ...dirOf(g, sideOf(g, 0, -1) as 0 | 1)); break
      }
      case 'n-eng3': { wall(rings, y, y + F, 'base', { down: true }); wall(rings, y + F, top, 'brick'); roof(rings, top, '#c1bbb0', '#d9d2c6'); plant(rings, top, '#b27a63'); door(.5, east, 8, '#e4e0d5', 4); no(f.at(.08, east), top - 2.2, ...dirOf(f, east), '#f3efe6'); break }
      case 'n-eng4': { block(rings, y, top); const out = scaled(rings[0], 1.05); b.volume(out, top + .9, top + 1.3, '#9ba3a4'); for (const s of [0, 1]) for (let k = 0; k < place.floors; k++) { put(s ? 1.03 : -.03, .5, 1.6, .12, f.depth * .6, y + (k + 1) * F, '#8c9295'); put(s ? 1.05 : -.05, .5, .1, 1, f.depth * .6, y + (k + 1) * F + .5, '#8c9295') } no(f.at(.5, south), top - 1, ...dirOf(f, south)); break }
      case 'n-design': { block(rings, y, top); plant(rings, top); for (const ring of rings.slice(0, 2)) { const g = frame(ring), s = sideOf(g, 0, 1) as 0 | 1; door(.5, s, 6, '#efe8d8', 3, g); for (let i = 1; i < 8; i++) put(i / 8, s ? 1.01 : -.01, .5, top - y, .6, (y + top) / 2, '#efe8d8', g) } no(f.at(.1, south), top - 1.6, ...dirOf(f, south)); break }
      case 'n-coop': { const [a, c] = rings.length > 1 ? rings : [rings[0], rings[0]], hi = top; block([a], y, hi); const g = frame(a); b.volume(g.part(.3, .75, .1, .5), hi, hi + 3, '#e6dcc4'); if (c !== a) { wall([c], y, hi - F, 'teal', { down: true }); roof([c], hi - F, '#c8c0ae', '#efe8d6') } solids.push(...rings.map((ring, i) => ({ ring, top: i ? hi - F : hi })))
        const n = sideOf(g, 0, -1) as 0 | 1, p = g.at(.44, n), dir = dirOf(g, n), d = Math.hypot(...dir); for (const [h, k] of [[0, .5], [F, .5]] as const) { b.box(8.4, .5, .9, p[0] + dir[0] / d * .3, hi - 1.2 - h - k * 0, p[1] + dir[1] / d * .3, '#27497e', g.angle) } b.box(8.4, .5, .9, p[0] + dir[0] / d * .3, hi - 1.2 - 2 * F, p[1] + dir[1] / d * .3, '#27497e', g.angle); for (const s of [-1, 1]) b.box(.5, 2 * F + .5, .9, p[0] + dir[0] / d * .3 + Math.cos(g.angle) * s * 4, hi - 1.2 - F, p[1] + dir[1] / d * .3 - Math.sin(g.angle) * s * 4, '#27497e', g.angle)
        for (const h of [0, F]) for (const s of [-2, 2]) b.box(3.4, 2, .7, p[0] + dir[0] / d * .16 + Math.cos(g.angle) * s, hi - 1.2 - h - F / 2, p[1] + dir[1] / d * .16 - Math.sin(g.angle) * s, '#4d6f7c', g.angle); no(g.at(.1, n), hi - 1.8, ...dir); break }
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
