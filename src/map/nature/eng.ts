import * as THREE from 'three'
import type { Point } from '../campus'
import type { Built, Tools } from './buildings'
import type { Kit, Yard } from '../yards'
import type { Survey } from '../works'
import { kerb, row, line } from './draw'
import { side, type Side } from './side'
import { nearby } from './near'
import { boxed } from './topiary'
import { east2 } from './portico'
import { concrete } from './concrete'

const DARK = '#3b4247', PALE = '#dfe1df'
/** 창 한 줄. ms는 창 가운데 자리들 */
type Pane = { w: number; tall: number; split?: number[]; rows?: number[]; frame?: string; glass?: string; edge?: number }

/** 제1공학관: 하늘빛 도는 회색 벽에 층마다 흰 띠. 0은 북서쪽 주차장 바닥 */
export function eng1(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids, group } = t, [A, B, C, D] = [[-25.4, -93.6], [-13.4, -76.6], [57.6, -122.8], [46, -140]] as Point[], mid: Point = [16, -108], G = foot([-25, -127]), ring = [A, B, C, D], top = G + 18.4
  const nw = side(A, D, mid, G), sw = side(A, B, mid, G), se = side(B, C, mid, G), ne = side(D, C, mid, G), blue = '#7fb3cf', white = '#dce1ea', pane: Pane = { w: 1.75, tall: 1.7, split: [.5], rows: [.72], frame: DARK, glass: '#5b6b73', edge: .05 }, rows = [3.1, 6.8, 10.3, 13.9]
  wall([ring], G - 2, G + 3, 'darkpanel', { down: true }); wall([ring], G + 2.5, top, 'bluewall'); roof([ring], top, '#eceeec', '#cfd5e0', .5)
  for (const h of [2.7, 5.55, 9.15, 12.7, 16.5]) lip(ring, G + h, .32, white, -.18)
  // 층 사이: 흰 띠 둘 사이에 하늘빛 판이 이어진다
  const { fine, close } = nearby(group, mid, G + 8, 260)
  for (const h of [6.4, 9.96, 13.5]) for (const f of [nw, se, ne]) f.box(b, -.05, f.long + .05, h, h + .24, -.2, .05, white)
  for (const [f, skip] of [[nw, [11.8, 20.6]], [se, [0, 0]]] as const) for (const h of [5.86, 9.46, 13.01]) for (let m = 1.2; m < f.long - 1; m += 2.35) if (m < skip[0] || m > skip[1]) { f.box(fine, m - .02, m + .02, h, h + .5, -.02, .03, '#6d7f98'); f.box(fine, m + .1, m + 2.2, h + .02, h + .48, -.015, .03, '#a3b4ca') }
  const seats = (from: number, to: number) => [2, 4.3, 8.3, 10.6, 21.3, 23.6, 27.6, 30.2, 33.7, 37.9, 41.2, 43.7, 47.4, 50, 54.4, 57, 61, 63.4, 67.4, 69.8, 73.6, 76, 80, 82.3].filter(m => m >= from && m <= to)
  for (const h of rows) {
    for (const m of seats(0, 84)) nw.window(b, m, h, pane.w, pane.tall, pane)
    for (const m of seats(3, 82)) if (h > 6 || m < 38 || m > 52 && m < 77) se.window(b, m, h, pane.w, pane.tall, pane)
    if (h < 4) for (const m of [...seats(3, 36), ...seats(52, 77)]) se.window(b, m, .1, 1.6, 1.9, pane)
    sw.window(b, 17.3, h, 2.8, 1.45, { ...pane, split: [.25, .5, .75] }); for (const m of [2, 17.6]) ne.window(b, m, h, pane.w, pane.tall, pane); sw.window(b, 3.4, h - (h < 4 ? .3 : 0), h < 4 ? 3 : 2.4, 1.6, { ...pane, split: h < 4 ? [.12, .24, .36, .48, .6, .72, .84] : [.5] }); if (h < 4) for (const m of [40.2, 42.7, 46.4, 49, 53.4, 56, 60, 62.4, 66.4, 68.8, 72.6, 75, 79, 81.3]) nw.window(b, m, .9, 1.7, 1.15, pane)
  }
  // 하늘색 틀을 두른 계단실과 그 위로 솟은 난간벽
  { const p = nw.quad(10.6, 12.5, .3, 6); wall([p], top - .2, G + 22.4, 'bluewall'); roof([p], G + 22.4, '#e6e8e8', '#cfd5e0', .2) }
  nw.box(b, 12.5, 20, 0, 18.7, -.55, .2, blue); for (let m = 12.7; m < 20; m += .6) nw.box(b, m, m + .05, 15.9, 18.6, -.59, -.5, '#6a9dba'); nw.box(b, 13.7, 18.8, .4, 15.9, -.6, .1, '#c4cbd6'); for (const h of [1.2, 5, 8.6, 12.2]) nw.window(b, 16.25, h, 5, 2.3, { split: [.33, .67], rows: [.7], frame: DARK, glass: '#4b626c', k: -.6 })
  { const p = nw.quad(12.5, 36.4, .3, 10.4); wall([p], top - .2, G + 21.1, 'bluewall'); roof([p], G + 21.1, '#e6e8e8', '#cfd5e0', .2); const w = side(nw.at(36.4, .3), nw.at(36.4, 10.4), nw.at(20, 5), top); for (const m of [4.2, 6.6]) w.window(b, m, .7, 1.7, 1.2, { split: [.5], frame: DARK, glass: '#4b626c' }); w.box(b, .6, 2.6, 0, 2, -2.4, -.4, '#e9ebea') }
  for (const m of [35.8, 45.5, 25.6, 59, 71.7]) nw.box(b, m - .12, m + .12, 2.4, 18.9, -.32, -.05, '#d3d8de')
  // 현관: 얇은 차양과 그 위 옅은 글자판, 문 둘, 옆의 흰 돌판. 단과 비탈길은 마당에서 짓는다
  nw.box(b, 19.6, 34.8, 0, 3.3, -.1, .1, '#3a4146'); for (const m of [25.6, 30.6]) { nw.window(b, m, .85, 3.5, 2.3, { split: [.25, .5, .75], rows: [.78], frame: '#8d979b', glass: '#3a4c54', k: -.12 }) } for (const m of [22.2, 28.1, 33.9]) { nw.box(b, m - .62, m + .62, 0, 3.2, -1.5, 0, '#5b6265'); nw.box(fine, m - .09, m + .09, 2.2, 2.55, -1.6, -1.5, '#c9ccc9'); nw.box(fine, m - .16, m + .16, 1.7, 2, -1.52, -1.5, m === 28.1 ? '#b8323a' : '#e6e2d8') } solids.push(...[22.2, 28.1, 33.9].map(m => ({ ring: nw.quad(m - .62, m + .62, -1.5, 0), top: G + 3.3 })))
  for (const [m, h, w, a] of [[24.3, 1.75, .5, .7], [25, 1.9, .34, .46], [26, 1.75, .3, .42], [26.6, 1.95, .4, .3], [29.5, 1.9, .5, .3], [30.2, 1.95, .3, .22], [31.2, 1.8, .4, .5]]) nw.box(fine, m - w / 2, m + w / 2, h, h + a, -.24, -.21, a > .6 ? '#e4cfc4' : '#ece9e0')
  // 차양: 옅은 밑면, 짙은 띠를 낀 앞턱, 그 위 가로살 난간에 흰 글자
  nw.box(b, 19.4, 34.9, 3.2, 3.3, -4.2, 0, '#cfcdc4'); nw.box(b, 19.3, 35, 3.28, 3.42, -4.3, 0, '#dcdad1'); nw.box(b, 19.36, 34.94, 3.42, 3.62, -4.24, 0, '#4c5660'); nw.box(b, 19.3, 35, 3.62, 3.76, -4.3, 0, '#dcdad1')
  for (let i = 0; i < 6; i++) { const h = 3.86 + i * .13; nw.box(b, 19.4, 34.9, h, h + .045, -4.18, -4.13, '#dfe3d8'); for (const m of [19.4, 34.86]) nw.box(fine, m, m + .045, h, h + .045, -4.18, 0, '#dfe3d8') } for (let m = 19.5; m < 35; m += 1.7) nw.box(fine, m - .025, m + .025, 3.76, 4.56, -4.12, -4.07, '#c3c9c0')
  for (const [text, m] of [['공', 30.4], ['학', 27.2], ['관', 24]] as const) no(nw.at(m, -4.02), G + 4.22, -nw.n[0], -nw.n[1], '#fbfbf8', 1, text)
  // 남서쪽 끝: 돌 턱 위에 늘어선 실외기와 철망
  sw.box(b, 1, 16.6, -.6, .55, -2.6, -.5, '#a89f8e'); for (let m = 1.4; m < 16; m += 1.24) { sw.box(b, m, m + 1.05, .55, 1.95, -2.1, -1.2, '#d9dbd6'); sw.box(b, m + .08, m + .97, .66, 1.86, -2.14, -2.08, '#586065'); for (const h of [.95, 1.25, 1.55]) sw.box(fine, m + .08, m + .97, h, h + .03, -2.16, -2.12, '#c9ccc8') } for (const h of [.6, 2.25]) sw.box(b, 1, 16.6, h, h + .07, -2.55, -2.48, '#e6e8e6'); for (let m = 1; m < 16.7; m += 1.95) sw.box(b, m - .035, m + .035, .55, 2.3, -2.55, -2.48, '#e6e8e6'); for (const m of [4.8, 9.6]) sw.box(b, m, m + .5, 1.8, 4.2, -.5, 0, '#aab6c8'); sw.window(b, 18.7, .5, 2, 1.7, { split: [.33, .67], rows: [.7], frame: '#c9cdca', glass: '#4f5d62' }); sw.box(b, 17.7, 19.8, -.5, .4, -.9, -.05, '#8d9290'); sw.box(fine, 17.9, 19.6, -.2, .3, -.93, -.89, '#6d7371')
  // 계단 옆 벽: 물받이, 지하 창을 덮은 마름모 쇠그물과 그 위 턱
  for (const m of [31, 55.6, 71.2]) { se.box(b, m - .07, m + .07, -4.2, 18.6, -.24, -.1, '#8a9196'); for (const h of [-1, 3, 6.6, 10.2, 13.8, 17.4]) se.box(fine, m - .12, m + .12, h, h + .08, -.26, 0, '#7a8186') } se.box(b, 76.95, 77.15, -4.6, 2.7, -.16, 0, '#d9dcda')
  se.box(b, 67.4, 76.9, -1.7, -1.42, -.16, 0, '#9aa0a2'); se.box(b, 67.6, 76.8, -3.6, -1.7, -.04, .05, '#2c3336'); for (const m of [67.7, 70, 72.3, 74.6, 76.7]) se.box(fine, m - .04, m + .04, -3.6, -1.7, -.1, 0, '#b3b9b8')
  for (let i = 0; i < 30; i++) for (const e of [-1, 1]) { const g = new THREE.BoxGeometry(.03, 2.1, .03).rotateZ(e * .42), [x, z] = se.at(68.1 + i * .3, -.08); fine.add(g.rotateY(se.yaw).translate(x, G - 2.65, z), '#8f9694') }
  // 광장 쪽 문
  se.box(b, 39.4, 50, -.4, 2.9, -.12, .1, '#2f373b'); for (let m = 40.6; m < 49.6; m += 2) se.window(b, m, .1, 1.7, 2.5, { split: [.5], frame: '#aab2b5', glass: '#4b626c', k: -.12 })
  close(); no(ne.at(5.4, -.1), G + 16.6, -ne.n[0], -ne.n[1], '#4a5a6e', 2.2); solids.push({ ring, top }, { ring: sw.quad(1, 16.6, -2.6, 0), top: G + 2.2 })
  return { base: G - 2, top: G + 21.1, roof: top }
}

