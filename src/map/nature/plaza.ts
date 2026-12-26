import * as THREE from 'three'
import type { Builder } from '../builder'
import type { Point } from '../campus'
import type { Floor, Kit } from '../yards'
import type { Line, Tree } from './draw'
import { line } from './draw'
import { nearby } from './near'
import { boxed } from './topiary'

/**
 * 창조예술관 앞 광장. 자리는 항공사진에서, 높이와 생김새는 2025년 거리뷰 열 자리와 탐방 영상으로 쟀다.
 * U는 찻길을 따라 남동쪽, V는 찻길에서 건물 쪽
 */
const U: Point = [.553, .833], V: Point = [.833, -.553], YAW = .586
const go = ([x, z]: Point, v: number, u: number): Point => [x + V[0] * v + U[0] * u, z + V[1] * v + U[1] * u]
/** 가운데, 건물 쪽 길이, 찻길 쪽 길이로 놓은 네모 */
const bed = (c: Point, v: number, u: number): Point[] => [go(c, -v / 2, -u / 2), go(c, v / 2, -u / 2), go(c, v / 2, u / 2), go(c, -v / 2, u / 2)]
const strip = (a: Point, c: Point, w: number): Point[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), x = -(c[1] - a[1]) / d * w / 2, z = (c[0] - a[0]) / d * w / 2; return [[a[0] + x, a[1] + z], [c[0] + x, c[1] + z], [c[0] - x, c[1] - z], [a[0] - x, a[1] - z]] }
const along = (a: Point, c: Point, n: number): Point[] => Array.from({ length: n }, (_, i) => [a[0] + (c[0] - a[0]) * i / (n - 1), a[1] + (c[1] - a[1]) * i / (n - 1)])

/** 잔디 칸. 뒤의 다섯은 키 작은 소나무가 선다 */
const GRASS: [Point, number, number][] = [[[169.9, -126.8], 3, 2.3], [[172.6, -123.3], 4.4, 3.2], [[174.8, -131.2], 3.4, 1.8], [[176, -127.6], 5, 3.5], [[181, -130.3], 4, 3.2], [[186, -132], 3.8, 3.2], [[183.6, -135.5], 4.2, 3.4], [[188, -139.8], 4.2, 5]]
/** 네모나게 깎은 울타리 칸. 가운데, 건물 쪽 길이, 찻길 쪽 길이, 높이 */
const HEDGE: [Point, number, number, number][] = [[[176, -118.6], 4, 2.6, 1], [[179.6, -122.5], 4.4, 2.6, .9], [[183.7, -126.3], 3.4, 2.4, .8], [[188.7, -128], 4.4, 2.6, .9], [[191.2, -133.2], 3.6, 3.2, .85]]
/** 바닥에 네모 쇠덮개를 두른 나무. 석 줄로 반듯하게 선다 */
const PITS: Point[] = [[181.6, -118.7], [186.3, -121.9], [191.2, -124.8], [184.9, -113.6], [189.7, -116.6], [194.5, -119.6], [187.8, -109.2], [193, -111.8], [197.8, -114.8], [205, -112.8], [206.5, -110.1]]
/** 찻길 쪽 돌담. 남쪽 끝에서 체육관 마당 담과 만난다 */
export const WALL: Point[] = [[182.9, -97.4], [197.4, -76.8]]
const SHRUBS: Point[] = [[211.7, -105], [220.1, -92.2]]
/** 돌담 바깥 풀 띠의 큰 가로수 */
const STREET_TREES: Point[] = [[181.6, -98], [184.8, -93.4], [187.9, -88.8], [191, -84], [194, -79.2]]

