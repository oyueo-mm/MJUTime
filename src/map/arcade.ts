import * as THREE from 'three'
import type { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point } from './campus'
import type { Kind } from './trees'
import { CORNER_SHRUBS } from './mcc'
import { plate } from './plate'
import { slab } from './works'
import type { Kit } from './yards'

/** MCC관 큰길 쪽 앞면. t는 동쪽 모서리에서 벽을 따라 남서쪽으로, o는 벽에서 길 쪽으로 잰 거리.
 *  2026년 7월 거리뷰 다섯 자리에서 같은 기둥을 두 번씩 보고 잰 자리. 벽 깊이는 어림. */
const A: Point = [-264, 368.6], U: Point = [-.7245, .6893], N: Point = [.6893, .7245]
export const face = (t: number, o: number): Point => [A[0] + U[0] * t + N[0] * o, A[1] + U[1] * t + N[1] * o]
const EDGE = -1.2, WALL = -4.3, FROM = 36.3, TO = 46.4, /** 옥상 끝 내민 마당이 시작하는 자리 */ POD = 48.2, yaw = -Math.atan2(U[1], U[0]), turn = Math.atan2(N[0], N[1])
/** 위 바닥의 길 쪽 끝. 바깥 계단이 올라오는 자리는 비운다 */
export const ARCADE_TOP: Point[] = [[-259, 361], face(-4.8, EDGE), face(FROM, EDGE), face(FROM, -3.1), face(POD, -3.1), face(POD, EDGE), face(48.8, -.7), face(54.5, -.7), face(55.6, -1.4), [-306.4, 404.4]]
/** 옥상 운동장 동쪽 긴 풀밭과 농구장 옆 모퉁이 풀밭. 자리는 항공사진, 나무는 2026년 거리뷰에서 난간 위로 보이는 것 말고는 어림 */
export const ROOF_LAWNS: Point[][] = [
  [[-271.2, 302.6], [-269.4, 302.6], [-261.8, 313], [-260.1, 339.6], [-260, 361.2], face(-4.4, -2.6), face(1.2, -2.6), [-268.7, 367.6], [-271.8, 322], [-271.8, 314]],
  [[-293.8, 374.4], [-274.2, 373.2], face(12.5, -2.6), face(35.3, -2.6), [-293.8, 391]],
]
export const ROOF_TREES: [number, number, Kind, number][] = [
  ...CORNER_SHRUBS, [-346.4, 401.6, 2, .42], [-338.4, 403, 3, .4],
  [-280.4, 377.6, 0, .62], [-286.4, 383.4, 3, .5], [-290.6, 387.4, 3, .46], [-264.4, 363.2, 3, .5], [-263.2, 356.4, 2, .5], [-265.8, 346.6, 0, .52], [-264, 335.4, 2, .5], [-266.6, 324.6, 0, .5], [-265.6, 315.4, 3, .46],
  ...([[-262.6, 360], [-262, 351.6], [-263.4, 350.2], [-262, 342], [-266.6, 340.4], [-267.4, 339.4], [-262.6, 330], [-268.4, 331.2], [-269.2, 330.2], [-264, 320.4], [-268.6, 318], [-267, 309.6], [-266.8, 354.4], [-266, 361], [-277.4, 375.6], [-282.8, 380.4], [-284, 381.6], [-288.8, 386], [-292.4, 389], [-291.8, 380.6], [-290.6, 379.6], [-285, 376.4], [-278.8, 376.6]] as Point[]).map(([x, z], i): [number, number, Kind, number] => [x, z, 4, .5 + i * 7 % 5 * .1]),
]
/** 위층 유리벽 */
export const ARCADE_WALL: Point[] = [[-260.8, 361.3], face(50.5, WALL), [-303.4, 404.2]]
type Bars = (line: [number, number, number][], up?: number, tone?: string) => void

