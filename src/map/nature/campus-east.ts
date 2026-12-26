import type { Point } from '../campus'
import { gateway, opened } from './gateway'
import type { Built, Tools } from './buildings'
import type { Kit, Yard } from '../yards'
import { kerb, line, row } from './draw'
import { side } from './side'
import { FACE } from './culture'

const frame = '#dfe4e2', glass = '#5a6f78'
/** 학군단: 박공지붕을 얹은 민트색 판벽 2층. 0은 앞마당 */
export function rotc(t: Tools): Built {
  const { b, foot, wall, lip, no, solids } = t, [A, B, C, D] = [[389.9, -95.2], [397.4, -82.2], [426, -99.4], [418.6, -112.4]] as Point[], mid: Point = [408, -97], G = foot([391, -86]), eave = G + 7.1, peak = G + 8.9
  const front = side(A, B, mid, G), south = side(B, C, mid, G), north = side(A, D, mid, G), back = side(D, C, mid, G), body = [A, B, C, D], half = front.long / 2, mint = '#a5dcca'
  wall([body], G - 2, eave, 'mintboard', { down: true }); for (const s of [front, back]) s.prism(b, [[0, 7.05], [half, 8.9], [s.long, 7.05]], 0, .25, mint)
  // 지붕: 짙은 판 두 쪽과 흰 용마루, 흰 가로띠
  for (const s of [north, south]) { const n = 6; for (let i = 0; i < n; i++) { const k0 = i * half / n - (i ? 0 : .35), k1 = (i + 1) * half / n, h = 7.12 + 1.8 * (i + .5) / n; s.box(b, -.3, s.long + .3, h - .05, h + .2, k0, k1 + .02, '#4a524f'); s.box(b, 14.6, s === south ? 20 : 15.4, h + .12, h + .25, k0, k1, '#e9ecea'); s.box(b, s.long - 5, s.long + .3, h + .12, h + .25, k0, k1, '#e9ecea') } s.box(b, -.3, s.long + .3, 9, 9.14, half - .55, half + .1, '#e9ecea'); s.box(b, -.35, s.long + .35, 6.95, 7.3, -.5, -.3, '#e9ecea') } lip(body, G + .35, .35, '#c9cfca', .04)
  // 앞면: 창 넷, 문, 번호
  const m = (v: number) => 19.2 - v - 1; for (const c of [15.05, 12.65, 9.9, 7.45]) front.window(b, m(c) * front.long / 15.2, 4.2, 1.55, 1.45, { split: [.5], frame: '#5d6668', glass, edge: .07 }); front.box(b, half - 1.1, half + .9, 0, 2.6, -.1, .1, '#30383b'); front.window(b, half - .1, .1, 1.5, 2.3, { split: [.5], frame: '#8d979b', glass: '#3f4d53', k: -.1 }); front.box(b, half - 1.5, half + 1.3, 2.75, 2.9, -1, 0, '#e3e8e5')
  front.box(b, 3.3, 12.6, 6.05, 6.95, -.12, 0, '#e6e2f2'); { const p = front.at(half, -.14); no(p, G + 6.5, -front.n[0], -front.n[1], '#5b57a6', .7, '학군단') } no(front.at(1.4, -.05), G + 6.4, -front.n[0], -front.n[1], '#35589a', 1.3, '11')
  // 옆으로 붙은 낮은 칸, 북쪽 큰 창
  { const q = south.quad(.4, 11, -3.4, .1), s = side(q[0], q[1], mid, G); wall([q], G - 1, G + 4.3, 'mintboard', { down: true }); b.volume(q, G + 4.3, G + 4.5, '#e9ecea'); for (const c of [2.4, 6, 9]) s.window(b, c, 1.4, 1.8, 1.3, { split: [.5], frame, glass }); solids.push({ ring: q, top: G + 4.4 }) }
  for (let i = 0; i < 7; i++) for (const h of [1.1, 4.2]) { north.window(b, 2.8 + i * 4.8, h, 3.6, 1.8, { split: [.25, .5, .75], rows: [.5], frame: '#7fbfa9', glass, edge: .08 }); if (i > 2 || h > 4) south.window(b, 2.8 + i * 4.8, h, 2.4, 1.5, { split: [.5], frame, glass }) }
  solids.push({ ring: body, top: eave }); return { base: G - 2, top: peak + .3, roof: eave }
}

