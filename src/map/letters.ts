import * as THREE from 'three'
import { avenue } from './avenue'
import type { Point } from './campus'
import type { Kind } from './trees'
import { LOW, patch, plantBeds, round, TALL, type Bed } from './flowers'
import { inRing } from './geo'
import type { Kit } from './yards'

/** 큰길 모퉁이 글자 정원. 줄과 길은 항공사진, 나무와 등은 거리뷰 세 자리에서 잰 방향으로 놓음. 떨기와 꽃의 낱낱 자리는 어림 */
const ROWS: Point[][] = [
  [[-375, 423.2], [-360.4, 422.8]], [[-373.4, 427.5], [-360.4, 427.5]], [[-360.2, 428.4], [-360, 439]],
  [[-351.6, 422.2], [-339.4, 421.9]], [[-351.4, 432.3], [-340.6, 431.9]], [[-351.4, 436.3], [-340.8, 435.8]], [[-339, 430.4], [-338.9, 436.4]],
  [[-351.6, 441.6], [-345, 441.2]], [[-352.2, 447.9], [-349.6, 447.6], [-346.4, 445.1], [-341.9, 441.4]], [[-335.2, 426.7], [-324.8, 426.5], [-319.4, 421.9]], [[-335.2, 435.5], [-333.8, 434.4], [-328, 429.6]],
]
/** 낮게 다듬은 울타리의 윗잎 */
export const LETTER_HEDGES = [...ROWS.map(line => ({ line, size: .34, gap: .3 })), { line: [[-364, 443.4], [-359.4, 447.6]] as Point[], size: .5 }]
/** 가운데 돌길을 따라 선 가느다란 대왕참나무 줄 */
const OAKS: Point[] = [[-369, 424], [-364.5, 424], [-360.6, 424], [-349.9, 424], [-346.6, 424.2], [-339.4, 424], [-333.8, 423.8], [-359, 442.8]]
/** 둥근 원뿔꼴 향나무, 어린 대왕참나무, 여러 줄기 작은 나무 */
export const LETTER_TREES: [number, number, Kind, number, number?][] = [
  [-352, 434.1, 5, .85, .56], [-337.8, 434.1, 5, .85, .56], [-350.4, 445.4, 5, .8, .56], [-369.8, 429.9, 5, 1.45, .56], [-366.7, 433.2, 5, 1.5, .56], [-363.6, 436.2, 5, 1.4, .56], [-361.4, 439.4, 5, 1.3, .56],
  ...OAKS.map(([x, z], i): [number, number, Kind, number] => [x, z, 12, .92 + i * 5 % 4 * .06]), [-334.5, 430.6, 2, .5], [-332.6, 431.2, 2, .45], [-331, 424.6, 2, .5],
]
/** 돌길 양옆, 글자 앞뒤, 나무 둘레의 꽃 자리. 학생들이 해마다 심는 곳 */
const FLOWERS: Point[][] = [
  patch(-359.3, 427.3, -357.9, 439.4), patch(-359.7, 422.2, -358.6, 423.9), patch(-359.2, 441.3, -357.7, 447.4), patch(-353.2, 421.9, -352, 427.1), patch(-353, 430, -352.6, 439.6), patch(-353, 441.4, -351.9, 447.4),
  patch(-351, 434.95, -339.6, 435.6), patch(-351, 432.65, -339.6, 433.65), ...OAKS.slice(0, 7).map(([x, z]) => round(x, z, .95)),
]
export const LETTER_FLOORS: { ring: Point[]; look: 'sand' | 'soil' }[] = [{ ring: [[-352, 436.6], [-341, 436.2], [-337.4, 436.8], [-337.4, 439.6], [-342, 440.2], [-352, 439.8]], look: 'sand' }, ...FLOWERS.map(ring => ({ ring, look: 'soil' as const }))]
/** 서쪽 계단 옆, 위 보도 난간에서 돌길로 내려오는 비탈. 떨기로 덮는다(실제 모습은 확인하지 못한 어림) */
export const BANK: Point[] = [[-374.1, 425.5], [-374.1, 428.3], [-370.7, 428.4], [-370.7, 430.7], [-361, 440], [-361, 443], [-368.7, 436.4], [-377.1, 428.6], [-380.6, 425.9], [-380.4, 425.5]]
/** 풀과 떨기로 채운 화단 */
const LAWNS: Point[][] = [
  [[-370.8, 428.6], [-360.6, 428], [-360.3, 439.4], [-361, 439.8], [-370.8, 430.6]], [[-364.6, 441.4], [-359.4, 441.3], [-359.6, 447.8]], patch(-351.8, 422.6, -338.6, 427), patch(-351.8, 430, -339.4, 431.8), [[-351.8, 442], [-342, 441.8], [-346.1, 445], [-351.6, 447.4]],
  [[-335.4, 421.4], [-319.6, 420.6], [-324.4, 426.2], [-335.4, 426.6]], [[-335.4, 429.6], [-327.6, 429.4], [-333.9, 434.6], [-335.4, 435.4]], patch(-375, 423.8, -360.6, 424.5),
]

