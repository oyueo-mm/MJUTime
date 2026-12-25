import * as THREE from 'three'
import type { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point } from './campus'
import type { Kind } from './trees'
import { board, dot, fill, Fronts, glass, lines, poster, write, type Paint } from './fronts'
import type { Den } from './inside'
import { CORNER_SHRUBS } from './mcc'
import { kangSeat } from './monument'
import { A, face, N, U } from './shopfront'
import { plate, raised } from './plate'
import { beauty, daily, hall, mart, roast, takeout } from './stock'
import { slab } from './works'
import type { Kit } from './yards'

export { face }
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
type Cells = [number, 'b' | 'w'][]
const cells = (widths: number[], first: 'b' | 'w' = 'b'): Cells => widths.map((w, i) => [w, (i % 2 === 0) === (first === 'b') ? 'b' : 'w'])
/** 큰길 쪽 1층 벽의 벽돌과 창 차례. 비는 자리가 문이다. 2026년 7월 거리뷰에서 잰 자리(오차 1m쯤) */
export const STORE_CELLS: { from: number; to: number; cells: Cells }[] = [
  { from: 2.2, to: 6.4, cells: cells([.7, .8, .9, .5, 1.3]) }, { from: 15.9, to: 22, cells: cells([1, 1.2, .9, 1.2, 1, .7, .8]) },
  { from: 24.4, to: 36.8, cells: cells([1, 1.7, 1.1, 1, 1, 1.7, 1, 1.1, .9, 1, .9]) }, { from: 39.4, to: 51.07, cells: cells([1, 1.6, 1, 1, 1.1, 1.7, 1, 1.1, 1, 1.2, .8]) }]
/** 처마 밑으로 이어지는 벽과 모퉁이 커피집 */
export const CORNER_CELLS: Cells[] = [cells([.8, .9, .7, 1, 1.5, 1.1, 1.3, 1, 1.6, .8, .5], 'w'), cells([.35, 1.9, .8, .5, 1, 1.2, .3])]
type Bars = (line: [number, number, number][], up?: number, tone?: string) => void