/** 명승관: 가운데가 꺾인 베이지 3층. 작은 창이 둘씩 짝을 짓고 아래에 턱이 있다 */
export function athlete(t: Tools): Built {
  const { b, foot, wall, lip, no, solids } = t, W: Point[] = [[391.4, 11.6], [405.6, -6.4], [416.2, 1.4], [402.4, 19.4]], M: Point[] = [[405.6, -6.4], [417.4, -13.8], [421.4, 1.6], [416, 5]], E: Point[] = [[417.4, -13.8], [440.6, -19.2], [443.4, -7.6], [420.6, -2.4]], G = foot([397.6, 1]), top = G + 9.9, low = Math.min(...W.map(foot), ...E.map(foot)) - 1, tone = '#c6b08c'
  wall([W, M, E], low, top, 'camel', { down: true }); for (const r of [W, E]) { b.volume(r, top, top + .5, '#d2bd9b'); b.volume(r.map(([x, z], _, a): Point => { const c = a.reduce((o, p) => [o[0] + p[0] / 4, o[1] + p[1] / 4], [0, 0]); return [c[0] + (x - c[0]) * .97, c[1] + (z - c[1]) * .97] }), top + .5, top + .56, '#58b594') } b.volume(M, top, top + .5, '#58b594'); b.loft([[411.6, -1.6], [419.4, -5.8], [417.4, -13.8], [405.6, -6.4]], [[411.8, -2.6], [418.8, -6.4], [417.6, -11.4], [407.2, -5]], top + .5, top + 1.7, '#4f9f86')
  // 남서쪽 끝 바깥 계단실의 흰 지붕. 항공사진으로만 봄
  { const q: Point[] = [[398, 16.6], [402, 19.6], [399.6, 22.8], [395.6, 19.8]]; wall([q], low, top - 3.4, 'camel', { down: true }); b.volume(q, top - 3.4, top - 3.2, '#eceeea'); solids.push({ ring: q, top: top - 3.2 }) }
  const pair = (s: ReturnType<typeof side>, m: number) => { for (const h of [.7, 4.1, 7.3]) for (const o of [-1.05, 1.05]) { s.window(b, m + o, h, 1.05, 1.15, { split: [.5], frame: '#4b4540', glass: '#4d5a60', edge: .1 }); s.box(b, m + o - .75, m + o + .75, h - .28, h - .12, -.16, .02, tone) } }
  const wing = (a: Point, c: Point, inside: Point) => { const s = side(a, c, inside, G), n = Math.max(1, Math.floor(s.long / 5.2)); for (let i = 0; i < n; i++) pair(s, (i + .5) * s.long / n); return s }
  const w = wing(W[0], W[1], W[2]), e = wing(E[0], E[1], E[2]); wing(W[3], W[2], W[1]); wing(E[3], E[2], E[1]); wing(W[0], W[3], W[1]); wing(E[1], E[2], E[0])
  // 꺾인 가운데: 문과 층마다 넓은 창
  const c = side(M[0], M[1], M[2], G), y = foot(c.at(7, -2)) - G; for (const h of [4.1, 7.3]) for (const m of [3, 7, 11]) c.window(b, m, h, 2.6, 1.5, { split: [.5], frame: '#4b4540', glass: '#4d5a60' }); c.box(b, 4.6, 9.4, y, y + 2.7, -.12, .1, '#30383b'); for (const m of [5.8, 8.2]) c.window(b, m, y + .1, 2, 2.3, { split: [.5], frame: '#aab2b5', glass: '#4b626c', k: -.12 }); c.box(b, 3.6, 10.4, y + 2.9, y + 3.2, -3, 0, '#d9c9a9'); for (const m of [3.9, 10.1]) c.box(b, m - .2, m + .2, y - .5, y + 2.9, -2.8, -2.4, '#d9c9a9')
  for (const s of [w, e, c]) for (const h of [3.35, 6.6]) s.box(b, 0, s.long, h, h + .14, -.08, .02, tone); lip([...W], top + .5, .2, '#dccaa9', .12); lip([...E], top + .5, .2, '#dccaa9', .12); no(w.at(2, -.05), top - 1, -w.n[0], -w.n[1], '#35589a', 1.2, '10')
  for (const r of [W, M, E]) solids.push({ ring: r, top }); return { base: low, top: top + 1.5, roof: top }
}

