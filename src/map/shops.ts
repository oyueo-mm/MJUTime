import * as THREE from 'three'
import { avenue } from './avenue'
import { Builder } from './builder'
import type { Point } from './campus'
import { buildFacing, FACING } from './facing'
import { BACK_HOUSES } from './houses'
import { LANE_HOUSES } from './lane'
import { plate } from './plate'

/** 큰길 건너 상가 열두 채. 앞줄 자리와 폭은 큰길 방향으로 편 항공사진, 간판과 높이는 거리뷰에서 읽었다(높이 오차 1m 안팎). 뒷면은 어림.
 *  s는 큰길을 따라 동쪽으로, o는 길에서 멀어지는 쪽 */
const LOTS = { wedge: [256.6, 275, 6.4, 8.6, 8.4], green: [242.8, 256, 6.6, 13, 8.2], burger: [233.2, 241.8, 6.8, 12, 8.2], rice: [216, 227.7, 6.9, 10.4, 10.4], smoke: [204.8, 215.2, 6.9, 10.2, 9.6], board: [190.4, 201.6, 7, 13, 9.8], red: [177.4, 189.2, 7.2, 12, 10.2], twosome: [164, 177, 7.3, 11.6, 9.8], white: [150.5, 163.5, 7.3, 12.5, 9.2], brick: [133.4, 146.3, 8.3, 10.6, 11.2], dark: [119, 132.7, 7.4, 10.6, 9.4], grid: [94, 112, 7.9, 8, 10.2], grey: [72, 87, 7.7, 9.6, 7] } as const
type Lot = keyof typeof LOTS
const ringOf = (lot: Lot): Point[] => { const [a, c, o, d] = LOTS[lot]; return [avenue(a, o), avenue(c, o), avenue(lot === 'wedge' ? c - 5.4 : c, o + d), avenue(a, o + d)] }
/** 직접 지은 집 자리. 자료의 집은 여기서 비킨다 */
export const SHOP_LOTS: Point[][] = [...(Object.keys(LOTS) as Lot[]).map(ringOf), ...BACK_HOUSES.map(h => h.ring), ...LANE_HOUSES, ...FACING]

