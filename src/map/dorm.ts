import * as THREE from 'three'
import type { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point, SkinId } from './campus'
import { plate } from './plate'
import { leaves } from './entry'
import { slab } from './works'

/** 생활관 건물. 아홉 층: 1·2층 옅은 돌, 3~8층 벽돌, 9층 하얀 판. 서쪽 날개는 한 층 낮고 끝까지 벽돌.
 *  정면 자리는 카카오 거리뷰 세 자리에서 각도로 풀었고(창 간격 4.72m, 유리 기둥 6.4m) 모습은 학교 뉴스 영상, 지붕은 드론 영상과 항공사진.
 *  어림: 뒤쪽 창 간격, 북쪽 끝 벽, 돌계단 통로의 깊이 */
export const STOREY = { stone: 3.4, brick: 3.1, white: 3.4 }
/** 1층 바닥에서 잰 높이: 돌 벽 끝, 벽돌 끝, 지붕 */
export const DORM_UP = { stone: 6.8, brick: 25.4, roof: 28.8 }
/** 뒤쪽은 언덕이라 뒤뜰이 4층 바닥, 그 아래 정원이 3층쯤이다. 거리뷰에서 뒷문 위로 벽돌 네 줄과 하얀 9층이 보이고, 골목 높이도 4층 바닥과 맞는다 */
export const BACK_UP = { garden: 6.5, yard: 9.9 }
/** 앞마당(1층 바닥) 높이를 정하는 자리와 그 땅에서 올린 높이 */
export const COURT = { at: [-284.4, 230] as Point, up: 3.7 }
const J: Point = [-319.5, 240.6]
const OUT: Point[] = [J, [-314.2, 238], [-305.4, 232], [-297.2, 225.6], [-291.3, 216.7], [-284.6, 204.5], [-281.2, 195.2], [-280.5, 189], [-280.3, 182.3], [-281.7, 173.6]]
const IN: Point[] = [[-297.6, 176.8], [-297.9, 191.1], [-302.9, 205.6], [-310.9, 217]]
const WING: Point[] = [J, [-325.4, 243.6], [-339.6, 246.9], [-341.4, 232.1], [-323.5, 226.3]]
const HOUSE: Point[] = [[-322.2, 222.6], [-314.9, 216.7], [-307.3, 224.8], [-314.6, 230.7]]
const mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
const long = (a: Point, c: Point) => Math.hypot(c[0] - a[0], c[1] - a[1])

/** 선을 따라 잰 거리로 점을 찾는다 */
class Track {
  private readonly line: Point[]; private readonly run: number[] = [0]
  constructor(points: Point[], round: boolean) {
    this.line = round ? new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getPoints(300).map((p): Point => [p.x, p.z]) : points
    for (let i = 1; i < this.line.length; i++) this.run.push(this.run[i - 1] + long(this.line[i - 1], this.line[i]))
  }
  get length() { return this.run[this.run.length - 1] }
  at(d: number): Point { let i = 1; while (i < this.line.length - 1 && this.run[i] < d) i++; return mix(this.line[i - 1], this.line[i], (d - this.run[i - 1]) / (this.run[i] - this.run[i - 1])) }
  near(p: Point) { let best = 0, far = 1e9; this.line.forEach((q, i) => { const d = long(p, q); if (d < far) { far = d; best = this.run[i] } }); return best }
}
const front = new Track(OUT, true), rear = new Track(IN, true), ZERO = front.near([-305.4, 232]), BAY = 4.72, FIRST = 2.24
/** 정면 칸의 경계. 0은 유리 기둥 오른쪽 끝에서 80cm 왼쪽 */
const SHAFT = [-5.6, .8] as const, HOLE = [12, 16.1] as const, DEEP = 6.6
const EDGES = [-ZERO, -11.1, -6.7, SHAFT[0], -2.4, SHAFT[1], ...Array.from({ length: 14 }, (_, i) => FIRST + BAY * i), front.length - ZERO - 1.7, front.length - ZERO]
const LOW = [...EDGES, ...HOLE].sort((a, b) => a - b)
const spot = (s: number): Point => front.at(s + ZERO)
/** 정면 벽에서 옆으로 s, 앞으로 out 나간 자리. 벽면이 칸마다 꺾인 것을 그대로 따른다 */
export function dormFront(s: number, out = 0, edges = EDGES): Point {
  let i = 1; while (i < edges.length - 1 && edges[i] < s) i++; const a = spot(edges[i - 1]), c = spot(edges[i]), d = long(a, c), p = mix(a, c, (s - edges[i - 1]) / (edges[i] - edges[i - 1])); return [p[0] - (c[1] - a[1]) / d * out, p[1] + (c[0] - a[0]) / d * out]
}
const REAR_BAYS = 10, back = Array.from({ length: REAR_BAYS + 1 }, (_, i) => rear.at(rear.length * i / REAR_BAYS))
const NORTH = [0, 1, 2, 3].map(i => mix(OUT[OUT.length - 1], IN[0], i / 3)), outer = EDGES.map(spot)
const EAST: Point[] = [...outer, ...NORTH.slice(1, 3), ...back, WING[4]]
/** 1·2층은 정면 돌계단 통로가 파여 있다 */
const EAST_LOW: Point[] = [...LOW.flatMap((s): Point[] => { const p = dormFront(s); return s === HOLE[0] ? [p, dormFront(s, -DEEP)] : s === HOLE[1] ? [dormFront(s, -DEEP), p] : [p] }), ...NORTH.slice(1, 3), ...back, WING[4]]
const wing = new Track(WING.slice(0, 3), false), WEST: Point[] = [...Array.from({ length: 6 }, (_, i) => wing.at(wing.length * i / 5)), ...WING.slice(3)]
const TOWER: Point[] = [mix(WING[3], WING[2], -.03), mix(WING[2], WING[3], -.03), mix(WING[2], WING[1], .32), mix(WING[3], WING[4], .24)]

