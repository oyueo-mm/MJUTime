import * as THREE from 'three'
import type { Point } from '../campus'
import type { Built, Tools } from './buildings'
import type { Kit, Yard } from '../yards'
import { bars, grove, kerb, line, row, type Line, type Tree } from './draw'
import { along } from './bluff'
import { boulders } from './eng'
import { net } from './net'
import { curb } from './curb'
import { yews } from './topiary'
import { arc, side, type Side } from './side'
import { Sheets, type Look } from '../library'

const CREAM = '#e9e6dc', TRIM = '#f2f0e8', frame = '#4a4f52', glass = '#56666c', PEACH = '#c99a7c'
// 디자인관: 북동쪽 끝에서 꺾인 흰 3층, 돌판을 붙인 작업동, 톱니 지붕 전시장
const N: Point[] = [[-75.8, 31], [-53.1, 63], [-48.9, 71.6], [-60, 71], [-64.7, 62.4], [-82.8, 36.8]], S: Point[] = [[-48.9, 71.6], [-88.4, 102.2], [-93.6, 95.6], [-66.2, 74.7], [-60, 66]], TOWER = arc(-64.6, 69.4, 6.2, 8, 308, 5)
const HALL: Point[] = [[-80.9, 66.7], [-118, 96.4], [-108.6, 108.1], [-71.4, 78.9]], SAW: Point[] = [[-102.8, 103], [-95.2, 112.9], [-111, 125.2], [-118.6, 115.3]], PORCH: Point[] = [[-88.6, 102.4], [-97.4, 109.2], [-103, 102.2], [-94, 95]], LEAN: Point[] = [[-114.2, 101.6], [-130.6, 114.4], [-126, 121], [-109.4, 108.2]]
// 건축관: 부채꼴 강당, 주황 상자, 모래색 5층, 발코니가 있는 흰 3층
const FAN: Point[] = [[-133, 113.6], [-126, 121], [-122, 127], [-126.8, 135.9], [-133, 138.4], [-140.6, 139], [-142.6, 131.4], [-147.4, 121]], BOX: Point[] = [[-138.7, 106.3], [-152.1, 117], [-148, 122.1], [-133.6, 113.2]], LINK: Point[] = [[-118.6, 115.3], [-111, 125.2], [-122, 130.4], [-126, 120.6]]
const SAND: Point[] = [[-160.1, 120.1], [-196.9, 147.9], [-189.8, 157.3], [-152.9, 129.6]], LONG: Point[] = [[-189.5, 180], [-144.7, 145.3], [-152.8, 135], [-181.5, 157.4], [-188, 171]], WEST: Point[] = [[-223.2, 141.4], [-197.6, 173.8], [-195.6, 172.4], [-189.5, 180], [-181.5, 162.1], [-194.8, 160.9], [-215.3, 135.2]], KNOB = arc(-189.6, 164.4, 6.4, 20, 320, 5), HALLWAY: Point[] = [[-144.7, 145.3], [-137, 139.4], [-143, 131.6], [-150.6, 137.6]]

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
  gallery(t, ne, [3.35, 6.55], E, 5, { m0: 4.3, m1: ne.long - 3.1, ground: 1.45, flip: true }); gallery(t, se, [3.35, 6.55], E, 5, { m1: se.long - 7.4, ground: .95, flip: true })
  for (const h of [4.75, 7.95]) { se.window(b, se.long - 4.4, h, 3, 1.25, { split: [.5], frame, glass }); if (h > 6) top.window(b, 7, h, 2, 1.2, { split: [.5], frame, glass }) } se.window(b, se.long - 4.4, .95, 3.2, 1.4, { split: [.33, .66], frame, glass })
  for (let i = 0; i < 7; i++) for (const h of [3.7, 7.1]) back.window(b, 2.55 + i * 4.35, h, 3.75, 1.95, { split: [.25, .5, .75], rows: [.3], frame: '#8f918b', glass: '#454b4b' }); for (const m of [4.72, 13.42, 22.1]) back.box(b, m - .07, m + .07, 1.2, E - .2, -.2, -.04, '#4b3d33')
  // 북쪽 끝 바깥 계단: 층마다 난간벽
  { const pillar = (m: number, k: number, h: number) => top.box(b, m - .16, m + .16, -.4, h, k - .16, k + .16, CREAM), g = foot(top.at(2.5, -1.4)) - G
    for (const h of [6.55, 9.8]) { top.box(b, -.1, 5.2, h - .28, h, -2.7, 0, CREAM); top.box(b, -.1, 5.2, h - .4, h + .95, -2.85, -2.67, CREAM); for (const [m0, m1] of [[-.25, -.07], [5.17, 5.35]]) top.box(b, m0, m1, h - .4, h + .95, -2.85, 0, CREAM); for (const v of [.1, 1.12]) top.box(b, -.27, 5.37, h + v, h + v + .05, -2.87, v > 1 ? -2.81 : -2.6, v > 1 ? '#8f9490' : '#c9c5b8'); top.box(b, -.27, -.21, h + 1.12, h + 1.17, -2.85, 0, '#8f9490'); if (h < 9) top.box(b, 3.6, 4.5, h, h + 2.1, -.08, .05, '#3f474a') }
    pillar(.3, -2.5, 10); pillar(4.9, -2.5, 10); top.box(b, .4, 1.4, g, g + 2.1, -.08, .05, '#3f474a')
    // 층 사이를 오르는 계단: 옆에서 보면 톱니, 밑은 비스듬한 판
    for (const [h0, h1, k0] of [[g, 6.55, -1.35], [6.55, 9.8, -2.55]] as const) { const n = 18, up = (h1 - h0) / n, run = 3.9 / n, teeth: Point[] = [[.9, h0]]; for (let q = 0; q < n; q++) teeth.push([.9 + q * run, h0 + (q + 1) * up], [.9 + (q + 1) * run, h0 + (q + 1) * up]); teeth.push([4.8, h1 - .35], [1.25, h0]); top.prism(b, teeth, k0, k0 + 1.15, '#cfcabd') } }
  ne.window(b, 2.4, 7.6, 2.3, 1.3, { split: [.5], rows: [.35], frame: '#a9ada8', glass })
  // 꺾이는 모서리: 세 짝 유리문, 세 층을 잇는 좁은 창, 파란 번호
  { const m = ne.long - 1.6, g = foot(ne.at(m, -1)) - G; ne.box(b, m - 1.5, m + 1.5, g, g + 2.6, -.1, .1, '#6f9088'); for (const d of [-1.5, -.6, .5, 1.42]) ne.box(b, m + d, m + d + .09, g, g + 2.6, -.16, 0, '#b9cfc6'); ne.box(b, m - 1.5, m + 1.5, g + 2, g + 2.08, -.16, 0, '#b9cfc6'); end.box(b, .7, 1.95, g, E - .6, -.02, .1, '#d9d5c8'); for (const h of [g + .1, 3.7, 7]) end.window(b, 1.32, h, 1.05, 2.1, { rows: [.35], frame: '#8b8d86', glass }); no(end.at(5.6, -.1), G + 8.5, -end.n[0], -end.n[1], '#3f6fb5', 1.9, '12') }
  for (const [i, j] of [[2, 3], [3, 4]] as const) { const q = side(TOWER[i], TOWER[j], TOWER[0], G); for (const h of [3.8, 7.6]) q.window(b, q.long / 2, h, i < 3 ? 3 : 2.4, i < 3 ? 2 : .5, { split: [.33, .66], frame, glass }) }
  // ── 회색 돌판 작업동
  { block(HALL, 9.5, 'greystone', '#f3f4f2', '#dfe1de', .35); const s = side(HALL[0], HALL[1], HALL[3], G), w = side(HALL[1], HALL[2], HALL[0], G), e = side(HALL[0], HALL[3], HALL[1], G); for (let i = 0; i < 10; i++) for (const h of [3.7, 6.75]) s.window(b, 1.9 + i * 3.88, h, 2.05, 1.35, { split: [.5], frame: '#33383b', glass: '#465459', edge: .06, shade: true }); for (let i = 0; i < 6; i++) s.box(b, 3.75 + i * 7.76, 3.93 + i * 7.76, 2.6, 8.9, -.2, -.04, '#7f8485'); for (const m of [2.6, 6.4, 10.4]) w.window(b, m, 6.75, 2.05, 1.35, { split: [.5], frame: '#33383b', glass: '#465459' })
    // 서쪽 모서리: 움푹한 문, 그 위 큰 창, 가로로 긴 작은 창
    { const g = foot(s.at(45, -1)) - G; s.box(b, 43.6, 46.3, g, g + 2.75, -.03, .1, '#23292b'); for (const m of [43.45, 46.3]) s.box(b, m, m + .15, g, g + 2.8, -.1, .1, '#b4b8b6'); s.box(b, 43.45, 46.45, g + 2.75, g + 2.9, -.1, .1, '#b4b8b6'); s.box(b, 43.4, 46.5, g - .2, g + .12, -.5, 0, '#c9c5b6'); s.window(b, 45, g + .1, 1.7, 2.3, { split: [.5], frame: '#8d979a', glass: '#465459', k: -.04 }); s.window(b, 45, 6.6, 2.3, 1.75, { split: [.5], frame: '#33383b', glass: '#465459', edge: .06 }); for (const h of [4.9, 7.7]) s.window(b, 40.9, h, 2, .55, { split: [.5], frame: '#33383b', glass: '#465459', edge: .06 }); s.box(b, 0, s.long, g - .4, g + .14, -.12, 0, '#cfcabb') }
    // 동쪽 모서리 쇠 계단
    e.box(b, 1, 4.6, 5.6, 5.75, -3, -.1, '#7f8a90'); for (const m of [1, 4.6]) for (const k of [-3, -.2]) e.box(b, m - .08, m + .08, 2, 9, k - .08, k + .08, '#75828a'); for (const h of [6.2, 6.7]) e.box(b, 1, 4.6, h, h + .05, -3.03, -2.97, '#8f999e'); for (let i = 0; i < 9; i++) e.box(b, 4.6 + i * .36, 4.96 + i * .36, 5.5 - i * .33, 5.58 - i * .33, -2.4, -1, '#75828a'); for (const k of [-3, -.2]) e.box(b, 1, 4.6, 8.86, 9.02, k - .08, k + .08, '#75828a'); for (const m of [1, 4.6]) e.box(b, m - .08, m + .08, 8.86, 9.02, -3, -.2, '#75828a'); for (let m = 1.2; m < 4.6; m += .28) e.box(b, m, m + .04, 5.75, 6.75, -3.02, -2.98, '#8f999e'); for (let k = -2.8; k < -.2; k += .3) e.box(b, .98, 1.02, 5.75, 6.75, k, k + .04, '#8f999e'); e.box(b, 1.5, 3.6, 5.75, 7.1, -1.9, -.9, '#8b9294') }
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
  { const s = side(BOX[0], BOX[1], BOX[2], G), y = foot(s.at(9, -3)) - G; for (const [m0, m1, h, n] of [[5, 11, 0, 3], [11.1, 17, 0, 2]] as const) for (let i = 0; i < n; i++) { const h0 = y + h + i * 2.62; s.box(b, m0, m1, h0, h0 + 2.5, -3.2 + (n > 2 ? .5 : 0), -.5, '#8d9996'); for (let m = m0 + .15; m < m1; m += .32) s.box(b, m, m + .14, h0 + .12, h0 + 2.4, -3.26 + (n > 2 ? .5 : 0), -3.1 + (n > 2 ? .5 : 0), '#7c8986'); s.box(b, m0, m1, h0 + 2.42, h0 + 2.54, -3.28 + (n > 2 ? .5 : 0), -.5, '#857160'); s.window(b, (m0 + m1) / 2 + 1.5, h0 + .95, 1.5, 1.1, { split: [.33, .66], frame: '#c9cdca', glass: '#3f4b50', k: -3.3 + (n > 2 ? .5 : 0) }); if (m1 > 12) { const q = side(s.at(m1, -3.2), s.at(m1, -.5), s.at(m0, -1), G); q.window(b, 1.35, h0 + .95, 1.1, 1.1, { split: [.5], frame: '#c9cdca', glass: '#3f4b50' }) } } solids.push({ ring: s.quad(5, 17, -3.2, -.3), top: G + y + 5.2 })
    // 아래 컨테이너의 열린 창고 문
    s.box(b, 6.2, 7.6, y + .15, y + 2.2, -2.8, -2.6, '#1d2122'); for (const m of [6.1, 7.6]) s.box(b, m, m + .08, y + .15, y + 2.2, -3.5, -2.7, '#7c8986')
    // 동쪽 끝: 검은 두 짝 문과 쇠 계단
    s.box(b, .9, 2.7, y, y + 2.4, -.1, .1, '#2b3033'); s.box(b, 1.77, 1.83, y, y + 2.4, -.14, 0, '#4b5256'); s.box(b, 3, 5, y + 3.3, y + 3.42, -3.6, -.1, '#7f8b90'); for (const [m, k] of [[3, -3.6], [5, -3.6], [3, -.2]]) s.box(b, m - .06, m + .06, y, y + 4.4, k - .06, k + .06, '#6b767a'); for (const h of [3.85, 4.35]) { s.box(b, 3, 5, y + h, y + h + .05, -3.62, -3.57, '#a9b1b3'); s.box(b, 2.97, 3.02, y + h, y + h + .05, -3.6, -.1, '#a9b1b3') } { // 컨테이너 앞을 타고 서쪽으로 오르는 계단과 위 참
        const K = -4.35, steel = '#8c989c', rail = '#a3adb0', n = 16, run = .25, up = 3.3 / n; for (let i = 0; i < n; i++) { const m = 3.4 + i * run; s.box(b, m, m + .27, y + up * (i + 1) - .05, y + up * (i + 1), K, -3.3, steel); for (const k of [K, -3.36]) { s.box(b, m, m + run + .02, y + up * i - .06, y + up * i + .2, k, k + .06, steel); s.box(b, m, m + run + .02, y + up * i + 1.05, y + up * i + 1.27, k, k + .05, rail); if (i % 3 === 0) s.box(b, m, m + .05, y + up * i, y + up * i + 1.15, k, k + .05, rail) } }
        s.box(b, 7.4, 9.4, y + 3.2, y + 3.32, K, -2.6, steel); for (const h of [3.85, 4.35]) { s.box(b, 7.4, 9.4, y + h, y + h + .05, K, K + .05, rail); s.box(b, 9.35, 9.4, y + h, y + h + .05, K, -2.7, rail) } for (const m of [7.4, 9.34]) s.box(b, m, m + .07, y, y + 4.4, K, K + .07, steel); solids.push({ ring: s.quad(3.6, 9.4, K, -3.2), top: G + y + 4, bottom: G + y - 1 }) }
    const e = side(BOX[1], BOX[2], BOX[0], G); e.window(b, 3.2, 5.2, 1.2, 1, { split: [.5], frame: '#3b3f40', glass }); e.window(b, 3.2, 8.4, 1.2, 1, { split: [.5], frame: '#3b3f40', glass }) }
  // ── 모래색 5층: 아래는 회색 띠, 북동쪽 모서리는 유리 계단탑
  { const top = 15.5, s = side(SAND[0], SAND[1], SAND[2], G), e = side(SAND[0], SAND[3], SAND[1], G), w = side(SAND[1], SAND[2], SAND[0], G), y = side(SAND[3], SAND[2], SAND[0], G), rows = [-1, 2.25, 5.45, 8.7, 11.9]
    block(SAND, top, 'sandstone', '#57ab80', '#d9d2bd', .5); lip(SAND, G + 5, .12, '#8d8672', .05); wall([s.quad(4.2, s.long + .03, -.04, .2)], low, G + 4.9, 'cement', { down: true })
    for (let i = 0; i < 11; i++) for (const h of rows) { const m = 9.6 + i * 3.25; if (G + h + .3 > foot(s.at(m, -1.2)) && m < s.long - 1 && (h > 2 || m > 27)) s.window(b, m, h, h > 11 ? 1.7 : 1.5, h > 11 ? 1.7 : 1.55, { split: [.5], rows: [.35], frame: '#5d5a50', glass: '#5b6a6d', shade: true }); if (h > 2 && m < s.long - 1) { s.box(b, m - .95, m + .95, h - .2, h - .06, -.12, 0, '#a5916e'); y.window(b, m - 4, h, 1.5, 1.5, { split: [.5], frame: '#5d5a50', glass: '#5b6a6d' }) } }
    for (const h of [5.6, 8.7, 11.9]) s.window(b, 5.8, h + .3, 1, .55, { split: [.5], frame: '#5d5a50', glass }); for (const h of [5.4, 8.6, 11.8]) { e.window(b, 8, h, 1.1, 1, { split: [.5], frame: '#5d5a50', glass }); e.window(b, 10.6, h, 1.1, 1, { split: [.5], frame: '#5d5a50', glass }) } for (const m of [7.7, 23.6, 38.4]) s.box(b, m, m + .14, 2, top, -.2, -.05, '#c9c3ae')
    const q: Point[] = [e.at(-.25, -.25), s.at(4, -.25), s.at(4, 1), e.at(6.2, 1), e.at(6.2, -.25)], face = (f: Side, m0: number, m1: number, n: number) => { for (let i = -1; i < 6; i++) f.box(b, m0, m1, 2.6 + i * 1.98, 4.5 + i * 1.98, -.3, -.2, i % 2 ? '#7f9aa0' : '#6b858c'); for (let i = 0; i <= n; i++) f.box(b, m0 + (m1 - m0) * i / n - .05, m0 + (m1 - m0) * i / n + .05, -.4, 14.4, -.4, -.2, '#565f62'); for (let i = -1; i <= 6; i++) f.box(b, m0, m1, 2.45 + i * 1.98, 2.62 + i * 1.98, -.42, -.2, '#565f62') }
    b.volume(q, low, G + 2.5, '#8f8c80'); b.volume(q, G + 2.5, G + 14.4, '#4f6268'); face(e, -.25, 6.2, 5); face(s, -.25, 4, 3)
    // 뒷길 쪽 벽 밑 지하 채광 턱: 회색 벽 위에 비스듬한 모래색 덮개. 거리뷰
    s.box(b, 4.6, 26, -4, 1.75, -1.1, 0, '#a9aba7'); s.box(b, 4.6, 26, 1.42, 1.62, -1.13, -1.08, '#4b4d48'); e.prism(b, [[-1.32, 1.68], [.02, 2.12], [.02, 2.2], [-1.32, 1.78]], 4.5, 26.1, '#b3a586'); for (let m = 6.5; m < 26; m += 1.95) e.prism(b, [[-1.33, 1.75], [.02, 2.17], [.02, 2.215], [-1.33, 1.795]], m, m + .05, '#d6d0be'); solids.push({ ring: s.quad(4.6, 26, -1.2, 0), top: G + 2.1 })
    // 서쪽 끝 비상계단
    for (let h = 1.4; h < 14; h += 3.2) { w.box(b, 5, 11.2, h, h + .15, -2.4, 0, '#6b7274'); for (const o of [.5, 1]) w.box(b, 5, 11.2, h + o, h + o + .05, -2.42, -2.36, '#7b8385') } for (const m of [5, 8, 11.2]) w.box(b, m - .08, m + .08, -2, 15.6, -2.45, -2.3, '#5d6466') }
  // ── 흰 3층 두 날개
  { const y0 = -1.9, top = 8.3, f = side(LONG[0], LONG[1], LONG[2], G); block(LONG, top, 'stucco'); block(WEST, top, 'stucco'); block(KNOB, 10.2, 'stucco', '#a8d59a'); gallery(t, f, [y0 + 3.35, y0 + 6.3], top, 5.6, { m0: 1.4, m1: f.long - 6.6 })
    // 아래층: 문턱 높은 테라스
    f.box(b, 12.2, f.long - 6.6, y0 - 1.9, y0 + .25, -1.5, 0, CREAM); for (let i = 0; i < 9; i++) { const m = 1.4 + i * 5.41; if (m < f.long - 8 && i < 2) f.window(b, m + 2.6, y0 + .9, 3, 1.6, { split: [.33, .66], rows: [.3], frame, glass }); else if (m < f.long - 8) { f.box(b, m, m + 1.35, y0, y0 + 1.15, -1.56, -1.4, CREAM); f.box(b, m + 1.35, m + 5.41, y0 + 1, y0 + 1.08, -1.5, -1.42, TRIM); f.window(b, m + 3.1, y0 + 1, 2.7, 1.35, { split: [.33, .66], frame, glass }) } } for (let q = 0; q < 5; q++) { const m = 4 + q * 2.05, y = foot(side(WEST[6], WEST[5], WEST[0], G).at(m, -1.4)) - G, v = side(WEST[6], WEST[5], WEST[0], G); v.box(b, m, m + 1.7, y + .1, y + 1.75, -1.9, -1, '#e4e5e1'); for (const o of [.08, .9]) v.box(b, m + o, m + o + .72, y + .35, y + 1.45, -1.94, -1.88, '#33393b'); v.box(b, m, m + 1.7, y - .3, y + .1, -1.95, -.95, '#8d9294') } no(f.at(f.long - 4.4, -.06), G + top - 1.5, -f.n[0], -f.n[1], '#a3a6a2', 1.05, '건축대학')
    const w = side(WEST[0], WEST[1], WEST[5], G), z = side(WEST[2], WEST[3], WEST[5], G), n = side(WEST[6], WEST[0], WEST[1], G), i0 = side(WEST[6], WEST[5], WEST[0], G); for (let i = 0; i < 11; i++) for (const [h, tall] of [[-1.9, 1.4], [1.15, 1.35], [4.1, 1.35]] as const) { const m = 2.4 + i * 3.45; if (m < i0.long - 1) i0.window(b, m, h, 3.05, tall + .1, { split: [.25, .5, .75], frame, glass: '#46525a' }) } gallery(t, w, [-1.5, 1.45, 4.4], top, 5.6, { m0: 2.9, m1: w.long - 3.2 }); { const n = Math.round((w.long - 6.1) / 5.6), d = (w.long - 6.1) / n; for (let i = 0; i < n; i++) { const m = 2.9 + i * d; w.box(b, m - .75, m + .75, -5.2, -3.1, -1.56, -1.4, CREAM); for (const h of [-3.75, -3.2]) w.box(b, m + .75, m + d - .75, h, h + .07, -1.52, -1.45, TRIM); w.box(b, m - .07, m + .07, -5, -2, -1.4, 0, CREAM); w.window(b, m + d * .4, -3.45, d * .5, 1.3, { split: [.33, .66], frame, glass }); w.window(b, m + d * .82, -4.2, .8, 2.1, { rows: [.45], frame, glass }) } } for (const h of [-3.3, -.6, 2.35, 5.4]) w.window(b, 1.6, h, 2.2, 1.35, { split: [.33, .66], frame, glass })
    { const g = foot(z.at(1, -1)) - G; z.box(b, .25, 1.85, g, top - .8, -.03, .1, '#cfcabc'); z.box(b, .4, 1.7, g, g + 2.3, -.1, .1, '#3d474a'); z.box(b, .5, 1.05, g + .1, g + 2, -.14, 0, '#7c9499'); for (const h of [g + 3, g + 5.9]) if (h < top - 2.2) z.window(b, 1.05, h, 1.25, 1.9, { split: [.5], rows: [.35], frame: '#c5c9c4', glass: '#7f9fae' }) }
    // 북쪽 끝: 벌어진 계단참과 문
    // 거리뷰 네 자리로 잰 계단탑: 벽을 따라 오르내리고 가운데서 꺾인다. 깊이 2.9m, 너비 5.5m
    { const g = foot(n.at(2.6, -2)) - G, D = -2.9; n.box(b, -.4, 6, g - .5, g + .1, D - .5, 0, '#a9a59a'); n.box(b, .5, 1.6, g + .1, g + 2.2, -.08, .05, '#3f474a'); n.box(b, 2.4, 4, g, 1, -1.65, -1.3, CREAM); n.box(b, 2.5, 4.1, g, -1.35, D + .15, D + .4, CREAM); solids.push({ ring: n.quad(2.4, 4.2, D, 0), top: G + 1 })
      for (const h of [.2, 3.15, 6.2]) { const mid = h - 1.5, path: Point[] = [[0, h], [1.8, h], [4.1, mid], [5.5, mid]], strip = (up0: number, up1: number): Point[] => [...path.map(([m, y]): Point => [m, y + up0]), ...[...path].reverse().map(([m, y]): Point => [m, y + up1])]
        n.prism(b, strip(-.32, .95), D, D + .15, CREAM); n.prism(b, strip(1.08, 1.13), D + .04, D + .09, '#8f9490'); n.prism(b, strip(.28, .31), D - .02, D, '#bdb9ac'); n.prism(b, strip(-.26, 0), D + .15, -1.5, '#d3cec1')
        n.box(b, 0, 1.8, h - .26, h, -1.5, 0, '#d3cec1'); n.box(b, 4.1, 5.5, mid - .26, mid, -1.5, 0, '#d3cec1'); n.prism(b, [[1.8, h - 3.2], [4.1, mid - .26], [4.1, mid], [1.8, h - 2.95]], -1.4, -.05, '#d3cec1')
        n.box(b, 0, .15, h - .32, h + .95, D, 0, CREAM); n.box(b, 5.35, 5.5, mid - .32, mid + .95, D, 0, CREAM); n.box(b, 5.4, 5.45, mid + 1.08, mid + 1.13, D, 0, '#8f9490'); if (h < 6) { n.box(b, .5, 1.6, h, h + 2.1, -.08, .05, '#3f474a') } } } }
  // ── 건축대학 문: 유리탑과 처마
  { block(HALLWAY, 4.6, 'stucco'); const s = side(HALLWAY[0], HALLWAY[1], HALLWAY[2], G), y = -1.9, q = s.quad(.3, 4.2, .1, 4); block(q, 9.6, 'stucco'); s.box(b, .7, 3.8, 3, 9, -.04, .1, '#6f8b94'); for (let i = 0; i <= 4; i++) s.box(b, .7 + i * .775 - .04, .7 + i * .775 + .04, 3, 9, -.1, .1, '#c6cbca'); for (let i = 0; i <= 7; i++) s.box(b, .7, 3.8, 3 + i * .857 - .03, 3 + i * .857 + .03, -.1, .1, '#c6cbca'); s.box(b, .2, s.long + 1, y + 3.2, y + 4.2, -2.4, .2, TRIM); s.box(b, .3, s.long, y, y + 3.2, -.08, .1, '#30383b'); for (let i = 0; i < 5; i++) s.window(b, 1.2 + i * 1.8, y + .1, 1.6, 2.8, { rows: [.78], frame: '#59656a', glass: '#5a7178', k: -.1 }) }
  return { base: low, top: G + 15.9, roof: G + 15.5 }
}

