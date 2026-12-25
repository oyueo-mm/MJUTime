import * as THREE from 'three'
import { avenue } from './avenue'
import { Builder } from './builder'
import type { Point } from './campus'
import { buildFacing, FACING } from './facing'
import { BACK_HOUSES } from './houses'
import { ALLEY_HOUSES } from './alley'
import { LANE_HOUSES } from './lane'
import { plate } from './plate'

/** 큰길 건너 상가 열아홉 채. 앞줄 자리와 폭은 큰길 방향으로 편 항공사진, 간판과 높이는 2026년 7월 거리뷰에서 읽었다(높이 오차 1m 안팎). 뒷면은 어림.
 *  s는 큰길을 따라 동쪽으로, o는 길에서 멀어지는 쪽 */
const LOTS = { wedge: [256.6, 275, 6.4, 8.6, 8.4], green: [242.8, 256, 6.6, 13, 8.2], burger: [233.2, 241.8, 6.8, 12, 8.2], rice: [216, 227.7, 6.9, 10.4, 10.4], smoke: [204.8, 215.2, 6.9, 10.2, 9.6], board: [190.4, 201.6, 7, 13, 9.8], red: [177.4, 189.2, 7.2, 12, 10.2], twosome: [164, 177, 7.3, 11.6, 9.8], white: [150.5, 163.5, 7.3, 12.5, 9.2], brick: [133.4, 146.3, 8.3, 10.6, 11.2], dark: [119, 132.7, 7.4, 10.6, 9.4], grid: [94, 112, 7.9, 8, 10.2], grey: [74.4, 94, 7.9, 9.6, 7], duck: [65.3, 74, 7.9, 18.6, 13.2], amma: [50.5, 61.5, 8, 10.8, 10.4], riahn: [35.8, 47.4, 8, 11.2, 13.8], zero: [18.4, 32, 8, 8.6, 12.2], hair: [5.4, 17.2, 8.2, 9.2, 9.6], plaza: [281, 291.7, 6.2, 11.5, 10.4] } as const
type Lot = keyof typeof LOTS
const ringOf = (lot: Lot): Point[] => { const [a, c, o, d] = LOTS[lot]; return [avenue(a, o), avenue(c, o), avenue(lot === 'wedge' ? c - 5.4 : c, o + d), avenue(a, o + d)] }
/** 직접 지은 집 자리. 자료의 집은 여기서 비킨다 */
export const SHOP_LOTS: Point[][] = [...(Object.keys(LOTS) as Lot[]).map(ringOf), ...BACK_HOUSES.map(h => h.ring), ...LANE_HOUSES, ...ALLEY_HOUSES, ...FACING]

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
    return { s0, s1, deep, high, base, put, side, rear, sign, blank, window, rim, masts, awning }
  }
  const GLASS = '#39484e', INK = '#1f2226'

  { // 하얀 3층: 빨간 차양
    const t = lot('white', '#e6e5e0', '#d8d8d3'), { s0, s1 } = t; t.rim(.5, '#e6e5e0'); t.rear('#c6c9ca', [5, 7.2], 4, '#e6e7e4', { units: [[3, 3], [9.4, 3.1], [10.6, 3.1]], ledge: [4.2], band: '#b9bdbf' })
    for (const [a, c] of [[s1 - 3.5, s1 - 1], [s1 - 6.4, s1 - 3.9], [s0 + 3.8, s0 + 6.2], [s0 + .8, s0 + 3.3]]) { t.window(a, c, 6.7, 8.3, 3, '#55595b', GLASS); t.window(a, c, 4.45, 6, 4, '#6a6e70', '#59686c') }
    for (const [a, c] of [[s0 + .7, s0 + 3.4], [s0 + 3.7, s0 + 6.3]]) t.put(a, c, 6.65, 8.35, .12, INK); t.blank(s0 + 2, 7.5, 1.9, .7, '#dfe3e0', .15); t.sign('새로피티', s0 + 4.8, 7.55, .5, '#a9d3c4', .16); t.blank(s0 + 4.8, 7.02, 1.5, .2, '#dfe3e0', .15)
    t.put(s0 + 2.2, s1 - 3.6, 6.12, 6.42, .16, '#d0262d'); t.sign('엽기떡볶이', s0 + 5, 6.27, .78, '#d0262d', .2, '#f2f1ed'); t.side(0, .1, .9, 5.2, 7, .9, '#3f8a5c')
    t.put(s1 - 4.2, s1 - .3, 0, 4.1, .08, '#f4f3ef'); t.window(s1 - 3.8, s1 - .7, .25, 2.9, 2, '#e2e2de', '#5f868c', .12); t.sign('Salady', s1 - 2.2, 3.5, .62, '#c5392f', .16)
    t.window(s0 + .4, s1 - 4.8, .15, 3, 6, '#c8c9c5', '#3d6167', .08); for (const s of [s0 + .3, s0 + 3.8, s0 + 7.4, s1 - 4.5]) t.put(s - .22, s + .22, 0, 3.1, .16, '#efeeea'); t.awning(s0 + .1, s1 - 4.4, 2.95, 4.25, .75, '#bd2830', '#8f1c24'); t.sign('Gong cha', s0 + 1.5, 3.35, .5, '#ffffff', 1.02)
    for (let i = 0; i < 3; i++) for (const y of [4.6, 6.8]) { t.side(0, 1.6 + i * 3.4, 3.4 + i * 3.4, y, y + 1.4, .04, '#5b686c') } for (let i = 0; i < 3; i++) t.side(1, 1.6 + i * 3.4, 3.4 + i * 3.4, 5, 6.4, .04, '#5b686c')
  }
  { // 갈색 벽돌 4층: 파란 차양과 약국 간판
    const t = lot('brick', '#52403b', '#8f8c86'), { s0, s1, deep, high } = t; t.rim(.45, '#44342f'); for (let s = s0 + .35; s < s1; s += .35) t.put(s, s + .05, 5.9, high, .02, '#44342f', .05); t.rear('#ccb688', [4.4, 7.4], 3, '#8d7a55', { units: [[2, 3.3], [3.3, 3.3], [4.7, 3.3]], ledge: [2.9, 6.2], pipe: '#d8d4c8' })
    for (const s of [s0 + 1.6, s0 + 5.2, s0 + 8.8]) { t.window(s - .75, s + .75, 9.2, 10.4, 2, '#3e2824', '#2f3b40'); t.window(s - .75, s + .75, 6.7, 7.9, 2, '#dfe3dc', '#6f8b84') }
    t.awning(s0 + .2, s1 - .2, 4.9, 5.8, .7, '#20386f'); t.window(s0 + .3, s1 - .3, 3.95, 4.95, 9, '#4a3a33', '#4d5a58', .06); for (const s of [s0 + 1.4, s1 - 1.6]) t.sign('●', s, 5.4, .8, '#d5dcea', .95); t.put(s0, s1, 0, .2, .1, '#8a8782')
    for (const [a, c, tone, text, ink] of [[s1 - 3.4, s1 - .2, '#26355c', 'EDIYA COFFEE', '#ffffff'], [s1 - 6.8, s1 - 3.6, '#ecd79c', '명지사진실', '#3a332c'], [s0 + .2, s1 - 7, '#1f4f9c', '안경천국', '#ffffff']] as const) { t.put(a, c, 2.75, 3.8, .3, tone, .3); t.sign(text, (a + c) / 2, 3.28, text.length > 8 ? .42 : .62, ink, .33); t.window(a + .1, c - .1, .2, 2.7, 3, '#c4c7c7', '#3d6167', .08) }
    for (const y of [6.6, 9.1]) for (const d of [2, 5.4]) t.side(1, d, d + 1.4, y, y + 1.2, .04, '#39454a'); t.side(1, 0, deep, 3.9, 4.1, .05, '#44342f'); t.masts([[s0 + 1.5, 2, 2.4], [s0 + 3, 3, 2], [s0 + 5.2, 1.6, 2.6], [s1 - 2, 2.4, 2.2]])
  }
  { // 짙은 3층: 동쪽 벽에 층마다 간판, 2층에 체육관
    const t = lot('dark', '#3a3d42', '#7e8184'), { s0, s1 } = t, w = s1 - 5; t.rim(.6, '#2e3135'); t.put(w, s1 - .2, 4, 9.6, .1, '#24262a'); t.sign('랭스터디카페', s1 - 2.6, 9.1, .8, '#eceae6', .14); t.sign('LANG STUDYCAFE', s1 - 2.6, 7.5, .4, '#e8e8e4', .13); t.sign('명지주짓수', s1 - 2.6, 6.65, .78, '#f0efea', .14); t.sign('존프랭클 · 챕터 주짓수', s1 - 2.6, 5.85, .4, '#e8e8e4', .13); t.blank(s1 - 2.6, 8.25, 3, .5, '#7fa6c4', .13); t.put(w, s1 - .2, 4, 5.4, .13, '#2a2d31'); t.rear('#a6a8a7', [4.4, 7], 4, '#5c6266', { pipe: '#e2e3e0', band: '#8f9293', units: [[6, 2.6]] })
    for (const y of [4.4, 6.9]) for (let i = 0; i < 3; i++) t.window(s0 + .4 + i * 2.8, s0 + 2.8 + i * 2.8, y, y + 1.7, 3, '#55595e', y > 5 ? '#41525a' : '#2c383d'); t.sign('To the GYM', s0 + 4.2, 4.18, .5, '#dfe2e2', .12)
    for (const [a, c, tone, text, ink] of [[w + .1, s1 - .4, '#2a2220', '역전우동', '#e8763a'], [s0 + 4.6, w - .2, '#1b2647', '태광사', '#c9d0dc'], [s0 + .3, s0 + 4.4, '#202a33', 'GS25', '#8fd3ea']] as const) { t.put(a, c, 2.8, 3.8, .35, tone, .35); t.sign(text, (a + c) / 2, 3.3, .66, ink, .38); t.window(a + .1, c - .1, .2, 2.75, 4, '#84888a', '#3d6167', .08) }
    t.put(s0 + .3, s0 + 4.4, 2.72, 2.86, .38, '#3f9fd0', .1); t.put(s1 - .5, s1, .1, 2.6, .5, '#f1f1ee', .1)
    for (const y of [4.4, 6.9]) { t.side(0, .4, 6.6, y, y + 1.7, .04, '#41525a'); for (const d of [2, 3.6, 5.2]) t.side(0, d, d + .08, y, y + 1.7, .06, '#55595e') } t.side(0, .3, 6, 2.72, 2.86, .1, '#3f9fd0'); t.side(0, .5, 5.8, .2, 2.6, .05, '#3d6167'); for (const [d, tone] of [[.1, '#23262a'], [1.6, '#1d1f22']] as const) t.side(0, d, d + .7, 5, 8, .5, tone)
  }
  { // 짙은 벽돌 4층: 하얀 기둥 넷, 2층은 넓은 유리와 검은 차양
    const t = lot('grid', '#4a4543', '#c9c8c2'), { s0, s1, high } = t; t.rim(.35, '#d9d6cd'); const w = (s1 - s0) / 5, v = (s1 - s0) / 3; t.rear('#d2cfc6', [1.2, 4.4, 7.5], 5, '#6b6f70', { pipe: '#b9b6ad', units: [[5, 3.3], [11.4, 3.3], [12.5, 3.3]] })
    for (let y = 5.9; y < high; y += .3) t.put(s0, s1, y, y + .03, .01, '#3a3634', .04)
    for (let i = 0; i <= 3; i++) { const m = Math.min(s1 - .18, Math.max(s0 + .18, s0 + i * v)); t.put(m - .18, m + .18, 3.7, high, .12, '#d9d6cd', .16) } t.put(s0, s1, 8.05, 8.2, .1, '#c9c6bd', .12)
    for (let i = 0; i < 3; i++) { const a = s0 + i * v + .3; t.window(a, a + v - .6, 3.95, 5.2, 4, '#4f4844', '#5b564b', .05); t.put(a, a + v - .6, 5.2, 5.75, .4, '#26211f', .42); for (const y of [6.5, 8.75]) for (const m of [.8, v - 2.2]) t.window(a + m, a + m + .95, y, y + 1.05, 1, '#b9b8b2', '#5a7a76', .06) }
    for (const end of [0, 1] as const) { for (const y of [6.4, 8.65]) t.side(end, 2.2, 3.4, y, y + 1.1, .07, '#465257'); t.side(end, 0, .3, 0, high, .06, '#d9d6cd') }
    for (const [i, [tone, text, ink]] of ([['#e9e8e3', 'ISAAC', '#2f2b29'], ['#e6ebe7', '', '#a9bdb4'], ['#1f4fa8', '명지사', '#ffffff'], ['#efe6e4', 'Bijoupia', '#b5485a'], ['#cf2f2b', '복권샵', '#ffffff']] as const).entries()) { const a = s0 + i * w + .15, c = s0 + (i + 1) * w - .15; t.put(a, c, 2.75, 3.65, .3, tone, .3); if (text) t.sign(text, (a + c) / 2, 3.2, .6, ink, .33); else t.blank((a + c) / 2, 3.2, 1.9, .45, ink, .33); t.window(a, c, .2, 2.7, 3, i === 4 ? '#2f7a4f' : '#8f9393', '#3d6167', .06) }
    t.awning(s0 + .2, s0 + w - .2, 2.3, 2.75, .9, '#55524e'); t.awning(s1 - w * 2 + .2, s1 - w - .2, 2.5, 2.8, .7, '#c98a8a')
    t.masts([[s0 + 7, 1.4, 2.6], [s0 + 8.2, 2, 2.2], [s0 + 11, 1.4, 2.8], [s0 + 12, 1.8, 2.3], [s1 - 2, 1.6, 1.8]])
  }
  { // 검은 2층 햄버거집, 동쪽 낮은 두 가게, 서쪽 노래방 문
    const t = lot('grey', '#2a2b2d', '#5f8f7a'), { s0, s1, deep, high } = t, m = s0 + 1.9, e = s1 - 7.6; t.rim(.4, '#1d1f22'); t.rear('#b98f7a', [1.2, 4], 4, '#e4e4e0', { pipe: '#8f8a83', units: [[7.6, 3], [8.8, 3]] })
    for (const [a, c] of [[m + .5, m + 2.7], [m + 3.5, m + 6.7], [m + 7.4, e - .4]]) t.window(a, c, 4.3, 6.3, 1, '#eceeec', '#4b5e60', .1); t.sign("MOM'S", m + 6.6, 3.6, .84, '#eceae4', .16); t.sign('TOUCH', m + 3.4, 3.6, .84, '#c9a35a', .16)
    t.put(e - 3, e - .4, .3, 2.95, .12, '#e8b322'); t.sign("MOM'S TOUCH", e - 1.7, 2.5, .36, '#3a2a18', .15); t.blank(e - 1.7, 1.3, 1.7, .9, '#a8612a', .15); t.window(m + .4, e - 3.4, .15, 2.9, 4, '#8f9393', '#6d5a50', .1)
    t.put(s0, m, 3.4, high + .4, .3, '#6b6058', .3); t.put(s0 + .1, m - .1, 2.4, 3.4, .35, '#a33a2f', .2); t.sign('노래방', (s0 + m) / 2, 2.9, .5, '#e8d9c0', .38); t.put(s0 + .1, m - .1, 0, 2.4, .31, '#1f1e1d', .05)
    const n = e + 3.8; t.put(e, n, 0, high + .4, .06, '#d9d6cd'); t.put(e + .1, n - .1, 2.7, 3.8, .3, '#b98d3e', .3); t.sign('나라비', (e + n) / 2, 3.25, .66, '#2e2118', .33); t.put(e + .3, n - .3, 0, 2.6, .1, '#2c2724'); t.put(n, s1, 3.9, high + .4, .12, '#57504a'); t.sign('나라비', (n + s1) / 2, 5, .8, '#c23a30', .16); t.put(n + .1, s1 - .1, 2.8, 3.8, .3, '#2b2522', .3); t.sign('코인노래', (n + s1) / 2, 3.3, .56, '#e6e2da', .33); t.put(n + .2, s1 - .2, .1, 2.7, .08, '#a52f2c'); t.window(n + .5, s1 - .5, .2, 2.5, 2, '#3a2a28', '#4a3b38', .12); t.side(1, 0, deep, 0, high, .03, '#8a857c')
  }
  /** 돌판이나 타일의 가로 줄눈 */
  const courses = (t: ReturnType<typeof lot>, from: number, tone: string, step = .62) => { for (let y = from; y < t.high; y += step) { t.put(t.s0, t.s1, y, y + .035, .01, tone, .04); t.side(0, 0, t.deep, y, y + .035, 0, tone); t.side(1, 0, t.deep, y, y + .035, 0, tone) } }
  const store = (t: ReturnType<typeof lot>, a: number, c: number, tone: string, text: string, ink: string, size: number, low = 2.8, high = 3.7, glass = '#4c6065') => { t.put(a + .06, c - .06, low, high, .3, tone, .3); if (text) t.sign(text, (a + c) / 2, (low + high) / 2, size, ink, .33); t.window(a + .15, c - .15, .2, low - .1, Math.max(2, Math.round((c - a) / 1.3)), '#c4c7c5', glass, .08) }
  { // 옅은 돌판 5층, 아래 두 층은 청록, 노란 문
    const t = lot('duck', '#bfbab4', '#7f9a86'), { s0, s1 } = t; courses(t, 6.6, '#99948e'); t.rim(.35, '#8a6350'); t.rear('#b3aea7', [4.4, 7.4, 10.2], 3, '#e0e0dc', { pipe: '#c9c6bf' })
    for (const y of [7, 9.6]) for (const a of [s0 + .9, s0 + 4.9]) t.window(a, a + 2.8, y, y + 1.25, 2, '#eef0ee', '#8b9a8c'); t.window(s0 + 3, s0 + 5.4, 12, 12.8, 2, '#eef0ee', '#5f7a7a')
    t.put(s0, s1, 0, 6.5, .1, '#2fa3ae', .14); t.side(0, 0, 9, 0, 6.5, .06, '#2fa3ae'); t.window(s0 + .9, s0 + 3.8, 4, 6, 1, '#28707a', '#39484e', .14); t.window(s0 + 4.6, s1 - .6, 4, 6, 1, '#28707a', '#39484e', .14)
    t.put(s0 + .5, s0 + 4.4, 0, 3.5, .3, '#e8bb22', .25); t.window(s0 + 1.3, s0 + 3.6, .1, 2.5, 2, '#3a3d40', '#6b5a63', .34); t.sign('TOYPOY', s0 + 2.4, 2.95, .5, '#33414a', .34); t.window(s0 + 4.8, s1 - .5, .2, 2.9, 3, '#1f7b85', '#5b6e70', .14); t.sign('TOYPOY', s0 + 6.4, 1.5, .4, '#e9ecea', .2)
    for (const y of [4.2, 7.2, 10]) for (const d of [2.4, 7, 12]) t.side(0, d, d + 1.3, y, y + 1.2, .1, '#5a6d70'); for (const d of [1.6, 3.6]) t.side(0, d, d + 1.2, 1, 2.6, .1, '#e8a826'); t.put(s0 + .1, s0 + .5, 4.6, 6.8, 1, '#efe9c9', .9)
  }
  { // 베이지 돌판 4층: 2층 노란 인도 요리집
    const t = lot('amma', '#bfb0a4', '#a9bcc4'), { s0, s1, high } = t, w = (s1 - s0) / 3; courses(t, 6.4, '#988a7f'); t.rim(.4, '#ab9c90'); t.rear('#c9beb2', [4.4, 7.4], 4, '#e0e0dc', { pipe: '#c9c6bf' })
    for (const y of [6.55, 8.7]) for (const a of [s0 + 1.7, s1 - 4.6]) t.window(a, a + 2.8, y, y + 1.25, 1, '#d5dbd8', '#5d978c'); { const p = avenue(s0 + 2, LOTS.amma[2] + 4); b.box(3, 2.1, 3, p[0], t.base + high + 1.05, p[1], '#a99b90', yaw) }
    t.put(s0, s1, 3.95, 5.6, .14, '#e8ae1e', .2); t.put(s0, s1, 5.6, 6.35, .3, '#e0692a', .35); t.sign('아마 인도요리전문점', (s0 + s1) / 2, 5.98, .62, '#fbf5ea', .34); for (const a of [s0 + 1.3, s1 - 4.2]) { t.put(a, a + 2.9, 4.05, 5.45, .18, '#3a2f2a', .06); for (let i = 0; i < 4; i++) t.put(a + .14 + i * .7, a + .62 + i * .7, 4.2, 5.3, .21, '#6f6a62', .05) }
    store(t, s1 - w, s1, '#1f5399', 'PRINT CAFE', '#ffffff', .52); store(t, s0 + w, s1 - w, '#c9cccb', '예향헤어', '#26282a', .62); store(t, s0, s0 + w, '#dfe6ee', '아마 인도요리', '#2f62a8', .46); t.put(s0 + .2, s0 + w - .2, 3.68, 3.95, .34, '#d8823a', .3)
  }
  { // 베이지 돌판 5층: 2층 미용실, 동쪽은 주차장 입구
    const t = lot('riahn', '#bcaea2', '#b9b5ae'), { s0, s1 } = t, e = s1 - 4.6; courses(t, 6.8, '#95887d'); t.rim(.35, '#a5978b'); t.rear('#c9beb2', [4.4, 7.4, 10.2], 4, '#e0e0dc', { pipe: '#c9c6bf' })
    for (const y of [7.5, 10.1]) { t.window(s0 + .5, s0 + 3.4, y, y + 1.1, 2, '#e8ebe9', '#6a8a88'); t.window(s0 + 3.8, e - .2, y, y + 1.1, 2, '#e8ebe9', '#6a8a88') } t.window(s0 + .5, e, 12.4, 13.3, 6, '#e8ebe9', '#4f7f80'); t.put(e + .8, e + 1.9, 6.9, 13.2, .08, '#e2e4e1'); t.put(e + .95, e + 1.75, 7, 13.1, .12, '#3f7a7a'); t.window(s1 - 2, s1 - .5, 7.6, 8.8, 1, '#e8ebe9', '#5f8f86')
    t.put(s0 + .1, e, 5.6, 6.5, .2, '#c8c4bd', .3); t.sign('리안헤어', e - 1.9, 6.05, .74, '#33383b', .28); t.sign('RIAHN', s0 + 2, 6.05, .74, '#f3f3f0', .28); t.window(s0 + .4, e - .1, 4.05, 5.5, 5, '#eceeec', '#6f7264', .08)
    store(t, s0 + .1, s0 + 3.5, '#24407c', '신한은행', '#ffffff', .6); store(t, s0 + 3.5, e, '#e4e2dc', 'World Collection', '#24407c', .46, 2.8, 3.7, '#8a7a78'); t.put(s0, e, 0, .3, .1, '#4a3a34')
    t.put(e + .1, e + 2, 2.6, 3.9, .32, '#cbb98f', .3); t.sign('리안헤어', e + 1.05, 3.3, .42, '#3a3530', .35); t.put(e + 2.2, s1, 2.6, 4, .32, '#e3d53c', .2); t.sign('다이어트', (e + 2.2 + s1) / 2, 3.2, .62, '#26282a', .35); t.sign('점핑', (e + 2.2 + s1) / 2, 3.75, .36, '#c23a8a', .35); t.put(e + 2.3, s1 - .3, 0, 2.6, .06, '#2f2d2b')
  }
  { // 베이지 돌판 4층: 층마다 초록 띠창, 서쪽에 긴 계단창, 1층은 하얀 가게 셋
    const t = lot('zero', '#bdaaa0', '#5f9c86'), { s0, s1, high } = t, e = s0 + 3.4, w = (s1 - e) / 3; courses(t, 4.2, '#99877d'); t.rim(.25, '#ab9a90'); t.rear('#c9beb2', [4.4, 7.4], 5, '#e0e0dc', { pipe: '#c9c6bf' }); t.put(e, s1, high, high + .8, .06, '#bdaaa0', .3); t.put(e + 2.4, s1 - 2.4, high + .8, high + 1.3, .06, '#bdaaa0', .3); for (const s of [s1 - 2.4, s1 - 5]) t.sign('●', s, high + .3, .9, '#e9ece9', .08)
    for (const y of [4.5, 7, 9.6]) t.window(e + .7, s1 - .7, y, y + 1.2, 6, '#7fa89c', '#3f7f74', .06); t.put(s0 + 1, s0 + 2.5, 4, 12, .08, '#a39288'); t.put(s0 + 1.15, s0 + 2.35, 4.1, 11.9, .12, '#47817e'); t.put(s0 + .8, s0 + 2.6, 0, 2.5, .08, '#3a3634')
    t.put(e, s1, 0, 3.9, .2, '#ebe8e0', .24); for (const [i, text, ink] of [[0, '만두성지', '#77736e'], [1, '살롱 드 데아', '#ffffff'], [2, 'ZEROSTORE', '#8d8f94']] as const) { const a = e + i * w; if (i === 1) t.put(a + .15, a + w - .15, 2.7, 3.6, .5, '#7d3478', .35); t.sign(text, a + w / 2, i === 1 ? 3.15 : 3.4, i === 1 ? .46 : .6, ink, i === 1 ? .54 : .24); t.window(a + .4, a + w - .4, .25, i === 1 ? 2.65 : 2.6, 2, '#d5d8d6', '#5c7a78', .24) } t.awning(e + .2, e + w - .2, 2.6, 2.95, .9, '#d9762f')
  }
  { // 갈색 벽돌 3층 미용실, 쇠판 지붕
    const t = lot('hair', '#94725a', '#4f5254'), { s0, s1, deep, high } = t, w = (s1 - s0) / 3; for (let y = .3; y < high; y += .3) t.put(s0, s1, y, y + .03, .005, '#7c5d49', .03); t.rear('#94725a', [4.4, 7.4], 4, '#e0e0dc', { pipe: '#5a5d5f' }); for (let i = 0; i < 4; i++) { const p = avenue((s0 + s1) / 2, LOTS.hair[2] + deep / 2); b.box(s1 - s0 + .3 - i * .5, .32, deep + .3 - i * .5, p[0], t.base + high + .16 + i * .3, p[1], '#4a4d50', yaw) }
    for (let i = 0; i < 3; i++) { const a = s0 + i * w + .45, c = a + w - .9; t.window(a, c, 4.5, 6.9, 1, '#33302e', '#3f625e', .08); t.window(a, c, .4, 2.9, i === 1 ? 2 : 1, i === 1 ? '#a08a5a' : '#33302e', i === 1 ? '#5f5a4a' : '#46706a', .08); t.window(a + .8, a + 2, 8, 8.9, 1, '#e4e4e0', '#5a7a7a') }
    t.put(s0 + 1.5, s1 - 1.5, 3.55, 3.75, .15, '#26282a'); t.sign('MOK HAIR', (s0 + s1) / 2, 3.72, .72, '#e8e2d8', .2, '#33302e'); t.sign('Hair Can', s0 + 6, 7.4, .8, '#3a3a3a', .2); t.awning(s0 + w + .3, s1 - w - .3, 2.8, 3.2, .8, '#9a2c34')
  }
  { // 명지대길 모퉁이 흰 3층: 부동산과 술집
    const t = lot('plaza', '#dcdad3', '#b9b8b2'), { s0, s1, high } = t, m = s0 + 6.6; t.rim(.4, '#cfccc4'); t.rear('#c9c6bd', [4.4, 7.4], 3, '#e0e0dc'); for (const y of [4.5, 7.6]) { t.window(m + .8, s1 - .6, y, y + 1.5, 3, '#5b5f61', '#435257'); t.window(s0 + .8, m - .6, y, y + 1.5, 4, '#e4e4e0', '#5a6f73') }
    t.put(m + .6, s1 - .4, 6.15, 7.45, .2, '#8f2f3a'); t.sign('아리랑', (m + s1) / 2, 6.8, .8, '#f0e6da', .24); t.put(m + 1, s1, 9.3, high + .3, .2, '#e6c02f'); t.put(m, s1, 2.7, 3.9, .3, '#3f8fc4', .3); t.sign('LIVE The BLUE', (m + s1) / 2, 3.3, .52, '#f0f5f8', .33); t.window(m + .3, s1 - 1.3, .1, 2.6, 2, '#2b2d30', '#2f373a', .08); t.put(s1 - 1.1, s1 - .1, .1, 2.4, .35, '#5b57c4', .3)
    t.put(s0, m - .1, 2.7, 4, .3, '#43261f', .3); t.sign('광개토부동산', (s0 + m) / 2, 3.35, .78, '#d9443a', .33); t.window(s0 + .4, m - .5, .9, 2.6, 3, '#d9dad6', '#55676b', .08); t.put(s0 + .2, m - .3, 1.1, 1.4, .14, '#c23a30'); for (const y of [4.5, 7.6]) for (const d of [1, 4.6, 8.2]) t.side(0, d, d + 2.2, y, y + 1.4, .04, '#4f6063'); t.side(0, .2, 5, 2.7, 3.9, .3, '#43261f'); t.side(0, 5.4, 8.2, 2.7, 4.7, .3, '#d5382f'); t.side(0, .3, 10.8, high - .5, high + .3, .1, '#e6c02f'); t.side(0, 8.4, 11, 2.7, 3.7, .3, '#e9e9e4'); t.masts([[s0 + 3, 2, 2.4], [s0 + 4.4, 3, 2]])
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
    t.put(s1 - 3.4, s1, 3, 9.9, .3, '#17181a', .35); t.sign('보드', s1 - 1.7, 7.7, 1.15, '#f2f1ec', .34); t.sign('게임', s1 - 1.7, 6.3, 1.15, '#f2f1ec', .34); t.put(s1 - 3.3, s1 - .1, 3.4, 4.9, .34, '#d9cfae', .05); t.sign('coffee', s1 - 1.7, 4.05, .6, '#3a342b', .37); t.put(s1 - 2.2, s1 - 1.2, 8.7, 9.4, .34, '#d9d8d2', .04)
    t.put(s0, s1 - 3.4, 6.6, 8.8, .16, '#202225'); t.sign('보드게임카페', (s0 + s1 - 3.4) / 2, 7.7, 1.1, '#d9d8d2', .2); t.window(s0 + .4, s1 - 3.8, 4.5, 6.3, 5, '#2a2c2e', '#435257', .08)
    t.put(s0, s1 - 3.4, 3.1, 4.3, .3, '#1c1d20', .3); t.sign('샹츠마라', s1 - 5.4, 3.7, .74, '#f4f2ec', .33); t.sign('황금열쇠뽑기', s0 + 2.1, 3.7, .56, '#f0b23a', .33); t.awning(s1 - 7.3, s1 - 3.5, 2.5, 3.1, 1, '#c22730'); t.awning(s0 + .1, s1 - 7.5, 2.5, 3.1, 1, '#2f5fae')
    t.window(s1 - 3.1, s1 - .3, .1, 2.8, 2, '#17181a', '#39484e', .1); t.window(s1 - 7.2, s1 - 3.6, .2, 2.5, 3, '#8f2b2f', '#5d4a48', .08); t.put(s0 + .1, s1 - 7.6, .1, 2.5, .1, '#e39ab8'); t.window(s0 + .5, s1 - 8, .5, 2.3, 3, '#ddd0e2', '#8d86b0', .14)
  }
  { // 골목 모퉁이 짙은 돌판 3층
    const t = lot('smoke', '#4d5154', '#86898a'), { s0, s1, deep, high } = t; t.rim(.35, '#3f4346'); for (let y = 4.6; y < high; y += .75) t.put(s0, s1, y, y + .04, .02, '#3e4245', .05); t.rear('#8f9293', [4.4, 7.2], 3, '#5c6266', { units: [[3, 3]] })
    for (let i = 0; i < 3; i++) for (const y of [4.7, 7]) t.window(s0 + .7 + i * 3.3, s0 + 3 + i * 3.3, y, y + 1.4, 2, '#2f3336', y > 6 ? '#59686c' : '#39464b')
    t.put(s0, s0 + 4.6, 0, 4, .35, '#7fb3d8', .4); t.put(s0 + .4, s0 + 4.2, .5, 3, .4, '#6b62a8', .1); t.sign('전자담배 24시', s0 + 2.3, 3.45, .7, '#25304a', .4); t.window(s0 + 1, s0 + 3.6, .8, 2.7, 2, '#cfe3f0', '#44506e', .46)
    { const h = s1 - 4.4, c = s1 - 1.5; t.put(s0 + 4.7, h, 3, 4.1, .3, '#211d1b', .3); t.sign('한솥', s0 + 5.4, 3.65, .62, '#ffffff', .34, '#d3352b'); t.put(s0 + 4.75, h - .05, 2.85, 3, .34, '#e6b01f', .3); t.window(s0 + 4.8, h - .1, .2, 2.8, 2, '#3a2d26', '#5d5144', .08); t.put(h, c, 0, 4.1, .25, '#c23a55', .3); t.put(h + .1, c - .1, 2.85, 4, .3, '#8fb3d8', .06); t.put(h + .2, c - .2, 2.95, 3.9, .32, '#c23a55', .06); t.sign('CLOVER', (h + c) / 2, 3.42, .56, '#f3eeee', .37); t.window(h + .3, c - .3, .2, 2.7, 2, '#a62a3d', '#8a4a66', .3); t.put(c, s1, 0, 4.1, .2, '#e4e2dc', .24); t.put(c + .05, s1 - .05, 2.9, 4, .3, '#1f5b4a', .1); t.sign('taco', (c + s1) / 2, 3.65, .42, '#e8603a', .34); t.sign('bowl', (c + s1) / 2, 3.2, .38, '#f3f1ec', .34); t.awning(c, s1, 2.45, 2.85, .7, '#2f7f7a') }
    for (const m of [s0 + 1.8, s0 + 5.2, s0 + 8.6]) t.sign('tacobowl', m, 5.3, .42, '#e4e6e4', .14)
    for (const y of [4.7, 7]) for (const d of [1.4, 5.6]) t.side(0, d, d + 1.8, y, y + 1.3, .04, '#59686c'); t.side(0, .2, deep - 4, .3, 2.7, .05, '#4a7fa8')
  }
  { // 벽돌 3층, 앞은 노란 가게와 크림색 띠
    const t = lot('rice', '#6d4a41', '#a39f97'), { s0, s1, deep } = t; t.rim(.6, '#c9c4b8'); t.rear('#7d5a4e', [4.4, 7.6], 4, '#d9d6cd', { pipe: '#d8d4c8', units: [[3, 3], [4.4, 3], [6, 3]] })
    for (let i = 0; i < 3; i++) t.window(s0 + 1 + i * 3.8, s0 + 2.9 + i * 3.8, 8.1, 9.5, 2, '#dfe3dc', '#6f8b84'); t.put(s0, s1, 6.4, 7.7, .25, '#ded5bd', .3); t.sign('핵밥', (s0 + s1) / 2, 7.05, .85, '#3a2d26', .29); t.sign('소바·카츠', s0 + 2.1, 7.05, .6, '#5a4638', .28); t.sign('덮밥·라멘', s1 - 2.1, 7.05, .6, '#5a4638', .28); t.window(s0 + .5, s1 - .5, 4.6, 6.2, 7, '#cdbf9c', '#5f7a70', .08)
    t.put(s0, s1, 0, 4.4, .12, '#e8d69c'); t.put(s0 + 3, s1 - 4.4, 3.3, 4.4, .3, '#f0c022', .3); t.sign('오늘 또 뽑기', (s0 + s1 - 1.4) / 2, 3.85, .78, '#b02a8a', .33); t.awning(s0 + 3, s1 - 4.4, 2.75, 3.3, .8, '#efc52e'); t.window(s0 + 3.3, s1 - 4.7, .5, 2.7, 3, '#e6cf6a', '#8d7fb8', .16)
    t.put(s1 - 4.1, s1 - .2, 3.3, 4.3, .22, '#2b2a28', .22); t.sign('WEVA', s1 - 1.9, 3.8, .56, '#eef0ee', .25); t.window(s1 - 3.4, s1 - .8, .4, 2.9, 2, '#4a3a2c', '#39403e', .16); t.put(s0 + .2, s0 + 2.8, 3.1, 4.2, .24, '#f3ecd9', .24); t.sign('핵밥', s0 + 1.5, 3.75, .56, '#3a2d26', .27); t.put(s0 + .4, s0 + 2.6, 2.7, 3.1, .3, '#f3efe8', .1); t.sign('TWIN UNCLES', s0 + 1.5, 2.9, .24, '#c5532f', .33); t.window(s0 + .4, s0 + 2.5, .1, 2.9, 2, '#6a5a48', '#39403e', .16)
    for (const y of [4.8, 7.8]) for (const d of [1.6, 5.4]) t.side(1, d, d + 1.5, y, y + 1.3, .04, '#6f8b84'); t.side(1, 0, deep, 3.9, 4.1, .05, '#c9c4b8'); t.side(1, .3, 6, .6, 2.6, .05, '#d9d2c0')
  }
  { // 흰 테를 두른 검은 햄버거집
    const t = lot('burger', '#33363a', '#6d7072'), { s0, s1, deep } = t; t.rim(.5, '#4a4d51'); t.rear('#7e8184', [4.6], 3, '#3a3d40', { units: [[2, 3], [3.4, 3]] })
    t.put(s0, s1, 7, 7.3, .3, '#eceae6', .35); t.put(s0, s1, 3.3, 3.55, .3, '#eceae6', .35); for (const s of [s0 + .1, s1 - .1]) t.put(s - .12, s + .12, 3.3, 7.3, .3, '#eceae6', .35); t.window(s0 + .4, s1 - .4, 4.6, 6.8, 4, '#1b1c1e', '#4b5e60', .08); t.put(s0 + .2, s1 - .2, 3.55, 4.5, .2, '#17181a', .2); t.sign("McDonald's", (s0 + s1) / 2 - .5, 4.02, .82, '#f3f1ec', .24); t.sign('M', s1 - 1.5, 4.05, 1, '#f2b91f', .24)
    t.put((s0 + s1) / 2 - .9, (s0 + s1) / 2 + .9, 2.8, 3.3, .3, '#c02a2c', .3); t.window(s0 + .3, s1 - .3, .15, 3.1, 6, '#1b1c1e', '#4b5e60', .08); for (const y of [.4, 4.6]) t.side(0, .6, deep * .55, y, y + 2.3, .04, '#4b5e60'); t.side(0, 0, deep, 3.3, 3.55, .06, '#eceae6')
  }
  { // 골판 덧댄 잿빛 2층, 동쪽 두 칸은 초록 가게
    const t = lot('green', '#a3a8a8', '#c9cbc8'), { s0, s1, high } = t, g = s0 + 4.4; t.rim(.3, '#b5b9b8'); for (let s = s0 + .2; s < s1; s += .42) t.put(s, s + .05, 6.2, high, .02, '#8d9393', .05); t.rear('#9da09d', [4.4], 4, '#6b6f70', { units: [[4, 2.8], [6, 2.8]] })
    t.put(g, s1, 0, 3.9, .35, '#1f6b41', .4); t.window(g + .5, g + 4, .3, 2.7, 2, '#17482e', '#33413c', .38); t.window(g + 4.6, s1 - .5, .3, 2.7, 2, '#17482e', '#33413c', .38)
    t.window(s0 + 1.9, g - .1, .3, 2.7, 2, '#4a4e50', '#39464b', .08); t.put(s0 + .3, s0 + 1.6, 0, 2.6, .06, '#6f7375'); for (const [a, c] of [[s0 + .5, s0 + 1.7], [s0 + 2.2, g + .6], [g + 1.4, g + 4.4], [g + 5, s1 - .4]]) t.window(a, c, 4.5, 5.9, 2, '#7c8182', '#4f6063', .06)
  }
  { // 골목 모퉁이로 좁아지는 흰 건물: 피자, 부동산, 커피, 편의점
    const t = lot('wedge', '#e4e2dc', '#a9aaa3'), { s0, s1, high } = t; t.put(s0, s1, high, high + .5, .05, '#d5d3cc', .25); t.put(s0 + 3.6, s1 - .4, 6.2, 6.7, .3, '#3a3634', .3); t.put(s0 + 4, s1 - .6, 4.62, 4.95, .12, '#b5502f', .04); t.window(s0 + 4, s1 - .6, 4.6, 6.1, 9, '#6a4a3e', '#5f7a70', .08); for (let i = 0; i < 4; i++) t.window(s0 + 4.2 + i * 3.5, s0 + 6.8 + i * 3.5, 7, 8.2, 2, '#e4e2dc', '#6b8a92')
    t.put(s0 + .1, s0 + 3.5, 3.1, 6.6, .35, '#f1efea', .1); t.sign('no more', s0 + 1.8, 5.95, .6, '#cf2f2f', .39); t.sign('pizza', s0 + 1.8, 3.75, .7, '#cf2f2f', .39); t.sign('●', s0 + 1.8, 4.8, 1.8, '#cf2f2f', .39); t.sign('●', s0 + 1.8, 4.8, 1.2, '#f1efea', .4); t.window(s0 + .5, s0 + 3.2, .1, 2.9, 2, '#7c8182', '#4a4e4c', .08)
    t.put(s0 + 3.7, s0 + 7.2, 3, 4.2, .25, '#c9cfc4', .25); t.sign('명지대공인중개사', s0 + 5.4, 3.75, .5, '#2f4f45', .28); t.sign('304-1588', s0 + 5.4, 3.25, .4, '#c23a55', .28); t.window(s0 + 3.8, s0 + 7.1, .3, 2.9, 2, '#8f9393', '#5c6f7c', .08)
    t.put(s0 + 7.4, s0 + 14.4, 3.2, 4.4, .28, '#26282a', .28); t.sign('COMPOSE COFFEE', s0 + 10.9, 3.8, .72, '#e2bd3a', .31); t.awning(s0 + 7.4, s0 + 14.4, 2.8, 3.2, .8, '#dcb32f'); t.window(s0 + 7.6, s0 + 14.2, .2, 2.7, 5, '#26282a', '#40423c', .1)
    t.put(s0 + 14.6, s1 - .3, 3.2, 4.2, .28, '#232527', .28); t.sign('CU', s0 + 16.3, 3.72, .8, '#a98fd8', .31); t.put(s0 + 14.7, s0 + 15.7, 3.5, 3.9, .3, '#8cc63f', .04); t.put(s0 + 17, s1 - .4, 3.5, 3.9, .3, '#8cc63f', .04); t.awning(s0 + 14.6, s1 - .3, 2.8, 3.2, .8, '#4a2836'); t.window(s0 + 14.8, s1 - .5, .2, 2.7, 3, '#d8dad6', '#6f8a86', .1)
    { const p = avenue(s1 - .7, LOTS.wedge[2] + .9), y = foot(p); b.add(new THREE.CylinderGeometry(1.25, 1.25, 4.6, 18).translate(p[0], y + 2, p[1]), '#5b6d80') }
  }
  buildFacing(b, foot, each, out)
  const meshes = b.finish(); meshes.forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true }); return [...meshes, ...out]
}
