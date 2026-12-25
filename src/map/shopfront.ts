import type { Point } from './campus'
import type { Shape } from './works'

/** MCC관 큰길 쪽 앞면. t는 동쪽 모서리에서 벽을 따라 남서쪽으로, o는 벽에서 길 쪽으로 잰 거리.
 *  2026년 7월 거리뷰 다섯 자리에서 같은 기둥을 두 번씩 보고 잰 자리. 벽 깊이는 어림. */
export const A: Point = [-264, 368.6], U: Point = [-.7245, .6893], N: Point = [.6893, .7245]
export const face = (t: number, o: number): Point => [A[0] + U[0] * t + N[0] * o, A[1] + U[1] * t + N[1] * o]
/** 가게 앞 보도. 등고선으로 만든 땅은 여기서 1m 넘게 기울어 있지만 사진에서는 찻길까지 거의 평평하다. 차도 끝(o 8)의 높이를 따라가고 벽 쪽으로 조금만 오른다 */
const CURB: Point[] = [[-8, .53], [-4, .57], [0, .8], [4, 1.1], [8, 1.05], [12, .94], [16, .77], [20, .62], [24, .48], [28, .34], [32, .15], [36, 0], [40, -.07], [44, -.12], [48, -.06], [52, .04], [56, .09], [60, .16], [64, .28], [68, .39], [74, .5]]
const along = (t: number, line: Point[]) => { const i = Math.max(1, line.findIndex(p => p[0] >= t)), [a, c] = [line[i - 1], line[i]], f = Math.max(0, Math.min(1, (t - a[0]) / (c[0] - a[0]))); return a[1] + (c[1] - a[1]) * f }
export const STORE_WALK: Shape = { ring: [face(-8, -6), face(74, -6), face(74, 8), face(-8, 8)], from: face(36, 8), soft: 2, shape: (x, z) => { const dx = x - A[0], dz = z - A[1], t = Math.max(-8, Math.min(74, dx * U[0] + dz * U[1])), o = dx * N[0] + dz * N[1]; return along(t, CURB) + (8 - o) * along(t, [[-8, .05], [3, .018], [60, .018], [74, .07]]) } }