/** 돌길 가운데로 올라가는 노란 점자블록 */
export const LETTER_LINES: { p: Point[]; w: number; tone: string }[] = [{ p: [[-355.8, 450.4], [-355.9, 421.6]], w: .6, tone: '#dba53a' }]

export function humanLetters(k: Kit) {
  // 울타리 몸통. 위에 잎 덩이를 심어 윤곽을 흐린다
  for (const row of ROWS) for (let i = 1; i < row.length; i++) k.lean(row[i - 1], row[i], .4, k.y(...row[i - 1]) + .2, k.y(...row[i]) + .2, '#3f5a2c')
  // 꽃과 풀, 그 사이 낮은 떨기
  { const soil = (x: number, z: number) => k.y(x, z), taken = (x: number, z: number) => FLOWERS.some(ring => inRing(x, z, ring)), beds: Bed[] = FLOWERS.map(ring => ({ ring, per: 15, mix: [0, 1, 2, 5, 3, 4], tall: .24, wide: .36 }))
    for (const ring of LAWNS) beds.push({ ring, per: 5, mix: [LOW], tall: .26, wide: .5, bare: taken }, { ring, per: 1.5, mix: [TALL], tall: .62, wide: .55, bare: (x, z) => taken(x, z) || Math.sin(x * .8 + z * .5) + Math.sin(z * 1.1 - x * .35) < .1 }, { ring, per: 2.2, mix: [0, 2, 3, 1], tall: .3, wide: .34, bare: (x, z) => taken(x, z) || Math.sin(x * .9 - z * .6) + Math.sin(z * .7 + x * .5) < .95 })
    k.out.push(plantBeds(beds, soil))
    let n = 0; for (const ring of LAWNS) { const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0; for (let i = 0; i < w * d * .32; i++) { const x = x0 + (i * .618 % 1) * w, z = z0 + ((i + .5) * .755 % 1) * d; if (inRing(x, z, ring) && !taken(x, z)) k.grow(x, soil(x, z) - .12, z, 4, .3 + n++ * 7 % 5 * .07) } } }
  { const [x0, z0] = [-380.6, 425.4]; let n = 0; for (let i = 0; i < 27; i++) for (let j = 0; j < 24; j++) { const x = x0 + i * .76 + (j % 2) * .38 + Math.sin(j * 5.1 + i) * .14, z = z0 + j * .76 + Math.sin(i * 3.7 + j) * .14; if (inRing(x, z, BANK)) k.grow(x, k.y(x, z) - .14, z, 4, .4 + n++ * 7 % 5 * .06) } }
  // 글자와 받침
  { const x = -345, z = 434.3, y = k.y(x, z); k.b.box(10.4, .4, .9, x, y + .15, z, '#e4e2da'); for (const d of [-.09, 0, .09]) k.sign('명지대학교', x, z + d, 1.4, 2, d < 0 ? Math.PI : 0, d ? '#ffffff' : '#d5d8d6') }
  // 낮은 황토빛 돌단
  for (const line of [[[-341.4, 420.6], [-318, 419.4]], [[-341.6, 429.4], [-352.8, 429.6]], [[-352.8, 440.6], [-343.6, 440.2]], [[-376, 421.6], [-358.6, 421.2]]] as Point[][]) k.wall(line, .42, '#d9b98a', { cap: '#e3c89d', thick: .3 })
  // 길가 두 팔 등: 회색 기둥, 위로 살짝 들린 납작한 머리
  for (const [x, z, yaw] of [[-353.9, 437, .1], [-353.9, 427.8, .1], [-337.6, 425, .1], [-373, 424.7, .4]]) {
    const y = k.y(x, z), tone = '#80878a'
    k.b.add(new THREE.CylinderGeometry(.06, .1, 7.4, 10).translate(x, y + 3.7, z), tone); k.b.add(new THREE.CylinderGeometry(.17, .19, .35, 12).translate(x, y + .17, z), tone); k.solid(x, z, .3, .3, 0, y + 7.4, y - 1)
    for (const side of [-1, 1]) k.b.add(new THREE.BoxGeometry(1.5, .07, .2).translate(.75, 0, 0).rotateZ(.2).rotateY(side > 0 ? yaw : yaw + Math.PI).translate(x, y + 7.2, z), tone); k.lights.push([x, z]); for (const o of [-1.2, 1.2]) k.lens(new THREE.BoxGeometry(.6, .03, .16).rotateZ(o * .167), x + Math.cos(yaw) * o, y + 7.395, z - Math.sin(yaw) * o, yaw)
  }
  // 글자 앞 긴 의자
  { const x = -350, z = 438.4, y = k.y(x, z); k.b.box(2.2, .08, .5, x, y + .46, z, '#c9cbc6', .06); for (const d of [-.85, .85]) k.b.box(.1, .44, .42, x + d, y + .22, z, '#8f9492', .06); k.solid(x, z, 2.2, .5, .06, y + .5, y - .5) }
  // 큰길가 방향 표지, 걷는 사람 표지, 자전거 표지. 셋 다 북동쪽(오는 차)을 본다
  {
    const [x, z] = avenue(21.7, -9.6), y = k.y(x, z), yaw = 2.278, grey = '#a3a9ac', right: Point = [Math.cos(yaw), -Math.sin(yaw)], front: Point = [Math.sin(yaw), Math.cos(yaw)]
    const at = (a: number, f = 0): Point => [x + right[0] * a + front[0] * f, z + right[1] * a + front[1] * f]
    const box = (w: number, h: number, a: number, up: number, tone: string, f: number, deep = .02) => { const m = at(a, f); k.b.box(w, h, deep, m[0], y + up, m[1], tone, yaw) }
    const text = (t: string, a: number, up: number, size: number) => { const m = at(a, .22); k.sign(t, m[0], m[1], up, size, yaw, '#ffffff', undefined, y) }
    k.b.add(new THREE.CylinderGeometry(.11, .15, 6.9, 12).translate(x, y + 3.45, z), grey); k.solid(x, z, .32, .32, 0, y + 6.9, y - 1)
    for (const up of [5.35, 6.35]) box(3.6, .09, -1.8, up, grey, .06, .09)
    box(3.9, 1.9, -2.15, 5.85, '#c9cdce', .14, .04); box(3.84, 1.84, -2.15, 5.85, '#1f57a8', .17)
    box(.09, 1.05, -2.1, 5.72, '#f4f6f6', .19); box(1.15, .09, -2.1, 5.72, '#f4f6f6', .19)
    for (const [a, up, w] of [[-3.35, 6.12, .86], [-2.1, 6.52, .78], [-.72, 6.12, .86]]) box(w, .3, a, up, '#1c7a55', .19)
    text('홍남교', -3.35, 6.12, .22); text('가좌역', -2.1, 6.52, .2); text('증산역', -.72, 6.12, .22); text('증가로', -3.35, 5.72, .24); text('증가로', -.72, 5.72, .24); text('150m', -1.65, 5.12, .17)
    const m = at(0, .19), tri = (r: number, f: number, tone: string) => k.b.add(new THREE.CylinderGeometry(r, r, .02, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).rotateY(yaw).translate(m[0] + front[0] * f, y + 3, m[1] + front[1] * f), tone)
    tri(.52, 0, '#cf2f2c'); tri(.36, .02, '#f0b93a'); box(.07, .3, 0, 3, '#25282b', .23)
    const [bx, bz] = avenue(28, -9.5), by = k.y(bx, bz); k.b.add(new THREE.CylinderGeometry(.035, .035, 2.7, 8).translate(bx, by + 1.35, bz), grey); k.b.add(new THREE.CylinderGeometry(.3, .3, .03, 24).rotateX(Math.PI / 2).rotateY(yaw).translate(bx + front[0] * .05, by + 2.5, bz + front[1] * .05), '#1f66b8'); k.solid(bx, bz, .15, .15, 0, by + 2.7, by - 1)
  }
  // 큰길 학교 쪽 턱을 따라 휘장 단 가로등. 2026년 거리뷰에는 없고 사용자 요청으로 세움. 대왕참나무 사이 한가운데마다, 천은 길을 오가는 사람을 마주 본다
  for (const s of [35, 47.7, 60.9, 74, 87, 100, 113.2, 126.4, 139.5]) k.twin(...avenue(s, -7.6), Math.atan2(-.76006, .64985), 3)
}
