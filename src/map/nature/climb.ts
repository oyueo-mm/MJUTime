import type { Point } from '../campus'
import type { Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { bars, hump } from './draw'

/** 함박관 아래 갈림길에서 디자인조형센터 마당으로 오르는 긴 계단. 자리는 항공사진, 모양은 거리뷰. 단 수와 참은 어림 */
const FOOT: Point = [-27.6, 88], U: Point = [-.9786, .2059], RUN = .29, STEPS = 20, LAND = 1.3, W = 3.2, PART = RUN * STEPS + LAND, LONG = PART * 3 - LAND
const at = (m: number, side: number): Point => [FOOT[0] + U[0] * m - U[1] * side, FOOT[1] + U[1] * m + U[0] * side]

export const climbPad: Survey = {
  ring: [at(-1, -2), at(LONG + .4, -2), at(LONG + .4, 2), at(-1, 2)], from: [-25.6, 87.6], soft: 1.2,
  spots: Array.from({ length: 11 }, (_, i) => i * 2).flatMap(m => [-1.8, 0, 1.8].map((s): [number, number, number] => [...at(m, s), m < 1 ? 0 : Math.min(8.9, m * .458 - .75)])),
}
function build(k: Kit) {
  const y0 = k.y(...at(-1, 0)), top = k.y(...at(LONG + 2.4, 0)), rise = (top - y0) / STEPS / 3, yaw = Math.atan2(-U[0], -U[1])
  for (let i = 0; i < 3; i++) {
    const m = i * PART, low = y0 + rise * STEPS * i, high = low + rise * STEPS, end = m + RUN * STEPS
    k.tiers(...at(m, 0), W, STEPS, RUN, rise, yaw, '#a9a69c', i < 2 ? LAND : 1.2, low)
    for (const s of [-1, 1]) { const o = s * (W / 2 + .15); k.lean(at(m, o), at(end, o), .3, low + .55, high + .55, '#d3d1c8', undefined, { cap: '#e4e2da', from: low - 1.2 }); if (i < 2) k.lean(at(end, o), at(end + LAND, o), .3, high + .55, high + .55, '#d3d1c8', undefined, { cap: '#e4e2da', from: low - 1.2 }) }
  }
  // 계단 옆 작은 벽돌 창고
  k.box(-29.4, 95.6, 2.6, 2.3, 2, '#7a4a3c', .1, 0, true); k.box(-29.4, 95.6, 3, .14, 2.4, '#5b4a44', .1, 2.3); k.box(-28.1, 95.5, .08, 1.7, .9, '#cfcabd', .1, .1)
}
export const climb: Partial<Yard> = {
  // 갈림길의 노란 턱과 횡단보도
  lines: [...hump([-24.4, 72], [-20.6, 72], [0, 3], 4), ...bars([-25, 76], [-18.8, 76], [0, 5], 6, .5), ...hump([-24.2, 84.4], [-19.4, 84.4], [0, 2.6], 4), ...hump([-13.6, 80.4], [-9.4, 80], [.4, 3], 4)],
  clear: [[at(-1, -3.4), at(LONG + 3, -3.4), at(LONG + 3, 3.4), at(-1, 3.4)], [[-32, 93], [-26, 93], [-26, 98], [-32, 98]]],
  build,
}