export function buildShops(foot: (p: Point) => number, each: (ring: Point[], top: number) => void): THREE.Object3D[] {
  const b = new Builder(), out: THREE.Object3D[] = [], O = avenue(0, 0), E = avenue(1, 0), yaw = -Math.atan2(E[1] - O[1], E[0] - O[0])
  /** 한 채를 짓는 붓. s와 높이로 앞면에 붙이고 out만큼 내민다 */
  const lot = (name: Lot, tone: string, roof = '#a9aaa3') => {
    const [s0, s1, o, deep, high] = LOTS[name], ring = ringOf(name), base = foot(avenue((s0 + s1) / 2, o)), low = Math.min(...ring.map(foot)) - .6
    b.volume(ring, low, base + high, tone); b.volume([avenue(s0 + .25, o + .25), avenue(s1 - .25, o + .25), avenue(s1 - .25 - (name === 'wedge' ? 5.4 : 0), o + deep - .25), avenue(s0 + .25, o + deep - .25)], base + high, base + high + .02, roof); each(ring, base + high)
    const put = (a: number, c: number, y0: number, y1: number, front: number, color: string, thick = .12) => { const p = avenue((a + c) / 2, o - front + thick / 2); b.box(c - a, y1 - y0, thick, p[0], base + (y0 + y1) / 2, p[1], color, yaw) }
    /** 옆면. end 0은 서쪽, 1은 동쪽 */
    const side = (end: 0 | 1, a: number, c: number, y0: number, y1: number, front: number, color: string) => { const p = avenue(end ? s1 + front - .05 : s0 - front + .05, o + (a + c) / 2); b.box(.1, y1 - y0, c - a, p[0], base + (y0 + y1) / 2, p[1], color, yaw) }
    /** 뒷벽: 바탕, 층마다 창, 홈통. 실외기는 [자리, 높이] */
    const rear = (wall: string, rows: number[], n: number, frame: string, o2: { pipe?: string; units?: [number, number][]; ledge?: number[]; band?: string } = {}) => {
      const back = (a: number, c: number, y0: number, y1: number, far: number, color: string, thick = .1) => { const p = avenue((a + c) / 2, o + deep + far - thick / 2); b.box(c - a, y1 - y0, thick, p[0], base + (y0 + y1) / 2, p[1], color, yaw) }
      back(s0, s1, -.4, high, .04, wall); const w = (s1 - s0) / n
      if (o2.band) for (let y = 1.6; y < high - .5; y += 2.4) back(s0, s1, y, y + .8, .05, o2.band)
      for (const y of rows) for (let i = 0; i < n; i++) { const m = s0 + (i + .5) * w; back(m - .72, m + .72, y, y + 1.2, .08, frame); for (const e of [-.34, .34]) back(m + e - .3, m + e + .3, y + .08, y + 1.12, .1, i % 2 ? '#51605f' : '#6d8084') }
      for (const y of o2.ledge ?? []) back(s0 - .1, s1 + .1, y, y + .14, .5, '#a99f8d', .5)
      if (o2.pipe) for (const at of [s0 + w, s1 - .3]) back(at - .06, at + .06, 0, high, .16, o2.pipe)
      for (const [at, y] of o2.units ?? []) { back(s0 + at - .42, s0 + at + .42, y, y + .62, .5, '#e3e4df', .36); back(s0 + at - .3, s0 + at + .06, y + .1, y + .5, .52, '#8f9594', .04) }
      back(s0 + w * 2 - .45, s0 + w * 2 + .45, 0, 2.1, .09, '#7d8488')
    }
    const sign = (text: string, s: number, y: number, size: number, color: string, front: number, back?: string) => { const m = plate(text, size, color, back), p = avenue(s, o - front); m.position.set(p[0], base + y, p[1]); m.rotation.y = yaw + Math.PI; out.push(m) }
    /** 글자를 읽지 못한 간판: 큰 줄 하나, 작은 줄 하나만 */
    const blank = (m: number, y: number, wide: number, tall: number, color: string, front: number) => { put(m - wide / 2, m + wide / 2, y, y + tall * .42, front, color, .03); put(m - wide * .32, m + wide * .32, y - tall * .42, y - tall * .22, front, color, .03) }
    const window = (a: number, c: number, y0: number, y1: number, n: number, frame: string, glass: string, front = .06) => { put(a, c, y0, y1, front, frame); const w = (c - a) / n; for (let i = 0; i < n; i++) put(a + i * w + .06, a + (i + 1) * w - .06, y0 + .07, y1 - .07, front + .03, glass) }
    const rim = (h: number, color: string) => { put(s0 - .05, s1 + .05, high, high + h, .05, color, .25); side(0, 0, deep, high, high + h, .05, color); side(1, 0, deep, high, high + h, .05, color); const p = avenue((s0 + s1) / 2, o + deep - .1); b.box(s1 - s0, h, .2, p[0], base + high + h / 2, p[1], color, yaw) }
    /** 통신사 안테나 무리 */
    const masts = (spots: [number, number, number][]) => { for (const [s, d, h] of spots) { const p = avenue(s, o + d); b.box(.09, h, .09, p[0], base + high + h / 2, p[1], '#8b9092', yaw); for (const e of [-.22, .22]) { const q = avenue(s + e, o + d); b.box(.16, h * .5, .1, q[0], base + high + h * .75, q[1], '#c9cdcd', yaw) } } }
    /** 앞으로 기운 차양 */
    const awning = (a: number, c: number, y0: number, y1: number, far: number, color: string, rib?: string) => { const n = 5; for (let i = 0; i < n; i++) put(a, c, y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n + .02, far * (1 - i / n) + .1, color, far / n + .12); if (rib) for (let s = a + .15; s < c; s += .3) put(s, s + .05, y0, y0 + (y1 - y0) / n, far + .13, rib) }
    return { s0, s1, deep, high, put, side, rear, sign, blank, window, rim, masts, awning }
  }
  const GLASS = '#39484e', INK = '#1f2226'

  { // 하얀 3층: 빨간 차양
    const t = lot('white', '#e6e5e0', '#d8d8d3'), { s0, s1 } = t; t.rim(.5, '#e6e5e0'); t.rear('#c6c9ca', [5, 7.2], 4, '#e6e7e4', { units: [[3, 3], [9.4, 3.1], [10.6, 3.1]], ledge: [4.2], band: '#b9bdbf' })
    for (const [a, c] of [[s1 - 3.5, s1 - 1], [s1 - 6.4, s1 - 3.9], [s0 + 3.8, s0 + 6.2], [s0 + .8, s0 + 3.3]]) { t.window(a, c, 6.7, 8.3, 3, '#55595b', GLASS); t.window(a, c, 4.45, 6, 4, '#6a6e70', '#59686c') }
    t.put(s0 + 3.7, s0 + 7.4, 6.6, 8.5, .12, INK); t.sign('HAIR THE GOO', s0 + 4.6, 6.22, .72, '#2f4a94', .2)
    t.put(s1 - 4.2, s1 - .3, 0, 4.1, .08, '#f4f3ef'); t.window(s1 - 3.8, s1 - .7, .25, 2.9, 2, '#e2e2de', '#5f868c', .12); t.sign('Salady', s1 - 2.2, 3.5, .62, '#c5392f', .16)
    t.window(s0 + .4, s1 - 4.8, .15, 3, 6, '#c8c9c5', '#3d6167', .08); for (const s of [s0 + .3, s0 + 3.8, s0 + 7.4, s1 - 4.5]) t.put(s - .22, s + .22, 0, 3.1, .16, '#efeeea'); t.awning(s0 + .1, s1 - 4.4, 2.95, 4.25, .75, '#bd2830', '#8f1c24'); t.sign('Gong cha', s0 + 2.6, 3.2, .5, '#ffffff', 1)
    for (let i = 0; i < 3; i++) for (const y of [4.6, 6.8]) { t.side(0, 1.6 + i * 3.4, 3.4 + i * 3.4, y, y + 1.4, .04, '#5b686c') } for (let i = 0; i < 3; i++) t.side(1, 1.6 + i * 3.4, 3.4 + i * 3.4, 5, 6.4, .04, '#5b686c')
  }
  { // 갈색 벽돌 4층: 파란 차양과 약국 간판
    const t = lot('brick', '#52403b', '#8f8c86'), { s0, s1, deep, high } = t; t.rim(.45, '#44342f'); for (let s = s0 + .35; s < s1; s += .35) t.put(s, s + .05, 5.9, high, .02, '#44342f', .05); t.rear('#ccb688', [4.4, 7.4], 3, '#8d7a55', { units: [[2, 3.3], [3.3, 3.3], [4.7, 3.3]], ledge: [2.9, 6.2], pipe: '#d8d4c8' })
    for (const s of [s0 + 1.6, s0 + 5.2, s0 + 8.8]) { t.window(s - .75, s + .75, 9.2, 10.4, 2, '#3e2824', '#2f3b40'); t.window(s - .75, s + .75, 6.7, 7.9, 2, '#dfe3dc', '#6f8b84') }
    t.awning(s0 + .2, s1 - .2, 4.9, 5.8, .7, '#20386f'); t.put(s0 + .2, s1 - .2, 3.95, 4.9, .1, '#2b3f63'); t.put(s0, s1, 0, .2, .1, '#8a8782')
    for (const [a, c, tone, text, ink] of [[s1 - 3.4, s1 - .2, '#26355c', 'EDIYA COFFEE', '#ffffff'], [s1 - 6.8, s1 - 3.6, '#e4c98d', '명지사진실', '#46372a'], [s0 + .2, s1 - 7, '#2458a6', '안경천국', '#ffffff']] as const) { t.put(a, c, 2.75, 3.8, .3, tone, .3); t.sign(text, (a + c) / 2, 3.28, text.length > 8 ? .42 : .62, ink, .33); t.window(a + .1, c - .1, .2, 2.7, 3, '#c4c7c7', '#3d6167', .08) }
    for (const y of [6.6, 9.1]) for (const d of [2, 5.4]) t.side(1, d, d + 1.4, y, y + 1.2, .04, '#39454a'); t.side(1, 0, deep, 3.9, 4.1, .05, '#44342f'); t.masts([[s0 + 1.5, 2, 2.4], [s0 + 3, 3, 2], [s0 + 5.2, 1.6, 2.6], [s1 - 2, 2.4, 2.2]])
  }
  { // 짙은 3층: 위아래로 간판이 빼곡하다
    const t = lot('dark', '#3a3d42', '#7e8184'), { s0, s1 } = t; t.rim(.6, '#2e3135'); t.put(s1 - 4.4, s1 - .6, 4, 9.2, .1, '#24262a'); for (const [text, y, size] of [['LANG STUDYCAFE', 7.4, .4], ['존프랭클', 6.3, .5], ['짐터 주짓수', 5.4, .46], ['랭스터디카페', 4.5, .56]] as const) t.sign(text, s1 - 2.5, y, size, '#e8e8e4', .13); t.blank(s1 - 2.5, 8.5, 2.8, .6, '#e3cf9a', .13); t.rear('#a6a8a7', [4.4, 7], 4, '#5c6266', { pipe: '#e2e3e0', band: '#8f9293', units: [[6, 2.6]] })
    for (const y of [4.4, 6.9]) for (let i = 0; i < 3; i++) t.window(s0 + .6 + i * 3.4, s0 + 3.6 + i * 3.4, y, y + 1.6, 3, '#55595e', '#2c383d')
    for (const [a, c, tone, text, ink] of [[s1 - 5, s1 - .4, '#3a2a28', '', '#e8763a'], [s0 + 5.2, s1 - 5.4, '#1f2a40', '태광사', '#e6ebf2'], [s0 + .4, s0 + 4.8, '#25282c', 'GS25', '#6fc3df']] as const) { t.put(a, c, 2.8, 3.8, .35, tone, .35); if (text) t.sign(text, (a + c) / 2, 3.3, .66, ink, .38); else t.blank((a + c) / 2, 3.3, 2.4, .5, ink, .38); t.window(a + .1, c - .1, .2, 2.75, 4, '#84888a', '#3d6167', .08) }
  }
  { // 하얀 격자 3층: 짙은 유리, 양 끝은 돌 붙임
    const t = lot('grid', '#dcdad2', '#c9c8c2'), { s0, s1, deep, high } = t; t.rim(.35, '#e4e2da'); const w = (s1 - s0) / 5; t.rear('#d2cfc6', [1.2, 4.4, 7.5], 5, '#6b6f70', { pipe: '#b9b6ad', units: [[5, 3.3], [11.4, 3.3], [12.5, 3.3]] })
    for (let i = 0; i < 5; i++) for (const y of [3.9, 7]) { const a = s0 + i * w + .22, c = s0 + (i + 1) * w - .22; t.put(a, c, y, y + 2.75, .03, '#3d3c3b'); t.window(a + .35, a + 1.55, y + 1.05, y + 2.2, 2, '#6b6f70', '#56716d', .06); t.put(c - 1.1, c - .3, y + 1.05, y + 2.2, .06, '#2b2d2e') }
    for (const end of [0, 1] as const) { for (const y of [3.9, 7]) { t.side(end, .3, deep - .3, y, y + 2.75, .03, '#8d8a84'); t.side(end, 2.2, 3.4, y + 1, y + 2.1, .07, '#465257') } t.side(end, 0, .3, 0, high, .06, '#e4e2da') }
    for (const [i, [tone, text, ink]] of ([['#eceae4', 'Isaac', '#8a2f2a'], ['#eef0ee', '', '#5f7f78'], ['#2350a0', '명지사', '#ffffff'], ['#f0e9e6', 'Bijoupia', '#b5485a'], ['#c8342e', '복권샵', '#ffffff']] as const).entries()) { const a = s0 + i * w + .15, c = s0 + (i + 1) * w - .15; t.put(a, c, 2.75, 3.65, .3, tone, .3); if (text) t.sign(text, (a + c) / 2, 3.2, .6, ink, .33); else t.blank((a + c) / 2, 3.2, 1.9, .45, ink, .33); t.window(a, c, .2, 2.7, 3, '#8f9393', '#3d6167', .06) }
    t.masts([[s0 + 2, 1.4, 2.6], [s0 + 3.2, 2, 2.2], [s0 + 6, 1.4, 2.8], [s0 + 7, 1.8, 2.3], [s1 - 2, 1.6, 1.8]])
  }
  { // 검은 2층 햄버거집과 동쪽 낮은 두 가게
    const t = lot('grey', '#2a2b2d', '#8a8d8e'), { s0, s1 } = t, e = s1 - 5; t.rim(.4, '#1d1f22'); t.rear('#b98f7a', [1.2, 4], 4, '#e4e4e0', { pipe: '#8f8a83', units: [[7.6, 3], [8.8, 3]] })
    for (const [a, c] of [[s0 + .5, s0 + 5.4], [s0 + 6.2, e - .4]]) t.window(a, c, 4.3, 6.2, a > s0 + 1 ? 1 : 2, '#eceeec', '#4b5e60', .1); t.sign("MOM'S TOUCH", (s0 + e) / 2, 3.6, .82, '#eceae4', .16); t.put(e - 3, e - .4, .3, 2.9, .12, '#e8b322'); t.sign('MOM’S TOUCH', e - 1.7, 2.5, .3, '#3a2a18', .15); t.window(s0 + .4, e - 3.4, .15, 2.9, 4, '#8f9393', '#3d6167', .1)
    t.put(e, s1, 4, 7, .1, '#8b7a6c'); t.put(e, e + 2.4, 2.8, 3.9, .3, '#c99a45', .3); t.sign('나라비', e + 1.2, 3.35, .6, '#2e2118', .33); t.put(e + 2.5, s1, 2.8, 3.9, .3, '#25302c', .3); t.sign('코인노래', s1 - 1.25, 3.35, .5, '#e6ebe6', .33); t.put(e + .1, e + 2.3, 0, 2.7, .05, '#2c2724'); t.put(e + 2.6, s1 - .1, .1, 2.7, .06, '#a52f2c')
  }
  { // 검은 3층 카페
    const t = lot('twosome', '#2b2d30', '#8a8d8e'), { s0, s1, deep, high } = t; t.rim(.35, '#1d1f22'); t.window(s0 + .5, s0 + 5, 4.6, 9.4, 3, '#1d1f22', '#35454b', .08); t.put(s0 + .5, s0 + 5, 6.9, 7.15, .16, '#1d1f22'); t.window(s1 - 6.6, s1 - .6, 4.6, 6.7, 4, '#1d1f22', '#3d6167', .08); t.window(s1 - 6.6, s1 - .6, 7.2, 9.4, 4, '#1d1f22', '#2f3e44', .08); t.rear('#85888a', [4.8, 7.4], 4, '#3a3d40', { pipe: '#c9cbca', units: [[4, 3], [5.2, 3], [6.4, 3]] })
    t.window(s0 + .4, s1 - .4, .25, 3.2, 6, '#191b1d', '#3d6167', .1); t.put(s0, s1, 3.3, 4.3, .22, '#17181a', .22); t.put(s0 + .3, s1 - .3, 4.18, 4.26, .26, '#b3202a'); t.sign('A TWOSOME PLACE', (s0 + s1) / 2, 3.78, .66, '#f2f1ec', .26)
    for (let y = 1; y < high; y += .8) t.side(0, 0, deep, y, y + .04, .03, '#3d4043'); t.window(s0 + .6, s0 + 2.6, .5, 2.6, 1, '#d8d6cf', '#c96b3f', .14)
  }
  { // 유리 넓은 검은 3층: 아래 햄버거집, 위 붉은 간판
    const t = lot('red', '#2b2d30', '#8a8d8e'), { s0, s1, deep, high } = t, main = s0 + 2.2; t.rim(.3, '#1d1f22'); t.rear('#85888a', [4.2, 7], 3, '#3a3d40', { units: [[3, 3], [4.2, 3]] })
    t.put(main, s1, 8.3, high + .4, .3, '#c4262e', .35); t.sign('RED BUTTON', (main + s1) / 2, 9.4, .95, '#f6f3ee', .34); for (const [a, c] of [[main + .2, main + 3], [main + 3.3, main + 6.2], [main + 6.5, s1 - .2]]) { t.window(a, c, 4.2, 6, 2, '#1d1f22', '#5c7774', .08); t.window(a, c, 6.15, 8.2, 3, '#1d1f22', '#46585c', .08) }
    t.put(s0 + .1, main - .15, 3.6, high + .2, .4, '#eceae6', .4); t.sign('RED', s0 + 1.1, 8.6, .5, '#c4262e', .43); t.sign('BUTTON', s0 + 1.1, 8, .42, '#c4262e', .43); t.put(s0 + .1, main - .15, 2.5, 3.5, .4, '#c4262e', .4); t.sign('코인노래', s0 + 1.1, 3.05, .4, '#ffffff', .43); t.window(s0 + .3, main - .3, .1, 2.4, 1, '#3a3d40', '#59686c', .08)
    t.put(main, s1, 2.95, 4, .28, '#191a1c', .28); t.sign('LOTTERIA', s1 - 3, 3.47, .74, '#f3efe6', .31); t.sign('롯데리아', main + 2.4, 3.47, .7, '#f3efe6', .31); t.window(main + .1, s1 - .2, .2, 2.85, 6, '#26282a', '#3d6167', .08); for (let y = 1; y < high; y += .8) t.side(1, 0, deep, y, y + .04, .03, '#3d4043')
  }
  { // 보드게임 간판이 큰 검은 건물, 1층은 붉은 차양과 파란 차양
    const t = lot('board', '#4a4c4e', '#c3c4c0'), { s0, s1 } = t; t.rim(.5, '#3a3c3e'); t.rear('#a9a79f', [4.2, 7], 4, '#5c6266', { pipe: '#c9cbca', units: [[4, 3], [5.4, 3]] })
    t.put(s1 - 3.4, s1, 3, 9.9, .3, '#17181a', .35); t.sign('보드', s1 - 1.7, 7.7, 1.15, '#f2f1ec', .34); t.sign('게임', s1 - 1.7, 6.3, 1.15, '#f2f1ec', .34); t.put(s1 - 3.3, s1 - .1, 3.4, 5.1, .34, '#d9cfae', .05); t.blank(s1 - 1.7, 4.4, 1.8, .6, '#3a342b', .37)
    t.put(s0, s1 - 3.4, 6.6, 8.8, .16, '#202225'); t.sign('보드게임카페', (s0 + s1 - 3.4) / 2, 7.7, 1.1, '#d9d8d2', .2); t.window(s0 + .4, s1 - 3.8, 4.5, 6.3, 5, '#2a2c2e', '#435257', .08)
    t.put(s0, s1 - 3.4, 3.1, 4.3, .3, '#1c1d20', .3); t.sign('샹츠마라', s1 - 5.4, 3.7, .74, '#f4f2ec', .33); t.sign('황금열쇠뽑기', s0 + 2.1, 3.7, .56, '#f0b23a', .33); t.awning(s1 - 7.3, s1 - 3.5, 2.5, 3.1, 1, '#c22730'); t.awning(s0 + .1, s1 - 7.5, 2.5, 3.1, 1, '#2f5fae')
    t.window(s1 - 3.1, s1 - .3, .1, 2.8, 2, '#17181a', '#39484e', .1); t.window(s1 - 7.2, s1 - 3.6, .2, 2.5, 3, '#8f2b2f', '#5d4a48', .08); t.put(s0 + .1, s1 - 7.6, .1, 2.5, .1, '#e39ab8'); t.window(s0 + .5, s1 - 8, .5, 2.3, 3, '#ddd0e2', '#8d86b0', .14)
  }
  { // 골목 모퉁이 짙은 돌판 3층
    const t = lot('smoke', '#4d5154', '#86898a'), { s0, s1, deep, high } = t; t.rim(.35, '#3f4346'); for (let y = 4.6; y < high; y += .75) t.put(s0, s1, y, y + .04, .02, '#3e4245', .05); t.rear('#8f9293', [4.4, 7.2], 3, '#5c6266', { units: [[3, 3]] })
    for (let i = 0; i < 3; i++) for (const y of [4.7, 7]) t.window(s0 + .7 + i * 3.3, s0 + 3 + i * 3.3, y, y + 1.4, 2, '#2f3336', y > 6 ? '#59686c' : '#39464b')
    t.put(s0, s0 + 4.6, 0, 4, .35, '#7fb3d8', .4); t.put(s0 + .4, s0 + 4.2, .5, 3, .4, '#6b62a8', .1); t.sign('전자담배 24', s0 + 2.3, 3.45, .72, '#25304a', .4); t.window(s0 + 1, s0 + 3.6, .8, 2.7, 2, '#cfe3f0', '#44506e', .46)
    t.put(s0 + 4.7, s1 - 3.1, 3.1, 4, .3, '#2a211c', .3); t.blank((s0 + s1 + 1.6) / 2, 3.6, 2, .5, '#e6b84a', .33); t.window(s0 + 4.8, s1 - 3.2, .2, 3, 2, '#3a2d26', '#5d5144', .08); t.put(s1 - 3, s1, 0, 4, .25, '#c8344a', .3); t.put(s1 - 2.8, s1 - .2, 2.9, 3.8, .3, '#e9e4dc', .06); t.sign('CLOVER', s1 - 1.5, 3.35, .6, '#c8344a', .34); t.window(s1 - 2.6, s1 - .4, .2, 2.7, 2, '#a62a3d', '#6a4650', .3)
    for (const y of [4.7, 7]) for (const d of [1.4, 5.6]) t.side(0, d, d + 1.8, y, y + 1.3, .04, '#59686c'); t.side(0, .2, deep - 4, .3, 2.7, .05, '#4a7fa8')
  }
  { // 벽돌 3층, 앞은 노란 가게와 크림색 띠
    const t = lot('rice', '#6d4a41', '#a39f97'), { s0, s1, deep } = t; t.rim(.6, '#c9c4b8'); t.rear('#7d5a4e', [4.4, 7.6], 4, '#d9d6cd', { pipe: '#d8d4c8', units: [[3, 3], [4.4, 3], [6, 3]] })
    for (let i = 0; i < 3; i++) t.window(s0 + 1 + i * 3.8, s0 + 2.9 + i * 3.8, 8.1, 9.5, 2, '#dfe3dc', '#6f8b84'); t.put(s0, s1, 6.4, 7.7, .25, '#ded5bd', .3); t.sign('햅밥', (s0 + s1) / 2, 7.05, .85, '#3a2d26', .29); t.sign('소바·카츠', s0 + 2.1, 7.05, .6, '#5a4638', .28); t.sign('덮밥·라멘', s1 - 2.1, 7.05, .6, '#5a4638', .28); t.window(s0 + .5, s1 - .5, 4.6, 6.2, 7, '#cdbf9c', '#5f7a70', .08)
    t.put(s0, s1, 0, 4.4, .12, '#e8d69c'); t.put(s0 + 3, s1 - 4.4, 3.3, 4.4, .3, '#f0c022', .3); t.sign('오늘은 뽑기', (s0 + s1 - 1.4) / 2, 3.85, .78, '#7a3fa0', .33); t.awning(s0 + 3, s1 - 4.4, 2.75, 3.3, .8, '#efc52e'); t.window(s0 + 3.3, s1 - 4.7, .5, 2.7, 3, '#e6cf6a', '#8d7fb8', .16)
    t.put(s1 - 4.1, s1 - .2, 3.3, 4.3, .22, '#2b2a28', .22); t.blank(s1 - 2.1, 3.8, 2.6, .5, '#f0c96a', .25); t.window(s1 - 3.4, s1 - .8, .4, 2.9, 2, '#4a3a2c', '#39403e', .16); t.put(s0 + .2, s0 + 2.8, 3.1, 4.2, .24, '#f3ecd9', .24); t.blank(s0 + 1.5, 3.7, 1.8, .5, '#a5372f', .27); t.window(s0 + .4, s0 + 2.5, .1, 2.9, 2, '#6a5a48', '#39403e', .16)
    for (const y of [4.8, 7.8]) for (const d of [1.6, 5.4]) t.side(1, d, d + 1.5, y, y + 1.3, .04, '#6f8b84'); t.side(1, 0, deep, 3.9, 4.1, .05, '#c9c4b8'); t.side(1, .3, 6, .6, 2.6, .05, '#d9d2c0')
  }
  { // 흰 테를 두른 검은 햄버거집
    const t = lot('burger', '#33363a', '#6d7072'), { s0, s1, deep } = t; t.rim(.5, '#4a4d51'); t.rear('#7e8184', [4.6], 3, '#3a3d40', { units: [[2, 3], [3.4, 3]] })
    t.put(s0, s1, 7, 7.3, .3, '#eceae6', .35); t.put(s0, s1, 3.3, 3.55, .3, '#eceae6', .35); for (const s of [s0 + .1, s1 - .1]) t.put(s - .12, s + .12, 3.3, 7.3, .3, '#eceae6', .35); t.window(s0 + .4, s1 - .4, 4.6, 6.8, 4, '#1b1c1e', '#4b5e60', .08); t.put(s0 + .2, s1 - .2, 3.55, 4.5, .2, '#17181a', .2); t.sign("McDonald's", (s0 + s1) / 2 - .5, 4.02, .82, '#f3f1ec', .24); t.sign('M', s1 - 1.5, 4.05, 1, '#f2b91f', .24)
    t.put((s0 + s1) / 2 - .9, (s0 + s1) / 2 + .9, 2.8, 3.3, .3, '#c02a2c', .3); t.window(s0 + .3, s1 - .3, .15, 3.1, 6, '#1b1c1e', '#4b5e60', .08); for (const y of [.4, 4.6]) t.side(0, .6, deep * .55, y, y + 2.3, .04, '#4b5e60'); t.side(0, 0, deep, 3.3, 3.55, .06, '#eceae6')
  }
  { // 골판 덧댄 잿빛 2층, 동쪽 두 칸은 초록 가게
    const t = lot('green', '#a3a8a8', '#c9cbc8'), { s0, s1, high } = t, g = s0 + 4.4; t.rim(.3, '#b5b9b8'); for (let s = s0 + .2; s < s1; s += .42) t.put(s, s + .05, 6.2, high, .02, '#8d9393', .05); t.rear('#9da09d', [4.4], 4, '#6b6f70', { units: [[4, 2.8], [6, 2.8]] })
    t.put(g, s1, 0, 3.9, .35, '#1f6b41', .4); t.blank((g + s1) / 2, 3.45, 3.4, .6, '#0f4a2b', .38); t.window(g + .5, g + 4, .3, 2.7, 2, '#17482e', '#33413c', .38); t.window(g + 4.6, s1 - .5, .3, 2.7, 2, '#17482e', '#33413c', .38)
    t.window(s0 + 1.9, g - .1, .3, 2.7, 2, '#4a4e50', '#39464b', .08); t.put(s0 + .3, s0 + 1.6, 0, 2.6, .06, '#6f7375'); for (const [a, c] of [[s0 + .5, s0 + 1.7], [s0 + 2.2, g + .6], [g + 1.4, g + 4.4], [g + 5, s1 - .4]]) t.window(a, c, 4.5, 5.9, 2, '#7c8182', '#4f6063', .06)
  }
  { // 골목 모퉁이로 좁아지는 흰 건물: 피자, 부동산, 커피, 편의점
    const t = lot('wedge', '#e4e2dc', '#a9aaa3'), { s0, s1, high } = t; t.put(s0, s1, high, high + .5, .05, '#d5d3cc', .25); t.put(s0 + 3.6, s1 - .4, 6.2, 6.7, .3, '#3a3634', .3); t.blank(s0 + 11, 6.5, 5, .4, '#cf3a34', .33); t.window(s0 + 4, s1 - .6, 4.6, 6.1, 9, '#6a4a3e', '#5f7a70', .08); for (let i = 0; i < 4; i++) t.window(s0 + 4.2 + i * 3.5, s0 + 6.8 + i * 3.5, 7, 8.2, 2, '#e4e2dc', '#6b8a92')
    t.put(s0 + .1, s0 + 3.5, 3.1, 6.6, .35, '#f1efea', .1); t.sign('no more', s0 + 1.8, 5.5, .8, '#cf2f2f', .39); t.sign('pizza', s0 + 1.8, 4.5, .9, '#cf2f2f', .39); t.window(s0 + .5, s0 + 3.2, .1, 2.9, 2, '#7c8182', '#4a4e4c', .08)
    t.put(s0 + 3.7, s0 + 7.2, 3, 4.2, .25, '#c9cfc4', .25); t.sign('공인중개사', s0 + 5.4, 3.6, .66, '#2f6b52', .28); t.window(s0 + 3.8, s0 + 7.1, .3, 2.9, 2, '#8f9393', '#5c6f7c', .08)
    t.put(s0 + 7.4, s0 + 14.4, 3.2, 4.4, .28, '#26282a', .28); t.sign('COMPOSE COFFEE', s0 + 10.9, 3.8, .72, '#e2bd3a', .31); t.awning(s0 + 7.4, s0 + 14.4, 2.8, 3.2, .8, '#dcb32f'); t.window(s0 + 7.6, s0 + 14.2, .2, 2.7, 5, '#26282a', '#40423c', .1)
    t.put(s0 + 14.6, s1 - .3, 3.2, 4.2, .28, '#5b2f86', .28); t.sign('CU', s0 + 16.2, 3.72, .8, '#a4cf3f', .31); t.awning(s0 + 14.6, s1 - .3, 2.8, 3.2, .8, '#7a2f4e'); t.window(s0 + 14.8, s1 - .5, .2, 2.7, 3, '#d8dad6', '#6f8a86', .1)
    { const p = avenue(s1 - .7, LOTS.wedge[2] + .9), y = foot(p); b.add(new THREE.CylinderGeometry(1.25, 1.25, 4.6, 18).translate(p[0], y + 2, p[1]), '#5b6d80') }
  }
  buildFacing(b, foot, each, out)
  const meshes = b.finish(); meshes.forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true }); return [...meshes, ...out]
}
