import type { Point } from '../campus'
import type { Survey } from '../works'

/** 창조예술관 남동쪽 언덕. 위 주차장에서 아래 길까지 떨기나무로 덮인 가파른 비탈 */
export const HILL: Point[] = [[222.4, -106.2], [262, -132.4], [283.8, -146.8], [286.4, -146], [309, -107.4], [303.6, -104.6], [290.4, -105.6], [280.8, -120.4], [262.4, -110.4], [250, -106], [236, -102.8], [224, -102]]
const DROP = -12.2, clamp = (v: number) => Math.max(0, Math.min(1, v))
/** 길가에서 16m 들어오며 다 오르고, 돌계단 옆 담 바로 뒤는 계단보다 낮게 두고(땅 그물이 담을 뚫지 않게) 담 높이에서 시작한다. 거리뷰 세 자리로 어림 */
const rise = ([x, z]: Point) => { const back = -(x - 286.4) * .864 + (z + 146.6) * .504, along = (x - 211.8) * .833 - (z + 113.2) * .553, out = (x - 211.8) * .553 + (z + 113.2) * .833 - 12.4, wall = -.3 - clamp((along - 8) / 35) * 12.4 + 1.2; return Math.min(0, DROP * (1 - clamp((back - .6) / 15.5)), out < 2.6 ? wall - 2.4 : wall + out * .85) }
const inside = (x: number, z: number) => HILL.reduce((on, [ax, az], i) => { const [bx, bz] = HILL[(i + 1) % HILL.length]; return az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax ? !on : on }, false)
const points: Point[] = [...HILL.flatMap((a, i) => { const c = HILL[(i + 1) % HILL.length], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 3.5)); return Array.from({ length: n }, (_, j): Point => [a[0] + (c[0] - a[0]) * j / n, a[1] + (c[1] - a[1]) * j / n]) })]
for (let x = 224; x < 310; x += 3.4) for (let z = -146; z < -102; z += 3.4) if (inside(x, z)) points.push([x, z])
export const hillPad: Survey = { ring: HILL, from: [221, -71], soft: .6, spots: points.map((p): [number, number, number] => [p[0], p[1], rise(p)]) }
