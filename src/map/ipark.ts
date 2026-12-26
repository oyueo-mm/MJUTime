import * as THREE from 'three'
import { avenue, local } from './avenue'
import type { Point } from './campus'
import { board, dot, fill, Fronts, glass, lines, poster, write, type Glass, type Paint, type Word } from './fronts'
import type { Shape, Survey } from './works'
import type { Kit } from './yards'

/** MCC관 길 건너 아파트 상가: 둥근 마당을 사이에 둔 3층 두 채. 지붕은 아파트 정원과 이어진다.
 *  자리는 항공사진(지붕이 기운 만큼 1.8m 당김), 높이와 가게는 2026년 7월 거리뷰 열 자리. 못 읽은 간판은 줄로만 둔다.
 *  둥근 마당 뒷벽은 문 없이 층층이 나온 회색 돌판이고 자전거는 그 앞 가운데에 선다(같은 거리뷰).
 *  어림: 둥근 면 가게의 너비, 뒷벽 돌판의 두께, 자전거 생김새, 서쪽 끝 둥근 계단의 칸수, 정원의 나무 자리.
 *  s와 o는 avenue.ts와 같다. 둥근 면은 마당 가운데에서 잰 각 t(도): 0은 길 반대쪽, +는 동쪽 */
const MID: Point = [-95.3, -12], R = 17, FRONT = { east: -16.4, west: -18.4 }, EAST: Point = [-30.8, -78.9], WEST: Point = [-111, -155]
const T = { east: 75, inner: 14, west: -67.9 }
const bow = (t: number, r = R): Point => { const a = t * Math.PI / 180; return avenue(MID[0] + r * Math.sin(a), MID[1] - r * Math.cos(a)) }
const arc = (a: number, c: number, r: number, step = 5): Point[] => { const n = Math.max(1, Math.round(Math.abs(c - a) / step)); return Array.from({ length: n + 1 }, (_, i) => bow(a + (c - a) * i / n, r)) }
/** 서쪽 끝 둥근 계단. 각은 0이 길 반대쪽 */
const STEP_MID: Point = [-165.6, -18.6], STEP = { in: 8.4, out: 11, from: 74, to: -52 }
const coil = (t: number, r: number): Point => { const a = t * Math.PI / 180; return avenue(STEP_MID[0] + r * Math.sin(a), STEP_MID[1] - r * Math.cos(a)) }
const coils = (a: number, c: number, r: number, n = 14): Point[] => Array.from({ length: n + 1 }, (_, i) => coil(a + (c - a) * i / n, r))

/** 동쪽 끝은 길모퉁이를 따라 비스듬하다 */
const eastRing: Point[] = [avenue(EAST[0], FRONT.east), avenue(EAST[1], FRONT.east), ...arc(T.east, T.inner, R, 15.25).slice(1), bow(T.inner, 27), bow(32, 27), avenue(-72, -27.5), avenue(-52, -27.5), avenue(-49, -34), avenue(-38.4, -35.6), [-387, 450.2]]
const westRing: Point[] = [avenue(WEST[0], FRONT.west), avenue(WEST[1], FRONT.west), avenue(WEST[1], -28), avenue(-116, -28), bow(-32, 26), bow(-T.inner, 27), ...arc(-T.inner, T.west, R, 13.5).slice(0, -1)]
const coreRing: Point[] = [bow(-15, 22.5), bow(15, 22.5), bow(15, 31.5), bow(-15, 31.5)]
/** 서쪽 끝 계단에 걸리는 아파트 모서리를 벽 밖까지만 깎는다 */
export const clearSteps = (ring: Point[]): Point[] => ring.flatMap(p => Math.hypot(p[0] + 479.8, p[1] - 540.6) < .5 ? [[-482.4, 539.2], [-478.8, 538.8]] as Point[] : [p])
/** 서쪽 찻길 북쪽 보도의 바깥 가장자리 */
const VERGE: Point[] = [[-490.1, 548.8], [-506, 546.8], [-527, 542.4]]

/** 바닥 높이는 (-360, 424) 땅에서 잰다 */
const FLOOR = -.95, LAWN = 11.25, HIGH = 13.3
export const IPARK_LOT: Point[] = [avenue(-14, 1), avenue(-172, 1), avenue(-172, -36), avenue(-14, -36)]
/** 길가 나무와 등을 저절로 놓지 않는 자리 */
export const IPARK_CLEAR: Point[] = [avenue(-30, -2), avenue(-176, -2), avenue(-176, -24), avenue(-30, -24)]

/** 가게 앞 보도와 둥근 마당, 큰길 서쪽 끝까지 */
export const IPARK_WALK: Survey = { ring: [avenue(-34, -8.4), avenue(-34, -19), avenue(-80, -20), ...arc(74, 17, 20, 12), bow(17, 28), bow(-17, 28), ...arc(-17, -68, 20, 11), avenue(-112, -22), avenue(-148, -22), avenue(-150, -25.4), avenue(-153.4, -25.4), ...coils(66, -54, 12, 10), avenue(-162, -8.4)], from: [-360, 424], soft: .6, spots: [[-34, -1], [-55, -1], [-78, -1], [-95, -1.02], [-115, -1.04], [-135, -1.06], [-160, -1.08], [-175, -1.08]].flatMap(([s, y]) => [[-9, y - .19], [-11, y - .06], [-15, y], [-20, y + .02], [-30, y + .02]].map(([o, h]): [number, number, number] => [...avenue(s, o), h])) }
export const IPARK_ROAD: Survey = { ring: [avenue(-38, -7.9), avenue(-38, -4.4), avenue(-88, -3), avenue(-88, 9), avenue(-158, 11), avenue(-176, 0), avenue(-176, -7.6)], from: [-360, 424], soft: 3, spots: [-36, -46, -58, -72, -88, -105, -125, -145, -165].flatMap(s => [-7, 1, 9].map((o): [number, number, number] => [...avenue(s, o), s > -40 ? -1.2 : -1.3])) }
/** 상가 서쪽 끝에서 서쪽과 남서쪽으로 오르는 찻길. 평평한 큰길에서 본래 땅까지 한 기울기로 잇는다 */
export const IPARK_RAMPS: { ring: Point[]; at: [Point, Point] }[] = [{ ring: [[-466, 553.5], [-480, 551.5], [-500, 548], [-520, 543], [-560, 535], [-560, 559], [-520, 571], [-490, 577], [-466, 579]], at: [[-466, 565], [-560, 547]] },
  { ring: [[-452, 575], [-462, 584], [-480, 599], [-495, 614], [-509, 601], [-491, 586], [-478, 576], [-464, 567]], at: [[-455, 567], [-500, 607]] }]
/** 상가 지붕 높이의 아파트 땅. 북쪽과 서쪽은 본래 땅으로 서서히 이어진다 */
export const IPARK_LAWN: Shape = {
  ring: [avenue(-34.5, -21), avenue(-78, -22.5), bow(66, 23.6), bow(48, 23.6), bow(30, 24), bow(19, 29.4), bow(-19, 29.4), bow(-32, 24), bow(-46, 23.6), bow(-58, 23.6), avenue(-114, -23.6), avenue(-151, -26.6), ...coils(58, -52, 12.7, 10), [-494, 548.4], ...VERGE.slice(1), avenue(-200, -125), avenue(-60, -128), [-440, 388], [-434.6, 397.4], [-425, 412.8], [-414.6, 428], [-408.4, 437.4], [-396, 457.6], [-388.4, 452.6]],
  from: [-360, 424], soft: 0, shape: () => LAWN,
  part: (x, z) => { const [s, o] = local([x, z]), q = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t) }; return q((s + 204) / 24) * q((o + 126) / 28) },
}

