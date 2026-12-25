import type { Point } from './campus'
import type { Crossing } from './street'
import type { Kind } from './trees'

/** 거북골로(정문 앞 큰길). 원본 지도의 선은 실제보다 1~5m 어긋나 있어, 항공사진에서 읽은 자리로 다시 놓는다.
 *  s는 MCC관 남서쪽 끝에서 동쪽으로 간 거리, o는 기준선에서 벗어난 거리(+가 상가 쪽). */
const A: Point = [-341.5, 457.3], U: Point = [.76006, -.64985], LONG = 283.6
export const avenue = (s: number, o: number): Point => [A[0] + U[0] * s - U[1] * o, A[1] + U[1] * s + U[0] * o]
export const local = ([x, z]: Point): Point => [(x - A[0]) * U[0] + (z - A[1]) * U[1], -(x - A[0]) * U[1] + (z - A[1]) * U[0]]
/** [s, 학교 쪽 턱, 상가 쪽 턱] */
const CURB: [number, number, number][] = [[-14, -7, 7], [0, -7, 5.6], [8, -7, 4.2], [16, -7, 3.4], [164, -7, 3.4], [168, -6.4, 3.4], [172, -5.6, 3.4], [176, -5, 3.4], [LONG, -5, 3.4], [LONG + 12, -4.9, 4.5]]
const curb = (s: number): [number, number] => { let i = 1; while (i < CURB.length - 1 && s > CURB[i][0]) i++; const [a, n, m] = CURB[i - 1], [b, p, q] = CURB[i], t = Math.max(0, Math.min(1, (s - a) / (b - a))); return [n + (p - n) * t, m + (q - m) * t] }
const mid = (s: number): Point => { const [n, m] = curb(s); return avenue(s, (n + m) / 2) }

/** 생활관 옆 찻길은 지도와 달리 앞마당 모퉁이에서 끝난다(카카오 지도). 그 북쪽은 걷는 마당 */
const trim = (r: Road): Road => r.p.some(p => p[0] === -271.6 && p[1] === 176) ? { ...r, p: [...r.p.filter(p => p[1] > 220), [-276, 217.4]] } : r
type Road = { k: string; one?: 1; p: Point[]; w?: number }
/** 큰길을 새 자리로 옮기고, 이어진 골목 끝도 따라 옮긴다 */
export function straighten(roads: Road[]): Road[] {
  const main = roads.find(r => r.k === 'tertiary' && r.p.some(p => Math.hypot(p[0] - A[0], p[1] - A[1]) < .5)); if (!main) return roads
  const moved = new Map<string, Point>(), on = (p: Point) => { const [s, o] = local(p); return s > -.5 && s < LONG + .5 && Math.abs(o) < 6 }
  const from = main.p.findIndex(on), to = main.p.length - 1 - [...main.p].reverse().findIndex(on)
  const stops = [...CURB.map(c => c[0]).filter(s => s >= 0 && s <= LONG), ...main.p.slice(from, to + 1).map(p => { const s = Math.max(0, Math.min(LONG, local(p)[0])); moved.set(p.join(), mid(s)); return s })].sort((a, b) => a - b).filter((s, i, all) => !i || s - all[i - 1] > .01)
  const out: Road[] = [{ ...main, p: [...main.p.slice(0, from), mid(0)] }]
  for (let i = 1; i < stops.length; i++) { const [n, m] = curb((stops[i - 1] + stops[i]) / 2), w = m - n, last = out[out.length - 1]; if (last.w !== undefined && Math.abs(last.w - w) < .01) last.p.push(mid(stops[i])); else out.push({ k: main.k, p: [mid(stops[i - 1]), mid(stops[i])], w }) }
  out.push({ ...main, p: [mid(LONG), ...main.p.slice(to + 1)], w: 9.4 })
  return [...roads.filter(r => r !== main).map(trim).map(r => r.p.some(p => moved.has(p.join())) ? { ...r, p: r.p.map(p => moved.get(p.join()) ?? p) } : r), ...out]
}