/** 제5공학관 마당 쪽 문 가운데가 동쪽 모서리에서 벽을 따라간 거리 */
const DOOR5 = 33
/** 명진당을 마주 보는 문: 앞으로 내민 노출 콘크리트 틀 안에 유리문 두 쌍. 탐방 영상 두 편에서 창 간격으로 쟀다. y는 땅 높이 */
function porch5({ b, group, solids, no }: Tools, s: Side, y: number) {
  const m = DOOR5, G = s.y0, half = 3.35, deep = 1.9, rough = '#c6c2b7', floor = y + .14, frame = '#b7ada1', { fine, close } = nearby(group, s.at(m, -deep), G + 2, 150)
  for (const e of [-1, 1]) { const m0 = m + e * half, m1 = m + e * (half - .5), q = s.quad(Math.min(m0, m1), Math.max(m0, m1), -deep, .1); s.box(b, Math.min(m0, m1), Math.max(m0, m1), y - .6, y + 3.4, -deep, .1, rough); solids.push({ ring: q, top: G + y + 4, bottom: G + y - 1 }) }
  s.box(b, m - half, m + half, y + 3.36, y + 4, -deep, .1, rough); s.box(b, m - half + .02, m + half - .02, y + 4, y + 4.04, -deep + .02, .1, '#aaa69b'); s.box(b, m - half + .5, m + half - .5, y - .6, floor, -deep - .04, .1, '#b9b7af'); solids.push({ ring: s.quad(m - half + .5, m + half - .5, -deep - .04, .1), top: G + floor, bottom: G + y - 1 })
  // 안쪽 어둠, 옅은 쇠틀, 위 띠창, 문 네 짝과 가운데 좁은 붙박이창
  const w0 = m - half + .5, w1 = m + half - .5, k = -.12, sash = (a: number, c: number, h0: number, h1: number) => { s.box(b, a, c, h0, h1, k - .06, k + .02, '#5a6f72'); for (const [p, q, r, t] of [[a, a + .07, h0, h1], [c - .07, c, h0, h1], [a, c, h0, h0 + .09], [a, c, h1 - .07, h1]] as const) s.box(b, p, q, r, t, k - .1, k + .02, frame) }
  s.box(b, w0, w1, floor, y + 3.36, -.1, .08, '#23292b'); const cuts = [w0, w0 + 1.32, w0 + 2.64, w0 + 3.06, w0 + 4.38, w1]; for (let i = 0; i < 5; i++) { sash(cuts[i], cuts[i + 1], floor, floor + 2.5); sash(cuts[i], cuts[i + 1], floor + 2.5, y + 3.36) }
  for (const c of [cuts[1], cuts[4]]) for (const e of [-.12, .12]) s.box(fine, c + e - .02, c + e + .02, floor + .85, floor + 1.35, k - .17, k - .13, '#e2e4e2')
  for (const [c, h, wide, tall] of [[cuts[1] + .8, 1.05, .56, .74], [cuts[1] + .36, 1.5, .24, .18], [cuts[3] + .68, 1.5, .32, .24]] as const) s.box(fine, c - wide / 2, c + wide / 2, floor + h, floor + h + tall, k - .1, k - .08, '#eceae2')
  for (const e of [-1.5, 1.2]) s.box(fine, m + e - .13, m + e + .13, y + 3.2, y + 3.36, -1.2, -.94, '#d9d8d2')
  // 거푸집 못 자국
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) s.box(fine, m + e * (half - .25) - .025, m + e * (half - .25) + .025, y + .4 + i * .55, y + .45 + i * .55, -deep - .006, -deep, '#8f8b81')
  no(s.at(m, -deep + .08), G + y + 3.68, -s.n[0], -s.n[1], '#3b4f9c', .6, 'IT공학관'); close()
}