type Lay = (s: number) => Point
interface Face { long: number; at: (t: number, out: number) => Point; yaw: number }
const face = (l: Point, r: Point): Face => { const long = Math.hypot(r[0] - l[0], r[1] - l[1]), u: Point = [(r[0] - l[0]) / long, (r[1] - l[1]) / long]; return { long, yaw: -Math.atan2(u[1], u[0]), at: (t, out) => [l[0] + u[0] * t - u[1] * out, l[1] + u[1] * t + u[0] * out] } }

interface Shop { /** 마주 보아 왼쪽, 오른쪽(m) */ span: Point; sign: Paint; tone?: string; g: Glass; /** 차양 색 */ awn?: string; /** 기둥 색 */ post?: string }
const name = (back: string, words: Word[], art?: Paint) => board(back, words, art)
const GREY = '#c9c9c6', DARK = '#4b4e51', PANE = '#7fb0b2', RUST = '#c2552c', INK = '#2c2f32'

/** 큰길 쪽 1층 가게. s는 avenue의 거리, 서쪽부터 */
const SHOPS: Record<'east' | 'west', Shop[]> = {
  east: [
    { span: [-78.8, -73.4], tone: '#164f9c', sign: name('#1a5fb4', [['GS25', .5, .5, .66, '#ffffff']], (c, w, h) => { fill(c, w * .05, h * .4, w * .24, h * .2, '#58b9e6'); fill(c, w * .71, h * .4, w * .24, h * .2, '#58b9e6') }), g: { cut: 'w1 d1 w1.2', frame: '#33383c', room: 'shelf', top: .7 } },
    { span: [-73.4, -69.8], tone: '#a81d5c', sign: name('#c92a6e', [['아이파크', .3, .5, .56, '#ffe24a', { max: .5 }], ['부동산', .77, .5, .56, '#ffffff', { max: .38 }]]), g: { cut: 'w1.2 d.8', frame: '#c92a6e', room: 'office', art: (c, w, h) => { fill(c, w * .06, h * .42, w * .5, h * .3, '#f4eef1'); lines(c, w * .1, h * .46, w * .4, h * .22, '#c92a6e', 4) } } },
    { span: [-69.8, -65.4], tone: '#d99a1c', awn: '#3f3a37', sign: name('#f2b21f', [['아이스크림', .46, .5, .56, '#2f4fa8', { font: 'round', max: .5 }], ['할인', .85, .42, .5, '#d2322c', { font: 'round', max: .22 }]], (c, w, h) => { dot(c, w * .1, h * .5, h * .3, '#fbf3dc'); fill(c, w * .1 - h * .1, h * .34, h * .2, h * .32, '#e39a2a') }), g: { cut: 'd1 w1.6', frame: '#3a3533', room: 'shelf', art: (c, w, h) => { for (let i = 0; i < 4; i++) { const x = w * (.5 + i * .12); dot(c, x, h * .56, .13, ['#f3c4d2', '#f7efe0', '#e98fa8', '#c9e4d6'][i], .17); fill(c, x - .05, h * .6, .1, .24, '#d9a45a') } fill(c, w * .42, h * .3, w * .5, .22, '#26282a'); lines(c, w * .45, h * .32, w * .42, .16, '#f4f1e8', 2) } } },
    { span: [-65.4, -61], tone: '#1f3f78', sign: name('#234a9c', [['제일', .3, .5, .66, '#f4f6f8', { max: .3 }], ['부동산', .7, .5, .6, '#f1d23c', { max: .44 }]]), g: { cut: 'w1.4 d.8', frame: '#2f5fa8', room: 'office', art: (c, w, h) => { for (let i = 0; i < 6; i++) poster(c, w * .04 + i % 3 * .75, .35 + (i / 3 | 0) * 1, .66, .84, i % 2 ? '#f3d84a' : '#e7edf5', '#26478a'); void h } } },
    { span: [-61, -56.7], tone: '#b9b7ae', sign: name('#efede4', [['골드', .3, .5, .56, '#b28a2e'], ['부동산', .65, .5, .56, '#3a3a38']]), g: { cut: 'w1.2 d.8 w.6', frame: '#d7a71f', room: 'office', art: (c, w, h) => { fill(c, w * .04, h * .34, w * .4, h * .28, '#f0c62e'); write(c, '골드부동산', w * .24, h * .48, .34, '#2f2a20', { max: w * .36 }) } } },
    { span: [-56.7, -51.9], tone: '#26282a', awn: '#edb91f', sign: name('#303336', [['WE VAPE', .36, .5, .62, '#f3f3ef', { max: .5 }], ['전자담배', .8, .5, .5, '#f0c423', { max: .3 }]]), post: '#e0b01e', g: { cut: 'w1 d.9 w.8', frame: '#e6b51f', room: 'goods', art: (c, w, h) => write(c, '전자담배', w * .86, h * .55, .42, '#f0c423', { down: true }) } },
    { span: [-51.9, -48.6], tone: '#b7b5ad', awn: '#dd7f3b', sign: name('#f1efe8', [['라면조아', .62, .46, .5, '#ffffff', { font: 'round', max: .48 }]], (c, w, h) => { dot(c, w * .62, h * .46, w * .29, '#e2402f', h * .3); dot(c, w * .18, h * .48, h * .32, '#f3b8ae'); dot(c, w * .18, h * .42, h * .2, '#e2604f', h * .1); fill(c, w * .18 - h * .2, h * .46, h * .4, h * .18, '#e2604f') }), g: { cut: 'w1 d.8', frame: '#6a4a3a', room: 'food', art: (c, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 9; x++) fill(c, x * w / 9, h - 1 + y * .25, w / 9, .25, (x + y) % 2 ? '#d94a3a' : '#f7f1e8'); dot(c, w * .3, h * .42, .36, '#f0c9a0'); dot(c, w * .3, h * .32, .36, '#d8632f', .2) } } },
    { span: [-48.6, -45.3], tone: '#174486', sign: name('#1c55a5', [['우리은행', .52, .5, .6, '#ffffff', { max: .66 }]], (c, w, h) => dot(c, w * .1, h * .5, h * .26, '#8cc8ea')), g: { cut: 'w1 d1', frame: '#51606c', room: 'office', art: (c, w, h) => fill(c, 0, h * .3, w, .2, '#1c55a5') } },
    { span: [-45.3, -41.5], tone: '#3d4a44', sign: name('#57675f', [['푸른', .22, .5, .66, '#a9dcb2', { max: .3 }], ['부동산', .66, .5, .5, '#f2efe6', { max: .5 }]]), post: '#e2a81e', g: { cut: 'w1.7 d1', frame: '#eab326', room: 'office', art: (c, w, h) => { fill(c, .12, h * .36, w * .56, h * .5, '#eef1ec'); for (let i = 0; i < 7; i++) fill(c, .2 + i * w * .075, h * (.7 - i % 3 * .06), w * .05, h * (.16 + i % 3 * .06), '#8fb5cf'); write(c, '푸른', w * .82, h * .42, .42, '#bfe3f0'); write(c, '부동산', w * .82, h * .6, .32, '#bfe3f0', { max: w * .26 }) } } },
    { span: [-41.5, -37.5], tone: '#9c1f58', sign: name('#c02a70', [['일번지', .32, .5, .62, '#ffffff', { max: .5 }], ['부동산', .77, .5, .54, '#ffffff', { max: .36 }]]), post: '#c02a70', g: { cut: 'w1.2 d1', frame: '#c02a70', room: 'office', art: (c, w, h) => { write(c, '일번지', w * .27, h * .4, .46, '#f7d6e4'); lines(c, w * .1, h * .52, w * .36, h * .3, '#f7d6e4', 4) } } },
    { span: [-37.5, -31], tone: '#9fc4b2', sign: name('#bfdccd', [['내 마음에 뜬 안경 · 보청기', .57, .5, .46, '#35564a', { max: .72 }]], (c, w, h) => { c.strokeStyle = '#35564a'; c.lineWidth = .05; for (const e of [-.2, .2]) { c.beginPath(); c.arc(w * .1 + e, h * .5, .16, 0, 7); c.stroke() } }), post: '#cfe5d9', g: { cut: 'w1.3 d1 w.5', frame: '#d7e8df', room: 'goods', art: (c, w, h) => { poster(c, w * .86, h * .3, w * .12, h * .5, '#eaf4ee', '#4f8a72') } } },
  ],
  west: [
    { span: [-139.6, -133], tone: '#1d1f21', sign: name('#232528', [['보아스', .27, .5, .56, '#f4f3ee', { max: .3 }], ['이비인후과', .62, .5, .6, '#f0c52a', { max: .4 }], ['의원', .9, .5, .5, '#f4f3ee', { max: .16 }]], undefined), g: { cut: 'w1 w1 w.6 d.8 w1', frame: '#cfd2d0', room: 'curtain', art: (c, w, h) => { poster(c, w * .5, h * .2, .7, 1.7, '#3c78c0', '#ffffff') } } },
    { span: [-133, -128.9], tone: '#3a2f2a', awn: '#5a3a2e', sign: name('#43474a', [['명지약국', .56, .5, .64, '#f2f3ef', { max: .7 }]], (c, w, h) => { fill(c, w * .08, h * .4, h * .5, h * .18, '#e2483a'); fill(c, w * .08 + h * .16, h * .24, h * .18, h * .5, '#e2483a') }), g: { cut: 'w1 d1 w.8', frame: '#3a3c3e', room: 'shelf', art: (c, w, h) => { write(c, '약', w * .16, h * .42, .8, '#e8392c'); poster(c, w * .72, .5, .8, 1.7, '#c9362c', '#ffffff') } } },
    { span: [-128.9, -125], tone: '#3b3e41', sign: name('#55585b', [['FRANK', .28, .5, .56, '#f1f1ec', { max: .4 }], ['BURGER', .74, .5, .56, '#f1f1ec', { max: .42 }]], (c, w, h) => { dot(c, w * .5, h * .5, h * .2, '#f1f1ec', h * .14); fill(c, w * .5 - h * .2, h * .47, h * .4, h * .06, '#55585b') }), g: { cut: 'w1 d1', frame: '#1f2a24', room: 'food', art: (c, w) => poster(c, w * .66, .5, .62, 1.6, '#f1ede2', '#c23a2c') } },
    { span: [-125, -121.1], tone: '#6f9f48', sign: name('#86b858', [['MIDORI', .5, .3, .4, '#23331d'], ['BLACK', .5, .7, .4, '#23331d']]), g: { cut: 'd1 w1.2', frame: '#223127', room: 'cafe', art: (c, w, h) => { fill(c, w * .52, h * .1, w * .46, h * .85, 'rgba(20,44,32,.7)'); poster(c, w * .72, .5, .6, 1.5, '#eef0e4', '#2f5a3a') } } },
    { span: [-121.1, -117], tone: '#222426', awn: '#f0bd1f', sign: name('#2a2c2e', [['COMPOSE COFFEE', .5, .5, .52, '#f3c722']]), post: '#e9b81e', g: { cut: 'b1.2 d.9', frame: '#26282a', wall: '#f0bd1f', room: 'cafe', art: (c, w) => poster(c, w * .62, .4, .6, 1.4, '#f6efdc', '#b5472c') } },
    { span: [-117, -111.1], tone: '#c9a5ad', awn: '#eee9df', sign: name('#e3c3ca', [['UGLY GIMBAP · SNACK BAR', .5, .4, .4, '#7c4a5a'], ['어글리김밥', .5, .78, .24, '#7c4a5a']]), g: { cut: 'w1 x.7 w1.6', wall: '#eceae4', frame: '#34373a', room: 'food', art: (c, w, h) => dot(c, w * .39, h * .48, .36, '#ee8a52', .56) } },
  ],
}
/** 둥근 면 가게. 왼쪽 각, 오른쪽 각 */
const ROUND: (Omit<Shop, 'span'> & { span: Point })[] = [
  { span: [61.5, 75], tone: '#164f9c', sign: name('#1a5fb4', [['GS25', .5, .5, .66, '#ffffff']], (c, w, h) => { fill(c, 0, h * .4, w * .22, h * .2, '#58b9e6'); fill(c, w * .78, h * .4, w * .22, h * .2, '#58b9e6') }), g: { cut: 'w1 w1', frame: '#33383c', room: 'shelf', art: (c, w, h) => { fill(c, w * .1, h * .25, w * .3, h * .55, '#6fc0e8') } } },
  { span: [47, 61.5], tone: '#164f9c', sign: name('#1a5fb4', [], (c, w, h) => fill(c, w * .06, h * .4, w * .88, h * .2, '#58b9e6')), g: { cut: 'w1 d.8', frame: '#33383c', room: 'shelf', art: (c, w, h) => { fill(c, w * .08, h * .2, w * .4, h * .42, '#5fc0e2'); lines(c, w * .12, h * .26, w * .32, h * .2, '#f2fafc', 2) } } },
  { span: [31.5, 47], tone: '#3a3d40', sign: name('#4a4d50', [['YESUL', .34, .36, .4, '#d9e23a', { font: 'round', max: .4, edge: '#2f8f4a' }], ['PIZZA', .36, .72, .36, '#d9e23a', { font: 'round', max: .4, edge: '#2f8f4a' }]]), g: { cut: 'w1.4 w1 d.8', frame: '#2c2f32', room: 'goods', art: (c, w, h) => { [...'YESUL'].forEach((ch, i) => write(c, ch, w * (.08 + i * .062), h * (.46 - i * .05), .46, '#eaea2c', { font: 'round' })); write(c, 'LIFE IS BETTER', w * .36, h * .5, .17, '#eaea2c', { max: w * .36 }); write(c, 'WHEN YOU EAT PIZZA', w * .36, h * .58, .17, '#eaea2c', { max: w * .4 }); dot(c, w * .56, h * .46, .16, '#eaea2c', .24) } } },
  { span: [26, 31.5], tone: '#4a4d50', sign: name('#4a4d50', []), g: { cut: 'd1', frame: '#2c2e30', room: 'dark', art: (c, w, h) => { dot(c, w * .3, h * .3, .17, '#8a3a34'); poster(c, w * .5, h * .34, .34, .44, '#efeeea') } } },
  { span: [14, 26], tone: '#cfcfcb', awn: '#f0c02a', sign: name('#cfcfcb', [], (c, w, h) => { fill(c, w * .12, h * .2, w * .74, h * .56, '#b9b8b0'); dot(c, w * .24, h * .48, h * .24, '#efb92c'); dot(c, w * .21, h * .44, h * .035, '#4a3518'); dot(c, w * .27, h * .44, h * .035, '#4a3518'); lines(c, w * .36, h * .34, w * .24, h * .34, '#26282a', 1); fill(c, w * .64, h * .32, w * .2, h * .3, '#e6e6e2') }), post: '#b5262e', g: { cut: 'x.34 w1.3 d.7', wall: '#3a2f2c', frame: '#a8232c', room: 'food', art: (c, w, h) => { fill(c, 0, 0, w * .72, .42, '#e58a86'); lines(c, w * .04, .08, w * .62, .28, '#fbeee4', 2); for (const y of [.36, .55, .74]) dot(c, w * .07, h * y, .15, ['#c9543a', '#e0a04a', '#b5402f'][Math.round(y * 5) % 3], .11); poster(c, w * .86, h * .5, .28, .34, '#efc22c') } } },
  // 서쪽 안쪽 끝은 간판 없이 어두운 건물 들머리다
  { span: [-33, -14], tone: DARK, sign: name(DARK, []), post: GREY, g: { cut: 'w.7 d1.2 d1.2 w.7', frame: INK, room: 'dark', art: (c, w) => { poster(c, w * .9, 1.1, .34, .46, '#f2f3f2', '#4a86c0'); poster(c, w * .9, .72, .3, .3, '#e9e6e2', '#c2352c') } } },
  { span: [-52.5, -33], tone: '#c9a22a', awn: '#f0c02a', sign: name('#c9c9c6', [['MEGA', .3, .5, .66, '#f6f4ec', { edge: '#8f8f8a', max: .34 }], ['COFFEE', .73, .52, .5, '#33302c', { max: .36 }]], (c, w, h) => dot(c, w * .5, h * .46, h * .2, '#f0b81e')), g: { cut: 'b1.2 d.8 b1', frame: '#26282a', wall: '#f0b81e', room: 'cafe', art: (c, w) => { poster(c, w * .06, .5, .5, 1, '#f6e3a4', '#6a3a1a'); poster(c, w * .84, .5, .5, 1, '#f3efe4', '#b5472c') } } },
  { span: [-67.9, -52.5], tone: '#8f8a97', awn: '#eee9df', sign: name('#9b96a4', [['어글리김밥', .5, .4, .5, '#f0c4d2', { max: .8 }]], (c, w, h) => lines(c, w * .12, h * .76, w * .76, h * .14, '#e6c4d0', 1)), g: { cut: 'w1.4 d1', frame: '#34373a', room: 'food', art: (c, w, h) => { c.strokeStyle = '#ee6fa0'; c.lineWidth = .09; c.beginPath(); c.arc(w * .42, h * .5, .2, 0, 7); c.stroke() } } },
]
/** 둥근 면 위층 창은 가게 너비와 상관없이 고르게 나뉜다 */
const UPPER: Point[] = [[14, 29.25], [29.25, 44.5], [44.5, 59.75], [59.75, 75], [-27.5, -14], [-41, -27.5], [-54.5, -41], [-67.9, -54.5]]
/** 위층 창. 아래가 넓은 사다리꼴: [왼쪽, 오른쪽] 아래 끝, 유리에 붙인 광고, 창 위 간판 글 */
type Bay = { span: Point; stick?: Paint; /** 광고가 덮는 자리: 왼쪽, 오른쪽, 아래, 위 비율 */ box?: [number, number, number, number]; title?: Word[]; rust?: 1 }
const ad = (back: string, words: Word[], more?: Paint): Paint => (c, w, h) => { fill(c, 0, 0, w, h, back); more?.(c, w, h); for (const [t, x, y, size, tone, o] of words) write(c, t, x * w, y * h, size * h, tone, { ...o, max: (o?.max ?? .9) * w }) }
const sheets = (tones: string[]): Paint => (c, w, h) => tones.forEach((tone, i) => { const x = w * i / tones.length; fill(c, x + .04, 0, w / tones.length - .08, h, tone); lines(c, x + w / tones.length * .2, h * .2, w / tones.length * .6, h * .6, tone === '#ffffff' ? '#c4a0a8' : 'rgba(255,255,255,.75)', 4) })
const BAYS: Record<'east' | 'west', [Bay[], Bay[]]> = {
  east: [[
    { span: [-78.4, -70.2], rust: 1, stick: sheets(['#3b3134', '#443a3c']), box: [.5, .86, .08, .92], title: [["OH'S ANIMAL HOSPITAL", .5, .5, .8, '#e9d9a4']] },
    { span: [-68.4, -59.6], rust: 1, stick: sheets(['#e8f1f2', '#cfe6ee', '#ffffff']), box: [.4, .92, .1, .9], title: [['나음필라테스', .5, .5, .9, '#f3e3dc']] },
    { span: [-57.8, -48.8], rust: 1, stick: ad('#1f2022', [['음현진 영어 2관', .5, .3, .34, '#f4e02c'], ['초등관 개원', .5, .7, .32, '#f4e02c']]), box: [.05, .52, .06, .96] },
    { span: [-47, -39.6], rust: 1 }, { span: [-37.8, -31.4] }], [
    { span: [-78, -70.8], rust: 1, stick: ad('#ffffff', [['아이비츠 학원', .5, .3, .34, '#4a4a4e']], (c, w, h) => { fill(c, 0, h * .6, w, h * .4, '#b52a4a'); write(c, '초·중·고 국·영·수', w / 2, h * .8, h * .24, '#ffffff', { max: w * .9 }) }), box: [.18, .9, .1, .92], title: [['아이비츠학원', .5, .5, .84, '#f1efe8']] },
    { span: [-69, -61.4], rust: 1, stick: ad('#f2f3f3', [['제대로 읽기 위해', .5, .24, .3, '#5a5f66']], (c, w, h) => { fill(c, 0, h * .56, w, h * .44, '#f2c62c'); write(c, '리드인독서', w / 2, h * .78, h * .3, '#8a3a1e', { max: w * .86 }) }), box: [.1, .9, .06, .94], title: [['리드인', .4, .5, .9, '#f3f1ea'], ['독서', .68, .5, .9, '#f0b429']] },
    { span: [-59.6, -50.6], rust: 1, stick: ad('#2492d4', [['DMC 스마트해법학원', .34, .34, .3, '#ffffff', { max: .58 }], ['남다른 수학공부', .34, .76, .2, '#e2f2fb', { max: .5 }], ['1관', .8, .5, .32, '#1f5f9a']], (c, w, h) => { dot(c, w * .8, h * .5, h * .4, '#f7ec4a') }), box: [.06, .94, .04, .96], title: [['DMC', .2, .5, .7, '#7cc4f0'], ['스마트해법학원', .6, .5, .84, '#f4f3ee', { max: .56 }]] },
    { span: [-48.8, -39.8], rust: 1, stick: ad('#ea9acb', [['다앤씨음악', .27, .4, .34, '#ffffff', { max: .44 }], ['2관', .74, .5, .34, '#1f5f9a']], (c, w, h) => { fill(c, w * .56, 0, w * .44, h, '#2492d4'); dot(c, w * .74, h * .5, h * .4, '#f7ec4a') }), box: [.1, .95, .04, .96], title: [['다앤씨음악', .5, .5, .84, '#f0d6e4']] },
    { span: [-38, -31.4] }]],
  west: [[
    { span: [-139.6, -130.4], rust: 1, stick: ad('#2c3150', [['관절   초음파', .5, .26, .28, '#f1f1f4'], ['추나요법 교통사고 디스크 관절염', .5, .72, .22, '#e9cf8a']]), box: [.04, .96, .06, .96], title: [['하나로', .3, .5, .82, '#f0efe9'], ['한의원', .66, .5, .82, '#d9b45a']] },
    { span: [-128.4, -117.6], rust: 1, stick: sheets(['#a8cfd6', '#8cc65a', '#ffffff', '#ffffff', '#f3e4e8']), box: [.1, .94, .06, .94], title: [['라임스킨&바디', .24, .5, .84, '#a6dc6a', { max: .34 }], ['파크약국', .8, .5, .84, '#f4d8d8', { max: .3 }]] },
    { span: [-116, -111.6], stick: ad('#3a3d40', [['수내과', .5, .5, .6, '#e9d9a4']]), box: [.2, .8, .06, .4], title: [['수내과', .5, .5, .95, '#f0c84a']] }], [
    { span: [-138.6, -124.4], rust: 1, stick: ad('#2492d4', [['스마트', .5, .26, .2, '#ffffff'], ['3관', .5, .66, .26, '#1f5f9a']], (c, w, h) => dot(c, w * .5, h * .66, h * .24, '#f7ec4a')), box: [.76, .92, .04, .96] },
    { span: [-122.6, -111.6], stick: ad('#2492d4', [['1:1 중·고등 내신 심화', .5, .5, .5, '#ffffff']]), box: [.08, .5, .04, .36], title: [['HB', .3, .5, .95, '#4f8fe0'], ['이산수학', .56, .5, .9, '#f4f3ee', { max: .34 }]] }]],
}

