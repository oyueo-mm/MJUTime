import * as THREE from 'three'
import type { Point } from './campus'
import type { Builder } from './builder'
import { diamonds, drape, ivySheet } from './ivy'
import type { Kind } from './trees'
import { MIRAE_LINE, slab } from './works'
import { leaves, mainWestStep } from './entry'
import type { Kit } from './yards'

/** 미래관 앞 찻길에서 높이의 기준으로 삼은 자리. 거리뷰 세 자리에서 같은 점을 재서 맞췄다(오차 10~40cm) */
export const LANE: Point = [-405.6, 304.5]
type Rise = number | ((p: Point) => number)
const PALE = '#e9e8e2', STEEL = '#8f9799'
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 미래관 벽에 붙는 것: 층마다 내민 하얀 띠, 홈통, 금속판의 세로 창, 서쪽 벽의 작은 창, 낮은 박공지붕 */
export function miraeFace(b: Builder, h: (v: number) => number, cap: Point[], eave: number) {
  const u: Point = [.9964, -.0846], n: Point = [.0846, .9964], yaw = -Math.atan2(u[1], u[0]), W = 52.1, bay = W / 11
  const put = (s: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => b.box(w, h(y1) - h(y0), t, -455.6 + u[0] * s + n[0] * d, h((y0 + y1) / 2), 303.2 + u[1] * s + n[1] * d, tone, yaw)
  for (let i = 0; i < 5; i++) { const y = 43.5 + 3.4 * i, a = i === 4 ? 33.2 : bay; put((a + W) / 2, .14, W - a, y - .36, y + 1.06, .32, '#f4f4f1') } put((33.2 + W) / 2, .14, W - 33.2, 60.1, 61.5, .32, '#f4f4f1')
  for (const i of [2, 4, 6, 8, 10]) put(bay * i, .34, .12, 43.4, 56.7, .12, '#e4e4df')
  // 금속판: 칸마다 좁은 창 셋. 북쪽은 못 봐서 남쪽과 같게 둔다
  for (let i = 0; i < 7; i++) for (const o of [-1.15, 0, 1.15]) { const s = bay * (i + .5) + o; put(s, .66, .66, 58.35, 59.95, .1, '#23282c'); if (s < 32.4) put(s, -21.24, .66, 58.35, 59.95, .1, '#23282c') }
  // 창 아래 4분의 1은 낮은 띠창. 틀은 옅은 잿빛 갈색. 1층은 현관 서쪽 여섯 칸에 세로 창살(2025년 거리뷰)
  const TAN = '#bdb8ac'; for (let i = 0; i < 5; i++) for (let n = i === 4 ? 7 : 0; n < 11; n++) { const c = bay * (n + .5), y = 43.5 + 3.4 * i + 1.1; put(c, .03, 3.74, y + .5, y + .57, .1, TAN); for (const o of [-.95, .95]) put(c + o, .03, .06, y, y + .5, .1, TAN); put(c, .06, 3.8, y - .02, y + .05, .14, TAN) }
  for (let n = 1; n < 11; n++) { if (n > 6 && n < 9) continue; const e = n === 10 ? 1.35 : 1.8, c = bay * (n + .5) - 1.8 + (1.8 + e) / 2, y = 40.1 + 1.4; put(c, .03, 1.8 + e, y + .46, y + .53, .1, TAN); for (const o of [-.9, .9]) put(c + o, .03, .06, y, y + .46, .1, TAN); put(c, .08, 1.7 + e, y - .16, y - .04, .3, '#a8a49a'); if (n < 7) for (let k = 0; k <= 20; k++) put(c - 1.8 + k * .18, .1, .03, y, y + 1.72, .03, '#c5cdc8') }
  // 박공지붕: 용마루는 동서로
  const [A, B, C, D] = cap, mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], R = mid(A, B), S = mid(C, D), at = (p: Point, y: number) => [p[0], h(y), p[1]], ridge = eave + 2.1
  const face = (v: number[][], tone: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); b.add(g, tone) }
  const quad = (p: number[], q: number[], r: number[], t: number[], tone: string) => face([p, q, r, p, r, t, p, r, q, p, t, r], tone)
  quad(at(B, eave), at(C, eave), at(S, ridge), at(R, ridge), '#a3a4a3'); quad(at(D, eave), at(A, eave), at(R, ridge), at(S, ridge), '#a3a4a3'); for (const [p, q, r] of [[A, B, R], [C, D, S]]) face([at(p, eave), at(q, eave), at(r, ridge), at(p, eave), at(r, ridge), at(q, eave)], '#74777d')
  for (let i = 1; i < 14; i++) { const f = i / 14, l = (p: Point, q: Point): Point => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; b.add(slab(l(B, C), l(R, S), .07, [h(eave), h(ridge)], [h(eave + .07), h(ridge + .07)]), '#8a8c8c'); b.add(slab(l(A, D), l(R, S), .07, [h(eave), h(ridge)], [h(eave + .07), h(ridge + .07)]), '#8a8c8c') }
  // 서쪽 벽: 가운데 낮고 넓은 창, 양 끝 좁은 창
  { const w: Point = [.0871, .9962], turn = Math.PI / 2 - Math.atan2(w[0], w[1]) * -1 - Math.PI / 2, side = (s: number, bw: number, y0: number, y1: number) => { const x = -457.4 + w[0] * s, z = 282.6 + w[1] * s; b.box(.16, h(y1) - h(y0), bw, x, h((y0 + y1) / 2), z, '#dfe2e0', turn); b.box(.2, h(y1) - h(y0) - .16, bw - .16, x, h((y0 + y1) / 2), z, '#5f868c', turn); if (bw > 1) b.box(.24, h(y1) - h(y0), .08, x, h((y0 + y1) / 2), z, '#dfe2e0', turn) }
    for (let i = 0; i < 5; i++) { const y = h(43.5 + 3.4 * i) - .3; b.box(.05, .05, 20.4, -457.42 + w[0] * 10.4, y, 282.6 + w[1] * 10.4, '#c4c3be', turn) }
    for (let i = -1; i < 4; i++) { const y = 43.5 + 3.4 * i; side(10.6, 2.3, y + 1.9, y + 2.65); if (i > 0) { side(1.7, .6, y + 1.5, y + 2.5); side(18.9, .55, y + 1.1, y + 2.9) } } }
}

