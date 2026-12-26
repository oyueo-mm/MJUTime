import * as THREE from 'three'
import type { Point } from './campus'
import { rail } from './dormyard'
import { brickWall, Sheets } from './library'
import type { Kind } from './trees'
import { slab } from './works'
import type { Kit, Yard } from './yards'

/** 생활관 뒷마당에서 서쪽으로: 벽돌 길, 돌마당, 등나무 쉼터, 바위 화단, 종합관 북쪽 날개 문 앞 풀빛 지붕.
 *  차례와 생김새는 유튜브 _9TWwKNDxSs 155~163초와 CkrnYH8wEFE 591~597초, 건물 모서리는 항공사진. 나무에 가린 쉼터·화단·지붕 자리는 어림 */
const PLANTER: Point[] = [[-326, 216.4], [-326.4, 219.2], [-328.6, 220.9], [-342.8, 225.5], [-344.8, 225.2], [-345.6, 223.6]]
/** 생활관 서쪽 채의 북쪽 벽을 따라가는 난간과 서쪽 끝벽을 따라가는 낮은 담 */
const SIDE: Point[] = [[-323.6, 224.4], [-332.6, 227.4], [-341.2, 230.2], [-343, 231.6]]
const END: Point[] = [[-343, 231.6], [-342.4, 247.4]]
/** 바위가 놓인 화단 앞쪽 */
const ROCKS: Point[] = [[-357, 238], [-354.6, 237.7], [-352.4, 238.1], [-350.2, 237.6], [-348.4, 238.8]]
const EAST_EDGE = -347.5, SHED = { x0: -355.6, x1: -339.9, z0: 248.5, z1: 250.75 }, DOOR = -346.2
const ARBOR = { x: [-353.2, -356.6], z: [227.9, 230.6, 233.3, 236] }

export const WEST_FLOORS: Yard['floors'] = [
  { ring: [[-313.4, 213], [-321.8, 214.8], [-326, 216.4], [-326.4, 219.2], [-328.6, 220.9], [-342.8, 225.5], [-344.6, 231.2], [-341.2, 230.2], [-332.6, 227.4], [-321.4, 223.8], [-314, 217.4]], look: 'brick' },
  { ring: [[-342.8, 225.5], [-344.8, 225.2], [-352.4, 226.8], [-352.4, 238.1], [-348.4, 238.8], [EAST_EDGE, 240], [EAST_EDGE, SHED.z0], [SHED.x0, SHED.z0], [SHED.x0, 251], [SHED.x1, 251], [SHED.x1, 247.6], [-342.4, 247.4], [-343, 231.6]], look: 'granite' },
  { ring: [[-352.4, 226.4], [-358, 228.2], [-358, 238], [-354.6, 237.7], [-352.4, 238.1]], look: 'brick' },
  { ring: [[-327.4, 225.2], [-327.9, 225.4], [-329.5, 220.7], [-329, 220.8]], look: 'grey' }, { ring: [[-337, 228.4], [-337.5, 228.6], [-339, 224.3], [-338.5, 224.4]], look: 'grey' },
]
/** 저절로 심긴 나무를 치우는 자리: 길, 돌마당, 쉼터, 지붕 */
export const WEST_CLEAR: Point[] = [[-321, 213], [-326, 216.4], [-342.8, 224.5], [-358.4, 226.6], [-358.4, 252], [-338, 252], [-341, 231], [-321, 226]]
export const WEST_TREES: [number, number, Kind, number, number?][] = [[-328.6, 218.4, 3, 1.05], [-333.4, 220.2, 9, 1.1], [-337.4, 221.8, 3, 1], [-341.6, 223.6, 0, .95], [-354.2, 241.2, 3, 1.15], [-350.2, 242.6, 9, 1.1], [-355.6, 245.4, 3, 1.1], [-350.6, 246.2, 0, 1]]
export const WEST_HEDGES: Yard['hedges'] = [
  { line: [[-327.4, 219], [-329, 219.9], [-341, 223.9]], size: .72, gap: .9 },
  ...([[-356, 239.6, 1.2], [-353, 239.9, 1.45], [-349.6, 239.7, 1.1], [-348.9, 242, .95], [-349, 244.6, .8]] as const).map(([x, z, size]) => ({ line: [[x, z], [x + .2, z]] as Point[], size })),
]

