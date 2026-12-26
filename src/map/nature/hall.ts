import * as THREE from 'three'
import type { Point } from '../campus'
import { slab } from '../works'
import { hang, printed } from '../hang'
import type { Kit } from '../yards'
import type { Built, Tools } from './buildings'
import { nearby } from './near'

/**
 * 자연캠퍼스 학생회관. 최근 거리뷰 열 자리의 카메라를 함께 풀어 쟀다(높이 30cm, 가로 50cm 안팎).
 * 어림: 뒷벽 유리문 안쪽, 북쪽 바깥 계단의 단과 난간, 오토바이 자리 이름판의 뒷글자
 */
const P0: Point = [-9.8, -202.6], P1: Point = [-.4, -188.4], P3: Point = [34.4, -212], P4: Point = [25.6, -225.6]
const S0: Point = [28.6, -193.8], S1: Point = [52.4, -209.2], E1: Point = [40, -229.4], N0: Point = [37.6, -230.4], N1: Point = [31, -226.2]
const BACK: Point[] = [P0, P4, P3, P1], FRONT: Point[] = [N1, N0, E1, S1, S0, [22, -203.2], P3, [31, -217.2]]
/** 안마당 바닥 높이를 재는 자리. 층 높이는 모두 여기서 센다 */
const FLOOR_AT: Point = [24, -197]

/** 벽 하나의 좌표: m은 a에서 c쪽으로, out은 바깥으로 */
const side = (a: Point, c: Point) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]]; return { d, u, n, yaw: -Math.atan2(u[1], u[0]), at: (m: number, out = 0): Point => [a[0] + u[0] * m + n[0] * out, a[1] + u[1] * m + n[1] * out] } }
type Side = ReturnType<typeof side>
/** 아래층은 위층보다 이만큼 안으로 들어가 있다 */
const RECESS = .9
/** 윤곽을 안으로 들인다. 꼭짓점마다 두 변을 옮겨 다시 만나게 한다 */
function inset(ring: Point[], d: number): Point[] {
  const area = ring.reduce((sum, [x, z], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + x * q - p * z }, 0), s = area > 0 ? d : -d
  return ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], one = side(a, p), two = side(p, c), turn = one.u[0] * two.u[1] - one.u[1] * two.u[0]
    if (Math.abs(turn) < .05) return [p[0] + one.n[0] * s, p[1] + one.n[1] * s]
    const t = Math.tan(Math.asin(Math.max(-1, Math.min(1, turn))) / 2); return [p[0] + (one.n[0] - one.u[0] * t) * s, p[1] + (one.n[1] - one.u[1] * t) * s]
  })
}

const CONCRETE = '#9fa397', EDGE = '#8f9388', DARK = '#33423f', FRAME = '#b9beb9', GLASS = 'glass#58c2b4'

