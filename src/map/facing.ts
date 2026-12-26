import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'
import { side, type Side } from './nature/side'
import { dot, fill, Fronts, write, type Paint } from './fronts'
import { LIB_CORNER } from './park'
import { plate } from './plate'
import { rooftop } from './rooftops'

/** 도서관 동쪽 길 건너 가게와 집 여덟 채. 자리는 지도 자료와 항공사진, 생김새와 간판은 골목 거리뷰, 높이는 층수로 어림. 뒷면은 어림.
 *  ring은 길 쪽 북쪽 모서리, 남쪽 모서리, 그 뒤로 한 바퀴 */
const HOKO: Point[] = [[-126.7, 141.7], [-134, 161.1], [-123.5, 161.2], [-117.3, 147.1], [-122.6, 140.9]]
const ROWS: Point[] = [[-131.6, 163.4], [-131.4, 178.2], [-120.6, 178.2], [-120.6, 163.4]]
const TODAY: Point[] = [[-130.9, 178.6], [-130, 192.8], [-116.5, 192.6], [-117.3, 178.6]]
const STYLE: Point[] = [[-130.1, 193.6], [-129.6, 201.6], [-117.3, 200.6], [-117.8, 193.4]]
const MATH: Point[] = [[-127.5, 210.7], [-125.9, 222.7], [-115.6, 221.4], [-117.2, 209.6]]
const TILED: Point[] = [[-125.9, 227.2], [-125.3, 234.2], [-114.7, 233.4], [-115.2, 226.4]]
export const FACING: Point[][] = [HOKO, ROWS, TODAY, STYLE, MATH, TILED, LIB_CORNER]
/** 투다리 옥상 마당의 화분: 앞벽을 따라간 자리, 길이 */
export const ROOF_TUBS: [number, number][] = [[1.8, 2.2], [4.9, 2.2], [8, 2.2]]
/** 그 화분에 심은 것과 시렁의 덩굴: x, 가게 바닥에서 높이, z, 종류, 크기 */
export const ROOF_PLANTS: [number, number, number, 0 | 4, number][] = [...ROOF_TUBS.flatMap(([m]) => [-.75, 0, .75].map((d, i): [number, number, number, 0 | 4, number] => [-130.9, 3.55, 163.4 + m + d, 4, .62 + i % 2 * .16])), ...[.4, 1.9, 3.6, 5.2, 7, 8.8].map((m, i): [number, number, number, 0 | 4, number] => [-130.6 + i % 3 * .5, 5.5, 163.4 + m, 4, .7 + i % 2 * .2]), ...[[-129.6, 174.6], [-124, 176.6], [-121.6, 173.6]].map(([x, z], i): [number, number, number, 0 | 4, number] => [x, 3.3, z, 4, .8 + i * .12])]
export const ROWS_FRONT: [Point, Point] = [ROWS[0], ROWS[1]]
/** 투데이하우스와 옆집 대문 앞에 줄지은 화분: 앞벽을 따라간 자리, 벽에서 나온 거리, 떨기 크기 */
const POTS: [number, number, number][] = [[.5, .5, .5], [1.05, .75, .36], [1.5, .45, .42], [2.1, .55, .3], [2.6, .6, .27], [3.1, .55, .34], [3.6, .6, .25], [4.1, .55, .3], [4.7, .5, .27], [5.35, .55, .42], [8.5, .5, .36], [9, .65, .42], [9.5, .45, .5], [10.1, .6, .4], [10.7, .5, .46]]
export const TODAY_POTS = POTS.map(([m, o, s]): [number, number, number] => { const [a, c] = TODAY, d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; return [a[0] + u[0] * m - u[1] * o, a[1] + u[1] * m + u[0] * o, s * .8] })
const GLASS = '#3d6167', DIM = '#2d3335', FRAME = '#d9dbd8', INK = '#23262a'

