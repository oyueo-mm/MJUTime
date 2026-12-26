import type { Point } from '../campus'
import type { Built, Tools } from './buildings'
import type { Yard } from '../yards'
import { kerb, line } from './draw'
import { side } from './side'

// 북동쪽 긴 벽을 기준으로 한 자리. m은 남동쪽으로, k는 건물 안쪽으로
export const FACE = side([335.2, -82.9], [348.4, -61.8], [325, -66]), at = (m: number, k: number): Point => FACE.at(m, k), ring = (list: Point[]) => list.map(([m, k]) => at(m, k))
export const CULTURE: Point[] = ring([[0, 0], [25.4, 0], [25.4, 9.2], [36.6, 9.2], [36.4, 33.6], [18.7, 31.3], [19, 10.2], [5.2, 10.4], [4.9, 32], [-13.1, 34.6], [-12.9, 10.3], [0, 10.3]])

/** 체육문화관: 옅은 타일 벽 4층. 양 끝에 모서리를 깎은 탑 둘씩, 탑 사이는 유리. 0은 문 앞 길 */
export function culture(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, G = foot(at(12, -4)), top = G + 18, body = CULTURE, frame = '#2f363a', glass = '#6d868c', tile = 'ivorytile'
  const ne = side(at(0, 0), at(25.4, 0), at(12, 5), G), nw = side(at(-12.9, 10.3), at(-13.1, 34.6), at(0, 20), G), se = side(at(36.6, 9.2), at(36.4, 33.6), at(30, 20), G)
  wall([body], G - 1.5, top, tile, { down: true }); roof([body], top, '#58b594', '#d9d9c8', .35); lip(body, G + .5, .12, '#c3c3b2', .02)
  const pane = { split: [.5], rows: [.27], frame, glass, edge: .06, shade: true }, floors: [number, number][] = [[1.6, 2], [6.2, 1.95], [10.7, 1.9], [15.1, 1.55]]
  // 북동쪽: 넓은 창 여섯 개씩, 1층 가운데는 문
  for (const [h, tall] of floors) for (let i = 0; i < 6; i++) { const m = 2.35 + i * 4.16; if (h > 5 || i > 3 || i < 2) ne.window(b, m, h, 3.6, tall, pane) }
  ne.box(b, 8.5, 16.7, 1.02, 4.2, -.1, .2, '#23292d'); for (let i = 0; i < 5; i++) ne.window(b, 9.45 + i * 1.56, 1.07, 1.4, 2.35, { split: [.5], frame: '#aab2b5', glass: '#4b626c', k: -.12 }); ne.window(b, 12.6, 3.5, 7.8, .6, { split: [.2, .4, .6, .8], frame: '#aab2b5', glass: '#4b626c', k: -.12 })
  // 둥근 차양. 계단과 경사로는 campus-east.ts
  { const curve: [number, number][] = [[0, 4.95], [-.9, 4.85], [-1.7, 4.55], [-2.3, 4.15]]; for (let i = 1; i < 4; i++) { const [k0, h0] = curve[i - 1], [k1, h1] = curve[i], p = [at(6.6, k0), at(17, k0), at(17, k1), at(6.6, k1)], q: [number, number, number][] = [[p[0][0], G + h0, p[0][1]], [p[1][0], G + h0, p[1][1]], [p[2][0], G + h1, p[2][1]], [p[3][0], G + h1, p[3][1]]]; quad(t, q, '#4a4038') } for (let m = 6.6; m < 17.1; m += 1.3) { ne.box(b, m - .05, m + .05, 4.05, 4.18, -2.32, 0, '#8d9499'); ne.box(b, m - .05, m + .05, 4.8, 5, -1, 0, '#8d9499') } ne.box(b, 6.6, 17, 4.03, 4.18, -2.36, -2.26, '#8d9499'); for (const m of [6.7, 16.8]) ne.box(b, m - .07, m + .07, 0, 4.1, -2.3, -2.16, '#8d9499') }
  // 탑: 깎인 모서리, 벽에 붙은 좁은 창
  const slit = (s: typeof ne, m: number, list = floors) => { for (const [h, tall] of list) { s.window(b, m, h + .1, .62, tall, { split: [], rows: [.2], frame, glass, edge: .05 }); s.box(b, m - .3, m + .3, h, h + .5, -.3, 0, '#d5d9d6') } }
  for (const flip of [false, true]) {
    const M = (m: number) => flip ? 25.4 - m : m, o = flip ? -.7 : 0, p = (list: Point[]) => ring(list.map(([m, k]): Point => [M(m), k + o])), t1 = p([[-.6, 9.6], [-.6, 2.3], [-1.5, 1.4], [-3.3, 1.4], [-4.2, 2.3], [-4.2, 9.6]]), t2 = p([[-6, 9.6], [-6, 3.8], [-7, 2.8], [-9, 2.8], [-10.3, 4], [-10.3, 9], [-9.6, 10]]), mid = p([[-4, 9], [-4, 4.2], [-6.2, 4.2], [-6.2, 9]])
    wall([t1], G - 1.5, G + 18.9, tile, { down: true }); wall([t2], G - 1.5, G + 20.4, tile, { down: true }); roof([t1], G + 18.9, '#58b594', '#d9d9c8', .15); roof([t2], G + 20.4, '#58b594', '#d9d9c8', .15)
    b.volume(mid, G - .5, G + 17.4, '#4f6a72'); b.volume(p([[-4, 9], [-4, 4], [-6.2, 4], [-6.2, 9]]), G + 17.4, G + 18.4, '#d6d6c4')
    const g = side(at(M(-4.1), 4.2 + o), at(M(-6.1), 4.2 + o), at(M(-5), 8), G); for (let h = 0; h < 17.4; h += 1.45) { g.box(b, 0, g.long, h, h + .08, -.1, .02, frame); if (h % 4.35 < 1) g.box(b, .1, g.long - .1, h + .08, h + 1.4, -.05, .02, '#a9c4b8') } for (const f of [.03, .5, .97]) g.box(b, g.long * f - .04, g.long * f + .04, 0, 17.4, -.12, .02, frame)
    slit(side(at(M(-1.5), 1.4 + o), at(M(-3.3), 1.4 + o), at(M(-2), 6), G), .62)
    const end = side(at(M(0), 0), at(M(0), 9), at(M(4), 4), G); for (const [h, tall] of floors) end.window(b, 1.1, h, 1.3, tall, { rows: [.27], frame, glass, edge: .05 })
    if (!flip) { const n = side(t2[4], t2[5], at(-6, 7), G); no(n.at(n.long / 2, -.05), G + 18.9, -n.n[0], -n.n[1], '#35589a', 2.1, '6') } solids.push({ ring: t2, top: G + 20.4 }, { ring: t1, top: G + 18.9 })
  }
  // 북서쪽: 꼭대기는 이어진 큰 유리, 아래 두 줄은 창
  nw.window(b, 11, 10.9, 21.2, 4.3, { split: Array.from({ length: 11 }, (_, i) => (i + 1) / 12), rows: [.25], frame, glass: '#7fa3b0', edge: .1 })
  for (const [h, tall] of [[6.1, 1.75], [2.2, 1.6]] as const) for (let i = 0; i < 6; i++) nw.window(b, 1.9 + i * 3.62, h, 2.95, tall, { split: [.5], rows: [.27], frame, glass, edge: .06 })
  { const e = side(at(-10.3, 10.3), at(-12.9, 10.3), at(-11.5, 14), G); for (const h of [14, 10.8]) e.window(b, 1.5, h, 1, .7, { split: [], frame, glass }); e.window(b, 1.5, 6, 1.1, 1.7, { split: [.5], frame, glass }) }
  // 남동쪽: 아래는 큰 창, 위 두 층은 가로로 긴 낮은 창
  for (let i = 0; i < 9; i++) se.window(b, 2.2 + i * 2.55, 5.9, 2.1, 1.7, { split: [.5], rows: [.27], frame, glass, edge: .06 }); for (const h of [10.4, 14.2]) for (let i = 0; i < 7; i++) se.window(b, 2.4 + i * 3.4, h, 2.6, .85, { split: [.5], frame, glass, edge: .06, shade: true })
  { const e = side(at(36.6, 9.2), at(30, 9.2), at(33, 14), G); for (const h of [10.4, 14.2]) e.window(b, .7, h, 1, .85, { split: [], frame, glass }) }
  se.box(b, .6, 14, -.3, .55, -1.5, 0, '#6b6a66'); se.box(b, .4, 14.2, .55, .7, -1.7, 0, '#a5a7a5'); for (const m of [3, 6.4]) se.box(b, m, m + 1.1, -.4, 1.4, -1.2, -.5, '#c9ccc8'); { const p = se.at(23.6, -.3); b.box(.3, 17, .3, p[0], G + 8.5, p[1], '#9a8f7c', se.yaw) }
  // 막다른 길 끝: 줄지어 선 흰 실외기와 초록 철망
  for (let i = 0; i < 8; i++) { const m = 11 + i * 1.4; se.box(b, m, m + 1.02, -.7, 1.75, -4.5, -.9, '#dfe1dd'); se.box(b, m + .1, m + .92, 1.75, 1.81, -4.4, -1, '#f0f1ee'); if (!i) for (let j = 0; j < 3; j++) se.box(b, m - .03, m, .65, 1.55, -4.4 + j * 1.2, -3.35 + j * 1.2, '#4b5358') }
  { const green = '#58ad62'; for (const k of [-5, -3.4, -1.8, -.2]) se.box(b, 10.2, 10.27, -.7, 2, k - .04, k + .04, green); for (const m of [12.8, 15.4, 18, 20.6]) se.box(b, m, m + .07, -.7, 2, -5.04, -4.96, green); for (let h = -.4; h < 2.05; h += .46) { se.box(b, 10.22, 10.25, h, h + .025, -5, -.2, green); se.box(b, 10.2, 20.6, h, h + .025, -5.01, -4.99, green) } }
  solids.push({ ring: se.quad(10.2, 22.4, -5, 0), top: G + 1.9 })
  // 안뜰 창과 유리 지붕
  { const s = side(at(5.2, 10.4), at(18.9, 10.2), at(12, 5), G); for (const [h, tall] of floors.slice(1)) for (let i = 0; i < 3; i++) s.window(b, 2.4 + i * 4.4, h, 3.4, tall, pane); const y = foot(at(12, 22)); b.volume(ring([[5.2, 10.4], [18.9, 10.2], [18.7, 31.3], [4.9, 32]]), y - 1, Math.max(y, G + 5.4), '#c3bfb2') }
  solids.push({ ring: body, top }); return { base: G - 1.5, top: G + 20.4, roof: top }
}
/** 비스듬한 판. p는 [위 왼쪽, 위 오른쪽, 아래 오른쪽, 아래 왼쪽] */
const quad = ({ b }: Tools, [a, c, , e]: [number, number, number][], tone: string) => { const w = Math.hypot(c[0] - a[0], c[2] - a[2]), run = Math.hypot(e[0] - a[0], e[2] - a[2]), n = 5; for (let i = 0; i < n; i++) { const f = (i + .5) / n; b.box(w, .1, run / n + .03, a[0] + (e[0] - a[0]) * f + (c[0] - a[0]) / 2, a[1] + (e[1] - a[1]) * f, a[2] + (e[2] - a[2]) * f + (c[2] - a[2]) / 2, tone, -Math.atan2(c[2] - a[2], c[0] - a[0])) } }

