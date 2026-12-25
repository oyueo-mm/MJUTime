import type { Point } from './campus'
import { slab } from './works'
import type { Kit, Yard } from './yards'

/** 행정동 옆 지하주차장 내리막. 2025년 거리뷰(정문 안쪽 두 자리)와 2008년 거리뷰에서 옮겼다. 내려가는 깊이(4.3m)는 어림.
 *  땅 격자(2m)로는 벽 밑이 울어서, 땅은 넉넉히 파고 그 위를 땅과 같은 그림의 판으로 덮는다 */
const W = -230.3, E = -222.5, NORTH = 283.5, SOUTH = 305.4
const DOWN: Point[] = [[SOUTH, 0], [303, -.3], [288, -3.75], [285, -4.24], [283.3, -4.3]]
/** 덮는 판의 바깥 모서리. 땅 격자점과 맞춰야 틈이 없다 */
const GRID = { west: -232.8, east: -220.8, north: 281.9, south: 305.9 }

export const RAMP_FLOORS: Yard['floors'] = [{ ring: [[-233, 306], [E + .1, 306], [E + .1, 281.8], [-233, 281.8]], look: 'asphalt' }]
export const RAMP_LINES: { p: Point[]; w: number; tone: string }[] = [
  { p: [[-226.6, 311], [-226.5, 305.6]], w: .14, tone: '#d9a92f' }, { p: [[-226.5, 304.6], [-226.4, 284]], w: .14, tone: '#d9a92f' },
  { p: [[E - .42, 304.8], [E - .42, 284]], w: .14, tone: '#d9a92f' }, { p: [[W + .2, 305.1], [E - .2, 305.1]], w: .42, tone: '#54585a' },
]

export function humanRamp(k: Kit, soil: (x: number, z: number) => number) {
  const b = k.b, start = soil(-226.4, GRID.south), { west, east, north, south } = GRID
  for (let i = 1; i < DOWN.length; i++) k.lid(W + .1, E - .1, DOWN[i][0], DOWN[i - 1][0], start + DOWN[i][1], start + DOWN[i - 1][1])
  // 벽 바깥: 판 곳을 원래 높이로 덮는다
  for (let z = north; z < south - .1; z += 2) { k.lid(west, W, z, z + 2, soil(west, z), soil(west, z + 2)); k.lid(E, east, z, z + 2, soil(east, z), soil(east, z + 2)) }
  k.lid(W, E, north, NORTH + .2, soil(-226.8, north), soil(-226.8, north))

  const floor = start - 4.3, low = floor - 1, n = 14, z0 = NORTH, z1 = 304.4, lane = (z: number) => soil(west, z), side = (z: number) => soil(east, z)
  for (let i = 0; i < n; i++) {
    const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n, p: Point = [W, a], q: Point = [W, c], u: Point = [E, a], v: Point = [E, c], up = [lane(a) + 1.02, lane(c) + 1.02]
    k.lean(p, q, .32, up[0], up[1], '#e3e4e0', undefined, { from: low, cap: '#cfd0cb' }); k.lean(u, v, .3, side(a) + .42, side(c) + .42, '#e3e4e0', undefined, { from: low })
    b.add(slab(p, q, .05, [up[0] + .3, up[1] + .3], [up[0] + .35, up[1] + .35]), '#b9bfc1'); b.box(.04, .32, .04, W, up[0] + .16, a, '#b9bfc1')
    for (const f of [0, .5]) { const s = a + (c - a) * f, e = s + (c - a) / 2, tone = f ? '#26282a' : '#e0b02f'; b.add(slab([W + .27, s], [W + .27, e], .22, [k.y(W + .4, s) - .2, k.y(W + .4, e) - .2], [k.y(W + .4, s) + .2, k.y(W + .4, e) + .2]), tone); b.add(slab([E, s], [E, e], .34, [side(s) + .4, side(e) + .4], [side(s) + .56, side(e) + .56]), tone) }
  }
  b.box(.34, .32, .06, W, lane(z1) + 1.18, z1, '#b9bfc1')
  // 들어가는 구멍: 흰 이마벽, 파란 간판, 매달린 높이 제한 막대
  const x = (W + E) / 2, head = Math.max(floor + 3.7, lane(z0) + 1.02), wide = E - W
  b.box(wide + .3, head - floor - 2.6, .8, x, (head + floor + 2.6) / 2, 283.9, '#e9eae7'); b.box(wide - .3, 2.7, .2, x, floor + 1.3, 283.7, '#15171a'); b.box(6, .56, .1, x, floor + 3.12, 284.36, '#2b6fb3'); for (const s of [-1, 1]) b.box(1.1, .56, .02, x + s * 2.4, floor + 3.12, 284.42, '#23508a')
  k.sign('출구', x - 2.4, 284.45, 3.12, .32, 0, '#ffffff', undefined, floor); k.sign('지하주차장', x, 284.45, 3.12, .4, 0, '#ffffff', undefined, floor); k.sign('입구', x + 2.4, 284.45, 3.12, .32, 0, '#ffffff', undefined, floor)
  for (let i = 0; i < 12; i++) b.box(.5, .13, .1, x - 2.75 + i * .5, floor + 2.42, 284.7, i % 2 ? '#26282a' : '#e0b02f'); for (const s of [-2.4, 2.4]) b.box(.03, .5, .03, x + s, floor + 2.7, 284.7, '#8d9396')
  k.blocks.push({ ring: [[W, 283.4], [E, 283.4], [E, 284.2], [W, 284.2]], top: head, bottom: floor - 1 })
}