export function buildFacing(b: Builder, foot: (p: Point) => number, each: (ring: Point[], top: number) => void, out: THREE.Object3D[]) {
  const prints = new Fronts()
  /** i번째 벽 */
  const face = (ring: Point[], i: number, y: number) => { const m: Point = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]; return side(ring[i], ring[(i + 1) % ring.length], m, y) }
  const floor = (ring: Point[]) => Math.min(foot(ring[0]), foot(ring[1]))
  const shell = (ring: Point[], y: number, h: number, wall: string, roof: string) => {
    b.volume(ring, Math.min(...ring.map(foot)) - 1, y + h, wall); const c: Point = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]; b.volume(ring.map(([x, z]): Point => [c[0] + (x - c[0]) * .96, c[1] + (z - c[1]) * .96]), y + h, y + h + .03, roof)
    ring.forEach((_, i) => { const s = face(ring, i, y); s.box(b, 0, s.long, h, h + .55, 0, .18, wall) }); each(ring, y + h)
    if (ring !== ROWS) rooftop(b, ring, y + h + .35, FACING.indexOf(ring) * 5 + 3, wall)
  }
  const text = (s: Side, words: string, m: number, h: number, size: number, tone: string, k = .3, back?: string) => { const mesh = plate(words, size, tone, back), [x, z] = s.at(m, -k); mesh.position.set(x, s.y0 + h, z); mesh.rotation.y = Math.atan2(-s.n[0], -s.n[1]); out.push(mesh) }
  /** 간판과 그 아래 유리문 */
  const store = (s: Side, m0: number, m1: number, y: number, tall: number, tone: string, words = '', ink = '#ffffff', size = tall * .7, glass = DIM) => {
    s.box(b, m0 + .05, m1 - .05, y, y + tall, -.26, 0, tone); if (words) text(s, words, (m0 + m1) / 2, y + tall / 2, size, ink, .29)
    s.window(b, (m0 + m1) / 2, .2, m1 - m0 - .5, y - .35, { split: m1 - m0 > 4 ? [.25, .5, .75] : [.5], frame: '#8f9393', glass })
  }
  /** 앞으로 기운 차양 */
  /** 길로 튀어나온 세로 간판의 못 읽은 글: 양쪽 면에 글자 자리만 한 줄로. o는 간판 가운데 */
  const column = (s: Side, m0: number, m1: number, y0: number, y1: number, o: number, ink: string) => { const n = Math.max(2, Math.round((y1 - y0) / .62)), step = (y1 - y0) / n; for (let i = 0; i < n; i++) { const y = y0 + i * step, half = .2 + (i * 7 % 3) * .04; s.box(b, m0, m1, y + step * .2, y + step * .38, o - half, o + half, ink); s.box(b, m0, m1, y + step * .52, y + step * .8, o - .07, o + .07, ink) } }
  /** 길로 튀어나온 간판의 양쪽 면. m0, m1은 간판의 두 면, k0, k1은 벽에서 가까운 끝과 먼 끝 */
  const fin = (s: Side, m0: number, m1: number, y0: number, y1: number, k0: number, k1: number, tone: string, paint: Paint) => { s.box(b, m0, m1, y0, y1, -k1, -k0, tone); prints.add(s.at(m0 - .015, -k0 - .04), s.at(m0 - .015, -k1 + .04), s.y0 + y0 + .04, s.y0 + y1 - .04, 70, paint); prints.add(s.at(m1 + .015, -k1 + .04), s.at(m1 + .015, -k0 - .04), s.y0 + y0 + .04, s.y0 + y1 - .04, 70, paint) }
  const awning = (s: Side, m0: number, m1: number, y: number, drop: number, far: number, tone: string) => { for (let i = 0; i < 4; i++) s.box(b, m0, m1, y - drop * (i + 1) / 4, y - drop * i / 4 + .02, -far * (i + 1) / 4 - .05, 0, tone) }
  const panes = (s: Side, rows: number[], spots: [number, number][], tall: number, frame = FRAME, glass = GLASS) => { for (const y of rows) for (const [m, w] of spots) s.window(b, m, y, w, tall, { split: w > 1.1 ? [.5] : [], frame, glass }) }
  /** 보이지 않는 옆과 뒤: 성긴 창 */
  const plain = (ring: Point[], from: number, y: number, rows: number[]) => { for (let i = from; i < ring.length; i++) { const s = face(ring, i, y), n = Math.floor(s.long / 4.2); panes(s, rows, Array.from({ length: n }, (_, j): [number, number] => [(j + .5) * s.long / n, 1.3]), 1.2) } }

  { // 하얀 3층: 길모퉁이를 따라 비스듬하다
    const y = floor(HOKO), w = face(HOKO, 0, y), s = face(HOKO, 1, y), L = w.long; shell(HOKO, y, 10.6, '#e4e4df', '#c9cac6')
    for (let h = 4; h < 10.5; h += .45) for (const f of [w, s]) f.box(b, .02, f.long - .02, h, h + .03, -.01, .1, '#d0d1cc')
    panes(w, [4.9], [[2.6, 1.2], [6, 1.2], [9.4, 1.3], [13.6, 1.8], [18.4, 2.2]], 1.35); panes(w, [8], [[2.6, 1.2], [6, 1.2], [9.8, 1.3], [14, 1.6], [18.4, 1.9]], 1.35)
    store(w, .4, 7.6, 3, .9, '#a9432f', '', '#fff', .6, '#5d5144'); store(w, 7.8, L - 5.2, 3, .95, '#3a3231', '호코', '#efe9da', .7); store(w, L - 5, L - .2, 2.9, .95, '#25282c', '코인노래연습장', '#e9c93f', .5); w.box(b, L - 5, L - .2, 3.88, 4.35, -.28, 0, '#e6b92c'); awning(w, .4, L - 5.4, 3, .45, 1.1, '#cdb894')
    for (const m of [.2, 7.7, L - 5.1]) w.box(b, m - .22, m + .22, 0, 3, -.16, 0, '#efeeea')
    s.box(b, .05, .55, 5, 9.4, -1, -.1, '#e6c02f'); column(s, .04, .56, 5.5, 8.9, -.55, '#2f2a24'); text(s, '노래방', 5, 9.4, .9, '#b2392e', .06); plain(HOKO, 2, y, [4.9, 8])
  }
  { // 낮은 가게 셋, 뒤에 2층집. 앞 지붕은 난간 두른 옥상 마당(화분 나무는 bookside.ts)
    const y = floor(ROWS), w = face(ROWS, 0, y), back: Point[] = [[-126.6, 163.4], [-126.6, 172.4], [-120.6, 172.4], [-120.6, 163.4]], h = face(back, 0, y), over = '#4f927f'; shell(ROWS, y, 3.2, '#55514c', over)
    b.volume(back, y, y + 6.3, '#d8d0c0'); for (let i = 0; i < 4; i++) { const f = face(back, i, y); f.box(b, -.15, f.long + .15, 6.2, 6.42, -.2, .2, '#a9a295') } b.volume([[-126.3, 163.7], [-126.3, 172.1], [-120.9, 172.1], [-120.9, 163.7]], y + 6.3, y + 6.44, over); each(back, y + 6.4)
    h.window(b, 2.2, 4.1, 1.7, 1.4, { split: [.5], frame: '#5a4a40', glass: GLASS }); h.window(b, 6.9, 4.1, 1.7, 1.4, { split: [.5], frame: '#5a4a40', glass: GLASS }); h.window(b, 4.6, 3.3, .95, 2.1, { frame: '#6a4a38', glass: DIM }); for (const i of [1, 3]) { const f = face(back, i, y); panes(f, [4.2], [[1.6, 1.1], [4.4, 1.1]], 1.2) }
    for (const m of [.3, 3.4, 6.5, 9.4]) { w.box(b, m - .05, m + .05, 3.2, 5.5, .25, .35, '#8a6844') } w.box(b, .1, 9.6, 5.42, 5.54, .22, .36, '#8a6844'); for (let m = .5; m < 9.5; m += .9) w.box(b, m, m + .08, 5.54, 5.62, 0, 4.9, '#9a7850') // 덩굴 시렁
    for (const [m, long] of ROOF_TUBS) w.box(b, m - long / 2, m + long / 2, 3.2, 3.62, .4, .9, '#8a5a40'); w.box(b, 10, 14.4, 3.75, 3.82, .1, .16, '#8f9594'); for (let m = 10; m < 14.5; m += .55) w.box(b, m, m + .05, 3.2, 3.8, .1, .16, '#8f9594')
    w.box(b, 11.2, 12.8, 3.62, 3.7, 2.2, 3, '#a67c50'); for (const k of [1.8, 3.2]) w.box(b, 11.3, 12.7, 3.42, 3.5, k, k + .3, '#8a6844'); for (const m of [11.4, 12.5]) w.box(b, m, m + .1, 3.2, 3.62, 2.3, 2.9, '#5a5d5c'); for (const m of [9.2, 10.2]) { w.box(b, m, m + .85, 3.3, 3.9, 9, 9.4, '#dcddd9') }
    store(w, .2, 5.2, 2.5, 1.15, '#d98672', '153 New Born Rabbit', '#4a2f2a', .5)
    w.box(b, 5.4, 10.4, 2.55, 3.9, -.3, 0, '#2a2424'); text(w, '투다리', 8.3, 3.35, .9, '#d8392f', .33); w.box(b, 5.4, 10.4, 2.55, 2.75, -.34, 0, '#b3262a'); w.box(b, 5.5, 10.3, 0, 2.5, -.06, 0, '#b9bcba'); for (let h = .2; h < 2.5; h += .2) w.box(b, 5.5, 10.3, h, h + .04, -.09, 0, '#8f9492')
    w.box(b, 10.6, 14.6, 2.6, 3.15, -.5, 0, '#4a3a38'); text(w, '정통중식', 12.8, 2.88, .46, '#e0584a', .53); w.box(b, 10.7, 12, 0, 2.55, -.1, 0, '#8a5a3c'); w.box(b, 12.1, 13.6, 0, 2.55, -.04, 0, '#1f2321'); w.box(b, 13.7, 14.6, 0, 2.55, -.1, 0, '#a03a33')
  }
  { // 하늘색 분식집과 벽돌 대문, 뒤에 갈색 박공집
    const y = floor(TODAY), w = face(TODAY, 0, y), shop = w.quad(0, 8.2, 0, 4.4), gate = w.quad(8.2, w.long, 0, .5), home = w.quad(1, 13.4, 5, 12.4)
    b.volume(shop, y - 2, y + 3.2, '#6fa0c8'); b.volume(w.quad(.2, 8, .2, 4.2), y + 3.2, y + 3.24, '#8a8d8c'); b.volume(gate, y - 2, y + 2.5, '#5d3c37'); w.box(b, 8.1, w.long, 2.5, 2.75, -.3, .8, '#8b8a86'); b.volume(home, y - 2, y + 3.4, '#8c5b47'); w.prism(b, [[.6, 3.4], [13.8, 3.4], [7.2, 6]], 4.6, 12.8, '#7a5140'); each(shop, y + 3.2); each(gate, y + 2.6); each(home, y + 5)
    w.box(b, 2.6, 6.6, 2.55, 3.5, -.3, 0, '#27346a'); text(w, '투데이하우스', 4.6, 3.02, .62, '#ffffff', .33); w.window(b, 3.9, .9, 4.2, 1.5, { split: [.5], frame: '#d9dbd8', glass: '#5f868c' }); w.window(b, 7.1, .05, 1, 2.3, { frame: '#39454a', glass: DIM }); w.window(b, .9, 1.5, .7, .6, { frame: '#39454a', glass: DIM })
    w.box(b, 9, 11.8, 0, 2.3, -.05, .1, '#2f2623'); for (let m = 9.2; m < 11.8; m += .3) w.box(b, m, m + .06, .1, 2.2, -.08, 0, '#4d3f38'); w.box(b, 9.6, 10.5, 2.75, 3.5, .1, .5, '#dfe1dd'); for (const [i, [x, z, s]] of TODAY_POTS.entries()) b.add(new THREE.CylinderGeometry(.13 + s * .16, .1 + s * .12, .34, 10).translate(x, foot([x, z]) + .15, z), ['#2f3231', '#3a3d3b', '#7a4a38'][i * 5 % 7 % 3]) // 잎은 bookside.ts가 심는다
  }
  { // 붉은 벽돌 3층
    const y = floor(STYLE), w = face(STYLE, 0, y), s = face(STYLE, 1, y); shell(STYLE, y, 9.8, '#7b4d42', '#8d8f8b'); for (let i = 0; i < 4; i++) { const f = face(STYLE, i, y); f.box(b, -.3, f.long + .3, 9.7, 9.95, -.35, .2, '#a9a49b') }
    store(w, .2, 4, 2.7, 1, '#ecc52c', '내폼스타일', '#7a3f9a', .62, GLASS); w.box(b, 4.1, 7.8, 0, 3.8, -.2, 0, '#26282a'); w.window(b, 5.9, .4, 3, 2.3, { split: [.33, .67], frame: '#3b4145', glass: DIM, k: -.2 }); awning(w, 6.9, 8.2, 2.8, .4, 1.1, '#2f5f9e')
    s.box(b, .25, s.long - .6, -.6, 1.25, -.34, -.2, '#dfdfdb'); s.box(b, .2, s.long - .55, 1.25, 1.31, -.38, -.16, '#c4c4bf') // 옆벽을 따라간 낮은 흰 담
    fin(w, 7.69, 7.96, 4.95, 7, .1, 1, '#e8eae8', (c, w, h) => { fill(c, 0, 0, w, h, '#eef0f2'); write(c, '칼국수', w * .5, h * .5, .44, '#4a4a52', { down: true, font: 'serif' }) }); fin(w, 7.69, 7.96, 3, 4.9, .1, 1, '#e8eae8', (c, w, h) => { fill(c, 0, 0, w, h, '#efc92a'); write(c, '내폼스타일', w * .5, h * .46, .3, '#7a3f9a', { down: true, font: 'round' }) }); fin(w, 7.86, 8, .1, 2.6, .12, 1, '#23272c', (c, w, h) => { fill(c, 0, 0, w, h, '#23272c'); dot(c, w / 2, .5, .38, '#f0ece6'); dot(c, w / 2, .5, .33, '#b02a30'); write(c, '生', w / 2, .52, .36, '#f0ece6', { font: 'serif' }); fill(c, w * .08, 1, w * .84, h - 1.05, '#eceae4'); write(c, 'MJ BEER', w / 2, 1.16, .16, '#26282a', { max: w * .7 }); write(c, '무제한', w * .3, 1.78, .27, '#26282a', { down: true }); fill(c, w * .56, 1.4, w * .3, .8, '#e6a42a'); fill(c, w * .56, 1.32, w * .3, .16, '#f8f4e8') }); panes(w, [4.6, 7.4], [[3, 2.4], [6.2, 1.4]], 1.3, '#4a3f3b', DIM); panes(s, [1.6, 4.6, 7.4], [[2.4, 1.3], [6, 1.6], [9.6, 1.3]], 1.2, '#4a3f3b', DIM); w.box(b, -.4, 1.3, 7, 9.6, -.7, 0, '#a98279'); w.box(b, -.3, 1.2, 7.9, 9.3, -.74, 0, GLASS); plain(STYLE, 2, y, [1.6, 4.6, 7.4])
  }
  { // 갈색 벽돌 5층 학원 건물: 북쪽 모서리에 층마다 물러나는 유리 베란다
    const y = floor(MATH), w = face(MATH, 0, y), n = face(MATH, 3, y), L = w.long; shell(MATH, y, 16.4, '#6a4c44', '#7f9a8a')
    for (let h = 4; h < 16.2; h += .55) for (let i = 0; i < 4; i++) { const f = face(MATH, i, y); f.box(b, .02, f.long - .02, h, h + .04, -.01, .1, '#7f6057') }
    panes(w, [4.7, 7.5], [[3.4, 1.7], [6.6, 1.9], [9.9, 1.8]], 1.3, '#c9cbc7', DIM); panes(w, [10.4, 13.4], [[3.6, 1.5], [6.6, 1.7], [9.9, 1.8]], 1.3)
    for (let i = 0; i < 4; i++) { const h = 5.2 + i * 2.8, e = .9 + i * .35; w.box(b, -.5, e + .4, h, h + .35, -.9, .4, '#3a302e'); w.box(b, -.4, e + .3, h + .35, h + 1.8, -.75, .3, '#5f868c'); for (const m of [-.4, e / 2, e + .24]) w.box(b, m, m + .06, h + .35, h + 1.8, -.8, .3, '#4a3f3b'); w.box(b, -.55, e + .5, h + 1.8, h + 1.98, -.95, .4, '#4a4340') }
    w.box(b, 4.6, 8.4, 12.9, 13.1, -1.1, 0, '#4a302c'); for (let m = 4.6; m < 8.5; m += .24) w.box(b, m, m + .04, 13.1, 14, -1.1, -1.05, '#3a302e'); w.box(b, 4.6, 8.4, 14, 14.06, -1.12, -1.03, '#3a302e')
    text(w, 'THE 수학', 6.6, 6.75, .95, '#e9eceb', .12); store(w, .2, 1.7, 2.6, .7, '#dfe4ee', 'A from Z', '#2c4a86', .34); store(w, 1.8, 4.2, 2.8, .9, '#e6dcb4', '꽃, 그리다봄', '#4a4436', .4, GLASS); w.box(b, .2, 1.7, 2.02, 2.6, -.2, 0, '#5a3f30'); text(w, '문구', .95, 2.3, .46, '#d9d2c0', .24); fin(w, 1.66, 1.92, 4, 5.5, .15, 1.15, '#e4e6e4', (c, w, h) => { fill(c, 0, 0, w, h, '#eceef0'); write(c, '문구', w / 2, h * .27, .44, '#33363c', { font: 'round', max: w * .84 }); write(c, '화방·팬시·전산', w / 2, h * .55, .16, '#b5484a', { max: w * .88 }); write(c, '생활용품', w / 2, h * .67, .15, '#4a5a8a', { max: w * .7 }); fill(c, 0, h * .78, w, h * .22, '#e3c03a'); write(c, 'A from Z', w * .58, h * .89, .17, '#6a3a2a', { font: 'serif' }) }); awning(w, 1.8, 4.2, 2.8, .4, 1.2, '#d9d2b8'); w.box(b, 4.3, 8.6, 2.8, 3.9, -.26, 0, '#27314e'); text(w, 'Heaven Mill', 6, 3.2, .36, '#dfe3ea', .29); w.window(b, 6.4, .2, 4, 2.4, { split: [.25, .5, .75], frame: '#e9ebe8', glass: '#5f868c' }); awning(w, 4.3, 8.6, 2.8, .35, 1.2, '#e6e3da')
    store(w, 8.8, L - .1, 2.9, 1, INK, '라와 마라탕', '#efe9da', .56, '#5d3b32'); awning(w, 8.8, L - .1, 2.9, .4, 1.3, '#b3262a'); for (const [y0, y1, paint] of [[7.1, 10.2, (c, w, h) => fill(c, 0, 0, w, h, '#e9ebe9')], [6, 7, (c, w, h) => { fill(c, 0, 0, w, h, '#dfe4f2'); write(c, '꽃', w / 2, h / 2, .66, '#4a4f6a') }], [3.95, 5.95, (c, w, h) => { fill(c, 0, 0, w, h, '#efe9d6'); for (const [i, [t, ink]] of ([['문구', '#dd7a4a'], ['전산', '#5a7a9a'], ['화방', '#c2453a']] as const).entries()) write(c, t, w / 2, h * (.17 + i * .24), .42, ink, { max: w * .86 }); fill(c, 0, h * .82, w, h * .18, '#e3c03a'); write(c, 'A from Z', w * .56, h * .91, .17, '#6a3a2a', { font: 'serif' }) }], [1.1, 3.85, (c, w, h) => { fill(c, 0, 0, w, h, INK); write(c, '라와', w / 2, h * .13, .36, '#f0ebe0', { max: w * .8 }); dot(c, w / 2, h * .32, .2, '#e4e0d6'); dot(c, w / 2, h * .32, .15, '#a83a34'); write(c, '마라탕', w / 2, h * .64, .42, '#e0483a', { down: true }); fill(c, 0, h * .92, w, h * .08, '#b3262a') }]] as [number, number, Paint][]) fin(w, L - .1, L + .15, y0, y1, .12, 1.1, '#e8eae8', paint); panes(n, [4.7, 7.5, 10.4, 13.4], [[3, 1.5], [7, 1.5]], 1.2, '#4a3f3b', DIM); plain(MATH, 1, y, [4.7, 7.5, 10.4, 13.4])
  }
  { // 잿빛 타일 5층, 남쪽 모서리는 둥근 유리 계단실. 옆의 낮은 흰 차고
    const y = floor(TILED), w = face(TILED, 0, y), L = w.long; shell(TILED, y, 14.4, '#b4aea5', '#9fa29e')
    for (let h = 4; h < 14.3; h += .9) for (let i = 0; i < 4; i++) { const f = face(TILED, i, y); f.box(b, .02, f.long - .02, h, h + .3, -.012, .1, '#a39b91') }
    const [cx, cz] = w.at(L - .5, .3); b.add(new THREE.CylinderGeometry(1.25, 1.25, 11.4, 18).translate(cx, y + 3.2 + 5.7, cz), '#5f868c'); for (let h = 3.2; h < 14.8; h += 1.4) b.add(new THREE.CylinderGeometry(1.29, 1.29, .1, 18).translate(cx, y + h, cz), '#3f5f66'); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; b.box(.07, 11.4, .07, cx + Math.cos(a) * 1.26, y + 8.9, cz + Math.sin(a) * 1.26, '#3f5f66', -a) }
    panes(w, [4.6], [[1.5, 2.1], [4.1, 2]], 1.7, '#dfe3df', '#4f8580'); panes(w, [7.7, 10.6], [[.9, 1], [4, 2]], 1.4, '#e6e8e6', GLASS); w.box(b, 2, 2.9, 7.9, 8.6, -.45, 0, '#dfe1dd'); w.box(b, -.1, 5.4, 2.7, 4, -.4, 0, '#eef0ee'); text(w, 'dessert', 2.7, 3.35, .5, '#6f7f74', .43)
    w.window(b, 1.5, .2, 2.2, 2.3, { split: [.5], frame: '#e6e8e6', glass: '#5f7a70' }); w.window(b, 4, .2, 2.1, 2.3, { split: [.5], frame: '#e6e8e6', glass: '#5f7a70' }); w.window(b, L - .8, .1, 1.3, 2.3, { split: [.5], frame: '#39454a', glass: DIM }); plain(TILED, 1, y, [4.6, 7.7, 10.6])
    const g = side([-125.6, 235.6], [-125.1, 241.6], [-118, 239], foot([-125.6, 238])); g.box(b, 0, g.long, -1, 2.7, 0, .3, '#eceae4'); g.box(b, .5, 4, 0, 2.2, -.05, 0, '#e4e2da'); for (let i = 0; i < 9; i++) g.box(b, .5, 4, .1 + i * .23, .17 + i * .23, -.08, 0, ['#d9b93f', '#c95a4a', '#5f8fb0'][i % 3]); g.box(b, 4.4, 5.4, 0, 2.1, -.05, 0, '#2f4f41'); each(g.quad(0, g.long, 0, .4), g.y0 + 2.7)
  }
  { // 네거리 모퉁이 3층: 회색 돌판, 색색 간판
    const y = (foot(LIB_CORNER[1]) + foot(LIB_CORNER[2])) / 2, H = 10.6, w = face(LIB_CORNER, 0, y), nose = face(LIB_CORNER, 1, y), s = face(LIB_CORNER, 2, y); shell(LIB_CORNER, y, H, '#a5a7a5', '#5f8f6f')
    for (const f of [w, nose, s]) { for (let h = 4.4; h < H; h += .95) f.box(b, .02, f.long - .02, h, h + .04, -.01, .1, '#8b8d8b'); f.box(b, 0, f.long, 0, 4, -.05, 0, '#7d7e7c') }
    const third = w.long / 3; store(w, .1, third, 2.8, 1.1, '#3f8fc9', '밤새출력', '#ffffff', .66, '#5f868c'); store(w, third, third * 2, 2.8, 1.1, '#e8bd2c', '한솔공인중개사', '#c0322c', .42, '#7a6a3a'); store(w, third * 2, w.long, 2.7, 1.25, '#e07f22', '김밥천국', '#ffffff', .66, '#8f3b3a')
    nose.box(b, -.1, nose.long + .1, 2.7, 3.95, -.28, 0, '#e07f22'); text(nose, '김밥천국', nose.long / 2, 3.33, .8, '#ffffff', .31); nose.window(b, nose.long / 2, .4, nose.long - .8, 2, { split: [.5], frame: '#8f9393', glass: '#8f3b3a' }); nose.box(b, .8, nose.long - .8, 8.6, 9.3, -.12, 0, '#2c56a0'); for (const h of [6.2, 7, 7.7]) nose.box(b, 1.4, nose.long - 1.4, h, h + .5, -.14, 0, '#eceeec')
    const q = s.long / 4; store(s, .1, q, 2.7, 1.25, '#e07f22', '김밥천국', '#ffffff', .62, '#8f3b3a'); store(s, q, q * 2, 2.8, 1, '#7c2f3c'); store(s, q * 2, q * 3, 2.8, 1, '#e2dfd6'); store(s, q * 3, s.long - .1, 2.8, 1, '#2f5f8f'); s.box(b, .1, .4, 4.2, 9.8, -1.1, -.1, '#eceeec'); s.box(b, .08, .42, 7.4, 9.8, -1.12, -.1, '#d0562c')
    w.box(b, w.long - 3.6, w.long - .1, 7.3, 8.2, -.2, 0, '#eceeec'); text(w, 'RICO', w.long - 1.5, 7.72, .62, '#3a3d40', .23); panes(w, [5.4], [[1.6, 1.3], [4.4, 1.4], [7.2, 2.2]], 1.3, '#2b2f31', '#5f868c'); panes(w, [8.3], [[1.6, 1.4], [4.4, 1.4]], 1.1, '#2b2f31', '#5f868c'); panes(s, [5.4, 8.2], Array.from({ length: 4 }, (_, i): [number, number] => [(i + .5) * q, 2]), 1.3, '#2b2f31', '#5f868c'); plain(LIB_CORNER, 3, y, [5.4, 8.2])
  }
  out.push(...prints.finish())
}