/** 찻길 가 짙은 쇠난간 */
const POST = '#3d4245'
function guard(k: Kit, line: Point[]) {
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(1, Math.round(d / 2)); for (let j = 0; j < m; j++) { const e = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], p = e(j / m), q = e((j + .92) / m), yp = k.y(...p), yq = k.y(...q); k.b.box(.11, .95, .11, p[0], yp + .47, p[1], POST); for (const v of [.35, .6, .86]) k.b.add(slab(p, q, .05, [yp + v, yq + v], [yp + v + .06, yq + v + .06]), POST); k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / m, .1, -Math.atan2(c[1] - a[1], c[0] - a[0]), yp + .9, yp - 1) } }
}
/** 콘크리트 전봇대. 아래에 노랑과 검정 띠 */
export function pylon(k: Kit, x: number, z: number, band = true) {
  const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.15, .2, 11, 10).translate(x, y + 5.5, z), '#8d8a83'); if (band) for (let i = 0; i < 5; i++) k.b.add(new THREE.CylinderGeometry(.205, .205, .16, 10).translate(x, y + .7 + i * .3, z), i % 2 ? '#d9b02c' : '#26282a'); k.b.box(.5, .8, .4, x, y + 6.4, z + .3, '#7d8180'); k.b.box(1.9, .1, .1, x, y + 9.6, z, '#7d8180'); k.solid(x, z, .4, .4, 0, y + 9, y - 1)
}
/** 미래관 서쪽 나무. 소나무와 담 안 떨기는 거리뷰, 언덕 떨기와 길 건너 줄은 어림 */
const beside = (i: number, f: number, d: number): Point => { const [a, b] = [MIRAE_LINE[i], MIRAE_LINE[i + 1]], p = [a[0] + a[2] * d, a[1] + a[3] * d], q = [b[0] + b[2] * d, b[1] + b[3] * d]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f] }
export const MIRAE_TREES: [number, number, Kind, number][] = [
  [-462.6, 295.4, 3, 1.35], [-460, 298.7, 0, .56], [-463.6, 291.6, 4, 1.35], [-472, 284.4, 4, 1.7], [-474.6, 281.4, 4, 1.5], [-463.4, 288.4, 4, 1.4], [-445.4, 306.6, 5, 1.45], [-455.2, 307.4, 4, .5], [-451.8, 308.6, 4, .7], [-449.4, 308.1, 4, .9], [-447.4, 307.6, 4, .8],
  ...([[-471, 276.6], [-466.4, 278], [-461.6, 276.2], [-456, 277.6], [-451, 275.4], [-446.4, 277.4], [-441.4, 275], [-436.4, 275.8], [-468.6, 273.4], [-458.8, 273], [-448.6, 272.8], [-431, 273], [-424.6, 271], [-420.6, 267.6]] as Point[]).map(([x, z], i): [number, number, Kind, number] => [x, z, 4, .8 + i * 7 % 5 * .16]),
  ...[[0, .05], [0, .35], [0, .7], [1, 0], [1, .3], [1, .65], [2, .05], [2, .4], [2, .75]].map(([i, f], n): [number, number, Kind, number] => [...beside(i, f, -9.6 - n % 3 * .9), ([3, 0, 3] as Kind[])[n % 3], n % 3 === 1 ? .7 : .85 + n % 2 * .12]), [-471.6, 311.6, 3, .9], [-468.4, 317, 0, .75],
]
export const MIRAE_HEDGES = [{ line: [beside(2, .8, -8.1), beside(1, 0, -8.1), beside(0, 0, -8.1), [-467.6, 318.4]] as Point[], size: .8 }]

