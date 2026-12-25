import * as THREE from 'three'
import { APRON } from './admin'
import type { Point } from './campus'
import type { Kit, Yard } from './yards'

/** 인문 건물 사이에 놓인 것들. 2025년 거리뷰와 같은 자리에서 견주어 맞췄다. 자리는 1~2m, 크기는 어림 */

/** 주차 정산소: 분리대를 따라 길게 앉은 상자. a는 남동쪽, d는 남서쪽 */
function booth(k: Kit) {
  const x = -238.9, z = 323.2, yaw = -.883, y = k.y(x, z), cos = Math.cos(yaw), sin = Math.sin(yaw), at = (a: number, d: number): Point => [x + a * cos + d * sin, z - a * sin + d * cos]
  const put = (a: number, d: number, up: number, w: number, h: number, t: number, tone: string) => { const [px, pz] = at(a, d); k.b.box(w, h, t, px, y + up + h / 2, pz, tone, yaw) }
  k.box(x, z, 2.5, .18, 1.6, '#9c9a93', yaw); k.box(x, z, 2.2, 2.5, 1.3, '#bcbab0', yaw, 0, true)
  { const [px, pz] = at(-1.1, 0); k.b.add(new THREE.CylinderGeometry(.65, .65, 2.5, 14).translate(px, y + 1.25, pz), '#3b4349') }
  for (const s of [-1, 1]) { put(0, s * .66, 1.02, 1.62, 1.12, .05, '#2b8c94'); for (const a of [-.4, .4]) put(a, s * .68, 1.1, .7, .96, .05, '#31454b'); put(0, s * .66, .5, 2.2, .04, .04, '#8d8c84') }
  { const [[ax, az], [cx, cz], [ex, ez], [gx, gz]] = [at(-.95, .66), at(.95, .66), at(1, 1.3), at(-1, 1.3)], q: [number, number, number][] = [[ax, y + 2.42, az], [cx, y + 2.42, cz], [ex, y + 2.06, ez], [gx, y + 2.06, gz]]; k.face(q, '#2f6fae') }
  put(0, 0, 2.5, 2.7, .12, 1.55, '#d9d8d1'); put(-.2, -.1, 2.62, .8, .52, .34, '#e6e6e1'); put(-.3, .08, 2.7, .36, .36, .02, '#8b8f90')
  put(1.11, 0, .12, .05, 1.95, .8, '#2f6fae'); put(1.13, 0, 1.25, .04, .6, .45, '#31454b')
  const [px, pz] = at(-2.15, .2); k.box(px, pz, .3, 3.1, .14, '#eceeed', yaw, 0, true); put(-2.15, .2, 2.3, .32, .82, .16, '#2f6fae'); put(-2.15, .2, 0, .32, .3, .16, '#2f6fae')
  k.sign('정산소', ...at(-2.15, .29), 2.7, .1, yaw, '#ffffff', undefined, y); k.sign('정산소', ...at(-2.15, .11), 2.7, .1, yaw + Math.PI, '#ffffff', undefined, y)
}

/** 하얀 갓 둘을 단 옛 가로등 */
function globes(k: Kit, x: number, z: number) {
  const y = k.y(x, z), tone = '#b9bfc0'; k.b.add(new THREE.CylinderGeometry(.07, .1, 5.4, 6).translate(x, y + 2.7, z), tone); k.b.add(new THREE.CylinderGeometry(.035, .035, 2.3, 6).rotateZ(Math.PI / 2 - .12).translate(x + .1, y + 5, z), tone)
  k.ball(x - 1, y + 4.72, z, .3, 1.25, .8, 1.25, 0, '#eceee8'); k.ball(x + 1.25, y + 5, z, .3, 1.25, .8, 1.25, 0, '#eceee8'); k.b.box(.3, .5, .2, x - .1, y + 3.4, z + .1, '#d8dbdb')
}

/** 학생회관 옆길 동쪽 돌턱. 산울타리가 바로 뒤에 붙는다 */
const KERB: Point[] = [[-248, 271.3], [-247.3, 282], [-246.6, 288.2], [-246.6, 296]]
/** 서쪽 주차장 어귀의 둥근 섬 둘 */
const ISLES: Point[][] = [[[-418.6, 313.4], [-418.9, 311.9], [-420, 311], [-423, 310.7], [-426, 310.9], [-428, 311.7], [-428.6, 312.9], [-427.6, 313.6]], [[-433.4, 313.2], [-434.2, 312.1], [-436, 312.1], [-437, 313.2], [-436.6, 314.4], [-434.4, 314.4]]]

export const BETWEEN_FLOORS: Yard['floors'] = [{ ring: APRON, look: 'asphalt' }, ...ISLES.map((ring): Yard['floors'][number] => ({ ring, look: 'stone' })), { ring: [[-419.2, 313.4], [-419.4, 312.5], [-427.8, 312.5], [-427.6, 313.6]], look: 'soil' }]
/** 건널목 사이 배수 철판의 콘크리트 테두리, 옆길 안쪽 노란 줄, 유리 다리 밑 과속 방지턱 */
export const BETWEEN_LINES: NonNullable<Yard['lines']> = [
  { p: [[-237.6, 336.9], [-225, 326.7]], w: .95, tone: '#b5b1a6' }, { p: [[-249.56, 262], [-249.66, 271], [-248.96, 281], [-248.26, 286.6], [-248.06, 289], [-248.06, 295.6]], w: .12 },
  { p: [[-205, 309.8], [-209, 310.2], [-213, 310.6], [-216.6, 310.9], [-221, 311.1], [-221.4, 306]], w: .2 },
  { p: [[-291.5, 280.5], [-287.3, 279.8]], w: 1.6, tone: '#d8ac3a' }, ...[0, 1, 2, 3].map(i => { const x = -291.2 + i * 1.05, z = 280.45 - i * .175; return { p: [[x, z + .75], [x + .75, z - .85]] as Point[], w: .32, tone: '#eceae2' } }),
]
export const BETWEEN_HEDGES: NonNullable<Yard['hedges']> = [.55, 1.15].map(d => ({ line: [[-248.2, 266.4], ...KERB].map(([x, z]): Point => [x + d, z]), size: .62, gap: .6 }))

export function humanBetween(k: Kit) {
  booth(k); globes(k, -242.1, 285); globes(k, -242.2, 271)
  k.wall(KERB, .15, '#b7b4ab', { thick: .2 }); for (const ring of ISLES) k.wall([...ring, ring[0]], .14, '#b9b6ad', { thick: .18 })
  { const x = -423.1, z = 313.3, y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.045, .06, 4.4, 8).translate(x, y + 2.2, z), '#2b2e31'); k.b.box(.5, .12, .22, x, y + 4.4, z, '#2b2e31') }
  // 학생회관 북쪽 난간의 현수막. 글은 거리뷰에서 읽은 것
  { const x = -268, z = 250.36, y = k.y(x, 249.2); k.sign('강풍에 날린 불씨, 되돌릴 수 없는 재난을 부릅니다', x, z, .7, .2, Math.PI, '#2d4f8f', undefined, y) }
}
