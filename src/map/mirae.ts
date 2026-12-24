import * as THREE from 'three'
import type { Point } from './campus'
import { slab } from './works'
import type { Kit } from './yards'

/** 미래관 앞 찻길에서 높이의 기준으로 삼은 자리. 거리뷰 세 자리에서 같은 점을 재서 맞췄다(오차 10~40cm) */
export const LANE: Point = [-405.6, 304.5]
type Rise = number | ((p: Point) => number)
const PALE = '#e9e8e2', STEEL = '#8f9799'
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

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
  box((s0 + s1) / 2, 1.5, s1 - s0 + .5, 43.17, 43.5, 3.2, PALE); { const [a, c] = [at(s0 - .3, 3.7), at(s1 + .3, 3.7)]; k.b.add(slab(a, c, 1.5, [h(43.08), h(43.08)], [h(43.13), h(43.13)]), '#b9cfcb'); for (let s = s0 + .6; s < s1; s += 2.4) box(s, 3.7, .05, 43.02, 43.07, 1.5, '#4a5153') }
  // 유리문과 나무 현판
  box(14.6, .02, 8.9, F, 43.15, .16, '#28343a'); for (const s of [10.2, 11.5, 12.9, 14.2, 15.2, 16.9, 18.9]) box(s, .13, .1, F, 43.15, .1, '#a9b0b1'); for (const y of [42.45, 41.4]) box(14.6, .13, 8.9, y, y + (y > 42 ? .1 : .05), .08, '#a9b0b1'); box(14.7, .16, .9, F, 43.15, .08, PALE); box(14.7, .23, .42, F + .5, 42.6, .06, '#b8763f')
  { const [x, z] = at(13.4, .2); k.sign('미래관', x, z, h(41.95), .2, yaw, '#1f1d18', '#e6b52f', 0) }
  // 벽 아래: 반지하 창살과 콘크리트
  for (const [a, c] of [[1, s0 - .3], [s1 + .3, 50.8]]) { box((a + c) / 2, .02, c - a, 38, 39.35, .3, '#c9c4b6'); box((a + c) / 2, .04, c - a, 39.35, 39.95, .12, '#30363a'); for (let s = a + .4; s < c; s += .8) box(s, .1, .05, 39.35, 39.95, .05, '#6b7274'); box((a + c) / 2, .16, c - a, 39.95, 40.12, .34, '#f1f1ed') } box(.5, -.1, 1, 37.6, 43.6, .3, '#f1f1ed')
  // 지붕 덮인 자전거 자리 둘, 휠체어 경사로 난간
  for (const [x, z] of [[-426.8, 307], [-432.6, 307.4]]) { const y = k.y(x, z); k.b.box(5, .12, 1.7, x, y + 2.2, z, '#5b6164', .04); for (const v of [-2.3, 2.3]) k.b.box(.12, 2.2, .5, x + v, y + 1.1, z - .5, '#5b6164'); for (let i = 0; i < 6; i++) { const cx = x - 1.9 + i * .75; for (const w of [-.45, .45]) k.b.add(new THREE.TorusGeometry(.3, .03, 5, 14).rotateY(Math.PI / 2).translate(cx, y + .32, z + w), '#2c3033'); k.b.box(.05, .05, .9, cx, y + .62, z, ['#7a2f33', '#2f4c7a', '#30363a'][i % 3]) } }
  rail([[-423.4, 303.6], [-434.6, 304.4]], p => h(F - 1.1 * Math.min(1, (-423.4 - p[0]) / 11.2)), .9, '#a9b0ac', 1.6); k.b.add(slab([-423.2, 302.9], [-434.6, 303.7], 1.3, [h(F - .5), h(38.6)], [h(F), h(39.5)]), '#c9c5ba'); k.deck([[-423.2, 302.2], [-434.6, 303], [-434.6, 304.3], [-423.2, 303.5]], x => h(F - 1.05 * Math.max(0, Math.min(1, (-423.2 - x) / 11.4))))
  k.globe(-410.8, 303.2); k.globe(-436.4, 304.8)

  // 미래관 동쪽 벽: 글씨, 비늘살 덮은 굴뚝
  k.sign('미래관', -403.95, 290.4, h(58.9), .95, Math.PI / 2 + .06, '#b79b56', undefined, 0)
  { const x = -402.6, z = 289; k.b.box(2.4, 21, 3.6, x, h(51), z, '#9aa1a4', .06); for (let y = 40.6; y < 61; y += .34) k.b.box(2.5, .07, 3.7, x, h(y), z, '#6f777b', .06); k.b.box(2.6, 2.6, 3.8, x, h(39.2), z, PALE, .06); k.blocks.push({ ring: rect(x - 1.3, z - 1.9, x + 1.3, z + 1.9), top: h(61), bottom: h(37) }) }

  // 종합관 서쪽 끝: 창살 계단칸, 살구색 띠, 작은 현관
  { const w: Point = [.9988, -.0484], m: Point = [.0484, .9988], q = (s: number, d: number): Point => [-396.3 + w[0] * s + m[0] * d, 292.2 + w[1] * s + m[1] * d], turn = -Math.atan2(w[1], w[0]), put = (s: number, d: number, bw: number, y0: number, y1: number, t: number, tone: string) => { const [x, z] = q(s, d); k.b.box(bw, y1 - y0, t, x, h((y0 + y1) / 2), z, tone, turn) }
    const top = 72, P = 3.6; put(3.1, .1, 6.3, 38, top, .34, '#eceae4'); put(3.1, .3, 6.5, 43.55, 45.45, .6, '#dfd2ae'); put(5.95, .22, .7, 45.4, top, .45, '#dfd2ae')
    for (let i = 0; i < 7; i++) { const y = 46 + i * P; put(2.9, .3, 4.5, y, y + 2.75, .1, '#6f8d92'); for (const v of [0, 1, 2, 3, 4]) put(.68 + v * 1.11, .38, .08, y, y + 2.75, .08, '#eceae4'); for (const v of [0, .9, 1.8, 2.7]) put(2.9, .38, 4.5, y + v, y + v + .08, .08, '#eceae4') }
    put(3, .32, 3.4, 38.9, 41.75, .14, '#2b393d'); for (const s of [1.3, 2.2, 3, 3.85, 4.7]) put(s, .42, .09, 38.9, 41.75, .1, '#8f979a'); put(3, .42, 3.4, 41.2, 41.3, .1, '#8f979a'); put(3, 1.2, 5.6, 42, 42.24, 1.9, '#a9b3ba'); put(3, .34, 3.2, 42.5, 43.2, .12, '#4c5b61')
    put(3.2, 1.35, 6, 38, 38.98, 2, '#c4beb0'); put(3.2, 1.6, 6.8, 38, 38.84, 2.6, '#b5ae9f'); k.deck([q(.2, .2), q(6.2, .2), q(6.2, 2.35), q(.2, 2.35)], () => h(38.98)); k.deck([q(-.2, 2.35), q(6.6, 2.35), q(6.6, 2.9), q(-.2, 2.9)], () => h(38.84))
    for (let y = 47; y < top; y += P) k.b.box(.06, .16, 5, -396.65, h(y), 289.7, '#4a565e', .048)
    const tower: Point[] = [[-401.6, 279.4], [-397, 279.2], [-396.7, 287.2], [-401.3, 287.4]]; k.b.volume(tower, h(37), h(top + 1), '#5f868c'); for (let y = 40; y < top; y += 1.8) k.b.volume([[-401.68, 279.3], [-396.9, 279.1], [-396.6, 287.3], [-401.38, 287.5]], h(y), h(y + .1), '#a9bcbd'); for (let i = 0; i <= 4; i++) k.b.box(.08, top - 37, .08, -401.3 + i * 1.12, h((top + 37) / 2), 287.45, '#a9bcbd'); k.b.volume([[-401.8, 279.2], [-396.8, 279], [-396.5, 287.4], [-401.5, 287.6]], h(top + 1), h(top + 1.4), PALE); k.blocks.push({ ring: tower, top: h(top + 1), bottom: h(36) })
  }

  // 잔디 블록 주차장. 남쪽 끝은 지하로 내려가는 길의 지붕
  const lot = (x: number, z: number) => k.y(x, z), wall: Point[] = [[-435.4, 311.8], [-440.4, 315.4], [-441.6, 319.6], [-441.6, 333.6], [-438.6, 335.6]], cap = k.y(-430, 325)
  for (let i = 1; i < wall.length; i++) k.lean(wall[i - 1], wall[i], .3, cap + .9, cap + .9, '#b9b5aa', undefined, { cap: '#cfcbc0' })
  k.b.volume(rect(-440.6, 334.4, -411.6, 337.2), cap - .75, cap + .75, '#cfcbc0'); k.b.volume(rect(-440.4, 334.6, -411.8, 337), cap + .75, cap + .8, '#a9a79c'); k.blocks.push({ ring: rect(-440.6, 334.4, -411.6, 337.2), top: cap + 1.4, bottom: cap - .75 })
  k.b.volume(rect(-440, 335, -430.6, 336.4), cap - 5, cap - .7, '#6d7173'); k.b.volume(rect(-430.6, 334.8, -420.4, 335.2), cap - 5, cap - .7, '#22282b'); k.b.volume(rect(-420.4, 335, -411.8, 336.2), cap - 5, cap - .7, '#596064')
  for (const [x, a, c] of [[-430.8, 336.4, 353], [-420.4, 336.4, 353]] as const) { const y0 = cap - .5, y1 = k.y(x < -425 ? -433 : -418, 353) + .9; k.b.add(slab([x, a], [x, c], .35, [cap - 5, cap - 5], [y0, y1]), '#c2beb3'); k.blocks.push({ ring: rect(x - .18, a, x + .18, c), top: y0 + 1, bottom: cap - 6 }) }
  for (let i = 0; i < 9; i++) { const z = 338 + i * 1.65; k.b.box(9.4, .02, .8, -425.6, k.y(-425.6, z) + .03, z, '#a3493e', 0) }
  const car = (x: number, z: number, tone: string, turn = 0) => { const y = lot(x, z), c = Math.cos(turn), s = Math.sin(turn), o = (a: number, d: number): Point => [x + a * c + d * s, z - a * s + d * c]; k.b.box(4.4, .62, 1.75, x, y + .55, z, tone, turn); const [cx, cz] = o(-.2, 0); k.b.box(2.5, .52, 1.55, cx, y + 1.1, cz, '#2b3438', turn); k.b.box(2, .06, 1.45, cx, y + 1.38, cz, tone, turn); for (const a of [-1.35, 1.35]) for (const d of [-.8, .8]) { const [wx, wz] = o(a, d); k.b.add(new THREE.CylinderGeometry(.32, .32, .2, 12).rotateX(Math.PI / 2).rotateY(turn).translate(wx, y + .32, wz), '#1d2022') } k.blocks.push({ ring: [o(-2.2, -.9), o(2.2, -.9), o(2.2, .9), o(-2.2, .9)], top: y + 1.4, bottom: y - 1 }) }
  for (const [x, z, tone] of [[-437.6, 315.8, '#e9ebec'], [-437.8, 323.2, '#30353a'], [-437.8, 326, '#5a6066'], [-437.8, 328.4, '#3b4146'], [-437, 330.8, '#eef0f0'], [-427.4, 314.8, '#33383d'], [-422, 314.9, '#e6e8e8'], [-422, 319.4, '#a9afb2'], [-427.4, 322, '#2e3338'], [-422, 321.9, '#7f868a'], [-427.4, 324.4, '#454b50'], [-422, 324.2, '#5b6167']] as const) car(x, z, tone)
  for (const [x, z] of [[-417.6, 313.6], [-414.4, 313.2]]) { const y = k.y(x, z); k.b.box(.2, 1, .2, x, y + .5, z, '#4b5155'); k.b.box(.22, .12, .22, x, y + .8, z, '#e0b22c') } { const y = k.y(-416, 313.4); for (let i = 0; i < 8; i++) k.b.box(.4, .07, .07, -417.4 + i * .4, y + .5 - Math.sin(i / 7 * Math.PI) * .2, 313.6 - i * .05, i % 2 ? '#2b2d2e' : '#e0b22c') }

  // 한 팔 가로등
  for (const [x, z, a] of [[-399.4, 306.8, 1], [-411.6, 311.6, -1]] as const) { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.05, .09, 5, 8).translate(x, y + 2.5, z), '#777e80'); k.b.add(new THREE.CylinderGeometry(.13, .14, .9, 8).translate(x, y + .45, z), '#777e80'); k.b.box(1.7, .05, .06, x - a * .8, y + 4.95, z, '#777e80'); k.b.box(.75, .09, .26, x - a * 1.7, y + 4.93, z, '#9aa1a2') }

  // 거북골로 보도: 짙은 난간, 노란 턱, 말뚝, 전봇대
  const post = '#3d4245', guard = (line: Point[]) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.round(d / 2); for (let j = 0; j < m; j++) { const e = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], p = e(j / m), q = e((j + .92) / m), yp = k.y(...p), yq = k.y(...q); k.b.box(.11, .95, .11, p[0], yp + .47, p[1], post); for (const v of [.35, .6, .86]) k.b.add(slab(p, q, .05, [yp + v, yq + v], [yp + v + .06, yq + v + .06]), post); k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / m, .1, -Math.atan2(c[1] - a[1], c[0] - a[0]), yp + .9, yp - 1) } } }
  guard([[-448.8, 325.4], [-443.2, 339.4], [-438.4, 349.6], [-436, 354.6]]); guard([[-459.4, 326], [-453.4, 339], [-449.6, 347.6]]); guard([[-420.6, 384.6], [-414, 394], [-407.4, 403]])
  for (const [x, z] of [[-450, 322.4], [-448.6, 324], [-433.4, 361.4], [-432, 364]]) k.box(x, z, .16, .95, .16, post)
  for (let i = 0; i < 6; i++) { const x = -447 + i * 1.3, z = 348.2 - i * .62; k.strip([[x, z], [x - .4, z - 3]], .7, '#d8a92c') }
  { const x = -446.4, z = 322.4, y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.15, .2, 11, 10).translate(x, y + 5.5, z), '#8d8a83'); for (let i = 0; i < 5; i++) k.b.add(new THREE.CylinderGeometry(.205, .205, .16, 10).translate(x, y + .7 + i * .3, z), i % 2 ? '#d9b02c' : '#26282a'); k.b.box(.5, .8, .4, x, y + 6.4, z + .3, '#7d8180'); k.b.box(1.9, .1, .1, x, y + 9.6, z, '#7d8180'); k.solid(x, z, .4, .4, 0, y + 9, y - 1) }
  { const x = -447.6, z = 319.4, y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.04, .04, 2.9, 8).translate(x, y + 1.45, z), '#8f9799'); k.sign('미등록 차량\n진입불가', x - .06, z, y + 2.4, .22, -Math.PI / 2 - .3, '#c33a34', '#f3f3ef', 0) }
  // 맞은편 아파트 정문의 하얀 문틀
  { const y = Math.max(k.y(-447, 370), k.y(-439.6, 381)); k.b.add(slab([-447.6, 369.6], [-439.4, 381.4], 2.2, [y + 4.6, y + 4.6], [y + 5.3, y + 5.3]), '#dddad0'); for (const [x, z] of [[-447.4, 369.9], [-439.6, 381.1]]) { k.b.box(1.6, 5.6, .8, x, y + 2, z, '#c9c4b8', -.95); k.solid(x, z, 1.6, .8, -.95, y + 4.6, y - 2) } }
  // MCC 서쪽 아래로 꺼진 마당을 두른 낮은 담
  for (const [a, c] of [[[-419.6, 353.6], [-418.2, 366]], [[-418.2, 366], [-416.6, 376]], [[-416.6, 376], [-409.4, 390]]] as [Point, Point][]) k.lean(a, c, .3, k.y(...a) + .95, k.y(...c) + .95, '#cfcbc0', undefined, { cap: '#dcd8cd' })
}
