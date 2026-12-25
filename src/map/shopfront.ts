import type { Point } from './campus'
import type { Shape } from './works'

/** MCC관 큰길 쪽 앞면. t는 동쪽 모서리에서 벽을 따라 남서쪽으로, o는 벽에서 길 쪽으로 잰 거리.
 *  2026년 7월 거리뷰 다섯 자리에서 같은 기둥을 두 번씩 보고 잰 자리. 벽 깊이는 어림. */
export const A: Point = [-264, 368.6], U: Point = [-.7245, .6893], N: Point = [.6893, .7245]
export const face = (t: number, o: number): Point => [A[0] + U[0] * t + N[0] * o, A[1] + U[1] * t + N[1] * o]
/** 가게 앞 보도. 땅 자료는 여기서 1m 넘게 기울어 있지만 사진에서는 찻길까지 거의 평평하다. 어느 땅이든 차도 끝(o 8)의 높이를 그 자리에서 읽어 따라가고, 벽 쪽으로 조금만 오른다(오르는 폭은 어림) */
const STEP = 4, FROM = -8, TO = 74, EDGE = Array.from({ length: Math.ceil((TO - FROM) / STEP) + 1 }, (_, i) => Math.min(TO, FROM + i * STEP)), RISE: Point[] = [[-8, .05], [3, .018], [60, .018], [74, .07]]
const along = (t: number, line: Point[]) => { const i = Math.max(1, line.findIndex(p => p[0] >= t)), [a, c] = [line[i - 1], line[i]], f = Math.max(0, Math.min(1, (t - a[0]) / (c[0] - a[0]))); return a[1] + (c[1] - a[1]) * f }
export const STORE_WALK: Shape = { ring: [face(FROM, -6), face(TO, -6), face(TO, 8), face(FROM, 8)], from: face(36, 8), soft: 2, edge: EDGE.map(t => face(t, 8)),
  shape: (x, z, curb) => { const dx = x - A[0], dz = z - A[1], t = Math.max(FROM, Math.min(TO, dx * U[0] + dz * U[1])), o = dx * N[0] + dz * N[1]; return along(t, EDGE.map((e, i): Point => [e, curb[i]])) + (8 - o) * along(t, RISE) } }
