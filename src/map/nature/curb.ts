import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit } from '../yards'

/** 화강석 턱. 건널목에서는 낮춘다 */
export function curb(k: Kit, line: Point[], cross: Point[]) {
  for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
    for (let j = 0; j < n; j++) { const m = at((j + .5) / n); k.strip([at(j / n), at((j + 1) / n)], .3, j % 2 ? '#c4c5c1' : '#cdcec9', cross.some(p => Math.hypot(p[0] - m[0], p[1] - m[1]) < 3) ? .04 : .15) } }
}
/** 돌 테를 두른 가로수 자리 */
export const pits = (k: Kit, trees: Point[], yaw = -.98) => { for (const [x, z] of trees) { k.box(x, z, 1.56, .05, 1.56, '#a5a49b', yaw); k.box(x, z, 1.38, .07, 1.38, '#5a4938', yaw) } }
/** 둥근 돌 테를 두른 나무 자리 */
export const wells = (k: Kit, trees: Point[], r = 1) => { for (const [x, z] of trees) { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(r, r, .24, 20).translate(x, y, z), '#c3c4be'); k.b.add(new THREE.CylinderGeometry(r - .16, r - .16, .24, 20).translate(x, y + .02, z), '#5a4938') } }