/** 횡단보도: 정문 앞, 행정동 앞. 둘 다 엇갈린 두 줄이다(2026년 7월 거리뷰) */
export const AVENUE_CROSS: Crossing[] = ([[153, -1.8, 9.6, 5.6, false, true], [181.3, -.8, 7.6, 5.6, false, true]] as [number, number, number, number, boolean, boolean][]).map(([s, o, w, depth, hump, signal]) => { const [x, z] = avenue(s, o); return { x, z, u: U, w, depth, hump, signal, drawn: true, rows: 2 } })
/** 가운데 띠: 두 노란 줄 사이의 시멘트 바닥. 과속방지턱을 지나며 학교 쪽으로 옮겨 간다. [s, 학교 쪽 줄, 상가 쪽 줄] */
const STRIP: [number, number, number][] = [[2, -2.15, -1.2], [71.5, -2.15, -1.2], [77.5, -3.1, -2.15], [147.4, -3.1, -2.15]]
const strip = (a: number, b: number): Point[] => STRIP.map(q => avenue(q[0], q[1] * a + q[2] * b))
/** 가운데 울타리: 검정·노랑 기둥. 횡단보도 사이에서 끊기지 않는다 */
export const AVENUE_FENCE: Point[][] = [0, 1, 2].map(i => strip(.12, .88).slice(i, i + 2))
/** TOYPOY 앞 과속방지턱 */
const HUMP = { s: 69.2, deep: 3.3 }

const WHITE = '#eceae2', YELLOW = '#d8a92c', PINK = '#e58fae'
type Mark = { p: Point[]; w: number; tone: string }
const run = (a: number, b: number, o: number, w = .14, tone = WHITE, o2 = o): Mark => ({ p: [avenue(a, o), avenue(b, o2)], w, tone })
const dashes = (a: number, b: number, o: number, on = 3, off = 4.6, o2 = o): Mark[] => { const out: Mark[] = []; for (let s = a; s + on <= b; s += on + off) out.push(run(s, s + on, o + (o2 - o) * (s - a) / (b - a), .14, WHITE, o + (o2 - o) * (s + on - a) / (b - a))); return out }
/** 화살표. way 1은 동쪽, turn은 꺾는 쪽 */
const arrow = (s: number, o: number, way: 1 | -1, turn = 0): Mark[] => { const at = (a: number, b: number) => avenue(s + a * way, o + b * way), line = (p: Point[], w: number): Mark => ({ p, w, tone: WHITE })
  const head: Mark[] = [line([at(.9, 0), at(2.4, 0)], .3), line([at(1, 0), at(1.7, 0)], .62), line([at(1, 0), at(1.3, 0)], .9)], side: Mark[] = turn ? [line([at(-.6, 0), at(.5, turn * .75)], .2), line([at(.2, turn * .55), at(.55, turn * .8)], .75)] : []
  return [line([at(-2.4, 0), at(1, 0)], .2), ...head, ...side] }
const diamond = (s: number, o: number): Mark => ({ p: [avenue(s - 2.4, o), avenue(s, o - .8), avenue(s + 2.4, o), avenue(s, o + .8), avenue(s - 2.4, o)], w: .18, tone: WHITE })
/** 노랑·하양 빗줄로 채운 네모 */
const slant = (s: number, deep: number, o0: number, o1: number): Mark[] => { const n = Math.round((o1 - o0) / .42), step = (o1 - o0) / n, lean = 1.3, cut = (o: number) => Math.max(o0, Math.min(o1, o)), out: Mark[] = [{ p: [avenue(s - deep / 2, (o0 + o1) / 2), avenue(s + deep / 2, (o0 + o1) / 2)], w: o1 - o0, tone: '#e6e3d8' }]
  for (let i = -3; i < n + 3; i += 2) { const o = o0 + (i + .5) * step, at = (t: number) => o - lean / 2 + lean * t, t0 = (cut(at(0)) - at(0)) / lean, t1 = 1 - (at(1) - cut(at(1))) / lean; if (t1 - t0 > .08) out.push({ p: [avenue(s - deep / 2 + deep * t0, at(t0)), avenue(s - deep / 2 + deep * t1, at(t1))], w: step, tone: '#e0aa26' }) } return out }