export function hall({ b, group, solids, foot, wall, roof, plant, no }: Tools): Built {
  const F = foot(FLOOR_AT), over = F + 2.6, top = over + 13.6, deck = F + 2.9, brow = F + 7.4, base = F - 3.4, { fine, close } = nearby(group, [22, -208], F + 5)
  const put = (s: Side, m: number, wide: number, y0: number, y1: number, deep: number, tone: string, out = 0) => { const [x, z] = s.at(m, out); b.box(wide, y1 - y0, deep, x, (y0 + y1) / 2, z, tone, s.yaw) }
  const trim = (s: Side, m: number, wide: number, y0: number, y1: number, deep: number, tone: string, out = 0) => { const [x, z] = s.at(m, out); fine.box(wide, y1 - y0, deep, x, (y0 + y1) / 2, z, tone, s.yaw) }
  /** 창 하나: 틀 판 위에 유리를 칸칸이 올린다. bar는 위쪽 가로 살의 자리(0이면 없음) */
  const pane = (s: Side, m0: number, m1: number, y0: number, y1: number, out: number, cells = 2, bar = 0, tone = GLASS, frame = FRAME) => {
    if (y1 - y0 < .4) return
    const c = (m0 + m1) / 2, w = (m1 - m0) / cells; put(s, c, m1 - m0, y0, y1, .1, tone, out)
    for (let i = 0; i <= cells; i++) trim(s, m0 + i * w, i % cells ? .06 : .09, y0, y1, .06, frame, out + .06); for (const h of bar ? [y0, y1 - bar, y1] : [y0, y1]) trim(s, c, m1 - m0 + .09, h - .04, h + .04, .06, frame, out + .06)
  }

  // 본채: 회색 아래층 위로 베이지 네 층이 내밀었다. 양 끝 벽에는 창이 없다
  const low = inset(BACK, RECESS); wall([low], base, over, 'greycon', { down: true }); b.volume(BACK, over - .1, over + .02, EDGE)
  wall([BACK], over, top, 'beige', { only: i => i % 2 === 0 }); wall([BACK], over, top, 'cream2', { only: i => i % 2 === 1 }); roof([BACK], top, '#8f938c', '#c2b79c', .22)
  const loft: Point[] = [[4, -211], [14.4, -217.6], [18.2, -211.8], [7.8, -205.2]]; wall([loft], top, top + 2, 'cream2'); roof([loft], top + 2, '#b9b5aa', '#c9bfa6', .2); plant([[[18, -213.6], [28, -220], [31, -215], [21, -208.6]]], top)

  // 앞벽: 두 칸씩 붙은 작은 창과 식당 들머리
  const front = side(P1, P3), under = side(low[3], low[2]); for (let i = 0; i < 6; i++) for (const o of [0, 1.45]) pane(under, .7 + i * 2.95 + o, 1.95 + i * 2.95 + o, F + .75, F + 1.95, .03, 2)
  for (const m of [19.4, 23.8]) { pane(under, m - 1.7, m + 1.7, F - .1, F + 2.15, .05, 4, .5, DARK, '#a8adab'); put(under, m - 1.1, .6, F + .7, F + 1.7, .03, '#eceae2', .12); trim(under, m, 1.5, F + 1.76, F + 2.04, .05, m > 22 ? '#c9493c' : '#3f7fb5', .13) }
  put(under, 21.8, 9.4, F - .1, F + 2.2, .04, '#4b534f', .03) // 처마 밑은 그늘진 짙은 들머리
  put(front, 21.8, 9.8, F + 2.3, F + 2.62, 3.2, '#9a9e97', 1.1); put(front, 21.8, 9.6, F + 2.2, F + 2.3, 3, '#3f4542', 1.1); for (const m of [17.2, 26.3]) put(front, m, .18, F - .3, F + 2.3, .18, '#8f9591', 2.4); no(under.at(23.8, .18), F + 1.9, under.n[0], under.n[1], '#ffffff', .28, '우편취급국')

  // 서쪽 옆벽: 좁은 창 둘, 다리 밑 창, 유리 들머리
  const west = side(P0, P1), inner = side(low[0], low[3])
  for (const m of [6.3, 7.3]) pane(inner, m, m + .85, F + .95, F + 2.2, .03, 1, .4, DARK); pane(west, 7, 9.2, over + .85, over + 2, .03, 2, .35)
  { const g = foot(inner.at(8.6, 1)) - .2, h = F + .72, depth = 1.6
    for (const [m, o, wide, yaw] of [[8.6, depth, 5.2, 0], [6, depth / 2, depth, 1], [11.2, depth / 2, depth, 1]]) { const [x, z] = inner.at(m, o), turn = inner.yaw + yaw * Math.PI / 2; b.box(wide, h - g, .06, x, (g + h) / 2, z, '#83aca2', turn); for (const e of [-.5, -.17, .17, .5]) { const [px, pz] = [x + Math.cos(turn) * e * wide, z - Math.sin(turn) * e * wide]; b.box(.07, h - g, .1, px, (g + h) / 2, pz, FRAME, turn) } b.box(wide, .08, .1, x, h - .5, z, FRAME, turn); b.box(wide, .3, .12, x, g + .15, z, '#a9aaa2', turn) }
    put(inner, 8.6, 5.6, h, h + .1, depth + .5, '#b9d3cd', depth / 2); /* 밑은 콘크리트 벽이고 그 위로만 유리. 북쪽 칸은 어둡고 위에 흰 차양 */ put(inner, 8.6, 5.3, g - .3, g + .85, .1, '#a3a69e', depth + .03); for (const m of [5.98, 11.22]) put(inner, m, .1, g - .3, g + .85, depth, '#a3a69e', depth / 2); put(inner, 8.6, 5.4, g + .83, g + .91, .16, '#c3c6bf', depth + .04); put(inner, 7.2, 2.1, g + .91, h - .32, .07, '#27312f', depth + .02); for (const o of [6.15, 6.9, 7.6, 8.25]) put(inner, o, .07, g + .91, h - .32, .1, '#c9cdc9', depth + .04); put(inner, 7.2, 2.4, h - .32, h - .24, .7, '#d9dcd8', depth + .35); solids.push({ ring: [inner.at(6), inner.at(6, depth), inner.at(11.2, depth), inner.at(11.2)], top: h }) }
  { // 오토바이 자리: 벽 쪽이 둥글게 말린 풀빛 지붕이 길 쪽으로 뻗는다. 뒤 벽에는 쇠창살 낀 반지하 창. 지하로 내려가는 계단은 없다(2025년 거리뷰 네 자리)
    const long = 5.6, g0 = foot(inner.at(.4, 1.6)), g1 = foot(inner.at(long - .4, 1.6)), tilt = Math.atan2(g1 - g0, long), mid = (g0 + g1) / 2, line: [number, number][] = [[.12, 1.25], [.14, 1.55], [.26, 1.82], [.48, 2.02], [.8, 2.13], [2.15, 2.3]], foots: [number, number][] = [[.12, 1.25], [.2, .92], [.42, .6], [.8, .34], [1.3, .16], [1.8, .02]]
    const strip = (m: number, wide: number, [o0, h0]: [number, number], [o1, h1]: [number, number], thick: number, tone: string, to: typeof b, up = 0) => { const [x, z] = inner.at(m, (o0 + o1) / 2); to.add(new THREE.BoxGeometry(wide, thick, Math.hypot(o1 - o0, h1 - h0) + .02).rotateX(-Math.atan2(h1 - h0, o1 - o0)).rotateZ(tilt).rotateY(inner.yaw).translate(x, mid + (m - long / 2) * Math.tan(tilt) + (h0 + h1) / 2 + up, z), tone) }
    for (let i = 1; i < line.length; i++) { strip(long / 2, long, line[i - 1], line[i], .04, i === line.length - 1 ? '#a8ab84' : '#4f9c86', b); for (let j = 0; j <= 4; j++) strip(j * long / 4, .06, line[i - 1], line[i], .06, '#5c5a4d', fine, -.03) }
    for (const m of [0, long]) for (let i = 1; i < foots.length; i++) strip(m, .07, foots[i - 1], foots[i], .07, '#4d504b', b)
    for (const [m0, m1] of [[.9, 2.6], [3.3, 5]]) { const g = foot(inner.at((m0 + m1) / 2, .6)); pane(inner, m0, m1, g + .28, g + 1.3, .03, 2, 0, '#5b6f69', '#d9dcd8'); for (let m = m0 + .1; m < m1; m += .14) trim(inner, m, .025, g + .26, g + 1.32, .025, '#e2e4e0', .14); put(inner, (m0 + m1) / 2, m1 - m0 + .1, g + .76, g + .8, .03, '#e2e4e0', .15) }
    { const [a, c] = [inner.at(.2, .2), inner.at(long, .2)]; b.add(slab(a, c, .4, [g0 - .4, g1 - .4], [g0 + .16, g1 + .16]), '#a9aaa2') } put(inner, 3.3, 2.7, mid + 1.62, mid + 1.94, .04, '#27407c', .62); no(inner.at(3.3, .66), mid + 1.78, inner.n[0], inner.n[1], '#f0f3f6', .22, '명지대학교 오토바이'); solids.push({ ring: [inner.at(0), inner.at(0, .4), inner.at(long, .4), inner.at(long)], top: mid + 1.2 }) }
  { // 앞벽 서쪽 끝: 쇠그물 덮은 채광 구덩이와 층층이 놓인 벽돌 화단
    for (let i = 0; i < 5; i++) { const m = .9 + i * 1.65, g = Math.max(foot(under.at(m - .8, 1.2)), foot(under.at(m + .8, 1.2))); put(under, m, 1.55, g - 1, g + .32, .8, '#8b8780', .45); put(under, m, 1.4, g + .32, g + .34, .66, '#4a4038', .45); for (const o of [.09, .82]) trim(under, m, 1.62, g + .3, g + .4, .07, '#d3d2ca', o); trim(under, m - .8, .07, g + .3, g + .4, .8, '#d3d2ca', .45)
      put(under, m, 1.6, g - 1, g + .2, .12, '#b7b4aa', 2.25); put(under, m, 1.6, g - 1, g + .16, 1.3, '#6a5642', 1.55); solids.push({ ring: [under.at(m - .82), under.at(m - .82, 2.3), under.at(m + .82, 2.3), under.at(m + .82)], top: g + .8 }) } }

  // 뒷벽: 창 두 줄과 칸마다 내려오는 짙은 홈통, 파란 차양 유리 현관
  const back = side(P4, P0), rear = side(low[1], low[0]), soil = (m: number) => { const [x, z] = rear.at(m, 1); return foot([x, z]) }
  for (const [m0, m1] of [[1, 2.8], [3.2, 4.4], [5.5, 7], [7.7, 8.9], [10.1, 11.3], [12.1, 13.1], [19.5, 20.4], [21.1, 21.9], [23.7, 25.1], [25.9, 27.2], [28.3, 30.4], [33, 34.2], [34.9, 36.2], [37.6, 38.8], [39.4, 40.4]]) { const a = m0 - RECESS, c = m1 - RECESS; pane(rear, a, c, F + .75, F + 2.2, .03, 2, .4)
    const y = Math.max(soil(a), soil(c)) + .2; if (F - .6 - y > .5) { pane(rear, a, c, Math.max(y, F - 2.2), F - .6, .03, 2, .35, '#74857f'); if (m0 > 7 && m0 < 26) for (let q = a + .12; q < c; q += .16) trim(rear, q, .025, Math.max(y, F - 2.2), F - .62, .03, '#d9dbd7', .14) } }
  for (let i = 0; i <= 9; i++) { const m = Math.max(.25, Math.min(back.d - .25, i * back.d / 9)); put(back, m, .13, over + .1, top, .13, '#6a625a', .08); put(rear, Math.max(.2, Math.min(rear.d - .2, m - RECESS)), .13, soil(m) - .2, over, .13, '#6a625a', .08) }
  // 창 밑을 따라가는 흰 관, 덧칠한 자리, 계단 옆 실외기와 파란 통 둘
  put(rear, 7.4, 12.6, F + .42, F + .5, .08, '#c3c7c2', .1); for (const m of [1.3, 13.6]) put(rear, m, .08, F - .9, F + .5, .08, '#c3c7c2', .1); put(rear, 11.2, 1.7, F - .5, F + .4, .03, '#aec4b1', .02)
  { const y = soil(1.7); put(rear, 1.7, .95, y + .08, y + 1.5, .42, '#dcddd6', .85); trim(rear, 1.7, .8, y + .2, y + 1.38, .03, '#4b5255', 1.07); for (let h = .32; h < 1.36; h += .13) trim(rear, 1.7, .8, y + h, y + h + .025, .03, '#b9bdb8', 1.09); solids.push({ ring: [rear.at(1.2, .6), rear.at(1.2, 1.1), rear.at(2.2, 1.1), rear.at(2.2, .6)], top: y + 1.5 }) }
  for (const [x, z] of [[32.7, -228.5], [33.4, -229]] as Point[]) { const y = foot([x, z]); b.add(new THREE.CylinderGeometry(.29, .27, .82, 14).translate(x, y + .41, z), '#2f4a80'); b.add(new THREE.CylinderGeometry(.31, .31, .07, 14).translate(x, y + .86, z), '#8a4038'); solids.push({ ring: [[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]], top: y + .9 }) }
  put(back, 10.4, .5, over + .3, top - .6, .45, '#c5cbcd', .28); put(back, 10.4, .7, over - .7, over + .3, .7, '#b9c0c2', .1)
  { const m = 15.8 - RECESS, y = soil(m), f = y + .45; put(rear, m, 3.4, y - .3, f, 1.5, '#a89a8c', .75); put(rear, m, 3.2, f, f + 2.5, 1.1, 'glass#57777a', .55); for (const o of [-1.6, -.8, 0, .8, 1.6]) put(rear, m + o, .07, f, f + 2.5, 1.16, '#aeb6b8', .56); put(rear, m, 3.2, f + 2, f + 2.08, 1.18, '#aeb6b8', .56); { // 둥글게 휜 그을린 빛 차양: 흰 살 다섯, 양 끝은 파란 옆판
      const arc: [number, number][] = [[.05, 3.1], [.6, 3.06], [1.15, 2.95], [1.65, 2.77], [2.05, 2.52]], bow = (at: number, wide: number, i: number, thick: number, tone: string, to: typeof b) => { const [[o0, h0], [o1, h1]] = [arc[i - 1], arc[i]], [x, z] = rear.at(at, (o0 + o1) / 2); to.add(new THREE.BoxGeometry(wide, thick, Math.hypot(o1 - o0, h1 - h0) + .03).rotateX(-Math.atan2(h1 - h0, o1 - o0)).rotateY(rear.yaw).translate(x, f + (h0 + h1) / 2, z), tone) }
      for (let i = 1; i < arc.length; i++) { bow(m, 4.3, i, .04, '#5a626b', b); for (let j = 0; j < 5; j++) bow(m - 2.12 + j * 1.06, .07, i, .09, '#e6e8e6', b) } put(rear, m, 4.36, f + 2.46, f + 2.56, .08, '#e6e8e6', 2.05); for (const e of [-2.16, 2.16]) { put(rear, m + e, .04, f + 2.5, f + 2.95, 1.2, '#2f4f94', .62); put(rear, m + e, .08, y, f + 2.5, .08, '#b4b7b6', 1.95) } } solids.push({ ring: [rear.at(m - 1.7), rear.at(m - 1.7, 1.5), rear.at(m + 1.7, 1.5), rear.at(m + 1.7)], top: f + 2.8 }) }

  // 앞채: 창이 드문 콘크리트 덩어리가 유리 아래층 위로 내밀었다
  const cell = inset(FRONT, RECESS); wall([cell], base, deck, 'hallbase', { down: true }); b.volume(FRONT, deck - .12, deck + .02, EDGE); wall([FRONT], deck, brow, 'greycon'); roof([FRONT], brow, '#eceeea', '#cfd2cd', .14)
  const s = side(S0, S1), shop = side(cell[4], cell[3]); for (const [m0, m1] of [[8, 9.7], [10.2, 11.7], [17.5, 18.8], [19.6, 20.9], [24, 25.2]]) pane(s, m0, m1, F + 4, F + 5.85, .03, 2, .45)
  for (const [m0, m1] of [[11.5, 14.3], [14.9, 18.7], [19.3, 23], [23.9, 27.3]]) pane(shop, m0 - RECESS, m1 - RECESS, F + .1, F + 2.35, .03, m1 - m0 > 3 ? 4 : 3, .45, 'glass#54696a', '#9aa09c')
  // 전광판과 내걸린 현수막
  const on = (m: number, w: number, y0: number, y1: number, deep: number, tone: string, out = 0) => put(s, m, w, F + y0, F + y1, deep, tone, out), word = (m: number, y: number, out: number, tone: string, size: number, text: string) => no(s.at(m, out), F + y, s.n[0], s.n[1], tone, size, text)
  on(3.65, 5.3, 3.75, 5.95, .4, '#17191b', .22); on(3.65, 4.9, 3.95, 5.75, .42, '#25292c', .24); word(3.65, 5.25, .48, '#e8ecee', .42, '명지대 학생회관'); for (const [i, w] of [1.2, 1.5, 1.4].entries()) { on(2.1 + i * 1.6, w, 4.35, 4.75, .02, '#cfd6d8', .46); on(2.1 + i * 1.6, w - .1, 4.4, 4.7, .02, '#25292c', .475) }
  { const p = s.at(12.1, .12), q = s.at(17, .12), turned = s.n[0] * (p[1] - q[1]) + s.n[1] * (q[0] - p[0]) < 0, [a, c] = turned ? [q, p] : [p, q]; group.add(...printed([hang(b, 'jobs', [a[0], F + 7.35, a[1]], [c[0], F + 7.35, c[1]], 4.6, { bow: .03, to: false })])) }
  // 햄버거 가게: 세로 널판에 검은 간판, 붉은 글씨
  on(3.4, 6.4, -.9, 2.35, .5, '#6b4a33', -.2); for (let i = 0; i < 11; i++) on(.5 + i * .58, .5, 1.95, 2.55 + i % 3 * .1, .1, i % 2 ? '#8a623f' : '#75512f', .1); on(.85, .8, -.8, 2.2, .1, '#1d1b1a', .12); on(3.6, 4, 1.85, 2.45, .1, '#1e1d1b', .16); on(2.6, 2.2, .35, 1.6, .06, '#23211f', .09); on(2.6, 1.7, .5, 1.2, .04, '#d9a24a', .13); on(5.1, 2.6, .1, 1.7, .06, '#c9cdc9', .08); on(5.1, 2.4, .2, 1.6, .06, 'glass#6b7f7c', .1)
  for (const [i, c] of ['C', 'a', 'f', 'é'].entries()) word(.85, 1.8 - i * .68, .2, '#f2efe6', .6, c); word(3.6, 2.15, .24, '#e6d04a', .56, 'Burger 307'); word(4.6, 1.15, .18, '#d8232e', .8, 'Burger'); word(5.5, .55, .18, '#d8232e', .72, 'Burger'); word(2.6, 1.4, .16, '#e6d04a', .22, 'Burger 307')

  // 동쪽 들머리: 다섯 짝 유리문, 비탈 유리로 두른 지하 계단, 큰 창과 반지하 창
  const east = side(S1, E1), door = side(cell[3], cell[2]); for (const [m0, m1] of [[3.8, 5.7], [12.6, 15.2], [18, 19.2]]) pane(east, m0, m1, F + 4.1, F + 5.85, .03, m1 - m0 > 2 ? 4 : 2, .45)
  pane(door, .3, 5, F, F + 2.5, .04, 5, .5, 'glass#5b6f6c', '#a3a8a3'); pane(door, 11.8, 15.2, F + .1, F + 2.6, .04, 4, .9, 'glass#556865', '#a3a8a3'); pane(door, 16.2, 20.9, F + .1, F + 2.6, .04, 5, .5, '#a9bfc0', '#a3a8a3'); for (const h of [.42, .58, .74]) trim(door, 18.55, 4.6, F + h, F + h + .05, .03, '#8b9190', .13); put(door, 18.55, 4.6, F + .5, F + .54, .03, '#b8655a', .15)
  for (const [m0, m1] of [[14, 15.7], [16.5, 18.5], [18.9, 21]]) { const [x, z] = door.at((m0 + m1) / 2, .8); pane(door, m0, m1, Math.max(F - 1.75, foot([x, z]) + .12), F - .35, .04, 2, 0, '#74857f') }
  { const m0 = 7.2, m1 = 12.4, mid = (m0 + m1) / 2, wide = m1 - m0, g = foot(door.at(mid, 2.4)) - .4, sill = F - 1; put(door, mid, wide, g, sill, 2, '#8b8b80', 1); put(door, mid, wide - .1, sill, F + .75, 1.9, '#5f756d', 1); for (let i = 0; i <= 6; i++) put(door, m0 + .05 + i * (wide - .1) / 6, .08, sill, F + .75, .08, FRAME, 1.98); for (const h of [sill, F + .3, F + .72]) put(door, mid, wide, h - .04, h + .04, .08, FRAME, 1.99); for (const o of [.7, 1.4, 1.98]) put(door, m1 - .02, .08, sill, F + .75, .08, FRAME, o)
    { const [x, z] = door.at(mid - .5, 1.1); b.add(new THREE.BoxGeometry(wide + 1.4, .08, 2.5).rotateX(.1).rotateY(door.yaw).translate(x, F + .9, z), '#aebdb8') } solids.push({ ring: [door.at(m0), door.at(m0, 2), door.at(m1, 2), door.at(m1)], top: F + .9 }) }

  // 북쪽: 가로살 비치는 큰 유리와 반지하 창
  const north = side(N0, N1), lower = side(cell[1], cell[0]); for (const [m0, m1] of [[3.8, 4.8], [5.9, 6.8]]) pane(north, m0, m1, F + 4.1, F + 5.8, .03, 2, .4); pane(lower, .5, 4.9, F + .1, F + 2.6, .04, 4, .5, '#a9c4c8', '#a3a8a3'); pane(lower, 5.3, 6.4, F + .1, F + 2.6, .04, 2, .5, '#a9c4c8', '#a3a8a3'); for (const h of [.42, .58, .74]) trim(lower, 2.7, 4.3, F + h, F + h + .05, .03, h > .7 ? '#3f8a63' : '#c9695c', .13)
  for (const [m0, m1] of [[1.6, 3.6], [4.3, 5.7]]) { const [x, z] = lower.at((m0 + m1) / 2, .8); pane(lower, m0, m1, Math.max(F - 1.8, foot([x, z]) + .1), F - .35, .04, 2, 0, '#74857f') }
  // 앞채와 본채 사이 틈을 메운 바깥 계단: 층마다 난간벽이 참에서 평평하다가 본채 쪽으로 비스듬히 오르고, 그 사이는 쇠창살
  { const st = side([31.1, -226.3], [25.9, -225.9]), run = st.d, turn = 2, g = foot(st.at(run / 2, .8)), band = (y: number, rise: number, h: number, out: number) => { put(st, turn / 2, turn + .1, y, y + h, .2, CONCRETE, out); const [x, z] = st.at((turn + run) / 2, out), wide = run - turn; b.add(new THREE.BoxGeometry(Math.hypot(wide, rise) + .1, h * .97, .2).rotateZ(Math.atan2(rise, wide)).rotateY(st.yaw).translate(x, y + (rise + h) / 2, z), CONCRETE) }
    put(st, run / 2, run, g - .5, brow, .2, '#545a54', -2.4); for (const m of [.1, run - .1]) put(st, m, .2, g - .5, brow, 2.4, '#7d8279', -1.2)
    for (const [y, rise] of [[deck - .75, 1.6], [deck + 2.2, 1.6]]) { band(y, rise, 1.1, .35); put(st, turn / 2, turn, y - .02, y + .14, 2.6, '#8f9388', -.9); const [x, z] = st.at((turn + run) / 2, -.6), wide = run - turn; b.add(new THREE.BoxGeometry(Math.hypot(wide, rise), .16, 1.9).rotateZ(Math.atan2(rise, wide)).rotateY(st.yaw).translate(x, y + rise / 2 + .1, z), '#8f9388') }
    band(g - .1, 1.7, 1, .3); for (let m = turn + .12; m < run; m += .2) { const f = (m - turn) / (run - turn); trim(st, m, .05, g + .8 + f * 1.7, deck - .7 + f * 1.6, .05, '#a39d94', .3) }
    // 흰 창고와 문, 앞의 낮은 돌단
    put(st, .95, 1.8, g - .3, deck - .75, 1.7, '#c4c3b2', -.4); put(st, .95, 2, deck - .78, deck - .68, 2, '#a5a698', -.4); put(st, 1.2, .85, g + .1, g + 2, .05, '#d2d1c2', .46); trim(st, .4, .35, g + 1.4, g + 1.65, .05, '#2b2f2d', .46)
    solids.push({ ring: [st.at(0, .45), st.at(run, .45), st.at(run, -2.4), st.at(0, -2.4)], top: brow }) }
  close(); solids.push({ ring: BACK, top }, { ring: FRONT, top: brow }); return { base, top: top + 2, roof: top }
}

