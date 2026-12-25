import * as THREE from 'three'
import type { Point } from './campus'
import { COURT, dormFront, BACK_UP } from './dorm'
import { Sheets } from './library'
import { masonry, mix } from './masonry'
import { slab } from './works'
import type { Kit } from './yards'

/** 생활관 앞마당(1층 높이)과 뒤뜰(4층 높이), 뒤뜰 옆 낮은 정원(3층쯤). 높이는 모두 1층 바닥 T에서 잰다.
 *  자리는 항공사진, 높이는 거리뷰와 2023년 탐방 영상(뒤뜰 계단 스무 칸 남짓). 어림: 화분 자리, 정원 길 굽이, 쪽방 크기 */
const PALE = '#d3cfc4', RAIL = '#c9d0d0', long = (a: Point, c: Point) => Math.hypot(c[0] - a[0], c[1] - a[1])
/** 앞마당 바깥선: 서쪽 유리 지붕 쉼터에서 동쪽 붉은 바닥까지 */
const EDGE: Point[] = [dormFront(-8, 3.6), dormFront(4.6, 3.6), [-296.9, 233.9], [-291.1, 227.9], [-288.3, 229.2], [-280.9, 219.6], [-283.6, 217.5], [-283.6, 215.4], [-285.6, 212.8]]
export const DORM_COURT: Point[] = [...EDGE, ...[24.4, 20, 16.4, 12, 7, 2, -2.4, -8].map(s => dormFront(s, .05))]
/** 붉은 바닥 북쪽 끝에서 아래 마당으로 내려가는 계단 */
const DOWN: [Point, Point] = [[-282.3, 218.5], [-278.9, 214.1]]
/** 뒤뜰로 오르는 긴 돌계단. 아래 북쪽, 위 남쪽 */
const CLIMB: [Point, Point] = [[-307, 194.6], [-311.6, 203.8]], HALF = 1.2
const beside = ([a, c]: [Point, Point], f: number, v: number): Point => { const d = long(a, c), p = mix(a, c, f); return [p[0] - (c[1] - a[1]) / d * v, p[1] + (c[0] - a[0]) / d * v] }
const lowW = beside(CLIMB, 0, HALF), topW = beside(CLIMB, 1, HALF), topE = beside(CLIMB, 1, -HALF), lowE = beside(CLIMB, 0, -HALF), DECK: Point = [-303, 205.4]
export const DORM_YARD: Point[] = [[-312.6, 185.6], [-308.34, 185.6], beside(CLIMB, 0, HALF + .14), beside(CLIMB, 1, HALF + .14), topE, DECK, [-309.4, 214.8], [-314.9, 216.7], [-319.4, 213.4], [-321, 206], [-321, 199.6], [-314.6, 199.2], [-313.2, 193.6]]
const GARDEN: Point[] = [lowW, [-308.2, 185.6], [-306.6, 180], [-303.6, 176.6], [-298.4, 175], [-297.8, 191.1], DECK, topE, lowE]
/** 뒤뜰 판 밑으로 들어가는 빈 곳. 영상에는 어두운 입구만 보인다. 깊이 3.2m와 안쪽 벽은 어림 */
const NOOK: Point[] = [DECK, mix(DECK, topE, .42), [-306.6, 208.1], [-305, 208.33]]
/** 정원 서쪽 옹벽 */
const WALL: Point[] = [topW, lowW, [-308.2, 185.6], [-306.6, 180], [-303.6, 176.6], [-304.2, 173.6]]