/** 제5공학관: 아래 세 층은 짙은 판, 위 네 층은 옅은 판. 0은 남동쪽 주차장 바닥 */
export function eng5(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids, group } = t, [S, E, N, W] = [[70, -13.6], [85.6, -24], [42.6, -90.8], [27, -80.4]] as Point[], mid: Point = [56, -52], G = foot([84, -10]) + .1, ring = [S, E, N, W], cut = G + 10.4, top = G + 24.2
  const se = side(S, E, mid, G), ne = side(E, N, mid, G), sw = side(W, S, mid, G), nw = side(W, N, mid, G), wide = se.long, glass = '#57696f', mint = '#a8cfc4'
  // 남동쪽 끝은 가운데가 뚫려 발코니가 보인다
  const body: Point[] = [S, se.at(6.1, 0), se.at(6.1, 2.6), se.at(9.9, 2.6), se.at(9.9, 0), E, N, W]
  wall([body], G - 1, cut, 'darkpanel', { down: true }); wall([body], cut, top, 'palepanel'); lip(ring, cut - .06, .12, '#c9cccb', -.24); roof([ring], top, '#e2e6e5', PALE, .7)
  // 바닥까지 내려오는 옅은 기둥 둘 사이로 층마다 짙은 턱과 살 난간이 보인다. 맨 아래는 짙은 돌로 막혔다
  for (const [m0, m1] of [[5.1, 6.1], [9.9, 11]] as const) wall([se.quad(m0, m1, -.8, .1)], G - 1, G + 25, 'palepanel', { down: true }); se.box(b, 5.1, 11, 24, 25, -.8, 3, '#cbc9c4')
  se.box(b, 6.1, 9.9, 0, 24, 2.4, 2.6, '#30373b'); for (const m of [6.11, 9.83]) se.box(b, m, m + .06, 3.6, 24, 0, 2.5, '#7d8486'); wall([se.quad(6.1, 9.9, -.3, 0)], G - 1, G + 4.4, 'darkpanel', { down: true })
  for (const h of [4.6, 7.9, 11.2, 14.5, 17.8, 21.1]) { se.box(b, 6.1, 9.9, h - 1.15, h - .95, -.4, 2.5, '#8d9394'); se.box(b, 6.1, 9.9, h - 1.2, h - .1, -.52, -.38, '#4d5458'); for (let i = 0; i < 11; i++) se.box(b, 6.2 + i * .36, 6.25 + i * .36, h - .1, h + .85, -.47, -.43, '#a9b0b1'); se.box(b, 6.1, 9.9, h + .82, h + .88, -.5, -.4, '#a9b0b1'); se.window(b, 8, h - .9, 1.7, 2, { split: [.5], frame: '#aab2b5', glass, k: 2.36 }) }
  // 세로 창 네 줄: 민트빛 판 사이에 짙은 여닫이창. 왼쪽 둘은 세 칸, 오른쪽 둘은 두 칸(2025년 거리뷰)
  for (const m of [1.75, 4.05, 13.4, 16.2]) { se.box(b, m - .44, m + .44, .2, 9.25, -.07, .05, '#5b6265'); for (const [h0, h1, dark] of m < 6 ? [[.25, 1.5], [1.55, 2.8, 1], [2.85, 4.85], [4.9, 5.85, 1], [5.9, 8], [8.05, 9.2, 1]] : [[.25, 2.6], [2.65, 5.05], [5.1, 6.05, 1], [6.1, 8.05], [8.1, 9.2, 1]]) { se.box(b, m - .38, m + .38, h0, h1, -.09, .05, dark ? 'glass#3f4c52' : mint); if (dark) { se.box(b, m + .02, m + .07, h0, h1, -.12, 0, '#6f787b'); se.box(b, m - .38, m + .38, h0, h0 + .05, -.12, 0, '#6f787b') } } }
  const { fine, close } = nearby(group, mid, G + 6, 170), post = '#747b7e'
  // 긴 옆면: 좁고 긴 창 네 줄, 아래는 키 큰 유리 띠
  const hole = { split: [.5], frame: '#c9ccc9', glass, edge: .03, shade: true }, towers = [16, 55.4]
  // 자리는 남동쪽 모서리에서 잰다. 위는 1.55m마다 좁은 창과 비스듬히 깎은 턱, 아래는 3.2m마다 키 큰 유리
  for (const s of [ne, sw]) {
    const from = (d: number) => s === sw ? s.long - d : d, shut = (m: number, w: number) => s === sw && towers.some(c => m > c - 4.6 - w && m < c + 5.4 + w) || m < 1.4 || m > s.long - 1.4, turn = s === sw ? 1 : -1
    for (let i = 0; i < 50; i++) { const m = from(2.45 + i * 1.555); if (!shut(m, .2)) for (const h of [10.8, 14, 17.1, 20.4]) { s.box(b, m - .5, m + .5, h - .38, h, -.05, .05, '#f1f1ed'); s.box(b, m + turn * .57 - .17, m + turn * .57 + .17, h - .2, h + 2.05, -.045, .05, '#c3c5c2'); s.window(b, m, h, .72, 2.1, { ...hole, split: [] }) } }
    for (let i = 0; i < 25; i++) { const w = i ? 1.85 : 1, m = from(i ? 5.8 + (i - 1) * 3.2 : 3); if (shut(m, .8)) continue; const lo = s === ne && Math.abs(m - DOOR5) < 2 ? 4.3 : .3; s.box(b, m - w / 2, m + w / 2, lo, 8.8, -.06, .05, post)
      // 위에서부터 여닫이 한 쌍, 맑은 유리, 민트빛 판, 낮은 민트빛 띠가 두 번 되풀이된다
      for (const [h0, h1, tone] of [[.4, 1.75, glass], [1.8, 2.12, '#9dbdb2'], [2.18, 3.36, mint], [3.42, 3.92, '#6f858c'], [3.98, 5.3, glass], [5.36, 5.66, '#9dbdb2'], [5.72, 6.86, mint], [6.92, 7.42, '#6f858c'], [7.48, 8.74, glass]] as const) { if (h1 <= lo + .1) continue; const y0 = Math.max(h0, lo); for (const [a, c] of i ? [[-w / 2 + .06, -.04], [.04, w / 2 - .06]] : [[-w / 2 + .06, w / 2 - .06]]) { s.box(b, m + a, m + c, y0, h1, -.08, .05, tone === mint || tone === '#9dbdb2' ? tone : `glass${tone}`); if (tone === glass) { s.box(fine, m + (a + c) / 2 - .035, m + (a + c) / 2 + .035, y0, h1, -.12, 0, '#5d6467'); s.box(fine, m + a, m + c, y0, y0 + .05, -.12, 0, '#5d6467'); s.box(fine, m + a, m + c, h1 - .05, h1, -.12, 0, '#5d6467') } } } }
  }
  close(); porch5(t, ne, foot(ne.at(DOOR5, -3)) - G)
  // 남서쪽 짙은 루버 계단탑 둘. 옆에 층마다 창이 난 옅은 기둥, 뒤에 옥상 상자
  for (const c of towers) {
    const q = sw.quad(c - 4.1, c + 4.1, -3.6, .2), r = sw.quad(c - 4.1, c + 5.2, .1, 5), f = sw.quad(c + 4.1, c + 5.2, -2.6, .2); wall([r], top - .3, G + 25.4, 'palepanel'); roof([r], G + 25.4, '#dcdedb', PALE, .2); wall([f], G - 1, G + 25.4, 'palepanel', { down: true }); roof([f], G + 25.4, '#dcdedb', PALE, .2); wall([q], G - 1, G + 22.8, 'louver', { down: true }); roof([q], G + 22.8, '#8c5a49', '#4b5156', .2)
    { const v = side(sw.at(c + 5.2, .1), sw.at(c + 5.2, -2.6), sw.at(c, -1), G); for (let i = 0; i < 7; i++) v.window(b, 1.35, .5 + i * 3.4, 2.3, 3, { split: [.5], rows: [.3], frame: '#b9c2c0', glass: '#7f9f98' }) }
    for (let m = c - 4.1; m <= c + 4.11; m += 2.05) sw.box(b, m - .05, m + .05, 0, 23, -3.7, -3.55, '#6a7276'); for (let h = 3.4; h < 22; h += 3.2) sw.box(b, c - 4.1, c + 4.1, h, h + .06, -3.68, -3.55, '#6a7276'); solids.push({ ring: q, top: G + 22.8 }, { ring: f, top: G + 25.4 })
  }
  // 두 탑 사이 문: 콘크리트 틀
  { const y = foot(sw.at(48, -3)) - G; for (const m of [45.4, 50.4]) sw.box(b, m - .2, m + .2, y - .6, y + 3.6, -4.4, 0, '#cfcdc5'); sw.box(b, 45.2, 50.6, y + 3.3, y + 3.75, -4.8, 0, '#dad8d0'); sw.box(b, 45.6, 50.2, y, y + 3.3, -.14, .1, '#2a3034'); for (const m of [46.8, 49]) sw.window(b, m, y + .05, 1.9, 2.6, { split: [.5], frame: '#aab2b5', glass, k: -.15 }) }
  // 1공학관과 잇는 열린 복도 네 층: 층마다 회색 난간벽
  const base = foot([24, -84]) - G, y0 = G + base, rough = '#c3c0b6'
  { const deck: Point[] = [[22.4, -101.2], [27.4, -104.4], [36.6, -88], [30.6, -84]]; for (const h of [6.6, 9.5, 12.5, 15.4]) { b.volume(deck, y0 + h - .5, y0 + h - .2, '#d9dad6'); deck.forEach((p, i) => { if (i % 2) { const e = side(p, deck[(i + 1) % 4], [29.4, -94.4], y0); e.box(b, 0, e.long, h - .55, h + .5, -.12, .1, '#b4b9bc'); for (let m = 1.8; m < e.long; m += 1.8) e.box(b, m - .02, m + .02, h - .55, h + .5, -.14, 0, '#8f969a'); if (h < 15) e.box(b, 0, e.long, h + .85, h + .9, -.05, 0, '#c9cdcd') } }) } for (const [x, z] of [[23, -100.6], [27.2, -103.6], [31.8, -95.6], [27.4, -92.6], [35.8, -88.4], [31, -84.8]]) b.box(.5, 12.4, .5, x, y0 + 9.2, z, '#c9cac6', .58) }
  // 유리 계단탑과 콘크리트 머리
  { const q: Point[] = [[21.6, -89.6], [26.8, -92.8], [31, -86], [25.8, -82.8]]; b.volume(q, y0 - 1, y0 + 17, 'glass#8ba7ae'); b.volume(q.map(([x, z]): Point => [26.3 + (x - 26.3) * 1.06, -87.8 + (z + 87.8) * 1.06]), y0 + 16.9, y0 + 19.9, '#d0cfc8'); for (let i = 0; i < 4; i++) { const p = q[i], r = q[(i + 1) % 4]; for (const f of [0, .2, .4, .6, .8]) b.box(.12, 17, .12, p[0] + (r[0] - p[0]) * f, y0 + 8.5, p[1] + (r[1] - p[1]) * f, '#b9c6c8', .56); { const l = Math.hypot(r[0] - p[0], r[1] - p[1]); b.box(l * .19, 17, .07, (p[0] + r[0]) / 2, y0 + 8.5, (p[1] + r[1]) / 2, 'glass#93b3b5', -Math.atan2(r[1] - p[1], r[0] - p[0])) } for (let h = 2.9; h < 17; h += 2.9) b.box(Math.hypot(r[0] - p[0], r[1] - p[1]), .14, .14, (p[0] + r[0]) / 2, y0 + h, (p[1] + r[1]) / 2, '#b9c6c8', -Math.atan2(r[1] - p[1], r[0] - p[0])) } solids.push({ ring: q, top: y0 + 20 }) }
  // 마당 쪽 콘크리트 큰 틀: 왼쪽은 문과 2층 띠창, 오른쪽은 쉬는 자리
  { const f = side([11.6, -89], [18.4, -78.4], [24, -88], y0), L = f.long, D = 10.6, near = nearby(group, f.at(6, 3), y0 + 3, 120); concrete(f, near.fine, 7.1, .9, L, D, 0); for (const [m, d] of [[2.6, 1.6], [6.4, 1.6], [10.4, 1.6], [8.4, 5], [11, 5]]) { const [x, z] = f.at(m, d); near.fine.add(new THREE.CylinderGeometry(.11, .11, .26, 12).translate(x, y0 + 5.98, z), '#7d7b74') } for (const [m0, m1] of [[0, .9], [L - .9, L]]) { f.box(b, m0, m1, -1.4, 6.2, 0, D, rough); solids.push({ ring: f.quad(m0, m1, 0, D), top: y0 + 6.2, bottom: y0 - 1.4 }) } f.box(b, 0, L, 6.1, 7.1, 0, D, rough); f.box(b, .3, L - .3, 7.1, 7.14, .3, D, '#a9a79e')
    f.box(b, .9, 6.6, 3.1, 6.1, 4.6, D, '#b5b2a8'); f.window(b, 3.75, 4.2, 5.5, 1.7, { split: [.25, .5, .75], frame: '#4a5257', glass: '#7f908c', k: 4.6 }); f.box(near.fine, 3.8, 6.4, 4.24, 4.95, 4.5, 4.53, '#3a4346'); f.box(b, 6.5, 6.8, 0, 6.1, 4.6, D, '#b5b2a8'); f.box(b, .9, 6.5, 0, 3.1, 7.4, 7.6, '#2b3135'); for (const m of [1.9, 3.7, 5.5]) f.window(b, m, .05, 1.6, 2.5, { split: [.5], frame: '#aab2b5', glass: '#5f7278', k: 7.36 })
    f.box(b, 6.8, L - .9, 0, 6.1, 8.4, 8.7, '#6b7074'); for (const [i, m] of [8.1, 9.6, 11].entries()) { f.box(b, m - .6, m + .6, 1.45, 2.35, 8.34, 8.4, '#dfe3e2'); f.box(near.fine, m - .53, m + .53, 1.52, 1.86, 8.31, 8.34, ['#5b7d5c', '#46688a', '#7c8b6a'][i]); f.box(near.fine, m - .53, m + .53, 1.86, 2.28, 8.31, 8.34, ['#8fb6d2', '#b9cfdc', '#7ea9cb'][i]) } for (const m of [8, 10.6]) { const [x, z] = f.at(m, 6.6); b.box(1.7, .08, .8, x, y0 + .75, z, '#4e4a45', f.yaw); for (const k of [-.75, .75]) f.box(b, m - .85, m + .85, .4, .46, 6.6 + k - .15, 6.6 + k + .15, '#4e4a45'); b.box(.07, 2.4, .07, x, y0 + 1.2, z, '#3a3a38'); b.add(new THREE.ConeGeometry(1.35, .5, 8).translate(x, y0 + 2.5, z), m < 9 ? '#6b665e' : '#bfae8c'); b.add(new THREE.CylinderGeometry(1.35, 1.37, .14, 8, 1, true).translate(x, y0 + 2.2, z), m < 9 ? '#59554e' : '#a8987a'); b.add(new THREE.ConeGeometry(.42, .2, 8).translate(x, y0 + 2.76, z), m < 9 ? '#6b665e' : '#bfae8c') }
    near.close(); solids.push({ ring: f.quad(.9, 6.5, 7.4, D), top: y0 + 6.1, bottom: y0 - 1 }, { ring: f.quad(6.5, L - .9, 8.4, D), top: y0 + 6.1, bottom: y0 - 1 }, { ring: f.quad(0, L, 0, D), top: y0 + 7.1, bottom: y0 + 6.1 }) }
  void nw
  no(sw.at(sw.long - 2.3, -.1), G + 23.55, -sw.n[0], -sw.n[1], '#2c3170', 2.6); no(ne.at(2.3, -.1), G + 23.55, -ne.n[0], -ne.n[1], '#2c3170', 2.6); void wide
  solids.push({ ring, top }); return { base: G - 1, top: G + 25.4, roof: top }
}