export function humanDormWest(k: Kit) {
  const b = k.b, s = new Sheets(), STEEL = '#4a5254'
  // 떨기를 두른 낮은 벽돌담, 끝의 줄무늬 기둥
  brickWall(k, s, PLANTER, .55, .34, '#c9c6bb', 'brownbrick')
  { const [x, z] = [-343.4, 224.2], y = k.y(x, z); for (let i = 0; i < 7; i++) b.add(new THREE.CylinderGeometry(.27, .27, .42, 16).translate(x, y + .2 + i * .42, z), i % 2 ? '#e6e5df' : '#33404a'); b.add(new THREE.SphereGeometry(.26, 16, 10).translate(x, y + 3.32, z), '#efe9d2'); k.solid(x, z, .5, .5, 0, y + 3, y - 1) }
  // 건물 쪽 난간은 시멘트 턱 위에 선다
  k.wall(SIDE, .3, '#a9a59a', { thick: .3 }); rail(k, SIDE, i => k.y(...SIDE[i]) + .28); k.wall(END, .75, '#b7b3a8', { thick: .28, cap: '#c6c3b8' })

  // 등나무 쉼터: 둥근 시멘트 기둥 두 줄, 덩굴 지붕, 등받이 없는 짙은 긴 의자
  { const [front, back] = ARBOR.x, zs = ARBOR.z, base = Math.max(...[front, back].flatMap(x => [zs[0], zs[3]].map(z => k.y(x, z)))), top = base + 2.65
    for (const x of [front, back]) { for (const z of zs) { const y = k.y(x, z) - .4; b.add(new THREE.CylinderGeometry(.21, .21, top - y, 14).translate(x, (top + y) / 2, z), '#b5afa1'); k.solid(x, z, .4, .4, 0, top, y) } b.box(.24, .24, zs[3] - zs[0] + 1.2, x, top + .1, (zs[0] + zs[3]) / 2, '#a49d8e') }
    for (let z = zs[0] - .4; z <= zs[3] + .41; z += .7) b.box(front - back + 1.3, .12, .1, (front + back) / 2, top + .27, z, '#8d8575')
    // 덩굴은 떨기 잎을 납작하게 이어 얹는다. 앞뒤 가장자리는 조금 늘어진다
    for (let i = 0; i < 40; i++) { const c = i % 4, z = zs[0] - .4 + Math.floor(i / 4) * (zs[3] - zs[0] + .8) / 9; k.grow(back - .35 + c * (front - back + .7) / 3 + Math.sin(i * 2.4) * .12, top - (c % 3 ? .05 : .3) + i * 7 % 3 * .06, z + Math.cos(i * 1.9) * .15, 4, .62 + i * 5 % 4 * .04) }
    for (let i = 0; i < 3; i++) { const z = (zs[i] + zs[i + 1]) / 2, x = back + .55, y = k.y(x, z); for (const d of [-.17, 0, .17]) b.box(.15, .06, 2.1, x + d, y + .43, z, '#4a3e36'); for (const d of [-.8, .8]) b.box(.42, .42, .09, x, y + .2, z + d, '#3b3531'); k.solid(x, z, .5, 2.1, 0, y + .46, y - .5) }
    for (const [i, text] of [[0, '금연구역'], [1, '상습흡연 민원다발지역']] as const) { const z = (zs[i] + zs[i + 1]) / 2, x = back + .24, y = k.y(x, z); b.box(.02, .8, 2.2, x, y + 1.45, z, i ? '#e9cf3f' : '#4f7fbd'); k.sign(text, x + .02, z, 1.45, i ? .2 : .36, Math.PI / 2, i ? '#c0392b' : '#ffffff', undefined, y) } }

  // 바위 화단
  for (let i = 1; i < ROCKS.length; i++) for (const f of [.12, .62]) { const n = i * 2 + (f > .5 ? 1 : 0), x = ROCKS[i - 1][0] + (ROCKS[i][0] - ROCKS[i - 1][0]) * f, z = ROCKS[i - 1][1] + (ROCKS[i][1] - ROCKS[i - 1][1]) * f + .3, r = .5 + n * 7 % 5 * .07, y = k.y(x, z); b.add(new THREE.IcosahedronGeometry(r, 1).scale(1.5, .72, .95).rotateY(n * .7).translate(x, y + .14, z), n % 2 ? 'rock#8f8d86' : 'rock#a19e95'); k.solid(x, z, r * 2.3, r * 1.5, n * .7, y + r * .7, y - .5) }
  // 화단 동쪽: 낮은 시멘트 턱과 굵은 손잡이 난간
  { const line: Point[] = [[EAST_EDGE - .15, 239.6], [EAST_EDGE - .15, SHED.z0 - .1]], [p, q] = line, up = (z: number) => k.y(p[0], z) + .3; k.wall(line, .3, '#aaa69b', { thick: .3 })
    for (const [h, t] of [[.42, .05], [.82, .1]]) b.add(slab(p, q, t, [up(p[1]) + h, up(q[1]) + h], [up(p[1]) + h + t, up(q[1]) + h + t]), '#c3c3bd'); for (let i = 0; i <= 5; i++) { const z = p[1] + (q[1] - p[1]) * i / 5; b.box(.07, .85, .07, p[0], up(z) + .42, z, '#b7b8b3') }
    k.solid(p[0], (p[1] + q[1]) / 2, .3, q[1] - p[1], 0, Math.max(up(p[1]), up(q[1])) + .9, up(q[1]) - 1.5) }

  // 지붕 밑 돌바닥과 그 아래 축대. 남쪽은 종합관과 사이가 깊게 꺼진 자리다
  { const { x0, x1, z0, z1 } = SHED, top = k.y(DOOR, SHED.z0 + .3) + .03, foot = Math.min(k.y(x0, z1 + 3), k.y(x1, z1 + 3)) - 1; k.platform([[x0 - .4, z0 - .3], [x1 + .4, z0 - .3], [x1 + .4, z1 + .3], [x0 - .4, z1 + .3]], top, 'granite', '#b3afa4', top - foot) }

  // 종합관 북쪽 날개의 문: 양옆이 흰 세로 살인 유리문
  const { x0, x1, z0, z1 } = SHED, y = k.y(DOOR, 249.6), wall = 251.02
  b.box(6.5, 4.4, 2.4, DOOR, y + .9, wall + 1.2, '#dcd8c6'); k.solid(DOOR, wall + 1.2, 6.5, 2.4, 0, y + 3, y - 3)
  b.box(3.9, 2.5, .08, DOOR, y + 1.25, wall - .03, '#e9ebe8'); b.box(1.9, 2.2, .06, DOOR, y + 1.12, wall - .08, '#59686b'); b.box(1.84, .75, .05, DOOR, y + .5, wall - .1, '#c3d0cd'); for (const h of [.72, .82]) b.box(1.84, .035, .05, DOOR, y + h, wall - .12, '#3a53a8')
  for (const x of [-.94, 0, .94]) b.box(.07, 2.24, .08, DOOR + x, y + 1.12, wall - .11, '#cdd2d1'); for (const x of [-.14, .14]) b.box(.03, .7, .06, DOOR + x, y + 1.2, wall - .15, '#eef1f0')
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) b.box(.05, 1.2, .05, DOOR + e * (1.05 + i * .13), y + 1.75, wall - .1, i % 2 ? '#9aa09e' : '#f4f5f2')
  b.box(.3, .42, .03, DOOR - 2.35, y + 1.6, wall - .03, '#f3efec'); b.box(.2, .2, .03, DOOR - 2.35, y + 1.65, wall - .05, '#cf3b34')
  // 앞을 가로지르는 한쪽으로 기운 풀빛 지붕, 뒤는 짙은 가로 살 담
  { const hi = y + 2.95, lo = y + 2.55, n = 7, at = (i: number) => x0 + (x1 - x0) * i / n; k.face([[x0 - .2, hi, z0 - .25], [x0 - .2, lo, z1 + .15], [x1 + .2, lo, z1 + .15], [x1 + .2, hi, z0 - .25]], '#2f8a78'); k.face([[x0 - .2, hi - .03, z0 - .25], [x1 + .2, hi - .03, z0 - .25], [x1 + .2, lo - .03, z1 + .15], [x0 - .2, lo - .03, z1 + .15]], '#3f9c88')
    for (let i = 0; i <= n; i++) { const x = at(i); b.add(slab([x, z0 - .2], [x, z1 + .1], .07, [hi - .13, lo - .13], [hi - .03, lo - .03]), STEEL); const g = k.y(x, z0); if (Math.abs(x - DOOR) > 1.6) { b.box(.1, hi - .1 - g + .3, .1, x, (hi - .1 + g - .3) / 2, z0, STEEL); k.solid(x, z0, .12, .12, 0, hi, g - 1) } }
    for (const [z, h] of [[z0, hi - .16], [z1, lo - .08]]) b.box(x1 - x0 + .3, .1, .08, (x0 + x1) / 2, h, z, STEEL)
    const slats = (p: Point, q: Point) => { const g = Math.min(k.y(...p), k.y(...q)), m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], long = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let i = 0; i < 9; i++) b.add(slab(p, q, .04, [g + .3 + i * .2, g + .3 + i * .2], [g + .42 + i * .2, g + .42 + i * .2]), '#3d3a38'); for (const c of [p, q, m]) b.box(.09, lo - g + .4, .09, c[0], (lo + g - .4) / 2, c[1], STEEL); k.solid(...m, Math.max(.12, Math.abs(q[0] - p[0])), Math.max(.12, Math.abs(q[1] - p[1])), 0, g + 2.2, g - 2.5); return long }
    slats([x0, z1], [DOOR - 3.3, z1]); slats([DOOR + 3.3, z1], [x1, z1]); slats([x0, z0], [x0, z1])
    const g = k.y(-352.6, z1); b.box(3, .75, .03, -352.6, g + 1.5, z1 - .07, '#e9cf3f'); k.sign('상습흡연 민원다발지역', -352.6, z1 - .1, 1.5, .26, Math.PI, '#c0392b', undefined, g) }
  k.out.push(...s.finish())
}