// 주차 칸 기준선: t는 남동쪽으로, p는 학군단 쪽으로
const spot = (t: number, p: number): Point => [359.2 + .515 * t + .857 * p, -89.6 + .857 * t - .515 * p]
const stalls = (from: number, to: number, p0: number, p1: number) => Array.from({ length: Math.round((to - from) / 2.5) + 1 }, (_, i) => line([spot(from + i * 2.5, p0), spot(from + i * 2.5, p1)], .12))
const COURT: Point[] = [[380.6, -66.6], [423.4, -94.4], [446, -50.6], [404.4, -26]]
/** 블록을 쌓은 옹벽. 두 색을 번갈아 쌓고 한 단 걸러 조금 들인다 */
function blocks(k: Kit, line: Point[], top: number, tones: [string, string]) {
  k.wall(line, 1, tones[0], { top, thick: .5 })
  for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 4)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, low = k.y(x, z) - 3; for (let h = top - .5; h > low; h -= .9) k.b.box(d / n, .45, .6, x, h, z, tones[1], yaw) } }
}
/** 학군단 앞 주차장, 테니스장 울타리와 관중석, 명승관 들머리 */
export const eastYard: Partial<Yard> = {
  floors: [{ ring: [[346, -84], [352, -93.6], [362, -96.4], [370, -99.6], [380, -95.8], [386, -99.6], [396, -108.6], [404, -114.2], [413, -119], [423, -118.4], [430, -109.6], [433.6, -98], [428, -100], [418.6, -112.6], [390, -96], [398, -80.6], [380.4, -67], [390, -50.6], [381, -45], [374, -40.6], [362, -56]], look: 'asphalt' }, { ring: [[351, -93.6], [351.6, -103.4], [364, -104], [374, -103], [384, -102.4], [396, -110.6], [404, -116], [413, -120.8], [413, -119], [404, -114.2], [396, -108.6], [386, -99.6], [380, -95.8], [370, -99.6], [362, -96]], look: 'grass' }, { ring: [[379.6, -65.4], [404, -25], [396, -22], [388, -38], [381, -45], [390.6, -50.4]], look: 'grass' }, { ring: [[372.6, -46], [379.6, -37], [383.4, -28.7], [387, -18], [388, -8], [383.8, 2.7], [383, 14], [376, 14], [372, -6], [372, -24], [368, -36]], look: 'shade' }, { ring: [[372.9, -46], [380, -37], [383.7, -28.7], [387.3, -18], [388.3, -8], [384.2, 2.7], [383.4, 14], [389, 15.6], [391, 11.2], [404.7, -6.7], [414.7, -13], [420, -14.6], [441, -19.8], [449.3, -23.5], [449.3, -32], [437.8, -28.8], [422, -24.6], [406.3, -18.8], [401, -16.2], [398, -13.8], [395.4, -14.4], [394.6, -19], [393.4, -27], [389, -34.8], [385, -40], [381.5, -46.5]], look: 'asphalt' }, { ring: [[389.2, -34.6], [393.5, -27], [394.8, -19], [395.5, -14.5], [398, -13.9], [401, -16.3], [406.3, -18.9], [403, -23], [397, -31], [392, -37]], look: 'grass' }],
  lines: [line([[199.4, 89], [190, 91], [168, 94.4]], .45, '#c9c8bf'), kerb([372.9, -46], [380, -37], [383.7, -28.7], [387.3, -18], [388.3, -8], [384.2, 2.7], [383.4, 14]), kerb([449.3, -32], [437.8, -28.8], [422, -24.6], [406.3, -18.8], [401, -16.2], [398, -13.8], [395.4, -14.4], [394.6, -19], [393.4, -27], [389, -34.8], [385, -40], [381.5, -46.5]), line([[393.5, -49], [437.2, -75]], 39.6, '#66907a'), line([spot(0, 0), spot(16, 0)], .12), line([spot(24, 0), spot(47, 0)], .12), ...stalls(0, 16, -4.8, 5), ...stalls(24, 46.5, -4.8, 5), ...stalls(0, 30, 10, 15), line([spot(0, 15), spot(30, 15)], .12), ...Array.from({ length: 6 }, (_, i) => line([spot(1.3 + i * 2.5, -.7), spot(1.3 + i * 2.5, -4.1)], 2.1, '#4f8fc6')), ...Array.from({ length: 8 }, (_, i) => line([spot(18.2, -4.4 + i * 1.3), spot(21.6, -4.4 + i * 1.3)], .55)), kerb([350.8, -93], [362, -95.6], [370, -99.2], [380, -95.6], [386, -99.4], [396, -108.4], [404, -114], [413, -118.8]), kerb([379.6, -65.4], [390.6, -50.2], [381.4, -44.6])],
  clear: [[[349, -92], [350, -105], [374, -106], [390, -104], [396, -114], [402, -128], [414, -140], [428, -130], [436, -114], [437, -96], [450, -50], [452, -34], [450, -22], [420, -22], [404, -12], [392, 8], [386, 6], [396, -14], [394, -24], [376, -44], [364, -60]]],
  trees: [...row([183, 94.8], [197.4, 92.1], 5, 1, .85), [368, -101.4, 0, .75], [373.4, -100.8, 0, .7], [380.4, -97.6, 2, .95], [347.5, -67.5, 6, .9], [356, -95.4, 4, 1.2], [376.4, -98.4, 4, 1.1], [384, -98, 4, 1.1], ...row([385, -101.6], [404, -115.2], 8, 5, 1.5), ...row([407, -117], [416, -121], 4, 5, 1.6), ...row([400.6, -117.6], [414, -130], 5, 5, 1.2), ...row([405, -121.6], [418, -128], 4, 0, .9), ...row([374, -104.6], [394, -109.6], 5, 4, 1.3), ...row([389.2, -93.4], [390.6, -91], 2, 5, .4), ...row([393.4, -86.2], [395.6, -82.4], 3, 5, .4), [386.6, -45.6, 2, 1], [391, -47, 5, .6], [388.6, -41, 4, 1.4], [393, -37.6, 5, .75], [395.4, -33.6, 2, .8], [399, -28.4, 3, 1], [402, -24.6, 3, 1.05], [397, -29, 4, 1.2], ...row([404, -22.4], [440, -31.6], 9, 4, 1.1), [375, -38.6, 4, 1.7], [378.6, -34.6, 5, .8], [396.6, -30, 0, 1.2], [394.6, -32.4, 0, 1.1], [399.6, -26, 0, 1.1], [397.4, -17.6, 4, 2], [380.4, -31.6, 5, 1.6], [384.4, -20, 5, 1.6], ...row([376.4, -38], [385.6, -10], 7, 0, 1.25), ...row([370, -36], [380, -4], 8, 3, 1.25), [370.6, -33.4, 3, 1.25],  [396.6, -18, 5, .9], [425, -30, 0, .8]],
  hedges: [{ line: [[397.6, -115.2], [402.4, -123.8], [409.4, -131], [418, -137.8]], size: 1.5 }, { line: [[385, -104], [395.6, -111.8], [403.8, -117.6], [413.4, -122.4], [424.8, -121.6]], size: .8 }],
  build: k => {
    // 테니스장: 초록 울타리에 아래쪽 바람막이, 조명 기둥
    // 문은 주차장 쪽 서쪽 변에 있다(2025년 거리뷰 두 장에서 잰 자리)
    const { line, door } = opened(COURT, 3, 40.4, 42.4); gateway(k, door, [412, -60], 3.2, '#6fbf4a', 1)
    for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]]; k.fence([a, c], 3.2, '#6fbf4a', 2.6); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; k.b.box(d, 1.75, .03, m[0], k.y(...m) + 1.05, m[1], '#4fae8f', yaw) }
    for (const [x, z] of [[389.6, -53], [396.6, -41.4], [433, -76], [440, -62], [402, -80], [425.6, -39]]) { k.pole(x, z, 9); const y = k.y(x, z) + 9; k.b.box(2.6, .08, .08, x, y, z, '#cfd3d3', .55); for (const o of [-1.1, -.4, .4, 1.1]) k.b.box(.42, .3, .3, x + o * .85, y - .25, z - o * .52, '#e6e9e8', .55) }
    // 남동쪽 관중석과 파란 지붕
    // 체육문화관 앞: 돌계단 여섯 단, 왼쪽 낮은 기둥, 오른쪽 돌 붙인 경사로. 단 수와 높이는 거리 사진으로 어림
    { const G = k.y(...FACE.at(12, -4)), up = 1.02, f = side(FACE.at(0), FACE.at(25.4), FACE.at(12, 5), G), yaw = Math.atan2(-f.n[0], -f.n[1]), [x, z] = f.at(12.45, -4.3), slope = (m: number) => .04 + (up - .04) * Math.max(0, Math.min(1, (m + 4) / 10.6)), [ox, oz] = f.at(0)
      k.tiers(x, z, 8.5, 6, .36, up / 6, yaw, '#a5a69f', 2.2, G); f.box(k.b, 16.7, 17.1, -.6, 1.75, -4.4, -2.2, '#a9aaa4'); k.blocks.push({ ring: f.quad(16.7, 17.1, -4.4, -2.2), top: G + 1.75, bottom: G - 1 })
      const line: Point[] = [[8.2, up], [6.6, up], [-4, .04]]; f.prism(k.b, [[-4, -1], [8.2, -1], ...line], -4, -2.2, '#a58f6e'); f.prism(k.b, [[-4, .02], [8.2, .02], ...line.map(([m, h]): Point => [m, h + .05])], -4.06, -2.14, '#b4b4ac'); f.box(k.b, 6.6, 8.2, -.5, up, -2.2, 0, '#a5a69f'); k.deck(f.quad(-4, 8.2, -4, -2.2), (px, pz) => G + slope((px - ox) * f.u[0] + (pz - oz) * f.u[1]) + .05); k.deck(f.quad(6.6, 8.2, -2.2, 0), () => G + up)
      for (const q of [-3.95, -2.25]) { for (const h of [.5, .95]) f.prism(k.b, [...line.map(([m, y]): Point => [m, y + h]), ...[...line].reverse().map(([m, y]): Point => [m, y + h + .06])], q - .03, q + .03, '#d5dadb'); for (let m = -4; m <= (q < -3 ? 8.2 : 6.6); m += 1.3) f.box(k.b, m - .03, m + .03, slope(m), slope(m) + 1, q - .03, q + .03, '#d5dadb') } }
    const n: Point = [.509, .861], base = k.y(424, -40), yaw = Math.atan2(-n[0], -n[1]); k.tiers(425.8, -37.4, 46, 6, .8, .36, yaw, '#8f8d84', 1, base)
    { const c: Point = [427.8, -34], u: Point = [.861, -.509], y = base + 5.2; for (const s of [-5, 5]) for (const o of [-3.4, 3.4]) { const x = c[0] + u[0] * s + n[0] * o, z = c[1] + u[1] * s + n[1] * o; k.b.box(.12, y - base + 1, .12, x, (y + base - 1) / 2, z, '#d9dcda') } k.b.box(11.4, .25, 8.4, c[0], y, c[1], '#2f74c8', yaw) }
    // 반쯤 묻힌 콘크리트 건물과 이어진 옹벽: 북쪽 찻길에서만 벽이 보인다
    const top = k.y(358, -98); k.wall([[350.8, -97], [351, -104], [364.4, -104.6]], 1, '#a59b8c', { top: top + .2, thick: .5 }); blocks(k, [[364.4, -105.4], [373, -105.2], [374.2, -105.2]], top + .25, ['#8d8473', '#968c7a']); blocks(k, [[377.4, -105.1], [384, -105]], top + .25, ['#8d8473', '#968c7a']); blocks(k, [[384, -105], [395.4, -113], [403.4, -118.6], [413.2, -123.6], [425.4, -122.8], [434.8, -111.4], [439, -98]], top + .45, ['#7f7a72', '#8b857b'])
    k.box(358, -100.9, 11.8, 1.5, 5.4, '#a59b8c', 0, top - k.y(358, -100.9) - .9, true); k.b.box(11, .06, 4.6, 358, top + .63, -100.9, '#8d8f5a')
    // 테니스장 동쪽 간이 건물 셋. 높이는 어림
    k.box(439.4, -88.8, 12.4, 2.7, 3.2, '#e9e9e4', -1.02, 0, true); k.box(429, -90.4, 6.4, 2.6, 2.6, '#dfe0d8', -1.02, 0, true); k.box(442.6, -77, 10.6, 2.7, 6.6, '#cfcabb', -1.02, 0, true); k.box(442.6, -77, 11.2, .3, 7.2, '#3b4042', -1.02, 2.7)
    const road = k.y(410, -135); blocks(k, [[396.6, -115.2], [401.4, -124.2], [408.6, -132], [418, -139]], road + 3.5, ['#a7a294', '#9b9688'])
    // 담 위에서 늘어진 덩굴. 칡 자리는 거리 사진 두 장
    { const L: Point[] = [[396.6, -115.2], [401.4, -124.2], [408.6, -132], [418, -139]], top = road + 3.62; for (let i = 1; i < L.length; i++) { const f = side(L[i - 1], L[i], [410, -120], top); for (let m = .3, j = i * 5; m < f.long; m += .62, j++) { const n = (Math.sin(j * 1.7) + Math.sin(j * .61) + 2) / 4, drop = .7 + n * 1.5, tone = ['#55803a', '#4a7533', '#5f8a42'][j % 3]; f.box(k.b, m - .42, m + .42, -drop, .1, -.42 - j % 2 * .06, -.2, tone); f.box(k.b, m - .24, m + .2, -drop - .5, -drop + .1, -.38, -.2, tone); if (j % 4 === 1) f.box(k.b, m - .14, m + .12, -drop - 1.3, -drop, -.34, -.2, '#456f30'); if (j % 2) { const [x, z] = f.at(m, -.05); k.grow(x, top - .35, z, 4, .8 + n * .3) } } } }
    k.fence([[350.8, -96.6], [351, -103.8], [364.4, -104.4], [374.2, -104.4]], 1.1, '#8f9a93', 2); k.fence([[378.4, -104.4], [384.6, -101.6]], 1.1, '#8f9a93', 2)
    k.box(385.4, -43.8, .7, 1.5, .16, '#3f7fc0', -.9); k.box(385.4, -43.8, .7, .4, .16, '#f2f4f4', -.9, 1.5); k.globe(382, -99.6)
  },
}