/** 세워 둔 자전거. 앞은 yaw 방향, 길이 1.7m */
function cycle(k: Kit, [x, z]: Point, yaw: number, tone: string) {
  const { b } = k, y = k.y(x, z), s = Math.sin(yaw), c = Math.cos(yaw), at = (q: number, h: number): [number, number, number] => [x + s * q, y + h, z + c * q]
  const bar = (q0: number, h0: number, q1: number, h1: number, r = .02, paint = tone) => { const long = Math.hypot(q1 - q0, h1 - h0); b.add(new THREE.CylinderGeometry(r, r, long, 6).rotateX(Math.atan2(q1 - q0, h1 - h0)).rotateY(yaw).translate(...at((q0 + q1) / 2, (h0 + h1) / 2)), paint) }
  const across = (q: number, h: number, wide: number, high: number, deep: number, paint: string) => b.box(wide, high, deep, ...at(q, h), paint, yaw)
  for (const q of [-.52, .52]) { b.add(new THREE.TorusGeometry(.31, .022, 6, 20).rotateY(yaw + Math.PI / 2).translate(...at(q, .33)), INK); b.add(new THREE.CylinderGeometry(.035, .035, .09, 8).rotateZ(Math.PI / 2).rotateY(yaw).translate(...at(q, .33)), '#9ea5a8'); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; bar(q - Math.cos(a) * .3, .33 - Math.sin(a) * .3, q + Math.cos(a) * .3, .33 + Math.sin(a) * .3, .005, '#b5babb') } }
  bar(-.52, .33, -.02, .3); bar(-.02, .3, -.2, .8, .024); bar(-.52, .33, -.17, .7, .014); bar(-.02, .3, .36, .74, .026); bar(-.17, .72, .36, .8); bar(.52, .33, .34, .98, .022); across(.33, 1, .54, .03, .03, INK); across(-.22, .84, .15, .06, .26, INK); across(-.02, .3, .34, .03, .06, INK)
  if (tone === '#4fae6a') { across(.56, .82, .32, .2, .24, '#e4e6e2'); across(-.52, .67, .1, .03, .5, tone) }
}

