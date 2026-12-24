import * as THREE from 'three'
import type { Point } from './campus'
import type { Kit } from './yards'

/** MCC관 길 건너 아파트와 상가. 자리는 항공사진, 높이는 거리뷰 두세 자리에서 잰 값 */
const NEAR: Point[][] = [
  [[-420, 443.9], [-416.9, 451.4], [-414.3, 457.1], [-410, 457.6], [-409.6, 455.7], [-397, 446.4], [-393.6, 456.4], [-397.4, 460.3], [-401, 461.7], [-401.4, 470.7], [-412, 476.9], [-415.7, 472.9], [-422.9, 475], [-427, 465], [-425, 459.3], [-427.9, 448.6]],
  [[-458.6, 391.7], [-450, 400], [-449.7, 405.7], [-446.4, 407], [-441.1, 412.9], [-443, 419.5], [-437.1, 419.3], [-435, 423.6], [-431.7, 424.3], [-430.7, 431.4], [-431.4, 438.6], [-435, 439.7], [-452.9, 435], [-453.1, 428.6], [-450, 421.4], [-446, 419.4], [-450.7, 417.4], [-458.6, 412], [-467.9, 397.9]],
  [[-486.4, 345.7], [-481, 353.6], [-482.6, 356.4], [-481.7, 359.3], [-475.7, 360.3], [-475, 355.7], [-466.4, 350.3], [-461.1, 356.4], [-458.1, 363.1], [-470, 370.7], [-470.7, 375.7], [-473.6, 379.7], [-493.6, 374.6], [-490.7, 365.7], [-485, 361.4], [-496, 351.4]],
]
/** 모퉁이 상가 */
const SHOP: Point[] = [[-387, 450.2], [-375.5, 465], [-413, 496.4], [-420.1, 488], [-397.9, 469.4], [-400.2, 462.6], [-394, 455]]
/** 상가와 앞마당 자리. 어림으로 채운 집을 치운다 */
const LOT: Point[] = [[-392, 452], [-384, 446], [-372, 446], [-358, 458], [-371, 474], [-413, 509], [-432, 492], [-398, 468]]
const inside = (x: number, z: number, ring: Point[]) => { let hit = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) hit = !hit } return hit }
/** 가까운 세 동은 항공사진 윤곽으로 바꾸고, 상가 자리의 집은 뺀다 */
export function refit<T extends { p: Point[]; h?: number }>(list: T[]): T[] {
  const mid = (p: Point[]): Point => [(Math.min(...p.map(q => q[0])) + Math.max(...p.map(q => q[0]))) / 2, (Math.min(...p.map(q => q[1])) + Math.max(...p.map(q => q[1]))) / 2]
  const tall = list.filter(b => (b.h ?? 0) > 26), spare = new Map(NEAR.map(ring => { const [x, z] = mid(ring), near = tall.map(b => ({ b, m: mid(b.p) })).sort((p, q) => Math.hypot(p.m[0] - x, p.m[1] - z) - Math.hypot(q.m[0] - x, q.m[1] - z))[0]; return [near?.b, ring] }))
  return list.filter(b => (b.h ?? 0) > 26 || !inside(...mid(b.p), LOT)).map(b => spare.has(b) ? { ...b, p: spare.get(b)! } : b)
}

