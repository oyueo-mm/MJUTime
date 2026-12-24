import type { Point } from '../campus'
import type { Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { grove, line, row } from './draw'
import { side, type Side } from './side'

const TEAL = '#a9cdbf', WHITE = '#eeefe9', FRAME = '#4b5358'
const PIERS = [.4, 8.9, 16.6, 24.2, 31.4, 39.2, 47.1, 55.2, 63.7]
/** 함박관: 흰 벽에 층마다 내민 처마, 넓은 창, 창 밑 민트색 타일. 0은 앞길 가운데 */
export function hambak(t: Tools): Built {
  const { b, foot, wall, roof, no, solids } = t, [A, B, C, D] = [[108.4, 44.8], [121, 64], [174, 28.6], [161, 9]] as Point[], mid: Point = [141, 36], G = foot([126, 24]), top = G + 16.9, ring = [A, B, C, D]
  const nw = side(A, D, mid, G), sw = side(A, B, mid, G), se = side(B, C, mid, G), ne = side(D, C, mid, G), low = Math.min(...ring.map(foot)) - 1
  wall([ring], low, G - .2, 'solid', { down: true }); wall([ring], G - .3, G + 16.2, 'blank'); roof([ring], top, '#8fc09a', WHITE, .35)
  const rows: [number, number][] = [[.7, 2.95], [4.6, 6.7], [8.45, 10.55], [12.3, 14.5]]
  const long = (s: Side, front: boolean) => {
    for (const h of [3.55, 7.4, 11.25]) s.box(b, -.1, s.long + .1, h, h + .38, -.95, .05, WHITE); s.box(b, -.4, s.long + .4, 16.1, 16.9, -1.25, .2, WHITE); s.box(b, -.4, s.long + .4, 16.86, 16.98, -1.3, -.9, '#dfe1da')
    for (const m of PIERS) { s.box(b, m - .42, m + .42, low - G, 16.2, -.62, .05, WHITE) } for (let i = 1; i < 8; i++) s.box(b, PIERS[i] + .46, PIERS[i] + .62, 0, 16.1, -.7, -.5, '#e2e4dd')
    if (front) s.box(b, 0, s.long, low - G, -.3, -.75, .05, WHITE)
    for (let i = 0; i < 8; i++) { const a = PIERS[i] + .45, c = PIERS[i + 1] - .45, w = c - a, m = (a + c) / 2
      rows.forEach(([h0, h1], k) => {
        if (front && i === 5 && k < 2) return
        s.box(b, a, c, k ? h0 - .68 : -.35, h0 - .02, -.16, .05, TEAL); s.box(b, a, c, h0 - .06, h0, -.24, .05, '#d5d8d0'); const n = Math.round(w / .78)
        s.window(b, m, h0, w, h1 - h0, { frame: FRAME, glass: '#9fb0b3', edge: 0, split: Array.from({ length: n - 1 }, (_, j) => (j + 1) / n), rows: [.76] }); s.box(b, a, c, h1, k < 3 ? [3.55, 7.4, 11.25][k] : 16.1, -.12, .05, WHITE)
        for (let j = 0; j < n; j++) if ((j * 7 + i * 3 + k * 5) % 4 < 2) s.box(b, a + w * (j + .08) / n, a + w * (j + .92) / n, h0 + .05, h0 + (h1 - h0) * .74, -.085, 0, (j + k) % 3 ? '#8a8883' : '#c3ccca')
      }) }
  }
  long(nw, true); long(se, false)
  // 가운데 현관: 아래는 유리문, 위는 다리가 닿는 빈 칸
  { const a = PIERS[5] + .45, c = PIERS[6] - .45; nw.box(b, a, c, -.4, 3.5, -.1, .05, '#23282b'); for (let i = 0; i < 4; i++) nw.window(b, a + (i + .5) * (c - a) / 4, -.3, (c - a) / 4 - .2, 2.9, { frame: '#1f2426', glass: '#3a474b', rows: [.8], split: [.5], k: -.12 }); nw.box(b, a, c, 3.9, 7.4, -.1, .05, '#30373a'); for (const m of [a + 2, c - 1.6]) nw.window(b, m, 3.95, 1.9, 2.5, { frame: '#737c80', glass: '#4b5b60', split: [.5], k: -.12 }); nw.box(b, a, c, -.5, -.3, -1.6, 0, '#7f9a8f'); { const p = nw.at(c - 1.6, -1.02); no(p, G + 7.6, -nw.n[0], -nw.n[1], '#2f3a40', .5, '함박관') } }
  // 앞쪽 비탈길 난간벽
  for (const [m0, m1, h0, h1] of [[47.6, 63.8, -.1, -.1], [.2, 38.6, -.35, -.35]] as const) { nw.box(b, m0, m1, low - G, h0 + .5 * (m0 > 40 ? 1 : 0), -2.2, -1.95, WHITE); nw.box(b, m0, m1, h1 + (m0 > 40 ? .62 : .2), h1 + (m0 > 40 ? .7 : .28), -2.12, -2.02, '#9aa19f') }
  // 양 끝 발코니
  for (const [s, m0, m1] of [[sw, 1.4, 13], [ne, 3, 11]] as const) for (const h of [-.35, 3.5, 7.35, 11.2]) { s.box(b, m0, m1, h, h + .32, -2.4, 0, WHITE); if (h < 11 || s === sw) { s.box(b, m0, m1, h + .3, h + 1.3, -2.4, -2.25, TEAL); for (const m of [m0, m1 - .15]) s.box(b, m, m + .15, h + .3, h + 1.3, -2.4, 0, TEAL); s.box(b, m0 - .05, m1 + .05, h + 1.28, h + 1.38, -2.46, -2.2, WHITE) } s.window(b, (m0 + m1) / 2, h + .35, 1.8, 2.2, { frame: FRAME, glass: '#4b5b60', split: [.5] }); if (h > 11) s.box(b, m0, m1, 14.9, 15.15, -2.4, 0, WHITE) }
  // 옥상 계단실과 통신 안테나
  { const q = nw.quad(16, 28, 9.4, 20); wall([q], top - .2, top + 3.4, 'cream2'); roof([q], top + 3.4, '#cfd8d8', WHITE, .3); for (const [m, k] of [[1.4, 1], [4, 1.2], [9, 1], [13, 1.4], [1.2, 6], [47, 1], [58, 2]]) { const p = nw.at(m, k); b.box(.08, 3, .08, p[0], top + 1.5, p[1], '#aab0b2'); b.box(.32, 1.5, .16, p[0], top + 2.4, p[1], '#e4e7e6', nw.yaw + m) } }
  // 뒤쪽 큰 강의실
  const hall: Point[] = [[130.4, 58], [138.6, 73.6], [175.6, 49.6], [167, 35]], hy = Math.min(...hall.map(foot)) - 1, ht = G + 6.2; wall([hall], hy, ht, 'blank', { down: true }); roof([hall], ht, '#59655f', '#cfd4cf', .25); { const h = side(hall[1], hall[2], mid, G); for (let m = 4; m < h.long - 2; m += 5.2) h.window(b, m, 3.2, 3, 1.5, { frame: FRAME, glass: '#6b7c82', split: [.33, .67] }) }
  // 산학협력관으로 가는 쇠다리
  { const p: [Point, number][] = [[[112.6, 53.6], 3.9], [[108.8, 55.6], 2.9], [[96.6, 63.2], 2.9]], steel = '#7f8c94'
    for (let i = 0; i < 2; i++) { const [a, h0] = p[i], [c, h1] = p[i + 1], s = side(a, c, [a[0] - 5, a[1] + 9], G), slope: Point[] = [[0, h0 - .45], [s.long, h1 - .45], [s.long, h1], [0, h0]]; s.prism(b, slope, -1, 1, steel); for (const k of [-1.02, .98]) for (const o of [.55, 1.1]) s.prism(b, [[0, h0 + o], [s.long, h1 + o], [s.long, h1 + o + .05], [0, h0 + o + .05]], k, k + .05, '#b7bfc3'); for (let m = 0; m <= s.long; m += 1.3) { const y = h0 + (h1 - h0) * m / s.long; for (const k of [-1, 1]) s.box(b, m - .03, m + .03, y, y + 1.12, k - .03, k + .03, '#b7bfc3') } solids.push({ ring: s.quad(0, s.long, -1, 1), top: G + Math.min(h0, h1), bottom: G + Math.min(h0, h1) - .5 }) }
    for (const [x, z] of [[107.6, 55], [108.9, 57.1]]) { const y = foot([x, z]); b.box(.4, G + 6 - y + .5, .4, x, (G + 6 + y) / 2, z, steel, .56) } b.box(2.6, .3, .3, 108.2, G + 5.6, 56, steel, -1.02) }
  // 차세대과학관으로 건너는 지붕 있는 다리
  { const s = side([168.6, 17.4], [186, 5.4], [172, 24], G), steel = '#6f7c84'; s.box(b, 0, s.long, 3.4, 3.85, -1.3, 1.3, steel); s.box(b, 0, s.long, 6.7, 6.95, -1.6, 1.6, steel); for (let m = .2; m < s.long; m += 2.6) for (const k of [-1.25, 1.25]) s.box(b, m - .05, m + .05, 3.8, 6.8, k - .05, k + .05, steel); for (const k of [-1.25, 1.25]) for (const o of [.35, .7, 1.1]) s.box(b, 0, s.long, 3.85 + o, 3.9 + o, k - .03, k + .03, '#aeb7bb'); solids.push({ ring: s.quad(0, s.long, -1.3, 1.3), top: G + 3.85, bottom: G + 3.4 }) }
  solids.push({ ring, top }, { ring: hall, top: ht }); return { base: low, top: top + 3.4, roof: top }
}

/** 산학협력관: 모랫빛 벽에 청록 창. 0은 남쪽 마당. 5층 빈 칸이 앞마당 높이와 맞는다 */
export function coop(t: Tools): Built {
  const { b, foot, wall, roof, no, solids } = t, [W, S, T, T2, E, N] = [[69.9, 68.9], [81.3, 85.3], [88.2, 80.6], [88.9, 81.6], [101.7, 73.6], [89.2, 55.5]] as Point[], G = foot([84, 92]), mid: Point = [85.4, 70], tall = 27.4
  const main = [W, S, T, T2, E, N], sw = side(S, W, mid, G), s = side(S, T, mid, G), nw = side(N, W, mid, G), ne = side(N, E, mid, G), se = side(T2, E, mid, G), glass = '#7fb5b0', frame = '#e4e6df', sand = '#dccfba', shade = '#3a3f40'
  const win = (q: Side, m0: number, m1: number, h0: number, h1: number, split: number[] = m1 - m0 > 1.4 ? [.68] : []) => q.window(b, (m0 + m1) / 2, h0, m1 - m0, h1 - h0, { split, rows: h1 - h0 > 1.9 ? [.24] : [], frame, glass, edge: .03, shade: true })
  // 5층 서쪽 모서리는 비어 있다: 아래 덩어리, 안쪽 벽, 위 덩어리
  const low = G + 15.5, high = G + 19.9, inner = [sw.at(sw.long - .1, 7), sw.at(.6, 7), s.at(6.6, 5), T, T2, E, N, nw.at(14.4, 0), nw.at(14.4, 7)]
  wall([main], G - 1, low, 'sandwall', { down: true }); wall([inner], low, high, 'sandwall'); wall([main], high, G + tall, 'sandwall'); b.volume(main, high - .05, high, '#b9ae9c'); b.volume(main, low - .02, low + .02, '#a9a294'); roof([main], G + tall, '#e6e3da', '#e5dac8', .5)
  for (const [m0, m1] of [[-.0, 4], [9.5, 10.9], [15.4, 17.2], [18.9, sw.long]] as const) sw.box(b, m0, m1, 15.5, 19.9, 0, 1, sand); s.box(b, 0, .5, 15.5, 19.9, 0, 1, sand); s.box(b, 6.4, s.long, 15.5, 19.9, 0, 1, sand)
  for (const [q, m0, m1] of [[sw, 4, 9.5], [sw, 10.9, 15.4], [sw, 17.2, 18.9], [s, .5, 6.4]] as const) for (const h of [16, 16.3, 16.6]) q.box(b, m0, m1, h, h + .05, .1, .16, '#d7dad8')
  // 남쪽 좁은 벽
  for (const h of [3.6, 7.4, 10.9]) { win(s, .7, 2.7, h, h + 2.35); win(s, 3.5, 5.4, h, h + 2.35) } win(s, .7, 2.7, .15, 2.1); win(s, 3.5, 5.4, .15, 2.1); for (const h of [20.9, 24.3]) win(s, .3, 5.4, h, h + 2.2, [.33, .67]); { const p = s.at(3.6, -.06); no(p, G + 2.75, -s.n[0], -s.n[1], '#33507f', .62, '산학협력관') }
  // 서쪽: 키 큰 유리 두 칸, 작은 창들
  for (const [h0, h1] of [[.1, 6.2], [7.5, 14]] as const) { sw.window(b, 6.9, h0, 5.4, h1 - h0, { split: [.33, .5, .67], rows: [.25, .5, .75], frame: '#3f5f5f', glass, edge: .05 }) }
  for (const m of [11.7, 14.2, 16.6, 18.9]) for (const h of [.4, 3.8, 7.5, 11]) win(sw, m - .85, m + .85, h, h + (h < 1 ? 1.3 : 2.1), [.6]); for (const m of [5.4, 8, 10.8, 13.6]) win(sw, m - .55, m + .55, 21.4, 22.8, []); for (const m of [5, 7.8, 10.8, 13.8, 17.6]) win(sw, m - .55, m + .55, 24.7, 26.1, [])
  // 북서쪽: 남색 상자, 번호, 띠창
  nw.box(b, 3.8, 11.4, 19.4, 26.9, -1.1, .05, '#2c4270'); nw.box(b, 4.2, 11, 19.8, 26.5, -1.14, -1.05, '#1f3158'); for (const m of [5.9, 9.3]) for (const h of [20.6, 23.9]) { nw.window(b, m, h, 2.6, 2.2, { split: [.5], frame: '#dfe4e6', glass: '#8fa9b5', edge: .05, k: -1.12 }); } nw.box(b, 7.45, 7.75, 19.6, 26.8, -1.35, -1, '#2c4270'); nw.box(b, 3.8, 11.4, 22.95, 23.2, -1.35, -1, '#2c4270'); no(nw.at(1.6, -.06), G + 25.6, -nw.n[0], -nw.n[1], '#3b4e78', 1.4)
  for (const h of [20.9, 24.4]) { win(nw, 15.6, 22, h, h + 2.1, [.33, .67]); win(nw, 13, 13.8, h + .3, h + 1.6, []) } for (const [m0, m1, h] of [[8.4, 10.6, 14.8], [8.4, 10.6, 11.1], [8.4, 10.4, 7.5], [11.4, 13.4, 7.5]] as const) win(nw, m0, m1, h, h + 2.1); for (const [m, h] of [[3.2, 16.6], [6.2, 16.6], [6.6, 13]] as const) win(nw, m - .35, m + .35, h, h + .55, [])
  { const p = nw.at(19.6, -.06); no(p, G + 20.3, -nw.n[0], -nw.n[1], '#33507f', .5, '산학협력관') }
  // 북동쪽: 열린 계단 틈, 작은 네모 창
  ne.box(b, 6.1, 8.7, 6, 18.4, -.04, .05, shade); for (const h of [7.4, 11, 14.6]) { ne.box(b, 6.1, 8.7, h - .25, h, -.2, .05, sand); for (const o of [.5, 1]) ne.box(b, 6.1, 8.7, h + o, h + o + .05, -.18, -.12, '#d7dad8') }
  for (const h of [21.7, 25]) win(ne, 11, 14.6, h, h + 1.4, [.5]); for (const h of [19.8, 23.4]) win(ne, 5.2, 7.4, h, h + 2.1); win(ne, 11, 13.4, 11, 13); win(ne, 11, 13.4, 7.4, 9.4); for (const h of [8.2, 11.9, 15.6, 20.6, 23.6]) for (const m of [2, 4.4]) if (h < 16 || m < 3) win(ne, m - .33, m + .33, h, h + .6, [])
  for (const h of [7.4, 11, 20.9, 24.3]) for (const m of [3, 6.4, 10]) win(se, m, m + 2.1, h, h + 2.1)
  // 옥상: 승강기 탑, 서쪽 끝은 한 단 높다
  { const q = ne.quad(3.4, 14.4, 2.4, 9); wall([q], G + tall, G + 32.4, 'sandwall'); roof([q], G + 32.4, '#d8b98f', '#dcb78a', .3); b.volume(q.map(([x, z]): Point => [95.4 + (x - 95.4) * .995, 62 + (z - 62) * .995]), G + 28.6, G + 32.3, '#dcb78a'); const r = nw.quad(14.6, nw.long, 0, 3); wall([r], G + tall, G + 29.2, 'sandwall'); roof([r], G + 29.2, '#e6e3da', '#e5dac8', .1) }
  // 유리 이음 칸
  const [a1, a2, a3, a4] = [[90.4, 84.6], [97, 96.2], [115.2, 83.6], [109.2, 73.3]] as Point[], link: Point[] = [[88.6, 81.2], [90.9, 84.9], [109, 73.6], [101.4, 73.2]]; b.volume(link, G + 2.8, G + 12.8, glass); b.volume(link, G + 12.8, G + 13.1, sand); { const g = side([88.6, 81.2], [90.9, 84.9], [100, 78], G); for (let i = 0; i <= 4; i++) g.box(b, i * g.long / 4 - .04, i * g.long / 4 + .04, 0, 12.8, -.08, .02, frame); for (let h = 2.8; h < 12.9; h += 1.65) g.box(b, 0, g.long, h, h + .07, -.08, .02, frame); g.box(b, .2, g.long - .2, 0, 2.8, .8, .9, '#2c3a3c') } solids.push({ ring: link, top: G + 13 })
  // 옆 덩어리: 남동쪽 모서리를 파내고 둥근 유리를 끼웠다
  const an = [a1, a2, a3, a4], c: Point = [101, 86], p = side(a1, a2, c, G), q = side(a2, a3, c, G), cutTop = G + 10.4, cut = [a1, p.at(7), p.at(7, 6.2), q.at(6.3, 0), a3, a4]
  wall([cut], G - 1, cutTop, 'sandwall', { down: true }); wall([an], cutTop, G + 20.2, 'sandwall'); b.volume(an, cutTop - .1, cutTop, '#c9bda8'); roof([an], G + 20.2, '#e6e3da', '#e5dac8', .4); p.box(b, 12.3, p.long, -1, 10.4, 0, .9, sand)
  { const o = p.at(7, 6.2), r0 = p.at(7, .4), r1 = q.at(6.2, .4), arc: Point[] = [o, r0]; for (let i = 1; i < 10; i++) { const f = i / 10, k = p.at(7 + 5.2 * Math.sin(f * Math.PI / 2), .4 + 5.4 * (1 - Math.cos(f * Math.PI / 2))); arc.push(k) } arc.push(r1); b.volume(arc, G + 3, G + 9.9, glass); b.volume(arc, G + 2.75, G + 3, '#cfc6b4'); for (let i = 1; i < arc.length; i++) { const [a, d] = [arc[i], arc[(i + 1) % arc.length]]; b.box(.09, 6.9, .09, a[0], G + 6.45, a[1], '#dfe4e0'); if (i < arc.length - 1) for (const h of [3.05, 5.2, 6.6, 8.2, 9.85]) b.box(Math.hypot(d[0] - a[0], d[1] - a[1]), .08, .1, (a[0] + d[0]) / 2, G + h, (a[1] + d[1]) / 2, '#dfe4e0', -Math.atan2(d[1] - a[1], d[0] - a[0])) } }
  for (const h of [4.1, 7.9, 11.8, 15.8]) { win(p, 4.1, 6.7, h, h + 2.35); if (h > 11) for (const [m0, m1] of [[7.3, 9.9], [10.5, 13]]) win(p, m0, m1, h, h + 2.35); for (const [m0, m1] of [[1.2, 3.5], [4.3, 6.6], [7.4, 9.7], [10.6, 12.9], [15.6, 18.1], [18.9, 21.2]]) if (h > 11 || m0 > 7) win(q, m0, m1, h, h + 2.35) } for (const h of [4.6, 8.4]) win(p, 2.4, 3.1, h, h + 2, []); for (const m of [8.4, 11.6, 16.8, 20]) win(q, m - 1, m + 1, .9, 2.6); win(p, 4.2, 6.6, .1, 2.2); q.box(b, 7, q.long, 0, .8, -.12, .05, '#3c5f9b')
  { const e = side(a3, a4, c, G); for (const h of [4.1, 7.9, 11.8, 15.8]) for (const m of [2, 5.4, 8.6]) win(e, m, m + 1.9, h, h + 2.2) }
  solids.push({ ring: main, top: low }, { ring: inner, top: high }, { ring: main, top: G + tall, bottom: high }, { ring: cut, top: cutTop }, { ring: an, top: G + 20.2, bottom: cutTop }); return { base: G - 1, top: G + 32.4, roof: G + tall }
}


const bay = (i: number): Point => [80.6 + i * 2.05, 91.4 + i * 2.3]
/** 산학협력관 앞 벽돌길, 소나무 화단, 주차 칸 */
export const coopYard: Partial<Yard> = {
  floors: [{ ring: [[64, 90], [66, 84], [72, 80], [81, 86], [90, 83], [97.4, 97.4], [116, 84.6], [118, 87.4], [102, 99.4], [106, 108], [112, 117], [104, 121], [98, 110], [88, 96], [82, 90], [74, 93]], look: 'brick' }],
  lines: [...Array.from({ length: 7 }, (_, i) => { const p = bay(i); return line([p, [p[0] - 4.2, p[1] + 2.9]], .13) }), ...Array.from({ length: 3 }, (_, i) => { const p = bay(i + .5); return line([[p[0] - .6, p[1] + .5], [p[0] - 3.8, p[1] + 2.7]], 2.2, '#4b86c2') }), ...Array.from({ length: 3 }, (_, i) => { const p = bay(i + 3.5); return line([[p[0] - .6, p[1] + .5], [p[0] - 3.8, p[1] + 2.7]], 2.2, '#3f8f6d') })],
  clear: [[[62, 92], [68, 66], [92, 50], [108, 62], [122, 82], [150, 90], [172, 92], [172, 102], [120, 113], [104, 124], [80, 92]], [[108, 44], [162, 8], [178, 30], [178, 52], [138, 78], [120, 68]]],
  trees: [...row([84.4, 92.4], [98, 109], 5, 6, .55), ...row([106, 108], [113, 113.6], 2, 6, .6), ...row([120, 111], [168, 102.6], 7, 1, .85), ...grove([[124, 70], [134, 80], [170, 60], [172, 82], [140, 92], [122, 82]], 6, [1, 0, 0, 3], 1), [104, 66, 5, .5], [92, 50.4, 4, 1.1], [98, 46, 4, 1.4], [89, 46.4, 4, 1.5], [84.6, 50, 5, .6], [76, 60, 5, .7], [66, 76, 0, .6]],
  hedges: [{ line: [[88, 96.6], [99, 110]], size: .45 }],
  build: k => { for (const [x, z] of [[118, 98.6], [124, 95]]) k.bench(x, z, .6, '#a9764f') },
}

/** 함박관 앞: 벽돌길 두 갈래와 그 사이 향나무 잔디밭 */
export const hambakYard: Partial<Yard> = {
  floors: [{ ring: [[88, 15.4], [94, 11.6], [98, 17], [109, 34], [150, 7.6], [148.4, -1], [139, -18], [145, -21], [154, -5], [159.6, 3.6], [165, 12], [160, 9.4], [108, 45], [105.6, 47], [100.6, 42], [92, 28]], look: 'brick' }, { ring: [[92, 14.6], [94.4, 13.2], [104.6, 29.4], [102.2, 31]], look: 'pink' }],
  lines: [...Array.from({ length: 8 }, (_, i): Point[] => { const x = 112 + i * 5.2, z = 38.8 - i * 3.6; return [[x, z], [x + .9, z - 2.4], [x + 4.6, z - 4.8]] }).map(p => line(p, .14)), line([[90.4, 25.4], [94.6, 22.8]], .14)],
  clear: [[[74, 14], [94, 8], [122, -14], [140, -24], [150, -24], [170, 10], [108, 50], [84, 40]]],
  trees: [...grove([[75, 27], [89, 18.6], [97, 33], [92, 38], [80, 34]], 5.2, [3, 3, 3], 1.05), [109, 27, 5, .95], [114.6, 23.8, 5, .8], [120, 20.4, 5, .8], [126.6, 15.6, 6, .8], [107, 20, 0, .9], [111, 14, 0, .95], [104, 13.6, 1, .85], [117, 10.4, 0, 1], [110, 4, 1, .9], [119, 1, 0, .85], [124, 8, 3, .9], [139.6, 7.4, 5, 1.05], [146, 3.2, 5, .95], [138.6, -2.4, 5, .9], [134.6, -9, 5, .8], [142.6, -4.6, 4, 1], [147.4, 1.4, 4, 1.2], [100.6, 45.4, 4, 1.6], [96, 42, 4, 1.3], [160, -8, 0, .9], [165, 0, 0, .9], [156, -14, 0, .8], [168, -14, 3, 1], [174, -6, 0, .9]],
  hedges: [{ line: [[144, -8.6], [147, -2.6], [149.6, 4.4]], size: .55 }, { line: [[148, -17], [156, -4], [161, 3]], size: .8 }],
  build: k => { k.wall([[157, -3.4], [160.6, 3], [167.6, 13.6]], .7, '#e9e8e1', { cap: '#f0efe9', thick: .3 }); k.wall([[101.6, 43], [105.4, 48], [108.6, 52]], .9, '#eceae3', { cap: '#f3f2ec', thick: .3 }); for (const [x, z] of [[149.4, 6.6], [104.6, 33.4]]) k.globe(x, z); for (const [a, c] of [[[90, 18], [101, 35]], [[95.6, 14.6], [108, 33]]] as [Point, Point][]) k.strip([a, c], .22, '#7f7468') },
}
