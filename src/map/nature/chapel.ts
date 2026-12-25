import * as THREE from 'three'
import type { Point } from '../campus'
import type { Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { bars, grove, kerb, line, row, YELLOW } from './draw'
import { arc, side } from './side'

/** 60주년채플관. 주차장 쪽 긴 벽을 기준으로 거리뷰 다섯 자리에서 쟀다. 0은 주차장 바닥 */
const A: Point = [12.5, -302.5], B: Point = [-45, -264.8], IN: Point = [-12.4, -258.8], R = 21.9
const wallAt = (y = 0) => side(A, B, IN, y), bare = wallAt(), LOT = bare.at(40, -4), FLOOR = 4.4
const drum: Point[] = [bare.at(29.5, 7), bare.at(60, 7), ...arc(IN[0], IN[1], R, 192, -64, 26)]
const MODULE = 4.97, first = 26.6

export function chapel(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, G = foot(LOT), s = wallAt(G), stone = '#c4c2b8', white = '#d5d6d2', dark = '#5f6365', tile = '#5b6064'
  // 아래 덩어리: 거친 돌, 짙은 벽돌 띠, 흰 돌판, 짙은 띠, 둥근 돌 테
  const low = s.quad(21.5, 67.5, 0, 9); wall([low], G - .1, G + 2.04, 'chapelrock', { down: true }); wall([s.quad(21.5, 67.5, -.04, 9)], G + 2.04, G + 2.83, 'greybrick'); wall([low], G + 2.83, G + 6.2, 'solid'); wall([s.quad(21.5, 67.5, -.06, 9)], G + 6.2, G + 6.7, 'greybrick'); s.box(b, 21.3, 67.7, 6.7, 6.95, -.25, .5, '#dfe0dc'); roof([low], G + 6.72, '#c9cbc7', white, 0)
  { // 벽 위에 얹은 둥근 돌 테. 3m마다 이음매
    const tube = (m0: number, m1: number, r: number, tone: string) => { const [x, z] = s.at((m0 + m1) / 2, -.02); b.add(new THREE.CylinderGeometry(r, r, m1 - m0, 10, 1, true).rotateZ(Math.PI / 2).rotateY(s.yaw).translate(x, G + 7.2, z), tone) }
    tube(21.4, 67.6, .36, '#d9dad6'); for (let m = 22.9; m < 67.5; m += 3) tube(m - .025, m + .025, .372, '#a9aba7') }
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
  for (const [m0, m1, h] of steps) { // 돌 턱, 거친 돌, 짙은 벽돌 띠, 흰 회벽, 기와
    const rough = Math.max(.45, Math.min(2.04, h - 1.75)), band = Math.min(rough + .8, h - .75); wall([s.quad(m0, m1, 0, .7)], G - .6, G + rough, rough > .5 ? 'chapelrock' : 'solid'); wall([s.quad(m0, m1, -.02, .72)], G + rough, G + band, 'greybrick'); wall([s.quad(m0, m1, 0, .7)], G + band, G + h - .3, 'solid')
    s.box(b, m0 - .1, m1 + .1, h - .36, h - .22, -.1, .8, dark); s.prism(b, [[m0 - .12, h - .22], [m1 + .12, h - .22], [m1 + .12, h - .1], [m0 - .12, h - .1]], -.26, .96, tile); s.box(b, m0 - .08, m1 + .08, h - .1, h + .04, -.06, .76, tile); s.box(b, m0 - .2, m1 + .2, h + .04, h + .2, .22, .48, '#4c5256'); s.box(b, m0 - .26, m0 + .08, h + .1, h + .46, .2, .5, '#4c5256')
    for (let m = m0; m < m1; m += .7) s.box(b, m - .1, m + .1, h - .2, h - .02, -.3, 1, '#777d80'); solids.push({ ring: s.quad(m0, m1, 0, .7), top: G + h }) }
  // 서쪽 끝에서 언덕으로 꺾여 오르는 기와 담
  for (const [k0, k1, h] of [[0, 4, 6.6], [4, 8.6, 7.4]] as const) { s.box(b, 67.3, 68.1, -1, h, k0, k1, white); s.box(b, 67, 68.4, h, h + .2, k0 - .15, k1 + .15, tile); s.box(b, 67.5, 67.9, h + .2, h + .4, k0 - .15, k1 + .15, '#4c5256') }
  // 학생회관 뒷길에서 들어오는 작은 문
  { const q: Point[] = [[-3.6, -238.6], [2.4, -242.4], [8, -233.4], [2.4, -229.8]], y = foot([18, -226]), e = side(q[3], q[2], [0, -240], y - 2.4); wall([q], y - 5, y + 1.5, 'solid', { down: true }); roof([q], y + 1.5, '#c9cbc7', '#dfe0dc', .2); e.box(b, 1, 5.6, 0, 2.7, -.08, .1, '#2d3335'); e.window(b, 2.5, .05, 2.4, 2.5, { split: [.5], rows: [.8], k: -.1 }); e.box(b, .1, 6.6, 3.2, 3.45, -1.2, .1, '#dfe0dc'); solids.push({ ring: q, top: y + 1.5 }) }
  solids.push({ ring: low, top: G + 6.7 }, { ring: s.quad(21.7, 68, 2.2, 9), top: G + 9.7 }, { ring: s.quad(27, 63, 4.6, 9), top: G + 14.1 }, { ring: s.quad(21.5, 30, 0, 10), top: G + 7.4 }, { ring: drum, top })
  return { base: G, top: top + 2, roof: top }
}

const stalls = (m0: number, m1: number, k0: number, k1: number) => Array.from({ length: Math.round((m1 - m0) / 2.55) + 1 }, (_, i) => line([bare.at(m0 + i * 2.55, k0), bare.at(m0 + i * 2.55, k1)], .12))
/** 길과 주차장 사이 심은 띠. 항공사진에서 잰 윤곽 */
const ISLAND: Point[] = [bare.at(67.5, -19.8), bare.at(16, -19.8), bare.at(13.9, -20.4), bare.at(13.1, -22), bare.at(14, -23.8), bare.at(16.4, -24.6), bare.at(50, -25), bare.at(67.5, -26)]
/** 채플관 앞 주차장, 큰 계단, 앞 정원, 언덕 */
export const chapelYard: Partial<Yard> = {
  floors: [{ ring: [bare.at(-7, -2.4), bare.at(66, -2.4), bare.at(66, -20), bare.at(-2, -20)], look: 'asphalt' }, { ring: bare.quad(1, 67.6, -2.4, .2), look: 'tan' }, { ring: [bare.at(66, -2.4), bare.at(69.6, -2.4), bare.at(69.6, -20), bare.at(66, -20)], look: 'grass' },
    // 큰 계단 앞 보도블록 마당
    { ring: [bare.at(2, 0), [8.6, -307], [10, -309], [13, -310], [20, -308.6], [22.6, -305], [24, -303], [33, -303.6], [33, -291.6], [24, -290.4], [18, -291.8], [14, -288]], look: 'tan' }, { ring: ISLAND, look: 'grass' }],
  lines: [kerb(bare.at(1, -2.4), bare.at(66, -2.4), bare.at(66, -20)), kerb(bare.at(1, -2.4), [8.6, -307], [10, -309], [13, -310], [20, -308.6], [22.6, -305], [24, -303]), kerb(...ISLAND), ...stalls(5.4, 64.2, -3, -8.3), line([bare.at(5.4, -8.3), bare.at(64.4, -8.3)], .12), ...stalls(15.4, 64.4, -14.5, -19.5), line([bare.at(15.4, -14.5), bare.at(64.4, -14.5)], .12),
    // 장애인 칸, 들머리 횡단보도
    line([bare.at(6.7, -3.3), bare.at(6.7, -8.1)], 2.3, '#5b8fbe'), ...bars([3.2, -316], [6, -309.6], [3.2, 1], 5, .5),
    // 오르막 찻길의 미끄럼막이 띠와 가운데 노란 줄, 벽돌 깐 건널목
    ...Array.from({ length: 22 }, (_, i) => 14 + i * 2.2).filter(m => Math.abs(m - 50) > 2.4).map(m => line([bare.at(m, -25.8), bare.at(m, -32.6)], 1.1, '#686b69')), line([bare.at(50, -25.6), bare.at(50, -32.8)], 3.4, '#b39a78'), line([bare.at(15, -29.2), bare.at(47, -29.2)], .14, YELLOW)],
  clear: [[bare.at(-9, -4), bare.at(72, -3), bare.at(72, -27), bare.at(24, -26), bare.at(-2, -18)], bare.quad(-9, 30, -3, 13), [[8, -310], [21, -310], [34, -304], [36, -290], [18, -291], [10, -300]], [[-8, -246], [4, -246], [22, -226], [16, -222], [-4, -232]], [[-46, -262], [-36, -240], [-20, -234], [2, -236], [12, -250], [10, -266], [0, -280], [18, -290], [16, -304], [-50, -268]]],
  trees: [
    ...row(bare.at(17, -22), bare.at(65, -22.8), 6, 1, 1.15),
    // 계단 옆 비탈의 떨기나무와 앞 정원의 둥글게 깎은 향나무
    [7, -281.6, 8, .5], [10.6, -284, 8, .55], [5.4, -276.6, 0, .6], [12.6, -280, 0, .6], [17.2, -286.6, 5, 1.05], [22.6, -288, 5, .78], [27, -288, 5, .7], [31.2, -289.6, 5, .8], [34.6, -289.4, 5, .72],
    ...grove([[13, -274], [30, -279], [48, -268], [46, -246], [34, -236], [22, -234], [14, -246]], 7.4, [3, 3, 0], 1.18), ...row([-46, -262], [-40, -252], 3, 0, .9), ...row([-53, -263], [-49, -252], 3, 0, 1),
    [-3, -223, 3, .75], [13, -231.4, 3, .8], [-12, -221, 3, .8], [-20, -217, 0, .6], [14, -238, 3, .85], [16.6, -229.6, 3, .8], [-27, -222, 3, .9], [-31, -216, 3, .85], [-50, -240, 3, .9], [-58, -232, 6, .9], [-64, -244, 6, .95], [-60, -222, 3, .9],
    [...bare.at(67.8, -3.4), 5, .85], [...bare.at(67.9, -5.6), 5, 1.05],
  ],
  hedges: [{ line: [[19, -291], [27, -291.4], [35.4, -291]], size: .5, gap: .8 }, { line: [[25, -285.6], [35, -286.6]], size: 1.05, gap: 1.3 }, { line: [bare.at(66.4, -24.4), bare.at(50, -23.9), bare.at(17, -23.5)], size: .7, gap: 1.45 }, { line: [bare.at(67.4, -8), bare.at(67.4, -18)], size: .6, gap: 1.6 }],
  build: k => {
    const G = k.y(...LOT), s = wallAt(G), yaw = Math.atan2(-s.u[0], -s.u[1]), stone = '#cfcdc4', mid = s.at(1.9, 6), base = k.y(...s.at(.9, 6)), rise = (G + FLOOR - base) / 28
    // 큰 계단 스물여덟 단, 가운데 참
    k.tiers(mid[0], mid[1], 10.4, 14, .335, rise, yaw, stone, 1.2, base); { const p = s.at(1.9 + 14 * .335 + 1.2, 6); k.tiers(p[0], p[1], 10.4, 14, .335, rise, yaw, stone, .6, base + 14 * rise) }
    k.platform([s.at(12.3, .6), s.at(21.6, .6), s.at(21.6, 9.9), s.at(27, 9.9), s.at(27, 11.2), s.at(12.3, 11.2)], G + FLOOR, 'stone', stone, 6)
    for (const [m0, m1, h0, h1] of [[1.6, 6.8, .9, 3], [6.8, 8, 3, 3], [8, 12.8, 3, FLOOR + .9], [12.8, 26.6, FLOOR + .9, FLOOR + .9]] as const) k.lean(s.at(m0, 11.4), s.at(m1, 11.4), .4, G + h0, G + h1, '#d9d9d4', undefined, { cap: '#e6e6e1', from: G - 2 })
    { const p = s.at(6.6, 11.4); k.b.box(.5, .5, .06, p[0] - s.n[0] * .24, G + 2.4, p[1] - s.n[1] * .24, '#e4a9a0', s.yaw) } { const p = s.at(.4, 11.7); k.b.box(.5, 1.1, .3, p[0], G + .5, p[1], '#dfe8ee', s.yaw) }
    // 주차장 서쪽 끝: 골진 콘크리트 옹벽 사이로 산으로 오르는 계단
    const e = side(s.at(69.4, -2), s.at(69.4, -16.6), s.at(75, -8), G), rib = '#a7a59b', cap = '#8f8d84', y = 2.55
    const ribs = (a: Point, c: Point, h0: number, h1: number) => { k.lean(a, c, .5, G + h0, G + h1, rib, undefined, { cap, from: G - 1.5 }); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), w = side(a, c, [a[0] + e.n[0], a[1] + e.n[1]], G); for (let m = .3; m < d; m += .42) { const h = h0 + (h1 - h0) * m / d - .15; w.box(k.b, m - .07, m + .07, -.5, h, -.32, -.2, '#97958b') } }
    ribs(e.at(-4.5), e.at(5.6), y, y); ribs(e.at(7.7), e.at(16.6), y, 2.2)
    { const p = e.at(6.65, 0); k.tiers(p[0], p[1], 2, 15, .32, y / 15, Math.atan2(-e.n[0], -e.n[1]), '#8c897f', .8, G); for (const m of [5.6, 7.7]) k.lean(e.at(m, 0), e.at(m, 5.4), .35, G + y, G + y + .5, rib, undefined, { from: G - 1 }) }
    // 뒷문으로 내려가는 길과 검은 난간
    const h = k.y(18, -226); k.bridge([11.6, -226.6], [5.4, -231.6], 2.6, k.y(11.6, -226.6), h - 2.4, '#c9c4b4', '#c4c1b6')
  },
}