interface Tools { b: Builder; T: number; wall: (parts: Point[][], from: number, to: number, name: SkinId, o?: { only?: (i: number) => boolean }) => void; roof: (parts: Point[][], to: number, tone: string, edge: string, h: number) => void }
export function buildDorm({ b, T, wall, roof }: Tools): { base: number; top: number; meshes: THREE.Mesh[]; solids: Solid[]; decks: Deck[] } {
  const S = T + DORM_UP.stone, H = T + DORM_UP.brick, R = T + DORM_UP.roof, W = H + .95, P = STOREY.brick, PALE = '#d5d0c4', DARK = '#33393a', seam = EAST.length - 1, hole = LOW.indexOf(HOLE[0])
  const angle = (a: Point, c: Point) => -Math.atan2(c[1] - a[1], c[0] - a[0])
  /** 두 점을 잇는 벽면에 붙이는 판. f0~f1은 거리, out은 벽에서 나온 만큼 */
  const on = (a: Point, c: Point, f0: number, f1: number, y0: number, y1: number, tone: string, out: number, t = .12) => { const d = long(a, c), [x, z] = mix(a, c, (f0 + f1) / 2 / d); b.box(f1 - f0, y1 - y0, t, x - (c[1] - a[1]) / d * (out - t / 2), (y0 + y1) / 2, z + (c[0] - a[0]) / d * (out - t / 2), tone, angle(a, c)) }
  /** 정면에서 s0~s1 구간. 꺾이는 데서 나눈다 */
  const face = (s0: number, s1: number, y0: number, y1: number, tone: string, out: number, t = .12) => { for (let i = 1; i < EDGES.length; i++) { const a = EDGES[i - 1], c = EDGES[i], from = Math.max(a, s0), to = Math.min(c, s1); if (to - from > .02) { const p = spot(a), q = spot(c), k = long(p, q) / (c - a); on(p, q, (from - a) * k, (to - a) * k, y0, y1, tone, out, t) } } }

  wall([EAST_LOW], T - 7, T, 'mainend', { only: i => i !== seam + 4 }); wall([EAST_LOW], T, S, 'dormwhite', { only: i => i < hole || i > hole + 2 && i !== seam + 4 }); const behind = (i: number) => i >= seam - REAR_BAYS && i < seam, M = S + P * 2; wall([EAST], S, H, 'h-dorm', { only: i => i !== seam && !behind(i) }); wall([EAST], S, M, 'dormwhite', { only: behind }); wall([EAST], M, H, 'h-dorm', { only: behind }); // 뒤쪽은 4층까지 옅은 돌
  wall([EAST], H, R, 'dormwhite', { only: i => i !== seam }); wall([EAST], R, R + .5, 'mainend')
  const seen = (i: number) => i < 5 || i === 6; wall([WEST], T - 7, T, 'mainend', { only: seen }); wall([WEST], T, S, 'dormwhite', { only: i => i < 5 }); wall([WEST], T, T + 3.4, 'mainend', { only: i => i === 6 }); wall([WEST], T + 3.4, S, 'h-dorm', { only: i => i === 6 }); wall([WEST], S, H, 'h-dorm', { only: seen }); wall([WEST], H, W, 'redblankwall', { only: seen })
  roof([EAST], R, '#d8d6cf', '#cfcabf', 0); roof([WEST], H, '#d3d1ca', '#a59c90', 0)
  wall([TOWER], T, H + 4.4, 'mainend'); roof([TOWER], H + 4.4, '#b9c0ae', '#a59d92', .5)
  // 뒤쪽 벽돌 탑: 넓은 처마, 처마 밑 세로 살, 길쭉한 유리 두 줄
  { const top = R + 3.6, m: Point = [-314.7, 223.7], grow = (d: number) => HOUSE.map((p): Point => { const l = long(m, p); return [p[0] + (p[0] - m[0]) / l * d, p[1] + (p[1] - m[1]) / l * d] }); wall([HOUSE], T + 2, top - 1.5, 'redblankwall'); b.volume(grow(-.5), top - 1.5, top, '#5b5650'); b.volume(grow(1.1), top, top + .28, '#a39c90'); b.volume(grow(.02), top - 1.62, top - 1.44, '#a39c90')
    for (let i = 0; i < 4; i++) { const a = HOUSE[i], c = HOUSE[(i + 1) % 4], d = long(a, c), n = Math.round(d / 1.15); for (let k = 0; k < n; k++) on(a, c, k * d / n, k * d / n + .2, top - 1.5, top, '#a39c90', .06, .5) }
    const a = HOUSE[1], c = HOUSE[0], d = long(a, c); for (const [f, w] of [[.3, 1.1], [.72, .8]]) { on(a, c, d * f - w / 2 - .1, d * f + w / 2 + .1, T + 10.4, H + 2, '#4b5f60', -.03 + .06); on(a, c, d * f - w / 2, d * f + w / 2, T + 10.5, H + 1.9, '#5f868c', .07); for (let y = T + 11.6; y < H + 1.6; y += 1.55) on(a, c, d * f - w / 2, d * f + w / 2, y, y + .07, '#3d4a4b', .1) } }

  // 벽돌 층 창마다 돌 인방과 창턱, 9층 창 밑으로 내려온 하얀 판
  const bays = [...EDGES.slice(1).map((_, i) => [spot(EDGES[i]), spot(EDGES[i + 1])] as const).filter((_, i) => i !== 3 && i !== 4), ...back.slice(1).map((p, i) => [back[i], p] as const)], half = 1.2
  const trims = (a: Point, c: Point, floors: number, first = 0) => { const d = long(a, c); if (d < 2) return; const h = Math.min(half, d * .25), m = d / 2; for (let k = first; k < floors; k++) { const y = S + k * P; on(a, c, m - h - .22, m + h + .22, y + 2.44, y + 2.76, PALE, .1, .16); on(a, c, m - h - .06, m + h + .06, y + .66, y + .78, '#b0a596', .07) } }
  for (const [i, [a, c]] of bays.entries()) { trims(a, c, 6, i < bays.length - REAR_BAYS ? 0 : 2); const d = long(a, c); if (d > 2) on(a, c, d / 2 - 1.24, d / 2 + 1.24, H - .72, H + .02, '#d9d5cb', .035, .06) }
  for (let i = 0; i < 5; i++) trims(WEST[i], WEST[i + 1], 6)
  // 돌 벽의 짙은 띠 두 줄과 벽돌 밑 돌림띠
  for (const [i, [a, c]] of bays.entries()) { const d = long(a, c), y = i < bays.length - REAR_BAYS ? S : M; on(a, c, 0, d, y - .14, y + .1, '#dcd8ce', .1, .16) } face(HOLE[1], EDGES[EDGES.length - 1], T + 3.3, T + 3.52, '#a3a39e', .025, .05); face(FIRST, EDGES[EDGES.length - 1], S - .62, S - .42, '#a3a39e', .025, .05)

  // 세로 유리 기둥: 층마다 얇은 돌 선, 유리는 층의 위아래로 나뉜다
  { const [s0, s1] = SHAFT, y1 = H - .5; face(s0, s1, T, y1, '#40696a', .1, .2); const floors = [T, T + 3.4, ...[0, 1, 2, 3, 4, 5].map(i => S + i * P), H - .5], n = 6, w = (s1 - s0 - .3) / n
    for (let k = 1; k < floors.length; k++) { const lo = floors[k - 1], hi = floors[k]; for (let i = 0; i < n; i++) { const x = s0 + .15 + i * w; face(x + .05, x + w - .05, lo + .95, hi - .3, (i * 5 + k * 3) % 7 < 4 ? '#78b3ae' : '#8cc4be', .14); face(x + .05, x + w - .05, lo + .14, lo + .85, '#4c8683', .14) } if (k > 1) face(s0 - .05, s1 + .05, lo - .1, lo + .06, '#c9c8c0', .36, .4) }
    for (const s of [s0, s1]) face(s - .12, s + .12, T, y1 + .1, '#a5745f', .3, .3); face(s0 - .1, s1 + .1, y1, y1 + .2, '#d9d5cb', .3, .3) }
  // 4층 가로 유리 띠: 네 칸
  { const s0 = FIRST + .75, s1 = FIRST + BAY * 4 - .75, y = S + P; face(s0 - .25, s1 + .25, y + .22, y + .48, PALE, .16, .2); face(s0 - .25, s1 + .25, y + 2.72, y + 2.98, PALE, .16, .2); face(s0, s1, y + .48, y + 2.72, '#40696a', .1); const n = 14, w = (s1 - s0) / n; for (let i = 0; i < n; i++) { face(s0 + i * w + .05, s0 + (i + 1) * w - .05, y + 1.12, y + 2.66, i % 5 === 2 ? '#8cc4be' : '#78b3ae', .13); face(s0 + i * w + .05, s0 + (i + 1) * w - .05, y + .54, y + 1.04, '#4c8683', .13) } }
  // 현관 둘레의 큰 검은 틀 창
  const big = (s: number, y0: number, y1: number) => { face(s - 1.25, s + 1.25, y0, y1, DARK, .1); for (const i of [0, 1, 2]) { const x = s - 1.17 + i * .8; face(x, x + .74, y0 + .62, y1 - .08, '#5f868c', .13); face(x, x + .74, y0 + .08, y0 + .55, '#3d6167', .13) } }
  const bay = (k: number) => FIRST + BAY * (k + .5); for (const k of [0, 1, 3]) big(bay(k), T + 4.1, T + 6.3); big(bay(3), T + .85, T + 2.95)
  face(FIRST - .2, HOLE[0] - .5, T, T + 2.85, DARK, .1); { const s0 = FIRST, n = 9, w = (HOLE[0] - .7 - s0) / n; for (let i = 0; i < n; i++) face(s0 + i * w + .04, s0 + (i + 1) * w - .04, T + (i === 5 || i === 6 ? .06 : .5), T + 2.3, i === 5 || i === 6 ? '#5f868c' : '#3d6167', .13); face(s0, HOLE[0] - .7, T + 2.38, T + 2.78, '#5f868c', .13); face(s0 + 5 * w - .03, s0 + 7 * w + .03, T + 2.28, T + 2.4, '#c9cecd', .17); for (const i of [5, 6, 7]) face(s0 + i * w - .03, s0 + i * w + .03, T, T + 2.3, '#c9cecd', .17); face(s0 + 6 * w - .14, s0 + 6 * w - .1, T + .8, T + 1.5, '#e4e6e4', .24); face(s0 + 6 * w + .1, s0 + 6 * w + .14, T + .8, T + 1.5, '#e4e6e4', .24) }
  // 흰 봉 셋으로 매단 얇은 차양
  face(1.1, HOLE[0] - .3, T + 3.02, T + 3.22, '#d9d7cf', 2.5, 2.5); face(1.1, HOLE[0] - .3, T + 2.98, T + 3.03, '#b7b5ad', 2.4, 2.3)
  for (const s of [1.6, 6.5, 11.3]) { const p = dormFront(s, 2.25), q = dormFront(s, .12), rod = new THREE.Vector3(p[0] - q[0], -2.85, p[1] - q[1]), g = new THREE.CylinderGeometry(.045, .045, rod.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), rod.clone().normalize())); b.add(g.translate((p[0] + q[0]) / 2, T + 4.62, (p[1] + q[1]) / 2), '#eef0ee') }
  // 짙은 밤색 물받이 관
  for (const s of [1.25, 1.75, FIRST + BAY * 5 - .16, FIRST + BAY * 5 + .16, FIRST + BAY * 10 - .16, FIRST + BAY * 10 + .16]) face(s - .055, s + .055, T + .2, R + .2, '#6a4a3d', .18, .11)

  // 1층에서 2층 유리문으로 오르는 넓은 돌계단
  const sides: Solid[] = [], decks: Deck[] = [], A = dormFront(HOLE[0]), C = dormFront(HOLE[1]), wide = long(A, C), u: Point = [(C[0] - A[0]) / wide, (C[1] - A[1]) / wide], n: Point = [-u[1], u[0]], yaw = angle(A, C), O = mix(A, C, .5), at = (v: number, out: number): Point => [O[0] + u[0] * v + n[0] * out, O[1] + u[1] * v + n[1] * out], w = wide - .5
  { const steps = 20, run = .3, start = 2.6, rise = 3.4 / steps, end = start - steps * run
    for (let i = 0; i < steps; i++) { const [x, z] = at(0, start - (i + .5) * run), y = T + rise * (i + 1); b.box(w, y - T + .5, run + .01, x, (y + T - .5) / 2, z, i % 2 ? '#a9a49a' : '#b1aca1', yaw); const [ex, ez] = at(0, start - i * run - .02); b.box(w, .025, .05, ex, y + .004, ez, '#7d786f', yaw) }
    const land = [at(-wide / 2, end), at(wide / 2, end), at(wide / 2, -DEEP), at(-wide / 2, -DEEP)]; b.volume(land, T - .5, T + 3.4, '#a9a49a'); decks.push({ ring: land, at: () => T + 3.4 }, { ring: [at(-wide / 2, start), at(wide / 2, start), at(wide / 2, end - .1), at(-wide / 2, end - .1)], at: (x, z) => T + 3.4 * Math.max(0, Math.min(1, (start - ((x - O[0]) * n[0] + (z - O[1]) * n[1])) / (steps * run))) })
    for (const s of [-1, 1]) { const v = s * wide / 2; sides.push({ ring: [at(v - .12, start + .25), at(v + .12, start + .25), at(v + .12, -.1), at(v - .12, -.1)], top: T + 3.2, bottom: T - 1 }); const p = at(v, -.02), q = at(v, -DEEP); b.add(slab(p, q, .16, [T - .5, T - .5], [S, S]), '#b3b0a8'); const e = at(v, start + .25), f = at(v, 0); b.add(slab(f, e, .24, [T - .5, T - .5], [T + 2.35, T + .75]), '#d9d7cf'); for (const [x, y] of [[.5, 0], [.85, 0]]) b.add(slab(at(v, y), e, .05, [T + 2.35 + x, T + .75 + x], [T + 2.4 + x, T + .8 + x]), '#dfe3e3'); for (const o of [.1, 1.3, 2.7]) { const [x, z] = at(v, o); b.box(.05, .95, .05, x, T + 2.8 - o * .56, z, '#dfe3e3') } const r0 = at(s * (w / 2 - .1), end), r1 = at(s * (w / 2 - .1), 0); b.add(slab(r1, r0, .05, [T + 2.4, T + 4.3], [T + 2.46, T + 4.36]), '#cfd3d3') }
    const [dx, dz] = at(0, -DEEP + .1); b.box(wide, 3.4, .16, dx, T + 5.1, dz, '#4a5355', yaw); for (let i = 0; i < 4; i++) { const [x, z] = at((i - 1.5) * .92, -DEEP + .22); b.box(.84, 2.3, .05, x, T + 4.62, z, '#5f868c', yaw); b.box(.84, .55, .05, x, T + 6.15, z, '#3d6167', yaw) } leaves(b, at(0, -DEEP + .25), T + 3.42, yaw, { pairs: 2, w: .92, h: 2.2, gap: .06 }); const roofing = [A, C, at(wide / 2, -DEEP), at(-wide / 2, -DEEP)]; b.volume(roofing, S - .3, S - .02, '#6f6d68') }

  // 지붕 둘레: 벽 앞 가는 기둥이 콘크리트 테를 받치고, 테와 벽 사이로 하늘이 보인다
  const crown = (line: Point[], ends: boolean) => { const dir = (i: number): Point => { const p = line[Math.max(0, i - 1)], q = line[Math.min(line.length - 1, i + 1)], d = long(p, q); return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d] }, off = (i: number, d: number): Point => [line[i][0] + dir(i)[0] * d, line[i][1] + dir(i)[1] * d]
    for (let i = 1; i < line.length; i++) b.volume([off(i - 1, .55), off(i, .55), off(i, 1.75), off(i - 1, 1.75)], R + 1.05, R + 1.45, '#aaa59a')
    line.forEach((p, i) => { if (!ends && (i === 0 || i === line.length - 1)) return; const e = dir(i), y0 = H + .5, y1 = R + 1.1; b.box(.72, y1 - y0, .2, p[0] + e[0] * .36, (y0 + y1) / 2, p[1] + e[1] * .36, '#cbc6bb', -Math.atan2(e[1], e[0])); b.box(1.5, .2, .2, p[0] + e[0] * .9, R + .97, p[1] + e[1] * .9, '#bdb8ad', -Math.atan2(e[1], e[0])) }) }
  crown([...EDGES.filter(s => s !== -2.4 && s !== FIRST && Math.abs(s - (front.length - ZERO - 1.7)) > .1).map(spot)], true); crown([outer[outer.length - 1], NORTH[1], NORTH[2], back[0]], false); crown(back, true)
  const rail = (a: Point, c: Point, y: number) => { const d = long(a, c); for (const h of [.35, .7, 1.05]) b.add(slab(a, c, .045, [y + h, y + h], [y + h + .045, y + h + .045]), '#c3cac9'); for (let k = 0; k <= d / 1.8; k++) { const [x, z] = mix(a, c, k * 1.8 / d); b.box(.05, 1.05, .05, x, y + .52, z, '#c3cac9') } }
  for (let i = 1; i < 5; i++) rail(WEST[i - 1], WEST[i], W); rail(WING[4], WING[3], W)

  // 실외기와 환기통
  const cooler = (x: number, z: number, turn: number, h: number, y: number) => { b.box(.95, h, .5, x, y + h / 2 + .1, z, '#e4e5e2', turn); for (const v of h > 1.3 ? [.45, 1.05] : [.6]) b.box(.55, .5, .54, x, y + v + .1, z, '#8f9594', turn) }
  const vent = (x: number, z: number, turn: number, y: number) => { b.box(1.8, .55, .9, x, y + .28, z, '#c9cbc6', turn); for (const v of [-.45, .45]) { const px = x + v * Math.cos(turn), pz = z - v * Math.sin(turn); b.add(new THREE.CylinderGeometry(.2, .2, .5, 8).translate(px, y + .75, pz), '#d9dbd9'); b.add(new THREE.SphereGeometry(.27, 8, 6).translate(px, y + 1.02, pz), '#bfc4c4') } }
  { const a = WING[1], c = mix(WING[1], WING[2], .62), turn = angle(a, c); for (let i = 0; i < 8; i++) { const [x, z] = mix(a, c, i / 8); cooler(x + .3, z - 1.4, turn, 1.5, H) } for (let i = 0; i < 9; i++) for (const v of [0, .9]) cooler(-325 - i * 1.05 + v * .3, 229.6 + i * .32 + v, turn + .1, i % 3 ? 1.6 : 1.2, H) }
  for (const [x, z, turn] of [[-292.6, 187.4, 0], [-288.4, 188.2, 0], [-292.8, 194, -.2], [-288.6, 195.4, -.2], [-294.2, 200.6, -.4], [-290, 203, -.4], [-298.4, 208.4, -.7], [-294.4, 212, -.7], [-302.8, 215.6, -.9], [-299.6, 219.6, -.9], [-326.4, 236.6, -.35], [-331.6, 239.6, -.2], [-335.4, 237.4, -.2]] as const) vent(x, z, turn, x < -319 ? H : R)
  for (let i = 0; i < 9; i++) for (const v of [0, 1.2]) cooler(-295.4 + v, 179.4 + i * 1.15, Math.PI / 2, 1.5, R)
  for (const [x, z, s] of [[-316.4, 224.8, .75], [-313.6, 224.6, .95]]) { b.add(new THREE.SphereGeometry(s, 14, 6, 0, Math.PI * 2, 0, .9).rotateX(Math.PI * .62).translate(x, R + 4.8, z), '#dedcd6'); b.box(.08, 1, .08, x, R + 4.3, z, '#8d9391') }

  const eight = plate('8', 1.9, '#5f7fae'), p = dormFront(FIRST + BAY + .1, .32), q = dormFront(FIRST + BAY + .1); eight.position.set(p[0], H + 2.5, p[1]); eight.rotation.y = Math.atan2(p[0] - q[0], p[1] - q[1])
  return { base: T, top: R + 1.45, meshes: [eight], decks, solids: [...sides, { ring: EAST_LOW, top: S }, { ring: EAST, top: R + .5, bottom: S - .3 }, { ring: WEST, top: W }, { ring: HOUSE, top: R + 3.8 }, { ring: TOWER, top: H + 4.9 }] }
}
