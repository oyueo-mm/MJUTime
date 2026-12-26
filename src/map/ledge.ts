import * as THREE from 'three'
import type { Point } from './campus'
import { slab, TERRACE_SEAT, TERRACE_STEP } from './works'
import type { Kit } from './yards'

/** 도서관에서 학생회관으로 오르는 계단의 참에서 남쪽으로 이어지는 쉼 자리. 2023년 영상 두 편에서 판돌 바닥, 난간, 가로등을 봤다. 길이와 폭은 어림 */
export function humanLedge(k: Kit) {
  const { ring, foot, up } = TERRACE_SEAT, top = k.soil(...foot) + up, steel = '#9aa3a4', stone = '#cdc7ba'
  k.platform(ring, top, 'slab', '#a29d90', 2.6); k.way(ring, () => top)
  // 아래쪽 돌턱과 난간. 참으로 드나드는 북쪽만 트였다
  const out: Point[] = [[-240.35, 264.75], [-239.1, 266.2], [-238.7, 270], [-239.3, 273.6], [-240.7, 276.4], [-242.8, 276.2]]
  for (let i = 1; i < out.length; i++) { const p = out[i - 1], q = out[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 1.5)), yaw = -Math.atan2(q[1] - p[1], q[0] - p[0])
    k.b.add(slab(p, q, .34, [top - .1, top - .1], [top + .2, top + .2]), stone); for (const v of [.42, .68, .94, 1.2]) k.b.add(slab(p, q, v > 1 ? .06 : .03, [top + v, top + v], [top + v + .035, top + v + .035]), steel)
    for (let j = 0; j <= n; j++) k.b.box(.05, 1.05, .05, p[0] + (q[0] - p[0]) * j / n, top + .7, p[1] + (q[1] - p[1]) * j / n, steel, yaw); k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d + .1, .3, yaw, top + 1.25, top - 2) }
  // 언덕 쪽 낮은 돌벽
  const back: Point[] = [[-243.05, 264.75], [-243.35, 270], [-242.8, 276.2]]
  for (let i = 1; i < back.length; i++) { const [p, q] = [back[i - 1], back[i]], y = (a: Point) => Math.max(top + .3, k.y(a[0] - 1.6, a[1]) + .1); k.lean(p, q, .3, y(p), y(q), '#5f605d', undefined, { cap: stone, from: top - .5 }) }
  // 계단처럼 두 단으로 놓인 긴 의자. 자리와 개수는 사용자의 기억, 돌이라는 것과 치수는 어림
  const low = k.soil(...foot) + TERRACE_STEP.up; k.platform(TERRACE_STEP.ring, low, 'slab', '#a29d90', 2.6); k.way(TERRACE_STEP.ring, () => low)
  for (const [line, y] of [[[[-242.72, 265.6], [-243, 270], [-242.52, 275.6]], top], [[[-238.72, 265.6], [-238.12, 270], [-238.6, 273.6]], low]] as [Point[], number][]) for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i]
    k.b.add(slab(p, q, .46, [y - .3, y - .3], [y + .36, y + .36]), '#8d8a82'); k.b.add(slab(p, q, .58, [y + .36, y + .36], [y + .46, y + .46]), '#d9d4c8'); k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), .5, -Math.atan2(q[1] - p[1], q[0] - p[0]), y + .46, y - .3) }
  { const edge: Point[] = [[-239.3, 265.1], [-236.7, 265.1], [-236.2, 269], [-236.5, 272.4], [-237.1, 274.2]]; for (let i = 1; i < edge.length; i++) k.b.add(slab(edge[i - 1], edge[i], .24, [low - 1, low - 1], [low + .08, low + .08]), stone) }
  { const [x, z]: Point = [-239.35, 267.2]; k.b.add(new THREE.CylinderGeometry(.05, .08, 4.2, 10).translate(x, top + 2.1, z), '#4d5458'); for (const s of [-1, 1]) { k.b.add(new THREE.TorusGeometry(.42, .03, 6, 14, Math.PI).translate(x, top + 3.75, z + s * .42).rotateY(0), '#4d5458'); k.b.add(new THREE.CylinderGeometry(.1, .27, .3, 12).translate(x, top + 3.6, z + s * .82), '#6b7478') } k.solid(x, z, .3, .3, 0, top + 4, top - 1) }
}
