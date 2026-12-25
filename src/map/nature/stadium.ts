import type { Point } from '../campus'
import { net } from './net'
import { slab } from '../works'
import type { Yard } from '../yards'
import { hump, kerb, row } from './draw'

/** 종합운동장: 서쪽을 따라 휘어진 관중석. 자리와 색은 항공사진, 단 수와 높이는 어림 */
const LOW: Point[] = [[278, -270], [273, -258], [272, -246], [277, -231], [288, -212], [302, -192], [315, -172], [330, -153], [342, -141], [358, -132], [380, -127]]
const HIGH: Point[] = [[268, -277], [259, -262], [257, -244], [260, -228], [271, -206], [285, -185], [299, -165], [314, -146], [327, -129], [345, -118], [379, -115.6]]
/** 관중석 바깥 보도와, 넓게 터진 세거리 두 곳. 자리는 항공사진 */
const PATH: Point[] = [[258.4, -214], [262.6, -211], [269, -204.5], [283, -183.6], [297, -163.5], [312.3, -144.6], [320, -127.4], [330, -120.6], [340, -117], [350, -115.4], [360, -114.8], [370, -115.2], [382, -118.6]]
const OUT: Point[] = PATH.map(([x, z], i) => { const a = PATH[Math.max(0, i - 1)], c = PATH[Math.min(PATH.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [x - (c[1] - a[1]) / d * 1.8, z + (c[0] - a[0]) / d * 1.8] })
const CROSS: Point[] = [[205, -176.8], [238, -198.8], [242.4, -203], [245, -210], [246, -217], [257, -217], ...OUT.slice(0, 4), [274, -178], [264, -187.4], [259, -193], [253, -195.4], [247, -194], [238, -191.5], [205, -170.7]]
const FORK: Point[] = [[291.7, -148.4], ...OUT.slice(5), [382, -110], [376, -105.6], [364, -105.4], [348.4, -105.4], [346.6, -103.4], [349, -96], [353, -88.4], [346, -84], [339, -91], [331, -100.6], [326, -102.6], [320.6, -102], [320.4, -106], [316, -110]]
const N = 30, ROWS = 12
const walk = (line: Point[], f: number): Point => { const d = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])); let s = f * d.reduce((a, b) => a + b, 0), i = 0; while (i < d.length - 1 && s > d[i]) s -= d[i++]; const t = Math.min(1, s / d[i]); return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t] }
const spot = (i: number, t: number): Point => { const a = walk(LOW, i / N), c = walk(HIGH, i / N); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t] }
/** 자리 색: 양 끝은 맨 콘크리트 */
const tone = (i: number) => i < 8 || i > 23 ? null : i < 11 || i > 20 ? '#5f93b5' : '#6f9f86'
export const stadium: Partial<Yard> = {
  trees: [...row([264.4, -210.6], [318.6, -132], 11, 7, .78), ...row([268, -181], [285, -154], 6, 8, .85), ...row([353.4, -283], [404.4, -205.6], 20, 7, 1.05), ...row([298, -288.6], [345, -291], 11, 7, 1.15)],
  floors: [{ ring: CROSS, look: 'asphalt' }, { ring: [...OUT.slice(3, 6), [291.7, -148.4], [283, -162], [274, -178]], look: 'asphalt' }, { ring: FORK, look: 'asphalt' }, { ring: [...PATH, ...[...OUT].reverse()], look: 'stone' }, { ring: [[348.4, -105.2], [364, -105], [364, -97.6], [354.6, -88.6], [349.4, -96], [347, -103.2]], look: 'grass' }, { ring: [[206, -167.6], [238, -188], [247, -193.6], [253, -195], [258.4, -192.8], [263.6, -187], [261, -185], [256.6, -190], [252.6, -192], [247.6, -190.8], [239, -185.2], [207.4, -165]], look: 'stone' }, { ring: [[288, -146.6], [291.7, -148.4], [316, -110], [310.6, -105]], look: 'turf' }, { ring: [[284, -150], [287.4, -147.4], [309.6, -105], [306.6, -103.4]], look: 'stone' }],
  lines: [kerb([238, -198.8], ...CROSS.slice(2, 5)), kerb([205, -170.7], [238, -191.5], [247, -194.6], [253, -195.4], [259, -193], [264, -187.4]), kerb(...OUT), ...hump([232.6, -194.4], [237.6, -188.8], [3.2, -2], 7), ...hump([260.6, -189.6], [270, -196], [2.4, 3.6], 8)],
  clear: [[...CROSS.slice(0, 2), [234, -206], [238, -218], ...CROSS.slice(5, 15), [262, -184], [257, -188], [250, -188], [240, -182], [208, -163]], FORK, [...PATH.slice(5), [380, -104], [345, -104]], [...LOW, ...[...HIGH].reverse()], [[256, -214], [268, -213], [275, -202], [303, -162], [332, -126], [322, -117], [294, -148], [276, -176], [262, -196]], [[262, -190], [272, -178], [282, -160], [295, -152], [322, -110], [306, -101], [284, -140], [276, -156]]],
  build: k => {
    const field = k.y(300, -215), booth = (i: number) => i === 14 || i === 15
    for (let i = 0; i < N; i++) {
      const rim = Math.max(k.y(...spot(i, 1)), k.y(...spot(i + 1, 1))) - .15, h = (r: number) => field + .5 + Math.max(2, rim - field - .5) * r / (ROWS - 1), ring = [spot(i, 0), spot(i + 1, 0), spot(i + 1, 1), spot(i, 1)], a = spot(i + .5, 0), c = spot(i + .5, 1), d = Math.hypot(c[0] - a[0], c[1] - a[1])
      for (let r = 0; r < ROWS; r++) {
        const t = (r + .5) / ROWS, p = spot(i, t), q = spot(i + 1, t), y = h(r); k.b.add(slab(p, q, d / ROWS + .03, [field - 1, field - 1], [y, y]), r % 2 ? '#b5a98f' : '#c2b79e')
        const color = tone(i); if (color && r && !booth(i)) { const f = (e: number) => spot(i + e, t + .15 / ROWS); k.b.add(slab(f(.06), f(.94), .42, [y, y], [y + .26, y + .26]), color) }
      }
      k.deck(ring, (x, z) => h(Math.max(0, Math.min(ROWS - 1, Math.floor(((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / d / d * ROWS)))))
    }
    // 가운데 본부석: 베이지 방과 파란 지붕
    { const part = (r0: number, r1: number, y0: number, y1: number, tone: string, e0 = 14, e1 = 16) => { const a = spot(e0, (r0 + r1) / 2), c = spot(e1, (r0 + r1) / 2), u = spot(15, r0), v = spot(15, r1); k.b.add(slab(a, c, Math.hypot(v[0] - u[0], v[1] - u[1]), [field + y0, field + y0], [field + y1, field + y1]), tone) }
      part(.56, .96, 0, 8.4, '#ded7c4'); part(.55, .97, 8.4, 8.7, '#efe8cf'); part(.555, .56, 5.4, 7.6, '#5f868c', 14.2, 15.8); for (let r = 0; r < 4; r++) part(.32 + r * .06, .38 + r * .06, 0, 3.4 + r * .4, r % 2 ? '#a9704a' : '#b98258'); part(.02, .36, 7.2, 7.5, '#3f82b8'); for (const o of [14.1, 15, 15.9]) for (const t of [.06, .33]) { const [x, z] = spot(o, t); k.b.box(.2, 7.2, .2, x, field + 3.6, z, '#d5d8d6') } }
    k.fence(Array.from({ length: 16 }, (_, i) => spot(i * 2, 1.05)), 2.2, '#c3c9c8', 2.6)
    // 조명탑. 서쪽 둘은 항공사진 자리, 동쪽 둘은 짐작
    for (const [x, z] of [[284.6, -218.6], [331.6, -150.6], [361.6, -276.4], [407.6, -204]] as Point[]) { const y = k.y(x, z); k.pole(x, z, 17); for (const h of [15.4, 16.4]) for (let i = -1; i < 2; i++) k.b.box(.8, .6, .4, x + i * .82, y + h, z + i * 1.15, '#eef0ee', -.955); k.box(x, z, 3.4, .12, .9, '#8b9496', -.955, 14.8); k.solid(x, z, .4, .4, 0, y + 6, y) }
    const edge: Point[] = [[284, -279.6], [298, -286], [312, -290.6], [326, -292], [341, -289.4], [355, -281.4], [366.4, -268], [382, -242.6], [395.6, -221.4], [410, -197.6], [417, -184]]; k.fence(edge, 3.6, '#8b9a96', 3.2); net(k, [edge], 3.5, '#9fb0aa', .22)
    // 축구 골대
    for (const [x, z, yaw] of [[317.9, -256, .955], [379.6, -169.6, .955]]) { for (const s of [-1, 1]) k.b.box(.12, 2.44, .12, x + Math.sin(yaw) * 3.66 * s, field + 1.22, z - Math.cos(yaw) * 3.66 * s, '#f2f3f1'); k.b.box(7.4, .12, .12, x, field + 2.44, z, '#f2f3f1', Math.PI / 2 - yaw) }
  },
}