/** 옹벽 앞줄: 위쪽 벽, 주차장 입구, 아래쪽 벽 */
const UPPER: Point[] = [[-431, 397], [-421.5, 411.5], [-411.6, 426]], DOOR: [Point, Point] = [[-411.6, 426], [-405.3, 435.5]], LOWER: Point[] = [[-405.3, 435.5], [-394, 454.8], [-387, 450.2]]
export const PARK_TREES: [number, number, 0 | 3 | 4 | 5 | 8, number][] = [
  [-434, 388, 3, 1.25], [-432.4, 391.6, 3, 1.35], [-435.6, 392.4, 3, 1.15], [-430.6, 394.4, 3, 1.2], [-442, 364.6, 3, 1.1], [-445, 361, 3, 1.15], [-448.6, 363.6, 3, 1],
  [-416, 416.4, 0, 1.1], [-410.6, 422.4, 3, .62], [-420.4, 409.6, 3, .8], [-423, 405.4, 3, .85], [-425.4, 401.4, 3, .8], [-427.6, 397.6, 3, .8],
  [-399.4, 437, 8, .8], [-396.6, 441, 8, .85], [-393.4, 440.6, 8, .95], [-391.6, 445.6, 3, 1.05], [-388.4, 444.4, 3, 1.05], [-394.4, 447.6, 8, .7], [-390.6, 449.4, 5, .8],
  ...[4, 11, 18, 25, 32, 39].map((s): [number, number, 0, number] => [-370.8 - s * .767, 470.4 + s * .643, 0, .5]),
  [-376.6, 455.4, 4, .8], [-374.6, 457.2, 4, .8],
  ...([[-411.4, 419.6], [-413.6, 415.4], [-416.8, 412], [-419.2, 406.8], [-421.6, 403], [-424, 399], [-426.4, 395], [-399, 433.4], [-395, 437], [-391.4, 440.6], [-387.6, 443.8]] as Point[]).flatMap(([x, z], i): [number, number, 4, number][] => [[x, z, 4, .75 + i % 3 * .15], [x - .9, z + .7, 4, .6 + i % 2 * .2]]),
]
export const PARK_FLOORS: { ring: Point[]; look: 'asphalt' | 'grass' | 'stone' }[] = [
  { ring: [[-430.4, 385.8], [-419.2, 407], [-411, 415.8], [-407, 420.4], [-411.4, 425.6], [-421.3, 411.3], [-430.8, 396.8], [-436, 389.6]], look: 'grass' },
  { ring: [[-402, 430.2], [-384, 443], [-380.6, 446.4], [-387, 450.4], [-394, 454.4], [-405, 435.6]], look: 'grass' },
  { ring: [[-387, 450.2], [-382.4, 446.6], [-373.6, 453.2], [-368.6, 459], [-367.6, 464.6], [-371.4, 471.4], [-392, 489], [-411.4, 505], [-416.6, 499.4]], look: 'stone' },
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
  k.bollards([[-409.4, 414], [-406.4, 417]], 1.5, '#2a2c2e'); k.bollards([[-432.4, 381.6], [-436.6, 379.6]], 1.6, '#2a2c2e'); k.bollards([[-369.4, 456.6], [-366.6, 461], [-368, 466]], 1.7, '#2a2c2e')
  k.fence([[-371.4, 471.6], [-391, 488.2], [-411.2, 505.2]], 1, '#6c7072', 2.4)
  // 횡단보도 표지와 점멸 신호
  const post = (x: number, z: number, yaw: number) => { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.04, .04, 2.9, 8).translate(x, y + 1.45, z), '#8f9799'); k.solid(x, z, .15, .15, 0, y + 2.9, y - 1); for (const [r, o, tone] of [[.42, 0, '#f2f3f0'], [.38, .02, '#2456b0'], [.17, .04, '#f2f3f0']] as const) k.b.add(new THREE.CylinderGeometry(r, r, .03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).rotateY(yaw).translate(x + Math.sin(yaw) * o, y + 2.7, z + Math.cos(yaw) * o), tone) }
  post(-417.4, 408.6, .6); post(-438.4, 380, 1.2); post(-441.4, 357.6, .5); post(-419.2, 377.4, -2.6)
  { const y = k.y(-392.6, 417.4) + 6.2, x = -398.4, z = 420.9; k.b.box(1.15, .42, .3, x, y, z, '#2c2e2f', .55); for (const [i, tone] of [[-.36, '#3a2a28'], [0, '#ffb52e'], [.36, '#25332a']] as const) k.b.add(new THREE.SphereGeometry(.14, 12, 8).translate(x + i * Math.cos(.55) - .15 * Math.sin(-.55), y, z - i * Math.sin(.55) + .15), tone) }
  gate(k); shop(k)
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
  const base = 25 + zero(k), roof = base + 13.4, wall = '#b5b4b1', dark = '#4b4e52', glass = '#5f8086'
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
    for (let s = 0; s < shops; s++) { const a = s * v; pane(a + .2, a + v - .2, base, base + 3.1, 0, '#2f4247', .06); pane(a + v * .36, a + v * .6, base, base + 2.4, 0, '#5c767a', .08); for (const f of [.02, .33, .63, .96]) pane(a + v * f, a + v * f + .1, base, base + 3.1, 0, '#c9ccc9', .1); const m = at(a + v / 2, base + 3.75, .16); k.b.box(v - .5, .95, .2, ...m, tones[(s * 3 + seed) % 8], -Math.atan2(u[1], u[0])) }
  }
}