/** 가로살 난간. 높이가 다른 두 점을 이어도 된다 */
const rail = (k: Kit, line: Point[], y: (i: number) => number, hard = true) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = long(a, c), [p, q] = [y(i - 1), y(i)], n = Math.max(1, Math.round(d / 1.5)); for (const h of [.3, .55, .8, 1.05]) k.b.add(slab(a, c, h > 1 ? .07 : .04, [p + h, q + h], [p + h + .05, q + h + .05]), RAIL); for (let j = 0; j <= n; j++) { const [x, z] = mix(a, c, j / n); k.b.box(.06, 1.08, .06, x, p + (q - p) * j / n + .54, z, RAIL) } if (hard) k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, d, .1, -Math.atan2(c[1] - a[1], c[0] - a[0]), Math.max(p, q) + 1.1, Math.min(p, q) - .4) } }
/** 곧은 계단: a가 아래, c가 위. flat은 가운데 참의 길이 */
function flight(k: Kit, [a, c]: [Point, Point], y0: number, y1: number, half: number, steps: number, flat = 0, tone = ['#b9b4a8', '#c3beb2']) {
  const d = long(a, c), run = (d - flat) / steps, rise = (y1 - y0) / steps, yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), hold = Math.ceil(steps / 2), ends: [number, number, number][] = []; let s = 0
  for (let i = 0; i < steps; i++) { const deep = run + (i === hold - 1 ? flat : 0), y = y0 + rise * (i + 1); ends.push([s, s + deep, y]); const [x, z] = mix(a, c, (s + deep / 2) / d); k.b.box(deep + .01, y - y0 + .8, half * 2, x, (y + y0 - .8) / 2, z, tone[i % 2], yaw); const [ex, ez] = mix(a, c, (s + .03) / d); k.b.box(.05, .02, half * 2, ex, y + .004, ez, '#89847a', yaw); s += deep }
  const at = (t: number) => { const e = ends.find(q => t <= q[1]) ?? ends[steps - 1], f = Math.max(0, Math.min(1, (t - e[0]) / run)); return e[2] - rise + rise * f }
  k.way([beside([a, c], -.02, half), beside([a, c], 1.02, half), beside([a, c], 1.02, -half), beside([a, c], -.02, -half)], (x, z) => at(Math.max(0, Math.min(d, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / d)))); return (f: number) => at(f * d)
}
/** 검은 띠를 두른 굵은 기둥 등 */
function post(k: Kit, x: number, z: number, y: number) { for (let i = 0; i < 6; i++) k.b.add(new THREE.CylinderGeometry(.19, .19, .4, 14).translate(x, y + .2 + i * .4, z), i % 2 ? '#4a4d50' : '#dddcd6'); k.b.add(new THREE.CylinderGeometry(.13, .13, .22, 12).translate(x, y + 2.5, z), '#f3ecd6'); k.b.add(new THREE.CylinderGeometry(.42, .42, .07, 18).translate(x, y + 2.64, z), '#c9cbc9'); k.solid(x, z, .4, .4, 0, y + 2.7, y - 1) }

