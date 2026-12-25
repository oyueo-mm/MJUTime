import * as THREE from 'three'
import type { Point } from '../campus'
import type { Built, Tools } from './buildings'
import type { Kit, Yard } from '../yards'
import { kerb, line, row, type Line, type Tree } from './draw'
import { boulders } from './eng'
import { net } from './net'
import { arc, side, type Side } from './side'

const CREAM = '#e9e6dc', TRIM = '#f2f0e8', frame = '#4a4f52', glass = '#56666c', PEACH = '#dc9a70'
// 디자인관: 북동쪽 끝에서 꺾인 흰 3층, 돌판을 붙인 작업동, 톱니 지붕 전시장
const N: Point[] = [[-78.2, 30.5], [-53.1, 63], [-48.9, 71.6], [-60, 71], [-64.7, 62.4], [-85.2, 35.9]], S: Point[] = [[-48.9, 71.6], [-88.4, 102.2], [-93.6, 95.6], [-66.2, 74.7], [-60, 66]], TOWER = arc(-64.6, 69.4, 6.2, 8, 308, 5)
const HALL: Point[] = [[-80.9, 66.7], [-118, 96.4], [-108.6, 108.1], [-71.4, 78.9]], SAW: Point[] = [[-102.8, 103], [-95.2, 112.9], [-111, 125.2], [-118.6, 115.3]], PORCH: Point[] = [[-88.6, 102.4], [-97.4, 109.2], [-103, 102.2], [-94, 95]], LEAN: Point[] = [[-114.2, 101.6], [-130.6, 114.4], [-126, 121], [-109.4, 108.2]]
// 건축관: 부채꼴 강당, 주황 상자, 모래색 5층, 발코니가 있는 흰 3층
const FAN: Point[] = [[-133, 113.6], [-126, 121], [-122, 127], [-126.8, 135.9], [-133, 138.4], [-140.6, 139], [-142.6, 131.4], [-147.4, 121]], BOX: Point[] = [[-138.7, 106.3], [-152.1, 117], [-148, 122.1], [-133.6, 113.2]], LINK: Point[] = [[-118.6, 115.3], [-111, 125.2], [-122, 130.4], [-126, 120.6]]
const SAND: Point[] = [[-160.1, 120.1], [-196.9, 147.9], [-189.8, 157.3], [-152.9, 129.6]], LONG: Point[] = [[-189.5, 180], [-144.7, 145.3], [-152.8, 135], [-181.5, 157.4], [-188, 171]], WEST: Point[] = [[-225, 139.2], [-197.6, 173.8], [-195.6, 172.4], [-189.5, 180], [-181.5, 162.1], [-194.8, 160.9], [-217, 133]], KNOB = arc(-189.6, 164.4, 6.4, 20, 320, 5), HALLWAY: Point[] = [[-144.7, 145.3], [-137, 139.4], [-143, 131.6], [-150.6, 137.6]]

