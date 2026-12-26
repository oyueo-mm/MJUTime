import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, SkinId } from '../campus'
import type { Kit, Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { bars, dashes, grove, hump, kerb, line, row, WHITE } from './draw'
import { curb } from './curb'
import { beside } from './outer'
import { side, type Side } from './side'
import { byId } from '../campus'
import type { Survey } from '../works'
import { front4, PAVE4, porch4 } from './portico'

const FRAME = '#59615f', GLASS = '#64787a', BLUE = '#7fa0b4', NAVY = '#27418c'
const E4: Point[] = [[-271, 266.5], [-260.5, 281], [-301, 312], [-311, 297.5]], L15: Point[] = [[-248, 298.5], [-236, 289], [-205, 329.5], [-217.5, 339]], L14: Point[] = [[-289.5, 323.5], [-302.4, 333], [-271, 373.5], [-258.5, 363.5]]
const HYB = side([-182.5, 387], [-215, 411.5], [-180, 430]), CABIN = side([-241, 388], [-229, 416], [-215, 400])

/** 4공학관 앞 보도의 길 쪽 턱: 흙마당 들머리에서 남동쪽 마당 들머리까지 */
const WALK: Point[] = [[-277, 245.6], [-270, 251.6], [-263.4, 259.4], [-257.4, 266], [-252.6, 270.8], [-249.4, 275], [-249.6, 278.4], [-252.6, 281]]

/** 귀가 조금 틀어진 네모를 반듯하게 편다. 긴 벽 방향은 두고 짧은 벽만 돌린다. ring은 [끝, 끝, 긴 벽, 긴 벽]. 지붕은 직각으로 지으므로 벽도 이것으로 짓지 않으면 처마 밑이 벌어진다 */
export function square([p, q, r, s]: Point[]): Point[] {
  const ux = (s[0] + r[0] - p[0] - q[0]) / 2, uz = (s[1] + r[1] - p[1] - q[1]) / 2, long = Math.hypot(ux, uz), u: Point = [ux / long, uz / long], way = (q[0] - p[0]) * -u[1] + (q[1] - p[1]) * u[0] > 0 ? 1 : -1, n: Point = [-u[1] * way, u[0] * way]
  const wide = ([p, q, s, r] as Point[]).map(([x, z]) => (x - p[0]) * n[0] + (z - p[1]) * n[1]), lo = (wide[0] + wide[2]) / 2, hi = (wide[1] + wide[3]) / 2, start = ((q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1]) / 2, at = (m: number, k: number): Point => [p[0] + u[0] * m + n[0] * k, p[1] + u[1] * m + n[1] * k]
  return [at(start, lo), at(start, hi), at(start + long, hi), at(start + long, lo)]
}
/** 박공지붕 건물. ring은 [끝, 끝, 긴 벽, 긴 벽]. 0은 바닥 */
export function gable(t: Tools, ring: Point[], G: number, eave: number, apex: number, skin: SkinId, tone: string, o: { over?: number; edge?: string; face?: string } = {}) {
  const { b, wall, solids } = t, body = square(ring), [p, q, r, s] = body, a = side(p, q, r, G), z = side(s, r, p, G), one = side(p, s, q, G), two = side(q, r, p, G), v = o.over ?? .5, c = a.long / 2, L = one.long
  wall([body], G - 1.5, G + eave, skin, { down: true }); a.prism(b, [[0, eave], [a.long, eave], [c, apex - .12]], .02, L - .02, o.face ?? '#dfe2e0')
  for (const f of [0, 1]) a.prism(b, f ? [[c, apex], [a.long + v, eave - .1], [a.long + v, eave + .14], [c, apex + .24]] : [[-v, eave - .1], [c, apex], [c, apex + .24], [-v, eave + .14]], -v, L + v, tone)
  if (o.edge) for (const w of [one, two]) w.box(b, -v, w.long + v, eave - .12, eave + .2, -v - .04, -v + .06, o.edge)
  solids.push({ ring: body, top: G + eave }); return { a, z, one, two, L, c }
}
/** 13동 제4공학관: 흰 가로 골판 3층. 북동쪽 끝에 하늘색 쇠틀, 가운데 문 */
export function eng4(t: Tools): Built {
  const { b, foot, no, wall, roof } = t, G = foot([-263, 271]), { a, one: nw, two: se, L } = gable(t, E4, G, 11.6, 14.25, 'siding', '#4f6f64', { over: .4, edge: '#8b948f' }), pane = { split: [.25, .5, .75], rows: [.72], frame: FRAME, glass: GLASS, edge: .07 }
  // 긴 벽: 8.5m 한 칸에 넓은 창 둘씩 세 층, 처마 밑 가는 창띠, 빨간 홈통
  { const w = nw, first = 8, rows = [1.1, 4.5, 7.8]
    w.box(b, .4, L - .4, 10.55, 11.2, -.05, .06, '#4c5a5c'); for (let m = .4; m < L; m += 1.7) w.box(b, m, m + .1, 10.55, 11.2, -.09, 0, '#d9dddb')
    for (let m = first; m < L; m += 8.5) for (const h of rows) for (const d of [2.35, 6.15]) if (m + d + 1.7 < L && !(m + d > 17 && m + d < 28)) { w.window(b, m + d, h, 3, h > 7 ? 1.35 : 1.45, pane); w.box(b, m + d - 1.65, m + d + 1.65, h + 1.62, h + 1.7, -.42, 0, '#9aa3a1') }
    for (let m = first; m < L; m += 8.5) w.box(b, m - .07, m + .07, -.6, 11.6, -.2, -.04, '#8c3b35')
  }
  // 주차장 쪽: 홈통 사이마다 갈색 틀 창 넷, 둘씩 한 차양. 첫 칸 아래 두 층은 창이 둘뿐이고 셋째 홈통 옆이 현관. 거리뷰에서 잰 자리
  for (let m = 1.5; m < L; m += 8.45) { se.box(b, m - .07, m + .07, -.6, 11.6, -.2, -.04, '#a63a34'); for (const h of [1.35, 4.5, 7.6]) for (const [d0, d1] of [[1, 2.7], [5.15, 7]] as const) if (m + d1 + .8 < L && !(m > 15 && m < 20 && h < 2 && d0 < 5) && !(m < 2 && h < 7 && d0 < 5)) { for (const d of [d0, d1]) se.window(b, m + d, h, 1.48, 1.5, { split: [.5], rows: [.3], frame: '#8a7358', glass: GLASS, edge: .06 }); se.box(b, m + d0 - .9, m + d1 + .9, h + 1.62, h + 1.7, -.45, 0, '#a9b6bd') } }
  se.box(b, .4, L - .4, 10.55, 11.2, -.05, .06, '#4c5a5c'); for (let m = .4; m < L; m += 1.7) se.box(b, m, m + .1, 10.55, 11.2, -.09, 0, '#d9dddb'); front4(t, se)
  { const ring = nw.quad(18, 27, -1, 4); wall([ring], G - 1, G + 14.6, 'siding', { down: true }); roof([ring], G + 14.6, '#c9cecb', '#e6e8e6', .3); nw.box(b, 24.2, 26.6, .6, 8.6, -1.06, -.9, '#58747a'); for (let h = .6; h < 8.8; h += 1.6) nw.box(b, 24.2, 26.6, h - .04, h + .04, -1.12, -.9, '#d3d8d6'); for (const m of [24.2, 25.4, 26.6]) nw.box(b, m - .04, m + .04, .6, 8.6, -1.12, -.9, '#d3d8d6'); nw.box(b, 19.6, 20.2, 1, 8, -1.06, -.9, GLASS); for (const h of [1.5, 4.8, 8]) nw.window(b, 22.4, h, .7, .7, { k: -1, frame: FRAME, glass: GLASS }) }
  // 북동쪽 끝: 유리 박공, 쇠틀, 움푹한 문
  a.prism(b, [[1.2, 11.2], [a.long - 1.2, 11.2], [a.long - 1.2, 11.7], [a.long / 2, 13.8], [1.2, 11.7]], -.06, .1, '#5f7276'); for (let m = 1.2; m < a.long - 1; m += 1.55) { const h = 11.7 + (1 - Math.abs(m - a.long / 2) / (a.long / 2 - 1.2)) * 2.1; a.box(b, m - .04, m + .04, 11.2, h, -.1, 0, '#cdd4d3') } a.box(b, 0, a.long, 11, 11.24, -.14, 0, '#dfe3e1')
  for (const [m0, m1] of [[.9, 6.6], [10.4, 16.8]] as const) for (const [h, tall] of [[1.1, 1.8], [4.1, 2.3], [7.9, 2.1]] as const) a.window(b, (m0 + m1) / 2, h, m1 - m0, tall, { split: [.17, .33, .5, .67, .83], rows: [.33, .66], frame: '#7c7466', glass: '#8ea0a0' })
  a.box(b, 7.1, 9.9, .2, 10.9, -.03, .1, '#b9c0bf'); a.window(b, 8.5, .25, 1.9, 2.2, { split: [.5], frame: '#5f7f94', glass: '#4d646b', k: -.06 }); for (const h of [4.2, 8]) a.window(b, 8.5, h, 1.2, 2, { rows: [.3], frame: FRAME, glass: GLASS, k: -.06 }); for (const h of [3.7, 7.4]) a.box(b, 6.6, 10.4, h - .18, h, -1.3, 0, '#c9cfcd')
  for (const h of [3.8, 7.5, 11.1]) for (const [m0, m1] of [[-1.3, 6.4], [9.9, 18.4]] as const) { a.box(b, m0, m1, h - .11, h + .11, -1.58, -1.4, BLUE); for (const m of [m0, m1]) a.box(b, m - .1, m + .1, h - .14, h + .14, -1.5, .1, BLUE) } for (const m of [-1.3, 6.4, 9.9, 18.4]) a.box(b, m - .1, m + .1, -.6, 11.2, -1.6, -1.38, BLUE); for (const m of [7.1, 9.9]) a.box(b, m - .1, m + .1, -.4, 11, -.5, -.3, BLUE)
  no(a.at(a.long - 3.6, -1.72), G + 10.1, -a.n[0], -a.n[1], NAVY, 1.9, '13'); a.box(b, 6.4, 10.6, -.8, .14, -3, 0, '#b9b5a8'); a.box(b, .4, 6.4, -.6, .5, -1.2, 0, '#b9ad96'); a.box(b, 10.6, 17.4, -.6, .5, -1.2, 0, '#b9ad96')
  // 지붕 위 초록 상자
  { const q = nw.quad(18.4, 26.6, 4, 10.8); b.volume(q, G + 12, G + 15.4, '#e4e7e4'); b.volume(q.map(([x, z]): Point => [x + (x - (-287)) * .06, z + (z - 284) * .06]), G + 15.4, G + 15.65, '#4f8f6d') }
  return { base: G - 1.5, top: G + 14.6, roof: G + 11.6 }
}
/** 15동 수리실험센터 */
export function lab15(t: Tools): Built {
  const { b, foot, no } = t, G = foot([-243, 293]), { a, one: sw, two: ne, L } = gable(t, L15, G, 7.6, 9.25, 'siding', '#e2e5e3', { edge: '#b9bfbd' }), w = { split: [.5], frame: '#dfe3e1', glass: '#5f8a88' }
  no(a.at(a.long / 2, -.1), G + 6.55, -a.n[0], -a.n[1], NAVY, .95, '건설환경연구소 수리실험센터'); for (const m of [2.2, 5.6, 9.6, 13]) if (m < a.long - 1) a.window(b, m, 4.1, 1.15, 1.5, w); a.window(b, 7.6, .9, 2.2, 1.2, w); a.box(b, 11, 12.2, .1, 2.2, -.08, .1, '#7d8b90')
  for (const s of [ne, sw]) { s.box(b, .8, L - .8, 5.3, 6.4, -.05, .06, '#566769'); for (let m = .8; m < L; m += 2.1) s.box(b, m, m + .1, 5.3, 6.4, -.09, 0, '#d9dddb'); for (let m = 6; m < L - 3; m += 8.4) { s.window(b, m, 1.9, 2.2, 1.7, w); s.box(b, m + 3.9, m + 4.04, -.5, 7.5, -.2, -.05, '#a63a34') } s.box(b, -.05, .1, -.5, 7.5, -.2, -.05, '#a63a34') }
  ne.box(b, 14, 16.2, 0, 2.2, -.9, -.05, '#c3c9c8'); sw.box(b, 24, 28, 0, 3.6, -.06, .1, '#8e9a9d')
  return { base: G - 1.5, top: G + 9.3, roof: G + 7.6 }
}
/** 14동 구조실험동 */
export function lab14(t: Tools): Built {
  const { b, foot } = t, G = foot([-272, 344]), { a, z, one, two, L } = gable(t, L14, G, 8.4, 10, 'siding', '#e2e5e3', { edge: '#b9bfbd' }), w = { split: [.5], frame: FRAME, glass: GLASS }
  for (const s of [one, two]) { s.box(b, .8, L - .8, 6.8, 8.1, -.05, .06, '#566769'); for (let m = .8; m < L; m += 2.5) s.box(b, m, m + .1, 6.8, 8.1, -.09, 0, '#d9dddb'); for (let m = .1; m < L; m += 6.3) s.box(b, m - .06, m + .06, -.5, 8.4, -.18, -.04, '#aeb5b3') }
  one.box(b, 26, 30.6, 0, 4.15, -.12, .1, '#6f7c7f'); for (let m = 26.6; m < 30.6; m += .6) one.box(b, m, m + .06, 0, 4.15, -.17, 0, '#5c686b'); one.box(b, 25.4, 31.2, 4.6, 4.85, -1.7, 0, '#8f6a52'); one.box(b, 8.6, 9.6, .1, 2.2, -.08, .1, '#6a7c86'); for (const m of [5.6, 12.4, 18.6, 38]) one.window(b, m, 1.4, 1.8, 1.2, w)
  for (const s of [a, z]) { s.window(b, 4, 4.4, 1.6, 1.3, w); s.window(b, s.long - 4, 4.4, 1.6, 1.3, w) } z.box(b, 6, 10, 0, 4.2, -.1, .1, '#7f8b8e')
  return { base: G - 1.5, top: G + 10, roof: G + 8.4 }
}
/** 24동 하이브리드구조실험센터: 회색 3층 연구동, 크림색 큰 시험동, 낮은 옆동 */
export function hybrid(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, G = foot(HYB.at(16, -6)), f = side(HYB.at(0), HYB.at(33.5), HYB.at(10, 20), G), D = 56, w = { split: [.33, .66], frame: '#4a5558', glass: '#6d8f92', edge: .08 }, office = f.quad(-.8, 5.8, 0, D + 5), hall = f.quad(5.8, 27.2, .05, D + 5), side3 = f.quad(27.2, 36.2, 1, 29), tail = f.quad(27.2, 33.8, 29, D - 5)
  const block = (r: Point[], top: number, skin: SkinId, tone: string, edge: string) => { wall([r], G - 1, G + top, skin, { down: true }); roof([r], G + top, tone, edge, .35); solids.push({ ring: r, top: G + top }) }
  block(office, 13.5, 'cement', '#c3c4bf', '#cfcdc5'); block(hall, 19.5, 'yellowboard', '#a5503f', '#e6e2c2'); block(side3, 15.5, 'yellowboard', '#57a7d6', '#e6e2c2'); block(tail, 12.5, 'yellowboard', '#63aedb', '#e6e2c2'); lip(office, G + 3.7, .1, '#8f8d87', .03); wall([f.quad(-.84, 5.82, -.04, D + 5.04)], G - 1, G + 3.6, 'cementdark', { down: true })
  f.prism(b, [[6, 19.6], [27, 19.6], [16.5, 20.9]], .3, D + 4.7, '#a5503f')
  // 앞: 큰 문, 창띠, 현판
  f.window(b, 16.5, 14.8, 19.6, 1.9, { split: Array.from({ length: 15 }, (_, i) => (i + 1) / 16), rows: [.5], frame: '#5b6668', glass: '#4a5f64' }); f.box(b, 9.6, 20.2, 0, 12.3, -.35, .1, '#d6d2b4'); f.box(b, 10.3, 19.6, 6, 11.5, -.42, .1, '#c0c5c5'); for (let h = 6.4; h < 11.5; h += .5) f.box(b, 10.3, 19.6, h, h + .05, -.46, 0, '#aab0b0'); f.box(b, 10.3, 19.6, 0, 6, -.4, .1, '#22282a'); f.box(b, 9.2, 20.6, 12.2, 12.6, -1.5, 0, '#d6d2b4')
  no(f.at(17, -.1), G + 18.1, -f.n[0], -f.n[1], '#234a86', 1.25, 'Hystec 하이브리드구조실험센터'); f.window(b, 30.4, 12.6, 5, 1.7, { split: [.2, .4, .6, .8], frame: '#5b6668', glass: '#4a5f64', k: 1 }); f.box(b, 28.2, 32.6, 0, 8, .9, 1.1, '#aeb5b6'); f.box(b, 27.8, 33, 8.3, 8.7, .1, 1, '#d6d2b4'); for (const h of [5.3, 9.1]) f.window(b, 2.4, h, 1.5, 1.6, { ...w, split: [.5] })
  // 옆: 세 층 창과 밝은 계단탑
  const s = side(f.at(-.8, 0), f.at(-.8, D + 5), f.at(4, 10), G); for (let i = 0; i < 12; i++) { const m = 5.2 + i * 4.75; if (Math.abs(m - 22.9) > 3 && m < D + 3) { for (const h of [5.1, 8.9]) s.window(b, m, h, 3.5, 1.6, w); s.window(b, m, 1.5, 2, .7, { split: [.5], frame: '#4a5558', glass: '#4a5f64' }) } } for (let m = 2.6; m < D; m += 9.5) s.box(b, m, m + .14, 0, 13.5, -.2, -.04, '#8b8d89')
  { const q = s.quad(20.8, 25, -1.3, 4); wall([q], G - 1, G + 15.3, 'stucco', { down: true }); roof([q], G + 15.3, '#d5d7d3', '#e6e7e3', .3); s.box(b, 22, 23.8, 2.8, 14.4, -1.38, -1.2, '#6d8f92'); for (let h = 2.8; h < 14.6; h += 1.45) s.box(b, 22, 23.8, h - .04, h + .04, -1.44, -1.2, '#dfe3e1'); s.box(b, 21.3, 24.5, 0, 2.5, -1.4, -1.2, '#3c4a4e'); s.box(b, 20.6, 25.2, 2.6, 2.8, -2.8, -1.2, '#c9cbc6') }
  no(s.at(3.4, -.1), G + 12.3, -s.n[0], -s.n[1], NAVY, 1.6, '24'); no(f.at(5.76, 14), G + 16.6, -s.n[0], -s.n[1], '#2c3238', 1.3, '하이브리드구조실험센터'); const up = side(f.at(5.8, 0), f.at(5.8, D + 5), f.at(12, 10), G); up.window(b, 34, 14.6, 44, 1.6, { split: Array.from({ length: 23 }, (_, i) => (i + 1) / 24), frame: '#5b6668', glass: '#4a5f64' })
  return { base: G - 1, top: G + 20.9, roof: G + 19.5 }
}
/** 84동 실내테니스장: 회색 가로 골판 벽에 흰 막 지붕을 둥글게 씌웠다 */
const TEN: Point[] = square([[-66, 343], [-93, 373], [-142.3, 327], [-115, 297.5]])
export function tennis(t: Tools): Built {
  const { b, foot, wall, solids } = t, G = foot([-76, 358]), s = side(TEN[0], TEN[1], TEN[2], G), ne = side(TEN[0], TEN[3], TEN[1], G), sw = side(TEN[1], TEN[2], TEN[0], G), nw = side(TEN[3], TEN[2], TEN[0], G), W = s.long, D = ne.long, E = 6.7, H = 11.3, up = (m: number) => { const f = Math.abs(m / W * 2 - 1); return E + (H - E) * Math.sqrt(Math.max(0, 1 - f ** 2.3)) }
  wall([TEN], G - 1.5, G + E, 'greysiding', { down: true }); const pts = (n: number, d = 0): Point[] => Array.from({ length: n + 1 }, (_, i): Point => { const m = W * (1 - Math.cos(Math.PI * i / n)) / 2; return [m, up(m) + d] })
  s.prism(b, [[0, E - .1], [W, E - .1], ...pts(28).reverse()], .05, D - .05, '#b4bbbd'); s.prism(b, [...pts(28, .05), ...pts(28, .3).reverse()], .6, D - .6, '#f1f3f2'); for (let k = 7; k < D - 3; k += 7.4) s.prism(b, [...pts(28, .28), ...pts(28, .42).reverse()], k, k + .3, '#dfe4e5'); for (const k of [-.12, D - .7]) s.prism(b, [...pts(28, -.15), ...pts(28, .38).reverse()], k, k + .8, '#c3c9ca')
  // 남동쪽: 활처럼 휜 유리, 띠창, 낮은 창
  for (const [q, glazed] of [[s, true], [nw, false]] as const) { if (glazed) { const top = (m: number) => Math.min(9.4, up(m) - .7), P: Point[] = []; for (let i = 0; i <= 16; i++) { const m = 10 + (W - 14) * i / 16; P.push([m, Math.max(6.35, 6.3 + (top(m) - 6.3) * Math.min(1, (m - 10) / 13))]) } q.prism(b, [[10, 6.2], [W - 4, 6.2], ...P.reverse()], -.06, .1, '#6f9d99'); for (let m = 11.6; m < W - 4; m += 1.6) { const h = 6.3 + (top(m) - 6.3) * Math.min(1, (m - 10) / 13); q.box(b, m - .04, m + .04, 6.2, h, -.11, 0, '#dfe4e3') } q.box(b, 10, W - 4, 7.2, 7.27, -.1, 0, '#dfe4e3') }
    for (let i = 0; i < 7; i++) q.window(b, 3 + i * 5.7, 3.6, i % 2 ? 2 : 3.6, 1.1, { split: i % 2 ? [.5] : [.25, .5], frame: '#c9cecd', glass: '#46575a' }); for (let i = 0; i < 6; i++) q.window(b, 3.4 + i * 5.9, 1.95, 2.6, .5, { split: [.5], frame: '#c9cecd', glass: '#7fb0a5' }); for (let m = .1; m < W; m += 6.7) q.box(b, m - .07, m + .07, -.4, E + 1.6, -.12, 0, '#a3abad') }
  // 둥근 흰 현관
  { const e: Point[] = Array.from({ length: 13 }, (_, i): Point => [18 - 1.9 * Math.cos(Math.PI * i / 12), 2.2 + .75 * Math.sin(Math.PI * i / 12)]); s.prism(b, [[16.1, -.4], [19.9, -.4], ...e.reverse()], -3, 0, '#eef0ee'); s.box(b, 16.7, 19.3, 0, 2.2, -3.06, -2.9, '#4d6066'); s.box(b, 17.95, 18.05, 0, 2.2, -3.1, -2.9, '#dfe3e1'); solids.push({ ring: s.quad(16.1, 19.9, -3, 0), top: G + 2.9 }) } for (const m of [9.6, 12.2, 22]) s.box(b, m - .55, m + .55, .15, 1.2, -1, -.4, '#dfe2df'); s.box(b, 0, W, -.5, .1, -.5, 0, '#4f9a72')
  // 긴 벽: 처마 밑 불투명한 창띠, 바닥 가까운 창
  for (const q of [ne, sw]) { for (let m = .5; m < D - 1; m += 1.9) q.window(b, m + .95, 5.05, 1.7, 1.15, { frame: '#c3cac8', glass: '#7d8988' }); for (let m = .1; m < D; m += 4.4) q.box(b, m - .05, m + .05, -.4, E, -.1, 0, '#a3abad') }
  for (const m of [8.4, 22.2, 29.6, 36.6, 43.8, 51, 58.2]) for (const q of [ne, sw]) { const c = D - m; q.box(b, c - 1.35, c + 1.35, .3, 1.35, -.07, .06, '#4b5558'); q.box(b, c - .55, c + .55, .36, 1.29, -.1, 0, '#74b8b0') }
  // 북쪽 끝 셔터문과 걸개
  { const m = D - 16.8; ne.box(b, m - .15, m + 4.15, 0, 3.75, -.1, .05, '#aeb6b8'); ne.box(b, m, m + 4, 0, 3.6, -.14, 0, '#d3d9da'); for (let h = .3; h < 3.6; h += .3) ne.box(b, m, m + 4, h, h + .03, -.17, 0, '#b3bbbd'); ne.box(b, m - 1.1, m - .35, .3, 3.5, -.12, 0, '#c97f9b') }
  solids.push({ ring: TEN, top: G + E }); return { base: G - 1.5, top: G + H, roof: G + E }
}
/** 18동 공동실험동의 벽과 툇마루. 툇마루는 [벽, 시작, 끝]이고 벽 앞 2.5m. 어느 벽에 있는지는 항공사진과 2025년 거리뷰: 본동은 앞·서쪽·동쪽, 별동은 마당 쪽(남쪽으로 4m 더 나감)과 두 동을 잇는 북동쪽 모퉁이 */
const PORCH = 2.5
function lab18plan(rings: Point[][], foot: (p: Point) => number) {
  return rings.map(([back, front, front2, back2], i) => {
    // 박공이 가로지르는 앞뒤를 짧은 벽으로 보고 편다
    const [p1, p2, p3, p0] = square([front, front2, back2, back]), G = foot(p1) + .3, long = side(p1, p2, p0, G), west = side(p1, p0, p2, G), east = side(p2, p3, p1, G), rear = side(p0, p3, p1, G), D = west.long, e = PORCH - .1
    const decks: [Side, number, number][] = i ? [[west, -4, D + e], [east, D - 6, D + 5]] : [[long, -e, long.long + e], [west, 0, D + e], [east, 0, D + e]]
    return { ring: [p0, p1, p2, p3], G, long, west, east, rear, D, decks }
  })
}
/** 18동 공동실험동: 회색 판 단층, 칸마다 남북으로 놓인 흰 박공, 둘레에 하늘색 기둥 툇마루 */
export function lab18(t: Tools): Built {
  const { b, foot, wall, solids, rings } = t, FRAME18 = '#59666c', DARK = '#4d6670', POST = '#a9bfca', FASCIA = '#a3b9c3', WOOD = '#8a4a3a'; let base = 1e9, top = 0
  for (const [at, { ring, G, long, west, east, rear, D, decks }] of lab18plan(rings, foot).entries()) {
    const n = Math.max(1, Math.round(long.long / 14)), w = long.long / n
    /** 툇마루 바닥. 옆면은 땅속까지 내려간다 */
    const floor = (s: Side, m0: number, m1: number, k0: number, k1: number, h: number, tone: string) => { let low = h - .3; for (let m = m0; m <= m1 + .01; m += (m1 - m0) / 8) for (const k of [k0, k1]) low = Math.min(low, foot(s.at(m, k)) - G - .3); s.box(b, m0, m1, low, h, k0, k1, tone) }
    wall([ring], G - 1.6, G + 3.3, 'greypanel', { down: true })
    for (let i = 0; i < n; i++) { for (const f of [0, 1]) long.prism(b, f ? [[(i + .5) * w, 5.3], [(i + 1) * w, 3.3], [(i + 1) * w, 3.48], [(i + .5) * w, 5.48]] : [[i * w, 3.3], [(i + .5) * w, 5.3], [(i + .5) * w, 5.48], [i * w, 3.48]], -.5, D + .5, '#e4e8e8'); long.prism(b, [[i * w, 3.28], [(i + 1) * w, 3.28], [(i + .5) * w, 5.3]], .02, D - .02, '#a4adb1') }
    // 박공의 세로 틀
    for (let i = 0; i < n; i++) for (let m = 1.2; m < w - .8; m += 1.28) long.box(b, i * w + m - .04, i * w + m + .04, 3.3, 5.24 - Math.abs(m - w / 2) / (w / 2) * 2, -.05, .1, '#77848a')
    for (const s of [long, west, east, rear]) {
      const mine = decks.filter(d => d[0] === s), covered = (m: number) => mine.some(([, m0, m1]) => m > m0 && m < m1), doors = s === long && !at ? [w, 2 * w, 3 * w] : [] // 문은 지붕골 아래마다 하나, 앞에 디딤단
      for (const [, m0, m1] of mine) {
        const long18 = m1 - m0, k = Math.round(long18 / 3.1); floor(s, m0, m1, -PORCH, 0, 0, WOOD)
        s.box(b, m0 - .1, m1 + .1, 2.75, 2.95, -PORCH - .1, 0, FASCIA); s.box(b, m0 - .1, m1 + .1, 2.5, 2.75, -PORCH, -PORCH + .2, POST); for (let j = 0; j <= k; j++) { const m = m0 + .1 + j * (long18 - .2) / k; s.box(b, m - .08, m + .08, 0, 2.6, -PORCH + .02, -PORCH + .18, POST) }
      }
      for (const m of doors) { floor(s, m - 1.7, m + 1.7, -PORCH - .6, -PORCH, -.15, '#96503f'); s.window(b, m, .02, 2.3, 2.3, { split: [.5], rows: [.86], frame: '#3f4b50', glass: '#3f5660' }) }
      const cells = Math.round(s.long / 3.1)
      if (mine.length) for (let j = 0; j < cells; j++) {
        const m = (j + .5) * s.long / cells; if (doors.some(d => Math.abs(d - m) < 2)) continue
        if (!covered(m)) { if (j % 2) s.window(b, m, .9, 1.6, 1.3, { split: [.5], frame: FRAME18, glass: DARK }); continue }
        if (at) s.window(b, m, .08, 2.5, 2.3, { split: [.5], frame: '#c9d5dc', glass: '#5d8aa3' }); else if (j % 3 === 1) s.window(b, m, .1, 1.7, 2.15, { split: [.5], frame: FRAME18, glass: DARK }); else s.window(b, m, .9, .75, 1.35, { frame: FRAME18, glass: DARK })
      } else for (let m = 3; m < s.long; m += 6.2) s.window(b, m, .9, 1.6, 1.3, { split: [.5], frame: FRAME18, glass: DARK })
    }
    solids.push({ ring, top: G + 3.4 }); base = Math.min(base, G - 1); top = Math.max(top, G + 5.1)
  }
  return { base, top, roof: top - 1.7 }
}
/** 공동실험동 터: 거리뷰에서 마당과 툇마루가 한 단 차이로 평평하다. 북쪽 가장자리는 사진이 없어 어림 */
export const labPads: Survey[] = [
  { ring: [[-127.4, -145.4], [-111.6, -122.6], [-105.6, -122.8], [-100.6, -126.4], [-70, -141.6], [-55.6, -120.4], [-49.4, -123.2], [-39, -131.2], [-49.6, -150.6], [-46.6, -159], [-54, -164.6], [-60.4, -167.4], [-72.4, -181], [-79.6, -179.2]], from: [-82, -134], soft: 3, spots: [[-82, -134, -.2]] },
]

/** 골이 난 컨테이너 */
const box = (k: Kit, x: number, z: number, yaw: number, w: number, tone: string, dark: string) => { k.box(x, z, w, 2.55, 2.4, tone, yaw, 0, true); const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, d: number): Point => [x + a * c + d * s, z - a * s + d * c]; for (let m = -w / 2 + .3; m < w / 2; m += .6) for (const d of [-1.22, 1.22]) k.box(...at(m, d), .22, 2.3, .06, dark, yaw, .12); for (const d of [-1.24, 1.24]) k.box(...at(0, d), 1.5, .9, .08, '#4b5a5f', yaw, 1.1) }
/** 파란 그물을 친 공사 울타리 */
const mesh = (k: Kit, p: Point[]) => { k.wall(p, 1.15, '#7f93d6', { thick: .06 }); k.bollards(p, 2.6, '#2f3f8c') }
const yaw = -Math.atan2(40.5, 31)
export const labYard: Partial<Yard> = {
  floors: [
    { ring: [[-276.4, 262.4], [-262, 262], [-234.4, 283.4], [-248.6, 297.6], [-214, 341], [-206, 332], [-178, 360], [-184, 386], [-216, 411], [-243, 384], [-262, 360], [-289, 321.6], [-302, 313.4], [-258, 281]], look: 'tan' },
    { ring: [[-184, 386], [-178, 360], [-163, 358], [-138, 382], [-124, 412], [-130, 432], [-148, 434]], look: 'tan' }, { ring: [[-250, 318], [-236, 312], [-216, 341], [-228, 352], [-246, 334]], look: 'sand' }, { ring: [[-326, 256], [-310, 247], [-296, 247], [-282, 239.6], [-277, 236], [-268.6, 247], [-276, 252], [-296, 268], [-318, 285], [-334, 277]], look: 'sand' },
    { ring: [[-276, 252], [-270, 249.6], [-264.4, 259.6], [-270.6, 264.4], [-314, 298], [-318, 285], [-296, 268]], look: 'grass' }, { ring: [[-259, 280.6], [-256.6, 283.4], [-300, 316.6], [-302, 313.4]], look: 'grass' }, { ring: PAVE4, look: 'brick' }, { ring: [[-249.6, 298], [-236.4, 287.4], [-235, 289], [-248, 300]], look: 'grass' }, { ring: [[-235, 288.4], [-233.4, 287.4], [-202.4, 328], [-204.4, 329.8]], look: 'grass' },
    { ring: [[-300, 217], [-276, 214], [-268, 219], [-254, 238], [-240, 259], [-231, 276], [-196, 322], [-174, 348], [-160, 357], [-178, 361], [-206, 331], [-235, 288], [-249, 273.6], [-264.4, 259.6], [-270, 251], [-283.4, 233.4], [-288, 231.4], [-300, 230]], look: 'asphalt' },
    // 4공학관 앞 풀밭과 벽돌 보도, 문으로 가는 길
    { ring: [[-279.6, 247.4], [-272, 253.6], [-265.6, 261], [-259.6, 267.8], [-255.4, 273], [-253.6, 278], [-259.6, 282], [-262, 281], [-272, 266.6], [-279, 262]], look: 'grass' }, { ring: [...WALK, [-246, 287], [-236, 281], [-249, 268], [-262, 252]], look: 'asphalt' }, { ring: [...WALK, ...beside(WALK, 2.9).reverse()], look: 'brick' }, { ring: [[-266.6, 271.4], [-264, 275], [-257.6, 270.4], [-260.2, 267]], look: 'slab' },
    // 5번 테니스장 가는 벽돌길, 앞마당
    { ring: [[-66, 341.8], [-58, 350], [-62, 364], [-80, 378], [-95, 374.4], [-93, 372.6]], look: 'brick' }, { ring: [[-83.6, 266], [-76, 266], [-73.6, 279], [-78, 289], [-88.6, 300.4], [-90, 304.6], [-88, 308.6], [-70, 324], [-56.4, 335.6], [-53.4, 341], [-58, 351], [-66.4, 341.6], [-112.6, 297.4], [-106, 294.6], [-98, 291], [-91, 280], [-86, 271]], look: 'tan' }, { ring: [[-66, 342.4], [-64.4, 340.8], [-113, 295.8], [-114.8, 297.4]], look: 'soil' }, { ring: [[-73.6, 279], [-78, 289], [-88.6, 300.4], [-90, 304.6], [-88, 308.6], [-70, 324], [-56.4, 335.6], [-54, 332], [-68, 319.6], [-85.6, 304.6], [-86, 302.4], [-64.6, 278.6]], look: 'grass' }, { ring: [[-77, 263.6], [-70, 268.6], [-63.6, 274.6], [-69, 280], [-74, 283], [-76, 274]], look: 'tan' },
    // 공동실험동 마당과 길가 소나무 풀밭
    { ring: [[-109, -122.4], [-69, -148.6], [-53, -121.4], [-56, -118.6], [-100, -120.4]], look: 'stone' }, { ring: [[-107, -121.6], [-98, -124.8], [-70, -124.8], [-65, -121], [-70, -120], [-98, -120.6]], look: 'grass' }, { ring: [[-121, -122.6], [-114, -121.2], [-98, -120.6], [-66, -120], [-66, -118], [-98, -118.6], [-114, -119], [-120.4, -120.6]], look: 'brick' }, { ring: [[-112, -119], [-98, -118.6], [-56, -117.6], [-56, -112], [-98, -112.4], [-112, -112.8], [-119, -114.4], [-119, -120.6]], look: 'asphalt' }, { ring: [[-133, -140], [-122, -149], [-110, -126], [-110, -121], [-122, -121]], look: 'stone' },
  ],
  lines: [...Array.from({ length: 9 }, (_, i) => line([[-286 + i * 1.62, 318.4 + i * 2.1], [-282.6 + i * 1.62, 315.8 + i * 2.1]], .12, WHITE)), ...Array.from({ length: 6 }, (_, i) => line([[-290.6 + i * 2.1, 313 - i * 1.55], [-287.8 + i * 2.1, 316.8 - i * 1.55]], .12, WHITE)), kerb([-76, 266], [-73.6, 279], [-78, 289], [-88.6, 300.4], [-90, 304.6], [-88, 308.6], [-70, 324], [-56.4, 335.6], [-53.4, 341]), kerb([-83.6, 266], [-86, 271], [-91, 280], [-98, 291], [-106, 294.6]), kerb([-268, 219], [-254, 238], [-240, 259], [-231, 276], [-196, 322]), kerb([-233, 287], [-202, 327.6]), ...dashes([-272, 236], [-240, 275]), ...dashes([-233, 281], [-187, 341]), ...bars([-281.6, 231.4], [-268, 221.6], [2.9, 4], 13, .6), ...bars([-259.4, 265], [-247.4, 256.2], [1.8, 2.5], 8, .5), ...hump([-264, 257.4], [-250.4, 247.8], [1.3, 1.8], 7), ...bars([-181.4, 372.6], [-174.6, 379.6], [-4, 3.8], 8, .45), ...[0, 1, 2, 3, 4, 5].map(i => line([[-256.6 + i * 2.1, 290.6 + i * 1.4], [-253.8 + i * 2.1, 286.4 + i * 1.4]], .12)), ...Array.from({ length: 12 }, (_, i) => line([[-172 + i * 1.95, 388 + i * 2.58], [-168 + i * 1.95, 385 + i * 2.58]], .12, WHITE)), ...Array.from({ length: 12 }, (_, i) => line([[-157 + i * 1.6, 375 + i * 3], [-152.4 + i * 1.6, 372.6 + i * 3]], .12, WHITE))],
  clear: [[[-136, -150], [-124, -152], [-80, -182], [-60, -164], [-46, -152], [-38, -130], [-46, -110], [-100, -110], [-136, -112]], [[-335, 230], [-302, 230], [-302, 214], [-270, 212], [-236, 258], [-190, 318], [-160, 350], [-122, 408], [-128, 438], [-180, 456], [-228, 424], [-262, 392], [-310, 330], [-318, 300], [-336, 280]], [[-114, 290], [-100, 288], [-88, 268], [-72, 266], [-68, 278], [-88, 303], [-52, 334], [-60, 372], [-92, 384], [-150, 328], [-122, 296]]],
  trees: [[-258, 273.6, 0, .95], [-265.6, 264.6, 0, .95], [-273.6, 256, 0, .8], [-254.6, 281.6, 11, .9], [-248.6, 295.4, 5, 1.5], [-239.4, 288.6, 5, 1.4], [-234.6, 285.6, 5, 1.6], ...row([-233, 290], [-223, 303], 6, 4, .5), [-278.7, 302.5, 0, .95], [-284, 301.4, 0, .95], [-291, 306.6, 5, 1.2], [-269.8, 289.4, 5, 1.1], [-290.6, 320, 3, 1], [-286, 325, 3, .9], [-281, 330.6, 5, 1.3], [-277, 336, 5, 1.4], [-256, 362.4, 0, .8], [-258, 372, 0, .9], [-250, 378, 0, .8], [-207, 334.6, 0, .9], [-203, 341, 0, .8], [-179.6, 391.4, 0, .5], [-174, 399, 0, .5], [-169.4, 405, 5, .7], [-165.4, 410, 0, .45],
    ...row([-247.4, 247], [-220, 281], 6, 3, .8), ...row([-222, 288], [-190, 330], 7, 8, 1), ...grove([[-246, 246], [-214, 286], [-182, 328], [-166, 346], [-160, 336], [-196, 286], [-234, 240]], 5.6, [0, 0, 3], 1.1), ...grove([[-312, 300], [-303, 316], [-306, 334], [-272, 378], [-262, 396], [-226, 426], [-236, 440], [-282, 404], [-322, 340], [-326, 306]], 7, [0, 0, 3], 1), ...grove([[-146, 350], [-128, 384], [-116, 410], [-120, 434], [-108, 430], [-104, 400], [-130, 346]], 7, [0, 0, 8], .9),
    // 실내테니스장 옆 메타세쿼이아 줄
    ...row([-65, 341], [-113, 296.6], 17, 7, 1.2), [-99, 284.6, 0, 1.2], [-104, 288.4, 0, 1.25], [-94.6, 276.6, 0, 1.15], [-91, 269, 0, 1.1], [-110, 291, 0, 1.1], ...row([-86.4, 306.6], [-55.6, 332.8], 14, 7, .74), ...row([-103, -122.6], [-69, -122.4], 9, 6, .62), ...grove([[-146, 326], [-118, 296], [-124, 290], [-154, 322]], 6, [0, 3], .85), ...grove([[-146, 332], [-96, 378], [-104, 386], [-154, 338]], 6, [0, 0, 3], .9)],
  hedges: [{ line: [[-273.4, 264.8], [-278.8, 268.8]], size: 1.7, gap: .8 }],
  build: k => {
    porch4(k)
    // 4공학관 옆 벽돌 굴뚝, 자전거 보관대, 가로등
    curb(k, WALK, [[-250, 277.4], [-258.4, 265.4]]); k.ball(-251.6, k.y(-251.6, 284) + 1.1, 284, 1.35, 1, 1, 1, 0, '#3f6236')
    k.box(-277.4, 261.6, 2.6, 2.5, 1.7, '#8a4d38', yaw, 0, true); k.box(-277.4, 261.6, 3, .18, 2.1, '#6f3d2d', yaw, 2.5); for (const m of [0, 2.6, 5.2]) { const x = -247.4 + m * .78, z = 292.6 - m * .62; k.box(x, z, .08, 2.1, .08, '#c9cecd', .67) } k.box(-243.6, 289, 7, .1, 2.2, '#4f8f7c', .67, 2.1); k.box(-286.4, 242.4, 5.4, 1.1, .06, '#6fa3c8', -.31, .9); for (const m of [-2.6, 2.6]) k.box(-286.4 + m * .95, 242.4 + m * .31, .08, 2.1, .08, '#8f9699'); k.globe(-196, 320); k.globe(-176, 356)
    // 갈림길 유리 게시판
    // 버스 정류장 둘: 유리 벽, 길 쪽으로 들린 유리 지붕, 갈색 보
    const panes: THREE.BufferGeometry[] = [], U = [.574, .819], N = [-.819, .574]
    for (const [x, z] of [[-263.6, 220.6], [-259, 227.2]] as const) {
      const y = k.y(x, z), at = (m: number, d: number): Point => [x + U[0] * m + N[0] * d, z + U[1] * m + N[1] * d]
      const pane = (p: number[][]) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => p[i]), 3)); g.computeVertexNormals(); panes.push(g) }
      const [a, c, f, g] = [at(-3.2, 0), at(3.2, 0), at(3.5, 1.9), at(-3.5, 1.9)]
      pane([[a[0], y + .3, a[1]], [c[0], y + .3, c[1]], [c[0], y + 2.3, c[1]], [a[0], y + 2.3, a[1]]]); pane([[a[0], y + 2.45, a[1]], [c[0], y + 2.45, c[1]], [f[0], y + 3.05, f[1]], [g[0], y + 3.05, g[1]]])
      for (const m of [-3.2, 3.2]) { const q = at(m, 1.1); pane([[at(m, 0)[0], y + .3, at(m, 0)[1]], [q[0], y + .3, q[1]], [q[0], y + 2.3, q[1]], [at(m, 0)[0], y + 2.3, at(m, 0)[1]]]) }
      for (const m of [-3.2, -1.07, 1.07, 3.2]) { k.box(...at(m, 0), .1, 2.5, .1, '#5d6664', -.96, 0, true); for (let i = 0; i < 4; i++) k.box(...at(m, .25 + i * .48), .09, .12, .5, '#5a4636', -.96, 2.42 + i * .15) }
      for (const [d, h] of [[0, 2.4], [0, .25], [.95, 2.7], [1.85, 2.96]]) k.box(...at(0, d), 6.7, .09, .09, '#5d6664', -.96, h)
      k.box(...at(0, .5), 4.6, .08, .42, '#4a4f4e', -.96, .44); for (const m of [-2, 2]) k.box(...at(m, .5), .08, .44, .36, '#4a4f4e', -.96)
    }
    k.out.push(new THREE.Mesh(mergeGeometries(panes), new THREE.MeshStandardMaterial({ color: '#b4d0cf', transparent: true, opacity: .3, roughness: .2, depthWrite: false, side: THREE.DoubleSide })))
    // 공사 울타리, 수로 실험 장치, 컨테이너와 콘크리트 보
    mesh(k, [[-256, 304], [-266, 302.6], [-274, 306], [-288, 317]]); mesh(k, [[-256, 304], [-250, 312], [-246, 326]]); mesh(k, [[-266, 333], [-250, 338], [-243, 346]])
    box(k, -258.4, 314.6, .65, 6, '#2f61b0', '#28549a'); box(k, -209.4, 340.6, yaw, 6, '#c3cac8', '#aab3b1'); box(k, -205.2, 335.4, yaw, 6, '#d5d9d7', '#bcc3c1'); box(k, -214.6, 366.4, .65, 6, '#2553b4', '#1f479b'); k.box(-261, 348.6, 2.6, 2.7, 7, '#e2e5e3', .65, 0, true); k.box(-255, 357, 2.6, 2.7, 6, '#e2e5e3', .65, 0, true)
    for (const [x, z] of [[-243, 330], [-238.6, 326.6], [-234.6, 332], [-239, 335.4]] as const) k.box(x, z, .3, 2.6, .3, '#3c4346', yaw); k.box(-238.8, 331, 8, 2.2, 6, '#3f4649', yaw, 2.6, true); for (const m of [-2.6, 0, 2.6]) k.box(-238.8 + m * .6, 331 + m * .78, .12, 2.3, 6.1, '#6b7477', yaw, 2.56); k.box(-243.4, 339.6, .5, 3.6, .5, '#e6e9e7', yaw); k.box(-233, 341.4, 6, 2.4, 3.4, '#1d2224', yaw, 0, true); k.box(-226, 344.6, 9, 2.2, .3, '#d19a34', yaw, 0, true); k.box(-229.6, 339.2, .3, 2.2, 7, '#d19a34', yaw, 0, true)
    // 눕혀 둔 긴 콘크리트 보
    const beam = (a: Point, c: Point, h: number, wide: number) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), y = -Math.atan2(c[1] - a[1], c[0] - a[0]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], at = (m: number, o: number): Point => [a[0] + u[0] * m + n[0] * o, a[1] + u[1] * m + n[1] * o]; k.box(...at(d / 2, 0), d, h - .3, .35, '#cfcfc8', y, .2, true); k.box(...at(d / 2, 0), d, .22, wide, '#dcdcd5', y, h - .2); k.box(...at(d / 2, 0), d, .3, wide * .7, '#c3c3bb', y); for (let m = .3; m < d; m += 4) k.box(...at(m, 0), .3, h - .3, wide * .85, '#d5d5ce', y, .1) }
    beam([-257, 356], [-229, 386], 3.1, 1.8); beam([-219, 358], [-203.6, 344], 1.7, 2.2); for (const i of [0, 1]) k.box(-211 + i * 1.4, 359.4 - i * .4, 9, .5, .6, '#e9ebe8', .74, 0, true)
    // 둥근 모서리의 흰 연구동
    { const c = CABIN, W = 10, g = k.y(-232, 390), s = side(c.at(0), c.at(c.long), c.at(5, 5), g), e = side(c.at(0), c.at(0, W), c.at(5, 5), g), P: Point[] = [[0, -.5], [0, 5], [.35, 6.2], [1.3, 7], [2.6, 7.3], [W - 2.6, 7.3], [W - 1.3, 7], [W - .35, 6.2], [W, 5], [W, -.5]]; e.prism(k.b, P, 0, c.long, '#eceeec'); for (let m = .3; m < c.long; m += .75) e.prism(k.b, P.map(([a, h]): Point => [a + (a < W / 2 ? -.06 : .06), h > 5 ? h + .06 : h]), m, m + .16, '#dfe3e1'); const o = side(c.at(0, W), c.at(c.long, W), c.at(5, 5), g); for (const q of [s, o]) { q.box(k.b, 1, c.long - 1, 4.1, 6, -.12, .3, '#dfe3e1'); for (let i = 0; i < 4; i++) q.window(k.b, 4.4 + i * 6.8, 4.3, 5.8, 1.5, { split: [.33, .66], frame: '#4a5356', glass: '#5b7278', k: -.14 }); q.window(k.b, 6, .1, 2.6, 2.1, { split: [.5], frame: '#4a5356', glass: '#5b7278', k: -.1 }) } k.blocks.push({ ring: c.quad(0, c.long, 0, W), top: g + 7.3, bottom: g - 1 }) }
    for (const [x, z] of [[-248, 344], [-244, 348], [-246, 351], [-250.6, 354]] as const) k.rock(x, z, 1.1, '#b9b3a3')
    // 공동실험동 툇마루: 한 단 올라선다
    for (const { G, decks } of lab18plan(byId.get('n-lab18')!.rings!, p => k.soil(...p))) for (const [s, m0, m1] of decks) k.deck(s.quad(m0, m1, -PORCH, .1), () => G)
    // 공동실험동 들머리: 파란 안내 기둥과 차단기
    k.box(-65.4, -121.6, .9, 3.4, .5, '#3d6fa8', .5, 0, true); k.box(-59.6, -123.4, .5, 1.2, .5, '#8d9599', .5, 0, true); k.box(-61.8, -122.2, 4.2, .12, .1, '#e6e8e6', .5, 1); k.bollards([[-57, -124], [-55.6, -122]], 1.2, '#c2553c')
    // 바깥 테니스장: 아래를 가린 초록 울타리
    // 테니스장 옆 회색 가건물과 조명 기둥. 높이는 어림
    const lift = Math.max(0, k.y(-72.6, 268.6) - k.y(-67, 270.4)); k.box(-67, 270.4, 10, 2.6 + lift, 4.6, '#b9c0c2', -.66, 0, true); k.box(-67, 270.4, 10.5, .16, 5.1, '#e3e7e8', -.66, 2.6 + lift); for (const m of [-2.6, 1.4]) k.box(-67 + m * .79 - 1.44, 270.4 + m * .61 + 1.86, 1.1, .8, .08, '#4d5c62', -.66, k.y(-72.6, 268.6) + 1.2 - k.y(-67 + m * .79 - 1.44, 270.4 + m * .61 + 1.86))
    for (const [x, z] of [[-72.6, 282.4], [-86.4, 299.6]] as Point[]) { const y = k.y(x, z); k.pole(x, z, 11); k.b.box(2.4, .16, .3, x, y + 8.4, z, '#59646a', .8); k.b.box(.6, .3, .5, x - .8, y + 8.3, z + .8, '#dfe3e1', .8); k.b.box(.6, .3, .5, x + .8, y + 8.3, z - .8, '#dfe3e1', .8) }
    // 실내테니스장 앞
    k.planter(-76.6, 361.6, 1.4, .5); k.box(-66.4, 356, .6, 1, .6, '#c9ccc8', 0, 0, true)
  },
}
