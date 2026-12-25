import * as THREE from 'three'
import type { Point } from './campus'
import { brickWall, Sheets } from './library'
import { masonry } from './masonry'
import type { Kind } from './trees'
import { slab } from './works'
import type { Kit, Yard } from './yards'

/** 종합관 뒤: 돌담 낀 좁은 찻길, 울타리와 바늘잎나무 비탈, 생활관 북쪽 벽돌담.
 *  돌담 모퉁이와 길 높이는 2025년 거리뷰에서 쟀고, 길 안쪽 끝과 나무 자리는 어림 */
const WALL: Point[] = [[-337.8, 263], [-325, 262.9], [-312, 262.7], [-305, 262.4], [-302, 261.2], [-299.8, 259], [-298.4, 257], [-298, 255.4]]
const BANK: Point[] = [[-337.8, 256.4], [-325, 256.4], [-312, 256.4], [-306, 256], [-304, 255.2], [-303, 254.2], [-302.4, 253], [-302, 251.6]]
const FENCE: Point[] = [[-327, 215], [-332.7, 217.7], [-345, 222.6], [-358, 227.4]]

export const BEHIND_FLOORS: Yard['floors'] = [
  { ring: [[-396, 262], [-396, 243], [-330, 243.6], [-330, 252], [-303, 252], [-300, 258], [-305, 262.2], [-338, 262.6], [-338, 250], [-355, 250.6], [-355, 262]], look: 'shade' },
  { ring: [[-298.6, 256], [-299.8, 259], [-302, 261.2], [-305, 262.4], [-338, 263], [-338, 272], [-299, 270.4]], look: 'asphalt' },
]
export const BEHIND_LINES: { p: Point[]; w: number; tone: string }[] = [
  { p: [[-301, 268.1], [-326, 269.2]], w: .13, tone: '#dfe1de' }, { p: [[-301, 266.3], [-326, 267.4]], w: .13, tone: '#dfe1de' },
  ...Array.from({ length: 26 }, (_, i) => ({ p: [[-301 - i, 268.1 + i * .044], [-301 - i, 266.3 + i * .044]] as Point[], w: .12, tone: '#dfe1de' })),
]
export const BEHIND_HEDGES: { line: Point[]; size: number; gap?: number }[] = [
  { line: [[-337, 262], [-325, 261.8], [-312, 261.6], [-305.6, 261.2], [-303, 260], [-301, 258], [-299.6, 256]], size: .95, gap: .95 }, { line: [[-337, 260], [-325, 259.8], [-312, 259.6], [-306, 259], [-303.4, 257]], size: 1.3, gap: 1.5 },
]
export const BEHIND_TREES: [number, number, Kind, number, number?][] = ([
  [-304, 253.6], [-300.4, 249.6], [-302.6, 246.4], [-297.4, 244.6], [-307.4, 250.4], [-299.2, 240.6],
  [-306, 257.4], [-311, 258.2], [-316.4, 257.6], [-321.6, 258.4], [-327, 257.6], [-332.4, 258.2], [-334.6, 254], [-329.6, 253.8], [-324, 254.6], [-318.4, 254], [-309, 254.2],
  [-358, 258.6], [-363.6, 256], [-369, 259.2], [-374.6, 256.4], [-380.4, 259.4], [-386, 256.8], [-392, 259.6], [-360.6, 251.6], [-367, 250.8], [-373.4, 251.8], [-379.8, 250.6], [-386.4, 251.6], [-392.6, 253], [-357.4, 246.8], [-364.4, 246], [-371.4, 246.6], [-378.4, 245.8], [-385.4, 246.6],
  [-329.6, 218.6], [-333.4, 220.6], [-337.4, 222.4], [-341.6, 223.8], [-346, 225.8], [-350.4, 227.4], [-354.6, 229.2],
] as Point[]).map(([x, z], i): [number, number, Kind, number] => [x, z, ([3, 9, 3, 0] as Kind[])[i % 4], .95 + i * 7 % 5 * .07])

export function humanBehind(k: Kit) {
  const s = new Sheets(), { soil } = masonry(k, s), walk = k.y
  // 모퉁이를 돌아 안쪽으로 이어지는 돌담. 동쪽 끝은 오르막 돌담과 만난다
  const top = (p: Point) => 42.54 - 40.08 + BASE(k) + Math.min(1, Math.max(0, (-298 - p[0]) / 4)) * .25
  soil(WALL, BANK, p => top(p) - .05, p => walk(...p) + .06, 18, '#56663a')
  s.band(WALL.map((p, i): Point => { const a = WALL[Math.max(0, i - 1)], c = WALL[Math.min(WALL.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / d * .26, p[1] + (c[0] - a[0]) / d * .26] }), () => BASE(k) - .6, top, 'cobble')
  for (let i = 1; i < WALL.length; i++) { const a = WALL[i - 1], c = WALL[i], low = BASE(k) - .8; k.b.add(slab(a, c, .5, [low, low], [top(a), top(c)]), '#a89c86'); k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.hypot(c[0] - a[0], c[1] - a[1]), .5, -Math.atan2(c[1] - a[1], c[0] - a[0]), Math.max(top(a), top(c)), low) }
  // 현수막 거는 쇠기둥 둘
  for (const [x, z] of [[-297, 257.6], [-292.6, 246.6]]) { const y = walk(x, z); k.b.add(new THREE.CylinderGeometry(.06, .07, 5.6, 10).translate(x, y + 2.8, z), '#b4babb'); k.solid(x, z, .2, .2, 0, y + 5.6, y - 1) }
  // 생활관 북쪽 벽돌담
  brickWall(k, s, FENCE, 1.5); for (const [x, z] of [FENCE[0], FENCE[1], FENCE[2], FENCE[3]]) { k.box(x, z, .55, 1.72, .55, '#7a5447', -.38, 0, true); k.box(x, z, .66, .1, .66, '#c2beb2', -.38, 1.72) }
  k.out.push(...s.finish())
}
/** 길 높이 */
const BASE = (k: Kit) => k.y(-318, 266.4)