/** 제2공학관: 아래 세 층은 짙은 돌, 위 다섯 층은 흰 돌. 0은 남쪽 찻길 */
export function eng2(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, [A, B, C, D] = [[-47.3, -31.7], [-32.3, -41.3], [9.7, 24.3], [-5.3, 34.3]] as Point[], mid: Point = [-18.8, -3.6], G = foot([-21.5, 41.3]) - .1, ring = [A, B, C, D], cut = G + 8.9, top = G + 27.4
  const w = side(D, A, mid, G), s = side(D, C, mid, G), e = side(C, B, mid, G), n = side(A, B, mid, G), glass = '#6b7c82', frame = '#3f474c', grey = '#878e94', steel = '#6f777d'
  wall([ring], G - 2, cut, 'bluestone', { down: true }); wall([ring], cut, top, 'whitestone'); lip(ring, cut - .05, .1, '#5f666c', -.22); roof([ring], top, '#c9d0d4', '#e3e5e2', .45)
  const up = [9.75, 13.25, 16.75, 20.25, 23.75], low = [-.65, 2.75, 6.15], big: Pane = { w: 2.15, tall: 1.35, split: [.5], rows: [.72], frame, glass, edge: .05 }, thin: Pane = { w: .84, tall: 1.4, split: [.36], rows: [.8], frame: '#5a5f61', glass, edge: .03 }, one: Pane = { w: 1.15, tall: 1.3, split: [.5], rows: [.7], frame, glass, edge: .05 }
  // 서쪽: 6.4m마다 세로로 내민 짙은 기둥판, 아래로 쇠 물받이
  for (let i = 0; i < 12; i++) { const m = 8 + i * 6.4; if (m < w.long - .6) { w.box(b, m - .55, m + .55, 6.9, 27.75, -.95, .05, grey); w.box(b, m - .57, m + .57, 6.8, 7, -1, .05, '#666d73'); w.box(b, m - .58, m - .5, 7, 27.7, -.98, 0, '#70777d'); w.box(b, m - .14, m + .14, -2, 6.9, -.4, -.12, '#7d8489') }
    const c = m - 6.4; for (const o of [1.75, 4.75]) for (const h of up) if (c + o > .8 && c + o < w.long - 1) w.window(b, c + o, h, big.w, big.tall, { ...big, shade: true }); for (const o of [.95, 2.2, 3.85, 5.35]) for (const h of low) if (G + h + .9 > foot(w.at(c + o, -.6)) && c + o > .8 && c + o < w.long - .6 && !(h < 6 && c + o > 17.6 && c + o < 24)) { w.window(b, c + o, h, thin.w, h < 0 ? 1.9 : thin.tall, { ...thin, shade: true }); w.box(b, c + o - .4, c + o - .14, h + .03, h + 1.08, -.085, 0, '#2b3135'); w.box(b, c + o - .48, c + o + .48, h - .1, h - .02, -.12, .05, '#9aa1a5') } }
  // 서쪽 문: 다리 건너 콘크리트 상자
  { const y = foot([-27, 18]) - G; w.box(b, 18.6, 18.95, y - .2, y + 3.9, -3.2, .1, '#c4c1b4'); w.box(b, 18.6, 23.6, y + 3.55, y + 3.9, -3.2, .1, '#c4c1b4'); w.box(b, 23.3, 23.6, y - .2, y + 3.9, -3.2, .1, '#c4c1b4'); w.box(b, 18.9, 23.4, y, y + 3.5, -.12, .1, '#2a3034'); for (const m of [20, 22.3]) w.window(b, m, y + .05, 1.9, 2.6, { split: [.5], frame: '#aab2b5', glass, k: -.12 }) }
  for (const o of [2.7, 5.45, 8.75, 11.8, 14.7]) { for (const h of up) s.window(b, o + .7, h, one.w, one.tall, { ...one, shade: true }); for (const h of [.2, 3.1, 6.15]) s.window(b, o + .7, h, 1.2, 1.5, { ...one, shade: true }) }
  // 동쪽: 창 다섯 줄, 짙은 세로 띠, 번호. 창 자리는 드론 장면에서 잰 값
  for (const h of up) { for (const m of [2.9, 6.3, 9.6, 12.9, ...[0, 1, 2, 3, 4, 5].map(i => 37.9 + i * 3.34), ...[0, 1, 2, 3].map(i => 62.9 + i * 3.3)]) e.window(b, m, h, 2.3, 1.45, { ...big, shade: true }); for (const m of [26.7, 31.6]) e.window(b, m, h, 1.35, 1.35, { ...one, shade: true }) }
  e.box(b, 57.2, 60.1, 9.2, 23.9, -.06, .05, '#3a4248'); for (let h = 9.5; h < 23.8; h += .7) e.box(b, 57.3, 60, h, h + .08, -.12, 0, '#59636a')
  // 동쪽 현관탑: 옅은 회색 벽, 앞뒤 유리, 안쪽은 더 높은 계단실
  { const q = e.quad(16.8, 23, -3.4, .2), box = e.quad(18.2, 24, -14.2, -2.2), h = 17.4, bs = side(box[0], box[3], [box[1][0], box[1][1]], G); wall([q], G, G + 26, 'solid', { down: true }); roof([q], G + 26, '#d5d8d6', '#dfe1de', .3); e.window(b, 19.8, 22.2, 2.4, 1.7, { ...big, k: -3.4 }); wall([box], G + 1.6, G + h, 'solid', { down: true }); roof([box], G + h, '#e6e8e6', '#dfe1de', .4)
    for (const k of [18.15, 24.05]) { const f = k < 20 ? -1 : 1; if (f < 0) { e.box(b, k - .06, k + .06, 12.6, 15, -10.6, -4.8, '#434c51'); for (const d of [-10.6, -8.7, -6.7, -4.8]) e.box(b, k - .1, k + .1, 12.6, 15, d - .05, d + .05, '#6b7276'); e.box(b, k - .1, k + .1, 14.2, 14.3, -10.6, -4.8, '#6b7276'); continue }
      for (let i = 0; i < 6; i++) e.box(b, k - .06, k + .06, 6 + i * 1.75, 7.6 + i * 1.75, -11, -4.6, i % 2 ? '#93b3b6' : '#6f8f96'); e.box(b, k - .05, k + .05, 5.9, 16.5, -11.1, -10.9, '#dfe4e3'); for (const d of [-9, -7, -5]) e.box(b, k - .09, k + .09, 6, 16.4, d - .05, d + .05, '#dfe4e3') } east2(t, e)
    no(bs.at(1.5, -.1), G + h - 1.5, -bs.n[0], -bs.n[1], '#454c52', 1.5); { const p = e.at(24.1, -12.8); no(p, G + h - 1.5, e.u[0], e.u[1], '#454c52', 1.5) } solids.push({ ring: q, top: G + 26 }, { ring: box, top: G + h }) }
  // 북쪽 끝: 쇠틀에 짙은 루버를 끼운 바깥 계단
  { const L = n.long, y = foot(n.at(9, -4)) - G; n.box(b, .3, L - .3, y - 1, 24.4, -.5, .02, '#2f363b'); for (const [m0, m1] of [[.3, 6.2], [9.4, L - .1]] as const) for (let h = y + .3; h < 24; h += 3) wall([n.quad(m0, m1, -3.1, -2.95)], G + h, G + Math.min(24.3, h + 2.9), 'louverdark'); for (const k of [0, L - .1]) for (let h = y + .3; h < 24; h += 3) wall([n.quad(k, k + .12, -3, 0)], G + h, G + Math.min(24.3, h + 2.9), 'louverdark')
    for (const m of [.05, 6.2, 9.4, L - .05]) for (const k of [-3.15, -1.6]) n.box(b, m - .13, m + .13, y - .3, 27.6, k - .13, k + .13, steel); for (let h = y + 3.2; h < 28; h += 3) { n.box(b, 0, L, h - .1, h + .1, -3.25, -3.05, steel); n.box(b, 6.2, 9.4, h - .15, h, -3, 0, '#a3a8aa'); if (h < 23) { for (const o of [.12, 1.05]) n.box(b, 6.2, 9.4, h + o, h + o + .05, -3.05, -3, '#c3c9ca'); for (let m = 6.36; m < 9.4; m += .16) n.box(b, m, m + .03, h + .12, h + 1.05, -3.04, -3.01, '#c3c9ca') } } for (let m = 1.5; m < L; m += 1.5) n.box(b, m - .05, m + .05, 24.3, 27.6, -3.2, -3.1, steel); for (const k of [-3.15, -1.6]) n.box(b, 0, L, 27.5, 27.7, k - .1, k + .1, steel); for (const m of [.05, 3.1, 6.2, 9.4, 13.5, L - .05]) n.box(b, m - .08, m + .08, 27.5, 27.7, -3.2, 0, steel)
    solids.push({ ring: n.quad(0, L, -3.2, 0), top: G + 27.6 }) }
  e.box(b, 7.95, 8.17, -1, 27.5, -.3, -.06, '#dfe0dd')
  // 옥상 태양광 판 두 줄
  for (let i = 0; i < 9; i++) for (const k of [5.6, 12.4]) { const m = 4 + i * 8, p = w.at(m + 3.7, k); if (m + 7.6 < w.long) b.box(7.5, .12, 6.2, p[0], top + 1.5 + (k < 9 ? .1 : 0), p[1], '#5b7ba6', w.yaw) }
  no(e.at(1.7, -.1), top - 1.5, -e.n[0], -e.n[1], '#454c52', 2.2); no(e.at(e.long - 1.8, -.1), top - 1.5, -e.n[0], -e.n[1], '#454c52', 2.2); solids.push({ ring, top })
  return { base: G - 2, top: G + 28, roof: top }
}