export const PLAZA_FLOORS: { ring: Point[]; look: Floor }[] = [
  ...GRASS.map(([c, v, u]) => ({ ring: bed(c, v, u), look: 'grass' as const })), ...HEDGE.map(([c, v, u]) => ({ ring: bed(c, v + .3, u + .3), look: 'soil' as const })),
  // 남동쪽 잔디 정원: 풀과 돌바닥 띠가 찻길과 나란히 번갈아 놓인다
  { ring: [[178.6, -103], [181.4, -106.4], [186.2, -109.4], [193.4, -109.4], [208.6, -85.8], [198.2, -78.4], [195.4, -76.6], [192.4, -80.2]], look: 'grass' },
  { ring: strip([185.6, -104.4], [188.8, -99.6], 1.3), look: 'granite' }, { ring: strip([188.9, -106.6], [193.2, -100.1], 1.3), look: 'granite' }, { ring: strip([188.6, -96.6], [199.6, -80], 3.2), look: 'granite' }, { ring: strip([194.2, -99], [203.6, -84.8], 1.2), look: 'granite' },
  { ring: [[195.2, -109.6], [203.6, -109.6], [210.8, -105.4], [219.6, -92], [210.4, -86.2]], look: 'grass' }, { ring: strip([194.3, -109.6], [209.7, -86.2], 1.5), look: 'granite' }, { ring: strip([211.2, -106], [220.6, -91.8], 2.2), look: 'shade' }, { ring: [[218.4, -103], [221, -103.6], [223.6, -101], [226, -96.6], [224.6, -93.8]], look: 'grass' },
]
export const PLAZA_LINES: Line[] = [line([[209.4, -103.4], [217.8, -90.6]], .32, '#b4b6b2'), line([[206.6, -95], [211.3, -87.8]], .32, '#b4b6b2')]
export const PLAZA_TREES: Tree[] = [
  // 옆으로 퍼진 키 작은 소나무
  ...([[175, -128.3], [177.4, -126.9], [181, -130.3], [186, -132], [182.4, -135], [185, -136], [187.4, -138.6], [188.8, -141.4], [183.7, -126.3], [179, -122.2], [191.2, -133.2], [188.9, -128]] as Point[]).map(([x, z], i): Tree => [x, z, 3, .66 + i * 3 % 4 * .05, .46 + i % 3 * .03]),
  ...PITS.map(([x, z], i): Tree => [x, z, 15, .57 + i * 5 % 4 * .03, 1.14]), ...STREET_TREES.map(([x, z], i): Tree => [x, z, 0, 1.02 + i * 3 % 4 * .06, 1.12]),
  // 잔디 정원 안의 나무 석 줄
  ...along([187.4, -103.4], [201, -83], 6).map(([x, z], i): Tree => [x, z, 15, .7 + i % 3 * .05, 1.1]), ...along([191.8, -106.2], [204.4, -87.2], 5).map(([x, z], i): Tree => [x, z, 15, .66 + i % 2 * .06, 1.1]), ...along([206.4, -104.6], [216.6, -89.4], 4).map(([x, z], i): Tree => [x, z, 0, .66 + i % 2 * .06, 1.1]),
]

