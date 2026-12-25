import * as THREE from 'three'
import type { Point } from './campus'
import type { Builder } from './builder'
import { slab } from './works'
import type { Kit } from './yards'

/** MCC관 길 건너 아파트와 상가. 자리는 항공사진, 높이는 거리뷰 두세 자리에서 잰 값 */
const NEAR: Point[][] = [
  [[-420, 443.9], [-416.9, 451.4], [-414.3, 457.1], [-410, 457.6], [-409.6, 455.7], [-397, 446.4], [-393.6, 456.4], [-397.4, 460.3], [-401, 461.7], [-401.4, 470.7], [-412, 476.9], [-415.7, 472.9], [-422.9, 475], [-427, 465], [-425, 459.3], [-427.9, 448.6]],
  [[-458.6, 391.7], [-450, 400], [-449.7, 405.7], [-446.4, 407], [-441.1, 412.9], [-443, 419.5], [-437.1, 419.3], [-435, 423.6], [-431.7, 424.3], [-430.7, 431.4], [-431.4, 438.6], [-435, 439.7], [-452.9, 435], [-453.1, 428.6], [-450, 421.4], [-446, 419.4], [-450.7, 417.4], [-458.6, 412], [-467.9, 397.9]],
  [[-486.4, 345.7], [-481, 353.6], [-482.6, 356.4], [-481.7, 359.3], [-475.7, 360.3], [-475, 355.7], [-466.4, 350.3], [-461.1, 356.4], [-458.1, 363.1], [-470, 370.7], [-470.7, 375.7], [-473.6, 379.7], [-493.6, 374.6], [-490.7, 365.7], [-485, 361.4], [-496, 351.4]],
]
/** 모퉁이 상가 */
const SHOP: Point[] = [[-387, 450.2], [-375.5, 465], [-413, 496.4], [-420.1, 488], [-397.9, 469.4], [-400.2, 462.6], [-394, 455]]
/** 상가 앞 보도의 둥근 모퉁이. 거리뷰 다섯 자리에서 본 연석 */
const CORNER: Point[] = [[-369.4, 455], [-367, 458], [-366.2, 461.4], [-366.6, 465], [-368.4, 468.6], [-371.2, 471.6]]
/** 상가와 앞마당 자리. 어림으로 채운 집을 치운다 */
const LOT: Point[] = [[-392, 452], [-384, 446], [-372, 446], [-358, 458], [-371, 474], [-413, 509], [-432, 492], [-398, 468]]
/** 도서관 건너 네거리 모퉁이 가게. 거리뷰에서 본 보도 폭만큼 물린 윤곽 */
export const LIB_CORNER: Point[] = [[-125.1, 246.9], [-123.2, 255.4], [-118.6, 256.4], [-107.4, 246.9], [-111.4, 243.9]]
const inside = (x: number, z: number, ring: Point[]) => { let hit = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) hit = !hit } return hit }
/** 가까운 세 동은 항공사진 윤곽으로 바꾸고, 상가 자리의 집은 뺀다 */
export function refit<T extends { p: Point[]; h?: number }>(list: T[]): T[] {
  const mid = (p: Point[]): Point => [(Math.min(...p.map(q => q[0])) + Math.max(...p.map(q => q[0]))) / 2, (Math.min(...p.map(q => q[1])) + Math.max(...p.map(q => q[1]))) / 2]
  const low: [number, number, number][] = [[-344.9, 478.1, 8], [-337.7, 488.9, 8.4], [-365.9, 513.3, 11]] // 갈림길 건너 가게. 거리뷰에서 센 층수
  const corner = list.find(b => { const c = mid(b.p); return Math.hypot(c[0] + 115.4, c[1] - 252.5) < 3 }); if (corner) list = list.map(b => b === corner ? { ...b, p: LIB_CORNER, h: 10.6, wall: '#a8a29b', roof: '#5f8f6f' } : b)
  const tall = list.filter(b => (b.h ?? 0) > 26), spare = new Map(NEAR.map(ring => { const [x, z] = mid(ring), near = tall.map(b => ({ b, m: mid(b.p) })).sort((p, q) => Math.hypot(p.m[0] - x, p.m[1] - z) - Math.hypot(q.m[0] - x, q.m[1] - z))[0]; return [near?.b, ring] }))
  return list.filter(b => (b.h ?? 0) > 26 || !inside(...mid(b.p), LOT)).map(b => { const c = mid(b.p), l = low.find(([x, z]) => Math.hypot(x - c[0], z - c[1]) < 4); return spare.has(b) ? { ...b, p: spare.get(b)! } : l ? { ...b, h: l[2] } : b })
}