export function buildArcade(b: Builder, h: { street: number; porch: number; field: number }, bars: Bars, decks: Deck[], solids: Solid[], ground: (p: Point) => number, corner: { wall: Point[]; top: number }): THREE.Object3D[] {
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
  // 가게 문과 진열창. 유리 너머 가게 안까지 그린다
  const fronts = new Fronts(), top = porch - 1.37, foot = (t: number) => ground(face(t, .9)), pic = (t1: number, t0: number, o: number, y0: number, y1: number, paint: Paint, k = 60, into?: Den) => fronts.add(face(t1, o), face(t0, o), y0, y1, k, paint, into)
  // 가게마다 안쪽 한 칸. 같은 가게의 문과 창은 같은 안을 들여다본다
  type Stock = Pick<Den, 'floor' | 'back' | 'middle' | 'front'>
  const den = (l: Point, r: Point, y0: number, y1: number, deep: number, mid: number, near: number, stock: Stock): Den => ({ l, r, y0, y1, deep, mid, near, ...stock }), along = (t1: number, t0: number, at: number, deep: number, mid: number, near: number, stock: Stock) => den(face(t1, 0), face(t0, 0), foot(at), top + .22, deep, mid, near, stock)
  const olive = along(6.38, -.7, 1.8, 6.5, 2.6, .7, beauty), mammoth = along(8.8, 6.42, 7.6, 3.2, 1.3, .5, takeout), lobby = along(15.9, 10.6, 13, 8, 4, 1, hall), daiso = along(29.7, 15.92, 23.2, 9, 3, .8, daily), emart = along(51, 29.72, 38.1, 10, 3.4, .9, mart)
  const panes = (p: Point, q: Point, list: Cells, y1: number, room: (i: number) => Den, art?: (i: number) => Paint | undefined) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), fit = d / list.reduce((n, [w]) => n + w, 0), n: Point = [N[0] * .045, N[1] * .045], at = (s: number): Point => [p[0] + (q[0] - p[0]) * s / d + n[0], p[1] + (q[1] - p[1]) * s / d + n[1]]; let s = 0
    list.forEach(([w, kind], i) => { const a = s; s += w * fit; if (kind === 'w') fronts.add(at(s - .05), at(a + .05), Math.min(ground(at(a)), ground(at(s))) - .45, y1, 80, glass({ cut: 'w1', frame: '#4b5254', room: 'open', art: art?.(i) }), room(i)) }) }
  // 창에 붙은 것: 붉은 글씨 종이, 식료품점 창의 나무빛 위아래 띠, 화장품 가게 창 아래 흰 막
  const paper = (c: Parameters<Paint>[0], x: number, y: number, w = .3, h = .4) => { fill(c, x, y, w, h, '#f4f2ec'); fill(c, x + .03, y + .03, w - .06, .07, '#c8352c'); lines(c, x + .04, y + .14, w - .08, h * .28, '#c8352c', 2); lines(c, x + .04, y + .3, w - .08, h * .2, '#55585a', 2) }
  const wood: Paint = (c, w, h) => { fill(c, 0, h - .62, w, .13, '#b8872f'); fill(c, 0, .03, w, .1, '#b8872f') }, notes = (n: number, strip = true): Paint => (c, w, h) => { if (strip) wood(c, w, h); for (let i = 0; i < n; i++) paper(c, w * (i + .5) / n - .15, h - 1.92 + i % 2 * .1) }
  const film: Paint = (c, w, h) => { fill(c, .04, h - 1.5, w - .08, 1.1, 'rgba(228,234,230,.86)'); poster(c, w / 2 - .2, h - 1.42, .4, .55, '#f3f5ef', '#4d8a3a') }
  const room = [() => olive, () => daiso, (i: number) => i < 4 ? daiso : emart, () => emart], art: ((i: number) => Paint | undefined)[] = [() => film, i => i === 3 ? notes(1, false) : undefined, i => i > 4 ? notes(i === 5 ? 3 : 1) : i === 1 ? notes(2, false) : undefined, i => i === 5 ? notes(2) : wood]
  STORE_CELLS.forEach(({ from, to, cells: list }, k) => panes(face(from, 0), face(to, 0), list, top, room[k], art[k]))
  // 모퉁이 커피집: 문에는 긴 나무 손잡이, 좁은 창에는 작은 파란 알림판
  const entry: Paint = (c, w, h) => { for (const e of [-.09, .06]) fill(c, w / 2 + e, h - 1.95, .035, 1.1, '#a9784a'); fill(c, w / 2 - .02, 0, .04, h, '#4b5254'); fill(c, 0, .62, w, .05, '#4b5254') }, label: Paint = (c, w) => { fill(c, w * .2, .28, w * .6, .34, '#dfe9ee'); fill(c, w * .28, .34, w * .44, .1, '#2f62a0'); lines(c, w * .28, .48, w * .44, .1, '#2f62a0', 1) }
  CORNER_CELLS.forEach((list, i) => { const p = corner.wall[i], q = corner.wall[i + 1], cafe = den(q, p, Math.min(ground(p), ground(q)) + .05, corner.top + .2, 7, 2.2, .6, roast); panes(p, q, list, corner.top, () => cafe, k => i ? k === 1 ? entry : undefined : k === 2 ? label : undefined) })
  const frame = (t0: number, t1: number, y0: number, color = '#8d9496') => { for (const t of [t0, t1]) put(t - .05, t + .05, .1, .2, y0 - .6, top, color); put(t0, t1, .1, .2, top - .04, top + .06, color) }
  // 문 손잡이와 문 앞 깔개
  const grip = (t: number, y0: number, tall = 1.1, color = '#d3d7d6') => { put(t - .018, t + .018, .2, .036, y0 + .62, y0 + .62 + tall, color); for (const y of [.74, .5 + tall]) put(t - .014, t + .014, .15, .1, y0 + y, y0 + y + .028, color) }
  const mat = (t1: number, t0: number, o: number, deep: number) => { const n = Math.ceil(deep / .16), rib = (at: number, wide: number, up: number, inset: number, color: string) => { const y = [t0, t1].map(t => Math.max(...[-.5, 0, .5].map(d => ground(face(t, o + d * deep)))) + up); b.add(slab(face(t0 + inset, at), face(t1 - inset, at), wide, [y[0] - .1, y[1] - .1], [y[0], y[1]]), color) }; rib(o, deep, .012, 0, '#34383a'); for (let i = 0; i < n; i++) rib(o + (i + .5 - n / 2) * deep / n, .05, .02, .04, '#565c5e') }
  // 가운데 들머리: 네 짝 유리문과 위 창, 옆 창
  { const y0 = foot(13), steel = '#8f9391'; frame(10.6, 15.9, y0, steel); for (const t of [11.89, 13.5, 15.06]) put(t - .035, t + .035, .1, .14, y0 - .3, top, steel); const bar = y0 + (top - y0) * .77; put(10.6, 15.9, .1, .14, bar - .04, bar + .04, steel)
    pic(15.9, 10.6, .07, y0 - .3, top, (c, w, h) => { const sash = top - bar; glass({ cut: 'w1 d1.75 d1.75 w1.3', frame: '#858a88', room: 'open', top: sash })(c, w, h); c.globalAlpha = .72; for (let i = 0; i < 5; i++) fill(c, .06 + i * w / 5, .06, w / 5 - .07, sash - .1, '#24443f'); c.globalAlpha = 1; for (let i = 1; i < 5; i++) fill(c, i * w / 5 - .025, 0, .05, sash, '#858a88'); paper(c, .28, h - 1.8, .36, .48)
      dot(c, w * .6, h - 1.5, .17, '#eef0ec'); fill(c, w * .6 - .02, h - 1.56, .04, .16, '#2f5fa0'); c.fillStyle = '#2f5fa0'; c.beginPath(); c.moveTo(w * .6 - .08, h - 1.52); c.lineTo(w * .6, h - 1.64); c.lineTo(w * .6 + .08, h - 1.52); c.fill(); poster(c, w * .6 - .16, h - 1.24, .32, .24, '#f2f1ec'); for (let i = 0; i < 3; i++) poster(c, w - 1.02 + i * .32, h - 1.85, .27, .4, '#eef2f4', '#2f62a0') }, 90, lobby)
    for (const m of [14.28, 12.7]) for (const e of [-.11, .11]) grip(m + e, y0, 1.25); put(10.4, 16.1, .3, .7, y0 - .5, y0 + .03, '#8b8984'); mat(15, 11.95, 1.25, 1.1) }
  // 매머드 커피: 하얀 창 아래 판과 작은 간판
  { const y0 = foot(7.6), split = 7.41, pale = '#c3c7c6'; frame(6.4, 8.8, y0, pale); put(split - .04, split + .04, .1, .14, y0 - .3, top - .42, pale); put(split, 8.8, .1, .12, y0 + .95, y0 + 1, pale)
    pic(8.8, 6.4, .07, y0 - .3, top - .42, (c, w, h) => { glass({ cut: 'w1.35 d1', frame: '#b4b9b8', room: 'open' })(c, w, h); fill(c, .06, h - 1.28, w * .57 - .08, .96, 'rgba(222,230,226,.9)'); poster(c, .16, h - 2.35, .42, .6, '#f0e3c4', '#5a3a24'); poster(c, .66, h - 2.35, .42, .6, '#e8b23e', '#3a2c20'); paper(c, w * .72, h - 2, .24, .32); lines(c, w * .7, h - 1.55, .3, .22, 'rgba(245,244,238,.9)', 4) }, 90, mammoth); grip(6.62, y0, .9)
    pic(8.8, 6.4, .13, top - .42, top - .04, board('#2b2a28', [['MAMMOTH COFFEE EXPRESS', .5, .52, .5, '#e8e2d2']])); put(6.3, 8.9, .2, .34, y0 - .5, y0 + .04, '#a5a29a'); mat(7.35, 6.45, .85, .7)
    // 처마 띠에 걸린 두 번째 간판
    const low = porch - 1.02, high = porch - .62; put(7.95, 10, 1.07, .12, low, high, '#e6d9b8'); pic(9.99, 7.96, 1.14, low + .01, high - .01, board('#e6d9b8', [['MAMMOTH COFFEE EXPRESS', .5, .52, .48, '#2b2a28']]), 100); put(6.55, 7.85, 1.07, .12, low + .02, high + .02, '#262523'); pic(7.84, 6.56, 1.14, low + .03, high + .01, board('#262523', [['MAMMOTH COFFEE', .5, .52, .42, '#d9ccab']]), 100) }
  // 올리브영: 문, 알림 창, 초록 가림판 다섯 장. 가림판은 땅까지 내려온다
  { const y0 = foot(1.8), y = foot(-2.4) - .1, green: Paint = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f5f2a'); g.addColorStop(.4, '#6c9a36'); g.addColorStop(1, '#b6d25a'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i <= 5; i++) fill(c, i * w / 5 - .035, 0, .07, h, '#5f6d5c'); for (const i of [1, 3]) write(c, 'OLIVE YOUNG', w * (i + .5) / 5, h * .5, .1, '#f1f5e4', { max: .6 }) }
    frame(1.1, 2.2, y0, '#c3c7c6'); pic(2.2, 1.1, .07, y0 - .1, top, (c, w, h) => { glass({ cut: 'd1', frame: '#a9afaf', room: 'open' })(c, w, h); fill(c, .08, h - 2.62, w - .16, .16, '#fbfbf2'); fill(c, w * .28, h - 2.9, w * .44, .2, '#2b2e30'); lines(c, w * .34, h - 2.85, w * .32, .1, '#eef0ea', 1); paper(c, w * .2, h - 1.95, .26, .36); lines(c, w * .55, h - 1.9, .3, .26, 'rgba(248,248,242,.9)', 4) }, 100, olive); grip(1.3, y0, 1); mat(2.1, 1.2, 1.35, .7); for (let i = 0; i < 2; i++) put(.9, 2.4, .35 + i * .15, .7 + i * .3, y0 - .4, y0 + .16 - i * .11, '#77787a')
    pic(.05, -.6, .07, y, top, (c, w, h) => { glass({ cut: 'w1', frame: '#5f6d5c', room: 'open' })(c, w, h); fill(c, .07, .25, w - .14, .2, '#f7dc3c'); poster(c, .08, h * .2, w - .16, h * .26, '#dfe6e2'); fill(c, .08, h * .52, w - .16, h * .3, '#37a04c'); lines(c, .14, h * .56, w - .28, h * .1, '#f4f6ea', 2) }, 80, olive)
    const [a, z] = [face(-4.72, -.2), face(-.66, .12)]; fronts.add(z, a, y - .2, top, 60, green); b.add(slab(a, z, .1, [top, top], [top + .1, top + .1]), '#6d7577') }
  // 다이소 문, 식료품점 문
  { const y0 = foot(23.2), steel = '#b4babb'; frame(22, 24.4, y0, steel); put(22, 24.4, .1, .14, y0 + 2.36, y0 + 2.46, steel); pic(24.4, 22, .07, y0 - .3, top, (c, w, h) => { glass({ cut: 'd1', frame: '#a7adae', room: 'open' })(c, w, h); fill(c, .1, h - 2.64, w - .2, .16, '#d8332b'); lines(c, .5, h - 2.6, w - 1, .09, '#ffffff', 1); lines(c, w * .12, h - 1.95, .42, .3, 'rgba(250,250,246,.92)', 4); paper(c, w * .72, h - 1.98, .28, .38) }, 90, daiso); for (const e of [-.12, .12]) grip(23.2 + e, y0, 1.1); mat(24.1, 22.3, 1.1, 1) }
  { const y0 = foot(38.1), wood = '#c9a24a'; frame(36.8, 39.4, y0, wood); const lintel = y0 + (top - y0) * .76; put(36.8, 39.4, .13, .18, lintel - .1, lintel + .08, '#9ea4a4'); for (const t of [37.25, 38.95]) put(t - .04, t + .04, .1, .14, y0 - .3, lintel, wood); put(38.06, 38.14, .1, .12, lintel, top, wood)
    // 문이 열려 있어 안의 쌓은 물건이 바로 보인다
    pic(39.4, 36.8, .07, y0 - .3, top, (c, w, h) => { glass({ cut: 'w.45 d1.7 w.45', frame: '#8a7440', room: 'open', top: top - lintel })(c, w, h); c.clearRect(.5, top - lintel + .1, 1.6, h); paper(c, w - .38, h - 2.15, .28, .5); lines(c, w - .37, h - 1.5, .26, .24, 'rgba(250,250,246,.9)', 4) }, 90, emart); mat(38.9, 37.3, 1, .9)
    // 물건 위 값표
    const card = (t: number, up: number, tone: string, o = .36) => { const y0 = ground(face(t, 2)) + up; put(t - .012, t + .012, o - .02, .02, y0 - .35, y0, '#c9ccca'); pic(t + .2, t - .2, o, y0, y0 + .27, (c, w, h) => { fill(c, 0, 0, w, h, '#f6f5f0'); fill(c, 0, 0, w, .08, tone); lines(c, .05, .12, w - .1, .13, tone, 2) }, 110) }
    for (const [t, up, tone] of [[36.8, 1.04, '#2f62a0'], [36.1, 1.04, '#c8352c'], [35.3, 1.06, '#c8352c'], [34.5, 1.06, '#c8352c'], [33.9, 1.04, '#2f62a0'], [33.1, .75, '#2f62a0'], [31.9, .75, '#2f62a0'], [30.7, 1.2, '#c8352c']] as [number, number, string][]) card(t, up, tone)
    for (const [t, o] of [[40.3, .3], [41.1, .3]]) pic(t + .33, t - .33, o, y0 + .75, y0 + 1.95, (c, w, h) => { fill(c, 0, 0, w, h, '#f3f1ea'); fill(c, 0, 0, w, h * .16, '#c8352c'); lines(c, .06, h * .22, w - .12, h * .7, '#7a4a44', 7) }) }
  // 세워 둔 안내판
  { const stand = (t: number, o: number, w: number, h: number, back: string, paint: Paint) => { const y0 = ground(face(t, o)); put(t - w / 2, t + w / 2, o, .07, y0, y0 + h, back); pic(t + w / 2, t - w / 2, o + .045, y0 + .04, y0 + h, paint, 100) }
    stand(16.5, .95, .85, 1.5, '#d9d9d4', (c, w, h) => { fill(c, 0, 0, w, h, '#efb52a'); fill(c, 0, 0, w, h * .28, '#33383b'); write(c, 'P→', w / 2, h * .14, .26, '#f4f4f0'); write(c, '주차장', w / 2, h * .5, .24, '#b5302a', { max: w * .84 }); fill(c, .08, h * .68, w - .16, h * .24, '#f6f3ea'); lines(c, .14, h * .72, w - .3, h * .16, '#4a4a44', 2) })
    stand(41.3, 1, .95, 1.05, '#26282a', (c, w, h) => { fill(c, 0, 0, w, h, '#222426'); fill(c, 0, h * .55, w, h * .3, '#eceae4'); lines(c, .1, h * .6, w - .2, h * .2, '#33383b', 2) }) }
  // 간판. 이름은 2026년 7월 거리뷰에서 읽은 것
  const y = porch - .72, sign = (text: string, t: number, size: number, color: string, o = 1.12) => { const [x, z] = face(t, o), m = plate(text, size, color); m.position.set(x, y, z); m.rotation.y = turn; signs.push(m) }
  // 올리브영: 검은 받침대보다 글자가 위아래로 크고 앞으로 나와 있다
  { const m = y - .06, word = (text: string, t: number, wide: number) => { const g = raised(text, .74, wide, '#f4f5f2', '#6d7274'), [x, z] = face(t, 1.27); g.position.set(x, m, z); g.rotation.y = turn; signs.push(g) }, ring = (r: number, thick: number, out: number, color: string) => { const [x, z] = face(3.5, out); b.add(new THREE.TorusGeometry(r, thick, 8, 24).scale(.86, 1.16, 1).rotateY(turn).translate(x, m, z), color) }
    put(1.7, 5.3, 1.09, .14, m - .17, m + .17, '#33383a'); word('OLIVE', 4.52, 1.36); word('YOUNG', 2.48, 1.36); ring(.21, .085, 1.24, '#8fc04a') }
  { const m = y - .06; put(27.4, 27.96, 1.08, .1, m - .28, m + .28, '#d8232a'); pic(27.95, 27.41, 1.14, m - .27, m + .27, (c, w, h) => { fill(c, 0, 0, w, h, '#d8232a'); for (const f of [.33, .66]) { fill(c, w * f - .015, .05, .03, h - .1, '#f3f1ec'); fill(c, .05, h * f - .015, w - .1, .03, '#f3f1ec') } }, 120); sign('다이소', 26.62, .56, '#d8232a') }
  put(33.3, 43, 1.06, .1, y - .19, y + .15, '#e0a52c'); put(34.7, 39.7, 1.12, .1, y - .26, y + .24, '#3b3d3f'); sign('e', 39.32, 1.05, '#f2b233', 1.2); sign('mart', 38.32, .74, '#f4f5f2', 1.2); sign('everyday', 36, .62, '#f2b233', 1.2)
  // 처마 밑 등: 하얀 판이 끝에서 끝까지 줄지어 있다. 처마 띠에는 거푸집 구멍 자국이 두 줄
  for (let t = -3.8; t < 50; t += 1.7) { put(t, t + .42, .46, .42, porch - 1.4, porch - 1.36, '#c9ccca'); fronts.under(face(t + .39, .28), face(t + .03, .28), porch - 1.405, [N[0] * .36, N[1] * .36], (c, w, h) => fill(c, 0, 0, w, h, '#fffef4')) }
  for (let t = -4; t < 50.5; t += 1.2) for (const y of [.28, 1.07]) put(t - .018, t + .018, 1.006 + t * .0008, .02, porch - y - .018, porch - y + .018, '#a49e92')
  // 앞바닥 둥근 맨홀 뚜껑
  for (const [t, o, r] of [[4.6, 2.7, .34], [19.4, 3.4, .3], [27.6, 2.6, .34], [44.2, 2.9, .3]]) { const [x, z] = face(t, o), y = ground([x, z]); b.add(new THREE.CylinderGeometry(r, r, .05, 24).translate(x, y - .008, z), '#6b6964'); b.add(new THREE.CylinderGeometry(r * .8, r * .8, .052, 20).translate(x, y - .006, z), '#7d7a74') }
  { const [x, z] = face(65.4, .55); b.box(.42, 2, .24, x, porch - .6, z, '#a3a9aa', yaw) }
  // 남서쪽 비스듬한 면의 둥근 초록 간판
  { const n: Point = [.722, .692], at = (out: number): Point => [-312.8 + n[0] * out, 415.2 + n[1] * out], disc = (r: number, out: number, color: string) => { const [x, z] = at(out); b.add(new THREE.CylinderGeometry(r, r, .08, 36).rotateX(Math.PI / 2).rotateY(Math.atan2(n[0], n[1])).translate(x, porch - .85, z), color) }; disc(.76, .06, '#eef1ec'); disc(.72, .1, '#1f6b4d')
    // 가운데 사람 무늬는 둥근 판 안에 드는 네모에 그린다
    const side = (e: number): Point => { const [x, z] = at(.145); return [x + e * .5 * n[1], z - e * .5 * n[0]] }; fronts.add(side(-1), side(1), porch - 1.35, porch - .35, 200, (c, w, h) => { const W = '#eef1ec', G = '#1f6b4d', x = w / 2; fill(c, 0, 0, w, h, G); c.lineCap = 'round'
      for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { c.strokeStyle = W; c.lineWidth = .036; c.beginPath(); c.moveTo(x + e * (.06 + i * .02), .24 + i * .012); c.bezierCurveTo(x + e * (.2 + i * .07), .3 + i * .03, x + e * (.07 + i * .075), .56, x + e * (.15 + i * .08), .9 - i * .07); c.stroke() }
      dot(c, x, .37, .105, W, .13); fill(c, x - .075, .46, .15, .34, W); for (const e of [-1, 1]) dot(c, x + e * .04, .35, .013, G); fill(c, x - .025, .43, .05, .012, G); fill(c, x - .1, .2, .2, .045, W); for (const [u, r] of [[-.075, .03], [0, .042], [.075, .03]]) { c.fillStyle = W; c.beginPath(); c.moveTo(x + u - .035, .205); c.lineTo(x + u, .2 - r * 2.2); c.lineTo(x + u + .035, .205); c.fill() } }) }
  return [...signs, ...fronts.finish()]
}

