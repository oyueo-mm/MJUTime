import type { Point } from '../campus'
import { edgeDistance } from '../geo'
import type { Lift } from '../works'

/** 명원 둔덕: 큰길 보도 바로 뒤에서 가파르게 올라 안쪽이 보도보다 눈높이만큼 높다. 2025년 거리뷰 네 자리로 쟀고 서쪽은 어림 */
const MOUND: Point[] = [[91.6, -186], [99, -181.4], [119.4, -151], [131.4, -133], [135.4, -126], [140, -118.6], [102.8, -95], [94, -92], [81.6, -112], [72, -131], [54.4, -161.6]]
const ramp = (d: number, w: number) => { const t = Math.max(0, Math.min(1, d / w)); return t * (2 - t) }, reach = (x: number, z: number, i: number, j: number) => edgeDistance(x, z, MOUND.slice(i, j + 1).concat(MOUND.slice(i, j).reverse()))
export const parkRise: Lift = { ring: MOUND, lift: (x, z) => 1.9 * ramp(reach(x, z, 1, 5), 11) * ramp(reach(x, z, 5, 7), 12) * ramp(reach(x, z, 7, 10), 14) * ramp(Math.min(edgeDistance(x, z, [MOUND[10], MOUND[0], MOUND[10]]), edgeDistance(x, z, [MOUND[0], MOUND[1], MOUND[0]])), 10) }