/** 옹벽 앞줄: 위쪽 벽, 주차장 입구, 아래쪽 벽 */
const UPPER: Point[] = [[-431, 397], [-421.5, 411.5], [-411.6, 426]], DOOR: [Point, Point] = [[-411.6, 426], [-405.3, 435.5]], LOWER: Point[] = [[-405.3, 435.5], [-394, 454.8], [-387, 450.2]]
/** 정문 북쪽 아파트 화단: 보도 옆 살 울타리 선과, 거기서 안으로 들어간 자리 */
const YARD_EDGE: Point[] = [[-466.8, 318], [-462.2, 327.2], [-456.2, 340.2], [-452.8, 347.8]]
const yard = (s: number, d: number): Point => { for (let i = 1; ; i++) { const [a, b] = [YARD_EDGE[i - 1], YARD_EDGE[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s > l && i < YARD_EDGE.length - 1) { s -= l; continue } const u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + u[0] * s - u[1] * d, a[1] + u[1] * s + u[0] * d] } }
const YARD_TREES = [2.6, 7, 11.6].flatMap((d, r) => [0, 1, 2, 3, 4, 5, 6].map((i): [number, number, 0 | 3 | 9, number] => { const [x, z] = yard(1.6 + i * 4.9 + r * 1.7, d + i * 7 % 3 * .5); return [x, z, (i + r * 2) % 5 === 1 ? 3 : (i + r) % 2 ? 9 : 0, .74 + (i * 5 + r * 3) % 4 * .08] })).filter(([, z], i) => z < 349 || i < 7)
export const PARK_HEDGES: { line: Point[]; size: number; gap?: number }[] = [{ line: [0, 11, 24, 33].map(s => yard(s, -.4)), size: .46, gap: .5 }, { line: [1, 11, 24, 32].map(s => yard(s, .9)), size: .85, gap: 1 }, { line: [2, 12, 22].map(s => yard(s, 5)), size: .8, gap: 2.2 }]
/** 창 없는 옆벽과 동 번호. 거리뷰 네 자리에서 본 벽 */
const GABLES: [Point, Point, string][] = [[[-458.6, 391.7], [-450, 400], '102'], [[-466.4, 350.3], [-461.1, 356.4], ''], [[-461.1, 356.4], [-458.1, 363.1], '103']]
export function gables(b: Builder, ring: Point[], base: number, top: number) {
  for (const [p, q, name] of GABLES) {
    if (!ring.some(r => r[0] === p[0] && r[1] === p[1])) continue
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [u[1], -u[0]], yaw = -Math.atan2(u[1], u[0]), mid = base + 11.2
    const put = (s: number, w: number, y0: number, y1: number, o: number, t: number, tone: string) => b.box(w, y1 - y0, t, p[0] + u[0] * s + n[0] * o, (y0 + y1) / 2, p[1] + u[1] * s + n[1] * o, tone, yaw)
    put(d / 2, d, base - 3, mid, .1, .3, '#cdbfae'); put(d / 2, d, mid, top + .2, .1, .3, '#8d8580')
    for (let y = base + 1.4; y < top; y += 1.4) put(d / 2, d, y, y + .05, .255, .02, y < mid ? '#a99c8b' : '#726b67')
    const SEG: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd' }, high = top - 9
    ;[...name].forEach((c, i) => { const s = d / 2 - (i - 1) * 1.5, bar: Record<string, [number, number, number, number]> = { a: [0, .9, 2, 2.22], g: [0, .9, .99, 1.21], d: [0, .9, 0, .22], b: [.35, .22, 1.1, 2.22], c: [.35, .22, 0, 1.1], f: [-.35, .22, 1.1, 2.22], e: [-.35, .22, 0, 1.1] }; for (const k of SEG[c]) { const [o, w, y0, y1] = bar[k]; put(s - o, w, high + y0, high + y1, .28, .06, '#eeece6') } })
  }
}
export const PARK_TREES: [number, number, 0 | 3 | 4 | 5 | 8 | 9, number][] = [
  ...YARD_TREES, ...([[-441.6, 338.6], [-440.2, 341.8], [-438.6, 340], [-437.4, 344.6], [-435.8, 342], [-435.2, 348], [-433.6, 345.4], [-433.4, 351.2], [-445.2, 321], [-445, 324.4], [-444.6, 328], [-443.8, 331.6], [-443.4, 335]] as Point[]).map(([x, z], i): [number, number, 0 | 9, number] => [x + 1.6, z, i % 2 ? 0 : 9, .52 + i % 3 * .07]),
  [-434, 388, 3, 1.25], [-432.4, 391.6, 3, 1.35], [-435.6, 392.4, 3, 1.15], [-430.6, 394.4, 3, 1.2], [-442, 364.6, 3, 1.1], [-445, 361, 3, 1.15], [-448.6, 363.6, 3, 1],
  [-416, 416.4, 0, 1.1], [-410.6, 422.4, 3, .62], [-420.4, 409.6, 3, .8], [-423, 405.4, 3, .85], [-425.4, 401.4, 3, .8], [-427.6, 397.6, 3, .8],
  [-399.4, 437, 8, .8], [-396.6, 441, 8, .85], [-393.4, 440.6, 8, .95], [-391.6, 445.6, 3, 1.05], [-388.4, 444.4, 3, 1.05], [-394.4, 447.6, 8, .7], [-390.6, 449.4, 5, .8],
  ...[4, 11, 18, 25, 32, 39].map((s): [number, number, 0, number] => [-370.8 - s * .767, 470.4 + s * .643, 0, .5]),
  [-375.4, 457.4, 3, .5], [-378.6, 452.4, 4, .8], [-374.2, 455.6, 4, .7], [-377, 458.6, 4, .75],
  ...([[-411.4, 419.6], [-413.6, 415.4], [-416.8, 412], [-419.2, 406.8], [-421.6, 403], [-424, 399], [-426.4, 395], [-399, 433.4], [-395, 437], [-391.4, 440.6], [-387.6, 443.8]] as Point[]).flatMap(([x, z], i): [number, number, 4, number][] => [[x, z, 4, .75 + i % 3 * .15], [x - .9, z + .7, 4, .6 + i % 2 * .2]]),
]
export const PARK_FLOORS: { ring: Point[]; look: 'asphalt' | 'grass' | 'stone' | 'shade' }[] = [
  { ring: [...YARD_EDGE, yard(33, 13), yard(20, 14), yard(0, 14)], look: 'shade' },
  { ring: [[-430.4, 385.8], [-419.2, 407], [-411, 415.8], [-407, 420.4], [-411.4, 425.6], [-421.3, 411.3], [-430.8, 396.8], [-436, 389.6]], look: 'grass' },
  { ring: [[-402, 430.2], [-384, 443], [-380.6, 446.4], [-387, 450.4], [-394, 454.4], [-405, 435.6]], look: 'grass' },
  { ring: [[-372, 451.6], [-366, 454.8], [-355.6, 461.2], [-364.6, 474.4], [-371, 478], [-374, 474.4]], look: 'asphalt' },
  { ring: [[-387, 450.2], [-382.4, 446.6], [-373, 452.4], ...CORNER, [-392, 489], [-411.4, 505], [-416.6, 499.4]], look: 'stone' },
  { ring: [[-380.4, 449.4], [-376.4, 451.8], [-372.8, 456], [-372.8, 459.4], [-376, 461.4], [-383, 452.4]], look: 'grass' },
  { ring: [[-367.2, 459.6], [-366.8, 463.4], [-373, 463.2], [-375.6, 464.6], [-376, 461.6], [-372.8, 459.8]], look: 'asphalt' },
  // 큰길이 원본 지도보다 북서쪽에 있다. 항공사진의 연석까지 아스팔트를 넓힌다
  { ring: [[-368.2, 470], [-371.6, 472.8], [-391.4, 489.4], [-411.6, 506.2], [-407.6, 511.2], [-364, 474.6]], look: 'asphalt' },
  { ring: [[-441, 360], [-443.4, 366.6], [-450, 369.4], [-458, 366], [-450.4, 362], [-450, 352], [-446, 350]], look: 'stone' },
  { ring: [[-404.8, 418.2], [-407.2, 421.4], [-411.4, 426.4], [-405.6, 435.2], [-402.6, 430.6], [-397.8, 428.2]], look: 'asphalt' },
  { ring: [[-411, 415.8], [-408.4, 413.6], [-405.8, 416.2], [-405, 418.6], [-407, 420.8]], look: 'stone' },
  { ring: [[-430.4, 385.4], [-433, 380.6], [-438.6, 379], [-441, 382.6], [-449, 386], [-446, 391], [-437, 390.4]], look: 'stone' },
]
/** 찻길 글씨: 마름모, 화살표, 정지선 */
const mark = ([x, z]: Point, [ux, uz]: Point, shape: [number, number][]): Point[] => { const d = Math.hypot(ux, uz), u: Point = [ux / d, uz / d]; return shape.map(([a, b]) => [x + u[0] * a - u[1] * b, z + u[1] * a + u[0] * b]) }
const DIAMOND: [number, number][] = [[-2.4, 0], [0, -.75], [2.4, 0], [0, .75], [-2.4, 0]]
export const PARK_LINES: { p: Point[]; w: number; tone: string }[] = [
  ...([[[-421.3, 393.6], [.48, .88]], [[-413.7, 400.6], [.6, .8]], [[-384.3, 439.1], [.75, .66]], [[-374.3, 440.5], [.75, .66]]] as [Point, Point][]).map(([at, u]) => ({ p: mark(at, u, DIAMOND), w: .2, tone: '#eceae2' })),
  ...([[[-418.6, 386.6], [.45, .89], 1], [[-421.6, 387.4], [.45, .89], -1], [[-411.3, 408], [.68, .73], 1]] as [Point, Point, number][]).flatMap(([at, u, s]) => [{ p: mark(at, u, [[-1.9, 0], [1, 0], [1.5, s * .8]]), w: .2, tone: '#eceae2' }, { p: mark(at, u, [[.8, s * .75], [1.5, s * 1.15], [2.2, s * .75]]), w: .22, tone: '#eceae2' }]),
  { p: [[-370.6, 455.4], [-368.4, 458.4], [-367.5, 461.5], [-367.8, 464.7], [-369.4, 468], [-371.8, 470.4]], w: 1, tone: '#d9a93c' },
  ...[-.16, .16].map(d => ({ p: [[-370.2 + d * .64, 480.8 + d * .77], [-407.1 + d * .64, 511.6 + d * .77]] as Point[], w: .13, tone: '#d9a92f' })), { p: [[-369.8, 481.4], [-365.6, 486.4]], w: .4, tone: '#eceae2' }, ...[3.6, 10.4].flatMap(o => [0, 1, 2, 3, 4].map(i => ({ p: [[-373.6 + (o * .64) - i * 6.2, 474.4 + o * .77 + i * 5.2], [-375.9 + (o * .64) - i * 6.2, 476.3 + o * .77 + i * 5.2]] as Point[], w: .14, tone: '#eceae2' }))),
  { p: [[-348.4, 451.8], [-351, 452.9], [-353.4, 452.8], [-356, 451.5], [-359, 449.2]], w: .9, tone: '#d9a93c' },
  { p: [[-370.6, 472.9], [-391, 490], [-411, 506.8]], w: .16, tone: '#d9a92f' },
  { p: [[-424.4, 384.4], [-418.9, 381.6]], w: .4, tone: '#eceae2' }, { p: [[-409.4, 412.1], [-407.4, 410.4]], w: .4, tone: '#eceae2' }, { p: [[-404.4, 426.3], [-402.6, 428.8]], w: .35, tone: '#eceae2' },
]