/** 앞길: 앉은 금빛 동상과 나무 바닥, 가게 앞 진열대, 자전거길 표지 */
export function humanArcade(k: Kit) {
  const put = (t: number, o: number, w: number, h: number, d: number, up: number, color: string, spin = 0) => { const [x, z] = face(t, o), [gx, gz] = face(t, Math.max(o, 2)); k.b.box(w, h, d, x, k.y(gx, gz) + up + h / 2, z, color, yaw + spin) }
  // 강경대 열사 동상 자리. 사진마다 의자가 가로수와 한 줄이고 나무 하나가 바로 뒤에 서 있어, 나무 줄(o 5)에 맞춘다
  { const [x, z] = face(38.5, 5.1); kangSeat(k, x, z, Math.max(...[34.9, 36.9, 38.9].flatMap(t => [4.1, 5.1, 6.1].map(o => k.y(...face(t, o))))) + .01, yaw + Math.PI) }
  // 가게 앞에 내놓은 것: 과일 진열대, 쌀과 휴지 더미, 장바구니 수레, 상자 수레, 빈 깔판
  const pallet = (t: number, n: number, color: string, w = 1.1) => { for (let i = 0; i < n; i++) { put(t, .8, w, .035, .95, i * .145 + .1, color); for (const e of [-.42, 0, .42]) put(t + e * w, .8, .1, .1, .95, i * .145, color) } }
  const pile = (t: number, w: number, d: number, rows: number, each: number, high: number, tones: string[], up = .14) => { for (let i = 0; i < rows; i++) for (let j = 0; j < each; j++) put(t + ((j + .5) / each - .5) * w, .8 + (i * 7 + j * 3) % 3 * .02, w / each - .02, high - .015, d, up + i * high, tones[(i * 5 + j * 3) % tones.length]) }
  const bags = ['#5b4a78', '#6a5688', '#9ab544', '#8fae3a', '#a8bf55', '#d2542e', '#cf4a2a', '#3f8f93', '#58a3a4']
  for (let i = 0; i < 3; i++) { const t = 36.55 - i * 1.08; put(t, .75, 1.02, .04, .8, .62, '#c9ccca'); for (const [e, o] of [[-.46, .4], [.46, .4], [-.46, 1.1], [.46, 1.1]]) put(t + e, o, .035, .62, .035, 0, '#a9aeae'); for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) { const tone = bags[i * 3 + 2 - x]; put(t - .33 + x * .33, .57 + z * .36, .3, .12, .33, .66, tone, .08 * (z ? 1 : -1)); put(t - .33 + x * .33, .6 + z * .3, .27, .1, .28, .78 - z * .02, tone, -.12); put(t - .33 + x * .33, .6 + z * .3, .13, .012, .15, .88 - z * .02, '#f0eee4', -.12) } }
  pallet(33.1, 1, '#8e2826'); pile(33.1, 1.05, .85, 3, 3, .13, ['#d8cf8a', '#c9d2b0', '#e2dcc4']); pallet(31.9, 1, '#8e2826'); pile(31.9, 1.05, .85, 3, 2, .14, ['#5f8a5a', '#cfd8d4', '#7fa07a'])
  pallet(30.7, 1, '#8e2826'); pile(30.7, 1.05, .85, 4, 2, .2, ['#c9a06a', '#b98f5a', '#d3b07c']); pallet(29.4, 1, '#8e2826', 1.3); pile(29.4, 1.25, .85, 3, 3, .37, ['#e6e4ea', '#6a5aa0', '#d9d6e6', '#efeef2'])
  pile(40.2, .78, .7, 1, 1, .75, ['#a86f42'], 0); pile(39.75, .1, .1, 1, 1, .1, ['#a86f42'], 0)
  for (let i = 0; i < 6; i++) { const t = 46.6 - i * .3; for (const [y0, w] of [[.42, .5], [.72, .56], [.98, .6]]) for (const e of [-.5, .5]) put(t, .85 + e * w, .85, .025, .025, y0, '#8d9396'); put(t - .4, .85, .03, .6, .55, .42, '#a3a9ab'); put(t + .42, .85, .04, .04, .6, 1, i % 2 ? '#d9a92e' : '#6d7577'); for (const e of [-.24, .24]) { put(t, .85 + e, .7, .03, .03, .14, '#7d8386'); put(t - .3, .85 + e, .08, .1, .05, .02, '#2c2e30') } }
  for (let i = 0; i < 5; i++) { const t = 49.5 + i * 1.02, tall = 3 + i * 3 % 2; put(t, .8, .98, .06, .72, .1, '#3f7a56'); for (const e of [-.47, .47]) for (const o of [.46, 1.14]) put(t + e, o, .035, 1.65, .035, 0, '#5b7f6c'); for (const y of [.75, 1.4]) put(t, 1.15, .95, .03, .03, y, '#5b7f6c'); pile(t, .88, .62, tall, 3, .36, ['#b08a5f', '#a57f55', '#c09a6c', '#99744c', '#b9935f'], .16) }
  pallet(17.8, 6, '#8a2a27', 1.25); pallet(19.5, 3, '#8a2a27', 1.25); pallet(21, 1, '#8f9a34', 1.25)
  for (const [t0, t1] of [[28.7, 37.1], [39.8, 41.9], [44.5, 47.1], [49, 54.1], [16, 21.7]]) { const [x, z] = face((t0 + t1) / 2, .75), y = k.y(...face((t0 + t1) / 2, 2)); k.solid(x, z, t1 - t0, .9, yaw, y + .8, y - .2) }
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
export const ARCADE_LINES = Array.from({ length: 11 }, (_, i) => ({ p: [face(-2 + i * 5.6, .2), face(-4.4 + i * 5.6, 4.1)] as Point[], w: 1.9, tone: '#75736f' })).concat([{ p: [face(-6.5, 4.7), face(6, 4.7), face(18, 4.3)], w: .1, tone: '#6b6965' }]) // 끝은 나무 쪽 가는 배수로