/** 길 쪽 잔디 턱의 나무, 북서쪽 주차 칸과 실외기, 남동쪽 뒤 주차 칸과 옹벽 */
export const cultureYard: Partial<Yard> = {
  floors: [{ ring: ring([[-15, -.4], [-15, -3.4], [-3, -3.4], [-3, .4]]), look: 'grass' }, { ring: ring([[14.8, .2], [14.8, -3.4], [36, -3.4], [40.4, -1.6], [40.4, 9], [40.4, 18.6], [36.6, 18.6], [36.6, 6]]), look: 'grass' }, { ring: ring([[36.6, 18.6], [40.7, 18.6], [40.7, 31], [44.4, 32], [43, 36.6], [36.4, 36]]), look: 'asphalt' }, { ring: ring([[-13, 9.6], [-15.4, 8], [-15.4, -.4], [-10, -.4], [-10, 9.6]]), look: 'grass' }, { ring: ring([[40.6, -14], [48, -14], [57, -4], [60, 8], [56.4, 14.6], [50.6, 11.6], [45.8, 21.7], [44.4, 33], [40.6, 32]]), look: 'asphalt' }, { ring: [[329, -101], [334, -103], [350.4, -101], [350.4, -94], [352, -93], [346, -83], [346, -72], [338, -85]], look: 'asphalt' }, { ring: ring([[-15.4, 9.6], [-13, 9.6], [-13, 34.4], [-25, 34.4], [-25, 8]]), look: 'asphalt' }],
  lines: [kerb(at(-15.4, 8), at(-15.4, -3.4), at(-3, -3.4)), kerb(at(14.8, -3.5), at(36, -3.5), at(40.4, -1.6), at(40.4, 18.6), at(36.8, 18.6)), ...[12, 17, 22, 27].map(k => line([at(-15.6, k), at(-20, k)], .13))],
  clear: [ring([[-28, -5], [42, -5], [58, -6], [62, 10], [58, 16], [50, 36], [36, 36], [-28, 36]]), [[318, -113], [331, -123], [350, -106], [350, -94], [340, -88], [326, -98]]],
  trees: [[...at(3.2, -2.6), 0, 1.3], [...at(-2.6, -2.7), 0, .5], [...at(-7.4, -1.6), 0, 1.5], [...at(-11.8, -1.2), 5, .7], [...at(19.4, -2), 5, .6], [...at(22.8, -2), 4, 1.2], [...at(27.4, -1.8), 5, .7], [...at(31.4, .2), 0, 1.45], [...at(38, .4), 5, 1], [...at(37.8, 4.6), 0, .8], [...at(38.4, 12), 0, .5], [...at(38.2, 17.4), 5, 1.15], [...at(52.4, 14.6), 0, .8], [...at(49.4, 20), 0, .95], [...at(47.8, 26), 0, .95], [...at(51, 28), 0, 1], [...at(55, 22), 0, 1], [...at(-28, 14), 4, 1.6], [...at(-29, 20), 0, .8], [...at(-28.6, 27), 4, 1.7]],
  build: k => {
    { // 체육관 남쪽 모서리 마당에서 체육관 1층으로 내려가는 좁은 바깥 계단. 처마 밑이라 아래쪽은 어림
      const base = k.y(240, -50), top = base + 3.52, d: Point = [.416, .909], T: Point = [325.6, -32.85], B: Point = [T[0] - d[0] * 6, T[1] - d[1] * 6], off = (p: Point, s: number): Point => [p[0] + d[1] * s, p[1] - d[0] * s], tone = '#cfcdc2', pale = '#dcdbc8'
      k.tiers(...B, 1.45, 20, .3, 3.5 / 20, Math.atan2(-d[0], -d[1]), tone, .1, base); k.platform([[323.9, -38.7], [322.6, -41.6], [319, -41.6], [320, -38], [322.3, -37.7]], base, 'stone', pale, 13)
      { const low = k.y(319.9, -44.4), n = Math.ceil((base - low) / .17); k.tiers(319.9, -41.6 - n * .28, 2.9, n, .28, (base - low) / n, Math.PI, tone, .1, low) } // 안마당에서 다시 올라오는 계단. 어림
      k.b.volume([off(B, .7), off(T, .7), off(T, -.7), off(B, -.7)], base - 13, base - 1, pale); k.lean(off(B, -.8), off(T, -.8), .16, base + .95, top + .8, pale, undefined, { from: base - 1.2 })
      k.b.box(1.1, 2.1, .16, 319.75, base + 1.05, -40.5, '#3a4347', -Math.atan2(-.823, -.568)) }
    for (let i = 0; i < 5; i++) { const [x, z] = at(-14.2, 1.2 + i * 1.35); k.box(x, z, 1.1, 1.7, 1, '#d9dbd6', FACE.yaw, 0, true); const [u, v] = at(-14.75, 1.2 + i * 1.35); k.box(u, v, .06, 1.3, .8, '#4b5358', FACE.yaw, .2) }
    k.wall([at(50.6, 12), at(44.6, 19.5), at(42.9, 33.6)], 1.7, '#aaa598', { cap: '#b9b5a8', thick: .4 }); k.globe(...at(-13.4, -2.4)); k.globe(...at(35, -2.7))
  },
}