export const dormLevel = (k: Kit) => k.y(...COURT.at) + COURT.up
export function dormCourt(k: Kit, T: number) {
  const s = new Sheets(), b = k.b, low = (p: Point) => Math.min(T - 1, k.soil(...p) - .6)
  k.platform(DORM_COURT, T, 'slab', PALE, 6)
  s.band(EDGE.map((p, i): Point => { const a = EDGE[Math.max(0, i - 1)], c = EDGE[Math.min(EDGE.length - 1, i + 1)], d = long(a, c); return [p[0] - (c[1] - a[1]) / d * .1, p[1] + (c[0] - a[0]) / d * .1] }), low, T + .1, 'chisel')
  for (let i = 1; i < 6; i++) b.add(slab(EDGE[i - 1], EDGE[i], .5, [T - .04, T - .04], [T + .12, T + .12]), '#cdc9be')
  rail(k, [EDGE[0], EDGE[1], EDGE[2], EDGE[3], EDGE[4], EDGE[5]], () => T + .1); rail(k, [EDGE[6], EDGE[7], EDGE[8]], () => T + .1)
  // 바닥: 붉은 벽돌 한 칸, 짙은 줄, 돌계단 앞 넓은 판
  const sheet = (ring: Point[], tone: string, up = .012) => b.add(new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, T + up, 0), tone)
  { const a = EDGE[6], c = EDGE[5], e: Point = [-285.5, 225.2], f: Point = [-287.8, 223.2]; const n = 26, m = 9; sheet([a, c, e, f], '#8e5a48'); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (u: number, v: number) => mix(mix(a, f, u), mix(c, e, u), v), o = j % 2 ? .5 : 0, u0 = Math.min(1, (i + o) / n), u1 = Math.min(1, (i + o + .92) / n); if (u1 - u0 > .006) sheet([p(u0, (j + .04) / m), p(u0, (j + .96) / m), p(u1, (j + .96) / m), p(u1, (j + .04) / m)], ['#a96a54', '#b27460', '#9f604c'][(i * 5 + j * 3) % 3], .02) } }
  for (const [p, q] of [[dormFront(12, 2.7), [-288.6, 228.9]], [dormFront(16.4, 2.7), [-287.9, 223.4]]] as [Point, Point][]) b.add(slab(p, q, .22, [T, T], [T + .015, T + .015]), '#8d8a84')
  { const line = [dormFront(1, 2.55), dormFront(4.6, 2.55), dormFront(8, 2.55), dormFront(11.6, 2.55)]; for (let i = 1; i < line.length; i++) b.add(slab(line[i - 1], line[i], .2, [T, T], [T + .015, T + .015]), '#a4604c') }
  // 유리 기둥 밑 쉼터: 밤색 기둥, 둥글게 휜 청록 지붕, 의자
  { const s0 = -7.4, s1 = 1.3, n = 6; for (let i = 0; i <= n; i++) { const at = s0 + (s1 - s0) * i / n, p = dormFront(at, 3); b.box(.14, 2.3, .14, p[0], T + 1.15, p[1], '#41332e'); k.solid(...p, .12, .12, 0, T + 2.3, T - 1); const bend = [[.15, 2.95], [1.3, 2.86], [2.4, 2.62], [3.15, 2.26]]; for (let j = 1; j < bend.length; j++) { const c = dormFront(at, bend[j - 1][0]), e = dormFront(at, bend[j][0]); b.add(slab(c, e, .08, [T + bend[j - 1][1] - .1, T + bend[j][1] - .1], [T + bend[j - 1][1], T + bend[j][1]]), '#41332e') }
      if (i) { const from = s0 + (s1 - s0) * (i - 1) / n; for (let j = 1; j < bend.length; j++) { const [o0, y0] = bend[j - 1], [o1, y1] = bend[j], c = [dormFront(from, o0), dormFront(at, o0), dormFront(at, o1), dormFront(from, o1)], v = [c[0][0], T + y0, c[0][1], c[3][0], T + y1, c[3][1], c[2][0], T + y1, c[2][1], c[0][0], T + y0, c[0][1], c[2][0], T + y1, c[2][1], c[1][0], T + y0, c[1][1]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...[0, 2, 1, 3, 5, 4].flatMap(m => [v[m * 3], v[m * 3 + 1] - .03, v[m * 3 + 2]])], 3)); g.computeVertexNormals(); b.add(g, '#3f9a8e') } } }
    b.add(slab(dormFront(s0, 3.15), dormFront(s1, 3.15), .1, [T + 2.18, T + 2.18], [T + 2.3, T + 2.3]), '#41332e') }
  // 바깥쪽은 가로 나무살 가림벽. 2023년 영상 591초
  for (let i = 0; i < 9; i++) b.add(slab(dormFront(-7.4, 3.02), dormFront(1.3, 3.02), .04, [T + .25 + i * .2, T + .25 + i * .2], [T + .37 + i * .2, T + .37 + i * .2]), i % 2 ? '#4a3a33' : '#54433a')
  const yaw = (s: number) => { const a = dormFront(s - 1), c = dormFront(s + 1); return -Math.atan2(c[1] - a[1], c[0] - a[0]) }
  for (const at of [-5.6, -2.8, 0]) { const [x, z] = dormFront(at, 1.5); k.box(x, z, 1.9, .44, .5, '#8a5f43', yaw(at), 0, true, T) } for (const [at, out] of [[6.6, 5.2], [9.4, 5]] as const) { const [x, z] = dormFront(at, out); k.box(x, z, 1.8, .44, .5, '#b9b4a8', yaw(at), 0, true, T) }
  // 북쪽 높은 화단 둘: 둥근 떨기와 난간
  for (const ring of [[[-287.6, 213.1], [-285.9, 213.5], [-284.2, 215.6], [-284.3, 217.2], [-286.2, 217.6], [-288.1, 215.4]]] as Point[][]) { b.volume(ring, T, T + .85, '#cfcbc0'); b.volume(ring.map((p): Point => mix(p, [-286, 215.4], .12)), T + .8, T + .9, '#6d5a43'); k.blocks.push({ ring, top: T + .9, bottom: T - 1 }) }
  for (const [x, z, size] of [[-287, 214.4, .85], [-285.4, 215.2, .8], [-285.4, 216.6, .62], [-286.6, 216.3, .7]]) k.grow(x, T + .88, z, 4, size)
  for (const [x, z] of [[-298.4, 232], [-293, 229.6], [-288.7, 227.9], [-284.6, 222.4], [-288.5, 218.4]]) post(k, x, z, T)
  // 노란 안내판, 흰 게시판
  b.box(.5, .8, .05, -288.5, T + .75, 228.6, '#e8b23a', .9)

  // 아래 마당으로 내려가는 계단
  const foot = k.y(-278.4, 213.4) + .1, y = flight(k, [DOWN[1], DOWN[0]], foot, T, 1.35, Math.max(8, Math.round((T - foot) / .17)))
  for (const v of [-1.42, 1.42]) { const line = [0, 1].map(f => beside([DOWN[1], DOWN[0]], f, v)); b.add(slab(line[0], line[1], .2, [foot - 1, foot - 1], [y(0) + .3, T + .16]), '#cdc9be'); rail(k, line, i => i ? T + .1 : foot + .2); const e = beside([DOWN[1], DOWN[0]], 0, v * 1.09), f = beside([DOWN[1], DOWN[0]], 1, v * 1.09); s.band([e, f], foot - 1, p => foot + .3 + (T + .16 - foot - .3) * long(p, e) / long(e, f), 'chisel') }
  // 아래 마당의 흰 그늘막
  { const x = -279, z = 208.2, g = k.y(x, z); for (const [u, v] of [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]]) b.box(.06, 2.1, .06, x + u, g + 1.05, z + v, '#d9dcdc'); b.add(new THREE.ConeGeometry(1.5, .55, 4).rotateY(Math.PI / 4).translate(x, g + 2.35, z), '#f1f1ed'); k.solid(x, z, 1.9, 1.9, 0, g + 2.4, g - .5) }
  k.out.push(...s.finish())
}

