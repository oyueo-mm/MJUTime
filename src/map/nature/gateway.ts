import type { Point } from '../campus'
import type { Kit } from '../yards'

const on = (a: Point, c: Point, m: number): Point => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [a[0] + (c[0] - a[0]) * m / d, a[1] + (c[1] - a[1]) * m / d] }
/** 닫힌 둘레 울타리의 i번째 변에서 from~to(m)를 튼다. line은 트인 자리에서 시작해 한 바퀴 도는 줄, door는 트인 자리의 양 끝 */
export function opened(ring: Point[], i: number, from: number, to: number): { line: Point[]; door: [Point, Point] } {
  const n = ring.length, a = ring[i], c = ring[(i + 1) % n], p = on(a, c, from), q = on(a, c, to)
  return { line: [q, ...Array.from({ length: n }, (_, j) => ring[(i + 1 + j) % n]), p], door: [p, q] }
}
/** 열린 철망 문: 굵은 두 기둥과 그 위 가로대, 안쪽(into)으로 활짝 젖힌 문짝. 한 짝이면 첫 점 쪽에 달린다 */
export function gateway(k: Kit, [p, q]: [Point, Point], into: Point, h: number, color: string, leaves: 1 | 2 = 2) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), yaw = -Math.atan2(q[1] - p[1], q[0] - p[0]), side = (into[0] - p[0]) * -(q[1] - p[1]) + (into[1] - p[1]) * (q[0] - p[0]) > 0 ? 1 : -1, nx = -(q[1] - p[1]) / d * side, nz = (q[0] - p[0]) / d * side, y = Math.max(k.y(...p), k.y(...q))
  for (const [x, z] of [p, q]) { k.b.box(.14, h, .14, x, k.y(x, z) + h / 2, z, color, yaw); k.solid(x, z, .14, .14, yaw, k.y(x, z) + h, k.y(x, z) - 1) }
  k.b.box(d, .08, .08, (p[0] + q[0]) / 2, y + h - .04, (p[1] + q[1]) / 2, color, yaw)
  for (const x of leaves === 2 ? [p, q] : [p]) k.fence([x, [x[0] + nx * d / leaves, x[1] + nz * d / leaves]], h - .3, color, 1.2)
}
