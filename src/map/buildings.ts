import { miraeFace } from './mirae'
import { DORM_EAST, DORM_HOUSE, DORM_TOWER, DORM_WEST, dormTop } from './dorm'
import * as THREE from 'three'
import type { Place, Point, SkinId } from './campus'
import { Builder, toShape } from './builder'
import { FLOOR, SKINS, skin } from './skin'
import { area, inRing, middle, type Ground, type MapData } from './geo'
import { buildMcc } from './landmarks'
import { buildLibrary, TERRACE } from './library'
import { adminArcade, adminColumns, adminFront, adminHeights, adminHigh, adminLane, adminLow } from './admin'
import { intlEast, intlLane, intlTop, intlWest } from './intl'
import { coffers, type Cell } from './coffer'
import { STUDENT_FLOOR } from './student'
import { PLAZA } from './works'
import { LANE } from './mirae'
import { OUTLINES } from './nature/outline'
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
    const no = (p: Point, at: number, dx: number, dz: number, tone = '#3b4045', size = 3, text = place.no ?? '') => { const mesh = plate(text, size, tone); const d = Math.hypot(dx, dz); mesh.position.set(p[0] + dx / d * .12, at, p[1] + dz / d * .12); mesh.rotation.y = Math.atan2(dx, dz); group.add(mesh); return mesh }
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
      case 'h-main': { // 층 3.3m, 창 16칸은 5.33m 간격. 2018년 드론 정면과 2026년 영상에서 쟀다. 북쪽 벽은 어림
        // 높이는 앞길에서 잰다. 뒤쪽 땅을 고쳐도 건물이 따라 움직이지 않는다
        const y = Math.min(foot([-354, 296.4]), foot([-347, 296.4]), foot([-338, 296.4])) + 1.9, A: Point = [-396.3, 292.2], u: Point = [.99895, -.04578], L = 98.3, D = 18.6, P = 3.3, W = 5.33, x0 = 6.6, R = y + 33.7, turn = -Math.atan2(u[1], u[0]), at = (m: number, d: number): Point => [A[0] + u[0] * m - u[1] * d, A[1] + u[1] * m + u[0] * d]
        const bar = (m: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => { const [x, z] = at(m, d); b.box(w, y1 - y0, t, x, (y0 + y1) / 2, z, tone, turn) }, quad = (m0: number, m1: number, d0: number, d1: number) => [at(m0, d0), at(m1, d0), at(m1, d1), at(m0, d1)]
        const north = facing(0, -1), WHITE = '#e9e7e2', CREAM = '#d4cab2', BLUE = '#7690b3', low = R - 31.38, mid = R - 8.28; top = R - .9; base = y
        const west = facing(-1, 0); wall(rings, y, top, 'greywall', { only: west, down: true }); wall([quad(5.6, 92.7, -1, 0)], low, top, 'greywall', { only: i => i === 2 }); for (const [m0, m1] of [[0, 5.6], [92.7, L]]) wall([quad(m0, m1, -1, 0)], low + 1.6, top, 'greywall', { only: i => i === 2 }); wall([quad(5.6, 92.7, -1, 0)], y, low, 'greywall', { only: i => i === 2, down: true })
        // 동쪽 벽은 가운데 창 줄이 0.5m 들어간 홈. 1층 양 끝 현관(`mirae.ts`, `student.ts`)도 1m 남짓 들어간다
        wall([quad(L - 1.7, L - .5, -D, 0)], low, top, 'greywall', { only: i => i === 1 }); wall([quad(L - 1, L, -8.75, 0)], low, top, 'greywall', { only: i => i < 2 }); wall([quad(L - 1, L, -D, -12.05)], low, top, 'greywall', { only: i => i === 1 || i === 2 }); wall(rings, y, low, 'blank', { only: north, down: true }); roof(rings, top, '#6f9a78', WHITE, .95)
        // 남쪽: 위 두 층은 흰 벽, 그 아래는 살구색 띠와 두 층씩 엇갈린 파란 칸
        const face = quad(x0, x0 + W * 16, .02, .2), front = (i: number) => i === 2; wall([face], low, mid, 'h-main', { only: front }); wall([face], mid, R - .1, 'mainwhite', { only: front }); bar(x0 + W * 8, .1, W * 16, R - .1, R, .3, WHITE)
        for (let n = 2; n <= 8; n++) { const sill = low + (n - 2) * P, cross = [0, ...Array.from({ length: 15 }, (_, i) => i + 1).filter(g => n > 2 && (g % 2 ? n % 2 : n % 2 === 0)), 16]
          for (let i = 1; i < cross.length; i++) { const g0 = cross[i - 1], g1 = cross[i], a = x0 + g0 * W + (g0 ? .97 : 0), c = x0 + g1 * W - (g1 < 16 ? .97 : 0); bar((a + c) / 2, .22, c - a, sill - .42, sill + .95, .2, CREAM); bar((a + c) / 2, .23, c - a, sill + .95, sill + 1.01, .26, '#e4dcc8') }
          for (let g = 1; g < 16; g++) { bar(x0 + g * W, .23, 1.95, sill + .95, sill + 2.88, .08, BLUE); if (cross.includes(g)) bar(x0 + g * W, .22, 1.95, sill - .55, sill + 1, .08, BLUE) } }
        bar(x0 + W * 8, .22, W * 16, mid - .42, mid + .95, .2, CREAM)
        for (const g of [0, 2, 4, 6, 10, 12, 14, 16]) bar(x0 + g * W, .42, .13, low - .4, R - 1.3, .13, '#5d5a56')
        // 북쪽: 2층부터 0.9m 내민 잿빛 벽과 파란 세로 칸, 1층은 기둥 사이 쇠창살 창. 2025년 거리뷰 두 자리. 서쪽 절반은 남쪽 규칙을 따라 어림
        { const N = -19.5, PALE = '#d3d5d3', NB = '#7f91ab', out = quad(x0, x0 + W * 16, N, -18.6); wall([out], low, top, 'mainwhite', { only: i => i === 0 })
          for (const [m0, m1] of [[0, x0], [x0 + W * 16, L]]) bar((m0 + m1) / 2, -19.05, m1 - m0, low, top, .9, PALE); bar(L / 2, -19.05, L, low - .12, low + .02, .9, '#6f7376'); bar(L / 2, -19.1, L, top - .02, top + .85, .95, WHITE)
          for (let n = 2; n <= 10; n++) { const sill = low + (n - 2) * P; if (sill + 3 > top + 1) break; if (n > 8) bar(x0 + W * 8, N - .06, W * 16, sill - .5, sill + .95, .16, WHITE); else { bar(x0 + W * 4, N - .06, W * 8, sill - .5, sill + .95, .16, '#ddd6c0'); bar(x0 + W * 12, N - .06, W * 8, sill - .5, sill + .95, .16, PALE) }
            for (const m of [3.3, L - 3.3]) { bar(m, N + .4, 3.5, sill + .9, sill + 2.7, .12, '#d9d8d3'); bar(m, N + .33, 3.2, sill + 1.02, sill + 2.58, .1, '#59686b'); for (const v of [-.8, 0, .8]) bar(m + v, N + .3, .07, sill + 1.02, sill + 2.58, .1, '#d9dbd6') }
            for (let g = 1; g < 16; g++) { bar(x0 + g * W, N - .1, 1.3, sill + .95, sill + 2.8, .1, NB); if (n > 2 && (g % 2 ? n % 2 : n % 2 === 0)) bar(x0 + g * W, N - .12, 1.3, sill - .55, sill + 1, .12, NB) } }
          bar(L / 2, -18.68, L, y - 2.6, low, .14, '#8b8f91'); for (let g = 0; g <= 16; g++) { const m = x0 + g * W; bar(m, -19.25, .8, y - 2.6, low, .55, '#c7cac9'); if (g % 2) bar(m - .75, N - .2, .13, y - 1, R - 1.3, .13, '#4f5254'); if (g === 16) continue
            bar(m + W / 2, -18.8, 3.7, low - 2.35, low - .55, .1, '#3b4246'); for (let i = 0; i <= 12; i++) bar(m + W / 2 - 1.85 + i * 3.7 / 12, -18.88, .04, low - 2.35, low - .55, .04, '#a3a9ab'); bar(m + W / 2, -18.8, 3.2, y - .75, y - .35, .08, '#33383b') }
          bar(L - .4, -19.05, .85, y - 2.6, low, .9, '#c7cac9')
          // 북쪽 언덕으로 건너가는 좁은 날개. 폭과 길이는 항공사진, 높이는 뒷길 거리뷰. 밑으로 뒷길이 지난다
          const wing = quad(48.6, 55.2, -38.8, -19.4), up = R - .5, under = low + P * 1.5, SAND = '#dcd8c6'; b.volume(wing, under, up, SAND); roof([wing], up, '#7ba683', '#e2ddcc', .6); solids.push({ ring: wing, top: up, bottom: under })
          for (const m of [49.2, 54.6]) { bar(m, -27.8, .8, y - 3, under, .8, '#c7cac9'); solids.push({ ring: quad(m - .4, m + .4, -28.2, -27.4), top: under, bottom: y - 4 }) }
          for (let n = 3; n <= 10; n++) { const h = low + (n - 2) * P + 1.2; if (h < under + .3) continue
            for (const [m, d] of [[48.6, -34.6], [48.6, -24.4], [55.2, -34.6], [55.2, -24.4]]) { const pane = (t: number, w: number, y0: number, y1: number, tone: string, by = 0) => { const [x, z] = at(m, d + by); b.box(w, y1 - y0, t, x, (y0 + y1) / 2, z, tone, turn + Math.PI / 2) }; pane(.16, 5.4, h - .1, h + 1.15, '#efece2'); pane(.24, 5.1, h, h + 1.05, '#56666a'); for (const e of [-1.7, 0, 1.7]) pane(.3, .08, h, h + 1.05, '#d9dbd6', e); pane(.5, 5.5, h - .2, h - .1, '#efece2') } }
          bar(51.9, -38.84, 4, under + 1, up - 1.4, .1, '#e6e2d2') }
        // 양 끝 계단칸: 흰 기둥 사이로 키 큰 유리
        for (const [m0, m1] of [[1.7, 5.8], [93.1, 97.2]]) { bar((m0 + m1) / 2, .14, m1 - m0 + 1.6, low + 1.6, R - 1.2, .26, '#cbccc9'); const inner = m0 < 50 ? m1 + .45 : m0 - .55, outer = m0 < 50 ? m0 - .55 : m1 + .45; bar(outer, .3, .9, low + 1.2, R, .5, '#dfdedb'); bar(inner, .34, .8, low + 1.2, R, .58, '#d9cfb3')
          for (const [t0, t1] of [[2.1, 4.9], [6.4, 9.6], ...Array.from({ length: 6 }, (_, i) => [10.2 + i * P, 12.95 + i * P])]) { const c = (m0 + m1) / 2, w = m1 - m0; bar(c, .3, w, R - t1, R - t0, .08, '#687a7e'); for (let i = 0; i <= 5; i++) bar(m0 + w * i / 5, .35, i % 5 ? .045 : .07, R - t1, R - t0, .07, '#8b9292'); for (const f of [0, .3, .62, 1]) { const h = R - t1 + (t1 - t0) * f; bar(c, .35, w, h - .03, h + .03, .07, '#8b9292') } for (const i of [1, 3]) if ((i + Math.round(t0 * 3)) % 4) bar(m0 + w * (i + .5) / 5, .36, w / 5 - .12, R - t1 + (t1 - t0) * .33, R - t1 + (t1 - t0) * .59, .06, '#2f383b'); bar(c, .4, w, R - t1 - .3, R - t1 - .1, .26, '#dcdbd7') } }
        // 동쪽 끝: 층마다 가로줄, 가운데 창 한 줄. 1층은 양쪽 기둥 사이로 물러난 잿빛 벽
        bar(L - 1, -D / 2, .3, y - 2.6, low, D - 1.2, '#a8a9a5'); bar(L - .5, -D / 2, 1, low - .14, low, D, '#b9b8b3'); for (const d of [-.8, -17.8]) bar(L - .6, d, 1.2, y - 2.6, low, 1.5, '#d3d2cd')
        { const side = (d: number, w: number, y0: number, y1: number, t: number, tone: string, o = .02) => { const [x, z] = at(L + o, -d); b.box(t, y1 - y0, w, x, (y0 + y1) / 2, z, tone, turn) }
          for (let n = 1; n < 10; n++) for (const [d, w] of [[4.36, 8.72], [15.33, 6.54]]) side(d, w, R - 1.75 - n * P + .04, R - 1.75 - n * P + (n === 5 || n === 7 ? .16 : .1), .05, n === 5 || n === 7 ? '#7d97b3' : '#bbbdbf'); side(4.6, 7.4, low + 1.3, low + 6.6, .03, '#cbcac8', 0); side(10.4, 3.3, low, low + 2, .7, '#d6d4d1', -.35); side(10.4, 3.3, R - 1.6, top, .7, '#d9d7d5', -.35)
          side(10.4, 3.3, low + 2, R - 1.6, .1, '#cfcfcd', -.48); for (let n = 3; n <= 10; n++) { const h = R - 3.1 - (10 - n) * P; side(10.4, 3, h - .85, h + .95, .12, '#55666a', -.42); for (const v of [-1.5, -.5, .5, 1.5]) side(10.4 + v, .07, h - .85, h + .95, .16, '#9aa19f', -.4); for (const v of [-.85, .35, .95]) side(10.4, 3, h + v - .03, h + v + .03, .16, '#9aa19f', -.4); side(10.4, 3.3, h - 1.25, h - .98, .9, '#dad9d6', -.05) } }
        // 옥상: 회색 골 지붕을 얹은 강당, 간판 판, 서쪽 승강기 탑, 접시 안테나
        { const m0 = 55, m1 = L - 1.4, cut: [number, number][] = [[-1.6, 0], [-1.6, 1.9], [-3.6, 3.2], [-14.6, 3.2], [-17.2, 1.7], [-17.2, 0]], v = (m: number, i: number): [number, number, number] => { const [x, z] = at(m, cut[i][0]); return [x, top + .9 + cut[i][1] - (i === 0 || i === 5 ? .9 : 0), z] }, tones = ['#c9cbcd', '#b4b7bb', '#a7aaae', '#b4b7bb', '#c9cbcd'], pts: number[][] = [[], [], [], [], [], []]
          for (let i = 0; i < 5; i++) pts[i].push(...v(m0, i), ...v(m1, i), ...v(m1, i + 1), ...v(m0, i), ...v(m1, i + 1), ...v(m0, i + 1)); for (let i = 1; i < 5; i++) { pts[5].push(...v(m1, 0), ...v(m1, i + 1), ...v(m1, i)); pts[5].push(...v(m0, 0), ...v(m0, i), ...v(m0, i + 1)) }
          pts.forEach((p, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); b.add(g, tones[i] ?? '#d6d7d8') })
          for (let m = m0 + .6; m < m1; m += .9) bar(m, -9.1, .07, R + 3.18, R + 3.28, 11, '#8f9297'); bar((m0 + m1) / 2, -1.5, m1 - m0 + .3, R + 1.86, R + 1.98, .3, '#e0e1e1'); solids.push({ ring: quad(m0, m1, -17.2, -1.6), top: R + 3 })
          const s0 = 60.4, s1 = 87, c = (s0 + s1) / 2; bar(c, -.55, s1 - s0, R + .05, R + 3.75, .16, '#dcdcd9'); for (let i = 0; i <= 10; i++) bar(s0 + (s1 - s0) * i / 10, -.45, .05, R + .05, R + 3.75, .06, '#c2c4c4'); for (let i = 0; i <= 4; i++) bar(c, -.45, s1 - s0, R + .05 + i * .92, R + .1 + i * .92, .06, '#c2c4c4')
          const sign = plate('명지대학교', 2.9, '#3f4658'), [x, z] = at(c - .6, -.38); sign.position.set(x, R + 1.95, z); sign.rotation.y = turn; group.add(sign)
          // 서쪽 옥상: 초록 바닥의 옥탑, 태양광판 세 줄, 냉각기 줄. 자리는 항공사진, 높이는 어림
          const box = quad(32.8, 54.9, -19.4, -8.2), hi = R + 1.9; b.volume(box, top, hi, '#dfe0da'); roof([box], hi, '#76a184', '#e9e8e2', .3); solids.push({ ring: box, top: hi }); bar(57.6, -4.6, 5, top, R + 1.7, 7.4, '#c3cdd2')
          for (const [m0, m1, d0, d1] of [[7.4, 30.4, -18.4, -13.6], [7, 30.6, -11.8, -7.6], [4.6, 21.4, -4.9, -1.2]]) { const n = Math.round((m1 - m0) / 1.05), dm = (d0 + d1) / 2, deep = d1 - d0
            { const h0 = top + .75, h1 = top + 1.7, e = .06, p = (m: number, d: number, h: number): [number, number, number] => { const [x, z] = at(m, d); return [x, h, z] }, v: number[] = [], w: number[] = [], add = (o: number[], m0: number, m1: number, d0: number, d1: number, lift: number) => { const h = (d: number) => h1 + (h0 - h1) * (d - dm + deep / 2) / deep + lift, q = [p(m0, d0, h(d0)), p(m1, d0, h(d0)), p(m1, d1, h(d1)), p(m0, d1, h(d1))]; o.push(...q[0], ...q[3], ...q[2], ...q[0], ...q[2], ...q[1], ...q[0], ...q[2], ...q[3], ...q[0], ...q[1], ...q[2]) }
              add(v, m0, m1, d0, d1, 0); for (let i = 0; i <= n; i++) { const m = m0 + (m1 - m0) * i / n; add(w, m - .03, m + .03, d0, d1, .02) } for (const f of [0, .5, 1]) { const d = d0 + deep * f; add(w, m0, m1, d - e, d + e, .02) }
              for (const [o, tone] of [[v, '#2b3a5c'], [w, '#9aa6b6']] as const) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); b.add(g, tone) } }
            for (let m = m0 + .6; m < m1; m += 3.6) { bar(m, d0 + .3, .08, top, top + 1.6, .08, '#8d9496'); bar(m, d1 - .3, .08, top, top + .75, .08, '#8d9496') } }
          for (let i = 0; i < 9; i++) { bar(27 + i * 3, -5.4, 2.4, top + .5, top + 2, 1.7, i % 3 === 2 ? '#c3c8c6' : '#d8dbd8'); bar(27 + i * 3, -5.4, 1.9, top + 2, top + 2.06, 1.2, '#6d7577'); bar(27 + i * 3, -2.6, 1.7, top + .3, top + 1.4, .9, '#cfd3d0') } for (const d of [-6.4, -4.4, -2.6]) bar(39, d, 28, top + .3, top + .42, .12, '#8d9496')
          for (const [m, d, r] of [[34.8, -18, 1], [53.6, -10, .9]]) { const [x, z] = at(m, d); b.add(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, hi + .3, z), '#eceeed') } }
        break
      }
      case 'h-student': {
        const e: Point = [-253.8, 277.3], u: Point = [-.99717, .0752], at = (m: number, d = 0): Point => [e[0] + u[0] * m + .0752 * d, e[1] + u[1] * m + .99717 * d]; base = foot([-263, 283]) - 1.2; top = foot([-263, 283]) + 1.4 + 34.2
        const second = foot(PLAZA) - .1 + STUDENT_FLOOR.second, [sw, se, ne, nw] = rings[0], WHITE = '#f1ede4', GREY = '#a59d92', SAND = '#b8af9f', mid = (i: number) => i > 3 && i < 8
        wall(rings, base, second, 'h-student', { only: facing(0, 1), down: true }); wall(rings, base, second, 'blank', { only: i => !facing(0, 1)(i), down: true }); roof(rings, top, look.roof, WHITE, .75)
        // 2층부터 열 층까지 아홉 줄이 움푹한 콘크리트 칸. 위 세 줄은 하얗고 가운데 네 칸은 잿빛(남쪽만 모래빛). 칸 수와 창 없는 칸은 거리뷰에서 셈
        const paint = (grey: boolean, row: number, tone = GREY) => grey && row < 6 ? tone : WHITE, end = (i: number, row: number): Cell => ({ tone: paint(i > 2 && i < 7, row), kind: i === 2 || i === 7 ? 'blank' : 'window' })
        coffers(b, sw, se, second, top, 12, 9, .45, (i, row) => ({ tone: paint(mid(i), row, SAND) })); coffers(b, ne, nw, second, top, 12, 9, .45, (i, row) => ({ tone: paint(mid(i), row) }))
        coffers(b, se, ne, second, top, 10, 9, .45, (i, row) => i === 6 && !row ? { tone: GREY, kind: 'louver' } : end(i, row)); coffers(b, nw, sw, second, top, 10, 9, .45, (i, row) => i === 9 && row < 2 ? { tone: WHITE, kind: 'flat' } : i === 5 ? { ...end(i, row), kind: 'blank' } : end(i, row))
        // 옥상: 초록 바닥의 옥탑, 냉각기 세 줄, 네 귀를 당긴 하얀 그늘막. 자리는 항공사진, 높이는 어림
        const box = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0 + .6, z0], [x1 + .6, z0 - .6], [x1, z1 - .6], [x0, z1]].map(([x, z]): Point => [x, z + .3]); for (const [ring, up, green] of [[box(-284.9, 264.6, -276.6, 274.4), 3, true], [box(-276.6, 267.8, -273, 271.8), 2.6, true], [box(-277, 264.6, -276, 267.4), 3.6, false], [box(-276.4, 272, -273.6, 274.8), 1.5, false], [box(-283.9, 268, -282.3, 271.6), 4.4, false], [box(-272, 268, -269.4, 270), 2, false]] as const) { b.volume(ring as Point[], top, top + up, '#e3e4df'); b.volume(ring as Point[], top + up, top + up + .06, green ? '#7fa886' : '#d3d6d2'); solids.push({ ring: ring as Point[], top: top + up }) }
        for (const [x0, x1, z] of [[-265.2, -258.4, 271], [-273.2, -258, 273.4], [-279.2, -257.8, 276]]) { const n = Math.round((x1 - x0) / 1.12), y = (x: number) => z - .0752 * (x + 268); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; b.box(.92, 1.05, .86, x, top + .8, y(x), '#dfe2e0', .0752); b.box(.62, .04, .6, x, top + 1.34, y(x), '#6d7577', .0752) } for (const o of [-.4, .4]) b.box(x1 - x0, .14, .12, (x0 + x1) / 2, top + .2, y((x0 + x1) / 2) + o, '#8d9496', .0752) }
        { const c: Point = [-280, 260.6], v: number[] = [], star = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + .86, r = i % 2 ? 1.7 : 3.4; return [c[0] + Math.cos(a) * r, top + (i % 2 ? 2.7 : 2.25), c[1] + Math.sin(a) * r] }); star.forEach((p, i) => { const q = star[(i + 1) % 8], m = [c[0], top + 3.5, c[1]]; v.push(...p, ...m, ...q, ...p, ...q, ...m); if (i % 2 === 0) b.box(.08, 2.3, .08, p[0], top + 1.15, p[2], '#c3c8c8') }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, '#eef0ee') }
        no(at(15.3, .1), top - 6.9, .0752, 1, '#a9c4d6', 2.4); break
      }
      case 'h-mirae': { // 벽돌 아래층, 하얀 다섯 층, 서쪽 꼭대기는 잿빛 금속판. 서쪽 끝 벽은 작은 창뿐인 하얀 벽(2026년 7월 거리뷰)
        const h = (v: number) => foot(LANE) - 39.2 + v, east = facing(1, 0), west = facing(-1, 0), blank = (i: number) => east(i) || west(i), body = rings[0], eave = 61.9, cap: Point[] = [[-457.9, 282.05], [-456.1, 303.8], [-422.9, 301], [-424, 279.3]]; base = h(40.1); top = h(61.4)
        wall(rings, h(40.1), h(43.5), 'miraebrick', { only: i => !blank(i) }); wall(rings, h(43.5), top, 'h-mirae', { only: i => !blank(i) }); wall(rings, h(40.1), top, 'miraeblank', { only: blank }); b.volume(scaled(body, .997), h(36), h(40.2), '#d9d6cd')
        roof(rings, top, '#8fb596', '#f3f3f0', .5); wall([cap], h(56.75), h(eave), 'miraetop'); b.volume(cap, h(56.6), h(56.76), '#5b6165'); miraeFace(b, h, cap, eave)
        solids.push({ ring: body, top: h(eave) }); break }
      case 'h-intl': { // 서쪽 현관이 4층 높이, 동쪽은 그 아래로 두 층 더 있다. 층마다 3.05m
        const T = foot(TERRACE) + 1.24, P = 3.05, L = intlLane((x, z) => ground.at(x, z)), attic = T + 17.35, blank = facing(0, 1), [, , se, sw] = rings[0], at = (s: number): Point => [sw[0] + (se[0] - sw[0]) * s, sw[1] + (se[1] - sw[1]) * s + .06], turn = -Math.atan2(se[1] - sw[1], se[0] - sw[0]), hole = (s: number, h: number, w: number, t: number, tone = '#5b7078') => { const [x, z] = at(s); b.box(w + .16, t + .16, .06, x, h, z, '#fafaf8', turn); b.box(w, t, .1, x, h, z + .02, tone, turn) }
        base = T - 2 * P; top = T + 20.9; wall(rings, base, attic, 'h-intl', { only: i => i === 3 }); wall(rings, T, attic, 'intleast', { only: i => i === 1 }); wall(rings, L - 1, T, 'blank', { only: i => i === 1 }); wall(rings, Math.min(base, L - 1), attic, 'blank', { only: i => blank(i) || i === 0 }); intlEast(b, L, T, attic); intlTop(b, rings[0], attic, top); intlWest(b, T, attic)
        for (const f of [.05, .965]) { const [x, z] = at(f); b.box(.62, attic - T + .4, .04, x, (attic + T) / 2 - .2, z, '#c9cdcd', turn); for (const e of [-.33, .33]) b.box(.05, attic - T + .4, .06, x + e, (attic + T) / 2 - .2, z, '#a9afaf', turn) } // 모서리 옆 세로 홈
        for (let k = 0; k < 6; k++) { const y = T + k * P; for (const f of [.05, .965]) { const [x, z] = at(f); b.box(.34, 1.45, .1, x, y + 1.75, z, '#56676c', turn) } hole(.47, y + 1.95, 2.4, .62) } no(at(.86), attic - 1.8, se[1] - sw[1], se[0] - sw[0], '#4a74ad', 2.7)
        for (const [e, tall] of [[1.9, 1.7], [5.2, .55], [8.6, .55]]) { const [x, z] = at(tall > 1 ? .955 : .5); b.box(tall > 1 ? .62 : 2.5, tall, .1, x, L + e + .6, z + .05, '#48575d', turn) }
        const core: Point[] = [[-249, 197.5], [-235.4, 197.5], [-235.2, 207.4], [-249, 207.6]], low = Math.min(foot([-249, 198]), foot([-249, 207])) - 1; wall([core], low, top + 1.9, 'blank'); roof([core], top + 1.8, '#7fb592', '#e4e6e4', .2); solids.push({ ring: rings[0], top }, { ring: core, top: top + 1.5 }); b.box(2.4, .3, 4.4, -236.4, top + 1.2, 221.4, '#8fb3b0')
        for (let k = 0; k < 6; k++) for (const z of [198.8, 206.2]) b.box(.1, 1.3, .8, -249.04, T + 3 + k * P, z, '#5b7078'); b.box(.12, 2.5, 2.3, -249.04, T + 1.5 + 1.25, 201, '#33464a'); b.box(1.5, .2, 3.4, -249.7, T + 1.5 + 2.85, 201, '#8d959a'); break }
      case 'h-admin': { // 길 쪽은 휜 기둥 줄 뒤로 1·2층이 물러나고, 맨 위는 하얀 틀만 선 테라스
        const L = adminLane((x, z) => ground.at(x, z)), h = adminHeights, first = L + .3, high = L + h.top, last = rings[0].length - 1, front = (i: number) => i > 3 && i < last, plain = (i: number) => i === 1 || i === 3, tower: Point[] = [[-178.4, 273.4], [-174.6, 270.6], [-168.3, 278.6], [-171.6, 281.4]], core: Point[] = [[-202.9, 285.6], [-195.6, 279.5], [-190, 286.6], [-198, 294], [-203, 295]]
        base = L; top = high; b.volume(adminLow, L - 5, first, '#8494a1')
        { const rear = (i: number) => !front(i) && !plain(i) && i !== last; wall([adminHigh], L + .15, L + 17.95, 'adminback', { only: rear }); wall([adminHigh], L + 17.95, high, 'greywall', { only: rear }) } wall([adminHigh], L + h.terrace, high, 'h-admin', { only: front }); wall(rings, first, high, 'greywall', { only: plain }); wall([adminLow], L - 5, L + h.third, 'greywall', { only: i => i === adminLow.length - 1 }); wall(rings, L + h.third, high, 'greywall', { only: i => i === last }); wall(rings, L + h.third, L + h.terrace, 'h-admin', { only: front })
        roof([adminHigh], L + h.roof, '#8fb596', '#f3f3f0', .6); for (const ring of [tower, core]) { wall([ring], ring === tower ? L : L + h.roof, L + (ring === core ? 23.2 : 20.3), 'greywall'); roof([ring], L + (ring === core ? 23.1 : 20.2), '#8fb596', '#f3f3f0', .35) }
        const pane = (z: number, y: number, w: number, t: number, tone: string, out: number) => b.box(.1, t, w, -221.2 + (z - 286.6) * .0606 - out, y, z, tone, -.0606); for (let i = 0; i < 5; i++) { const y = L + 2 + i * 3.65; pane(298, y, 1.9, 2.9, '#3c464c', 0); pane(298, y + .5, 1.7, 1.6, '#7d959b', .03); pane(298, y - .9, 1.7, .9, '#566b7a', .03) }
        { const q = (f: number, d = .02): Point => [-202.9 + 7.6 * f - .644 * d, 285.6 - 6.4 * f - .765 * d]; for (let k = 0; k < 7; k++) for (const f of [.2, .7]) { const [x, z] = q(f, k === 5 ? .26 : .02), y = L + 2.4 + k * 3.25; b.box(1.15, 1.1, .1, x, y, z, k > 4 ? '#46576c' : '#4f5f63', .7); b.box(.07, 1.1, .14, x, y, z, '#39434a', .7); b.box(1.25, .07, .14, x, y - .55, z, '#39434a', .7) }
          { const [x, z] = q(.05); b.box(.72, 18.6, .1, x, L + 13, z, '#4c6480', .7); for (let y = 4; y < 22; y += 1.63) b.box(.74, .08, .14, x, L + y, z, '#39434a', .7) } for (const [e, h] of [[0, 1.5], [.5, 1.9], [.9, 1.7]]) b.box(.16, h, .16, -196.9 + e, L + 23.2 + h / 2, 281.6, '#8d9396') }
        { const y = L + h.roof, up = (x: number, z: number, w: number, d: number, tall: number, tone: string, t: number) => b.box(w, tall, d, x, y + tall / 2, z, tone, t); up(-198.2, 300.6, 6, 4.4, 2.3, '#dfe1dd', .3); up(-198.2, 300.6, 6.3, 4.7, 2.4, '#8fb596', .3); up(-203.6, 301.6, 1.2, 2, 1.6, '#e4e6e3', .1); up(-195.4, 281.6, 1.4, 1.1, 1.2, '#dfe1dd', .7); for (const [x0, z0, n] of [[-212.6, 302.4, 6], [-214.6, 304.6, 7]]) for (let i = 0; i < n; i++) up(x0 + i * 1.4, z0 - i * .06, 1.15, .7, .9, '#c9cecd', .04) } // 옥상 작은 채와 실외기 줄: 항공사진
        group.add(...adminFront(b, L)); for (let i = 0; i < 2; i++) for (let j = 0; j < 9; j++) b.box(1.5, .9, .9, -196.4 + j * 1.5 + i * 1.1, L + h.roof + .5, 299 - j * 1.22 + i * 1.3, '#c9cecd', .69)
        no([-218.8, 309.85], high - 5.3, .05, 1, '#7d9cc0', 2.1); solids.push({ ring: adminLow, top: high }, { ring: rings[0], top: high, bottom: L + 7.2 }, { ring: tower, top: L + 20.3 }, ...adminColumns().map(ring => ({ ring, top: high }))); decks.push({ ring: adminArcade, at: () => L + .15 }); roofAt = high; break }
      case 'h-dorm': { // 앞마당 높이의 하얀 아래층, 벽돌 여섯 층, 꼭대기는 dorm.ts
        const T = foot([-284.4, 230]) + 3.7, low = T + 3.7, high = low + 6 * 3.1, R = rings[0], west = DORM_WEST(R), east = DORM_EAST(R), tower = scaled(DORM_TOWER(R), 1.05); base = T; top = high + 4.8; wall(rings, base - 7, base, 'gymstone'); wall(rings, base, low, 'dormwhite'); lip(R, low - .15, .4, '#efece4', .3)
        const brick = (i: number) => i < 2 || i === 3; wall([west], low, high, 'h-dorm', { only: brick }); wall([west], high, top, 'h-dorm', { only: brick }); wall([east], low, high - 3.1, 'h-dorm', { only: i => i !== 10 }); wall([east], high - 3.1, high, 'dormpatch', { only: i => i !== 10 }); wall([east], high, top, 'dormwhite', { only: i => i !== 10 })
        roof([east], top, '#d8d6cf', '#cfcabf', 0); roof([west], top, '#d3d1ca', '#a59c90', 0); lip(west, top - .2, .3, '#a59c90', .1)
        wall([tower], low - 3.7, top + 1.9, 'mainend'); roof([tower], top + 1.9, '#b9c0ae', '#a59d92', .5); wall([DORM_HOUSE], base + 6, high, 'redblankwall'); wall([DORM_HOUSE], high, top + 3.7, 'redblankwall'); roof([DORM_HOUSE], top + 3.7, '#d8d6ce', '#a59d92', .25)
        dormTop(b, R, high, top).forEach(mesh => group.add(mesh))
        const on = (p: Point, q: Point, s0: number, s1: number, y0: number, y1: number, tone: string, out: number) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], s = (s0 + s1) / 2; b.box(s1 - s0, y1 - y0, .3, p[0] + u[0] * s - u[1] * out, (y0 + y1) / 2, p[1] + u[1] * s + u[0] * out, tone, -Math.atan2(u[1], u[0])) }
        const A: Point = [-291.3, 216.7], B: Point = [-297.2, 225.6], C: Point = [-305.4, 232], D: Point = [-314.2, 238]
        for (let k = 0; k < 5; k++) { on(D, C, 3, 10.6, low + .5 + k * 3.1, low + 2.9 + k * 3.1, '#8ab3b6', .1); on(D, C, 2.8, 10.6, low + 2.9 + k * 3.1, low + 3.6 + k * 3.1, '#5d8286', .14); on(C, B, 0, 4.4, low + .5 + k * 3.1, low + 2.9 + k * 3.1, '#8ab3b6', .1); on(C, B, 0, 4.6, low + 2.9 + k * 3.1, low + 3.6 + k * 3.1, '#5d8286', .14) }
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
    group.add(...b.finish((x, z) => foot([x, z])))
  }
  const materials: THREE.MeshStandardMaterial[] = []
  group.traverse(object => { if (object instanceof THREE.Mesh && !object.userData.net) { object.castShadow = object.receiveShadow = true; object.userData.place = place.id; materials.push(object.material as THREE.MeshStandardMaterial) } })
  const main = rings.reduce((a, c) => Math.abs(area(a)) >= Math.abs(area(c)) ? a : c), roof = roofAt ?? base + place.floors * F
  return { place, group, materials, rings: OUTLINES[place.id] ?? rings, center: middle(main), base, top, roof, decks, solids: solids.length ? solids : rings.map(ring => ({ ring, top: roof })) }
}
/** 짧은 쪽 t면이 바라보는 방향 */
function dirOf(f: ReturnType<typeof frame>, t: number): Point { const a = f.at(.5, .5), c = f.at(.5, t); return [c[0] - a[0], c[1] - a[1]] }
