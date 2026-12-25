import type { Point } from '../campus'
import type { Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { curb } from './curb'
import { grove, kerb, line, row, type Line } from './draw'
import { nearby } from './near'
import { boxed, globes } from './topiary'
import { side, type Side } from './side'

const TEAL = '#9fc2b4', GROUT = '#7fa094', WHITE = '#eeefe9', FRAME = '#4b5358'
const PIERS = [.4, 8.9, 16.6, 24.2, 31.4, 39.2, 47.1, 55.2, 63.7]
/** 함박관: 흰 벽에 층마다 내민 처마, 넓은 창, 창 밑 민트색 타일. 0은 앞길 가운데 */
export function hambak(t: Tools): Built {
  const { b, foot, wall, roof, no, solids } = t, [A, B, C, D] = [[108.4, 44.8], [121, 64], [174, 28.6], [161, 9]] as Point[], mid: Point = [141, 36], G = foot([126, 24]), top = G + 17.9, ring = [A, B, C, D]
  const nw = side(A, D, mid, G), sw = side(A, B, mid, G), se = side(B, C, mid, G), ne = side(D, C, mid, G), low = Math.min(...ring.map(foot)) - 1
  const { fine, close } = nearby(t.group, mid, G + 8)
  /** 민트색 타일 줄눈. 가까이서만 보인다 */
  const tiles = (s: Side, m0: number, m1: number, h0: number, h1: number, k: number) => { for (let h = h0 + .2; h < h1 - .05; h += .2) s.box(fine, m0, m1, h, h + .014, k - .008, k + .01, GROUT); for (let m = m0 + .4; m < m1 - .1; m += .4) s.box(fine, m, m + .014, h0, h1, k - .008, k + .01, GROUT) }
  wall([ring], low, G - .2, 'solid', { down: true }); const e0 = PIERS[5] + .45, e1 = PIERS[6] - .45, DEEP = 4.2, open = [A, nw.at(e0), nw.at(e0, DEEP), nw.at(e1, DEEP), nw.at(e1), D, C, B], porch = nw.quad(e0, e1, 0, DEEP), step = Math.max(-.3, ...[-1.4, .2, 2, DEEP].flatMap(k => [e0, (e0 + e1) / 2, e1].map(m => foot(nw.at(m, k)) - G))) + .03
  wall([open], G - .3, G + 7.95, 'blank'); wall([ring], G + 7.95, G + 17.2, 'blank'); b.volume(porch, low, G + step, '#9ba69c'); b.volume(porch, G + 3.3, G + 3.86, '#d9dad3'); b.volume(porch, G + 7.7, G + 7.96, '#d3d4cd'); roof([ring], top, '#8fc09a', WHITE, .35)
  const rows: [number, number][] = [[.95, 3.1], [5.2, 7.3], [9.35, 11.4], [13.45, 15.6]]
  const LEDGE = [3.75, 7.95, 12.05], long = (s: Side, front: boolean) => {
    for (const h of LEDGE) s.box(b, -.1, s.long + .1, h - .08, h + .36, -1.25, .05, WHITE); s.box(b, -.4, s.long + .4, 17.1, 17.9, -1.25, .2, WHITE); s.box(b, -.4, s.long + .4, 17.86, 17.98, -1.3, -.9, '#dfe1da')
    for (const m of PIERS) { s.box(b, m - .42, m + .42, low - G, 17.2, -.42, .05, WHITE) } for (let i = 1; i < 8; i++) s.box(b, PIERS[i] + .46, PIERS[i] + .56, 0, 17.1, -.5, -.34, '#d9dbd4')
    if (front) s.box(b, 0, s.long, low - G, -.3, -.75, .05, WHITE)
    for (let i = 0; i < 8; i++) { const a = PIERS[i] + .45, c = PIERS[i + 1] - .45, w = c - a, m = (a + c) / 2
      rows.forEach(([h0, h1], k) => {
        if (front && i === 5 && k < 2) return
        s.box(b, a, c, k ? h0 - 1.05 : -.35, h0 - .02, -.16, .05, TEAL); if (front) tiles(s, a, c, k ? h0 - 1.05 : -.35, h0 - .06, -.16); s.box(b, a, c, h0 - .06, h0, -.24, .05, '#d5d8d0'); const n = Math.round(w / .78)
        s.window(b, m, h0, w, h1 - h0, { frame: FRAME, glass: '#9fb0b3', edge: 0, split: Array.from({ length: n - 1 }, (_, j) => (j + 1) / n), rows: [.76] }); s.box(b, a, c, h1, k < 3 ? LEDGE[k] : 17.1, -.12, .05, WHITE)
        for (let j = 0; j < n; j++) if ((j * 7 + i * 3 + k * 5) % 4 < 2) s.box(b, a + w * (j + .08) / n, a + w * (j + .92) / n, h0 + .05, h0 + (h1 - h0) * .74, -.085, 0, (j + k) % 3 ? '#8a8883' : '#c3ccca')
      }) }
  }
  long(nw, true); long(se, false)
  // 가운데 현관: 아래는 유리문, 위는 다리가 닿는 빈 칸
  { const a = PIERS[5] + .45, c = PIERS[6] - .45; nw.box(b, a, c, -.4, 3.3, DEEP - .06, DEEP, '#23282b'); nw.box(b, a, c, 2.75, 3.3, -.3, .1, WHITE); for (let i = 0; i < 4; i++) nw.window(b, a + (i + .5) * (c - a) / 4, step, (c - a) / 4 - .2, 2.6, { frame: '#1f2426', glass: '#3a474b', rows: [.8], split: [.5], k: DEEP - .12 }); nw.box(b, a, c, 3.86, 7.7, DEEP - .06, DEEP, '#3a4144'); for (const m of [a + 2, c - 1.6]) nw.window(b, m, 3.95, 1.9, 2.5, { frame: '#737c80', glass: '#4b5b60', split: [.5], k: DEEP - .12 }); nw.box(b, a, c, step - .4, step, -2.1, 0, '#9ba69c'); for (const [m0, m1] of [[38.6, a + 1.7], [c - 1.7, 47.6]]) nw.box(b, m0, m1, low - G, .55, -2.2, -1.95, WHITE); nw.box(b, a, c, 4.95, 5.02, -.34, -.28, '#8d9599'); nw.box(b, a, c, 4.45, 4.5, -.34, -.28, '#8d9599'); for (const m of [38.75, 46.65]) { nw.box(b, m, m + .85, 4.3, 5.75, -.85, -.42, '#d5d7d1'); for (const h of [4.42, 5.08]) nw.box(fine, m + .1, m + .68, h, h + .56, -.87, -.84, '#7f8583') } { const p = nw.at(c - 1.6, -1.3); no(p, G + 8.1, -nw.n[0], -nw.n[1], '#2f3a40', .5, '함박관') } }
  // 앞쪽 비탈길 난간벽
  for (const [m0, m1, h0, h1] of [[47.6, 63.8, -.1, -.1], [.2, 38.6, .12, .12]] as const) { nw.box(b, m0, m1, low - G, h0 + .5 * (m0 > 40 ? 1 : 0), -2.2, -1.95, WHITE); nw.box(b, m0, m1, h1 + (m0 > 40 ? .62 : .2), h1 + (m0 > 40 ? .7 : .28), -2.12, -2.02, '#9aa19f') }
  // 양 끝 벽: 층마다 민트 타일 판, 가운데 발코니, 맨 위는 짧은 지붕
  for (const [s, m0, m1] of [[sw, 5.6, 12.6], [ne, 3, 11]] as const) {
    s.box(b, -.2, s.long + .2, 16.5, 17.9, -.35, .05, WHITE); for (const m of [.45, s.long - .45]) s.box(b, m - .45, m + .45, low - G, 17.2, -.3, .05, WHITE)
    for (const [h0, h1] of [[.35, 3.35], [4.15, 7.55], [8.35, 11.65], [12.45, 16.5]]) s.box(b, .9, s.long - .9, h0, h1, -.12, .05, TEAL); for (const h of [-.35, ...LEDGE]) s.box(b, .9, s.long - .9, h - .4, h + .4, -.28, .05, WHITE)
    for (const h of [-.35, ...LEDGE]) { s.box(b, m0, m1, h, h + .32, -2.4, 0, WHITE); s.box(b, m0, m1, h + .3, h + 1.3, -2.4, -2.25, TEAL); for (const m of [m0, m1 - .15]) s.box(b, m, m + .15, h + .3, h + 1.3, -2.4, 0, TEAL); s.box(b, m0 - .05, m1 + .05, h + 1.28, h + 1.38, -2.46, -2.2, WHITE); s.window(b, (m0 + m1) / 2 + .6, h + .35, 2, 2.2, { frame: FRAME, glass: '#4b5b60', split: [.5], k: -.12 }) } s.box(b, m0 - .4, m1 + .4, 15.7, 16.9, -2.6, 0, WHITE)
  }
  no(sw.at(.5, -.34), G + 16.4, -sw.n[0], -sw.n[1], '#33507f', 1.7, '9')
  // 옥상 계단실과 통신 안테나
  { const q: Point[] = [[124.4, 42.4], [132.6, 37], [140.4, 49], [132.2, 54.4]]; wall([q], top - .2, top + 2.9, 'mintbox'); roof([q], top + 2.9, '#c9ccc6', WHITE, .5); const d = side(q[0], q[3], [132, 46], top); for (const m of [3.4, 5.2]) { d.box(b, m, m + .9, 0, 3.9, -1, -.3, '#aeb4b4'); d.box(b, m, m + .9, 3.2, 3.9, -.6, 2.4, '#aeb4b4') } d.box(b, 6.4, 13, 0, .5, -1.6, -.8, '#9fa7a6'); d.box(b, 8, 9, 0, 2.1, -.06, .02, '#e8ebe8')
    { const [p, c] = [nw.at(18, 13), nw.at(46, 13)], e = side(p, c, mid, top); e.box(b, 14, e.long, .15, .55, -.25, .25, '#b9c0bf') }
    for (const [m, k] of [[1.4, 1], [4, 1.2], [9, 1], [13, 1.4], [1.2, 6], [1.4, 9], [1.6, 13], [1.4, 16], [47, 1], [58, 2]]) { const p = nw.at(m, k); b.box(.08, 3, .08, p[0], top + 1.5, p[1], '#aab0b2'); b.box(.32, 1.5, .16, p[0], top + 2.4, p[1], '#e4e7e6', nw.yaw + m) } }
  // 뒤쪽 큰 강의실
  const hall: Point[] = [[130.4, 58], [138.6, 73.6], [175.6, 49.6], [167, 35]], hy = Math.min(...hall.map(foot)) - 1, ht = G + 6.2; wall([hall], hy, ht, 'blank', { down: true }); roof([[[128.6, 58.6], [138, 75.8], [178, 50.2], [167.6, 33.6]]], ht + .5, '#5c6f66', '#8b9391', .5); { const h = side(hall[1], hall[2], mid, G); for (let m = 4; m < h.long - 2; m += 5.2) h.window(b, m, 3.2, 3, 1.5, { frame: FRAME, glass: '#6b7c82', split: [.33, .67] }) }
  // 산학협력관으로 가는 쇠다리
  { const p: [Point, number][] = [[[112.6, 53.6], 4.1], [[108.8, 55.6], 2.9], [[95.3, 64.1], 2.9]], steel = '#7f8c94'
    for (let i = 0; i < 2; i++) { const [a, h0] = p[i], [c, h1] = p[i + 1], s = side(a, c, [a[0] - 5, a[1] + 9], G), slope: Point[] = [[0, h0 - .45], [s.long, h1 - .45], [s.long, h1], [0, h0]]; s.prism(b, slope, -1, 1, steel); for (const k of [-1.02, .98]) for (const o of [.55, 1.1]) s.prism(b, [[0, h0 + o], [s.long, h1 + o], [s.long, h1 + o + .05], [0, h0 + o + .05]], k, k + .05, '#b7bfc3'); for (let m = 0; m <= s.long; m += 1.3) { const y = h0 + (h1 - h0) * m / s.long; for (const k of [-1, 1]) s.box(b, m - .03, m + .03, y, y + 1.12, k - .03, k + .03, '#b7bfc3') } solids.push({ ring: s.quad(0, s.long, -1, 1), top: G + Math.min(h0, h1), bottom: G + Math.min(h0, h1) - .5 }) }
    for (const [x, z] of [[107.6, 55], [108.9, 57.1]]) { const y = foot([x, z]); b.box(.4, G + 6 - y + .5, .4, x, (G + 6 + y) / 2, z, steel, .56) } b.box(2.6, .3, .3, 108.2, G + 5.6, 56, steel, -1.02) }
  // 차세대과학관으로 건너는 지붕 있는 다리
  { const s = side([168.6, 17.4], [186, 5.4], [172, 24], G), steel = '#6f7c84'; s.box(b, 0, s.long, 3.4, 3.85, -1.3, 1.3, steel); s.box(b, 0, s.long, 6.7, 6.95, -1.6, 1.6, steel); for (let m = .2; m < s.long; m += 2.6) for (const k of [-1.25, 1.25]) s.box(b, m - .05, m + .05, 3.8, 6.8, k - .05, k + .05, steel); for (const k of [-1.25, 1.25]) for (const o of [.35, .7, 1.1]) s.box(b, 0, s.long, 3.85 + o, 3.9 + o, k - .03, k + .03, '#aeb7bb'); solids.push({ ring: s.quad(0, s.long, -1.3, 1.3), top: G + 3.85, bottom: G + 3.4 }) }
  close(); solids.push({ ring: open, top: G + 7.95 }, { ring, top, bottom: G + 7.95 }, { ring: porch, top: G + step }, { ring: porch, top: G + 3.86, bottom: G + 3.3 }, { ring: hall, top: ht }); return { base: low, top: top + 3.4, roof: top }
}

/** 산학협력관: 모랫빛 벽에 청록 창. 0은 남쪽 마당. 5층 빈 칸이 앞마당 높이와 맞는다 */
export function coop(t: Tools): Built {
  const { b, foot, wall, roof, no, solids } = t, [W, S, T, T2, E, N] = [[69.9, 68.9], [81.3, 85.3], [88.2, 80.6], [88.9, 81.6], [101.7, 73.6], [89.2, 55.5]] as Point[], G = foot([84, 92]), mid: Point = [85.4, 70], tall = 28.6
  // 북서쪽 벽은 W 모서리 8m만 1.2m 물러나 있다
  const base = side(N, W, mid, G), N1 = base.at(0, -1.2), P1 = base.at(15.3, -1.2), P2 = base.at(15.3, 0), main = [W, S, T, T2, E, N1, P1, P2], sw = side(W, S, mid, G), s = side(S, T, mid, G), nw = side(N1, P1, mid, G), ne = side(N, E, mid, G), se = side(T2, E, mid, G), glass = '#7fb5b0', frame = '#e4e6df', sand = '#d9cebc'
  const win = (q: Side, m0: number, m1: number, h0: number, h1: number, split: number[] = m1 - m0 > 1.4 ? [.68] : []) => q.window(b, (m0 + m1) / 2, h0, m1 - m0, h1 - h0, { split, rows: h1 - h0 > 1.9 ? [.24] : [], frame, glass, edge: .03, shade: true })
  // 5층 서쪽은 비어 있다. 바닥은 앞마당 다리보다 1.8m 낮고 계단으로 내려온다
  const low = G + 12.7, high = G + 19, deck = 14.52, inner = [sw.at(5.9, 9), sw.at(5.9, 6.4), s.at(6.4), T, T2, E, N1, P1, P2, sw.at(.6, 8.3)]
  wall([main], G - 1, low, 'sandwall', { down: true }); wall([inner], low, high, 'sandwall'); wall([main], high, G + tall, 'sandwall'); b.volume(main, high - .05, high, '#a89e8d'); b.volume(main, low - .02, low + .02, '#a9a294'); roof([main], G + tall, '#eceae5', '#c4bbab', .5)
  // 빈 칸의 기둥과 난간
  for (const [m0, m1] of [[0, .95], [5.85, 6.6], [11.6, 12.4], [sw.long - .9, sw.long]]) sw.box(b, m0, m1, 12.7, 19, 0, .9, sand); for (const h of [13, 13.3, 13.6]) s.box(b, .9, 6.4, h, h + .05, .1, .16, '#d7dad8'); for (const h of [13, 13.3, 13.6]) for (const [m0, m1] of [[2.6, 5.85], [6.6, 11.6], [12.4, sw.long - .9]]) sw.box(b, m0, m1, h, h + .05, .1, .16, '#d7dad8')
  sw.box(b, .5, 5.9, 12.7, 14.4, 5, 5.2, sand); for (const m of [2.8, 5.1]) sw.box(b, m - .45, m + .45, 12.75, 14.3, 4.92, 5.1, '#4b5358'); sw.box(b, -.1, 6.1, deck - .3, deck, 4.5, 9, '#c9c5bb'); solids.push({ ring: sw.quad(-.1, 6.1, 4.5, 9), top: G + deck, bottom: G + 12.8 })
  for (let i = 0; i < 9; i++) { const h = deck - .2 * (i + 1); sw.box(b, 6.1 + i * .45, 6.56 + i * .45, h - .25, h, 4.5, 6.3, '#bdb6a8'); solids.push({ ring: sw.quad(6.1 + i * .45, 6.56 + i * .45, 4.5, 6.3), top: G + h, bottom: G + h - .4 }) } for (const o of [.35, .7, 1.05]) { sw.box(b, 0, 6.1, deck + o, deck + o + .05, 4.5, 4.56, '#c3c9c8'); sw.prism(b, [[6.1, deck + o], [10.2, 12.7 + o], [10.2, 12.76 + o], [6.1, deck + o + .06]], 4.5, 4.56, '#c3c9c8') }
  sw.window(b, 14.6, 12.8, 4.4, 5.9, { split: [.2, .4, .6, .8], rows: [.33, .66], frame: '#3f4a4b', glass: '#8fa8a6', k: 6.36 }); sw.window(b, 9.2, 12.8, 4.6, 5.9, { split: [.25, .5, .75], rows: [.4], frame: '#3f4a4b', glass: '#6d8c8b', k: 6.36 })
  // 남쪽 좁은 벽
  for (const h of [3, 6.2, 9.4]) { win(s, .7, 2.7, h, h + 2.1); win(s, 3.5, 5.4, h, h + 2.1) } win(s, .7, 2.7, .15, 2); win(s, 3.5, 5.4, .15, 2); for (const h of [21.2, 24.6]) win(s, .3, 5.4, h, h + 1.9, [.33, .67]); { const p = s.at(3.6, -.06); no(p, G + 2.4, -s.n[0], -s.n[1], '#33507f', .5, '산학협력관') }
  // 서쪽: 작은 창 네 줄, 두 층을 잇는 큰 유리, 위 두 층은 네모 창. 양 끝에 가는 홈
  for (const [h0, h1] of [[-.4, 5.1], [5.6, 11.2]] as const) sw.window(b, 15.3, h0, 5.2, h1 - h0, { split: [.33, .5], rows: [.18, .42, .62, .8], frame: '#4d6f6e', glass, edge: .05, shade: true })
  for (const m of [2.35, 5.1, 7.95, 10.85]) for (const [h0, h1] of [[.05, 1.4], [2.55, 4.6], [5.85, 7.9], [9.15, 11.2]]) win(sw, m - 1.05, m + 1.05, h0, h1, [.68]); for (const [m, w] of [[1.3, 4.9]]) for (const h of [1.5, 4.7, 8]) sw.box(b, m - .3, w - 1.4, h, h + 1, -.015, .02, '#d8cebd')
  for (const m of [4.1, 8.45, 10.6, 12.75, 14.95]) for (const h of [21.15, 24.6]) win(sw, m - .7, m + .7, h, h + 1.45, []); for (const m of [.42, sw.long - .42]) sw.box(b, m - .13, m + .13, 0, 27.4, -.012, .05, '#6f675b')
  // 북서쪽(탐방 영상에서 잼): 남색 창틀 네 칸(새로 칠함), 번호, 물러난 자리의 띠창 두 줄, 서쪽 끝에 선 벽
  { const tan = '#d9cebc', navy = '#26395c', pane = '#5f8f98'; nw.box(b, 0, 15.3, tall, 29.6, 0, .5, tan); nw.box(b, 14.8, 15.3, tall, 29.6, 0, 4, tan); nw.box(b, 0, .5, tall, 29.6, 0, 3, tan)
    for (const [m0, m1, h0, h1] of [[2.6, 10.8, 19.2, 19.5], [2.6, 10.8, 23.8, 24.05], [2.6, 10.8, 28.1, 28.4], [2.6, 2.9, 19.2, 28.4], [6.5, 6.8, 19.2, 28.4], [10.5, 10.8, 19.2, 28.4]]) nw.box(b, m0, m1, h0, h1, -.95, .02, navy); for (const [m0, m1] of [[2.9, 6.5], [6.8, 10.5]]) for (const h of [19.5, 24.05]) { nw.box(b, m0, m1, h, h + (h > 20 ? 4.05 : 4.3), -.03, .02, '#33486c'); nw.window(b, (m0 + m1) / 2, h + .12, m1 - m0 - .5, 2.45, { split: [.12, .88], rows: [.2], frame: '#c3cdc8', glass: pane, edge: .05, k: -.05 }) }
    nw.box(b, 9.4, 10.2, 19.6, 20.3, -.5, -.1, '#dfe2e0'); no(nw.at(1.3, -.06), G + 27.7, -nw.n[0], -nw.n[1], '#3b4678', 1.5)
    for (const [h0, h1] of [[20.7, 22.6], [25.1, 26.9]]) win(nw, 12.9, 13.5, h0, h1, []); for (const [m0, m1, h0, h1] of [[7.2, 9.6, 14, 16.8], [7.2, 9.6, 9.4, 12.2], [7.2, 9.6, 5.4, 7.6], [10.6, 12.8, 5.4, 7.6]]) win(nw, m0, m1, h0, h1, [.68]); win(nw, 4, 5.4, 15.5, 16.1, [])
    for (const h of [19.7, 23.7]) base.window(b, 18.95, h, 6.9, 2.8, { split: [.08, .35, .62, .89], rows: [.25], frame: '#c3cdc8', glass, edge: .05, shade: true })
    base.box(b, 15.3, 22.6, 18.2, 18.5, -1.6, 0, '#cfc6b2'); base.box(b, 22.6, 23.75, -1, 30, -1.2, .8, tan); solids.push({ ring: base.quad(22.6, 23.75, -1.2, .8), top: G + 30 }); for (const h of [.35, .8]) base.box(b, 15.3, 22.6, tall + h, tall + h + .05, .1, .15, '#aeb4b2')
    const p = base.at(19.2, -.06); no(p, G + 19.05, -base.n[0], -base.n[1], '#3b4678', .62, '산학협력관') }
  // 북동쪽: 열린 계단 틈, 작은 네모 창
  ne.box(b, 9.2, 12, 5.4, 17.9, -.04, .05, '#4d4f4c'); ne.box(b, 9.2, 9.7, 5.4, 17.9, -.06, .05, '#77756c'); for (const h of [7.4, 11, 14.52]) { ne.box(b, 9.1, 12.1, h - .3, h, -.45, .05, sand); for (const o of [.35, .7, 1.05]) if (h < 14) ne.box(b, 9.2, 12, h + o, h + o + .05, -.4, -.34, '#d7dad8') } ne.box(b, 10.2, 11.2, 14.52, 16.7, -.08, .02, '#8d9694'); ne.box(b, 9, 12.2, 17.9, 18.15, -.1, .05, sand)
  for (const h of [21.7, 25]) win(ne, 14.6, 18.2, h, h + 1.4, [.5]); for (const h of [19.8, 23.4]) win(ne, 10.4, 12.4, h, h + 2.1); for (const h of [8.2, 11.9, 15.6, 20.6, 23.6]) for (const m of [2, 4.6, 7.2, 14.4]) if (h < 16 || m < 3) win(ne, m - .33, m + .33, h, h + .6, [])
  for (const h of [7.4, 11, 20.9, 24.3]) for (const m of [3, 6.4, 10]) win(se, m, m + 2.1, h, h + 2.1)
  // 옥상: 승강기 탑, 서쪽 끝은 한 단 높다
  { const tone = '#d8d3c8', lo = sw.quad(7.7, 11.4, 11, 18.6), hi = sw.quad(11.4, 17.9, 11, 18.6); wall([lo], G + tall - .3, G + 32.6, 'sandwall'); roof([lo], G + 32.4, tone, sand, .15); wall([hi], G + tall - .3, G + 35, 'sandwall'); roof([hi], G + 35, tone, sand, .2); const f = side(sw.at(7.7, 11), sw.at(17.9, 11), mid, G + tall); f.box(b, 6, 7.1, 0, 2.2, -.05, .02, '#eef0ec'); for (const m of [4, 8.4]) f.box(b, m, m + .6, .5, 2.4, -.05, .02, '#6b655a'); for (const [m, k] of [[.8, 2], [2, 2], [2, 4], [1, 4.4], [2.8, 5.4], [1, 6.4]]) f.box(b, m - .5, m + .5, 3.8, 5, k - .4, k + .4, '#9fa6a6'); for (const m of [5, 6.2, 7.6, 9]) { const p = f.at(m, 3); b.box(.07, 3.4, .07, p[0], G + 36.7, p[1], '#aab0b2') } solids.push({ ring: [...lo], top: G + 32.6 }, { ring: [...hi], top: G + 35 }) }
  // 유리 이음 칸
  const [a1, a2, a3, a4] = [[90.4, 84.6], [97, 96.2], [115.2, 83.6], [109.2, 73.3]] as Point[], link: Point[] = [[88.6, 81.2], [90.9, 84.9], [109, 73.6], [101.4, 73.2]]; b.volume(link, G + 2.8, G + 10.6, glass); b.volume(link, G + 10.6, G + 10.9, sand); { const g = side([88.6, 81.2], [90.9, 84.9], [100, 78], G); for (let i = 0; i <= 4; i++) g.box(b, i * g.long / 4 - .04, i * g.long / 4 + .04, 0, 10.6, -.08, .02, frame); for (let h = 2.8; h < 10.7; h += 1.56) g.box(b, 0, g.long, h, h + .07, -.08, .02, frame); g.box(b, .2, g.long - .2, 0, 2.8, .8, .9, '#2c3a3c') } solids.push({ ring: link, top: G + 10.9 })
  // 옆 덩어리: 남동쪽 모서리를 파내고 둥근 유리를 끼웠다
  const an = [a1, a2, a3, a4], c: Point = [101, 86], p = side(a1, a2, c, G), q = side(a2, a3, c, G), cutTop = G + 8.9, cut = [a1, p.at(7), p.at(7, 6.2), q.at(6.3, 0), a3, a4]
  wall([cut], G - 1, cutTop, 'sandwall', { down: true }); wall([an], cutTop, G + 18, 'sandwall'); b.volume(an, cutTop - .1, cutTop, '#c9bda8'); roof([an], G + 18, '#d3cbbd', '#c4bbab', .4); p.box(b, 12, p.long, -1, 8.9, 0, .9, sand)
  { const o = p.at(7, 6.2), r0 = p.at(7, .4), r1 = q.at(6.2, .4), arc: Point[] = [o, r0]; for (let i = 1; i < 10; i++) { const f = i / 10, k = p.at(7 + 5.2 * Math.sin(f * Math.PI / 2), .4 + 5.4 * (1 - Math.cos(f * Math.PI / 2))); arc.push(k) } arc.push(r1); b.volume(arc, G + 2.5, G + 8.7, '#4f7377'); b.volume(arc, G + 2.25, G + 2.5, '#cfc6b4'); for (let i = 1; i < arc.length; i++) { const [a, d] = [arc[i], arc[(i + 1) % arc.length]]; b.box(.09, 6, .09, a[0], G + 5.5, a[1], '#dfe4e0'); if (i < arc.length - 1) for (const h of [2.55, 4.2, 5.6, 7, 8.45]) b.box(Math.hypot(d[0] - a[0], d[1] - a[1]), .08, .1, (a[0] + d[0]) / 2, G + h, (a[1] + d[1]) / 2, '#dfe4e0', -Math.atan2(d[1] - a[1], d[0] - a[0])) } }
  for (const h of [3.3, 6.5, 9.8, 13.2]) { win(p, 4.1, 6.3, h, h + 2.05); if (h > 9) for (const [m0, m1] of [[6.75, 8.9], [9.45, 11.6]]) win(p, m0, m1, h, h + 2.05); for (const [m0, m1] of [[1.2, 3.5], [4.3, 6.6], [7.4, 9.7], [10.6, 12.9], [15.6, 18.1], [18.9, 21.2]]) if (h > 9 || m0 > 7) win(q, m0, m1, h, h + 2.05) } for (const h of [3.4, 6.9]) win(p, 2.75, 3.35, h, h + 1.6, []); for (const m of [8.4, 11.6, 16.8, 20]) win(q, m - 1, m + 1, .7, 2.2); p.box(b, 4.2, 6.5, -.2, 2, -.04, .05, '#4c4e4d'); for (const m of [.42, p.long - .42]) p.box(b, m - .12, m + .12, .3, 17, -.012, .05, '#6f675b')
  q.box(b, 6.4, q.long, -.3, .35, -.07, .02, '#2c4f96')
  // 파낸 모서리로 오르는 바깥 계단
  for (let i = 0; i < 12; i++) { const r = p.quad(13.4 - i * .4 - .4, 13.4 - i * .4, 2.6, 4.4); b.volume(r, G - 1, G + .19 * (i + 1), '#c4bcae'); solids.push({ ring: r, top: G + .19 * (i + 1) }) } p.prism(b, [[13.4, 0], [8.6, 2.3], [8.6, 3.2], [13.4, .9]], 2.4, 2.6, sand)
  { const e = side(a3, a4, c, G); for (const h of [3.3, 6.5, 9.8, 13.2]) for (const m of [2, 5.4, 8.6]) win(e, m, m + 1.9, h, h + 2) }
  solids.push({ ring: main, top: low }, { ring: inner, top: high }, { ring: main, top: G + tall, bottom: high }, { ring: cut, top: cutTop }, { ring: an, top: G + 18, bottom: cutTop }); return { base: G - 1, top: G + 35, roof: G + tall }
}


const bay = (i: number): Point => [80.6 + i * 2.05, 91.4 + i * 2.3]
/** 산학협력관 앞 주차장: 칸 줄 하나. p에서 남동쪽으로 n칸, 칸은 북동쪽으로 깊다 */
const rank = ([x, z]: Point, n: number): Line[] => { const at = (i: number, o: number): Point => [x + .54 * 2.5 * i + .85 * o, z + .84 * 2.5 * i - .53 * o]; return [line([at(0, 0), at(n, 0)], .12), ...Array.from({ length: n + 1 }, (_, i) => line([at(i, 0), at(i, 5)], .12))] }
const LOT: Point[] = [[76, 95.2], [81, 91.6], [95, 113.5], [92.5, 118], [88, 122.5], [74.4, 132], [68.5, 130.6], [64.5, 136], [61, 141.2], [44, 114.6], [48, 112.8]]
/** 산학협력관 앞 벽돌길, 소나무 화단, 주차 칸 */
/** 주차장 들머리와 벽돌길 사이 잔디 섬. 벚나무 두 그루와 파란 안내판 */
const ISLAND: Point[] = [[91.4, 115.6], [95, 120.4], [96.4, 120.4], [101.6, 116.6], [97.6, 110.4], [95, 113.5], [92.5, 115]]
export const coopYard: Partial<Yard> = {
  floors: [{ ring: LOT, look: 'lot' }, { ring: [[72, 92.4], [69.6, 84], [70.6, 79.4], [81, 86], [90, 83], [97.4, 97.4], [116, 84.6], [118, 87.4], [102, 99.4], [106, 108], [112, 117], [104, 121], [98, 110], [88, 96], [82, 90], [74, 93]], look: 'brick' }, { ring: [[69.4, 69.4], [80.9, 85.8], [79.4, 86.9], [67.6, 70.6]], look: 'grass' }, { ring: [[68, 65.8], [88, 52], [92.6, 52.6], [89.2, 55.5], [69.9, 68.9]], look: 'grass' }, { ring: ISLAND, look: 'grass' }, { ring: [[96.4, 120.4], [101.6, 116.6], [104.6, 119.8], [99.6, 121], [96.2, 121.4]], look: 'brick' }],
  lines: [kerb([44, 114.6], [48, 112.8], [76, 95.2]), kerb([44, 114.6], [61, 141.2]), ...rank([70.4, 106.8], 7), ...rank([66, 109.6], 7), ...rank([56.4, 115.6], 7), ...rank([44.6, 117], 10), ...rank([82.6, 103.4], 5), ...Array.from({ length: 7 }, (_, i) => { const p = bay(i); return line([p, [p[0] - 4.2, p[1] + 2.9]], .13) }), ...Array.from({ length: 3 }, (_, i) => { const p = bay(i + .5); return line([[p[0] - .6, p[1] + .5], [p[0] - 3.8, p[1] + 2.7]], 2.2, '#4b86c2') }), ...Array.from({ length: 3 }, (_, i) => { const p = bay(i + 3.5); return line([[p[0] - .6, p[1] + .5], [p[0] - 3.8, p[1] + 2.7]], 2.2, '#3f8f6d') })],
  clear: [LOT, [[62, 92], [68, 66], [92, 50], [108, 62], [122, 82], [150, 90], [172, 92], [172, 102], [120, 113], [104, 124], [80, 92]], [[108, 44], [162, 8], [178, 30], [178, 52], [138, 78], [120, 68]]],
  trees: [...row([85.4, 91.9], [99.4, 111.8], 6, 6, .62), ...row([105, 98.4], [110, 110.2], 4, 6, .58), [95.3, 119, 1, 1.15], [96.4, 115.4, 1, 1.05], [94.4, 39.6, 4, 1.7], [87.6, 38.9, 4, 1.7], [81.5, 41.5, 4, 1.6], [75, 44.4, 3, .8], [80.6, 49.6, 1, .75], ...row([120, 111], [168, 102.6], 7, 1, .85), ...grove([[124, 70], [134, 80], [170, 60], [172, 82], [140, 92], [122, 82]], 6, [1, 0, 0, 3], 1), [104, 66, 5, .5], [71.6, 56.4, 1, .7], [56, 101, 3, 1], [52, 98.6, 3, .95], [51.8, 107, 3, .9], ...([[37.4, 95.6], [44, 94.4], [36.6, 100.6], [42, 100], [47.4, 99.4], [39.4, 105.6], [45.4, 105.4], [42.4, 111.6]] as const).map(([x, z], i) => [x, z, 3, .95 + i % 3 * .07] as [number, number, 3, number]), [22.6, 79, 3, 1.3], [23.4, 84.6, 3, 1.4], [24, 90.4, 3, 1.3], ...grove([[67, 131], [76, 132], [76, 140], [68, 141]], 4.4, [3], 1.15)],
  hedges: [{ line: [[88, 96.6], [99, 110]], size: .45 }],
  build: k => { for (const [x, z] of [[118, 98.6], [124, 95], [105.4, 93.8], [109, 91.4], [113, 88.6]]) k.bench(x, z, .6, '#a9764f'); slopeStair(k); curb(k, [[91.4, 115.6], [94.8, 120.2], [96.2, 121.3], [99.6, 120.9], [104.4, 119.8]], [[104.4, 119.8]]); k.box(95.8, 118, .95, 2.3, .22, '#2f7fc0', -.35) },
}

/** 함박관 다리 가운데 줄. 앞길 보도에서 2층 빈 칸까지 평평하다 */
const SPAN: [Point, Point] = [[129.5, -5], [144.6, 19.2]]
/** 함박관 앞벽을 따라간 거리 m, 벽에서 길 쪽으로 나온 거리 o */
const FRONT = (m: number, o: number): Point => [108.4 + .827 * m - .563 * o, 44.8 - .563 * m - .827 * o]
/** 다리 들머리: 길에서 턱 없이 이어지는 넓은 회색 바닥 */
const APRON: Point[] = [[122.6, -6.6], [131.1, -11.9], [132.6, -8.6], [132.3, -5.6], [131.6, -3.4], [129.4, -2.1], [126.6, -2.9], [124.2, -4.6]]
/** 함박관 앞: 벽돌길과 그 앞 숲, 흰 다리와 양옆 계단 */
export const hambakYard: Partial<Yard> = {
  floors: [{ ring: [[88.4, 15.6], [91.4, 13.2], [93, 15.8], [100.2, 27.4], [105.8, 35.6], [109, 34], [150, 7.6], [152, 1.6], [141.4, -16.6], [146.8, -20], [154.4, -8], [159.8, 1.4], [165, 12], [160, 9.4], [108, 45], [105.6, 47], [100.8, 39], [97.6, 33], [94.8, 27.4]], look: 'tan' }, { ring: [[88.9, 16.2], [90.7, 15.1], [102.3, 36.6], [100.7, 38.8], [97.5, 32.9], [94.8, 27.4]], look: 'brick' }, { ring: [[109.2, 44], [159.4, 9.9], [157.9, 7.6], [107.8, 41.6]], look: 'brick' }, { ring: [FRONT(1, 2.1), FRONT(38, 2.1), FRONT(38, 4.7), FRONT(1, 4.7)], look: 'redpave' }, { ring: [FRONT(49, 2.1), FRONT(57, 2.1), FRONT(57, 4.7), FRONT(49, 4.7)], look: 'redpave' }, { ring: [[146.8, -20], [150.6, -19], [159, -5.4], [164, 2.4], [167.6, 13.6], [165, 12], [159.8, 1.4], [156, -5], [154.4, -8]], look: 'sand' }, { ring: [[153, 8], [158.6, 3.4], [164, 11.6], [159.6, 9.6], [155.6, 12.4]], look: 'sand' }, { ring: [[66, 50], [74, 37], [96.6, 33.8], [104.6, 46.4], [92.6, 52.6], [88, 52], [68, 65.8]], look: 'grass' }, { ring: APRON, look: 'grey' }, { ring: [[132, -11], [139.2, -16.6], [151.4, 1.4], [150, 7.6], [143.6, 11.7], [135, -4]], look: 'grass' }, { ring: [[104, 28], [126, 1], [142, 12.7], [112, 32]], look: 'grass' }, { ring: [[104.6, 46], [109.4, 53.6], [100, 60], [92.6, 52.6]], look: 'grass' }],
  lines: [line([[127.6, -8.05], [129.8, -4.5]], .32, '#d9982f'), line([[125.9, -7], [128.5, -8.6]], .32, '#d9982f'), line([[93.4, 19.4], [98, 27], [103.4, 35.4]], .12), ...[0, 1, 2].map(i => line([[95.4 + i * 3, 22.7 + i * 4.9], [97 + i * 3, 21.7 + i * 4.9]], .12)), line([FRONT(1, 4.7), FRONT(38, 4.7)], .14), ...[1, 7.2, 13.4, 19.6, 25.8, 32, 38].map(m => line([FRONT(m, 2.3), FRONT(m - .5, 4.7)], .12)), line([FRONT(49, 4.7), FRONT(57, 4.7)], .14), ...[49, 51.6, 54.2, 56.8].map(m => line([FRONT(m, 2.3), FRONT(m + 1.2, 4.7)], .12))],
  clear: [[[74, 14], [94, 8], [122, -14], [140, -24], [150, -24], [170, 10], [108, 50], [84, 40]]],
  trees: [
    // 길 서쪽 소나무 무리
    ...grove([[74, 25], [83, 20.4], [90, 20.4], [95, 28], [94, 34.6], [86, 36], [76, 33]], 4.2, [3], 1.4),
    // 앞길과 건물 앞길 사이 숲
    ...grove([[97, 13.4], [112, 3.6], [123.6, -2.6], [126.6, 3], [131, 11.4], [120, 19], [108, 27], [104, 26.4]], 4.6, [1, 0, 3, 1, 0], 1.35), ...grove([[134.6, -12], [139.6, -15.6], [144.4, -7], [139, -1]], 4.8, [0, 1, 0], 1.3), [146.6, 4.6, 3, 1.05],
    [103.6, 30.6, 14, .85], [107, 30.6, 6, .8], [112.8, 27.6, 6, .9], [117, 25, 6, .85], [120.4, 23, 3, .9], [110, 28.4, 3, .9], [123.4, 20.6, 6, .9], [127, 18, 6, .85], [132, 14.4, 5, 1], [147, 7.6, 14, 1.05], [135.4, -7, 4, 1.2], [126.4, .4, 4, 1.1], [124.8, -1.2, 4, 1], [100.6, 45.4, 4, 1.6],
    [163.4, -8.4, 4, 1.5], [167.4, -1.6, 4, 1.6], [165.6, -5, 4, 1.2], [152.4, -17.8, 8, .95], [168, -14, 3, .8], [174, -6, 0, .7]],
  hedges: [{ line: [[131, -12.4], [135, -14.8], [139.6, -18]], size: .6 }, { line: [[131.4, -11.6], [135.6, -5]], size: .6 }],
  build: k => {
    // 옆길 잔디 턱
    curb(k, [[139.4, -16.4], [151.6, 1.6], [150.4, 7.2]], [])
    // 옆길 바깥: 흙 띠 너머 네모나게 깎은 울타리
    boxed(k, [{ line: [[151.4, -18], [159.6, -5], [163.4, 1]], w: 1.1, h: 1.15 }])
    // 옆길 턱을 따라 둥글게 다듬은 떨기 한 줄, 건물 모퉁이의 노란 막이와 알림판
    globes(k, Array.from({ length: 13 }, (_, i): [number, number, number] => [141.3 + i * .74, -12.5 + i * 1.13, .5 + i * 7 % 4 * .06] as [number, number, number]).concat([[150.6, 2.6, .6], [150.3, 4.1, .58], [149.6, 5.5, .62], [148.2, 6.6, 1.05]])); { const x = 156.9, z = 9; for (const o of [-.7, .7]) for (const e of [-.4, .4]) k.box(x + o, z + e, .08, .9, .08, '#e0b43a', .55); for (const h of [.35, .82]) for (const e of [-.4, .4]) k.box(x, z + e, 1.5, .08, .08, h > .5 ? '#e0b43a' : '#2b2c28', .55, h); k.box(x - .2, z - .5, .7, .45, .04, '#f0cf2e', .55, 1); k.solid(x, z, 1.5, .9, .55, k.y(x, z) + .9, k.y(x, z)) }
    // 들머리 노랑·검정 막대 셋
    for (const [x, z] of [[124.9, -6.3], [127.1, -7.8], [129.8, -9.4]]) { k.box(x, z, .22, .75, .22, '#e0b43a', .5, 0, true); for (const h of [.18, .48]) k.box(x, z, .24, .13, .24, '#23272a', .5, h) }
    k.wall([[157, -3.4], [160.6, 3], [167.6, 13.6]], .7, '#e9e8e1', { cap: '#f0efe9', thick: .3 }); k.wall([[101.6, 43], [105.4, 48], [108.6, 52]], .9, '#eceae3', { cap: '#f3f2ec', thick: .3 }); k.lantern(124.4, 21); k.globe(143.2, 8.9)
    const [p, c] = SPAN, s = side(p, c, [100, 40]), y = k.y(127, -5.6) + .02, L = s.long, white = '#efeee8', at = (m: number, h0: number, h1: number, m1: number, k0: number, k1: number, tone = white) => s.box(k.b, m, m1, y + h0, y + h1, k0, k1, tone), mass = (m0: number, m1: number, k0: number, k1: number, h0: number, h1: number) => k.blocks.push({ ring: s.quad(m0, m1, k0, k1), top: y + h1, bottom: y + h0 })
    at(0, -.35, 0, L, -2, 2, '#c9cac6'); for (const e of [-1, 1]) { const o = e * 2.05; at(2.6, -.75, 1, L, o - .1, o + .1); s.prism(k.b, [[0, y - .75], [2.6, y - .75], [2.6, y + 1], [0, y + .12]], o - .1, o + .1, white); at(2.6, 1.12, 1.17, L, o - .03, o + .03, '#9aa3a4'); at(-.5, .005, .02, L, -.16, .16, '#d9982f'); at(0, -1.1, -.35, L, e * 1.5 - .25, e * 1.5 + .25, '#e4e2da'); mass(0, L, o - .12, o + .12, -.8, 1.1) } mass(3, L, -2, 2, -1, -.05);
    for (const m of [L - 13.4, L - 8.2]) { at(m - .3, -1.35, -.7, m + .3, -2.1, 2.1, '#e4e2da'); for (const e of [-1.7, 1.7]) { const [x, z] = s.at(m, e), low = k.y(x, z); k.b.box(.5, y - low, .5, x, (y + low) / 2 - 1, z, white, s.yaw); k.solid(x, z, .5, .5, s.yaw, y - .8, low - 1) } }
    // 다리 양옆으로 내려가는 계단
    for (const e of [-3.2, 3.2]) { const m0 = 1.4, n = 24, run = .52, lo = k.y(...s.at(m0 + n * run + .4, e)), rise = (y - lo) / n; for (let i = 0; i < n; i++) { const m = m0 + i * run, h = y - rise * i - y; at(m, h - 1.3, h, m + run + .01, e - 1, e + 1, '#a9a59b'); at(m + run - .1, h, h + .012, m + run, e - 1, e + 1, '#f1f0ea'); mass(m, m + run, e - 1, e + 1, h - 1.4, h) } }
    k.deck(s.quad(-.4, L + 1, -2, 2), () => y)
    for (const p of [[[93.2, 15.6], [105.8, 35.2]], [[88.8, 16.4], [94.6, 27.6], [97.4, 33], [100.6, 39]]] as Point[][]) k.strip(p, .2, '#8d8478')
  },
}

/** 산학협력관 북서쪽 벽을 따라 다리 밑에서 마당으로 내려가는 계단 */
const slopeStair: NonNullable<Yard['build']> = k => {
  const a: Point = [89.2, 55.5], s = side(a, [69.9, 68.9], [85, 70]), top = k.y(...s.at(9.4, -2.6)), low = k.y(...s.at(24.6, -2.6)), n = Math.max(8, Math.round((top - low) / .17)), run = 14 / n, rise = (top - low) / n
  for (let i = 0; i < n; i++) { const m = 10 + i * run, h = top - rise * i; s.box(k.b, m, m + run + .01, h - 1.6, h + .03, -3.6, m < 18.2 ? -1.2 : -.05, '#9b978d'); s.box(k.b, m + run - .07, m + run, h + .03, h + .042, -3.6, m < 18.2 ? -1.2 : -.05, '#c9c5bb'); k.blocks.push({ ring: s.quad(m, m + run, -3.6, -.1), top: h + .03, bottom: h - 1.6 }) }
  for (let i = 0; i < 7; i++) k.lean(s.at(10 + i * 2, -3.75), s.at(12 + i * 2, -3.75), .28, top + .75 - (top - low) * i / 7, top + .75 - (top - low) * (i + 1) / 7, '#bdb4a4', undefined, { cap: '#e6e2d8' })
}