/** 미래관 서쪽 길가: 돌축대 두 단, 콘크리트 담과 살 울타리, 작은 놀이터. 자리는 거리뷰 네 곳에서 쟀다(1m 안팎) */
function miraeStreet(k: Kit) {
  const zero = k.y(-472, 297), off = (i: number, d: number): Point => [MIRAE_LINE[i][0] + MIRAE_LINE[i][2] * d, MIRAE_LINE[i][1] + MIRAE_LINE[i][3] * d], map = diamonds(); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12
  const v: number[] = [], uv: number[] = [], lay = (p: Point, q: Point, y: [number, number, number, number], run: number) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), c = [[p[0], y[0], p[1]], [q[0], y[1], q[1]], [q[0], y[2], q[1]], [p[0], y[3], p[1]]], t = [[run, y[0]], [run + d, y[1]], [run + d, y[2]], [run, y[3]]]; for (const i of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) { v.push(...c[i]); uv.push(t[i][0] / 3, t[i][1] / 3) } }
  for (const [d, low, high] of [[7.15, -.7, 3.05], [10, 2.2, 5.95]]) for (let i = 1, run = 0; i < 3; i++) { const p = off(i, d), q = off(i + 1, d), a = zero + MIRAE_LINE[i][4], c = zero + MIRAE_LINE[i + 1][4]; lay(p, q, [a + low, c + low, c + high, a + high], run); run += Math.hypot(q[0] - p[0], q[1] - p[1]); const w = d < 8 ? 3 : 2.6, p2 = off(i, d + w / 2 + .03), q2 = off(i + 1, d + w / 2 + .03); k.b.add(slab(p2, q2, w, [a + low, c + low], [a + high - .02, c + high - .02]), '#3f5a2c'); drape(k, p, q, [a + high, c + high], [-MIRAE_LINE[i][2], -MIRAE_LINE[i][3]], d < 8 ? 1.9 : 2.9); k.blocks.push({ ring: [p, q, off(i + 1, d + w), off(i, d + w)], top: Math.min(a, c) + high, bottom: Math.min(a, c) - 1 }) }
  { const p = off(1, 7.15), q = off(1, 13.4), y = zero + MIRAE_LINE[1][4]; lay(p, off(1, 10), [y - 1, y - 1, y + 3.05, y + 3.05], 0); lay(off(1, 10), q, [y - 1, y - 1, y + 5.95, y + 5.95], 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const stone = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .95 })); stone.castShadow = stone.receiveShadow = true; k.out.push(stone)
  // 미래관 뒤 언덕을 덮은 덩굴. 축대 윗면은 빼고 깐다
  { const [ox, oz] = off(1, 0); ivySheet(k, [-480, 262, -412, 282], .55, (x, z) => (x - ox) * .667 + (z - oz) * .744 > .4 || (x - ox) * .744 - (z - oz) * .667 > 13) }
  // 담 한 칸, 살 울타리 한 칸
  const line: Point[] = [[-479, 278.7], [-475.7, 282.3], [-466.7, 292.3], [-456.9, 306], [-451.8, 311]]; let wall = true
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 2.35)), P = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]; for (let j = 0; j < n; j++, wall = !wall) { const p = P(j / n), q = P((j + 1) / n), yp = k.y(...p), yq = k.y(...q)
    if (wall) { k.lean(p, q, .32, yp + 1.2, yq + 1.2, '#98a1a4', undefined, { cap: '#a7b0b2' }); continue }
    for (const u of [.3, .85]) k.b.add(slab(p, q, .05, [yp + u, yq + u], [yp + u + .06, yq + u + .06]), '#a4acae'); for (let m = 1; m < 13; m++) { const f = m / 13, x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f; k.b.box(.085, 1.1, .035, x, yp + (yq - yp) * f + .62, z, '#b3babb', -Math.atan2(q[1] - p[1], q[0] - p[0])) } k.blocks.push({ ring: [p, q, [q[0] + .12, q[1] - .1], [p[0] + .12, p[1] - .1]], top: Math.max(yp, yq) + 1.1, bottom: Math.min(yp, yq) - 1 }) } }
  // 놀이터: 지붕 달린 단, 파란 미끄럼, 알록달록한 통
  { const x = -468.6, z = 287, y = k.y(x, z); k.b.box(3.6, .05, 4.4, x + .6, y + .02, z + .4, '#6d6257', .85); for (const [a, c] of [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]]) k.b.box(.1, 2.2, .1, x + a, y + 1.1, z + c, '#33567a'); k.b.box(1.3, .1, 1.3, x, y + .95, z, '#c9a24a'); k.b.add(new THREE.ConeGeometry(1.15, .7, 6).translate(x, y + 2.5, z), '#2f8a86'); k.b.box(.08, .8, 1.1, x - .62, y + 1.4, z, '#e3b93c')
    k.b.add(slab([x - .3, z + .6], [x - 1.1, z + 2.3], .6, [y + .85, y + .05], [y + .95, y + .15]), '#2f62b0'); const tones = ['#c43a34', '#3f9a52', '#e8b935', '#2f62b0', '#c43a34']; for (let i = 0; i < 5; i++) { const f = (i + .5) / 5; k.b.add(new THREE.CylinderGeometry(.38, .38, .52, 12).rotateZ(Math.PI / 2 - .3).translate(x + .75 + f * 2.4, y + 1.25 - f * .85, z), tones[i]) } k.solid(x + .8, z, 3.4, 1.4, 0, y + 1.8, y - .5) }
  // 찻길 양쪽 짙은 난간. 건널목 자리는 비운다
  const kerb = (i: number, f: number, d: number): Point => { const p = off(i, d), q = off(i + 1, d); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f] }
  guard(k, [kerb(0, .22, 4.35), off(1, 4.35), kerb(1, .97, 4.35)]); guard(k, [[-463.4, 300.6], [-457.4, 310.2]]); guard(k, [kerb(0, .16, -4.35), off(1, -4.35), off(2, -4.35), kerb(2, .9, -4.35)]); guard(k, [[-469.4, 307.2], [-463.8, 316.6], [-459.6, 325.6]])
  pylon(k, -462, 299.7); pylon(k, ...kerb(1, .8, 5.2)); for (const p of [[-466.2, 296.6], [-465.2, 298]] as Point[]) k.box(p[0], p[1], .15, .85, .15, '#2b3032')
  // 길 건너 아파트 쪽 나무 살 울타리
  { const line: Point[] = [off(2, -7.3), off(1, -7.3), off(0, -7.3), [-466.8, 318]]; for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(d / .24), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]), ya = k.y(...a), yc = k.y(...c); for (const u of [.25, .8]) k.b.add(slab(a, c, .05, [ya + u, yc + u], [ya + u + .07, yc + u + .07]), '#5b4a3c'); for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f; k.b.box(.1, 1, .03, x, k.y(x, z) + .52, z, '#675546', turn) } } }
}