/** 북쪽 끝: 동쪽 벽을 따라 온 길에서 정원으로 꺾어 오르는 붉은 벽돌 계단. 2023년 탐방 영상 519~543초.
 *  어림: 단 수(남은 높이를 17cm쯤으로 나눔), 참 자리, 환기 구조물 크기 */
function dormNorth(k: Kit, T: number) {
  const A: Point = [-282.93, 171.24], C: Point = [-297.95, 174.14], d = long(A, C), RED = ['#a2604d', '#ad6b57'], b = k.b, at = (f: number, v: number): Point => beside([A, C], f / d, v), foot = k.y(...at(-.6, 0)) + .02, half = 2.25, run = .3
  const steps = Math.max(8, Math.round((T - foot) / .17)), one = Math.floor(steps * .5), rest = 1.5, y1 = foot + (T - foot) * one / steps, m1 = one * run, m2 = m1 + rest, end = m2 + (steps - one) * run
  const low = flight(k, [at(0, 0), at(m1, 0)], foot, y1, half, one, 0, RED), high = flight(k, [at(m2, 0), at(end, 0)], y1, T, half, steps - one, 0, RED)
  k.platform([at(m1, -half), at(m2 + .02, -half), at(m2 + .02, half), at(m1, half)], y1, 'brick', '#9c5a48', 3)
  // 계단 밑 평평한 벽돌 참
  k.platform([at(.1, -half - .2), at(.1, half + .1), [-280.5, 168.5], [-279.4, 172.7], [-279.2, 174.8], [-281.8, 174.8]], foot, 'brick', '#8f5545', 1.6)
  // 계단 끝에서 정원 어귀까지
  k.platform([at(end, -half - .5), [-297.6, 176.7], [-297.6, 178.6], [-298.2, 178.6], GARDEN[4], GARDEN[3], [-304, 173.2], at(end, half)], T, 'brick', '#8f5545', 5)
  const height = (f: number) => f < 0 ? foot : f < m1 ? low(f / m1) : f < m2 ? y1 : f < end ? high((f - m2) / (end - m2)) : T
  // 북쪽 가장자리: 시멘트 턱과 푸른 회색 난간. 남쪽은 건물에 붙은 낮은 담
  const marks = [0, m1, m2, end, end + 4.6], edge = (v: number, up: number, from = 0) => { for (let i = from + 1; i < marks.length; i++) b.add(slab(at(marks[i - 1], v), at(marks[i], v), .24, [foot - 2, foot - 2], [height(marks[i - 1]) + up, height(marks[i]) + up]), '#b9b4a8') }
  edge(half + .1, .16); rail(k, marks.map(f => at(f, half + .1)), i => height(marks[i]) + .14)
  for (let i = 1; i < 4; i++) b.add(slab(at(marks[i - 1], -half - .12), at(marks[i], -half - .12), .24, [foot - 2, foot - 2], [height(marks[i - 1]) + .5, height(marks[i]) + .5]), '#d3cfc4')
  // 정원 어귀 오른쪽의 환기 구조물: 시멘트 상자와 가로살
  { const x = -302.7, z = 174.6, yaw = -.12; b.box(2.2, 2.7, 2.2, x, T + 1.35, z, '#a9a79f', yaw); b.box(2.5, .75, 2.5, x, T + .37, z, '#b7b3a8', yaw); b.box(2.4, .14, 2.4, x, T + 2.74, z, '#c4c1b7', yaw); for (const [dx, dz, w, e] of [[1.12, 0, .04, 1.5], [0, 1.12, 1.5, .04]] as const) { b.box(w, 1.35, e, x + dx, T + 1.75, z + dz, '#3a3d3e', yaw); for (let i = 0; i < 8; i++) b.box(w + .05, .05, e + .05, x + dx, T + 1.15 + i * .17, z + dz, '#7d8182', yaw) } k.solid(x, z, 2.5, 2.5, yaw, T + 2.8, T - 1) }

  // 동쪽 벽을 따라 오는 길: 바깥 난간, 벽 쪽 낮은 화단과 소나무, 짙은 줄, 계단 밑 배수로
  const path: Point[] = [[-275.2, 209.4], [-274.5, 200], [-274.2, 192], [-274.4, 184], [-275.2, 175], [-276.6, 173.7], [-279.1, 173.2]], y = (p: Point) => k.y(...p); for (let i = 1; i < path.length; i++) k.lean(path[i - 1], path[i], .24, y(path[i - 1]) + .22, y(path[i]) + .22, '#b3aea2'); rail(k, path, i => y(path[i]) + .2)
  const bed: Point[] = [[-281.5, 201.6], [-279.5, 195], [-278.8, 189], [-278.6, 182.4], [-279.4, 178.4]], wallX: Point[] = [[-283.7, 201.6], [-281.3, 195], [-280.6, 189], [-280.4, 182.4], [-280.8, 178.4]]
  for (let i = 1; i < bed.length; i++) k.lean(bed[i - 1], bed[i], .2, y(bed[i - 1]) + .9, y(bed[i]) + .9, '#cfccc3', undefined, { cap: '#dcd9d1' }); for (const i of [0, bed.length - 1]) k.lean(bed[i], wallX[i], .2, y(bed[i]) + .9, y(bed[i]) + .9, '#cfccc3', undefined, { cap: '#dcd9d1' })
  bed.slice(1).forEach((p, i) => { const q = bed[i], r = wallX[i + 1], t = wallX[i], up = (o: Point) => y(o) + .78; k.face([[p[0], up(p), p[1]], [r[0], up(p), r[1]], [t[0], up(q), t[1]], [q[0], up(q), q[1]]], '#5f5140'); k.face([[q[0], up(q), q[1]], [t[0], up(q), t[1]], [r[0], up(p), r[1]], [p[0], up(p), p[1]]], '#5f5140'); const m = mix(mix(p, q, .5), mix(r, t, .5), .5); k.grow(m[0], up(m), m[1], i % 2 ? 4 : 13, i % 2 ? .75 : .8) })
  { const p: Point = [-280.4, 174.6], q: Point = [-281.5, 168.9]; b.add(slab(p, q, .28, [y(p), y(q)], [y(p) + .03, y(q) + .03]), '#4d5354'); const line: Point[] = [[-283.1, 168.9], [-280.6, 168.4], [-279.5, 172.6]]; for (let i = 1; i < 3; i++) k.lean(line[i - 1], line[i], .2, foot + .2, foot + .2, '#b3aea2'); rail(k, line, () => foot + .18) }
}