/** 한옥 담: 벽돌 위에 기와 */
function tiled(k: Kit, s: Sheets, path: Point[], look: Look = 'block') {
  for (let i = 1; i < path.length; i++) {
    const [a, c] = [path[i - 1], path[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 4)), l = d / n, yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]
    for (let j = 0; j < n; j++) {
      const at = (f: number, o = 0): Point => [a[0] + u[0] * (j + f) * l - u[1] * o, a[1] + u[1] * (j + f) * l + u[0] * o], [x, z] = at(.5), y = k.y(x, z), top = y + 1.42, low = Math.min(k.y(...at(0)), k.y(...at(1))) - .3, on = (g: THREE.BufferGeometry, tone: string) => k.b.add(g.rotateY(yaw).translate(x, top, z), tone)
      for (const o of [-.17, .17]) s.band([at(0, o), at(1, o)], y - .08, top + .06, look); for (const f of [0, 1]) s.band([at(f, -.17), at(f, .17)], y - .08, top + .06, look)
      if (look !== 'mud') k.b.box(l, y + .1 - low, .42, x, (y + .1 + low) / 2, z, '#aaa598', yaw); else k.b.box(l, y - low, .34, x, (y + low) / 2, z, '#8f8876', yaw); k.solid(x, z, l, .4, yaw, top + .4, low)
      // 둥근 기와 골과 하얀 막새, 용마루
      const ribs = Math.round(l / .27); for (const e of [-1, 1]) { on(new THREE.BoxGeometry(l + .04, .05, .44).rotateX(e * .5).translate(0, .16, e * .19), '#454a4b'); for (let m = 0; m < ribs; m++) { const o = (m + .5) / ribs * l - l / 2; on(new THREE.CylinderGeometry(.065, .065, .42, 4, 1, true).rotateX(Math.PI / 2 + e * .5).translate(o, .2, e * .2), '#5b605f'); on(new THREE.CircleGeometry(.075, 6).rotateY(e > 0 ? 0 : Math.PI).translate(o, .1, e * .395), '#cbc8be') } }
      on(new THREE.BoxGeometry(l + .06, .17, .16).translate(0, .33, 0), '#404545')
    }
  }
}
/** 기와를 얹은 정자 */
function pavilion(k: Kit, x: number, z: number, yaw: number) {
  const y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, d: number): Point => [x + a * c + d * s, z - a * s + d * c]; k.box(x, z, 8, .45, 5, '#b7b1a3', yaw, 0, true); for (const a of [-3.4, -1.1, 1.1, 3.4]) for (const d of [-2, 2]) { const p = at(a, d); k.b.box(.24, 2.7, .24, p[0], y + 1.8, p[1], '#4d3d34', yaw); k.solid(p[0], p[1], .3, .3, yaw, y + 3, y) } for (const d of [-2, 2]) { const p = at(0, d); k.b.box(7.2, .26, .2, p[0], y + 3.1, p[1], '#4d3d34', yaw) }
  // 지붕: 두 면과 용마루, 처마 끝이 살짝 들린다
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(9.8 - i * .5, .16, 1.05).rotateX(e * (.36 + i * .07)).translate(0, 3.35 + i * .43, e * (3.1 - i * .92)); k.b.add(g.rotateY(yaw).translate(x, y, z), i % 2 ? '#5b605f' : '#525756') } k.b.box(8.2, .36, .36, x, y + 4.98, z, '#474c4b', yaw)
  // 서쪽 반은 하얀 벽 방, 지붕 골
  { const p = at(-2.2, 0); k.box(p[0], p[1], 2.2, 2.4, 3.8, '#d9d4c6', yaw, .45, true) }
  for (const e of [-1, 1]) for (let i = 0; i < 26; i++) { const o = (i - 12.5) * .36; if (Math.abs(o) > 4.7) continue; k.b.add(new THREE.BoxGeometry(.13, .1, 3.6).rotateX(e * .46).translate(o, 4.12, e * 1.78).rotateY(yaw).translate(x, y, z), '#686d6b') }
}
/** 컨테이너 앞 작업 마당 살림: 눕힌 사다리, 작업대, 나무 더미, 합판. 거리뷰 한 장에서 읽은 자리 */
function workyard(k: Kit) {
  const y = (x: number, z: number) => k.y(x, z), steel = '#a7afb1', wood = ['#b48a5a', '#9a7348', '#c7a273', '#8a6844']
  // 다리 벌린 작업대 셋과 그 위 물건
  for (const [x, z, w, t] of [[-134.4, 103.9, 3.4, .5], [-135.6, 105.6, 2, .35], [-133.6, 106.6, 1.8, 1]] as const) { k.box(x, z, w, .07, .75, wood[0], t, .82); for (const e of [-1, 1]) { const px = x + Math.cos(t) * e * (w / 2 - .25), pz = z - Math.sin(t) * e * (w / 2 - .25); { for (const o of [-.3, .3]) k.box(px + Math.sin(t) * o, pz + Math.cos(t) * o, .07, .82, .07, '#7b6a52', t); k.box(px, pz, .05, .06, .6, '#7b6a52', t, .35) } } k.solid(x, z, w, .75, t, y(x, z) + .9, y(x, z)) }
  for (const [x, z, s, tone] of [[-135.8, 105.6, .3, '#c9ccc8'], [-135, 105.4, .22, '#a23c2f'], [-134.9, 104, .26, '#31404a']] as const) k.box(x, z, s, s, s, tone, .4, .9)
  // 바닥에 눕힌 사다리 둘
  for (const [x, z, l, t] of [[-137.4, 104.6, 4.2, .62], [-137, 105.5, 3.4, .5]] as const) { const c = Math.cos(t), s = Math.sin(t); for (const e of [-.24, .24]) k.box(x + s * e, z + c * e, l, .08, .06, steel, t, .12); for (let m = -l / 2 + .2; m < l / 2; m += .32) k.box(x + c * m, z - s * m, .05, .05, .48, steel, t, .13) }
  // 컨테이너에 기대 세운 사다리와 각목
  for (const [x, z] of [[-146.6, 110.2], [-147.6, 111]]) { const g = y(x, z); for (const e of [-.22, .22]) k.b.add(new THREE.BoxGeometry(.05, 2.5, .07).rotateX(.24).translate(e, 1.2, 0).rotateY(.68).translate(x, g, z), '#3f4649'); for (let h = .3; h < 2.3; h += .32) k.b.add(new THREE.BoxGeometry(.44, .04, .05).translate(0, h, (h - 1.2) * .245).rotateY(.68).translate(x, g, z), '#3f4649') }
  // 나무 더미, 공구를 늘어놓은 합판, 상자와 방수포
  for (let i = 0; i < 11; i++) k.box(-133.8 + (i % 4) * .22, 108.4 + (i % 4) * .2, 2.6 + i % 3 * .4, .09, .14, wood[i % 4], .75 + (i % 3) * .05, .05 + Math.floor(i / 4) * .1)
  k.box(-141.3, 106.6, 1.5, .05, 1.2, '#b9835a', .3, .03); for (let i = 0; i < 6; i++) k.box(-141.8 + i * .2, 106.4 + i % 2 * .3, .16, .1, .1, ['#d8b13a', '#a23c2f', '#31404a'][i % 3], i, .08); k.box(-140, 107.4, .9, .35, .6, '#c3ccd2', .2, .02)
  // 바위벽 밑에 버린 나무토막
  for (let i = 0; i < 16; i++) { const f = i / 16; k.box(-151.4 - f * 5.4 + Math.sin(i * 5) * .3, 101.2 + f * 4 + Math.cos(i * 3) * .3, .5 + i % 3 * .35, .06, .22, wood[i % 4], i * 1.3, .03 + i % 3 * .05) }
}
const stalls = (a: Point, c: Point, reach: Point): Line[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(d / 2.5); return Array.from({ length: n + 1 }, (_, i) => { const p: Point = [a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n]; return line([p, [p[0] + reach[0], p[1] + reach[1]]], .12) }) }
/** 파란 장애인 주차 칸 셋과 사이 빗금 */
const bays = (a: Point, c: Point): Line[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], at = (m: number, k: number): Point => [a[0] + u[0] * m + n[0] * k, a[1] + u[1] * m + n[1] * k], out: Line[] = []; for (let i = 0; i < 2; i++) { const m = i * 3.6 + 1.15; out.push(line([at(m, 0), at(m, 5)], 2.2, '#5f90b8'), line([at(m, 1.6), at(m, 3)], .5), line([at(m - .5, 2.4), at(m + .6, 2.4)], .16), line([at(m - 1.2, 0), at(m - 1.2, 5)], .14), line([at(m + 1.2, 0), at(m + 1.2, 5)], .14)); for (let j = 0; j < 5; j++) out.push(line([at(m + 1.3, j), at(m + 2.3, j + .8)], .14)) } return out }
/** 뒷길 산기슭의 바위 밑선 */
const CLIFF: Point[] = [[-91.6, 25.2], [-94.2, 31.1], [-90.6, 39.4], [-86.8, 47.4], [-85.4, 52.4], [-85, 58.6], [-87, 63.2], [-93.4, 68.2], [-108, 77.6], [-120, 87], [-135, 89.6], [-150, 99.4], [-162, 108.6], [-176, 119.6], [-190, 128.6], [-206, 123.4], [-216, 118.4]]
/** 뒷마당 북쪽을 두르는 바위벽 */
/** 서쪽 주차장 울타리 */
const FENCE: Point[] = [[-216.6, 119.4], [-230.2, 134], [-225.4, 156.4], [-215, 179], [-210.6, 185.6]]
const NORTH: Point[] = [[-91.6, 25.2], [-83.6, 21], [-78, 18.2], [-73, 15.2]]
/** 바위를 덮은 떨기: 위에서 늘어진 큰 것과 바위 앞 작은 것 */
const VEIL: Tree[] = [...along(CLIFF.slice(0, 14), 1.9).map(([x, z], i): Tree => [x - 1, z - 1.5, 4, 1.7 + i * 5 % 4 * .2]), ...along(CLIFF.slice(0, 14), 3.4).flatMap(([x, z], i): Tree[] => i % 3 ? [] : [[x + .5, z + .7, 4, .7 + i * 7 % 5 * .12]]), ...along(NORTH, 1.7).map(([x, z], i): Tree => [x - .4, z - .7, 4, 1.7 + i * 5 % 4 * .2])]
/** 앞마당과 뒷길, 정자와 기와 담, 건축관 앞 솔숲 */
export const designYard: Partial<Yard> = {
  floors: [
    // 북동쪽 옆길에서 뒷길, 서쪽 주차장까지
    { ring: [[-66, 16], [-72.5, 16.4], [-82.7, 22.2], [-90.4, 26], [-92.8, 31], [-89.4, 39.4], [-85.2, 47], [-83.8, 52.2], [-83.3, 58.4], [-85.4, 62.4], [-92, 68], [-107, 76], [-119, 85.4], [-134.6, 88], [-149, 97.8], [-161, 107], [-175, 118], [-190, 127], [-206, 121.8], [-216, 117], [-230.4, 133.4], [-225.8, 156], [-215.2, 178.6], [-211, 185], [-203.6, 186], [-196, 173], [-224, 138], [-216, 132], [-195, 159], [-188, 156], [-197.6, 147], [-160, 119], [-152, 115], [-138, 105], [-130, 113], [-114, 101], [-118.6, 96.6], [-81, 66], [-70, 70], [-65, 61.6], [-86, 35.6], [-78.6, 30]], look: 'asphalt' },
    { ring: [[-71, 21], [-79, 30], [-74.4, 33.4], [-49.6, 63.6], [-46.4, 72], [-51, 79.6], [-60, 86.4], [-55, 95], [-50, 92], [-41.6, 78], [-41.4, 64], [-52, 43]], look: 'tan' },
    // 벽돌을 깐 앞마당과 아래로 잇는 길
    { ring: [[-60, 86.4], [-55, 95], [-51.6, 104], [-50.6, 113], [-54, 122], [-66, 132.6], [-82, 141.6], [-93, 143.2], [-110, 155.2], [-122, 164], [-128, 169.6], [-134, 164.6], [-125, 158.8], [-104.6, 145], [-98, 138.4], [-92, 129.4], [-86.6, 121.4], [-94, 111.6], [-96, 109.6], [-88, 103.6], [-84, 107.4], [-76.4, 117.4], [-70.6, 111.6], [-63, 98.4]], look: 'tan' },
    { ring: [[-145.6, 146.6], [-137, 140], [-134.6, 146], [-137.4, 155], [-133.8, 164.6], [-128, 169.8], [-127, 179], [-140, 184], [-141.8, 171], [-147, 164], [-157, 161.6], [-166, 166], [-180, 177.6], [-188.6, 184], [-204, 184], [-196, 175], [-189.4, 181.6]], look: 'asphalt' },
    { ring: [[-189, 181.6], [-146, 148.4], [-147.4, 146.8], [-190, 179.8]], look: 'grass' }, { ring: [[-88, 103.8], [-49, 73.6], [-46.8, 74], [-51, 79.6], [-60, 86.4], [-63, 98.4], [-70.6, 111.6], [-76.4, 117.4], [-84, 107.4]], look: 'grass' }, { ring: [[-52.6, 62], [-78, 30], [-76, 29], [-50, 62]], look: 'grass' },
    { ring: [[-95.6, 113.4], [-110.8, 125.4], [-122, 130.8], [-127, 136.6], [-137, 140], [-134.6, 146], [-137.4, 155], [-134, 164.6], [-125, 158.8], [-104.6, 145], [-98, 138.4], [-86.6, 121.4]], look: 'grass' },
    // 솔숲 가를 도는 벽돌 보도, 솔숲 그늘 흙
    { ring: [[-136.6, 140], [-134.6, 146], [-137.4, 155], [-133.8, 164.6], [-125, 158.8], [-126.2, 157.2], [-132.8, 161.4], [-135.2, 154.8], [-132.4, 146], [-134, 139.6]], look: 'brick' }, { ring: [[-131, 145.6], [-124, 148], [-122.4, 153], [-131.6, 159.4], [-133.6, 154.4]], look: 'shade' },
    // 아래 벚나무 길 양옆 벽돌 보도, 긴 계단 위
    { ring: [[-47.2, 92], [-46.7, 95.4], [-56, 98], [-56, 90]], look: 'tan' },
    { ring: [[-19.4, 52], [-21.4, 60], [-24, 65.6], [-26, 65.3], [-23.6, 59], [-21.6, 51.4]], look: 'brick' }, { ring: [[-24.0, 65.6], [-26.5, 86.8], [-26.0, 111.6], [-30.2, 125.2], [-35.5, 135.1], [-45.3, 149.2], [-54.7, 154.9], [-66.9, 160.6], [-93.6, 168.7], [-120.5, 177.0], [-121.1, 175.0], [-94.2, 166.7], [-67.5, 158.7], [-55.7, 153.1], [-46.7, 147.8], [-37.2, 134.1], [-32.1, 124.5], [-28.0, 111.4], [-28.5, 86.8], [-26.0, 65.3]], look: 'brick' }, { ring: [[-17.0, 66.4], [-19.5, 87.2], [-19.0, 112.4], [-23.8, 127.8], [-29.5, 138.9], [-40.3, 154.2], [-51.5, 161.1], [-64.5, 167.2], [-91.6, 175.3], [-118.5, 183.6], [-117.9, 185.4], [-91.1, 177.1], [-63.9, 168.9], [-50.6, 162.7], [-39.0, 155.4], [-28.0, 139.8], [-22.1, 128.5], [-17.2, 112.5], [-17.7, 87.2], [-15.2, 66.6]], look: 'brick' },
    // 울타리 뒤 그늘진 비탈
    { ring: [[-217, 116], [-231.6, 133.4], [-226.8, 156.4], [-216.4, 178.6], [-212, 186], [-222, 186], [-240, 160], [-246, 132], [-226, 108]], look: 'shade' },
    // 남쪽 벽 앞을 지나 서쪽 주차장으로 도는 길
    { ring: [[-152, 158], [-160, 160], [-190, 183], [-204, 182], [-214, 178], [-212, 185], [-196, 185.7], [-185, 185.4], [-179, 183], [-168, 177.4], [-158, 168], [-150, 166]], look: 'asphalt' }, { ring: [[-166, 164.6], [-189, 182.6], [-190, 181], [-166.6, 162.8]], look: 'grass' },
    // 건축관 두 날개 앞 풀밭
    { ring: [[-189.5, 180], [-145.6, 146], [-143.6, 149], [-187.2, 183.2]], look: 'grass' }, { ring: [[-223.2, 141.4], [-197.6, 173.8], [-195.6, 172.4], [-189.5, 180], [-191.6, 182.4], [-198.4, 177], [-225.1, 142.9]], look: 'grass' }, { ring: [[-196.4, 173], [-195, 174.7], [-197.6, 177.2], [-199, 175.6]], look: 'slab' },
  ],
  lines: [...bars([-125.4, 169.4], [-141.6, 175.2], [1.2, 3.4], 12, .55), kerb([-60, 86.4], [-63, 98.4], [-70.6, 111.6], [-76.4, 117.4], [-84, 107.4]), kerb([-94, 111.6], [-86.6, 121.4], [-98, 138.4], [-104.6, 145], [-125, 158.8], [-134, 164.6], [-137.4, 155], [-134.6, 146], [-137, 140]), kerb([-49.6, 63.6], [-74.4, 33.4]), kerb([-140, 184], [-141.8, 171], [-147, 166.4], [-158, 168], [-168, 175.6]),
    ...stalls([-83.6, 126.8], [-70.4, 116.6], [3, 4]), ...stalls([-78.6, 139], [-60, 124.6], [-3.2, -4.1]), ...stalls([-87.4, 122.8], [-97.4, 137.4], [4.4, 3]).slice(3), ...bays([-88.6, 128.6], [-84.6, 122.9]),
    line([[-101.6, 143.2], [-123, 158]], .12), ...stalls([-219.6, 150], [-200, 175], [-4, 3.1]), ...stalls([-229.4, 137], [-223.4, 160], [4.6, -1.2]), line([[-148.6, 154.4], [-160.2, 163.2]], 3, '#5f97c4'), ...Array.from({ length: 13 }, (_, i) => line([[-149.3 - i * .97, 156.9 + i * .735], [-150 - i * .97, 156 + i * .735]], .16)), line([[-215, 199.5], [-226.4, 202], [-238.7, 204.9], [-251.8, 208.7], [-264.6, 213], [-274, 218]], .14, '#d8a92c'), ...stalls([-161.2, 164.8], [-149.2, 155.4], [-1.8, -2.4])],
  clear: [[[-66, 17], [-94, 20], [-98, 34], [-90, 50], [-88, 60], [-110, 74], [-122, 83], [-136, 85], [-152, 95], [-190, 124], [-216, 113], [-236, 130], [-234, 156], [-218, 182], [-206, 190], [-186, 188], [-140, 188], [-122, 180], [-90, 152], [-60, 134], [-46, 118], [-46, 98], [-37, 78], [-37, 60], [-50, 38]]],
  trees: [
    // 디자인관 앞 잔디와 옆길: 뿔 모양 향나무, 둥근 소나무, 단풍
    ...grove([[-73, 10], [-60, 16], [-50, 30], [-54, 34], [-62, 24], [-72, 17]], 4.2, [3, 0], 1.35), [-52, 78, 5, .95], [-44.8, 84.4, 0, 1.45], [-46, 93.6, 3, 1.3], [-48, 98, 3, 1.35], [-45, 100, 3, 1.2], [-57.6, 94, 0, 1.45], [-58.4, 83, 6, .55], [-64, 87.6, 5, .85], [-70.4, 93.4, 6, .5], [-76, 98, 5, .8], [-82.4, 103, 6, .5], [-66, 97, 0, 1], [-71.6, 103, 0, 1.05], [-76.6, 110.6, 1, .85], [-68, 106.6, 0, .75], ...row([-54, 59.6], [-75, 32.6], 7, 5, .55), [-60, 53.6, 4, 1.2], [-68.6, 42.6, 4, 1.2],
    [-91, 116.6, 5, .8], [-93.4, 121, 1, .9], [-98.6, 125.6, 0, 1], [-104, 131, 0, 1.05], [-99.6, 133, 0, .8], [-110, 137, 3, .9], [-108, 143, 0, 1.15], [-117.4, 149.4, 0, 1.1], [-104.6, 125.6, 1, .8], [-121, 135, 0, .8], [-127.6, 142, 3, .85],
    // 건축관 앞 솔숲
    [-131.4, 147.8, 6, 1.4], [-129, 151, 6, 1.5], [-132.8, 155.4, 6, 1.45], [-129.4, 156.4, 6, 1.5], [-124.6, 152.6, 6, 1.4], [-131, 158, 6, 1.35], [-131.6, 152, 6, 1.2], [-125.6, 147, 3, 1],
    [-163.4, 161.8, 1, .62], [-156.8, 156.7, 1, .64], [-158.8, 158.4, 1, .5], [-172.4, 169.2, 1, .55], ...row([-61, 89], [-70, 109], 5, 4, 1.1), ...row([-73, 113.6], [-83, 108.4], 3, 4, 1), ...VEIL, ...CLIFF.slice(0, 14).flatMap(([x, z], i): Tree[] => [[x - 3.4, z - 5.4, 0, 1.25 + i % 3 * .15], [x - 7.6, z - 4, 0, 1.4 - i % 2 * .2]]), ...NORTH.flatMap(([x, z], i): Tree[] => [[x - 1, z - 3.6, 0, 1.1 + i % 2 * .2], [x + 1.6, z - 7.4, 0, 1.3]]), ...row([-54, 128], [-88, 147.6], 8, 0, 1.1), ...row([-50, 131], [-92, 154], 7, 2, 1), ...row([-44, 118], [-48, 96], 4, 0, 1.2), ...row([-37.6, 74], [-48, 38], 5, 0, 1.2), ...row([-94.6, 152.6], [-122, 171.6], 6, 0, 1.15), [-150, 172, 0, 1.1], [-162, 178, 0, 1.3], [-153, 178, 0, 1.2], [-172, 185, 0, 1.25],
    // 울타리를 덮는 덩굴과 덤불
    ...[1.9, 5].flatMap((d, j) => row([-217 - d * .7, 118.6 - d * .7], [-230.4 - d, 133.4], 6, 4, 2 + j * .5).concat(row([-230 - d, 137], [-225.6 - d, 157], 7 - j, 4, 2 + j * .5), row([-224.4 - d, 160], [-215 - d, 180], 7 - j, 4, 1.9 + j * .5))), ...row([-168, 184.6], [-196, 190.2], 4, 1, 1.35),
    // 남쪽 벽 앞 다듬은 향나무, 울타리 뒤 빽빽한 숲
    ...[0, 1].flatMap(j => Array.from({ length: 9 }, (_, i): Tree => [-237 - j * 4.6 + i * 2.35 + (j % 2) * 1.2, 132 + i * 5.8 + (j % 2) * 2.6, 0, 1.15 + ((i * 7 + j * 3) % 5) * .12])),
  ],
  hedges: [{ line: NORTH.map(([x, z]): Point => [x - 1, z - 1.8]), size: 1.4, gap: 1.6 }, { line: CLIFF.slice(1, 13).map(([x, z]): Point => [x - 1.6, z - 2.6]), size: 1.5, gap: 1.8 }, { line: [[-46, 82], [-48.6, 88]], size: .8 }, { line: [[-52.2, 95], [-54, 98], [-48.6, 112]], size: .8 }],
  build: k => {
    k.fence(FENCE, 1.6, '#35a869', 2.2); net(k, [FENCE], 1.55, '#35a869', .38); k.wall([[-163, 175.4], [-171, 179.4], [-179, 183.2], [-185, 185.6], [-196, 185.9], [-209.6, 185.8]], .8, '#a59d8c', { thick: .35 }); k.globe(-167, 176.4)
    boulders(k, CLIFF, 2.15, { bare: true }); boulders(k, NORTH, 1.9, { bare: true }); boulders(k, CLIFF.slice(1, 13).map(([x, z]): Point => [x - 1.2, z - 1.9]), 1.9, { bare: true }); k.strip([[-72.5, 16.8], [-82.6, 22.6], [-90, 26.4], [-92.3, 31], [-89, 39.4], [-84.9, 47], [-83.5, 52.2], [-83, 58.4], [-85, 62.2], [-92, 67.6], [-107, 75.6], [-119, 85], [-134.6, 87.6], [-149, 97.4], [-161, 106.6], [-175, 117.6], [-189.6, 126.6]], .5, '#6c767a')
{ const w = new Sheets(); tiled(k, w, [[-124, 156.4], [-114.5, 149.6]], 'brick'); tiled(k, w, [[-113.2, 148.6], [-102.8, 141.2], [-108.4, 129]]); tiled(k, w, [[-112.6, 132.6], [-124.6, 141]]); tiled(k, w, [[-109.3, 154.6], [-95.6, 144.8]], 'mud'); k.out.push(...w.finish()) }
    curb(k, [[-143.4, 149.2], [-187.2, 183.4], [-191.6, 182.6], [-198.4, 177.2], [-225.3, 143]], [[-198, 176.8]]); curb(k, [[-49.6, 63.6], [-74.4, 33.4]], []); k.box(-193, 180.4, .1, 3.4, .1, '#7b4a35'); k.ball(-193, k.y(-193, 180.4) + 3.6, 180.4, .22, 1, 1.3, 1, 0, '#c9b9a5')
    pavilion(k, -117.6, 145, .62)
    // 벽 앞의 뾰족한 주목: 거리뷰 세 자리에서 방위를 맞대 잰 자리와 크기
    yews(k, [[-143.2, 145.9, 4.6, 1.95], [-147.8, 149.5, 4.4, 1.5], [-153.2, 153.8, 4.2, 1.25], [-161.3, 160.2, 4.1, 1.1], [-167.2, 164.9, 4.7, 1.6], [-177.2, 172.8, 3.4, 1.2], [-181.3, 176, 3, 1.15], [-206.6, 166.6, 3, 1.05], [-210.4, 161.8, 3.2, 1.1]])
    workyard(k)
    // 북쪽 뒷마당 실외기와 담
    for (let i = 0; i < 4; i++) { k.box(-73.2 + i * 1.5, 54 + i * 2.1, 2.45, 2, 1, '#d9dbd6', -.96, 0, true); for (const h of [.25, 1.15]) k.box(-73.62 + i * 1.5, 54.3 + i * 2.1, 2.2, .7, .1, '#4b5358', -.96, h) } for (let i = 0; i < 3; i++) k.box(-212.6 + i * 2, 141 + i * 2.6, 2.2, 1.5, 1, '#d9dbd6', -.9, 0, true)
    k.globe(-86, 118.6); k.globe(-103.4, 152.2); { const x = -120.6, z = 172.6; k.box(x, z, .16, 2.5, 1, '#e4e6e3', .5, 0, true); k.box(x, z, .2, 1.8, .84, '#2f8fc4', .5, .35) } k.sign('건축대학', -142.6, 141.6, 1.4, .5, 0)
    // 건축대학 문 옆 표석
    k.box(-144.9, 149.6, 1.5, .22, 1, '#b9bab5', -.2, 0, true); k.lean([-145.6, 149.5], [-144.2, 149.8], .6, k.y(-144.9, 149.6) + 1.25, k.y(-144.9, 149.6) + 1.25, '#c9cac6')
  },
}
