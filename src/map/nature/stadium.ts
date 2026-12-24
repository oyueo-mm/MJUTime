import type { Point } from '../campus'
import { slab } from '../works'
import type { Yard } from '../yards'
import { row } from './draw'

/** 종합운동장: 서쪽을 따라 휘어진 관중석. 자리와 색은 항공사진, 단 수와 높이는 어림 */
const LOW: Point[] = [[278, -270], [273, -258], [272, -246], [277, -231], [288, -212], [302, -192], [315, -172], [330, -153], [342, -141], [358, -132], [380, -127]]
const HIGH: Point[] = [[268, -277], [259, -262], [257, -244], [260, -228], [271, -206], [285, -185], [299, -165], [314, -146], [327, -129], [345, -118], [379, -115.6]]
const N = 30, ROWS = 12
const walk = (line: Point[], f: number): Point => { const d = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])); let s = f * d.reduce((a, b) => a + b, 0), i = 0; while (i < d.length - 1 && s > d[i]) s -= d[i++]; const t = Math.min(1, s / d[i]); return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t] }
const spot = (i: number, t: number): Point => { const a = walk(LOW, i / N), c = walk(HIGH, i / N); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t] }
/** 자리 색: 양 끝은 맨 콘크리트 */
const tone = (i: number) => i < 7 || i > 23 ? null : i < 10 || i > 20 ? '#5f93b5' : '#6f9f86'
export const stadium: Partial<Yard> = {
  trees: [...row([264.4, -210.6], [318.6, -132], 11, 7, .78), ...row([268, -181], [285, -154], 6, 8, .85), ...row([345, -292], [404, -219], 20, 7, 1.05), ...row([296, -290], [330, -296], 6, 0, 1)],
  floors: [{ ring: [[288, -146.6], [291.7, -148.4], [316, -110], [310.6, -105]], look: 'turf' }, { ring: [[284, -150], [287.4, -147.4], [309.6, -105], [306.6, -103.4]], look: 'stone' }],
  clear: [[...LOW, ...[...HIGH].reverse()], [[256, -214], [268, -213], [275, -202], [303, -162], [332, -126], [322, -117], [294, -148], [276, -176], [262, -196]], [[262, -190], [272, -178], [282, -160], [295, -152], [322, -110], [306, -101], [284, -140], [276, -156]]],
  build: k => {
    const field = k.y(300, -215), booth = (i: number) => i === 14 || i === 15
    for (let i = 0; i < N; i++) {
      const rim = Math.max(k.y(...spot(i, 1)), k.y(...spot(i + 1, 1))) - .15, h = (r: number) => field + .5 + Math.max(2, rim - field - .5) * r / (ROWS - 1), ring = [spot(i, 0), spot(i + 1, 0), spot(i + 1, 1), spot(i, 1)], a = spot(i + .5, 0), c = spot(i + .5, 1), d = Math.hypot(c[0] - a[0], c[1] - a[1])
      for (let r = 0; r < ROWS; r++) {
        const t = (r + .5) / ROWS, p = spot(i, t), q = spot(i + 1, t), y = h(r); k.b.add(slab(p, q, d / ROWS + .03, [field - 1, field - 1], [y, y]), r % 2 ? '#c4bda9' : '#cdc7b4')
        const color = tone(i); if (color && r && !booth(i)) { const f = (e: number) => spot(i + e, t + .15 / ROWS); k.b.add(slab(f(.06), f(.94), .42, [y, y], [y + .26, y + .26]), color) }
      }
      k.deck(ring, (x, z) => h(Math.max(0, Math.min(ROWS - 1, Math.floor(((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / d / d * ROWS)))))
    }
    // 가운데 본부석: 베이지 방과 파란 지붕
    { const p = spot(14, .66), q = spot(16, .66), y = field + 4.6, top = y + 4.2; k.b.add(slab(p, q, 6, [field, field], [top - .4, top - .4]), '#ded7c4'); const e = spot(14, .5), f = spot(16, .5); k.b.add(slab(e, f, 11, [top, top], [top + .35, top + .35]), '#3f82b8'); const g = spot(14.2, .45), m = spot(15.8, .45); k.b.add(slab(g, m, .12, [y + 1, y + 1], [top - .7, top - .7]), '#5f868c'); for (const o of [14.1, 15, 15.9]) { const [x, z] = spot(o, .12); k.b.box(.22, top - field, .22, x, (top + field) / 2, z, '#d5d8d6') } }
    k.fence(Array.from({ length: 16 }, (_, i) => spot(i * 2, 1.05)), 1.6, '#dfe3e2', 2.4)
    // 높이뛰기 매트를 덮은 파란 덮개
    k.box(343, -143, 9, 1.1, 5, '#2f7fb5', -.6)
    // 축구 골대
    for (const [x, z, yaw] of [[318, -254, .955], [374, -170, .955]]) { for (const s of [-1, 1]) k.b.box(.12, 2.44, .12, x + Math.sin(yaw) * 3.66 * s, field + 1.22, z - Math.cos(yaw) * 3.66 * s, '#f2f3f1'); k.b.box(7.4, .12, .12, x, field + 2.44, z, '#f2f3f1', Math.PI / 2 - yaw) }
  },
}
