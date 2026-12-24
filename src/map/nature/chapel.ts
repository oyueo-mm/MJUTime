import * as THREE from 'three'
import type { Point } from '../campus'
import type { Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { grove, kerb, line, row, YELLOW } from './draw'
import { arc, side } from './side'

/** 60주년채플관. 주차장 쪽 긴 벽을 기준으로 거리뷰 다섯 자리에서 쟀다. 0은 주차장 바닥 */
const A: Point = [12.5, -302.5], B: Point = [-45, -264.8], IN: Point = [-12.4, -258.8], R = 21.9
const wallAt = (y = 0) => side(A, B, IN, y), bare = wallAt(), LOT = bare.at(40, -4), FLOOR = 4.4
const drum: Point[] = [bare.at(29.5, 7), bare.at(60, 7), ...arc(IN[0], IN[1], R, 192, -64, 26)]
const MODULE = 4.97, first = 26.6

export function chapel(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, G = foot(LOT), s = wallAt(G), stone = '#c4c2b8', white = '#d5d6d2', dark = '#5f6365', tile = '#474c50'
  // 아래 덩어리: 거친 돌, 짙은 벽돌 띠, 흰 돌판, 짙은 띠, 유리 난간
  const low = s.quad(21.5, 67.5, 0, 9); wall([low], G - .1, G + 2.04, 'welfare', { down: true }); wall([s.quad(21.5, 67.5, -.04, 9)], G + 2.04, G + 2.83, 'mccwall'); wall([low], G + 2.83, G + 6.2, 'solid'); wall([s.quad(21.5, 67.5, -.06, 9)], G + 6.2, G + 6.7, 'mccwall'); s.box(b, 21.3, 67.7, 6.7, 6.95, -.25, .5, '#dfe0dc'); roof([low], G + 6.72, '#c9cbc7', white, 0)
  s.box(b, 21.4, 67.5, 6.95, 7.6, -.02, .02, '#a9bdbb'); for (let m = 21.5; m < 67.6; m += 1.5) s.box(b, m - .03, m + .03, 6.95, 7.7, -.06, .06, '#e8ebea'); s.box(b, 21.4, 67.5, 7.6, 7.68, -.06, .06, '#eef0ef')
  for (let i = 0; i < 8; i++) { // 둥근 창, 그 아래 거친 돌기둥과 좁은 창, 둥근 창 사이 넓은 창
    const m = first + i * MODULE, [x, z] = s.at(m), ring = (r: number, k: number, tone: string) => { const [px, pz] = s.at(m, -k); b.add(new THREE.CylinderGeometry(r, r, .1, 24).rotateX(Math.PI / 2).rotateY(Math.atan2(-s.n[0], -s.n[1])).translate(px, G + 4.5, pz), tone) }; void x; void z
    ring(.72, 0, '#e9eae7'); ring(.58, .03, '#3d6167'); s.box(b, m - .48, m + .48, 5.35, 6.18, -.12, .1, stone); s.box(b, m - .48, m + .48, 1.98, 2.9, -.14, .1, stone); s.window(b, m, .06, .5, 1.75, { rows: [.72], k: -.02 })
    if (i < 7) s.window(b, m + MODULE / 2, 3.76, 3.1, 1.45, { split: [.2, .8] })
  }
  s.window(b, first + 3.5 * MODULE, .1, 2.1, 1.75, { split: [.33, .67], rows: [.45] }); s.box(b, 21.9, 24.2, 0, 2, -.08, .1, '#e3e4e0'); s.box(b, 22.1, 24, 0, 1.9, -.1, .1, '#2d3335')
  // 뒤로 물러나며 오르는 두 단
  wall([s.quad(21.7, 68, 2.2, 9)], G + 6.7, G + 9.7, 'solid'); roof([s.quad(21.7, 68, 2.2, 9)], G + 9.7, '#c9cbc7', '#dfe0dc', .15); wall([s.quad(27, 63, 4.6, 9)], G + 9.7, G + 14.1, 'solid'); roof([s.quad(27, 63, 4.6, 9)], G + 14.1, '#c9cbc7', '#dfe0dc', .15)
  s.box(b, 24.2, 27, 9.7, 12, 4.8, 9, white); s.box(b, 24.1, 27, 12, 12.15, 4.7, 9, '#dfe0dc')
  for (let i = 1; i < 7; i++) { const m = first + (i + .5) * MODULE; if (m < 62) s.window(b, m, 10.7, 1.5, .55, { k: 4.6, edge: .05 }) }
  for (let i = 0; i < 8; i++) { const m = first + i * MODULE; s.box(b, m - .4, m + .4, 8.6, 9.3, 2.05, 2.3, stone) }
  // 앞으로 나온 ㄱ자 틀과 그 뒤 반달 홈
  for (const m of [32.6, 38.4, 44.2, 50, 55.8]) { s.box(b, m - .45, m + .45, 9.6, 15, 2.5, 3.6, '#d3d4cf'); s.box(b, m - .45, m + .45, 14, 15, 3.5, 7.1, '#d3d4cf')
    const half = Array.from({ length: 13 }, (_, j): Point => [m + 1.6 + 1.3 * Math.cos(Math.PI * j / 12), 16.4 + 1.3 * Math.sin(Math.PI * j / 12)]); s.prism(b, half, 6.94, 7.1, '#8f918e'); s.box(b, m + .3, m + 2.9, 16.25, 16.42, 6.8, 7.2, '#e3e4e0') }
  // 둥근 몸통. 가로 이음 줄이 돈다
  const top = G + 20, low2 = Math.min(...drum.map(foot), G) - .5; wall([drum], low2, top, 'solid', { down: true }); roof([drum], top, '#b9bab3', '#dcdedb', .55); for (const h of [8.2, 11, 13.8, 16.6]) lip(drum, G + h, .07, '#bfc1bd', -.24)
  s.box(b, 33, 57, 20, 20.05, 8, 10.6, '#7f8583'); for (let m = 34; m < 57; m += 3.1) s.box(b, m, m + 1.9, 20, 21.2, 8.5, 9.7, '#d4d7d5')
  { const g = new THREE.ConeGeometry(4.6, 2, 4).rotateY(Math.PI / 4 + s.yaw).translate(IN[0] - .6, top + 1, IN[1]); b.add(g, '#5f868c') } { const p = drum[drum.length - 1], n: Point = [p[0] - IN[0], p[1] - IN[1]], q = drum[drum.length - 2]; void n; const m: Point = [(p[0] * 1.2 + q[0] * .8) / 2, (p[1] * 1.2 + q[1] * .8) / 2]; no(m, top - 1.9, m[0] - IN[0], m[1] - IN[1], '#35599f', 2.5) }
  // 큰 계단 위 유리 현관과 차양
  s.box(b, 21.2, 21.5, FLOOR, FLOOR + 3, .6, 10, '#3d6167'); for (let k = .6; k <= 10; k += 1.56) s.box(b, 21.05, 21.55, FLOOR, FLOOR + 3, k - .05, k + .05, '#cfd5d3'); s.box(b, 21, 21.6, FLOOR + 2.2, FLOOR + 2.3, .6, 10, '#cfd5d3'); wall([s.quad(21.5, 30, 0, 10)], G + FLOOR + 2.9, G + 7.4, 'solid'); roof([s.quad(21.5, 30, 0, 10)], G + 7.4, '#c9cbc7', white, .1)
  s.box(b, 17.6, 21.5, FLOOR + 3.25, FLOOR + 3.33, .8, 10, '#a9c4c2'); for (const k of [1.4, 4.2, 7, 9.6]) { s.box(b, 17.6, 21.5, FLOOR + 3.1, FLOOR + 3.25, k - .06, k + .06, '#e6e9e8'); s.prism(b, [[17.8, FLOOR + 3.3], [21.5, FLOOR + 4.7], [21.5, FLOOR + 4.8], [17.8, FLOOR + 3.4]], k - .03, k + .03, '#dfe3e2') }
  for (const [m, tone] of [[2.2, '#c8413c'], [8.6, '#2c4f8f']] as const) s.box(b, 21, 21.12, FLOOR + .4, FLOOR + 2.7, m, m + 1, tone)
  // 계단을 따라 내려오는 기와 담
  const steps: [number, number, number][] = [[-1.5, .2, 2.2], [.2, 1.2, 2.7], [1.2, 5.2, 3.3], [5.2, 10, 4.1], [10, 11.7, 4.6], [11.7, 18, 5.2], [18, 19.6, 6.4], [19.6, 21.5, 7]]
  for (const [m0, m1, h] of steps) { const rough = Math.min(2.04, h - .9); wall([s.quad(m0, m1, 0, .7)], G - .6, G + rough, m0 < .2 ? 'mccwall' : 'welfare'); wall([s.quad(m0, m1, -.02, .72)], G + rough, G + Math.min(rough + .8, h - .35), 'mccwall'); if (h - .35 > rough + .8) wall([s.quad(m0, m1, 0, .7)], G + rough + .8, G + h - .3, 'solid'); s.box(b, m0, m1, h - .5, h - .3, -.05, .75, dark)
    s.box(b, m0 - .15, m1 + .15, h - .3, h - .12, -.35, 1.05, tile); s.box(b, m0 - .1, m1 + .1, h - .12, h + .02, -.12, .82, tile); s.box(b, m0 - .2, m1 + .2, h, h + .16, .2, .5, '#3a3f43'); for (let m = m0 + .1; m < m1; m += .3) s.box(b, m - .05, m + .05, h - .16, h - .04, -.4, 1.1, '#6a7074'); solids.push({ ring: s.quad(m0, m1, 0, .7), top: G + h }) }
  // 서쪽 끝에서 언덕으로 꺾여 오르는 기와 담
  for (const [k0, k1, h] of [[0, 4, 6.6], [4, 8.6, 7.4]] as const) { s.box(b, 67.3, 68.1, -1, h, k0, k1, white); s.box(b, 67, 68.4, h, h + .2, k0 - .15, k1 + .15, tile); s.box(b, 67.5, 67.9, h + .2, h + .4, k0 - .15, k1 + .15, '#3a3f43') }
  // 학생회관 뒷길에서 들어오는 작은 문
  { const q: Point[] = [[-3.6, -238.6], [2.4, -242.4], [8, -233.4], [2.4, -229.8]], y = foot([18, -226]), e = side(q[3], q[2], [0, -240], y - 2.4); wall([q], y - 5, y + 1.5, 'solid', { down: true }); roof([q], y + 1.5, '#c9cbc7', '#dfe0dc', .2); e.box(b, 1, 5.6, 0, 2.7, -.08, .1, '#2d3335'); e.window(b, 2.5, .05, 2.4, 2.5, { split: [.5], rows: [.8], k: -.1 }); e.box(b, .1, 6.6, 3.2, 3.45, -1.2, .1, '#dfe0dc'); solids.push({ ring: q, top: y + 1.5 }) }
  solids.push({ ring: low, top: G + 6.7 }, { ring: s.quad(21.7, 68, 2.2, 9), top: G + 9.7 }, { ring: s.quad(27, 63, 4.6, 9), top: G + 14.1 }, { ring: s.quad(21.5, 30, 0, 10), top: G + 7.4 }, { ring: drum, top })
  return { base: G, top: top + 2, roof: top }
}

const stalls = (m0: number, m1: number, k0: number, k1: number) => Array.from({ length: Math.round((m1 - m0) / 2.55) + 1 }, (_, i) => line([bare.at(m0 + i * 2.55, k0), bare.at(m0 + i * 2.55, k1)], .12))
/** 채플관 앞 주차장, 큰 계단, 언덕 */
export const chapelYard: Partial<Yard> = {
  floors: [{ ring: [bare.at(-7, -2.4), bare.at(69, -2.4), bare.at(69, -16.5), bare.at(24, -20), bare.at(-2, -20)], look: 'asphalt' }, { ring: bare.quad(-1, 65, -2.4, .2), look: 'brick' }, { ring: [bare.at(2, 0), bare.at(1.6, 17), bare.at(-7, 21), bare.at(-9.5, 12), bare.at(-9, -3), bare.at(-1, -3)], look: 'tan' },
    // 길과 주차장 사이 심은 띠
    { ring: [bare.at(69.4, -17), bare.at(52, -18), bare.at(24, -21), bare.at(24, -23.4), bare.at(52, -20.6), bare.at(71, -19.4)], look: 'grass' }],
  lines: [kerb(bare.at(-1, -2.4), bare.at(69, -2.4)), kerb(bare.at(-1, -3), bare.at(-9, -3), bare.at(-9.6, 12)), ...stalls(3, 66.8, -3, -7.9), line([bare.at(3, -7.9), bare.at(66.8, -7.9)], .12), ...stalls(24, 66, -12.6, -16.2), line([bare.at(24, -12.6), bare.at(66, -12.6)], .12), line([bare.at(8, -17), bare.at(20, -17.4)], .14, YELLOW)],
  clear: [[bare.at(-9, -4), bare.at(72, -3), bare.at(72, -17.4), bare.at(24, -19), bare.at(-2, -18)], bare.quad(-9, 30, -3, 20), [[-8, -246], [4, -246], [22, -226], [16, -222], [-4, -232]], [[-46, -262], [-36, -240], [-20, -234], [2, -236], [12, -250], [10, -266], [0, -280], [18, -290], [16, -304], [-50, -268]]],
  trees: [
    ...row(bare.at(67, -18.7), bare.at(27, -21.8), 7, 0, .8),
    ...grove([[13, -274], [30, -282], [48, -268], [46, -246], [34, -236], [22, -234], [14, -246]], 5, [3, 3, 0], 1), ...row([-46, -262], [-40, -252], 3, 0, .9), ...row([-53, -263], [-49, -252], 3, 0, 1),
    [-3, -223, 3, .75], [13, -231.4, 3, .8], [-12, -221, 3, .8], [-20, -217, 0, .6], [14, -238, 3, .85], [16.6, -229.6, 3, .8], [-27, -222, 3, .9], [-31, -216, 3, .85], [-50, -240, 3, .9], [-58, -232, 6, .9], [-64, -244, 6, .95], [-60, -222, 3, .9],
    [-46, -267.2, 5, .85], [-46.8, -269, 5, 1.05], [21, -283.6, 0, .55], [24.4, -285.6, 0, .55], [28, -287, 0, .5], [32, -288.6, 0, .55],
  ],
  hedges: [{ line: [[20.4, -287.4], [27, -291], [38, -291]], size: .5 }, { line: [bare.at(69, -19), bare.at(52, -19.8), bare.at(25, -22.6)], size: .6 }, { line: [bare.at(68.3, -2.6), bare.at(68.3, -6.6)], size: .35 }, { line: [bare.at(68.3, -9.6), bare.at(68.3, -16), bare.at(54, -16.9), bare.at(40, -18.4)], size: .35 }],
  build: k => {
    const G = k.y(...LOT), s = wallAt(G), yaw = Math.atan2(-s.u[0], -s.u[1]), stone = '#cfcdc4', mid = s.at(1.9, 7.9), rise = FLOOR / 28, base = G
    // 큰 계단 스물여덟 단, 가운데 참
    k.tiers(mid[0], mid[1], 14.4, 14, .335, rise, yaw, stone, 1.2, base); { const p = s.at(1.9 + 14 * .335 + 1.2, 7.9); k.tiers(p[0], p[1], 14.4, 14, .335, rise, yaw, stone, .6, base + 14 * rise) }
    k.platform([s.at(12.3, .6), s.at(21.6, .6), s.at(21.6, 15.1), s.at(12.3, 15.1)], G + FLOOR, 'stone', stone, 6)
    for (const [m0, m1, h0, h1] of [[1.6, 6.8, .9, 3], [6.8, 8, 3, 3], [8, 12.8, 3, FLOOR + .9], [12.8, 21.6, FLOOR + .9, FLOOR + .9]] as const) k.lean(s.at(m0, 15.3), s.at(m1, 15.3), .4, G + h0, G + h1, '#d9d9d4', undefined, { cap: '#e6e6e1', from: G - 2 })
    { const p = s.at(6.6, 15.3); k.b.box(.5, .5, .06, p[0] - s.n[0] * .24, G + 2.4, p[1] - s.n[1] * .24, '#e4a9a0', s.yaw) } { const p = s.at(.4, 15.4); k.b.box(.5, 1.1, .3, p[0], G + .5, p[1], '#dfe8ee', s.yaw) }
    // 주차장 서쪽 끝: 골진 콘크리트 옹벽 사이로 산으로 오르는 계단
    const e = side(s.at(69.4, -2), s.at(69.4, -16.6), s.at(75, -8), G), rib = '#a7a59b', cap = '#8f8d84', y = 2.55
    const ribs = (a: Point, c: Point, h0: number, h1: number) => { k.lean(a, c, .5, G + h0, G + h1, rib, undefined, { cap, from: G - 1.5 }); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), w = side(a, c, [a[0] + e.n[0], a[1] + e.n[1]], G); for (let m = .3; m < d; m += .42) { const h = h0 + (h1 - h0) * m / d - .15; w.box(k.b, m - .07, m + .07, -.5, h, -.32, -.2, '#97958b') } }
    ribs(e.at(-4.5), e.at(5.6), y, y); ribs(e.at(7.7), e.at(14.8), y, 4.1); ribs(e.at(14.8), s.at(52, -17.6), 4.1, 2.4); ribs(s.at(52, -17.6), s.at(30, -20.4), 2.4, .9)
    { const p = e.at(6.65, 0); k.tiers(p[0], p[1], 2, 15, .32, y / 15, Math.atan2(-e.n[0], -e.n[1]), '#8c897f', .8, G); for (const m of [5.6, 7.7]) k.lean(e.at(m, 0), e.at(m, 5.4), .35, G + y, G + y + .5, rib, undefined, { from: G - 1 }) }
    // 뒷문으로 내려가는 길과 검은 난간
    const h = k.y(18, -226); k.bridge([11.6, -226.6], [5.4, -231.6], 2.6, k.y(11.6, -226.6), h - 2.4, '#c9c4b4', '#c4c1b6')
  },
}