/** 키 큰 짙은 등: 둥근 갓 셋, 가운데쯤 가로 막대 */
function mast(k: Kit, x: number, z: number) {
  const y = k.y(x, z), tone = '#333b45'; k.lights.push([x, z]); k.b.add(new THREE.CylinderGeometry(.07, .08, 3.4, 8).translate(x, y + 4.2, z), tone); k.b.add(new THREE.CylinderGeometry(.1, .11, 2.6, 8).translate(x, y + 1.3, z), tone); k.b.add(new THREE.CylinderGeometry(.17, .19, .16, 10).translate(x, y + .08, z), tone)
  for (let i = 0; i < 3; i++) { const a = YAW + i * 2.094, px = x + Math.sin(a) * .48, pz = z + Math.cos(a) * .48; k.b.box(.05, .05, .5, x + Math.sin(a) * .24, y + 5.72, z + Math.cos(a) * .24, tone, a); k.b.add(new THREE.CylinderGeometry(.16, .27, .14, 12).translate(px, y + 5.76, pz), tone); k.lens(new THREE.CylinderGeometry(.22, .22, .03, 12), px, y + 5.68, pz) }
  k.b.box(1.7, .045, .045, x, y + 4, z, tone, YAW + Math.PI / 2); k.solid(x, z, .3, .3, 0, y + 5, y - 1)
}
/** 비탈을 따라 기우는 얇은 네모 판 */
function plate(k: Kit, b: Builder, [p, q, r, s]: Point[], lift: number, tone: string, n = 1) {
  // n: 고르지 않은 땅에서도 묻히지 않게 잘게 나눠 땅을 따라 눕힌다
  const spot = (u: number, v: number) => { const mix = (i: 0 | 1) => (p[i] * (1 - u) + q[i] * u) * (1 - v) + (s[i] * (1 - u) + r[i] * u) * v, x = mix(0), z = mix(1); return [x, k.y(x, z) + lift, z] }
  const points: number[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = spot(i / n, j / n), c = spot((i + 1) / n, j / n), d = spot((i + 1) / n, (j + 1) / n), e = spot(i / n, (j + 1) / n); points.push(...a, ...d, ...c, ...a, ...e, ...d) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.computeVertexNormals(); b.add(g, tone)
}
/** 등받이 없는 긴 돌단. 윗면은 반듯하고 밑은 땅에 묻힌다 */
function beam(k: Kit, a: Point, c: Point, h: number, w: number) { const top = Math.max(k.y(...a), k.y(...c)) + h; k.lean(a, c, w, top, top, '#a9aba8', undefined, { from: Math.min(k.y(...a), k.y(...c)) - .5 }) }

export function plaza(k: Kit) {
  const group = new THREE.Group(), { fine, close } = nearby(group, [186, -112], k.y(186, -112) + 1, 170), stone = '#a3a5a3', cap = '#b9bbb7'
  boxed(k, HEDGE.map(([c, v, u, h]) => ({ line: [go(c, -v / 2, 0), go(c, v / 2, 0)], w: u, h })), '#cbdaa0', 1.3)
  boxed(k, [{ line: SHRUBS, w: 1.7, h: .8 }], '#c2d29c', 1.25)
  // 잔디 칸 둘레의 얇은 돌 테
  for (const [c, v, u] of GRASS) { const r = bed(c, v, u); for (let i = 0; i < 4; i++) k.strip([r[i], r[(i + 1) % 4]], .14, '#b7b9b5', .04) }
  // 소나무 칸에 흩어 놓은 네모 돌 의자
  for (const [v, u] of [[-2, 1.15], [-.5, 1.3], [1, 1.2], [-1.9, -1.1], [1.9, .2]] as const) { const [x, z] = go([176, -127.6], v, u); k.box(x, z, 1.1, .46, .46, '#8f9394', YAW, 0, true) }
  for (const [x, z] of [[181.8, -128.4], [185, -130.2], [186.6, -136.8]] as const) k.box(x, z, 1.1, .46, .46, '#8f9394', YAW, 0, true)
  // 나무 밑 네모 쇠덮개: 짙은 판, 가는 홈, 가운데 흙
  for (const [x, z] of PITS) {
    plate(k, k.b, bed([x, z], 2, 2), .07, '#53575a', 8); plate(k, k.b, bed([x, z], .8, .8), .095, '#6b5946', 3)
    for (let i = -4; i <= 4; i++) if (Math.abs(i) > 1) plate(k, fine, bed(go([x, z], 0, i * .22), 1.86, .05), .082, '#2f3234', 8)
  }
  // 찻길 쪽 돌담: 큰 돌판 줄눈. 윗선은 길을 따라 오른다
  {
    const [a, c] = WALL, end: Point = [209, -85], yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = 8, top = (f: number) => k.y(a[0], a[1]) + .82 + f * (k.y(c[0], c[1]) + 1.05 - k.y(a[0], a[1]) - .82), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
    for (let i = 0; i < n; i++) k.lean(at(i / n), at((i + 1) / n), .42, top(i / n), top((i + 1) / n), stone, undefined, { cap })
    for (let i = 1; i < d / 1.2; i++) { const f = i * 1.2 / d, [x, z] = at(f), y = k.y(x, z); fine.box(.025, top(f) - y + .3, .46, x, (top(f) + y - .3) / 2, z, '#7f8280', yaw) }
    const lift = top(1) - k.y(...c), run = 5; for (let i = 0; i < run; i++) { const p = (f: number): Point => [c[0] + (end[0] - c[0]) * f, c[1] + (end[1] - c[1]) * f], y = (f: number) => k.y(...p(f)) + lift + (.85 - lift) * f; k.lean(p(i / run), p((i + 1) / run), .42, y(i / run), y((i + 1) / run), stone, undefined, { cap }) }
  }
  // 잔디 정원의 긴 돌단: 어귀의 ㄱ자 턱과 나무 줄 사이 앉는 단
  beam(k, [178.6, -104.6], [181.6, -106.8], .28, .4); beam(k, [178.6, -104.6], [180.4, -101.8], .28, .4); beam(k, [183, -106], [185.8, -101.8], .34, .5)
  for (const u of [0, 5.6, 11.2]) beam(k, go([190.2, -97.8], 0, u), go([190.2, -97.8], 0, u + 3.6), .42, .5)
  // 키 큰 등
  for (const [x, z] of [[163.9, -130.4], [182.8, -120.8], [179.4, -101.6], [196.6, -122.6], [200.6, -110.6], [193.4, -87.6], [212.6, -96.6]] as const) mast(k, x, z)
  // 처마 앞에 늘어선 둥근 돌 말뚝
  for (const p of along([194.6, -139.4], [212.4, -112.8], 10)) { const [x, z] = go(p, -1.5, 0), y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.15, .15, .5, 12).translate(x, y + .25, z), '#c9cbc7'); k.b.add(new THREE.SphereGeometry(.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + .5, z), '#c9cbc7'); k.solid(x, z, .28, .28, 0, y + .6, y - .5) }
  close(); k.out.push(group)
}

/** 찻길 쪽 비탈에 묻히며 사라지는 긴 네 단과, 북서쪽 끝을 받치는 돌담 */
export function longSteps(k: Kit) {
  const n = 4, run = .7, rise = .165, yaw = Math.atan2(-.759, .651), top = k.y(169, -125.6), line: Point = [168.42, -122.54], foot = (n - 1) * run
  k.tiers(line[0] - .759 * foot, line[1] + .651 * foot, 12.8, n, run, rise, yaw, '#a3a6a5', .3, top - rise * n)
  const y = k.y(162.4, -127.6), t = -Math.atan2(.759, .651); k.b.box(2.6, top + .3 - y + .6, .7, 162.95, (top + .3 + y - .6) / 2, -127.95, '#a3a5a3', t); k.b.box(2.7, .1, .8, 162.95, top + .34, -127.95, '#b9bbb7', t); k.solid(162.95, -127.95, 2.6, .7, t, top + .4, y - .6)
}
