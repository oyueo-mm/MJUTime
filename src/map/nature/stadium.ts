import type { Point } from '../campus'
import { inRing } from '../geo'
import { net } from './net'
import { close, goals, tower } from './goals'
import { slab } from '../works'
import type { Yard } from '../yards'
import { curb } from './curb'
import { dashes, hump, kerb, line, row, YELLOW, type Tree } from './draw'

/** 종합운동장: 서쪽을 따라 휘어진 관중석. 자리와 색은 항공사진, 단 수는 항공사진에서 세었고 높이는 어림 */
const LOW: Point[] = [[278, -270], [273, -258], [272, -246], [277, -231], [288, -212], [302, -192], [315, -172], [330, -153], [342, -141], [358, -132], [380, -127]]
const HIGH: Point[] = [[268, -277], [260.8, -263], [256.4, -245], [256.6, -228], [268.4, -207.4], [285, -185], [299, -165], [314, -146], [327, -129], [345, -118], [379, -115.6]]
/** 관중석 바깥 보도와, 넓게 터진 세거리 두 곳. 자리는 항공사진 */
const PATH: Point[] = [[258.4, -214], [262.6, -211], [269, -204.5], [283, -183.6], [296.6, -163.5], [305.6, -149.6], [311.6, -141], [318.4, -130.6], [324, -124.4], [331, -120.2], [340, -117], [350, -115.4], [360, -114.8], [370, -115.2], [382, -118.6]]
const OUT: Point[] = PATH.map(([x, z], i) => { const a = PATH[Math.max(0, i - 1)], c = PATH[Math.min(PATH.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [x - (c[1] - a[1]) / d * 1.8, z + (c[0] - a[0]) / d * 1.8] })
const CROSS: Point[] = [[205, -176.8], [238, -198.8], [242.4, -203], [245, -210], [246, -217], [257, -217], ...OUT.slice(0, 4), [274, -178], [264, -187.4], [259, -193], [253, -195.4], [245.8, -192.2], [202.5, -163.4]]
const FORK: Point[] = [[291.7, -148.4], ...OUT.slice(5), [382, -110], [376, -105.6], [364, -105.4], [348.4, -105.4], [346.6, -103.4], [349, -96], [353, -88.4], [346, -84], [339, -91], [331, -100.6], [326, -102.6], [320.6, -102], [320.4, -106], [316, -110]]
/** 운동장 북서쪽 넓은 굽잇길: 동쪽 가장자리, 북쪽 가장자리. 자리는 항공사진 */
const BEND_E: Point[] = [[272, -279.6], [266.4, -276.6], [262.4, -271.4], [259.4, -265.4], [257, -259.4], [255.4, -252], [254.4, -245], [254, -236], [254.4, -228], [255.4, -220.4], [256.6, -215.4]], BEND_N: Point[] = [[226, -289.8], [232, -288.2], [240, -285.2], [246, -283.4], [254, -283.2], [261, -285.6], [268, -289], [273, -291.4]]
const BEND: Point[] = [...BEND_N, ...BEND_E, [247.4, -215.6], [246.8, -222], [246.2, -230], [246.4, -247], [243.6, -255], [241.8, -261], [241.8, -266], [240, -271], [236.6, -275.4], [226, -279.2]]
/** 운동장 북문: 찻길 안쪽 가장자리에 바로 선 흰 철망과 미닫이문. 자리는 항공사진과 거리 사진 */
const NORTH: Point[] = [[273.4, -279.8], [278, -283.6], [285, -287], [291, -289.9], [296, -291.6], [302, -292.4], [308, -292.5], [314, -292.7]], GATE: Point = [318, -296.3]
/** 운동장 뒷길 쪽 낮은 담 */
export const BACKWALL: Point[] = [[322, -295], [326, -292], [341, -289.4], [355, -281.4], [366.4, -268], [382, -242.6], [395.6, -221.4], [410, -197.6], [417, -184]]
/** 찻길 서쪽 가장자리 잔디 띠 */
const VERGE: Point[] = [[264, -187.4], [274, -178], [283, -162], [291.7, -148.4], [288, -146.6], [281.2, -160.6], [272.4, -176.4], [262.4, -186]]
const N = 30
/** 구역 경계의 통로와 자리 색. 자리는 항공사진. 색 없는 곳은 맨 콘크리트 */
const PART: [number, string | null][] = [[0, null], [2, null], [4, null], [5.85, null], [7.85, '#5f9fc0'], [9.6, '#6f9f86'], [13.3, '#bd8250'], [16.9, '#6f9f86'], [21, '#5f93b5'], [22.8, null], [24.7, null], [27.3, null], [N, null]]
/** 맨 윗단의 뒤 끝. 바깥 철망(1.09) 바로 앞까지라 사이에 틈이 없다 */
const RIM = 1.085
/** 단: 앞 통로, 아래 아홉 줄, 가운데 통로, 위 아홉 줄, 꼭대기 턱. [앞, 뒤, 몇 번째 높이] */
const TIER: [number, number, number][] = (() => { const out: [number, number, number][] = [[0, .09, 0]], w = .046; for (let r = 1; r < 10; r++) out.push([.09 + (r - 1) * w, .09 + r * w, r]); const mid = .09 + 9 * w, up = mid + .075; out.push([mid, up, 10]); for (let r = 0; r < 9; r++) out.push([up + r * w, r === 8 ? RIM : up + (r + 1) * w, 11 + r]); return out })()
const STEPS = 19, WALL = 1.5, AISLE = .11
const walk = (line: Point[], f: number): Point => { const d = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])); let s = f * d.reduce((a, b) => a + b, 0), i = 0; while (i < d.length - 1 && s > d[i]) s -= d[i++]; const t = Math.min(1, s / d[i]); return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t] }
/** 통로가 비스듬한 만큼 뒤쪽 자리를 옮긴다 [앞, 뒤] */
const LEAN: [number, number][] = [[0, 0], [5.85, 6.7], [7.85, 8.76], [9.6, 10.4], [13.3, 13.6], [16.9, 17], [21, 19.93], [22.8, 21.65], [24.7, 23.1], [27.3, 25.3], [N, N]]
const rear = (f: number) => { const i = Math.max(1, LEAN.findIndex(q => q[0] >= f)), [a, b] = LEAN[i - 1], [c, d] = LEAN[i]; return b + (d - b) * (f - a) / (c - a) }
const spot = (i: number, t: number): Point => { const f = Math.max(0, Math.min(N, i)), a = walk(LOW, f / N), c = walk(HIGH, rear(f) / N); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t] }
/** 보도와 철망 사이 흙에 선 메타세쿼이아 */
const ROADSIDE: Point[] = Array.from({ length: 9 }, (_, i) => { const f = .08 + i * .073, a = walk(PATH, f), c = walk(PATH, f + .01), d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [a[0] + (c[1] - a[1]) / d * 1.5, a[1] - (c[0] - a[0]) / d * 1.5] })
/** 보도와 관중석 사이 흙 띠 */
export const BANK: Point[] = [...PATH.slice(1, 12), ...[...HIGH].slice(5, 11).reverse()]
/** 보도에서 들머리 셋으로 가는 돌판 길 */
export const ENTRY: Point[][] = [9.6, 13.3, 21].map(f => {
  const line = Array.from({ length: 101 }, (_, i) => walk(PATH, i / 100)), near = (p: Point) => line.reduce((best, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? q : best), a = spot(f - .35, 1.08), c = spot(f + .35, 1.08); return [a, c, near(c), near(a)]
})
export const stadium: Partial<Yard> = {
  trees: [...ROADSIDE.filter(p => !ENTRY.some(ring => inRing(...p, ring))).map(([x, z], i): Tree => [x, z, 7, 1.02 + i % 3 * .06]), ...row([267.4, -181.4], [286.6, -151.4], 7, 8, .9), ...row([353.4, -283], [404.4, -205.6], 20, 7, 1.05), ...row([284, -285], [312, -290.4], 8, 0, 1.15), ...row([326, -294.6], [345, -291], 5, 7, 1.15)],
  floors: [{ ring: [...NORTH, GATE, [322, -300], [311, -298.8], [301, -295.8], [292, -291.8], [283, -290], [273, -286]], look: 'asphalt' }, { ring: [...NORTH.slice(2), GATE, [322, -294.6], [326, -291], [312, -287.4], [298, -282.8], [287, -276.8]], look: 'soil' }, { ring: BEND, look: 'asphalt' }, { ring: [...BEND_E.slice(1), ...[...BEND_E].slice(1).reverse().map(([x, z], i): Point => [x + 1.3, z - (i > 6 ? .7 : 0)])], look: 'brick' }, { ring: [...BEND_N.slice(0, 6), [260, -287.4], [254, -285.9], [248, -286.5], [240, -289.4], [232, -291.8], [226, -290.6]], look: 'brick' }, { ring: CROSS, look: 'asphalt' }, { ring: [...OUT.slice(3, 6), [291.7, -148.4], [283, -162], [274, -178]], look: 'asphalt' }, { ring: FORK, look: 'asphalt' }, { ring: [...PATH, ...[...OUT].reverse()], look: 'stone' }, { ring: [...PATH.slice(10), ...[...OUT].slice(10).reverse()], look: 'brick' }, { ring: [[348.4, -105.2], [364, -105], [364, -97.6], [354.6, -88.6], [349.4, -96], [347, -103.2]], look: 'grass' }, { ring: [[245.8, -192], [253, -195], [258.4, -192.8], [263.6, -187], [261, -185], [256.6, -190], [252.6, -192], [247.6, -190.8], [244.4, -189.4]], look: 'stone' }, { ring: [[288, -146.6], [291.7, -148.4], [316, -110], [317.4, -106.6], [313.4, -106.4]], look: 'turf' }, { ring: [[284.6, -148.6], [287.6, -147], [313.2, -106.2], [317, -101.4], [314.4, -100.4], [310, -106.6]], look: 'stone' },
    // 길 서쪽 잔디 띠와 그 안쪽 보도
    { ring: VERGE, look: 'grass' }, { ring: BANK, look: 'soil' }, { ring: [[260.8, -184.8], [262.4, -186], [272.4, -176.4], [281.2, -160.6], [288, -150], [286, -148.4], [279.2, -159.4], [270.4, -175]], look: 'stone' }],
  lines: [line(NORTH.slice(2).map(([x, z]): Point => [x, z - .5]), .12, YELLOW), kerb(...BEND_E), kerb(...BEND_N), kerb([247.4, -215.6], [246.8, -222], [246.2, -230], [246.4, -247], [243.6, -255], [241.8, -261], [241.8, -266], [240, -271], [236.6, -275.4]), line(BEND_E.slice(1).map(([x, z]): Point => [x - .6, z]), .12, YELLOW), line([[251, -217.4], [250.2, -230], [250.4, -243], [250, -250]], .13, YELLOW), ...dashes([249.6, -252], [246, -272], 1.2, 2.6), ...dashes([246, -272], [234, -283], 1.2, 2.6), line([[262, -284.6], [265.4, -278]], .3), kerb([238, -198.8], ...CROSS.slice(2, 5)), kerb([245.8, -192.2], [253, -195.4], [259, -193], [264, -187.4]), kerb(...OUT), ...hump([232.6, -194.4], [237.6, -188.8], [3.2, -2], 7), kerb([264, -187.4], [274, -178], [283, -162], [291.7, -148.4], [316, -110]), line([[271.6, -186.6], [280.6, -173.2], [289.4, -159], [302, -140], [316.6, -117]], .13, YELLOW), line([[265, -187.4], [274.5, -178.2], [283.5, -162.2], [292.2, -148.6], [316.4, -110.4]], .12, YELLOW), line(OUT.slice(2, 9).map(([x, z]): Point => [x - .5, z + .35]), .12, YELLOW), ...dashes([279, -181], [306.6, -140], 2.4, 5), ...hump([260.6, -189.6], [270, -196], [2.4, 3.6], 8)],
  clear: [BEND, [[252, -240], [270, -282], [280, -276], [262, -240], [262, -218], [252, -218]], [[238, -292], [262, -290], [262, -282], [238, -282]], [...CROSS.slice(0, 2), [234, -206], [238, -218], ...CROSS.slice(5, 15), [262, -184], [257, -188], [250, -188], [240, -182], [208, -163]], FORK, [...PATH.slice(5), [380, -104], [345, -104]], [...LOW, ...[...HIGH].reverse()], [[256, -214], [268, -213], [275, -202], [303, -162], [332, -126], [322, -117], [294, -148], [276, -176], [262, -196]], [[262, -190], [272, -178], [282, -160], [295, -152], [322, -110], [306, -101], [284, -140], [276, -156]]],
  build: k => {
    const field = k.y(300, -215), ground = Array.from({ length: N + 1 }, (_, i) => Math.max(...[1, 1.07, 1.13].map(t => k.y(...spot(i, t)))) + .04)
    const rim = (f: number) => { const at = (i: number) => { const n = Math.max(0, Math.min(N, i)); return (ground[Math.max(0, n - 1)] + ground[n] * 2 + ground[Math.min(N, n + 1)]) / 4 }, i = Math.min(N - 1, Math.floor(f)); return at(i) + (at(i + 1) - at(i)) * (f - i) }
    const level = (f: number, n: number) => field + WALL + (rim(f) - field - WALL) * n / STEPS
    PART.slice(1).forEach(([to], s) => {
      const [from, color] = PART[s], n = Math.ceil((to - from) / 1.1), last = s === PART.length - 2
      for (let j = 0; j < n; j++) {
        const f0 = from + (to - from) * j / n, f1 = from + (to - from) * (j + 1) / n, a = spot(f0, 0), c = spot(f0, 1), e = spot(f1, 0), g = spot(f1, 1), d = Math.hypot((c[0] + g[0] - a[0] - e[0]) / 2, (c[1] + g[1] - a[1] - e[1]) / 2)
        // 통로는 구역 경계 양쪽 반씩. 줄마다 반 단을 더 놓는다
        const left = j === 0 && s > 0 ? f0 + AISLE : f0, right = j === n - 1 && !last ? f1 - AISLE : f1
        for (const [t0, t1, r] of TIER) {
          const room = s === 6 && t0 > .56 && t1 < .81; if (room && j && j < n - 1) continue // 본부석 방 속은 비운다
          const lo = room && j ? 16.62 : f0, hi = room && !j ? 13.58 : f1, t = (t0 + t1) / 2, y0 = level(lo, r), y1 = level(hi, r); k.b.add(slab(spot(lo, t), spot(hi, t), (t1 - t0) * d + .02, [field - 1, field - 1], [y0, y1]), r === 0 || r === 10 ? '#c9c0aa' : r % 2 ? '#b5a98f' : '#c2b79e')
          if (r === STEPS) continue
          for (const [u, v] of [[f0, left], [right, f1]]) if (v - u > .01) { const b = t1 - .012; k.b.add(slab(spot(u, b), spot(v, b), .024 * d + .02, [level(u, r) - .1, level(v, r) - .1], [level(u, r + .5), level(v, r + .5)]), '#d2c8a6') }
          if (color && r && r !== 10 && !(s === 6 && r > 10)) { const at = t0 + .012; k.b.add(slab(spot(left, at), spot(right, at), .4, [y0, y1], [y0 + .1, y1 + .1]), color) }
        }
        // 앞 벽과 양 끝 옆면은 막혀 있다
        const shut = (u: number, v: number, t0: number, t1: number, r: number) => k.blocks.push({ ring: [spot(u, t0), spot(v, t0), spot(v, t1), spot(u, t1)], top: level(u, r) - .06, bottom: field - 2 }); shut(f0, f1, 0, .02, 0)
        if (!f0) for (const [t0, t1, r] of TIER) shut(0, .05, t0, t1, r); if (f1 === N) for (const [t0, t1, r] of TIER) shut(N - .05, N, t0, t1, r)
        k.deck([spot(f0 - .02, 0), spot(f1 + .02, 0), spot(f1 + .02, RIM), spot(f0 - .02, RIM)], (x, z) => {
          // 비뚤어진 네모 안의 자리: 옆으로 u, 뒤로 t를 번갈아 맞춘다
          const on = (p: Point, q: Point) => ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2), mix = (p: Point, q: Point, m: number): Point => [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]
          let u = .5, t = 0; for (let i = 0; i < 4; i++) { t = Math.max(0, Math.min(RIM - .001, on(mix(a, e, u), mix(c, g, u)))); u = Math.max(0, Math.min(1, on(mix(a, c, t), mix(e, g, t)))) } const f = f0 + (f1 - f0) * u
          const row = TIER.find(q => t < q[1]) ?? TIER[TIER.length - 1]; return level(f, row[2] + (row[2] < STEPS && t > row[1] - .024 && (f < left || f > right) ? .5 : 0))
        })
      }
    })
    // 앞 벽 아래에서 앞 통로로 오르는 계단 둘
    for (const [f0, way] of [[5.1, 1], [24.9, -1]]) for (let i = 0; i < 8; i++) { const f = f0 + way * i * .09, deep = i === 7 ? 1.5 : .6, [x, z] = spot(f + (i === 7 ? way * .07 : 0), 0), a = spot(f - .1, 0), c = spot(f + .1, 0), o = spot(f, 1), d = Math.hypot(o[0] - x, o[1] - z), top = level(f0 + way * .63, 0) - field; k.box(x - (o[0] - x) / d * .75, z - (o[1] - z) / d * .75, deep, top * (i + 1) / 8, 1.6, '#c9c6bb', -Math.atan2(c[1] - a[1], c[0] - a[0]), 0, true) }
    // 가운데 본부석: 아래는 나무 의자, 위는 상아색 방, 앞은 하늘색 지붕
    { const part = (r0: number, r1: number, y0: number, y1: number, tone: string, e0 = 13.55, e1 = 16.65) => { const m = (e0 + e1) / 2, a = spot(e0, (r0 + r1) / 2), c = spot(e1, (r0 + r1) / 2), u = spot(m, r0), v = spot(m, r1); k.b.add(slab(a, c, Math.hypot(v[0] - u[0], v[1] - u[1]), [field + y0, field + y0], [field + y1, field + y1]), tone); return [spot(e0, r0), spot(e1, r0), spot(e1, r1), spot(e0, r1)] }
      const room = part(.56, .8, 0, 7.8, '#ded7c4'); k.blocks.push({ ring: room, top: field + 8.1, bottom: field }); part(.545, .815, 7.8, 8.05, '#f1ecd8', 13.45, 16.75); part(.555, .56, 5.8, 7.3, '#5f868c', 13.8, 16.4)
      // 지붕은 짙은 파랑 골판이고, 찻길 쪽으로 치마처럼 2m 가까이 내려온다(2025년 거리뷰)
      part(.02, .27, 8.75, 9.05, '#2f86d2', 13.6, 16.6); part(.265, .285, 7.1, 9.05, '#2b7cc6', 13.6, 16.6); for (let i = 0; i <= 20; i++) part(.285, .29, 7.1, 9.05, '#236bad', 13.6 + i * .148, 13.63 + i * .148); part(.015, .03, 8.3, 9.05, '#2b7cc6', 13.6, 16.6); for (const o of [13.8, 14.7, 15.5, 16.4]) for (const t of [.05, .22]) { const [x, z] = spot(o, t); k.b.box(.2, 7.4, .2, x, field + 5.2, z, '#d5d8d6'); k.solid(x, z, .25, .25, 0, field + 8, field) } }
    // 보도와 관중석 사이 철망(들머리 셋은 열려 있다), 나무 밑 돌 의자
    for (const [a, c] of [[0, 9.3], [9.9, 13], [13.6, 20.7], [21.3, 30]]) { const n = Math.ceil((c - a) / 2), mesh = Array.from({ length: n + 1 }, (_, i) => spot(a + (c - a) * i / n, 1.09)); k.fence(mesh, 2.3, '#aab2b4', 2.6); net(k, [mesh], 2.2, '#b4bcbe', .26) }
    for (const f of [.3, .36, .42, .56, .62]) { const [x, z] = walk(PATH, f), [u, v] = walk(PATH, f + .01); k.box(x + .5, z - .3, 1.8, .45, .5, '#cfccc3', -Math.atan2(v - z, u - x), 0, true) }
    k.fence([[227, -288.8], [232, -291.6], [240, -289.2], [248, -286.3], [254, -285.7], [259.9, -286.8]], 1.15, '#8d8478', 2)
    // 조명탑. 서쪽 둘은 항공사진 자리, 동쪽 둘은 짐작
    for (const [x, z] of [[284.6, -218.6], [331.6, -150.6], [361.6, -276.4], [407.6, -204]] as Point[]) tower(k, x, z, -.955, 17, 3.8)
    curb(k, OUT, []); curb(k, BEND_E.slice(1), [])
    // 북동쪽 길가 잔디의 흰 콘크리트 함
    { const x = 360.4, z = -277.9, yaw = 1.99, s = Math.sin(yaw), c = Math.cos(yaw), y = k.y(x, z); k.box(x, z, 2.3, 2, 1, '#eef0ee', yaw, 0, true); k.box(x, z, 2.5, .3, 1.2, '#e2e4e1', yaw); k.b.box(.46, .46, .04, x + s * .5, y + 1.45, z + c * .5, '#22272a', yaw); for (const o of [-.08, .08]) k.b.box(.025, .46, .05, x + s * .52 + c * o, y + 1.45, z + c * .52 - s * o, '#d5d8d6', yaw) }
    k.fence(NORTH, 1.75, '#e9ecea', 2.4); k.fence([NORTH[7], GATE], 1.9, '#e9ecea', 1.3); net(k, [[...NORTH, GATE]], 1.75, '#eef1ef', .24); k.box(315.4, -294.1, 1.1, .5, .05, '#f3f3f0', .73, .9); for (const p of [NORTH[7], GATE]) k.box(p[0], p[1], .16, 2.3, .16, '#e2e6e4', 0, 0, true)
    const edge: Point[] = [GATE, ...BACKWALL], flat = k.y(345, -215) + .75, top = (p: Point) => p[0] > 330 && p[0] < 402 ? flat : k.y(...p) + .75; k.fence(edge, 3.6, '#8b9a96', 3.2); for (let i = 1; i < edge.length; i++) { const [a, c] = [edge[i - 1], edge[i]], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 3), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]; for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n); k.lean(p, q, .32, top(p), top(q), '#b4aea1', undefined, { cap: '#c2bdb0' }) } } net(k, [edge], 3.5, '#9fb0aa', .22)
    // 축구 골대 둘, 북쪽 반달 잔디 옆에 세워 둔 골대 하나(2025년 거리뷰와 항공사진에 모두 있음)
    { const { fine, close: shut } = close(k, [335, -212]); goals(k, fine, [{ at: [317.9, -256], back: [-.577, -.817], w: 7.32, h: 2.44, deep: 2 }, { at: [379.6, -169.6], back: [.577, .817], w: 7.32, h: 2.44, deep: 2 }, { at: [296.4, -256.2], back: [-.815, .58], w: 7.32, h: 2.44, deep: 2 }]); shut() }
    // 들머리 셋: 높은 기둥 둘과 안으로 열린 문짝
    for (const [a, c] of [[9.3, 9.9], [13, 13.6], [20.7, 21.3]]) { const p = spot(a, 1.09), q = spot(c, 1.09), r = spot(c, 1.02), d = Math.hypot(q[0] - r[0], q[1] - r[1]), e: Point = [q[0] + (r[0] - q[0]) / d * 1.5, q[1] + (r[1] - q[1]) / d * 1.5]; for (const [x, z] of [p, q]) k.b.box(.13, 2.7, .13, x, k.y(x, z) + 1.35, z, '#9aa3a6'); k.fence([q, e], 2.2, '#aab2b4', .8); net(k, [[q, e]], 2.15, '#b4bcbe', .3) }
    // 관중석 양 끝, 철망 안쪽의 쇠 가드레일
    for (const [from, to] of [[.6, 8.6], [22.4, 29.4]]) { const n = Math.ceil((to - from) / .8), at = (i: number) => spot(from + (to - from) * i / n, 1.03); for (let i = 0; i < n; i++) { const a = at(i), c = at(i + 1), ya = k.y(...a), yc = k.y(...c); k.b.add(slab(a, c, .05, [ya + .5, yc + .5], [ya + .8, yc + .8]), '#a8b0b1'); if (!(i % 2)) k.b.box(.14, .8, .14, a[0], ya + .38, a[1], '#7d6f62') } }
    // 남동쪽 들머리 옆 울타리의 알림판과 현수막
    { const a = spot(11.6, 1.105), c = spot(11.65, 1.105); k.banner('pets', a[0], a[1], 2, 1.1, 1.75, -Math.atan2(c[1] - a[1], c[0] - a[0]), { base: k.y(...a), sag: .015, back: .16 }) }
    for (const [f, w, h, up, text, tone, back] of [[18.2, .9, .55, 1.3, '출입 주의', '#2a2a26', '#efc52f']] as [number, number, number, number, string, string, string][]) { const a = spot(f, 1.105), c = spot(f + .05, 1.105), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), s = Math.sin(yaw), t = Math.cos(yaw); k.b.box(w, h, .03, a[0], k.y(...a) + up, a[1], back, yaw); k.sign(text, a[0] + s * .04, a[1] + t * .04, up, h * (w > 1 ? .2 : .28), yaw, tone) }
  },
}