export const AVENUE_LINES: Mark[] = [
  // 과속방지턱: 노랑과 하양 빗줄. 가운데 띠 양옆으로 나뉜다
  ...([[-6.45, -2.25], [-1.1, 2.9]] as Point[]).flatMap(([o0, o1]) => slant(HUMP.s, HUMP.deep, o0, o1)),
  // 가운데 띠와 노란 두 줄. 동쪽은 끊어진 한 줄
  { p: strip(.5, .5), w: 1, tone: '#aaa79d' }, { p: strip(1, 0), w: .15, tone: YELLOW }, { p: strip(0, 1), w: .15, tone: YELLOW }, run(185, 192, -1.4, .15, YELLOW), ...dashes(196, LONG, -1.4, 3, 5).map(m => ({ ...m, w: .15, tone: YELLOW })),
  // 턱 옆 노란 줄
  ...Array.from({ length: 29 }, (_, i) => run(2.4 + i * 5, 5.4 + i * 5, -6.3, .18, YELLOW)).filter((_, i) => i !== 13), ...[188, 200, 212, 224, 236, 248, 260, 272].map(s => run(s, s + 5, -4.6, .15, YELLOW)), run(20, 110, 3, .13, YELLOW), run(119, 143, 3, .13, YELLOW), run(157, 178, 2.95, .2, '#b8463e'), run(185, LONG, 3, .13, YELLOW),
  // 차로 점선
  ...dashes(77, 146, -.3), ...dashes(2, 17, -4.6, 3, 2),
  // 정지선
  { p: [avenue(1.4, -2.4), avenue(1.4, -6.5)], w: .4, tone: WHITE }, ...arrow(6.4, -3.4, -1), ...arrow(6.4, -5.7, -1, -1),
  { p: [avenue(146.8, -3.1), avenue(146.8, 2.6)], w: .45, tone: WHITE }, { p: [avenue(187.6, -4.2), avenue(187.6, -1.6)], w: .4, tone: WHITE }, { p: [avenue(264.6, -1.2), avenue(264.6, 2.8)], w: .4, tone: WHITE },
  // 정문 앞 갈림길: 분홍 유도선과 짧은 점선
  run(156.6, 178, -4.5, .42, PINK, -3.4), ...dashes(157, 178, -1.1, .9, .9), ...dashes(158, 178, -3.4, .9, .9, -1.7),
  ...arrow(83, -1.4, 1), { p: [avenue(79.2, -1.9), avenue(81.2, -.9)], w: .24, tone: WHITE }, { p: [avenue(79.2, -.9), avenue(81.2, -1.9)], w: .24, tone: WHITE }, ...arrow(94, -1.7, 1, -1), ...arrow(115.6, -1.8, 1, -1), ...arrow(122.6, -1.7, 1), ...arrow(143, -2.1, 1, -1), ...arrow(143, 1.3, 1), ...arrow(63, -4.5, -1), ...arrow(59, .6, 1),
  diamond(20, -4.5), diamond(87.4, 1.1), diamond(244.3, -3.4), diamond(243.5, 1.5),
]
/** 어린이 보호구역 제한 속도 */
export const AVENUE_WORDS: { at: Point; u: Point; text: string }[] = [[87.4, -1.8, 1], [117.4, -1.5, 1], [117.4, 1.4, 1], [137.2, -1.6, 1], [137.2, 1.4, 1], [144, -5.2, -1], [32, -4.5, -1], [195, -3, -1], [256, -3.4, -1], [256, .9, 1]].map(([s, o, way]) => ({ at: avenue(s, o), u: [U[0] * way, U[1] * way], text: '30' }))
const WALKS: [number, number, number][] = [[3, 17.4, 7.6], [19, 33, 7.6], [35, 48, 7.6], [50, 62, 7.8], [65, 112.3, 8.4], [119, 146.3, 8.6], [150.5, 202, 7.6], [204.7, 227.8, 7.2], [232.4, 276, 7]]
for (const [a, c] of WALKS) AVENUE_LINES.push(run(a + .4, c - .4, 5.7, .32, '#b99b45')) // 점자 띠
/** 정문 모퉁이의 둥근 턱과 상가 쪽 보도 */
export const AVENUE_FLOORS: { ring: Point[]; look: 'asphalt' | 'stone' | 'sage' }[] = [
  { ring: [[-231.4, 354.6], [-229.6, 352.6], [-228.7, 350.4], [-228.5, 348], [-229, 345.4], [-230.2, 343], [-224, 342], [-221, 349], [-226, 355]], look: 'asphalt' },
  { ring: [[-223, 338.2], [-220.8, 339.6], [-217.6, 340.6], [-213.4, 340.2], [-209.4, 337.9], [-206, 339], [-213, 345], [-222, 344]], look: 'asphalt' },
  // 상가 앞 풀빛 블록 보도. 골목에서 끊긴다
  ...WALKS.map(([a, c, o]): { ring: Point[]; look: 'sage' } => ({ ring: [avenue(a, 3.7), avenue(c, 3.7), avenue(c, o), avenue(a, o)], look: 'sage' })),
]
// 네거리 서쪽 긴 건물 앞
AVENUE_FLOORS.push({ ring: [avenue(-29.4, 7), avenue(-26, 6.6), avenue(-3, 6.6), avenue(1.6, 6.2), avenue(1.6, 8.95), avenue(-29.8, 8.95)], look: 'sage' }); AVENUE_LINES.push(run(-28.5, 1, 7.5, .32, '#b99b45'))
AVENUE_LINES.push({ p: [[-233.6, 355.2], [-231.4, 353.4], [-230.1, 350.6], [-229.9, 348], [-230.5, 345.4], [-231.8, 343]], w: .6, tone: '#dba53a' })
/** MCC관 앞 어린 대왕참나무. 거리뷰 다섯 자리에서 잰 줄. 이 구간은 길가 나무를 따로 심지 않는다 */
export const OAK_SPAN: [number, number] = [15, 134]
export const AVENUE_OAKS = [18.6, 25.2, 31.8, 38.3, 44.4, 51, 57.8, 63.9, 70.6, 77.3, 83.7, 90.2, 96.7, 103.4, 110, 116.3, 123.2, 129.6].map((s, i): [number, number, Kind, number, number] => [...avenue(s, -9.7), 12, .78 + (i * 7 % 5) * .04, s === 77.3 || s === 83.7 ? 1.5 : 1]) // 동상 앞뒤 나무는 머리를 가리지 않게 높다
/** 보도 나무 둘레의 네모난 쇠판 */
export function grate(p: Point): Point[] | null { const [s, o] = local(p); return s > 0 && s < LONG && o > -12.5 && o < -8.6 ? [[-.65, -.65], [.65, -.65], [.65, .65], [-.65, .65]].map(([a, b]) => avenue(s + a, o + b)) : null }
/** 상가 쪽 골목 입구 횡단보도 */
export const AVENUE_SIDE: [number, number, number, number, number, number][] = ([[147.2, 5, 4, 3], [115, 4.8, 5.6, 2.6]] as [number, number, number, number][]).map(([s, o, w, depth]) => [...avenue(s, o), -U[1], U[0], w, depth])
/** 행정동 앞 보도 턱의 검은 난간. 정류장 앞은 비운다 */
export const AVENUE_RAIL: Point[][] = [[avenue(189, -5.5), avenue(202, -5.5)], [avenue(214, -5.5), avenue(LONG, -5.5)]]