/** 층마다 발코니를 두른 벽. floors는 발코니 바닥 높이, bay는 칸 너비 */
function gallery(t: Tools, s: Side, floors: number[], eave: number, bay: number, o: { m0?: number; m1?: number; deep?: number; ground?: number; flip?: boolean } = {}) {
  const { b } = t, m0 = o.m0 ?? 0, m1 = o.m1 ?? s.long, k = -(o.deep ?? 1.5), n = Math.max(1, Math.round((m1 - m0) / bay)), w = (m1 - m0) / n, on = (m: number, f: number) => m + w * (o.flip ? 1 - f : f)
  s.box(b, m0 - .1, m1 + .1, eave - .75, eave, k - .2, .1, TRIM); s.box(b, m0, m1, eave - .95, eave - .75, k + .9, 0, '#d5d2c7')
  for (const f of floors) {
    s.box(b, m0, m1, f - .5, f, k, .05, CREAM); for (const h of [.55, 1.05]) s.box(b, m0, m1, f + h, f + h + .07, k, k + .08, TRIM)
    for (let i = 0; i < n; i++) { const m = m0 + i * w; s.box(b, Math.max(m0, m - .75), Math.min(m1, m + .75), f, f + 1.1, k - .06, k + .1, CREAM); s.box(b, m - .07, m + .07, f, f + 2.5, k + .1, 0, CREAM); for (const v of [.4, .7]) s.box(b, m + w * v, m + w * v + .06, f, f + 1.05, k, k + .07, TRIM); s.window(b, on(m, .4), f + .95, w * .5, 1.35, { split: [.33, .66], frame, glass }); s.window(b, on(m, .82), f + .05, .8, 2.25, { rows: [.45], frame, glass }) }
    s.box(b, m1 - .1, m1 + .04, f, f + 1.1, k, 0, CREAM); s.box(b, m0 - .04, m0 + .1, f, f + 1.1, k, 0, CREAM)
  }
  if (o.ground !== undefined) for (let i = 0; i < n; i++) s.window(b, m0 + (i + .5) * w, o.ground, w * .7, 1.35, { split: [.25, .5, .75], rows: [.3], frame, glass })
}
/** 12동 디자인관과 12-1동 건축관. 바닥 0은 동쪽 마당(거리뷰에서 193.7) */
export function design(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, G = foot([-72.8, 123.1]), low = G - 5.8
  const block = (r: Point[], top: number, skin: 'stucco' | 'peach' | 'sandstone' | 'greystone', tone = '#eceeec', edge = TRIM, h = .4) => { wall([r], low, G + top, skin, { down: true }); roof([r], G + top, tone, edge, h); solids.push({ ring: r, top: G + top }) }
  // ── 디자인관 흰 날개 둘과 꺾이는 곳의 육각 탑
  const E = 10, ne = side(N[0], N[1], N[4], G), se = side(S[0], S[1], S[3], G), end = side(N[1], N[2], N[4], G), top = side(N[5], N[0], N[1], G), back = side(N[5], N[4], N[0], G)
  block(N, E, 'stucco', '#6fb68c'); block(S, E, 'stucco', '#63b086'); block(TOWER, 11.9, 'stucco', '#4c9a83')
  gallery(t, ne, [3.35, 6.55], E, 5, { m0: 1.2, ground: 1.45, flip: true }); gallery(t, se, [3.35, 6.55], E, 5, { m1: se.long - 7.4, ground: .95, flip: true })
  for (const h of [4.75, 7.95]) { se.window(b, se.long - 4.4, h, 3, 1.25, { split: [.5], frame, glass }); if (h > 6) top.window(b, 7, h, 2, 1.2, { split: [.5], frame, glass }) } se.window(b, se.long - 4.4, .95, 3.2, 1.4, { split: [.33, .66], frame, glass })
  for (let i = 0; i < 6; i++) for (const h of [3.7, 7.3]) back.window(b, 6.5 + i * 4.6, h, 3.6, h > 7 ? 1.7 : 1.9, { split: [.33, .66], frame, glass })
  // 북쪽 끝 바깥 계단: 층마다 난간벽
  for (const h of [3.4, 6.5]) { back.box(b, 0, 5, h - .3, h, -2.6, 0, CREAM); back.box(b, 0, 5, h, h + 1, -2.7, -2.55, CREAM); back.box(b, -.1, .1, h, h + 1, -2.6, 0, CREAM) } for (let i = 0; i < 9; i++) back.box(b, .5 + i * .45, .95 + i * .45, 3 + i * .34, 3.5 + i * .34, -2.5, -1.4, CREAM); back.box(b, 4.8, 5.1, 2, 9.6, -2.7, 0, CREAM)
  end.window(b, 4, .9, 3.4, 1.6, { split: [.25, .5, .75], rows: [.7], frame: '#c9cdca', glass }); for (const [i, j] of [[2, 3], [3, 4]] as const) { const q = side(TOWER[i], TOWER[j], TOWER[0], G); for (const h of [3.8, 7.6]) q.window(b, q.long / 2, h, i < 3 ? 3 : 2.4, i < 3 ? 2 : .5, { split: [.33, .66], frame, glass }) }
  // ── 회색 돌판 작업동
  { block(HALL, 9.5, 'greystone', '#f3f4f2', '#dfe1de', .35); const s = side(HALL[0], HALL[1], HALL[3], G), w = side(HALL[1], HALL[2], HALL[0], G), e = side(HALL[0], HALL[3], HALL[1], G); for (let i = 0; i < 12; i++) for (const h of [3.7, 6.75]) s.window(b, 1.9 + i * 3.88, h, 2.05, 1.35, { split: [.5], frame: '#33383b', glass: '#465459', edge: .06, shade: true }); for (let i = 0; i < 6; i++) s.box(b, 3.75 + i * 7.76, 3.93 + i * 7.76, 2.6, 8.9, -.2, -.04, '#7f8485'); for (const m of [2.6, 6.4, 10.4]) w.window(b, m, 6.75, 2.05, 1.35, { split: [.5], frame: '#33383b', glass: '#465459' })
    // 동쪽 모서리 쇠 계단
    e.box(b, 1, 4.6, 5.6, 5.75, -3, -.1, '#7f8a90'); for (const m of [1, 4.6]) for (const k of [-3, -.2]) e.box(b, m - .08, m + .08, 2, 9, k - .08, k + .08, '#75828a'); for (const h of [6.2, 6.7]) e.box(b, 1, 4.6, h, h + .05, -3.03, -2.97, '#8f999e'); for (let i = 0; i < 9; i++) e.box(b, 4.6 + i * .36, 4.96 + i * .36, 5.5 - i * .33, 5.58 - i * .33, -2.4, -1, '#75828a'); for (const k of [-3, -.2]) e.box(b, 1, 4.6, 8.86, 9.02, k - .08, k + .08, '#75828a'); for (const m of [1, 4.6]) e.box(b, m - .08, m + .08, 8.86, 9.02, -3, -.2, '#75828a') }
  // ── 문: 짙은 처마와 유리 계단탑
  { block(PORCH, 6.4, 'stucco', '#79b793'); const s = side(PORCH[0], PORCH[1], PORCH[2], G), L = s.long, box: Point[] = [[-91.8, 104], [-97.2, 99.4], [-94, 95], [-88.4, 99.4]]; void box
    s.box(b, .3, L, 3.35, 4.15, -2.6, .2, '#4d5657'); s.box(b, .5, L - .2, .45, 3.35, -.1, .1, '#343c3f'); for (let i = 0; i < 6; i++) s.window(b, 1.5 + i * 1.72, .5, 1.5, 2.7, { rows: [.78], frame: '#59656a', glass: '#5a7178', k: -.12 }); s.box(b, -.4, .3, .2, 6.4, -2.6, .1, CREAM); { const p = s.at(5.4, -2.66); no(p, G + 3.76, -s.n[0], -s.n[1], '#dfe4e2', .52, '디자인') } for (let i = 0; i < 3; i++) s.box(b, .2, L, -.4, .45 - i * .15, -3 - i * .4, -.1 + (i ? -2.8 : 0), '#a58d7c')
    const q = s.quad(2.2, 8.4, 1.6, 7.4), f = side(q[0], q[1], q[2], G); block(q, 9.4, 'stucco', '#6fb68c'); f.box(b, .7, 5.5, 5, 8.7, -.08, .1, '#6f8b94'); for (let i = 0; i <= 5; i++) f.box(b, .7 + i * .96 - .04, .7 + i * .96 + .04, 5, 8.7, -.14, 0, '#c6cbca'); for (let i = 0; i <= 5; i++) f.box(b, .7, 5.5, 5 + i * .74 - .03, 5 + i * .74 + .03, -.14, 0, '#c6cbca'); s.box(b, .3, L, 4.6, 5.9, -.05, .1, '#75868b') }
  // ── 톱니 지붕을 얹은 주황 전시장
  { block(SAW, 8.1, 'peach', '#e6e7e4', PEACH, .3); const s = side(SAW[1], SAW[2], SAW[0], G), d = 12.4; for (let i = 0; i < 4; i++) { const k0 = .7 + i * 3, g: [number, number][] = [[k0, 8.1], [k0 + 2.7, 8.1], [k0 + 2.7, 10.1]]; const e = side(SAW[1], SAW[0], SAW[2], G); e.prism(b, g, .5, s.long - .5, '#eef0ee'); s.box(b, .7, s.long - .7, 8.3, 9.9, k0 + 2.7, k0 + 2.78, '#6d868d'); for (let m = 2.5; m < s.long - 1; m += 2) s.box(b, m, m + .07, 8.3, 9.9, k0 + 2.74, k0 + 2.84, '#dfe3e1') } void d
    for (let i = 0; i < 4; i++) s.window(b, 3.4 + i * 4.3, .75, 2.9, 1.3, { split: [.5], frame: '#3b3f40', glass: '#4b5a5f' }) }
  // ── 작업 마당: 낮은 유리 지붕과 앞의 골판 차양, 짙은 평판 처마
  { block(LEAN, 5.9, 'stucco', '#cfd9d6', '#8f999a', .25); const s = side(LEAN[0], LEAN[1], LEAN[2], G), L = s.long; s.box(b, .4, L - 1, 6.6, 7.1, -1.6, 1.2, '#4f5a5c'); for (let m = 2; m < L; m += 4.4) s.box(b, m, m + .14, 5.9, 6.6, -.4, -.2, '#4f5a5c'); for (let i = 0; i < 6; i++) s.box(b, .4, L - .6, 6 - i * .16, 6.08 - i * .16, -.8 - i * .8, -i * .8 + .02, i % 2 ? '#c9c3b0' : '#bfb8a4'); for (let m = .5; m < L; m += 4) s.box(b, m, m + .1, 2, 5.2, -4.7, -4.6, '#7d8587'); for (let i = 0; i < 6; i++) s.window(b, 2.2 + i * 3.1, 3, 2.6, 2, { split: [.33, .66], frame, glass }) }
  // ── 부채꼴 강당과 낮은 연결부, 뒤편 주황 상자와 컨테이너
  block(LINK, 7.7, 'stucco'); block(FAN, 9.8, 'stucco', '#f1f2f0'); block(BOX, 12.6, 'peach', '#4fa583', PEACH, .5)
  { const s = side(FAN[4], FAN[5], FAN[0], G); no(s.at(4.4, -.12), G + 8.4, -s.n[0], -s.n[1], '#3f6fb5', 1.5, '12-1') }
  { const s = side(BOX[0], BOX[1], BOX[2], G), y = foot(s.at(9, -3)) - G; for (const [m0, m1, h, n] of [[1.2, 7.2, 0, 3], [7.4, 16.4, 0, 2]] as const) for (let i = 0; i < n; i++) { const h0 = y + h + i * 2.62; s.box(b, m0, m1, h0, h0 + 2.5, -3.2 + (n > 2 ? .5 : 0), -.5, '#7e8c90'); for (let m = m0 + .15; m < m1; m += .45) s.box(b, m, m + .2, h0 + .12, h0 + 2.4, -3.26 + (n > 2 ? .5 : 0), -3.1 + (n > 2 ? .5 : 0), '#6f7d82'); s.box(b, m0, m1, h0 + 2.42, h0 + 2.54, -3.28 + (n > 2 ? .5 : 0), -.5, '#8f7a58'); s.window(b, (m0 + m1) / 2 + 1.5, h0 + .95, 1.5, 1.1, { split: [.33, .66], frame: '#c9cdca', glass: '#3f4b50', k: -3.3 + (n > 2 ? .5 : 0) }); if (m1 > 10) { const q = side(s.at(m1, -3.2), s.at(m1, -.5), s.at(m0, -1), G); q.window(b, 1.35, h0 + .95, 1.1, 1.1, { split: [.5], frame: '#c9cdca', glass: '#3f4b50' }) } } solids.push({ ring: s.quad(1.2, 16.4, -3.2, -.3), top: G + y + 5.2 })
    const e = side(BOX[1], BOX[2], BOX[0], G); e.window(b, 3.2, 5.2, 1.2, 1, { split: [.5], frame: '#3b3f40', glass }); e.window(b, 3.2, 8.4, 1.2, 1, { split: [.5], frame: '#3b3f40', glass }) }
  // ── 모래색 5층: 아래는 회색 띠, 북동쪽 모서리는 유리 계단탑
  { const top = 15.5, s = side(SAND[0], SAND[1], SAND[2], G), e = side(SAND[0], SAND[3], SAND[1], G), w = side(SAND[1], SAND[2], SAND[0], G), y = side(SAND[3], SAND[2], SAND[0], G), rows = [-1, 2.25, 5.45, 8.7, 11.9]
    block(SAND, top, 'sandstone', '#57ab80', '#d9d2bd', .5); lip(SAND, G + 5, .12, '#8d8672', .05); wall([s.quad(4.2, s.long + .03, -.04, .2)], low, G + 4.9, 'greystone', { down: true })
    for (let i = 0; i < 11; i++) for (const h of rows) { const m = 9.6 + i * 3.25; if (G + h + .3 > foot(s.at(m, -1.2)) && m < s.long - 1) s.window(b, m, h, h > 11 ? 1.7 : 1.5, h > 11 ? 1.7 : 1.55, { split: [.5], rows: [.35], frame: '#5d5a50', glass: '#5b6a6d', shade: true }); if (h > 2 && m < s.long - 1) { s.box(b, m - .95, m + .95, h - .2, h - .06, -.12, 0, '#a5916e'); y.window(b, m - 4, h, 1.5, 1.5, { split: [.5], frame: '#5d5a50', glass: '#5b6a6d' }) } }
    for (const h of [5.6, 8.7, 11.9]) s.window(b, 5.8, h + .3, 1, .55, { split: [.5], frame: '#5d5a50', glass }); for (const h of [5.4, 8.6, 11.8]) { e.window(b, 8, h, 1.1, 1, { split: [.5], frame: '#5d5a50', glass }); e.window(b, 10.6, h, 1.1, 1, { split: [.5], frame: '#5d5a50', glass }) } for (const m of [7.7, 23.6, 38.4]) s.box(b, m, m + .14, 2, top, -.2, -.05, '#c9c3ae')
    const q: Point[] = [e.at(-.25, -.25), s.at(4, -.25), s.at(4, 1), e.at(6.2, 1), e.at(6.2, -.25)], face = (f: Side, m0: number, m1: number, n: number) => { for (let i = -1; i < 6; i++) f.box(b, m0, m1, 2.6 + i * 1.98, 4.5 + i * 1.98, -.3, -.2, i % 2 ? '#7f9aa0' : '#6b858c'); for (let i = 0; i <= n; i++) f.box(b, m0 + (m1 - m0) * i / n - .05, m0 + (m1 - m0) * i / n + .05, -.4, 14.4, -.4, -.2, '#565f62'); for (let i = -1; i <= 6; i++) f.box(b, m0, m1, 2.45 + i * 1.98, 2.62 + i * 1.98, -.42, -.2, '#565f62') }
    b.volume(q, low, G + 2.5, '#8f8c80'); b.volume(q, G + 2.5, G + 14.4, '#4f6268'); face(e, -.25, 6.2, 5); face(s, -.25, 4, 3)
    // 서쪽 끝 비상계단
    for (let h = 1.4; h < 14; h += 3.2) { w.box(b, 5, 11.2, h, h + .15, -2.4, 0, '#6b7274'); for (const o of [.5, 1]) w.box(b, 5, 11.2, h + o, h + o + .05, -2.42, -2.36, '#7b8385') } for (const m of [5, 8, 11.2]) w.box(b, m - .08, m + .08, -2, 15.6, -2.45, -2.3, '#5d6466') }
  // ── 흰 3층 두 날개
  { const y0 = -1.9, top = 8.3, f = side(LONG[0], LONG[1], LONG[2], G); block(LONG, top, 'stucco'); block(WEST, top, 'stucco'); block(KNOB, 10.2, 'stucco', '#a8d59a'); gallery(t, f, [y0 + 3.35, y0 + 6.3], top, 5.6, { m0: 1.4, m1: f.long - 6.6 })
    // 아래층: 문턱 높은 테라스
    f.box(b, 12.2, f.long - 6.6, y0 - 1.9, y0 + .25, -1.5, 0, CREAM); for (let i = 0; i < 9; i++) { const m = 1.4 + i * 5.41; if (m < f.long - 8 && i < 2) f.window(b, m + 2.6, y0 + .9, 3, 1.6, { split: [.33, .66], rows: [.3], frame, glass }); else if (m < f.long - 8) { f.box(b, m, m + 1.35, y0, y0 + 1.15, -1.56, -1.4, CREAM); f.box(b, m + 1.35, m + 5.41, y0 + 1, y0 + 1.08, -1.5, -1.42, TRIM); f.window(b, m + 3.1, y0 + 1, 2.7, 1.35, { split: [.33, .66], frame, glass }) } } no(f.at(f.long - 4.4, -.06), G + top - .75, -f.n[0], -f.n[1], '#b9bcb8', .62, '건축대학')
    const w = side(WEST[0], WEST[1], WEST[5], G), z = side(WEST[2], WEST[3], WEST[5], G), n = side(WEST[6], WEST[0], WEST[1], G), i0 = side(WEST[6], WEST[5], WEST[0], G); for (let i = 0; i < 11; i++) for (const [h, tall] of [[-1.9, 1.4], [1.15, 1.35], [4.1, 1.35]] as const) { const m = 6.3 + i * 3.45; if (m < i0.long - 1) i0.window(b, m, h, 2.35, tall, { split: [.5], frame, glass }) } gallery(t, w, [-1.5, 1.45, 4.4], top, 5.6, { m0: 5.6, m1: w.long - .3, ground: -3.3 }); for (const h of [-3.3, -.6, 2.35, 5.4]) w.window(b, 3, h, 2.4, 1.35, { split: [.33, .66], frame, glass })
    for (const h of [-.6, 2.35, 5.3]) z.window(b, 5.4, h + .3, 3, 1.1, { split: [.5], frame, glass }); z.window(b, 5, -3.4, 5.4, 1.6, { split: [.25, .5, .75], rows: [.3], frame, glass })
    // 북쪽 끝: 벌어진 계단참과 문
    for (const h of [-.5, 2.45, 5.4]) { n.box(b, .3, 6.2, h - .3, h, -2.2, 0, CREAM); n.box(b, .3, 6.2, h, h + 1, -2.3, -2.1, CREAM); n.box(b, .2, .4, h, h + 1, -2.2, 0, CREAM); n.box(b, 6.1, 6.3, h, h + 1, -2.2, 0, CREAM); n.box(b, 1.6, 5, h + .1, h + 2.4, -.1, .1, '#454c4e') } n.box(b, .3, 6.2, top - .5, top, -2.2, 0, TRIM); n.window(b, 1.7, -3, 1.9, 2.3, { split: [.5], rows: [.75], frame, glass }) }
  // ── 건축대학 문: 유리탑과 처마
  { block(HALLWAY, 4.6, 'stucco'); const s = side(HALLWAY[0], HALLWAY[1], HALLWAY[2], G), y = -1.9, q = s.quad(.3, 4.2, .1, 4); block(q, 9.6, 'stucco'); s.box(b, .7, 3.8, 3, 9, -.04, .1, '#6f8b94'); for (let i = 0; i <= 4; i++) s.box(b, .7 + i * .775 - .04, .7 + i * .775 + .04, 3, 9, -.1, .1, '#c6cbca'); for (let i = 0; i <= 7; i++) s.box(b, .7, 3.8, 3 + i * .857 - .03, 3 + i * .857 + .03, -.1, .1, '#c6cbca'); s.box(b, .2, s.long + 1, y + 3.2, y + 4.2, -2.4, .2, TRIM); s.box(b, .3, s.long, y, y + 3.2, -.08, .1, '#30383b'); for (let i = 0; i < 5; i++) s.window(b, 1.2 + i * 1.8, y + .1, 1.6, 2.8, { rows: [.78], frame: '#59656a', glass: '#5a7178', k: -.1 }) }
  return { base: low, top: G + 15.9, roof: G + 15.5 }
}

