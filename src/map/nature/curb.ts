import type { Point } from '../campus'
import type { Kit } from '../yards'

/** 화강석 턱. 건널목에서는 낮춘다 */
export function curb(k: Kit, line: Point[], cross: Point[]) {
  for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
    for (let j = 0; j < n; j++) { const m = at((j + .5) / n); k.strip([at(j / n), at((j + 1) / n)], .3, j % 2 ? '#c4c5c1' : '#cdcec9', cross.some(p => Math.hypot(p[0] - m[0], p[1] - m[1]) < 3) ? .04 : .15) } }
}
/** 돌 테를 두른 가로수 자리 */
export const pits = (k: Kit, trees: Point[]) => { for (const [x, z] of trees) { k.box(x, z, 1.7, .09, 1.7, '#bcbdb7', -.98); k.box(x, z, 1.4, .11, 1.4, '#5a4938', -.98) } }
