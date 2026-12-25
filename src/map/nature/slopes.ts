import type { Point } from '../campus'
import type { Shape } from '../works'
import { small, WEST } from './pitch'

/** 운동장 둘레 비탈. 땅 모눈이 성겨서, 좁은 데 높이를 몰면 덩굴빛 얼룩과 톱니가 생긴다. 평평한 데 바로 바깥부터 찻길까지 폭을 다 써서 고르게 오른다 */
const along = (list: [number, number][], at: number) => { if (at <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (at <= list[i][0]) { const [a, c] = [list[i - 1], list[i]]; return a[1] + (c[1] - a[1]) * (at - a[0]) / (c[0] - a[0]) } return list[list.length - 1][1] }
const ramp = (t: number) => Math.max(0, Math.min(1, t))
/** 꺾은선까지의 거리와, 꺾은선에 적힌 값(셋째 칸)을 그 자리에서 읽은 것 */
function reach(line: readonly (readonly [number, number, number?])[], x: number, z: number): [number, number] {
  let far = Infinity, value = 0
  for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], dx = c[0] - a[0], dz = c[1] - a[1], t = ramp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < far) { far = d; value = (a[2] ?? 0) + ((c[2] ?? 0) - (a[2] ?? 0)) * t } }
  return [far, value]
}

/** 소운동장 서쪽: 배수로 바깥에서 찻길 턱까지. [u, 비탈 위 끝의 v], [u, 경기장보다 높은 만큼] */
const CREST: [number, number][] = [[-48, -38.6], [5, -38.8], [12, -39.6], [20, -41.5], [30, -43], [50, -43.4]], ROAD: [number, number][] = [[-46, 6.8], [-40, 6.6], [-20, 6.35], [0, 6.1], [10, 5.9], [20, 5.2], [30, 5.2], [40, 5.4], [50, 5.7]]
const TOE = -31.1, MID = small(0, 0)

/** 농구장 동쪽과 남쪽 가장자리, 그 바깥 찻길 쪽 땅(셋째 칸은 농구장보다 높은 만큼) */
const COURT: Point[] = [[227.6, -271], [207, -207], [186, -212], [181, -202.4]]
const STREET: [number, number, number][] = [[226, -278, 2.1], [235.5, -274, 2.1], [239, -270.5, 1.9], [240.8, -266, 2.1], [240.8, -261, 2.5], [242.6, -255, 3], [245.4, -247, 3.7], [245.2, -230, 5.1], [245.8, -222, 5.6], [245, -210, 5.6], [238, -201, 6.4], [225, -192, 7.8], [212, -184, 9.3], [200, -186, 9.1], [190, -190, 9.1], [184, -198, 7.7]]

/** 야외테니스장 두 단 사이. m은 관람석을 따라 남동쪽으로, d는 북쪽 코트에서 남쪽 코트로 */
const A: Point = [-85.2, 245.4], U: Point = [.777, .63]
export const hall = (m: number, d: number): Point => [A[0] + U[0] * m - U[1] * d, A[1] + U[1] * m + U[0] * d]
/** 관람석 뒤 마당의 높이: 북쪽 코트 울타리 모서리보다 높은 만큼. 남쪽은 남쪽 코트를 따라 오른다 */
const YARD: [number, number][] = [[10, 3.65], [17, 3.45], [26, 3.2], [36, 2.95], [46, 2.95], [58, 3.4], [77, 3.7]]
/** 북쪽 코트 서쪽 울타리에서 찻길 턱까지의 폭 */
export const BANK = 4.9
const [N, , , W] = WEST[0], LONG = Math.hypot(N[0] - W[0], N[1] - W[1]), S: Point = [(N[0] - W[0]) / LONG, (N[1] - W[1]) / LONG]
export const edge = (s: number, d: number): Point => [W[0] + S[0] * s + S[1] * d, W[1] + S[1] * s - S[0] * d]

export const slopes: Shape[] = [
  { ring: [small(-48.4, -30), small(50, -30), small(50, -43.4), small(30, -43), small(20, -41.5), small(12, -39.6), small(5, -38.8), small(-48.4, -38.6)], from: MID, soft: 1.5, shape: (x, z) => { const dx = x - MID[0], dz = z - MID[1], u = dx * -.587 + dz * .81, v = dx * .81 + dz * .587; return along(ROAD, u) * ramp((TOE - v) / (TOE - along(CREST, u))) } },
  { ring: [...COURT, ...[...STREET].reverse().map(([x, z]): Point => [x, z])], from: [203, -249], soft: 1, shape: (x, z) => { const [a] = reach(COURT, x, z), [c, high] = reach(STREET, x, z), flat = 1 + 6 * ramp((z + 240) / 8), out = Math.max(0, a - flat); return -.3 + (high + .3) * out / (out + c + .01) } },
  { ring: [hall(12, 5.7), hall(77, 5.7), hall(77, 7.4), hall(37, 10.8), hall(36, 12), hall(24, 13), hall(12, 10.6)], from: W, soft: 1, shape: (x, z) => along(YARD, (x - A[0]) * U[0] + (z - A[1]) * U[1]) },
  { ring: [hall(6, .4), hall(74, .4), hall(74, 5.6), hall(6, 5.6)], from: W, soft: .1, shape: (x, z) => { const m = (x - A[0]) * U[0] + (z - A[1]) * U[1], d = (z - A[1]) * U[0] - (x - A[0]) * U[1]; return Math.min(.02 * m, .5) - .1 + ramp((d - .8) / 4.6) * 2.4 } },
  // 북쪽 코트 서쪽과 남서쪽 모서리: 울타리 밑에서 찻길 턱까지
  { ring: [edge(LONG, .3), W, hall(10, .3), hall(10, 7), hall(-6.5, 7), edge(LONG, 7)], from: W, soft: .8, shape: (x, z) => 3.4 * ramp((reach([N, W, hall(10, 0)], x, z)[0] - .5) / (BANK - .5)) },
]