/** 한옥 담: 벽돌 위에 기와 */
function tiled(k: Kit, path: Point[]) { k.wall(path, 1.5, '#8d8577', { thick: .4 }); for (let i = 1; i < path.length; i++) { const [a, c] = [path[i - 1], path[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 2)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, y = k.y(x, z) + 1.5; for (const s of [-1, 1]) k.b.add(new THREE.BoxGeometry(d / n + .02, .08, .5).rotateX(s * .5).translate(0, .1, s * .2).rotateY(yaw).translate(x, y, z), '#3f4447'); k.b.box(d / n + .02, .16, .18, x, y + .28, z, '#33383b', yaw); k.b.box(d / n, .08, .42, x, y - .3, z, '#c9c2b2', yaw) } } }
/** 기와를 얹은 정자 */
function pavilion(k: Kit, x: number, z: number, yaw: number) {
  const y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, d: number): Point => [x + a * c + d * s, z - a * s + d * c]; k.box(x, z, 8, .45, 5, '#b7b1a3', yaw, 0, true); for (const a of [-3.4, -1.1, 1.1, 3.4]) for (const d of [-2, 2]) { const p = at(a, d); k.b.box(.24, 2.7, .24, p[0], y + 1.8, p[1], '#6f4836', yaw); k.solid(p[0], p[1], .3, .3, yaw, y + 3, y) } for (const d of [-2, 2]) { const p = at(0, d); k.b.box(7.2, .26, .2, p[0], y + 3.1, p[1], '#6f4836', yaw) }
  // 지붕: 두 면과 용마루, 처마 끝이 살짝 들린다
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(9.8 - i * .5, .16, 1.05).rotateX(e * (.36 + i * .07)).translate(0, 3.35 + i * .43, e * (3.1 - i * .92)); k.b.add(g.rotateY(yaw).translate(x, y, z), i % 2 ? '#43494c' : '#3b4144') } k.b.box(8.2, .36, .36, x, y + 4.98, z, '#2f3437', yaw)
}
const stalls = (a: Point, c: Point, reach: Point): Line[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(d / 2.5); return Array.from({ length: n + 1 }, (_, i) => { const p: Point = [a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n]; return line([p, [p[0] + reach[0], p[1] + reach[1]]], .12) }) }
/** 파란 장애인 주차 칸 셋과 사이 빗금 */
const bays = (a: Point, c: Point): Line[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], at = (m: number, k: number): Point => [a[0] + u[0] * m + n[0] * k, a[1] + u[1] * m + n[1] * k], out: Line[] = []; for (let i = 0; i < 2; i++) { const m = i * 3.6 + 1.15; out.push(line([at(m, 0), at(m, 5)], 2.2, '#5f90b8'), line([at(m, 1.6), at(m, 3)], .5), line([at(m - .5, 2.4), at(m + .6, 2.4)], .16), line([at(m - 1.2, 0), at(m - 1.2, 5)], .14), line([at(m + 1.2, 0), at(m + 1.2, 5)], .14)); for (let j = 0; j < 5; j++) out.push(line([at(m + 1.3, j), at(m + 2.3, j + .8)], .14)) } return out }
/** 뒷길 산기슭의 바위 밑선 */
const CLIFF: Point[] = [[-90, 25], [-93.6, 33], [-86.4, 44.6], [-83.4, 52], [-84.4, 60], [-93, 67], [-108, 77.6], [-120, 87], [-135, 89.6], [-150, 99.4], [-162, 108.6], [-176, 119.6], [-190, 128.6], [-206, 123.4], [-216, 118.4]]
/** 뒷마당 북쪽을 두르는 바위벽 */
/** 서쪽 주차장 울타리 */
const FENCE: Point[] = [[-216.6, 119.4], [-230.2, 134], [-225.4, 156.4], [-215, 179], [-210.6, 185.6]]
const NORTH: Point[] = [[-90, 25], [-84, 21.6], [-78, 18.6], [-72.6, 16], [-67.6, 15]]
/** 앞마당과 뒷길, 정자와 기와 담, 건축관 앞 솔숲 */
export const designYard: Partial<Yard> = {
  floors: [
    // 북동쪽 옆길에서 뒷길, 서쪽 주차장까지
    { ring: [[-67.6, 18], [-73, 18.4], [-88, 25], [-92, 32.6], [-85, 45], [-81.8, 52], [-83, 59], [-92, 65.4], [-107, 76], [-119, 85.4], [-134.6, 88], [-149, 97.8], [-161, 107], [-175, 118], [-190, 127], [-206, 121.8], [-216, 117], [-230.4, 133.4], [-225.8, 156], [-215.2, 178.6], [-211, 185], [-203.6, 186], [-196, 173], [-224, 138], [-216, 132], [-195, 159], [-188, 156], [-197.6, 147], [-160, 119], [-152, 115], [-138, 105], [-130, 113], [-114, 101], [-118.6, 96.6], [-81, 66], [-70, 70], [-65, 61.6], [-86, 35.6], [-78.6, 30]], look: 'asphalt' },
    { ring: [[-71, 21], [-79, 30], [-74.4, 33.4], [-49.6, 63.6], [-46.4, 72], [-51, 79.6], [-60, 86.4], [-55, 95], [-50, 92], [-41.6, 78], [-41.4, 64], [-52, 43]], look: 'brick' },
    // 벽돌을 깐 앞마당과 아래로 잇는 길
    { ring: [[-60, 86.4], [-55, 95], [-51.6, 104], [-50.6, 113], [-54, 122], [-66, 132.6], [-82, 141.6], [-95, 147], [-113, 158.6], [-128, 169.6], [-134, 164.6], [-125, 158.8], [-104.6, 145], [-98, 138.4], [-92, 129.4], [-86.6, 121.4], [-94, 111.6], [-96, 109.6], [-88, 103.6], [-84, 107.4], [-76.4, 117.4], [-70.6, 111.6], [-63, 98.4]], look: 'brick' },
    { ring: [[-145.6, 146.6], [-137, 140], [-134.6, 146], [-137.4, 155], [-133.8, 164.6], [-128, 169.8], [-127, 179], [-140, 184], [-141.8, 171], [-147, 164], [-157, 161.6], [-166, 166], [-180, 177.6], [-188.6, 184], [-204, 184], [-196, 175], [-189.4, 181.6]], look: 'asphalt' },
    { ring: [[-189, 181.6], [-146, 148.4], [-147.4, 146.8], [-190, 179.8]], look: 'grass' }, { ring: [[-88, 103.8], [-49, 73.6], [-46.8, 74], [-51, 79.6], [-60, 86.4], [-63, 98.4], [-70.6, 111.6], [-76.4, 117.4], [-84, 107.4]], look: 'grass' }, { ring: [[-52.6, 62], [-78, 30], [-76, 29], [-50, 62]], look: 'grass' },
    { ring: [[-95.6, 113.4], [-110.8, 125.4], [-122, 130.8], [-127, 136.6], [-137, 140], [-134.6, 146], [-137.4, 155], [-134, 164.6], [-125, 158.8], [-104.6, 145], [-98, 138.4], [-86.6, 121.4]], look: 'grass' },
    // 울타리 뒤 그늘진 비탈
    { ring: [[-217, 116], [-231.6, 133.4], [-226.8, 156.4], [-216.4, 178.6], [-212, 186], [-222, 186], [-240, 160], [-246, 132], [-226, 108]], look: 'shade' },
    // 남쪽 벽 앞을 지나 서쪽 주차장으로 도는 길
    { ring: [[-152, 158], [-160, 160], [-190, 183], [-204, 182], [-214, 178], [-211, 186], [-204.6, 189.6], [-187, 189.6], [-168, 175.6], [-158, 168], [-150, 166]], look: 'asphalt' }, { ring: [[-166, 164.6], [-189, 182.6], [-190, 181], [-166.6, 162.8]], look: 'grass' },
  ],
  lines: [kerb([-60, 86.4], [-63, 98.4], [-70.6, 111.6], [-76.4, 117.4], [-84, 107.4]), kerb([-94, 111.6], [-86.6, 121.4], [-98, 138.4], [-104.6, 145], [-125, 158.8], [-134, 164.6], [-137.4, 155], [-134.6, 146], [-137, 140]), kerb([-49.6, 63.6], [-74.4, 33.4]), kerb([-145.4, 147.6], [-188.8, 181.4]), kerb([-140, 184], [-141.8, 171], [-147, 166.4], [-158, 168], [-168, 175.6], [-187, 189.6], [-202, 189.4]),
    ...stalls([-83.6, 126.8], [-70.4, 116.6], [3, 4]), ...stalls([-78.6, 139], [-60, 124.6], [-3.2, -4.1]), ...stalls([-87.4, 122.8], [-97.4, 137.4], [4.4, 3]).slice(3), ...bays([-88.6, 128.6], [-84.6, 122.9]),
    ...stalls([-219.6, 150], [-200, 175], [-4, 3.1]), ...stalls([-229.4, 137], [-223.4, 160], [4.6, -1.2]), line([[-149.4, 153.4], [-161, 162.2]], 3, '#5f97c4'), line([[-215, 199.5], [-226.4, 202], [-238.7, 204.9], [-251.8, 208.7], [-264.6, 213], [-274, 218]], .14, '#d8a92c'), ...stalls([-162, 163.8], [-150, 154.4], [-1.8, -2.4])],
  clear: [[[-66, 17], [-94, 20], [-98, 34], [-90, 50], [-88, 60], [-110, 74], [-122, 83], [-136, 85], [-152, 95], [-190, 124], [-216, 113], [-236, 130], [-234, 156], [-218, 182], [-206, 190], [-186, 188], [-140, 188], [-122, 180], [-90, 152], [-60, 134], [-46, 118], [-46, 98], [-37, 78], [-37, 60], [-50, 38]]],
  trees: [
    // 디자인관 앞 잔디와 옆길: 뿔 모양 향나무, 둥근 소나무, 단풍
    [-52, 78, 5, .95], [-58.4, 83, 6, .55], [-64, 87.6, 5, .85], [-70.4, 93.4, 6, .5], [-76, 98, 5, .8], [-82.4, 103, 6, .5], [-66, 97, 0, 1], [-71.6, 103, 0, 1.05], [-76.6, 110.6, 1, .85], [-68, 106.6, 0, .75], ...row([-54, 59.6], [-75, 32.6], 7, 5, .55), [-60, 53.6, 4, 1.2], [-68.6, 42.6, 4, 1.2],
    [-91, 116.6, 5, .8], [-93.4, 121, 1, .9], [-98.6, 125.6, 0, 1], [-104, 131, 0, 1.05], [-99.6, 133, 0, .8], [-110, 137, 3, .9], [-108, 143, 0, 1.15], [-116, 152.4, 0, 1.1], [-104.6, 125.6, 1, .8], [-121, 135, 0, .8], [-127.6, 142, 3, .85],
    // 건축관 앞 솔숲
    [-133, 148.6, 6, 1.4], [-129, 151, 6, 1.5], [-134, 155, 6, 1.45], [-129.4, 156.4, 6, 1.5], [-124.6, 152.6, 6, 1.4], [-132, 161, 6, 1.35], [-136, 151.6, 6, 1.2], [-125.6, 147, 3, 1],
    ...row([-151, 151.2], [-168, 164.4], 4, 5, .95), ...row([-61, 89], [-70, 109], 5, 4, 1.1), ...row([-73, 113.6], [-83, 108.4], 3, 4, 1), ...CLIFF.slice(0, 14).flatMap(([x, z], i): Tree[] => [[x - 3.4, z - 5.4, 0, 1.25 + i % 3 * .15], [x - 7.6, z - 4, 0, 1.4 - i % 2 * .2], [x - 6, z - 9.6, 0, 1.4]]), ...NORTH.flatMap(([x, z], i): Tree[] => [[x - 1, z - 3.6, 0, 1.1 + i % 2 * .2], [x + 1.6, z - 7.4, 0, 1.3]]), [-146.6, 148.6, 5, .7], ...row([-54, 128], [-88, 147.6], 8, 0, 1.1), ...row([-50, 131], [-92, 154], 7, 2, 1), ...row([-44, 118], [-48, 96], 4, 0, 1.2), ...row([-37.6, 74], [-48, 38], 5, 0, 1.2), ...row([-94.6, 152.6], [-122, 171.6], 6, 0, 1.15), [-150, 172, 0, 1.1], [-162, 178, 0, 1.3], [-153, 178, 0, 1.2], [-172, 185, 0, 1.25],
    // 울타리를 덮는 덩굴과 덤불
    ...[1.9, 4.2, 6.8].flatMap((d, j) => row([-217 - d * .7, 118.6 - d * .7], [-230.4 - d, 133.4], 6, 4, 2 + j * .5).concat(row([-230 - d, 137], [-225.6 - d, 157], 7 - j, 4, 2 + j * .5), row([-224.4 - d, 160], [-215 - d, 180], 7 - j, 4, 1.9 + j * .5))), ...row([-168, 186], [-196, 195], 4, 1, 1.15),
    // 남쪽 벽 앞 다듬은 향나무, 울타리 뒤 빽빽한 숲
    ...row([-171, 169.6], [-187.6, 182], 4, 5, 1.2), [-175.4, 173.4, 6, .7], [-183.6, 179.4, 6, .7], ...[0, 1, 2, 3].flatMap(j => Array.from({ length: 9 }, (_, i): Tree => [-237 - j * 4.6 + i * 2.35 + (j % 2) * 1.2, 132 + i * 5.8 + (j % 2) * 2.6, 0, 1.15 + ((i * 7 + j * 3) % 5) * .12])),
  ],
  hedges: [{ line: NORTH.map(([x, z]): Point => [x - 1, z - 1.8]), size: 1.4, gap: 1.6 }, { line: CLIFF.slice(1, 13).map(([x, z]): Point => [x - 1.6, z - 2.6]), size: 1.5, gap: 1.8 }, { line: CLIFF.slice(1, 13).map(([x, z]): Point => [x - 2.8, z - 4.4]), size: 1.6, gap: 2 }, { line: [[-46, 82], [-48.6, 88]], size: .8 }, { line: [[-52.2, 95], [-54, 98], [-48.6, 112]], size: .8 }],
  build: k => {
    k.fence(FENCE, 1.6, '#35a869', 2.2); net(k, [FENCE], 1.55, '#35a869', .38); k.wall([[-163, 175.4], [-171, 179.8], [-179, 185.4], [-187, 190.2], [-196, 190.8], [-205.2, 189.6]], 1.05, '#a59d8c', { thick: .35 }); k.globe(-167, 176.4)
    boulders(k, CLIFF, 2.15); boulders(k, NORTH, 1.9); boulders(k, CLIFF.slice(1, 13).map(([x, z]): Point => [x - 1.2, z - 1.9]), 1.9); k.strip([[-91, 27], [-92, 33], [-84.8, 45], [-81.8, 52.4], [-83, 58.6], [-92, 65], [-107, 75.6], [-119, 85], [-134.6, 87.6], [-149, 97.4], [-161, 106.6], [-175, 117.6], [-189.6, 126.6]], .55, '#4a5658')
    tiled(k, [[-123.6, 157], [-112.6, 149.6]]); tiled(k, [[-110, 147.8], [-103.6, 143.4], [-101, 138.6], [-108, 128]]); tiled(k, [[-112.6, 132.6], [-124.6, 141]]); pavilion(k, -117.6, 145, .62)
    // 북쪽 뒷마당 실외기와 담
    for (let i = 0; i < 4; i++) { k.box(-74 + i * 1.66, 54 + i * 2.14, 2.4, 1.7, 1, '#d9dbd6', -.91, 0, true); k.box(-74.4 + i * 1.66, 54.3 + i * 2.14, 2.1, 1.1, .1, '#4b5358', -.91, .35) } for (let i = 0; i < 3; i++) k.box(-212.6 + i * 2, 141 + i * 2.6, 2.2, 1.5, 1, '#d9dbd6', -.9, 0, true)
    k.globe(-86, 118.6); k.globe(-104.6, 149.4); { const x = -120.6, z = 172.6; k.box(x, z, .16, 2.5, 1, '#e4e6e3', .5, 0, true); k.box(x, z, .2, 1.8, .84, '#2f8fc4', .5, .35) } k.sign('건축대학', -142.6, 141.6, 1.4, .5, 0)
  },
}