/** 높이는 MCC 앞 정원의 이 자리를 25.75로 놓고 잰 값. 땅 자료가 바뀌면 함께 옮긴다 */
const zero = (k: Kit) => k.y(-360, 424) - 25.75

export function humanPark(k: Kit) {
  const g = zero(k)
  const stone = '#ddd0bd', pale = '#ece6db', iron = '#4a4d4c'
  // 돌판 벽: 뒤판 위에 두 가지 돌판을 엇갈려 붙인다
  const clad = (p: Point, q: Point, yp: number, yq: number, low: number, skip?: [number, number, number]) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [u[1], -u[0]], at = (s: number, y: number): [number, number, number] => [p[0] + u[0] * s + n[0] * .24, y, p[1] + u[1] * s + n[1] * .24]
    for (let r = 0; low + r * .5 < Math.max(yp, yq); r++) for (let c = 0; c * 2.4 < d; c++) { if ((r * 5 + c * 3 + r * c) % 4 > 1) continue; const s0 = c * 2.4, s1 = Math.min(d, s0 + 2.4), y0 = low + r * .5, y1 = y0 + .5, cut = yp + (yq - yp) * (yq > yp ? s0 : s1) / d; if (y1 > cut - .05 || skip && s1 > skip[0] && s0 < skip[1] && y0 < skip[2]) continue; k.face([at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1)], pale) }
  }
  const top = [37.4, 36.6, 36.4].map(v => v + g)
  for (let i = 1; i < UPPER.length; i++) { const [p, q] = [UPPER[i - 1], UPPER[i]]; k.lean(p, q, .45, top[i - 1], top[i], stone, undefined, { cap: '#cfc6b6', rail: iron, from: 27 + g }); clad(p, q, top[i - 1], top[i], 28.6 + g) }
  { const [p, q] = DOOR, d = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (s: number): Point => [p[0] + (q[0] - p[0]) * s / d, p[1] + (q[1] - p[1]) * s / d], yaw = -Math.atan2(q[1] - p[1], q[0] - p[0]), [a, c] = [1.3, 10.2], roof = 31.1 + g, high = 38.2 + g, floor = 28.2 + g, n: Point = [(q[1] - p[1]) / d, -(q[0] - p[0]) / d], off = (s: number, o: number): Point => [at(s)[0] + n[0] * o, at(s)[1] + n[1] * o]
    k.lean(at(0), at(a), .6, high, high, stone, undefined, { from: 26 + g }); k.lean(at(c), at(d), .6, high, high, stone, undefined, { from: 26 + g }); k.lean(at(a), at(c), .6, high, high, stone, undefined, { from: roof }); k.lean(off(a, -.5), off(c, -.5), .2, roof + .2, roof + .2, '#1d1f20', undefined, { from: 26 + g })
    clad(p, q, high, high, 28.6 + g, [a - .1, c + .1, roof + 1]); k.b.box(d, .16, .8, ...((m => [m[0], high + .05, m[1]])(at(d / 2)) as [number, number, number]), '#cfc6b6', yaw)
    { const m = off((a + c) / 2, .5); k.b.box(c - a + .6, .3, .9, m[0], roof + .1, m[1], '#7b3a33', yaw); k.b.box(c - a + 1, .75, .3, off((a + c) / 2, .42)[0], roof + .65, off((a + c) / 2, .42)[1], '#d9cdb9', yaw); k.sign('상가전용주차장', ...off((a + c) / 2, .6), roof + .4, .46, Math.atan2(n[0], n[1]), '#8c7446', undefined, 0) }
    for (const s of [a + 3.2, a + 6]) { const m = off(s, 1.6); k.box(...m, .3, .95, .3, '#d9dcdc', yaw, 0, true, floor) }
    k.b.box(3, .08, .08, ...((m => [m[0], floor + .95, m[1]])(off(a + 1.7, 1.6)) as [number, number, number]), '#f0f0ec', yaw) }
  for (let i = 1; i < LOWER.length; i++) { const [p, q] = [LOWER[i - 1], LOWER[i]]; k.lean(p, q, .45, g + (i > 1 ? 38.4 : 38.6), g + (i > 1 ? 38.2 : 38.4), stone, undefined, { cap: '#cfc6b6', rail: iron, from: 24 + g }); clad(p, q, 38.4 + g, 38.2 + g, 27 + g) }
  // 벽 뒤 화단. 벽과 비탈 사이 틈을 덮는다
  for (const [p, q, h] of [[UPPER[0], UPPER[1], 36], [UPPER[1], UPPER[2], 36], [...DOOR, 36.6], [LOWER[0], LOWER[1], 37]] as [Point, Point, number][]) { const y = h + g, d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Point = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], o = (a: Point): Point => [a[0] + n[0] * 2.1, a[1] + n[1] * 2.1]; k.lean(o(p), o(q), 3.8, p === UPPER[0] ? k.y(...o(p)) + .1 : y, y, '#8fa65f', undefined, { from: y - 5.2 }) }
  // 자연석과 볼라드
  k.rocks([[-407.4, 420.6], [-411, 425]], .55, '#b5b2aa'); k.rocks([[-411, 416.6], [-407.6, 420]], .5, '#b5b2aa'); k.rocks([[-386, 446.6], [-383, 448.6]], .5, '#aaa79f')
  k.bollards([[-409.4, 414], [-406.4, 417]], 1.5, '#2a2c2e'); k.bollards([[-432.4, 381.6], [-436.6, 379.6]], 1.6, '#2a2c2e'); k.bollards([[-369.6, 455.6], [-367.5, 458.3], [-366.8, 461.4], [-367.1, 464.8], [-368.8, 468.2]], 1.9, '#2a2c2e'); k.rocks([[-378.6, 450.6], [-376, 452.2], [-372.9, 456.2], [-373, 459.2]], .48, '#bab8b1'); corner(k); k.bollards([[-349.4, 453], [-351.2, 453.6], [-353.6, 453.4], [-356.2, 452]], 1.9, '#2a2c2e')
  k.fence([[-371.4, 471.6], [-391, 488.2], [-411.2, 505.2]], 1, '#6c7072', 2.4)
  // 횡단보도 표지와 점멸 신호
  const post = (x: number, z: number, yaw: number) => { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.04, .04, 2.9, 8).translate(x, y + 1.45, z), '#8f9799'); k.solid(x, z, .15, .15, 0, y + 2.9, y - 1); for (const [r, o, tone] of [[.42, 0, '#f2f3f0'], [.38, .02, '#2456b0'], [.17, .04, '#f2f3f0']] as const) k.b.add(new THREE.CylinderGeometry(r, r, .03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).rotateY(yaw).translate(x + Math.sin(yaw) * o, y + 2.7, z + Math.cos(yaw) * o), tone) }
  post(-417.4, 408.6, .6); post(-438.4, 380, 1.2); post(-441.4, 357.6, .5); post(-419.2, 377.4, -2.6)
  { const y = k.y(-392.6, 417.4) + 6.2, x = -398.4, z = 420.9; k.b.box(1.15, .42, .3, x, y, z, '#2c2e2f', .55); for (const [i, tone] of [[-.36, '#3a2a28'], [0, '#ffb52e'], [.36, '#25332a']] as const) k.b.add(new THREE.SphereGeometry(.14, 12, 8).translate(x + i * Math.cos(.55) - .15 * Math.sin(-.55), y, z - i * Math.sin(.55) + .15), tone) }
  gate(k); shop(k)
  // 네거리 모퉁이 가게: 돌판 벽, 주황 간판, 붉은 창판, 초록 차양
  for (const [p, q, tones] of [[LIB_CORNER[0], LIB_CORNER[1], ['#e08a2e', '#f0ece2']], [LIB_CORNER[1], LIB_CORNER[2], ['#e08a2e']], [LIB_CORNER[2], LIB_CORNER[3], ['#e0862a', '#8a2f3f', '#d8d4c8', '#2f5f8f']]] as [Point, Point, string[]][]) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [-u[1], u[0]], yaw = -Math.atan2(u[1], u[0]), y = Math.min(k.y(...p), k.y(...q)), w = d / tones.length, put = (s: number, o: number, wide: number, y0: number, y1: number, t: number, tone: string) => k.b.box(wide, y1 - y0, t, p[0] + u[0] * s + n[0] * o, y + (y0 + y1) / 2, p[1] + u[1] * s + n[1] * o, tone, yaw)
    put(d / 2, .1, d, -1, 3.9, .2, '#9a958e'); tones.forEach((tone, i) => { const s = w * (i + .5); put(s, .24, w - .5, 2.8, 3.8, .22, tone); put(s, .37, w * .5, 3.1, 3.5, .04, tone === '#e08a2e' || tone === '#e0862a' ? '#fff4d8' : '#f4f1ea'); put(s, .16, w - .8, .2, 2.7, .2, '#2c3a40'); put(s - w * .2, .28, w * .28, .5, 1.9, .05, i % 2 ? '#d9d4c6' : '#c03a4c'); put(s + w * .22, .28, w * .2, .2, 2.5, .05, '#6f8a8c'); if (i === 0) { put(s, .75, w - .6, 2.55, 2.68, 1, '#2f7a55'); put(s, 1.24, w - .6, 2.35, 2.6, .05, '#3a8a62') } })
    for (let r = 1; r < 3; r++) for (let i = 0, m = Math.max(1, Math.round(d / 3.6)); i < m; i++) { const s = d * (i + .5) / m; put(s, .06, 2.4, 1.6 + r * 3.2, 3.5 + r * 3.2, .16, '#2b2f31'); put(s, .1, 2.2, 1.7 + r * 3.2, 3.4 + r * 3.2, .12, '#5c7680'); put(s, .17, .07, 1.7 + r * 3.2, 3.4 + r * 3.2, .04, '#2b2f31') }
  }
  for (let i = 1; i < YARD_EDGE.length; i++) { const a = YARD_EDGE[i - 1], c = YARD_EDGE[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.round(d / .24), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]), ya = k.y(...a), yc = k.y(...c); for (const v of [.25, .85]) k.b.add(slab(a, c, .05, [ya + v, yc + v], [ya + v + .07, yc + v + .07]), '#5d5149'); for (let j = 0; j < m; j++) { const f = (j + .5) / m, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f; k.b.box(.09, 1.1, .03, x, ya + (yc - ya) * f + .57, z, '#6d6059', turn) } }
  k.rocks([yard(20, 4), yard(26, 5)], .7, '#8f8c85')
}
/** 상가 모퉁이: 차 신호 기둥과 팔, 아파트 표지 기둥 */
function corner(k: Kit) {
  const post = (x: number, z: number, h: number, r: number, tone: string) => { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(r * .8, r, h, 12).translate(x, y + h / 2, z), tone); k.solid(x, z, r * 2, r * 2, 0, y + h, y - 1); return y }
  const grey = '#4d5255', [x, z]: Point = [-372.2, 469.2], y = post(x, z, 7.6, .14, grey), u: Point = [.64, .77], n: Point = [.77, -.64], yaw = -Math.atan2(u[1], u[0]), at = (s: number, o: number): Point => [x + u[0] * s + n[0] * o, z + u[1] * s + n[1] * o], face = Math.atan2(n[0], n[1])
  { const m = at(3.6, 0); k.b.box(7.2, .13, .13, m[0], y + 6.1, m[1], grey, yaw) }
  for (const s of [3.4, 6.6]) { const m = at(s, .1); k.b.box(1.5, .42, .28, m[0], y + 6.1, m[1], '#222526', yaw); ['#5a2a26', '#57482a', '#243a2c', '#35d07a'].forEach((tone, i) => { const q = at(s + (i - 1.5) * .35, .26); k.b.add(new THREE.SphereGeometry(.13, 10, 8).translate(q[0], y + 6.1, q[1]), tone) }) }
  { const m = at(5, .1); for (const [r, o, tone] of [[.39, -.03, '#9aa0a2'], [.4, 0, '#cf2a2e'], [.31, .03, '#f6f6f3']] as const) k.b.add(new THREE.CylinderGeometry(r, r, .04, 24).rotateX(Math.PI / 2).rotateY(face).translate(m[0] + n[0] * o, y + 6.15, m[1] + n[1] * o), tone); const q = at(5, .17); k.sign('30', q[0], q[1], 6.15, .34, face, '#25282b', undefined, y) }
  { const q = at(1.3, .1); k.sign('증가로12나길', q[0], q[1], 5.35, .3, face, '#ffffff', '#2456b0', y) }
  { const m = at(.1, .24); k.b.box(.34, .8, .26, m[0], y + 2.7, m[1], '#222526', yaw) }
  { const [a, c]: Point = [-371.4, 464.2], g = post(a, c, 4.2, .07, '#33423d'); k.b.box(1.05, 1.7, .14, a, g + 4.1, c, '#33423d', yaw); k.sign('I PARK', a + n[0] * .09, c + n[1] * .09, 4.55, .2, face, '#e8ebe8', undefined, g) }
}
/** 아파트 정문: 흰 지붕틀, 주황 기둥, 안내소 */
function gate(k: Kit) {
  const y = Math.max(k.y(-447, 370), k.y(-439.6, 381)), p: Point = [-447.8, 369.4], q: Point = [-439.2, 381.8], yaw = -Math.atan2(q[1] - p[1], q[0] - p[0])
  k.lean(p, q, 2.3, y + 5.5, y + 5.5, '#e9e8e4', yaw, { from: y + 4.95 }); k.lean(p, q, 1.9, y + 4.95, y + 4.95, '#b4502c', yaw, { from: y + 4.6 })
  k.b.box(1.7, 6.4, 1.9, -447, y + 1.75, 370.55, '#b4502c', yaw); k.b.box(.35, 6.9, 2.3, -447.75, y + 2.05, 369.45, '#e9e8e4', yaw); k.solid(-447.2, 370.2, 2.2, 2.2, yaw, y + 5, y - 2)
  k.b.add(new THREE.CylinderGeometry(.28, .28, 6, 14).translate(-441, y + 2, 379.2), '#5b5f61'); k.solid(-441, 379.2, .6, .6, 0, y + 5, y - 2)
  k.sign('DMC센트럴 아이파크', -443.4, 374.3, y + 5.55, .75, Math.PI / 2 - .6, '#f4f4f0', undefined, 0)
  { const x = -441.6, z = 383, g = k.y(x, z); k.b.box(4, 3.4, 2.4, x, g + 1.2, z, '#8d9092', .4); k.b.box(4.3, .7, 2.7, x, g + 3.1, z, '#d8dadb', .4); k.b.box(4.05, 1.2, 2.45, x, g + 1.75, z, '#2b56a8', .4); k.solid(x, z, 4, 2.4, .4, g + 3.4, g - 1) }
  for (const [x, z] of [[-444, 373.6], [-446.4, 375], [-442.4, 377], [-444.8, 378.4]]) { k.box(x, z, 2.4, .22, .3, '#d9b02c', .5); k.box(x, z, .35, 1.15, .35, '#3568a8', .5, 0, true) }
}
/** 모퉁이 상가: 회색 돌판 3층, 비스듬한 창, 1층 가게 줄. 간판 글씨는 넣지 않는다 */
function shop(k: Kit) {
  const base = 25 + zero(k), roof = base + 13.4, wall = '#cdccc8', dark = '#55585b', glass = '#8cc0c4'
  k.b.volume(SHOP, base - 4, roof - .9, wall); k.b.volume(SHOP.map(([x, z]): Point => [x + (-397 - x) * .02, z + (470 - z) * .02]), roof - 1, roof - .75, '#7f9a55')
  for (let i = 0; i < SHOP.length; i++) { const p = SHOP[i], q = SHOP[(i + 1) % SHOP.length]; k.lean(p, q, .3, roof - .1, roof - .1, wall, undefined, { from: roof - 1 }); k.lean(p, q, .06, roof + .8, roof + .8, '#a9c4c0', undefined, { from: roof - .1 }) }
  k.solid(-385, 462, 11, 21, .91, roof, base - 4); k.solid(-400, 478.5, 34, 11, .7, roof, base - 4)
  for (const [p, q, seed] of [[SHOP[0], SHOP[1], 1], [SHOP[1], SHOP[2], 4]] as [Point, Point, number][]) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [u[1], -u[0]], at = (s: number, y: number, o: number): [number, number, number] => [p[0] + u[0] * s + n[0] * o, y, p[1] + u[1] * s + n[1] * o]
    const pane = (a: number, c: number, y0: number, y1: number, slant: number, tone: string, o: number) => k.face([at(a, y0, o), at(c, y0, o), at(c + slant, y1, o), at(a + slant, y1, o)], tone), bays = Math.round(d / 9.6), w = d / bays
    for (let b = 0; b < bays; b++) for (const [lo, hi, shift] of [[base + 5, base + 7.9, .4], [base + 9.4, base + 12.2, 1.4]]) {
      const a = b * w + shift + .3, c = a + w - 3; pane(a - .25, c + .25, hi, hi + .7, 0, dark, .06); pane(a, c, lo, hi, 1.1, glass, .07)
      pane(a - .28, a, lo, hi, 1.1, (b + seed) % 2 ? '#c2562f' : dark, .1); for (let j = 1; j < 4; j++) { const s = a + (c - a) * j / 4; pane(s - .05, s + .05, lo, hi, 1.1, '#30363a', .09) } pane(a + .55, c + .55, (lo + hi) / 2 - .04, (lo + hi) / 2 + .04, 0, '#30363a', .09)
    }
    const shops = Math.round(d / 4.9), v = d / shops, tones = ['#e8e3d2', '#2d5ca6', '#d9a92f', '#c43f63', '#8fc4b4', '#3b7a52', '#efefec', '#b8402f']
    for (let s = 0; s < shops; s++) { const a = s * v; pane(a + .2, a + v - .2, base, base + 3.1, 0, '#48646a', .06); pane(a + v * .36, a + v * .6, base, base + 2.4, 0, '#5c767a', .08); for (const f of [.02, .33, .63, .96]) pane(a + v * f, a + v * f + .1, base, base + 3.1, 0, '#c9ccc9', .1); const m = at(a + v / 2, base + 3.75, .16); k.b.box(v - .5, .95, .2, ...m, seed === 1 || !s ? '#b2dccd' : tones[(s * 3 + seed) % 8], -Math.atan2(u[1], u[0])) }
  }
}