/** first는 1층 바닥. 여기서 T는 정원 바닥, Y는 뒤뜰 바닥 */
export function dormBack(k: Kit, first: number) {
  const T = first + BACK_UP.garden, Y = first + BACK_UP.yard
  const s = new Sheets(), { stone, soil } = masonry(k, s), b = k.b, seen = k.y
  const flat = (ring: Point[], y: number, tone: string) => b.add(new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), tone)
  // 옹벽 뒤 땅 높이는 마당을 깔기 전에 재 둔다
  const natural = WALL.map((p, i) => i < 3 ? Y + .12 : Math.max(T + .25, Math.min(Y + .1, seen(p[0] - .9, p[1] - .9) + .2))), top = (p: Point) => { const i = WALL.findIndex(q => q === p); if (i >= 0) return natural[i]; let best = 0, far = 1e9; for (let j = 1; j < WALL.length; j++) { const a = WALL[j - 1], c = WALL[j], d = long(a, c), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / d / d)), m = long(p, mix(a, c, t)); if (m < far) { far = m; best = natural[j - 1] + (natural[j] - natural[j - 1]) * t } } return best }
  k.platform(GARDEN, T, 'soil', '#8d8778', 3); k.platform(DORM_YARD.flatMap(p => p === DECK ? [NOOK[1], NOOK[2], NOOK[3]] : [p]), Y, 'brick', '#8d6355', 5)
  // 빈 곳: 위는 얇은 판, 아래는 정원과 같은 높이의 돌바닥, 안쪽 세 면은 벽
  k.platform(NOOK, Y, 'brick', '#b9b5aa', 1.05); flat(NOOK, T + .02, '#76736b'); for (const [p, q] of [[NOOK[1], NOOK[2]], [NOOK[2], NOOK[3]], [NOOK[3], NOOK[0]]]) k.lean(p, q, .16, Y - 1.05, Y - 1.05, '#57554f', undefined, { from: T - .5 })
  // 쪽방 앞 돌바닥
  flat([lowE, mix(DECK, topE, .98), DECK, [-300.2, 201.4], [-302.6, 198.4], [-303.4, 195.6]], T + .026, '#bdb8ac')
  const behind = WALL.slice(2).map((p, i): Point => i ? [p[0] - 2.4, p[1] - 2.2] : [p[0] - 2.8, p[1]]), level = behind.map(p => Math.max(T, seen(...p)))
  stone(WALL, top, () => T - 1, .5, 'chisel'); soil(WALL.slice(2), behind, p => top(p) - .04, p => { let best = 0, far = 1e9; for (let j = 1; j < behind.length; j++) { const a = behind[j - 1], c = behind[j], d = long(a, c), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1])) / d / d)), m = long(p, mix(a, c, t)); if (m < far) { far = m; best = level[j - 1] + (level[j] - level[j - 1]) * t } } return best + .03 }, 14, '#76854c')
  dormNorth(k, T)

  // 긴 돌계단: 서쪽은 막돌 옹벽과 난간, 동쪽은 비스듬한 돌턱과 난간
  const y = flight(k, CLIMB, T, Y, HALF, 20, 1.6, ['#a39d92', '#aea89c'])
  { const line = [0, .42, .58, 1].map(f => beside(CLIMB, f, -HALF - .14)); for (let i = 1; i < 4; i++) { const f = [0, .42, .58, 1]; b.add(slab(line[i - 1], line[i], .28, [T - .5, T - .5], [y(f[i - 1]) + .5, y(f[i]) + .5]), '#cbc7bb') } rail(k, line, i => y([0, .42, .58, 1][i]) + .45); rail(k, [topW, lowW, [-308.2, 185.6]], () => Y + .12)
    // 옹벽에 난 가로살 환기창
    const a = beside(CLIMB, .1, HALF - .27), c = beside(CLIMB, .34, HALF - .27); b.add(slab(a, c, .08, [T + .9, T + 1.5], [T + 3.1, T + 3.1]), '#2f2a27'); for (let i = 0; i < 6; i++) b.add(slab(a, c, .2, [T + 1.5 + i * .27, T + 1.5 + i * .27], [T + 1.67 + i * .27, T + 1.67 + i * .27]), '#8a7566') }

  // 뒤뜰 끝 판: 난간, 두꺼운 돌띠, 그 아래 붉은 벽돌 쪽방과 어두운 빈 곳
  { const a = DECK, c = topE, d = long(a, c), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), out: Point = [(c[1] - a[1]) / d, -(c[0] - a[0]) / d], sign = out[1] < 0 ? 1 : -1, put = (f0: number, f1: number, y0: number, y1: number, o: number, tone: string, t = .16) => { const [x, z] = mix(a, c, (f0 + f1) / 2); b.box((f1 - f0) * d, y1 - y0, t, x + out[0] * sign * o, (y0 + y1) / 2, z + out[1] * sign * o, tone, yaw) }
    put(0, 1, Y - 1.05, Y + .06, .16, '#cfcbc0', .3); put(.42, .47, T, Y - 1.05, .2, '#c9c5b9', .34); const e = [mix(a, c, .47), mix(a, c, 1)].map(([x, z]): Point => [x + out[0] * sign * .16, z + out[1] * sign * .16]); s.band(e, T, Y - 1.05, 'redbrick'); put(.68, .9, T + 1.05, T + 1.95, .2, '#e6e5de'); for (const [f, g] of [[.69, .785], [.795, .89]]) put(f, g, T + 1.12, T + 1.88, .23, '#3d6167'); rail(k, [a, c], () => Y + .04) }

  // 정원 길: 옅은 돌판, 가운데 배수로, 돌턱, 굽은 의자
  { const c = new THREE.CatmullRomCurve3(([[-298.6, 175.2], [-299.8, 176.6], [-301.8, 179.4], [-303.2, 184.6], [-303, 190], [-304.4, 193.6], [-306.2, 195.2]] as Point[]).map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getPoints(26).map((p): Point => [p.x, p.z]), side = (v: number) => c.map((p, i): Point => { const a = c[Math.max(0, i - 1)], q = c[Math.min(c.length - 1, i + 1)], d = long(a, q); return [p[0] - (q[1] - a[1]) / d * v, p[1] + (q[0] - a[0]) / d * v] }), L = side(1.5), R = side(-1.5), l = side(.09), r = side(-.09)
    for (let i = 1; i < c.length; i++) { flat([L[i - 1], L[i], R[i], R[i - 1]], T + .03, i % 2 ? '#c6c1b5' : '#cdc8bc'); flat([l[i - 1], l[i], r[i], r[i - 1]], T + .04, '#6f7170'); for (const e of [L, R]) b.add(slab(e[i - 1], e[i], .16, [T, T], [T + .12, T + .12]), '#a9a498') }
    flat([lowW, lowE, [-303.4, 195.6], [-303.6, 193], [-306.6, 193.2]], T + .028, '#c9c4b8'); for (const i of [12, 13, 14]) b.add(slab(side(-1.85)[i - 1], side(-1.85)[i], .5, [T, T], [T + .45, T + .45]), '#b7b2a6')
    // 어귀의 넓은 돌바닥과 건물 쪽 흰 담, 통나무를 두른 화단
    flat([[-298, 176.8], [-303.6, 176.8], [-304.6, 180.6], [-303.9, 183.4], [-299, 182.6]], T + .022, '#cbc6ba'); for (const [p, q] of [[[-298.2, 177.2], [-298.45, 186.4]], [[-298.45, 186.4], [-298.3, 191.4]]] as [Point, Point][]) k.lean(p, q, .2, T + 1.5, T + 1.5, '#dedbd3', undefined, { cap: '#e8e6df', from: T - .5 })
    { const bed: Point[] = [[-298.6, 178.4], [-300, 178.8], [-300.5, 180.4], [-300.2, 182.6], [-298.7, 183]]; b.volume(bed, T, T + .3, '#6a5a45'); for (let i = 1; i < bed.length; i++) { const d = long(bed[i - 1], bed[i]), n = Math.round(d / .16); for (let j = 0; j < n; j++) { const [x, z] = mix(bed[i - 1], bed[i], j / n); b.box(.13, .42 + j % 3 * .03, .13, x, T + .2, z, j % 2 ? '#8a7558' : '#7b684e') } } for (const [x, z, size] of [[-299.4, 179.4, .55], [-299.6, 180.8, .6], [-299.4, 182, .5]]) k.grow(x, T + .28, z, 4, size); k.grow(-299.2, T + .28, 180.6, 9, .42) }
    let j = 0; for (let i = 1; i < c.length - 9; i += 1) for (const [v, kind, size] of [[2.35, 4, .72], [-2.4, 4, .66], [3.3, 13, .8], [-3.4, 4, .8]] as const) { const p = side(v)[i]; if (p[1] < 181.4) continue; if (++j % 4 === 0 && kind === 4) continue; if (i % 2 && kind === 13) continue; if (p[0] > -299 + (p[1] > 192 ? (192 - p[1]) * .38 : 0) || p[0] < -307.4) continue; k.grow(p[0], T, p[1], kind, size * (.85 + j * .37 % 1 * .35)) }
    for (const [x, z] of [[-301.2, 196.4], [-303.4, 199.6], [-302.2, 201.6]] as Point[]) k.grow(x, T, z, 4, .95); k.grow(-302.2, T, 199, 0, .62); k.grow(-300.4, T, 187.6, 13, 1); k.grow(-305.6, T, 183.6, 3, .8) }

  // 뒤뜰 바닥: 회색 띠, 흰 빗금, 노란 점자 띠
  const line = (a: Point, c: Point, w: number, tone: string, up = .012) => b.add(slab(a, c, w, [Y, Y], [Y + up, Y + up]), tone)
  line([-320.8, 202.6], [-311, 206.4], .55, '#a7a49b'); line([-313, 194], [-319.6, 212.6], .5, '#a7a49b'); line([-308.8, 190], [-312.8, 190], .5, '#a7a49b'); line([-316.6, 199.6], [-311.4, 208], .5, '#a7a49b')
  for (let i = 0; i < 6; i++) line([-317.6 + i * .95, 208.8 - i * .95], [-316.4 + i * .95, 209.4 - i * .95], .14, '#efeee8', .02); line([-317.9, 207.9], [-312.2, 202.4], .12, '#efeee8', .02); line([-316, 210], [-310.6, 204.6], .12, '#efeee8', .02)
  // 장애인 주차 칸
  for (const [a, c] of [[[-312.2, 185.9], [-312.2, 189.8]], [[-309, 185.9], [-309, 189.8]], [[-312.2, 189.8], [-309, 189.8]], [[-311.4, 186.2], [-311.4, 189.6]]] as [Point, Point][]) line(a, c, .12, '#efeee8', .02); b.add(new THREE.RingGeometry(.42, .56, 20).rotateX(-Math.PI / 2).translate(-310.1, Y + .02, 187.9), '#efeee8')
  k.out.push(...s.finish()); return Y
}