/** 꼭짓점을 조금씩 흩어 깨진 돌처럼 */
const chip = (g: THREE.BufferGeometry, seed: number) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = Math.sin(Math.round(x * 9) * 12.9 + Math.round(y * 9) * 78.2 + Math.round(z * 9) * 37.7 + seed) * .13; p.setXYZ(i, x * (1 + k), y + (y > .3 ? k * 1.1 : 0), z * (1 - k)) } const flat = g.index ? g.toNonIndexed() : g; flat.computeVertexNormals(); return flat }
/** 세워 놓은 큰 자연석 한 줄. 크기와 기울기를 조금씩 달리한다 */
export function boulders(k: Kit, path: Point[], size: number, o: { tones?: string[]; tall?: number; bare?: boolean } = {}) {
  let i = 0; for (let j = 1; j < path.length; j++) { const [a, c] = [path[j - 1], path[j]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / (size * 1.15))); for (let m = 0; m < n; m++, i++) { const f = m / n, r = (s: number) => Math.abs(Math.sin(i * s + size)), x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, w = size * (1 + r(7.3) * .5), h = size * (1.5 + r(3.9) * .7) * (o.tall ?? 1), y = k.y(x, z), g = chip(new THREE.CylinderGeometry(.5, .66, 1, 5, 2), i).scale(w, h, size * .72).rotateX((r(2.1) - .5) * .24).rotateY(-Math.atan2(c[1] - a[1], c[0] - a[0]) + (r(5.7) - .5) * .5); k.b.add(g.translate(x, y + h / 2 - .45, z), 'rock' + (o.tones ?? ['#74766f', '#84857d', '#93938a', '#7b7a6e'])[Math.floor(r(9.1) * 3.99)]); if (!o.bare) for (let v = 0; v < 2; v++) if (r(4.7 + v) > (v ? .62 : .1)) { const e = size * (v ? .34 : .62); k.b.add(chip(new THREE.IcosahedronGeometry(e, 1), i + v).scale(v ? 1.1 : 1.45, v ? 1.5 : .85, v ? 1 : 1.05).translate(x + (r(8.1 + v) - .5) * size, y + h * (v ? .7 : 1) - (v ? .5 : .55) - r(6.1 + v) * size * (v ? .2 : .14), z), ['#3f5a2b', '#48642f', '#526e36'][Math.floor(r(1.7 + v) * 2.99)]) }; if (i % 3 === 1) k.solid(x, z, size * 3.2, size, -Math.atan2(c[1] - a[1], c[0] - a[0]), y + h - .4, y - 1) } }
}
/** 2공학관 서쪽 보도와 문 앞 다리, 북쪽 은행나무, 남쪽 잔디 */
/** 1공학관 앞벽을 따라 m, 벽에서 밖으로 o */
const front = (m: number, o: number): Point => [-25.4 + .8385 * m - .5449 * o, -93.6 - .5449 * m - .8385 * o]
/** 1공학관 앞: 주차장에서 정문과 두 바퀴 자리까지 거의 평평하다(거리뷰 세 자리) */
export const frontPad: Survey = { ring: [front(13, -2.5), front(66, -2.5), front(66, 5), front(52, 7), front(36, 9), front(13, 9)], from: [-25, -127], soft: 3, spots: [[13, 0, 0], [13, 9, 0], [27, 0, 0], [27, 9, -.04], [38, 0, -.1], [38, 9, -.15], [52, 0, -.3], [52, 7, -.35], [66, 0, -.8], [66, 5, -.85]].map(([m, o, y]): [number, number, number] => [...front(m, o), y]) }
export const engYard: Partial<Yard> = {
  floors: [{ ring: [front(15, 4), front(37, 4), front(37, 15), front(15, 15)], look: 'asphalt' }, { ring: [front(36.4, .3), front(66, .3), front(66, 5.6), front(52, 6.6), front(36.4, 7.4)], look: 'soil' }, { ring: [[-50, -50], [-55.6, -41], [-57.3, -34.3], [-56.7, -29.8], [-52.2, -22.6], [-48.9, -16.5], [-41.1, -2], [-38.7, 4], [-32.7, 20], [-27, 33], [-19.6, 33], [-24.7, 22], [-30.7, 10.7], [-35.3, -2.7], [-41.1, -14.9], [-47.2, -24.8], [-49.7, -31], [-50, -36.5], [-47.8, -42.6], [-44.6, -48.5]], look: 'asphalt' }, { ring: [[-49, -31], [-46.6, -31.6], [-36, -9], [-26.6, 11], [-23.4, 16.6], [-26, 18.6], [-30.5, 10.7], [-35.1, -2.7], [-40.9, -14.9], [-47, -25]], look: 'brick' }, { ring: [[-50.4, -57.6], [-47.6, -56], [-50.2, -50], [-55.8, -41], [-57.5, -34.3], [-56.9, -29.8], [-52.4, -22.6], [-49.1, -16.5], [-41.3, -2], [-38.9, 4], [-32.9, 20], [-27.2, 33], [-31, 33], [-37.4, 18], [-43, 6], [-46, -2], [-54.6, -18], [-59.6, -30], [-60.4, -36], [-57.8, -43.8], [-53.4, -51.2]], look: 'grass' }, { ring: [[-28, 21.4], [-26.4, 16], [-15.4, 13], [-13.4, 17]], look: 'stone' }, { ring: [[-33, 18.4], [-41, 20.6], [-48.6, 26], [-55, 30.6], [-54, 32.4], [-47.6, 28], [-40.4, 22.8], [-32.2, 20.8]], look: 'brick' }],
  lines: [line([[-40.6, -105.2], [-43.6, -111.6]], 3.8, '#8b9093'), kerb([-50, -50], [-55.6, -41], [-57.3, -34.3], [-56.7, -29.8], [-52.2, -22.6], [-48.9, -16.5], [-41.1, -2], [-38.7, 4], [-32.7, 20], [-27, 33]), kerb([-35.3, -2.7], [-30.7, 10.7], [-24.7, 22]), line([[-50.2, -24], [-45, -15.7], [-34.2, 9]], .14, '#d8a92c'), line([[-35.0, 13.3], [-29.4, 10.7]], 1.8, '#dfae35'), line([[-33.6, 14.9], [-32.5, 17.2]], .5), line([[-32.7, 14.5], [-31.6, 16.8]], .5), line([[-31.8, 14.0], [-30.7, 16.4]], .5), line([[-30.9, 13.6], [-29.8, 16.0]], .5), line([[-30.0, 13.2], [-28.9, 15.5]], .5), line([[-29.1, 12.8], [-28.0, 15.1]], .5), line([[-32.2, 19.3], [-26.6, 16.7]], 1.8, '#dfae35'), line([[-30.8, 20.9], [-29.7, 23.2]], .5), line([[-29.9, 20.5], [-28.8, 22.8]], .5), line([[-29.0, 20.0], [-27.9, 22.4]], .5), line([[-28.1, 19.6], [-27.0, 22.0]], .5), line([[-27.2, 19.2], [-26.1, 21.5]], .5), line([[-26.2, 18.8], [-25.2, 21.1]], .5), line([[-29.4, 25.3], [-23.7, 22.7]], 1.8, '#dfae35'), line([[-56.6, -31.4], [-49.9, -32.6]], 1.8, '#dfae35'), line([[-51.4, -23], [-46.8, -25]], 1.8, '#dfae35'), line([[-55.7, -27.5], [-54.4, -25.3]], .5), line([[-54.7, -28.1], [-53.4, -25.8]], .5), line([[-53.8, -28.6], [-52.5, -26.4]], .5), line([[-52.8, -29.2], [-51.5, -26.9]], .5), line([[-51.9, -29.7], [-50.6, -27.5]], .5), line([[-50.9, -30.3], [-49.6, -28.0]], .5), line([[-54.8, -43.4], [-48, -42]], 1.8, '#dfae35'), kerb([-46.6, -31.6], [-36, -9], [-26.6, 11], [-23.4, 16.6])],
  clear: [[[-49, -60], [-44, -54], [-52, -44], [-54, -30], [-46, -8], [-54, -6], [-62, -20], [-65, -36], [-60, -48], [-54, -58]], [[-34, -122], [-20, -134], [44, -170], [50, -144], [-26, -92]], [[62, -8], [90, -28], [116, -14], [98, 8], [74, 14]], [[-60, -46], [-46, -52], [-26, -46], [-30, -38], [-46, -28], [-22, 14], [-4, 40], [14, 28], [32, 26], [40, 32], [16, 46], [-10, 50], [-30, 34], [-50, -10]]],
  trees: [[-50.4, -6, 5, 2.4], [-53.4, -3, 5, 2.6], [-49, -1, 5, 2.2], ...row([-58.6, -56], [-67.4, -34], 8, 4, 1.1), ...row([-67.6, -33], [-59, -9], 9, 4, 1.1), ...row([-68, -48], [-71.6, -26], 7, 4, 1.2), [-31.4, -104, 1, .95], [-26.4, -107.6, 1, .95], [-29, -98.6, 1, .9], [-20.8, -111.2, 1, .85], [-17.4, -111.4, 16, 1.05], [-13, -112.6, 16, .95], [-24.4, -99.5, 16, 1.0], [-33.3, -99.2, 16, 0.95], [-28.8, -95.4, 7, 1.5], [8.6, -126.4, 2, 1.8], [15, -128.8, 2, 1.8], [21, -132.8, 9, 1.8], [27.4, -137.2, 9, 1.9], [33.4, -141, 9, 2], [38, -143.6, 0, .7], [48.6, -139.1, 0, 0.85], [51.2, -135.8, 0, 0.95], [53.3, -132.2, 0, 0.8], [55.9, -128.8, 0, 0.9], [57.8, -125.5, 0, 0.8], [49.2, -137.1, 4, 1.2], [51.5, -133.6, 4, 1.3], [53.9, -130.1, 4, 1.2], [56.1, -126.8, 4, 1.3], [-15.4, -110.1, 6, 0.42], [-18.9, -108.1, 6, 0.45], [-22.2, -105.9, 6, 0.4], ...row([58, -8.6], [66, -11.6], 3, 3, .9), ...row([-42, -45.6], [-31, -52], 5, 9, .8), ...row([-45, -39.4], [-35.4, -45.4], 4, 9, .85), [-29, -47, 7, .75], ...row([-34, -11], [-22.4, 9], 5, 0, .55), [20.6, 26, 0, 1.3], [25.6, 23, 0, 1.4], [29, 19, 0, 1.3], [25, 13.6, 0, 1.25], [21, 6, 0, 1.15]],
  hedges: [{ line: [[-57, -51], [-61, -43], [-62.2, -36], [-61.4, -29.6], [-59, -23], [-56, -16.6]], size: 1.4, gap: 1.8 }, { line: [[-52, -17.4], [-49.4, -12]], size: .9, gap: 1.3 }, { line: [[-51.4, -10], [-46.4, -.4], [-43.4, 6.4], [-39, 15.6]], size: 1.3, gap: 1.5 }, { line: [[-36.6, 23.6], [-32.4, 32]], size: 1.1, gap: 1.4 }, { line: [[-49, -35.6], [-36, -44.4]], size: .7 }],
  build: k => {
    // 1공학관 정문: 차양 아래 단과 넓은 계단, 왼쪽 흰 비탈, 벽을 따라 내려오는 난간 달린 비탈길, 풀빛 그물 지붕 아래 두 바퀴
    { const G = k.y(-25, -127), f = side(front(0, 0), front(85, 0), [16, -108], G), yaw = Math.atan2(-f.n[0], -f.n[1]), hi = .8, metal = '#dfe3e3', { fine, close } = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, front(27, 3), G + 1)
      k.platform([front(19.5, .05), front(34.9, .05), front(34.9, 3.1), front(19.5, 3.1)], G + hi, 'stone', '#b5b3ab', 1.6); k.tiers(...front(24.8, 4.75), 10.4, 5, .33, hi / 5, yaw, '#b3b1a9', .02, G)
      k.lean(front(32.5, 6.6), front(32.5, 3), 4.6, G + .04, G + hi, '#dcdad2'); k.lean(front(8, 2.1), front(19.6, 2.1), 1.7, G + .06, G + hi, '#c4c3bc')
      const bar = (a: Point, c: Point, ya: number, yc: number) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (const h of [.45, .9]) { const g = new THREE.BoxGeometry(Math.hypot(d, yc - ya), .05, .05).rotateZ(Math.atan2(yc - ya, d)).rotateY(t).translate((a[0] + c[0]) / 2, (ya + yc) / 2 + h, (a[1] + c[1]) / 2); fine.add(g, metal) } const n = Math.max(1, Math.round(d / 1.3)); for (let i = 0; i <= n; i++) fine.box(.05, .92, .05, a[0] + (c[0] - a[0]) * i / n, ya + (yc - ya) * i / n + .46, a[1] + (c[1] - a[1]) * i / n, metal) }
      for (const o of [1.35, 2.85]) bar(front(8, o), front(19.6, o), G + .06, G + hi); bar(front(30.4, 3.2), front(34.7, 3.2), G + hi, G + hi); for (const m of [30.3, 34.7]) bar(front(m, 6.4), front(m, 3.2), G + .05, G + hi)
      const y = k.y(...front(43, 2)) - G; for (const m of [37.4, 41.2, 45, 48.8]) for (const o of [.5, 2.9]) f.box(fine, m - .03, m + .03, y, y + (o < 1 ? 2.35 : 2.05), -o - .03, -o + .03, '#5f7f6c'); { const g = new THREE.BoxGeometry(11.8, .04, 2.7).rotateX(.12).rotateY(f.yaw).translate(...((): [number, number, number] => { const [x, z] = front(43.1, 1.7); return [x, G + y + 2.24, z] })()); fine.add(g, '#5e8a70') }
      for (let i = 0; i < 9; i++) { const m = [38, 39, 40.4, 41.6, 42.4, 44, 45.6, 47.4, 53.6][i], [x, z] = front(m, i > 7 ? 3 : 1.9), g = k.y(x, z), t = f.yaw + Math.PI / 2 + Math.sin(i * 3) * .2, cs = Math.cos(t), sn = Math.sin(t), tone = ['#23272a', '#8a2f2c', '#2b3a55', '#2a2c2e', '#c5c8c8'][i % 5]; for (const e of [-.55, .55]) fine.add(new THREE.CylinderGeometry(.27, .27, .1, 12).rotateX(Math.PI / 2).rotateY(t).translate(x + cs * e, g + .28, z - sn * e), '#1f2123'); fine.box(.9, .3, .26, x, g + .62, z, tone, t); fine.box(.12, .5, .5, x + cs * .5, g + .85, z - sn * .5, '#2a2d2f', t) }
      close() }
    // 남서쪽 늘어진 나무 옆 높이 깎은 산울타리와 골목 어귀 말뚝
    boxed(k, [{ line: [[-37, -101.8], [-34.8, -98.2], [-32.8, -95.2]], w: 1.1, h: 2.1 }], '#9db07a', 1.2); k.bollards([[-38.6, -105.4], [-42.6, -105]], 1.35, '#8f7f6a')
    },
}