/** 미래관 현관과 앞 화단, 종합관 서쪽 끝, 잔디 블록 주차장과 지하로 내려가는 길 */
export function humanWest(k: Kit) {
  const E = k.y(...LANE) - 39.2, h = (v: number) => E + v
  // 미래관 남쪽 벽을 따라: s는 남동 모서리에서 서쪽으로, d는 벽 밖으로
  const u: Point = [-.9964, .0846], n: Point = [.0846, .9964], at = (s: number, d: number): Point => [-403.7 + u[0] * s + n[0] * d, 298.8 + u[1] * s + n[1] * d], yaw = -Math.atan2(-u[1], -u[0])
  const box = (s: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => { const [x, z] = at(s, d); k.b.box(w, y1 - y0, t, x, h((y0 + y1) / 2), z, tone, yaw) }
  const ring = (s0: number, s1: number, d0: number, d1: number): Point[] => [at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)]
  const rail = (line: Point[], y: Rise, up = .95, tone = STEEL, gap = 1.4) => { const f = (p: Point) => typeof y === 'number' ? y : y(p); for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(1, Math.round(d / gap)); for (let j = 0; j <= m; j++) { const p: Point = [a[0] + (c[0] - a[0]) * j / m, a[1] + (c[1] - a[1]) * j / m]; k.b.box(.06, up, .06, p[0], f(p) + up / 2, p[1], tone) } for (const v of [.45, 1]) k.b.add(slab(a, c, .07, [f(a) + up * v - .04, f(c) + up * v - .04], [f(a) + up * v + .03, f(c) + up * v + .03]), tone) } }

  // 현관: 열 단 돌계단, 둥근 기둥 둘, 하얀 차양과 그 앞 유리 처마
  const F = 40.55, G = 39.1, s0 = 9.6, s1 = 19.2, deep = 3.6, run = .32
  k.b.volume(ring(s0, s1, -.1, deep), h(G - 1.5), h(F), '#d8d1c3'); k.deck(ring(s0, s1, -.3, deep + .02), () => h(F)); k.blocks.push({ ring: ring(s0, s1, -.3, deep), top: h(F) - .05, bottom: h(G - 2) })
  for (let i = 0; i < 9; i++) { const y = F - (F - G) * (i + 1) / 10, d = deep + run * (i + .5); box((s0 + s1) / 2, d, s1 - s0, G - 1, y, run + .01, '#dcd6c9'); box((s0 + s1) / 2, d + run / 2 - .03, s1 - s0, y - .02, y + .012, .05, '#a79a88'); k.deck(ring(s0, s1, d - run / 2, d + run / 2 + .02), () => h(y)) }
  box((s0 + s1) / 2, 2.4, 8.2, F, F + .02, 1.9, '#5b6470'); box(s1 - 1.2, 2.4, .5, F + .001, F + .024, 1.9, '#9c3f45')
  for (const s of [s0, s1]) rail([at(s, deep - .4), at(s, deep), at(s, deep + 9 * run)], p => h(F - (F - G) * Math.max(0, Math.min(1, ((p[0] - at(s, deep)[0]) * n[0] + (p[1] - at(s, deep)[1]) * n[1]) / (9 * run)))), .9)
  for (const s of [s0 + .4, s1 - .3]) { const [x, z] = at(s, 2.5); k.b.add(new THREE.CylinderGeometry(.31, .31, 43.2 - F, 22).translate(x, h((43.2 + F) / 2), z), '#cfcfca'); k.b.add(new THREE.CylinderGeometry(.315, .315, .03, 22).translate(x, h(41.9), z), '#a9a9a3'); k.blocks.push({ ring: rect(x - .3, z - .3, x + .3, z + .3), top: h(43.2), bottom: h(F - 1) }) }
  box((s0 + s1) / 2, 1.5, s1 - s0 + .5, 43.17, 43.5, 3.2, PALE); { const [a, c] = [at(s0 - .3, 3.7), at(s1 + .3, 3.7)]; k.b.add(slab(a, c, 1.5, [h(43.08), h(43.08)], [h(43.13), h(43.13)]), '#b9cfcb'); for (let s = s0 + 1.2; s < s1; s += 2.4) box(s, 3.35, 1.8, 42.98, 43.04, .06, '#4a5153'); for (let s = s0 + .1; s < s1 + .2; s += 1.55) box(s, 3.7, .03, 43.04, 43.08, 1.5, '#a8b5b3') }
  // 유리문과 나무 현판
  box(14.6, .02, 8.9, F, 43.15, .16, '#262e32'); for (const s of [10.2, 11.5, 12.9, 14.2, 15.2, 16.4, 17.6, 18.9]) box(s, .13, .07, F, 43.15, .08, '#9da3a4'); for (const y of [F + .02, 42.5]) box(14.6, .13, 8.9, y, y + .07, .08, '#9da3a4'); for (const s of [12.6, 13, 16.2, 16.6]) box(s, .2, .035, F + .75, F + 1.5, .04, '#c9cdcd'); box(17.6, .2, .5, F + 1.35, F + 1.6, .03, '#d9a52c'); box(14.7, .16, .9, F, 43.15, .08, PALE); box(14.7, .23, .42, F + .5, 42.6, .06, '#a8683a')
  { const [x, z] = at(13.4, .2); k.sign('미래관', x, z, h(41.95), .2, yaw, '#1f1d18', '#e6b52f', 0) }
  // 벽 아래: 반지하 창살과 콘크리트
  for (const [a, c] of [[1, s0 - .3], [s1 + .3, 47.3]]) { box((a + c) / 2, .02, c - a, 38, 39.35, .3, '#c9c4b6'); box((a + c) / 2, .04, c - a, 39.35, 39.95, .12, '#30363a'); for (let s = a + .4; s < c; s += .8) box(s, .1, .05, 39.35, 39.95, .05, '#6b7274'); box((a + c) / 2, .16, c - a, 39.95, 40.12, .34, '#f1f1ed') } box(.5, -.1, 1, 37.6, 43.6, .3, '#f1f1ed')
  miraeStreet(k)
  // 서쪽 끝 칸: 유리문과 하얀 차양
  box(49.7, .22, 4.5, 40.12, 42.5, .1, '#2d393d'); for (const s of [47.5, 48.6, 49.7, 50.8, 51.9]) box(s, .28, .1, 40.12, 42.5, .08, '#dfe1de'); box(49.7, .24, 4.6, 42.5, 43.2, .14, '#efefec'); box(49.7, .8, 4.9, 43, 43.35, 1.45, '#f4f4f1')
  // 문짝, 문 오른쪽 세로 현판과 벽돌, 문턱. 2026년 거리뷰
  leaves(k.b, at(49.75, .36), h(40.12), yaw, { pairs: 2, w: .95, h: 2.1, gap: .1 }); box(49.7, .75, 4.6, 39.5, 40.12, 1.1, '#c9c4b6'); box(49.7, .75, 4.4, 40.11, 40.13, 1, '#55606c'); k.deck(ring(47.4, 52, .1, 1.3), () => h(40.13)); box(47.2, .3, .34, 40.5, 42.6, .06, '#c98a4c'); box(47.2, .34, .16, 40.7, 42.4, .02, '#4a2f1c'); for (const s of [48.05, 50.9]) box(s, .4, .5, 40.95, 41.6, .02, '#eef1f0')
  // 지붕 덮인 자전거 자리 둘, 휠체어 경사로 난간
  for (const [x, z] of [[-426.8, 307], [-432.6, 307.4]]) { const y = k.y(x, z); k.b.box(5, .07, 1.8, x, y + 2.24, z, '#8a9193', .04); k.b.box(5.04, .14, .08, x, y + 2.2, z + .88, '#737b7e', .04); for (const v of [-2.3, 2.3]) { k.b.box(.13, 2.2, .13, x + v, y + 1.1, z - .7, '#80888b'); k.b.box(.1, .1, 1.6, x + v, y + 2.15, z, '#80888b') } for (let i = 0; i < 6; i++) { const cx = x - 1.9 + i * .75; for (const w of [-.45, .45]) k.b.add(new THREE.TorusGeometry(.3, .03, 5, 14).rotateY(Math.PI / 2).translate(cx, y + .32, z + w), '#2c3033'); const tone = ['#2b2f31', '#7a2f33', '#3b4042', '#2f4c7a'][i % 4]; k.b.add(slab([cx, z - .45], [cx, z - .1], .04, [y + .3, y + .76], [y + .34, y + .8]), tone); k.b.add(slab([cx, z - .1], [cx, z + .32], .04, [y + .3, y + .76], [y + .34, y + .8]), tone); k.b.add(slab([cx, z + .45], [cx, z + .34], .04, [y + .3, y + .9], [y + .34, y + .94]), tone); k.b.box(.04, .04, .5, cx, y + .77, z + .08, tone); k.b.box(.46, .035, .035, cx, y + .95, z + .34, '#8d9496'); k.b.box(.13, .06, .24, cx, y + .9, z - .16, '#1d2022') } }
  rail([[-423.4, 303.6], [-434.6, 304.4]], p => h(F - 1.1 * Math.min(1, (-423.4 - p[0]) / 11.2)), .9, '#a9b0ac', 1.6); k.b.add(slab([-423.2, 302.9], [-434.6, 303.7], 1.3, [h(F - .5), h(38.6)], [h(F), h(39.5)]), '#c9c5ba'); k.deck([[-423.2, 302.2], [-434.6, 303], [-434.6, 304.3], [-423.2, 303.5]], x => h(F - 1.05 * Math.max(0, Math.min(1, (-423.2 - x) / 11.4))))
  k.globe(-410.8, 303.2); k.globe(-436.4, 304.8)

  // 미래관 동쪽 벽: 글씨, 비늘살 덮은 굴뚝
  k.sign('미래관', -403.95, 290.4, h(58.9), .95, Math.PI / 2 + .06, '#b79b56', undefined, 0)
  { const x = -401.9, z = 289.8; k.b.box(3.9, 21, 4, x, h(51), z, '#a2a8ab', .06); for (let y = 40.6; y < 61; y += .28) k.b.box(3.97, .05, 4.07, x, h(y), z, '#858c90', .06); k.b.box(4.1, 2.6, 4.2, x, h(39.2), z, PALE, .06); k.b.box(6.2, .22, 4.4, x - 1, h(61.75), z, '#eceeed', .06); k.b.box(3.8, .4, 3.9, x, h(61.5), z, '#8b9296', .06); k.blocks.push({ ring: rect(x - 2, z - 2.1, x + 2, z + 2.1), top: h(61.8), bottom: h(37) }) }

  // 종합관 서쪽 끝: 창살 계단칸, 살구색 띠, 작은 현관
  { const w: Point = [.9988, -.0484], m: Point = [.0484, .9988], q = (s: number, d: number): Point => [-396.3 + w[0] * s + m[0] * d, 292.2 + w[1] * s + m[1] * d], turn = -Math.atan2(w[1], w[0]), put = (s: number, d: number, bw: number, y0: number, y1: number, t: number, tone: string) => { const [x, z] = q(s, d); k.b.box(bw, y1 - y0, t, x, h((y0 + y1) / 2), z, tone, turn) }
    const top = 73.6, P = 3.3; for (const s of [.45, 5.8]) put(s, -.35, .9, 37, 43.6, 1.7, '#dbdad6'); put(3.1, -1.15, 5, 37, 47, .2, '#c3c3be'); put(3.1, -.4, 5, 43.4, 43.6, 1.5, '#8f928f'); put(3.1, -.3, 4.5, 37, 38.98, 1.7, '#c4beb0'); put(3.1, .32, 6.6, 43.55, 45.45, .7, '#d9cfb3')
    put(3.1, -1.02, 4.1, 38.98, 41.75, .1, '#2b393d'); put(3.1, -.98, 4.1, 39, 39.75, .1, '#46585d'); for (const s of [1.1, 2.1, 3.1, 4.1, 5.1]) put(s, -.95, .08, 38.98, 41.75, .1, '#8f979a'); for (const y of [39.75, 41.2, 41.72]) put(3.1, -.95, 4.1, y - .035, y + .035, .1, '#8f979a'); put(3.1, .35, 6.9, 42, 42.24, 2.1, '#a9b3ba')
    put(3.1, -1, 3.6, 42.5, 43.2, .1, '#3c484b'); for (let i = 0; i <= 18; i++) put(1.3 + i * .2, -.92, .03, 42.5, 43.2, .03, '#aeb4b2')
    leaves(k.b, q(3.1, -.88), mainWestStep(k, q), turn, { pairs: 2, w: .92, h: 2, gap: .1, panel: '#4a6167' })
    for (let y = 47; y < top; y += P) k.b.box(.03, .12, 5, -396.64, h(y), 289.7, '#6b8796', .048)
    // 유리 승강기 탑. 옥상에서는 종합관 지붕 위로 3m쯤 들어온다(항공사진)
    const tower: Point[] = [[-401.2, 279.4], [-396.9, 279.2], [-396.6, 287.4], [-400.9, 287.6]], cap: Point[] = [[-401.35, 279.2], [-394.2, 278.9], [-393.8, 287.5], [-401.05, 287.8]], inner: Point[] = [[-401.05, 279.5], [-394.5, 279.2], [-394.1, 287.2], [-400.75, 287.5]]; k.b.volume(tower, h(37), h(top + 1), '#79a5a2'); for (let y = 40, i = 0; y < top; y += 1.1, i++) k.b.volume([[-401.26, 279.34], [-396.8, 279.14], [-396.5, 287.45], [-400.96, 287.66]], h(y), h(y + (i % 3 ? .05 : .16)), i % 3 ? '#a9c0bd' : '#8fb3ae'); for (let i = 0; i <= 3; i++) k.b.box(.07, top - 37, .07, -400.95 + i * 1.42, h((top + 37) / 2), 287.65, '#b4c4c2')
    k.b.volume(cap, h(top + .7), h(top + 1.4), PALE); k.b.volume(inner, h(top + 1.4), h(top + 1.43), '#74a884'); k.blocks.push({ ring: tower, top: h(top + 1), bottom: h(36) })
  }

  // 잔디 블록 주차장. 남쪽 끝은 지하로 내려가는 길의 지붕
  const lot = (x: number, z: number) => k.y(x, z), wall: Point[] = [[-435.4, 311.8], [-440.4, 315.4], [-441.6, 319.6], [-441.6, 333.6], [-438.6, 335.6]], cap = k.y(-430, 325)
  for (let i = 1; i < wall.length; i++) k.lean(wall[i - 1], wall[i], .3, cap + .9, cap + .9, '#b9b5aa', undefined, { cap: '#cfcbc0' })
  // 지하로 내려가는 길의 지붕: 2026년 7월 거리뷰 네 자리에서 다시 잼. 주차장 남쪽 끝에서 들머리까지 덮는 얇은 금속 판이고, 앞면은 비스듬하다. 높이는 옆 큰길에서 잰 것(±0.4m)
  const [SW, SE]: Point[] = [[-430.9, 350.4], [-419.6, 356.6]], foot = k.y(-425.6, 353), top = Math.min(cap + .1, Math.max(k.y(-436.7, 353.9) + 2.5, foot + 4.75)), under = top - 1.1, roof: Point[] = [[-440.2, 334.6], [-411.7, 334.6], [-411.7, 337.2], [SE[0], 337.2], SE, SW]
  k.b.volume(roof, under, top, '#c3c8c2'); k.b.volume(roof.map(([x, z]): Point => [x + (-426 - x) * .012, z + (344 - z) * .012]), under - .06, under, '#4a4f50'); k.b.volume(roof.map(([x, z]): Point => [x + (-426 - x) * .02, z + (344 - z) * .02]), top, top + .03, '#a4a89f'); k.blocks.push({ ring: roof, top, bottom: under })
  for (let i = 1; i < 7; i++) { const f = i / 7; k.b.box(.03, 1.06, .03, SW[0] + (SE[0] - SW[0]) * f - .015, (top + under) / 2, SW[1] + (SE[1] - SW[1]) * f + .02, '#8f958f', .5) } // 판 이음
  // 주차장 끝의 턱과 낮은 난간
  k.b.volume(rect(-440.2, 334.2, -411.8, 334.6), top - .2, cap + .15, '#cfcbc0'); k.blocks.push({ ring: rect(-440.4, 334.2, -411.8, 334.7), top: cap + 1.1, bottom: top - .2 }); for (const y of [.55, 1]) k.b.box(28.4, .05, .05, -426, cap + y, 334.4, '#8d9496'); for (let i = 0; i <= 14; i++) k.b.box(.05, .9, .05, -440.1 + i * 2.02, cap + .56, 334.4, '#8d9496')
  k.b.volume(rect(-430.6, 334.8, -420.4, 336.8), cap - 8, under, '#22282b'); k.b.volume(rect(-420.4, 335, -411.8, 336.9), cap - 8, under, '#596064')
  // 큰길 쪽 흰 담과 들머리의 짙은 벽돌 벽, 안쪽 벽. 동쪽은 MCC관 쪽으로 트인 자리
  const wing: Point = [-431.2, 349.2]; k.lean([-439.4, 335.6], wing, .3, under, under, '#cfcabd', undefined, { from: foot - 1 }); k.lean(wing, [-430.3, 349.7], .34, under, under, '#4b4a48', undefined, { from: foot - 1 })
  for (const [x, a, c] of [[-430.7, 336.4, 349.6], [-420.2, 336.4, 354.6]] as const) { k.b.add(slab([x, a], [x, c], .35, [cap - 8, cap - 8], [under, under]), x < -425 ? '#55534f' : '#8d8a83'); k.blocks.push({ ring: rect(x - .18, a, x + .18, c), top: under, bottom: cap - 9 }) }
  // 차단기, 요금 상자, 안내판. 자리는 1m쯤 어림, 막대는 올려 둔다
  { const [x, z] = [-425, 357.6], y = k.y(x, z); k.b.box(1.1, .16, 3, x, y + .08, z, '#d9a92c'); k.b.box(.5, 1.25, .5, x, y + .78, z - .7, '#2f3437'); k.b.box(.5, 1.05, .42, x, y + .68, z + .6, '#e4e6e6'); for (let i = 0; i < 6; i++) k.b.box(.07, .5, .1, x - .32, y + 1.4 + i * .5, z - .7, i % 2 ? '#c8372d' : '#eef0f0'); k.solid(x, z, 1.1, 3, 0, y + 1.4, y - .5) }
  for (let i = 0; i < 9; i++) { const z = 338 + i * 1.65; k.b.box(9.4, .02, .8, -425.6, k.y(-425.6, z) + .03, z, '#a3493e', 0) }
  const car = (x: number, z: number, tone: string, turn = 0) => { const y = lot(x, z), c = Math.cos(turn), s = Math.sin(turn), o = (a: number, d: number): Point => [x + a * c + d * s, z - a * s + d * c]; k.b.box(4.4, .62, 1.75, x, y + .55, z, tone, turn); const [cx, cz] = o(-.2, 0); k.b.box(2.5, .52, 1.55, cx, y + 1.1, cz, '#2b3438', turn); k.b.box(2, .06, 1.45, cx, y + 1.38, cz, tone, turn); for (const a of [-1.35, 1.35]) for (const d of [-.8, .8]) { const [wx, wz] = o(a, d); k.b.add(new THREE.CylinderGeometry(.32, .32, .2, 12).rotateX(Math.PI / 2).rotateY(turn).translate(wx, y + .32, wz), '#1d2022') } k.blocks.push({ ring: [o(-2.2, -.9), o(2.2, -.9), o(2.2, .9), o(-2.2, .9)], top: y + 1.4, bottom: y - 1 }) }
  for (const [x, z, tone] of [[-437.6, 315.8, '#e9ebec'], [-437.8, 323.2, '#30353a'], [-437.8, 326, '#5a6066'], [-437.8, 328.4, '#3b4146'], [-437, 330.8, '#eef0f0'], [-427.4, 314.8, '#33383d'], [-422, 314.9, '#e6e8e8'], [-422, 319.4, '#a9afb2'], [-427.4, 322, '#2e3338'], [-422, 321.9, '#7f868a'], [-427.4, 324.4, '#454b50'], [-422, 324.2, '#5b6167']] as const) car(x, z, tone)
  for (const [x, z] of [[-417.6, 313.6], [-414.4, 313.2]]) { const y = k.y(x, z); k.b.box(.2, 1, .2, x, y + .5, z, '#4b5155'); k.b.box(.22, .12, .22, x, y + .8, z, '#e0b22c') } { const y = k.y(-416, 313.4); for (let i = 0; i < 8; i++) k.b.box(.4, .07, .07, -417.4 + i * .4, y + .5 - Math.sin(i / 7 * Math.PI) * .2, 313.6 - i * .05, i % 2 ? '#2b2d2e' : '#e0b22c') }

  // 한 팔 가로등
  for (const [x, z, a] of [[-399.4, 306.8, 1], [-411.6, 311.6, -1]] as const) { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.05, .09, 5, 8).translate(x, y + 2.5, z), '#777e80'); k.b.add(new THREE.CylinderGeometry(.13, .14, .9, 8).translate(x, y + .45, z), '#777e80'); k.b.box(1.7, .05, .06, x - a * .8, y + 4.95, z, '#777e80'); k.b.box(.75, .09, .26, x - a * 1.7, y + 4.93, z, '#9aa1a2') }

  // 거북골로 보도: 짙은 난간, 노란 턱, 말뚝, 전봇대
  const post = POST
  guard(k, [[-448.8, 325.4], [-443.2, 339.4], [-438.4, 349.6], [-436, 354.6]]); guard(k, [[-459.4, 326], [-453.4, 339], [-449.6, 347.6]])
  for (const [x, z] of [[-450, 322.4], [-448.6, 324], [-433.4, 361.4], [-432, 364]]) k.box(x, z, .16, .95, .16, post)
  { const a: Point = [-447, 348.5], u: Point = [.905, -.425]; k.strip([a, [a[0] + u[0] * 7.4, a[1] + u[1] * 7.4]], .5, '#2f3132'); for (let i = 0; i < 9; i++) { const t = .3 + i * .8, x = a[0] + u[0] * t, z = a[1] + u[1] * t; k.b.box(.36, .05, .34, x, k.y(x, z) + .05, z, '#d8a92c', .44) } } // 고무 과속방지턱
  pylon(k, -446.4, 322.4)
  // 미래관 들머리 북쪽 모퉁이: 말뚝, 노란 점자 띠, 콘크리트 문기둥
  for (const [x, z] of [[-453.6, 314.1], [-451.9, 314.5], [-450.2, 313.5]]) k.box(x, z, .16, .95, .16, post)
  // 찻길 북쪽 가를 따라 선 주황 시선유도봉. 줄은 거리뷰 두 자리에서 잰 어림
  for (let i = 0; i < 6; i++) { const x = -445.4 + i * 1.7, z = 313.2 - i * .75, y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.045, .05, .75, 8).translate(x, y + .37, z), '#d8482c'); k.b.add(new THREE.CylinderGeometry(.053, .053, .07, 8).translate(x, y + .58, z), '#eceeec'); k.b.add(new THREE.CylinderGeometry(.13, .15, .05, 10).translate(x, y + .025, z), '#c23f27') }
  k.strip([[-454.2, 313.1], [-452.4, 313.8], [-450.6, 312.9], [-448.6, 311.6]], .6, '#d2a63a')
  k.box(-448, 309.9, 1.9, 1.5, .4, '#a5a39c', .6, 0, true)
  { const x = -447.6, z = 319.4, y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.04, .04, 2.9, 8).translate(x, y + 1.45, z), '#8f9799'); k.sign('미등록 차량\n진입불가', x - .06, z, y + 2.4, .22, -Math.PI / 2 - .3, '#c33a34', '#f3f3ef', 0) }
  // MCC 서쪽 아래로 꺼진 마당을 두른 낮은 담
  for (const [a, c] of [[[-419.6, 353.6], [-418.2, 366]], [[-418.2, 366], [-416.6, 376]]] as [Point, Point][]) k.lean(a, c, .3, k.y(...a) + .95, k.y(...c) + .95, '#cfcbc0', undefined, { cap: '#dcd8cd' })
  // 남쪽 끝은 두 단: 위는 새 콘크리트, 아래는 비에 얼룩진 옛 벽
  { const a: Point = [-416.6, 376], c: Point = [-409.4, 390], d = Math.hypot(c[0] - a[0], c[1] - a[1]), ga = k.y(...a), gc = k.y(...c), at = (s: number, o = 0): Point => [a[0] + (c[0] - a[0]) * s / d - (c[1] - a[1]) / d * o, a[1] + (c[1] - a[1]) * s / d + (c[0] - a[0]) / d * o], top = (s: number) => ga + .1 + (gc + 1.05 - ga - .1) * s / d
    k.b.add(slab(a, c, .3, [ga + .12, gc + 1.2], [ga + .95, gc + 2.2]), '#d6d2c7'); k.b.add(slab(at(0, .06), at(d, .06), .4, [ga - 1.5, gc - 1.5], [top(0), top(d)]), '#96928a'); k.b.add(slab(at(0, .12), at(d, .12), .6, [top(0), top(d)], [top(0) + .08, top(d) + .08]), '#b9b5aa')
    for (let i = 0, s = 3; s < d - .2; i++) { const w = .05 + i * 7 % 5 * .035, h = (top(s) - (ga + (gc - ga) * s / d)) * (.45 + i * 11 % 7 * .09), m = at(s + w / 2, .275); if (h > .15) k.b.box(w, h, .02, m[0], top(s) - h / 2, m[1], ['#898580', '#a19d94', '#807b72', '#a9a59b'][i % 4], -Math.atan2(c[1] - a[1], c[0] - a[0])); s += w + .05 + i * 5 % 4 * .05 }
    k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, d, .5, -Math.atan2(c[1] - a[1], c[0] - a[0]), Math.max(ga + .95, gc + 2.2), Math.min(ga, gc) - 1.5) }
}