export function buildArcade(b: Builder, h: { street: number; porch: number; field: number }, bars: Bars, decks: Deck[], solids: Solid[]): THREE.Object3D[] {
  const { porch, field } = h, tone = '#d9d3c7', signs: THREE.Object3D[] = []
  const put = (t0: number, t1: number, o: number, thick: number, y0: number, y1: number, color: string) => { const [x, z] = face((t0 + t1) / 2, o); b.box(t1 - t0, y1 - y0, thick, x, (y0 + y1) / 2, z, color, yaw) }
  const floor: Point[] = [[-260.8, 361.3], [-260.8, 365], A, [-301, 403.8], [-303.4, 404.1], face(50.5, WALL)]
  b.volume(floor, porch - .3, porch + .01, '#bdb8ae'); decks.push({ ring: floor, at: () => porch })
  // 위 바닥 앞의 높은 띠와 난간
  const lip = (p: Point, q: Point, low: number, rail = true) => { const a = field + low, c = field + 1.2; b.add(slab(p, q, .32, [a, a], [c, c]), tone); const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Point = [-(q[1] - p[1]) / d * .2, (q[0] - p[0]) / d * .2]; solids.push({ ring: [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], top: c + 1, bottom: a }); if (rail) bars([[...p, c], [...q, c]], 1, '#d3dad8') }
  lip([-259.2, 339.8], [-259, 361], -.35); lip([-259, 361], face(-4.8, EDGE), -.35); lip(face(-4.8, EDGE), face(FROM, EDGE), -.35)
  lip(face(FROM, -3.1), face(POD, -3.1), -.5, false); lip(face(POD, -3.1), face(POD, EDGE), -.5, false); lip(face(POD, EDGE), face(48.8, -.7), -.5); lip(face(48.8, -.7), face(54.5, -.7), -.5); lip(face(54.5, -.7), face(55.6, -1.4), -.5)
  for (const [t0, t1] of [[-5, FROM], [POD, 54.6]]) b.volume([face(t0, EDGE), face(t1, EDGE), face(t1, WALL), face(t0, WALL)], field - .54, field - .5, '#8b8780')
  // 계단 뒤 나무 살 가림막
  for (let i = 0; i <= 40; i++) put(FROM + i * .25, FROM + i * .25 + .09, -3.35, .05, field + .3, field + 2.5, '#7a5a45'); for (const y of [.35, 1.4, 2.4]) put(FROM, TO, -3.4, .06, field + y, field + y + .09, '#6d4f3d')
  // 처마 아래 둥근 기둥
  for (const [t, o] of [[-3, -2.6], [10, -2.6], [23, -2.6], [35.6, -2.6], [49.6, -2.6]]) { const [x, z] = face(t, o); b.add(new THREE.CylinderGeometry(.36, .36, field - .5 - porch, 20).translate(x, (field - .5 + porch) / 2, z), '#d3cdc1'); solids.push({ ring: [[x - .34, z - .34], [x + .34, z - .34], [x + .34, z + .34], [x - .34, z + .34]], top: field - .5, bottom: porch }) }
  // 바깥 계단: 2층 마당에서 운동장 높이까지
  const n = 30, low = 47.3, at = (t: number) => porch + (field - porch) * Math.max(0, Math.min(1, (low - t) / (low - FROM))), step = (low - FROM) / n
  for (let i = 0; i < n; i++) { const t = low - i * step, y = porch + (field - porch) * (i + 1) / n; put(t - step, t + .03, -2.1, 1.6, y - .3, y, '#cbc5b9') }
  decks.push({ ring: [face(low, -2.95), face(FROM - .1, -2.95), face(FROM - .1, -1.25), face(low, -1.25)], at: (x, z) => at((x - A[0]) * U[0] + (z - A[1]) * U[1]) })
  for (const o of [-1.3, -2.9]) { const p = face(low, o), q = face(FROM, o); b.add(slab(p, q, .12, [porch - .1, field - .55], [porch + .12, field + .05]), '#c3bdb1'); bars([[...p, porch], [...q, field]], 1.1, '#aeb6b8'); solids.push({ ring: [face(low - 1, o - .06), face(FROM + .3, o - .06), face(FROM + .3, o + .06), face(low - 1, o + .06)], top: field + 1, bottom: porch + 1 }) }
  // 내민 마당 옆의 은빛 배기탑: 처마 밑에서 휘어 올라와 옥상 쪽으로 꺾인다. 크기는 2026년 거리뷰로 어림. 뒤쪽에 늘어진 풀
  { const m = '#b3b9ba', o = -1.05, top = field + 2.35, flat = field - 1.15; put(46.9, 48, o, 1.1, flat, top, m); put(44.9, 47.4, o, 1.1, flat, flat + .6, m); put(48, 49.3, o, 1.1, top - .3, top + .55, m); put(49.28, 49.32, o, .9, top - .2, top + .45, '#33383a')
    const [x, z] = face(48, o); b.add(new THREE.CylinderGeometry(1.1, 1.1, 1.1, 20, 1, false, 0, Math.PI / 2).rotateX(Math.PI / 2).rotateY(yaw + Math.PI).scale(1, .5, 1).translate(x, top, z), m); const [ex, ez] = face(44.9, o); b.add(new THREE.CylinderGeometry(.55, .55, .6, 20).translate(ex, flat + .3, ez), m)
    for (const y of [field - .1, field + .75, field + 1.6, top]) put(46.87, 48.03, o, 1.16, y, y + .04, '#6e7577') }
  for (let i = 0; i < 4; i++) { const [x, z] = face(52.2 + i * .75, -.95), s = .3 + (i * 7 % 5) * .05; b.add(new THREE.IcosahedronGeometry(s, 1).scale(1.3, .8, 1).translate(x, field + 1.25, z), ['#6f8a4c', '#7d9656', '#5f7a42'][i % 3]) }
  // 가게 문과 진열창
  const door = (t0: number, t1: number, leaves: number) => { const y0 = h.street - .3, y1 = porch - 1.45; put(t0, t1, .06, .1, y0, y1, '#5f868c'); for (let i = 0; i <= leaves; i++) { const t = t0 + (t1 - t0) * i / leaves; put(t - .05, t + .05, .12, .08, y0, y1, '#9aa1a2') } put(t0, t1, .12, .08, y1 - .45, y1 - .37, '#9aa1a2'); put(t0 - .1, t1 + .1, .12, .1, y1 - .06, y1 + .04, '#9aa1a2') }
  door(11.2, 15.2, 4); door(36.8, 39.4, 2); door(7.2, 9, 2); door(22, 24.4, 2)
  for (let i = 0; i < 6; i++) put(-4.7 + i * .68, -4.08 + i * .68, .08, .06, h.street, porch - 1.5, i % 2 ? '#8fc04a' : '#a4cf5c')
  // 간판. 이름은 2026년 7월 거리뷰에서 읽은 것
  const y = porch - .72, sign = (text: string, t: number, size: number, color: string, o = 1.12) => { const [x, z] = face(t, o), m = plate(text, size, color); m.position.set(x, y, z); m.rotation.y = turn; signs.push(m) }
  put(1.7, 5.3, 1.06, .12, y - .26, y + .1, '#33383a'); sign('OLIVE', 4.5, .6, '#f4f5f2'); sign('YOUNG', 2.45, .6, '#f4f5f2'); { const [x, z] = face(3.5, 1.16); b.add(new THREE.TorusGeometry(.25, .085, 8, 22).scale(.85, 1.15, 1).rotateY(turn).translate(x, y + .02, z), '#8fc04a') } sign('다이소', 26.2, .8, '#d8232a'); put(27.7, 28.4, 1.08, .08, y - .32, y + .32, '#d8232a')
  put(33.3, 43, 1.06, .1, y - .19, y + .15, '#e0a52c'); put(34.7, 39.7, 1.12, .1, y - .26, y + .24, '#3b3d3f'); sign('e', 39.32, 1.05, '#f2b233', 1.2); sign('mart', 38.32, .74, '#f4f5f2', 1.2); sign('everyday', 36, .62, '#f2b233', 1.2)
  // 처마 밑 등: 하얀 판이 줄지어 있다(산책 영상 523초)
  for (let t = 20; t < 47; t += 1.7) put(t, t + .3, .5, .95, porch - 1.4, porch - 1.36, '#f1efe6')
  put(48.6, 49, 1.1, .22, porch - 1.6, porch + .2, '#a3a9aa')
  // 남서쪽 비스듬한 면의 둥근 초록 간판
  { const n: Point = [.722, .692], at = (out: number): Point => [-312.8 + n[0] * out, 415.2 + n[1] * out], disc = (r: number, out: number, color: string) => { const [x, z] = at(out); b.add(new THREE.CylinderGeometry(r, r, .08, 36).rotateX(Math.PI / 2).rotateY(Math.atan2(n[0], n[1])).translate(x, porch - .85, z), color) }; disc(.76, .06, '#1f6b4d'); disc(.5, .1, '#eef1ec'); disc(.44, .14, '#1f6b4d') }
  return signs
}

