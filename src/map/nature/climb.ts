import * as THREE from 'three'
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
  k.box(-32, 99.6, 2, 2.2, 2.4, '#7a4a3c', .1, 0, true); k.box(-32, 99.6, 2.3, .14, 2.7, '#5b5450', .1, 2.2); k.box(-30.98, 99.5, .06, 1, .8, '#4d2f29', .1, .9)
  // 보도 뒤 콘크리트 배수로, 굽은 길 표지
  for (const line of [[[-26.2, 65.3], [-28.6, 85.6]], [[-28.4, 91.2], [-28.2, 111.4], [-32.3, 124.6], [-37.4, 134.2], [-46.9, 148], [-55.8, 153.4], [-67.6, 159]]] as Point[][]) { k.strip(line, .55, '#a29e93', .05); k.strip(line, .28, '#6f6b61', .06) }
  { const x = -25.4, z = 108.2, y = k.y(x, z), face = Math.PI + .3; k.b.box(.06, 2.6, .06, x, y + 1.3, z, '#9aa1a3'); for (const [r, tone, o] of [[.5, '#c8372f', 0], [.38, '#f0bf2e', .02]] as [number, string, number][]) k.b.add(new THREE.CylinderGeometry(r, r, .03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).rotateY(face).translate(x + Math.sin(face) * (.05 + o), y + 2.35, z + Math.cos(face) * (.05 + o)), tone) }
}
export const climb: Partial<Yard> = {
  // 갈림길의 노란 턱과 횡단보도
  lines: [...hump([-24.4, 72], [-20.6, 72], [0, 3], 4), ...bars([-25, 76], [-18.8, 76], [0, 5], 6, .5), ...hump([-24.2, 84.4], [-19.4, 84.4], [0, 2.6], 4), ...hump([-13.6, 80.4], [-9.4, 80], [.4, 3], 4), ...hump([-25.6, 102.4], [-19.4, 102.4], [0, 2.8], 6)],
  clear: [[at(-1, -3.4), at(LONG + 3, -3.4), at(LONG + 3, 3.4), at(-1, 3.4)], [[-35, 97], [-28.6, 97], [-28.6, 102.4], [-35, 102.4]]],
  build,
}