/** 복지관 3층과 잇는 풀빛 둥근 지붕 다리. 흰 쇠기둥 둘이 학생회관 쪽을 받친다 */
export function skyway(k: Kit) {
  const west = side(P0, P1), a = west.at(8.4, -.1), c: Point = [-11.9, -191.8], F = k.y(...FLOOR_AT), y = F + 5.3, d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = -Math.atan2(c[1] - a[1], c[0] - a[0]), at = (m: number, o: number): Point => [a[0] + Math.cos(t) * m + Math.sin(t) * o, a[1] - Math.sin(t) * m + Math.cos(t) * o], half = 1.85, S = 8, steel = '#9da5a7'
  const beam = (m0: number, m1: number, o: number, y0: number, y1: number, tone: string, deep = .14) => { const [x, z] = at((m0 + m1) / 2, o); k.b.box(m1 - m0, y1 - y0, deep, x, (y0 + y1) / 2, z, tone, t) }
  beam(0, d, 0, y - .1, y + .04, '#6f7674', half * 2); for (const o of [-half, half]) { beam(0, d, o, y - .4, y + .05, steel, .16); beam(0, d, o, y + 1, y + 1.07, '#e2e5e3', .06) } for (let m = .5; m < d; m += 1.05) { const [x, z] = at(m, 0); k.b.box(.12, .22, half * 2, x, y - .22, z, '#7b8280', t) }
  const arc = (i: number): [number, number] => { const v = Math.PI * i / S; return [-Math.cos(v) * half, y + .3 + Math.sin(v) * 2.5] }
  for (let i = 0; i < S; i++) { const [o0, h0] = arc(i), [o1, h1] = arc(i + 1), len = Math.hypot(o1 - o0, h1 - h0), turn = -Math.atan2(h1 - h0, o1 - o0), [x, z] = at(d / 2, (o0 + o1) / 2); k.b.add(new THREE.BoxGeometry(d, .05, len + .02).rotateX(turn).rotateY(t).translate(x, (h0 + h1) / 2, z), i % 2 ? '#3aa389' : '#43ab91'); for (let j = 0; j <= 7; j++) { const [px, pz] = at(j * d / 7, (o0 + o1) / 2); k.b.add(new THREE.BoxGeometry(.07, .08, len + .03).rotateX(turn).rotateY(t).translate(px, (h0 + h1) / 2 + .03, pz), '#dfe6e2') } }
  const posts = [at(2.6, -1.5), at(2.6, 1.5)], g = Math.min(...posts.map(([x, z]) => k.y(x, z))); for (const [x, z] of posts) { k.b.add(new THREE.CylinderGeometry(.16, .16, y - .4 - g + .2, 12).translate(x, (y - .4 + g - .2) / 2, z), steel); k.solid(x, z, .5, .5, t, y, g - 1); k.b.box(.7, .5, .7, x, g + .1, z, '#a8a69c', t) }
  const [[x0, z0], [x1, z1]] = posts, wide = Math.hypot(x1 - x0, z1 - z0), yaw = -Math.atan2(z1 - z0, x1 - x0), mid = (g + y) / 2; k.b.box(wide, .26, .2, (x0 + x1) / 2, mid, (z0 + z1) / 2, steel, yaw)
  for (const [h0, h1] of [[g + .3, mid], [mid, y - .4]]) for (const e of [-1, 1]) k.b.add(new THREE.BoxGeometry(Math.hypot(wide, h1 - h0), .07, .07).rotateZ(e * Math.atan2(h1 - h0, wide)).rotateY(yaw).translate((x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2), steel)
}