/** 앞길: 앉은 금빛 동상과 나무 바닥, 가게 앞 진열대, 자전거길 표지 */
export function humanArcade(k: Kit) {
  const put = (t: number, o: number, w: number, h: number, d: number, up: number, color: string, spin = 0) => { const [x, z] = face(t, o), [gx, gz] = face(t, Math.max(o, 2)); k.b.box(w, h, d, x, k.y(gx, gz) + up + h / 2, z, color, yaw + spin) }
  // 동상 자리. 돌 받침 두 개 사이에 나무 바닥
  put(36.5, 3.4, 3.4, .06, 1.5, 0, '#b9b2a4'); for (let i = 0; i < 9; i++) put(35.2 + i * .33, 3.4, .13, .03, 1.4, .06, '#a58566')
  put(38, 3.4, .62, .46, 1.5, 0, '#c9c5bb'); put(34.8, 3.4, .55, .42, 1.7, 0, '#d2cec5'); put(34.8, 3.4, .5, .06, 1.6, .42, '#9a5f3e')
  { const [x, z] = face(37.9, 3.4), y = k.y(x, z) + .46, gold = '#a27a2c', add = (g: THREE.BufferGeometry, dx: number, dy: number, dz: number) => k.b.add(g.translate(dx, dy, dz).rotateY(yaw + Math.PI).translate(x, y, z), gold)
    add(new THREE.CapsuleGeometry(.17, .36, 4, 10), 0, .4, 0); add(new THREE.SphereGeometry(.13, 12, 10), .03, .9, 0); for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(.075, .36, 3, 8).rotateZ(Math.PI / 2), .22, .08, s * .1); add(new THREE.CapsuleGeometry(.06, .36, 3, 8), .44, -.2, s * .1); add(new THREE.BoxGeometry(.24, .07, .1), .5, -.42, s * .1); add(new THREE.CapsuleGeometry(.05, .3, 3, 8).rotateZ(.7), .12, .42, s * .23); add(new THREE.CapsuleGeometry(.045, .24, 3, 8).rotateZ(1.4), .3, .27, s * .17) }
    k.solid(x, z, .7, 1.5, yaw, y + .9, y - .5) }
  { const [x, z] = face(34.8, 3.4), y = k.y(x, z); k.solid(x, z, .55, 1.7, yaw, y + .48, y - .1) }
  // 식료품점 앞 상자와 과일 진열대, 옆 가게 앞 받침
  const fruit = ['#c9482f', '#d99a2b', '#7da53b', '#d8c23a', '#b8372c']; for (let i = 0; i < 8; i++) { const t = 28.6 + i * .95; put(t, .75, .88, .5, .8, 0, i % 3 ? '#8c6a4a' : '#5d6b52'); put(t, .75, .8, .16, .7, .5, fruit[i * 3 % 5]) }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2 + i * 5 % 3; j++) put(41.2 + i * .72, .7, .66, .34, .6, j * .35, ['#b08a5f', '#a57f55', '#bb966b'][(i + j) % 3])
  for (const [t, c] of [[17.6, '#b23a33'], [18.7, '#b23a33'], [16.6, '#a8b13a']] as const) put(t, .8, 1, .34, .9, 0, c)
  for (const [t0, t1] of [[28.1, 35.7], [40.8, 46.6]]) { const [x, z] = face((t0 + t1) / 2, .75), y = k.y(...face((t0 + t1) / 2, 2)); k.solid(x, z, t1 - t0, .9, yaw, y + .8, y - .2) }
  // 모서리 자전거 거치대와 검은 지붕. 거리뷰 한 자리에서 잰 자리(오차 1m쯤)
  { const p: Point = [-256.2, 364.2], q: Point = [-249.4, 359.3], d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], spin = -Math.atan2(u[1], u[0])
    for (let i = 0; i < 11; i++) { const s = .4 + i * .74, x = p[0] + u[0] * s, z = p[1] + u[1] * s, y = k.y(x, z), wheel = (o: number) => k.b.add(new THREE.TorusGeometry(.31, .028, 5, 16).rotateY(Math.PI / 2 + spin).translate(x - u[1] * o, y + .34, z + u[0] * o), '#2a2d2f'), bar = (o0: number, y0: number, o1: number, y1: number, c: string) => k.b.add(slab([x - u[1] * o0, z + u[0] * o0], [x - u[1] * o1, z + u[0] * o1], .045, [y + y0, y + y1], [y + y0 + .05, y + y1 + .05]), c), c = ['#2f3336', '#8b9296', '#3f6d8f', '#a33a34', '#33383b'][i % 5]
      wheel(-.5); wheel(.5); bar(-.5, .34, -.2, .82, c); bar(-.2, .82, .36, .86, c); bar(-.5, .34, 0, .3, c); bar(0, .3, .36, .86, c); bar(.36, .95, .5, .34, c); k.b.box(.1, .06, .24, x + u[1] * .2, y + .92, z - u[0] * .2, '#1f2224', spin) }
    const roof = (s: number) => { const x = p[0] + u[0] * s, z = p[1] + u[1] * s; return [x, k.y(x, z), z] as const }, [rx, ry, rz] = roof(1.9); k.b.box(3.8, .1, 1.7, rx, ry + 2.25, rz, '#2b2e30', spin); for (const s of [.2, 3.6]) { const [x, y, z] = roof(s); k.b.box(.08, 2.2, .08, x + u[1] * .7, y + 1.1, z - u[0] * .7, '#2b2e30', spin) }
    const [mx, my, mz] = roof(4.1); k.solid(mx, mz, 8.2, 1.3, spin, my + 1, my - .3) }
  // 자전거길 표지
  for (const t of [31.6, 69]) { const [x, z] = face(t, 3.4), y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.04, .04, 2.7, 8).translate(x, y + 1.35, z), '#8d9396'); k.b.add(new THREE.CylinderGeometry(.3, .3, .03, 24).rotateX(Math.PI / 2).rotateY(turn - 1.2).translate(x, y + 2.5, z), '#2262b8') }
}
/** 가게 앞 짙은 회색 보도와 빗금 띠 */
export const ARCADE_FLOORS = [{ ring: [face(-7, 0), face(-7, 5.6), face(8, 5.4), face(30, 4.5), face(52, 3.8), face(62, 3.4), [-318, 419.4], [-310.4, 412.7], face(50.5, .4), face(51, 0)] as Point[], look: 'grey' as const }]
export const ARCADE_LINES = Array.from({ length: 12 }, (_, i) => ({ p: [face(-3 + i * 4.9, .2), face(-5 + i * 4.9, 3)] as Point[], w: 1.15, tone: '#7f7b74' }))