export function ipark(k: Kit, zero: number) {
  // zero는 25.75를 뺀 값이라 (-360, 424) 땅은 zero + 25.75
  const plain = zero + 25.75, base = plain + FLOOR, roof = base + HIGH, lawn = plain + LAWN, { b } = k, f = new Fronts()
  const block = (ring: Point[]) => { b.volume(ring, base - 3, lawn + .04, GREY); k.blocks.push({ ring, top: lawn + .04, bottom: base - 4 }) }
  block(eastRing); block(westRing); block(coreRing)
  for (const ring of [eastRing, westRing]) { const m: Point = [ring.reduce((n, p) => n + p[0], 0) / ring.length, ring.reduce((n, p) => n + p[1], 0) / ring.length]; b.volume(ring.map(([x, z]): Point => [x + (m[0] - x) * .012, z + (m[1] - z) * .012]), lawn + .03, lawn + .07, '#7d9455') }
  const put = (w: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, tone: string) => { const [x, z] = w.at((t0 + t1) / 2, (o0 + o1) / 2); b.box(t1 - t0, y1 - y0, o1 - o0, x, base + (y0 + y1) / 2, z, tone, w.yaw) }
  const pic = (w: Face, t0: number, t1: number, y0: number, y1: number, out: number, res: number, paint: Paint) => f.add(w.at(t0, out), w.at(t1, out), base + y0, base + y1, res, paint)
  const leaf = (w: Face, p: [number, number][], out: number, tone: string) => k.face(p.map(([t, y]): [number, number, number] => { const [x, z] = w.at(t, out); return [x, base + y, z] }), tone)
  const rail = (p: Point, q: Point, y: number) => { k.lean(p, q, .05, y + 1.05, y + 1.05, 'glass#a9c4c0', undefined, { from: y }); k.lean(p, q, .07, y + 1.1, y + 1.1, '#b9bdbc', undefined, { from: y + 1.04 }) }

  /** 1층 가게 한 칸: 유리문, 간판, 차양 */
  const shop = (w: Face, t0: number, t1: number, q: Omit<Shop, 'span'>) => {
    pic(w, t0 + .12, t1 - .12, .02, 3.6, .07, 46, glass(q.g)); for (const t of [t0, t1]) put(w, t - .13, t + .13, -.4, 3.7, 0, .16, q.post ?? '#8d9091')
    put(w, t0 + .04, t1 - .04, 3.66, 4.72, .02, .34, q.tone ?? DARK); pic(w, t0 + .04, t1 - .04, 3.66, 4.72, .355, 64, q.sign)
    if (q.awn) for (let i = 0; i < 4; i++) put(w, t0 + .15, t1 - .15, 2.72 + i * .22, 2.96 + i * .22, .08, 1.35 - i * .3, q.awn)
  }
  /** 위층 창 한 칸 */
  const bay = (w: Face, a: number, c: number, y: number, q: Bay) => {
    const tall = 2.5, slope = .95, n = Math.max(3, Math.round((c - a) / 1.35)), edge = (t: number, h: number) => t + (t - (a + c) / 2) / ((c - a) / 2) * -slope * h / tall
    leaf(w, [[a - .16, y - .12], [c + .16, y - .12], [c + .16 - slope, y + tall + .1], [a - .16 + slope, y + tall + .1]], .03, DARK)
    leaf(w, [[a, y], [c, y], [c - slope, y + tall], [a + slope, y + tall]], .05, `glass#${PANE.slice(1)}`)
    for (let i = 1; i < n; i++) { const t = a + (c - a) * i / n, u = edge(t, tall); leaf(w, [[t - .03, y], [t + .03, y], [u + .03, y + tall], [u - .03, y + tall]], .075, INK) }
    leaf(w, [[a + slope * .3, y + tall * .3], [c - slope * .3, y + tall * .3], [c - slope * .33, y + tall * .33], [a + slope * .33, y + tall * .33]], .075, INK)
    if (q.rust) { const o = .3; k.face(([[c, 0, y], [c + .02, o, y - .1], [c + .02 - slope, o, y + tall + .1], [c - slope, 0, y + tall]] as const).map(([t, out, h]): [number, number, number] => { const [x, z] = w.at(t, out); return [x, base + h, z] }), RUST); leaf(w, [[c - .06, y - .1], [c + .2, y - .1], [c + .2 - slope, y + tall + .1], [c - .06 - slope, y + tall + .1]], .085, RUST) }
    if (q.stick && q.box) { const [l, r, lo, hi] = q.box, wide = c - a - slope * 2 * hi; pic(w, (a + c) / 2 + (l - .5) * wide, (a + c) / 2 + (r - .5) * wide, y + tall * lo, y + tall * hi, .1, 44, q.stick) }
    // 창 위 짙은 띠와 그 위에 선 간판
    put(w, a + slope - .5, c - slope + .5, y + tall + .1, y + tall + .72, 0, .1, DARK)
    if (q.title) { const m = (a + c) / 2, wide = Math.min(6.4, (c - a) * .74); put(w, m - wide / 2, m + wide / 2, y + tall + .16, y + tall + .68, .1, .28, INK); pic(w, m - wide / 2, m + wide / 2, y + tall + .16, y + tall + .68, .29, 84, board(INK, q.title)) }
  }
  for (const [side, [s0, s1], o] of [['east', [EAST[1], EAST[0]], FRONT.east], ['west', [WEST[1], WEST[0]], FRONT.west]] as [('east' | 'west'), Point, number][]) {
    const w = face(avenue(s0, o), avenue(s1, o)), t: Lay = s => [s - s0, 0]
    for (const q of SHOPS[side]) shop(w, t(q.span[0])[0], t(q.span[1])[0], q)
    BAYS[side].forEach((row, i) => row.forEach(q => bay(w, t(q.span[0])[0], t(q.span[1])[0], i ? 9.2 : 5.15, q)))
    for (const y of [4.95, 8.75, 12.6]) put(w, 0, w.long, y - .025, y + .025, -.01, .015, '#a5a6a4')
    put(w, 0, w.long, lawn - base, HIGH - .75, -.3, 0, GREY); put(w, -.05, w.long + .05, HIGH - .75, HIGH - .6, -.34, .06, '#dcdcd9'); rail(avenue(s0, o - .1), avenue(s1, o - .1), roof - .6)
  }
  { // 서쪽 끝 창 없는 돌벽: 큰 돌판 이음
    const w = face(avenue(WEST[1], FRONT.west), avenue(-140, FRONT.west)); put(w, 0, w.long, -.5, HIGH - .75, 0, .12, '#d3d2cd'); for (let y = 1.1; y < HIGH - 1; y += 1.12) put(w, 0, w.long, y, y + .03, .11, .135, '#a9a9a5'); for (let t = 1.2; t < w.long; t += 1.2) put(w, t, t + .025, 0, HIGH - .8, .11, .135, '#b5b5b1')
  }
  { // 동쪽 옆벽(길모퉁이): 옥색 안경점이 돌아가고 위는 돌판과 유리
    const w = face(avenue(EAST[0], FRONT.east), [-387, 450.2]); put(w, 0, 5, -.4, 4.72, 0, .12, '#bfdccd'); pic(w, .5, 4.6, 0, 3.5, .14, 44, glass({ cut: 'w1 w1', frame: '#d7e8df', room: 'goods' })); for (const y of [5.15, 9.2]) { put(w, .3, 4.2, y - .1, y + 2.6, .02, .06, DARK); for (let i = 0; i < 3; i++) put(w, .4 + i * 1.26, 1.56 + i * 1.26, y, y + 2.5, .05, .09, `glass#${PANE.slice(1)}`) }
    put(w, 0, w.long, lawn - base, HIGH - .75, -.3, 0, GREY); rail(avenue(EAST[0], FRONT.east), [-387, 450.2], roof - .6)
  }
  // 둥근 면: 가게, 층마다 발코니와 난간
  for (const q of ROUND) { const w = face(bow(q.span[0]), bow(q.span[1])); shop(w, 0, w.long, q) }
  for (const [t0, t1] of UPPER) { const w = face(bow(t0), bow(t1)); for (const y of [5.15, 9.2]) { put(w, .1, w.long - .1, y - .1, y + 2.6, .01, .05, DARK); const n = 3; for (let i = 0; i < n; i++) put(w, .2 + i * (w.long - .4) / n, .12 + (i + 1) * (w.long - .4) / n, y, y + 2.5, .04, .08, `glass#${PANE.slice(1)}`) } }
  const EASTLY: Point = [T.inner, T.east], WESTLY: Point = [T.west, -T.inner]
  for (const [a, c] of [EASTLY, WESTLY]) {
    const band = (r0: number, r1: number, y0: number, y1: number, tone: string) => b.volume([...arc(a, c, r0), ...arc(c, a, r1)], base + y0, base + y1, tone)
    for (const [y, r] of [[4.72, 15.5], [8.5, 16]]) { band(r, R + .4, y - .02, y + .4, GREY); const line = arc(a, c, r + .1, 7); for (let i = 1; i < line.length; i++) rail(line[i - 1], line[i], base + y + .4) }
    band(R - .35, R + .3, 7.75, 8.45, DARK); band(R - .35, R + .3, 11.8, 12.55, GREY); { const line = arc(a, c, R + .1, 7); for (let i = 1; i < line.length; i++) rail(line[i - 1], line[i], roof - .75) }
  }
  { const n = 8; for (let i = 0; i < n; i++) { const t0 = 25 + i * 4.4, q = face(bow(t0, 15.96), bow(t0 + 3.4, 15.96)); put(q, 0, q.long, 9, 9.86, -.05, .05, INK); pic(q, 0, q.long, 9, 9.86, .06, 80, board('#e9e8e2', [['아이비츠비상학원'[i], .5, .5, .82, '#2c2f32']])) } }
  for (const [t, words] of [[-37, [['수내과의원', .42, .5, .86, '#f0c84a', { max: .62 }], ['2F', .86, .5, .7, '#d9b45a']]], [21.5, [['설빙', .22, .5, .86, '#f4f3ee', { font: 'script', max: .3 }], ['Sulbing', .66, .5, .8, '#e6e4dc', { font: 'serif', max: .5 }]]], [38, [["OH'S ANIMAL HOSPITAL", .5, .5, .66, '#e9d9a4', { max: .9 }]]], [54, [['오즈동물병원', .5, .5, .84, '#e9d9a4', { max: .9 }]]]] as [number, Word[]][]) { const w = face(bow(t - 7, R - .4), bow(t + 7, R - .4)); put(w, 0, w.long, 7.8, 8.4, -.05, .05, INK); pic(w, 0, w.long, 7.8, 8.4, .06, 80, board(INK, words)) }
  { // 뒷벽: 두께가 다른 회색 돌판을 층층이 겹치고 작은 네모 창을 비스듬히 뚫었다. 문은 없다. 서쪽 끝은 유리를 끼운 어두운 틈
    const w = face(bow(-15, 22.5), bow(15, 22.5)), W = w.long, stone = '#97989a', seam = '#7d7f81'
    const slabs: [t0: number, t1: number, y0: number, y1: number, out: number][] = [[1.4, W, -.4, HIGH - .75, .1], [1.4, 2.3, -.4, 5.6, .3], [1.6, 2.9, 5.6, 9.1, .24], [2.9, 5.7, 5.6, 9.1, .34], [3.4, W, -.4, 6.4, .2], [5.6, 10.6, 9.1, 10.8, .3], [5.7, W, 6.4, 9.1, .16]]
    for (const [i, [t0, t1, y0, y1, out]] of slabs.entries()) { put(w, t0, t1, y0, y1, 0, out, i % 3 ? stone : '#909193'); for (let y = y0 + .9; y < y1 - .3; y += .9) put(w, t0, t1, y, y + .02, out - .01, out + .008, seam); for (let t = t0 + 1.7 + i % 2 * .5; t < t1 - .4; t += 2.1) put(w, t, t + .02, y0, y1, out - .01, out + .008, seam) }
    const front = (t: number, y: number) => Math.max(...slabs.filter(q => t > q[0] && t < q[1] && y > q[2] && y < q[3]).map(q => q[4]))
    for (const [t, y] of [[2.6, 11.2], [6.1, 11.9], [10.9, 11.9], [4.6, 9.7], [10.9, 8.4], [4.7, 3.1], [6.2, 2.1], [10.7, 2.3]]) { const o = front(t, y); put(w, t - .23, t + .23, y - .23, y + .23, o - .02, o + .03, '#6d6f71'); put(w, t - .16, t + .16, y - .16, y + .16, o, o + .04, INK) }
    put(w, 0, 1.4, -.4, HIGH - .75, 0, .04, '#4b4e51'); for (const y of [.1, 4.9, 8.9]) { put(w, .12, 1.28, y, y + 2.9, .03, .07, `glass#${PANE.slice(1)}`); put(w, .1, 1.3, y + 1.45, y + 1.5, .06, .1, INK) }
    put(w, .3, 1.1, .02, .75, .2, .55, '#d9dad6')
    put(w, 0, W, lawn - base, HIGH - .75, -.3, 0, GREY); rail(bow(-15, 22.5), bow(15, 22.5), roof - .75)
    // 벽 밑 낮은 돌턱
    put(w, 1.5, W, -.3, .34, .2, .62, '#b1b1ad'); { const [x, z] = w.at((1.5 + W) / 2, .4); k.solid(x, z, W - 1.5, .44, w.yaw, base + .34, base - 1) }
    for (const e of [-1, 1]) { const p = bow(e * 14, R), q = bow(e * 15, 22.5), g = e > 0 ? face(q, p) : face(p, q); for (const y of [5.2, 9.2]) put(g, .8, 3.6, y, y + 2.2, 0, .06, `glass#${PANE.slice(1)}`) }
    // 벽 앞 한가운데에 비스듬히 세운 자전거들. 초록은 빌려 타는 것, 붉은 것은 발판 두 바퀴
    for (const [t, o, turn, tone] of [[2.2, 1.3, .9, '#26282a'], [4, 1.45, .35, '#4fae6a'], [4.95, 1.25, .75, '#4fae6a'], [6.5, 1.4, .5, '#4fae6a'], [10, 1.3, 1.2, '#3a3d40']] as [number, number, number, string][]) cycle(k, w.at(t, o), w.yaw + turn, tone)
    { const [x, z] = w.at(5.8, 1.25), y = k.y(x, z); b.box(.16, .07, 1, x, y + .16, z, '#d9402c', w.yaw + .5); b.box(.12, 1.05, .1, x + Math.sin(w.yaw + .5) * .46, y + .62, z + Math.cos(w.yaw + .5) * .46, '#d9402c', w.yaw + .5); b.box(.5, .05, .05, x + Math.sin(w.yaw + .5) * .46, y + 1.13, z + Math.cos(w.yaw + .5) * .46, INK, w.yaw + .5) } }
  { // 지붕 높이에서 두 채를 잇는 둥근 나무 다리
    const y0 = lawn + .9, line = arc(72, -66, 18.4, 6), far = arc(72, -66, 20.2, 6)
    for (let i = 1; i < line.length; i++) { b.volume([line[i - 1], line[i], far[i], far[i - 1]], y0, y0 + .16, '#a9805c'); k.lean(line[i - 1], line[i], .18, y0 + .2, y0 + .2, '#8a4f33', undefined, { from: y0 - .5 }); k.lean(far[i - 1], far[i], .18, y0 + .2, y0 + .2, '#8a4f33', undefined, { from: y0 - .5 }); rail(line[i - 1], line[i], y0 + .2); rail(far[i - 1], far[i], y0 + .2) }
    for (const t of [66, 48, 30, -30, -48, -62]) { const [x, z] = bow(t, 19.3); b.box(.3, 1, .3, x, lawn + .4, z, '#7c8082') } }
  { // 서쪽 끝 둥근 계단: 짙은 돌벽을 따라 정원까지 오른다
    const n = 60, turn = STEP.to - STEP.from, floor = (t: number) => base + (LAWN - FLOOR) * Math.max(0, Math.min(1, (t - STEP.from) / turn))
    for (let i = 0; i < n; i++) { const t0 = STEP.from + turn * i / n, t1 = STEP.from + turn * (i + 1) / n; b.volume([coil(t0, STEP.in), coil(t1, STEP.in), coil(t1, STEP.out), coil(t0, STEP.out)], base - 1, floor(t1), i % 2 ? '#b9b8b3' : '#aeada8') }
    const m = 15, at = (i: number) => STEP.from + turn * i / m
    for (let i = 0; i < m; i++) { const [a, c] = [at(i), at(i + 1)], ring = [coil(a, STEP.in), coil(c, STEP.in), coil(c, STEP.out), coil(a, STEP.out)], p = coil(a, 9.7), q = coil(c, 9.7), d2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, ya = floor(a), yc = floor(c)
      k.way(ring, (x, z) => ya + (yc - ya) * Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / d2)))
      if (i < m - 1) k.lean(coil(a, STEP.out + .2), coil(c, STEP.out + .2), .4, lawn + .5, lawn + .5, '#53565a', undefined, { cap: '#c9c8c3', from: base - 2 }); k.lean(coil(a, STEP.in - .1), coil(c, STEP.in - .1), .2, ya + .25, yc + .25, '#6a6d70', undefined, { cap: '#8b8e90', rail: '#5d6265', from: base - 1 })
      b.volume([coil(a, STEP.out + .3), coil(c, STEP.out + .3), coil(c, 15.6), coil(a, 15.6)], lawn - .3, lawn + .06, '#bdbbb4') }
    for (const [a, c] of [[-20, -31], [-31, -42], [-42, STEP.to]]) k.way([coil(a, STEP.out + .45), coil(c, STEP.out + .45), coil(c, 15.6), coil(a, 15.6)], () => lawn + .02); k.way([coil(at(m - 1), STEP.out - .1), coil(STEP.to, STEP.out - .1), coil(STEP.to, STEP.out + .6), coil(at(m - 1), STEP.out + .6)], () => lawn + .02) // 맨 위에서 돌아 정원으로 나가는 자리
    k.lean(coil(-37, 15.5), coil(-44.5, 15.5), .3, lawn + 1, lawn + 1, '#53565a', undefined, { cap: '#c9c8c3', from: base - 2 }); k.lean(coil(-44.5, 15.5), coil(STEP.to, 15.5), .3, lawn + 1, lawn + 1, '#53565a', undefined, { cap: '#c9c8c3', from: base - 2 })
    k.lean(coil(STEP.to, STEP.in - .2), coil(STEP.to, 15.4), .3, lawn + 1, lawn + 1, '#53565a', undefined, { cap: '#c9c8c3', from: base - 2 })
    const w = face(coil(16, STEP.out - .02), coil(38, STEP.out - .02)); pic(w, .4, w.long - .4, 9.4, 10.5, .06, 70, board('#eceae6', [['I PARK', .5, .5, .66, '#c2322e']])) }
  { // 정류장: 짙은 틀과 유리
    const w = face(avenue(-98.4, -10.8), avenue(-93.6, -10.8)), y = k.y(...avenue(-96, -10)) - base; for (const t of [.1, 4.7]) for (const o of [0, 1.5]) put(w, t - .06, t + .06, y, y + 2.6, o - .06, o + .06, INK); put(w, -.2, 5, y + 2.6, y + 2.78, -.2, 2, INK); put(w, .15, 4.65, y + .3, y + 2.4, -.02, .02, '#9fb3b4'); put(w, .8, 4, y + .42, y + .5, .2, .62, '#a8764a'); for (const t of [1, 3.8]) put(w, t - .04, t + .04, y, y + .42, .25, .55, INK); pic(w, .5, 1.7, y + .8, y + 2.2, .04, 60, (c, a, h) => { fill(c, 0, 0, a, h, '#eef0ee'); lines(c, .1, .15, a - .2, h - .3, '#4d7a55', 7) }); const [x, z] = w.at(2.4, 0); k.solid(x, z, 4.8, .15, w.yaw, base + y + 2.4, base + y - 1) }
  { // 서쪽 끝: 정원이 큰길로 낮아지는 자리의 담
    const line: [Point, number][] = [[VERGE[0], .5], [VERGE[1], .3], [VERGE[2], .1]]; for (let i = 1; i < line.length; i++) k.lean(line[i - 1][0], line[i][0], .5, lawn + line[i - 1][1], lawn + line[i][1], '#d3d2cd', undefined, { cap: '#bdbbb4', from: base - 4 }) }
  // 아파트 지붕의 태양광 판
  for (const [u, v, w, d, yaw, up] of [[595, 52, 10, 7, .55, 57], [600, 137, 7, 6, .5, 57], [97, 90, 19, 6, .52, 60], [160, 497, 5, 4, 0, 57], [18, 575, 9, 8, .4, 57]]) { const [x, z] = spot(u, v), y = lawn + up + .5; b.box(w, .14, d, x, y, z, '#34486e', yaw); for (let i = 1; i < 4; i++) b.box(w, .03, .08, x + (i / 4 - .5) * d * Math.sin(yaw), y + .08, z + (i / 4 - .5) * d * Math.cos(yaw), '#8d9bb5', yaw) }
  { // 마당: 둥근 화분 나무, 긴 의자, 초록 그늘막, 자전거
    for (const [s, o] of [[-93.4, -16.2], [-99.4, -14.6]] as Point[]) { const [x, z] = avenue(s, o), y = k.y(x, z); b.add(new THREE.CylinderGeometry(1.5, 1.55, .46, 28).translate(x, y + .23, z), '#c4c2bb'); b.add(new THREE.CylinderGeometry(1.3, 1.3, .05, 24).translate(x, y + .47, z), '#66783f'); k.solid(x, z, 2.2, 2.2, 0, y + .46, y - 1); k.grow(x, y + .45, z, 0, .36); for (let i = 0; i < 7; i++) k.grow(x + Math.cos(i * .9) * .9, y + .4, z + Math.sin(i * .9) * .9, 4, .3) }
    for (const s of [-84.6, -87.6]) k.bench(...avenue(s, -11.2), -Math.atan2(-.64985, .76006), '#b9ad5e')
    for (const s of [-88.6, -149]) { const [x, z] = avenue(s, -10.6), y = k.y(x, z); b.add(new THREE.CylinderGeometry(.09, .12, 3.3, 8).translate(x, y + 1.65, z), '#3d4547'); b.add(new THREE.ConeGeometry(2.5, .75, 4).rotateY(.1).translate(x, y + 3.35, z), '#3f7a5d'); k.solid(x, z, .3, .3, 0, y + 3, y - 1) }
    k.fence([avenue(-96, -8.2), avenue(-126, -8.2), avenue(-147, -8.2)], 1, '#6c7072', 2.4)
    const [x, z] = avenue(-137, -15.6); k.planter(x, z, 8, 3.4, .42, '#b9b7b0', face(avenue(-140, -15), avenue(-134, -15)).yaw); for (let i = 0; i < 12; i++) { const p = avenue(-140.4 + i * .62, -15.6 + (i % 3 - 1) * .8); k.grow(p[0], k.y(...p) + .4, p[1], 4, .55) } }
  garden(k, lawn); k.out.push(...f.finish())
}
const spot = (u: number, v: number): Point => [-420 + (u - 600) / 8 - .3, 490 + (v - 340) / 8 - .5] // 항공사진(8px/m)에서 읽은 자리
const band = (line: Point[], w: number): Point[] => { const side = (e: number) => line.map((p, i): Point => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / d * e, p[1] + (c[0] - a[0]) / d * e] }); return [...side(w / 2), ...side(-w / 2).reverse()] }
const PATHS: { line: Point[]; w: number }[] = [
  { line: ([[590, -60], [500, 20], [430, 78], [310, 110], [225, 170], [140, 270], [60, 345], [-60, 370]] as Point[]).map(p => spot(...p)), w: 6 },
  { line: ([[440, 70], [490, 130], [530, 215], [580, 278], [660, 300], [745, 270], [830, 180]] as Point[]).map(p => spot(...p)), w: 5.4 },
  { line: ([[190, 250], [240, 330], [262, 420], [258, 540], [236, 650], [226, 730]] as Point[]).map(p => spot(...p)), w: 3 },
  { line: ([[330, 150], [370, 210], [400, 262], [392, 320]] as Point[]).map(p => spot(...p)), w: 3 },
]
const COURT = ([[352, 306], [432, 376], [400, 430], [345, 522], [322, 492], [350, 400], [298, 352]] as Point[]).map(p => spot(...p))
/** 지붕 위 정원: 정자, 긴 의자, 아파트 지붕의 태양광 판 */
function garden(k: Kit, lawn: number) {
  { const [x, z] = spot(455, 298), y = k.y(x, z); for (const a of [-1.6, 1.6]) for (const c of [-3, 3]) k.b.box(.22, 2.7, .22, x + a, y + 1.35, z + c, '#8b8f90', 0); k.b.box(4.2, .2, 7.4, x, y + 2.8, z, '#e2e0da', .3); for (let i = 0; i < 9; i++) k.b.box(4.4, .1, .24, x, y + 2.95, z - 3.2 + i * .8, '#8a6a4e', .3) }
  for (const [u, v, yaw] of [[372, 330, .7], [398, 388, .7], [360, 470, -.6], [250, 610, 1.5], [700, 262, .4], [560, 240, 1.1]]) k.bench(...spot(u, v), yaw)
  void lawn
}
export const IPARK_FLOORS: { ring: Point[]; look: 'asphalt' | 'grass' | 'stone' | 'wood' | 'grey' }[] = [
  { ring: [avenue(-31, -20), avenue(-31, -7.8), avenue(-161, -7.8), [-480, 553.6], [-489, 552.4], ...coils(-54, 76, 11.4, 10), avenue(-154, -19), avenue(-112, -19), ...arc(-66, 74, 22.4, 10), avenue(-80, -17)], look: 'stone' },
  { ring: [avenue(-84, -7.8), avenue(-84, -1), avenue(-160, -1), avenue(-168, -7.8)], look: 'asphalt' },
  ...PATHS.map(({ line, w }) => ({ ring: band(line, w), look: 'stone' as const })), { ring: COURT, look: 'wood' },
]
/** 마당과 보도를 가로지르는 짙은 돌띠 */
export const IPARK_LINES: { p: Point[]; w: number; tone: string }[] = [
  ...[-37, -44, -51, -58, -65, -72, -116, -123, -130, -146, -152].map((s, i) => ({ p: [avenue(s, i > 5 ? -18 : -16.2), avenue(s, -9.4)] as Point[], w: 3, tone: '#a19d96' })),
  ...[-105.5, -99, -92.5, -86].map(s => { const d = s - MID[0]; return { p: [avenue(s, MID[1] - Math.sqrt(R * R - d * d) + .3), avenue(s, -9.4)] as Point[], w: 3.1, tone: '#a19d96' } }),
  { p: [avenue(-86, -7.6), avenue(-156, -7.6)], w: .16, tone: '#d9a92f' },
]
export const IPARK_TREES: [number, number, 0 | 3 | 4 | 5 | 8 | 9, number][] = [
  ...[-117, -125, -133, -144, -151].map((s): [number, number, 0, number] => [...avenue(s, -10.6), 0, .34]),
  ...([[600, 215, 3], [575, 60, 9], [548, 95, 3], [520, 140, 9], [555, 180, 8], [610, 262, 4], [690, 250, 4], [500, 95, 8], [215, 70, 3], [245, 100, 8], [195, 95, 9], [330, 45, 9], [365, 60, 3], [300, 30, 8], [345, 160, 3], [360, 185, 4], [420, 150, 8], [430, 220, 3], [470, 215, 9], [500, 260, 3], [415, 245, 4], [250, 215, 9], [285, 260, 3], [300, 225, 8], [230, 260, 9], [270, 200, 3], [320, 250, 4], [365, 268, 8], [175, 320, 9], [205, 350, 3], [160, 290, 8], [235, 385, 4], [110, 210, 9], [150, 225, 3], [70, 290, 9], [40, 260, 8], [110, 400, 3], [150, 410, 8], [85, 390, 9], [215, 470, 3], [235, 500, 8], [235, 575, 9], [200, 620, 4], [245, 690, 4], [300, 640, 3], [360, 585, 4], [410, 480, 4], [430, 510, 4], [350, 555, 5], [560, 330, 8], [575, 312, 3], [520, 300, 9], [470, 340, 4], [440, 400, 4], [860, 60, 3], [880, 95, 8], [900, 120, 4], [850, 120, 4], [780, 240, 4], [720, 330, 4], [300, 580, 9], [330, 610, 4]] as [number, number, 3 | 4 | 8 | 9][]).map(([u, v, kind], i): [number, number, 3 | 4 | 8 | 9, number] => [...spot(u, v), kind, kind === 4 ? .8 : .85 + i % 4 * .12]),
]
