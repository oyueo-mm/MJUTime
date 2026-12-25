import { AVENUE_RAIL, avenue } from './avenue'
import * as THREE from 'three'
import { walls } from './buildings'
import type { Point } from './campus'
import { SKINS, skin } from './skin'
import { PLAZA, slab } from './works'
import type { Kit } from './yards'
import { tiled } from './floor'

const PALE = '#dcd6ca', STEEL = '#8d979b'
type Spot = [number, number, number]

/** 정문 앞 바닥 화살표와 점선. 거리뷰 두 자리에서 같은 점을 재서 놓은 자리 */
const arrow = (x: number, z: number, ux: number, uz: number, len = 2.6) => { const on = (a: number, c: number): Point => [x + ux * a - uz * c, z + uz * a + ux * c], tip = len / 2; return [{ p: [on(-tip, 0), on(tip - .5, 0)], w: .16, tone: '#eceae2' }, { p: [on(tip - .85, -.3), on(tip - .15, 0), on(tip - .85, .3)], w: .24, tone: '#eceae2' }] }
export const FRONT_LINES: { p: Point[]; w: number; tone: string }[] = [
  ...arrow(-248.4, 305.8, -.6, -.8), ...arrow(-228.7, 315.4, 0, 1), ...arrow(-225, 315.6, -.1, -1), { p: [[-225.6, 322.2], [-225.2, 318.4]], w: .32, tone: '#2f8fd6' },
  ...[0, .27, .54, .81].map(f => ({ p: [f, f + .12].map((v): Point => [-228.7 + v * 2, 324.6 - v * 8.6]), w: .13, tone: '#d9a92f' })),
]

/** 인문 정문과 MCC관 동쪽 큰 계단. 거리뷰 다섯 자리에서 같은 점을 재서 맞춘 값(오차 20~50cm). h는 잰 높이 */
export function humanFront(k: Kit) {
  const zero = k.y(...PLAZA) - .1, h = (v: number) => zero + v, mix = (a: number, c: number, f: number) => a + (c - a) * f
  const at = (a: Spot, c: Spot, f: number): Spot => [mix(a[0], c[0], f), mix(a[1], c[1], f), mix(a[2], c[2], f)], flat = ([x, z]: Spot): Point => [x, z], span = (a: Spot, c: Spot) => Math.hypot(c[0] - a[0], c[1] - a[1])
  /** 세로 살 난간. 셋째 값이 아랫면 높이 */
  const bars = (line: Spot[], up: number, tone = '#cfd6d3', gap = .16) => { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = span(a, c), n = Math.max(1, Math.round(d / gap)), p = flat(a), q = flat(c); for (const u of [.06, up]) k.b.add(slab(p, q, .05, [h(a[2] + u), h(c[2] + u)], [h(a[2] + u + .05), h(c[2] + u + .05)]), tone); for (let j = 0; j <= n; j++) { const [x, z, y] = at(a, c, j / n), post = j % 10 === 0; k.b.box(post ? .06 : .025, up, post ? .06 : .025, x, h(y + up / 2), z, tone) } k.blocks.push({ ring: strip(p, q, .16), top: h(Math.max(a[2], c[2]) + up), bottom: h(Math.min(a[2], c[2]) - .3) }) } }
  const strip = (p: Point, q: Point, w: number): Point[] => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d * w / 2, nz = (q[0] - p[0]) / d * w / 2; return [[p[0] - nx, p[1] - nz], [q[0] - nx, q[1] - nz], [q[0] + nx, q[1] + nz], [p[0] + nx, p[1] + nz]] }

  // 벽돌 비탈 보도: 60cm마다 줄. 아래쪽은 노랗고 위로 갈수록 바랬다(2026년 7월 거리뷰)
  { const a: Spot = [-233, 320.5, -4.62], c: Spot = [-249.3, 298.8, -.72], d = span(a, c), n = 45, yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), side = (f: number, v: number): Point => { const [x, z] = at(a, c, f), u = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; return [x - u[1] * v, z + u[0] * v] }
    for (let i = 0; i < n; i++) { const [x, z, y] = at(a, c, (i + .5) / n), e = side(i / n + .06 / d, 0); k.b.box(d / n + .01, 1, 2.3, x, h(y) - .43, z, i % 2 ? '#a5684c' : '#ad7354', yaw); k.b.box(.2, .02, 2.3, e[0], h(y) + .075, e[1], i < 17 ? '#dfb02c' : i < 24 ? '#cf9c4a' : '#c08a60', yaw) }
    for (const v of [-1.25, 1.25]) k.b.add(slab(side(0, v), side(1, v), .2, [h(a[2] - .8), h(c[2] - .8)], [h(a[2] + .1), h(c[2] + .16)]), '#b9b7b0')
    k.deck([side(0, -1.2), side(1, -1.2), side(1, 1.2), side(0, 1.2)], (x, z) => h(mix(a[2], c[2], Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / d / d))) + .05)) }

  // 돌담: 남쪽 끝은 자연석, 북쪽으로 갈수록 높다
  const wall: Spot[] = [[-231.9, 318.6, -4.15], [-234.3, 312.9, -3.85], [-237, 306.3, -3.6], [-237.7, 301.4, -3.2], [-238.6, 294.4, -2.65], [-239.8, 284.4, -2.05], [-240.2, 276, -2.1]]
  for (let i = 1; i < wall.length; i++) {
    const a = wall[i - 1], c = wall[i], d = span(a, c); k.lean(flat(a), flat(c), .5, h(a[2]), h(c[2]), '#ad8f6e', undefined, { cap: '#c6b496' })
    // 엇갈린 마름모 줄눈
    const u = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], face = (s: number, y: number): [number, number, number] => [a[0] + u[0] * s - u[1] * .27, h(y), a[1] + u[1] * s + u[0] * .27]
    for (let s = -4; s < d; s += .42) for (const way of [1, -1]) { let from: number | null = null; for (let t = 0; t <= 4; t += .1) { const p = way > 0 ? s + t : s + 4 - t, y = -5 + t, on = p >= 0 && p <= d && y < mix(a[2], c[2], p / d) - .05; if (on && from === null) from = t; if ((!on || t > 3.85) && from !== null) { const e = t - .1, X = (v: number) => way > 0 ? s + v : s + 4 - v; if (e - from > .1) k.face([face(X(from), -5 + from), face(X(from) + .05, -5 + from), face(X(e) + .05, -5 + e), face(X(e), -5 + e)], '#8a6d50'); from = null } } }
  }
  for (let i = 0; i < 26; i++) { const f = i / 25 * 1.35, j = Math.floor(f), [x, z, y] = at(wall[j], wall[j + 1], f - j), r = .42 + Math.abs(Math.sin(i * 5.1)) * .26; for (const row of i % 3 ? [0] : [0, 1]) k.b.add(new THREE.DodecahedronGeometry(r, 0).scale(1.15, .85, .9).rotateY(i * 1.9).translate(x + .1 - row * .7, h(y + r * .3 + row * .45), z - row * .35), ['#b3a189', '#9d8d78', '#c0b09a', '#a89b8b'][(i + row) % 4]) }

  // 정문 간판: 사다리 기둥 둘, 짙은 판, 현수막 둘
  { const a: Spot = [-236.9, 306.6, -4.7], c: Spot = [-228.8, 304.8, -4.5], d = span(a, c), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), mid = at(a, c, .5), n: Point = [Math.sin(yaw), Math.cos(yaw)], on = (f: number, w: number, y0: number, y1: number, t: number, tone: string, out = 0) => { const [x, z] = at(a, c, f); k.b.box(w, y1 - y0, t, x + n[0] * out, h((y0 + y1) / 2), z + n[1] * out, tone, yaw) }
    on(.5, d, 3.5, 5.18, .34, '#55575f'); on(.5, d + .1, 5.18, 5.26, .4, '#c9cdce'); on(.5, d + .1, 3.42, 3.5, .4, '#c9cdce'); on(.5, d, 2.82, 3.36, .24, '#5c6a72')
    for (const [f, foot] of [[-.03, a[2]], [1.03, c[2]]]) { for (const s of [-.24, .24]) on(f + s / d, .13, foot - .4, 5.5, .13, STEEL); for (let y = foot + .4; y < 5.4; y += .52) on(f, .48, y, y + .06, .07, STEEL); const [x, z] = at(a, c, f); k.blocks.push({ ring: [[x - .35, z - .35], [x + .35, z - .35], [x + .35, z + .35], [x - .35, z + .35]], top: h(5.5), bottom: h(foot - 1) }) }
    k.sign('Your Future Begins Here!', mid[0] + n[0] * .2, mid[1] + n[1] * .2, 4.32, .76, yaw, '#f6f6f4', undefined, zero); for (let i = 0; i < 3; i++) on(.07 + i * .035, .1, 4.86, 4.96, .03, '#d8dadb', .19)
    on(.5, d - .6, 1.76, 2.66, .03, '#3d6fb4', .05); k.sign('명지대학교 인문캠퍼스', mid[0] + n[0] * .08, mid[1] + n[1] * .08, 2.2, .5, yaw, '#ffffff', undefined, zero); on(.5, d - .6, .68, 1.6, .03, '#e9f1f2', .05); on(.93, .7, .68, 1.6, .035, '#8fd0d6', .05); on(.06, .5, .68, 1.6, .035, '#8fd0d6', .05)
    for (const f of [0, 1]) for (const y of [2.66, 1.7, .74]) on(f ? .985 : .015, .5, y, y + .02, .02, '#dfe3e4', .05)
    on(.93, .75, -4.5, -2.5, .7, '#3d4146', .1); on(.93, .5, -3, -2.8, .02, '#d6d9db', .47) }

  // MCC관 지하주차장 입구: 콘크리트 띠, 어두운 안쪽, 북쪽은 회색 벽돌
  { const S: Point = [-246.4, 340.1], N: Point = [-245.1, 330.2], C: Point = [-244.7, 327.4], K: Point = [-253.4, 317.6], T: Point = [-257.7, 317.6], low = -2.95, floor = -2.23, soil = -1.66
    const E: Point = [-257.3, 327.4], dip = (z: number) => h(z > 327.4 ? soil : soil - (327.4 - z) * .082); k.b.volume([[-257, 339.7], [S[0], 339.7], N, C, E], h(low), h(soil), '#7d8a4e'); k.face([C, K, T, E].map(([x, z]): [number, number, number] => [x, dip(z), z]), '#7d8a4e'); k.b.volume([[-257.2, 330.2], N, C, K, T], h(-9), h(low), '#7f8386'); k.b.volume([[-257, 340.1], S, [-246.3, 339.3], [-257, 339.3]], h(-9), h(soil), PALE)
    const brick = new THREE.Mesh(walls([[[-258.3, 330.18], [N[0] + .03, 330.18], [C[0] + .03, C[1]], [K[0] + .02, K[1] - .03], [T[0], T[1] - .04]]], { base: h(-9), top: h(low), bay: SKINS.mccwall.bay, foot: p => k.y(...p) }), skin('mccwall')); k.out.push(brick)
    k.b.box(.2, 3.6, 9.3, -256.6, h(-4.7), 334.8, '#15171a'); k.b.box(11, .04, .3, -251.4, h(low - .03), 334.8, '#33373a'); for (const x of [-248.4, -252, -255.4]) k.b.box(.12, .05, 7, x, h(low - .06), 334.8, '#f1efe0'); k.b.box(.5, 3.4, .5, -250.6, h(-4.65), 334.6, '#54595c')
    const cap = (p: Point) => p === K || p === T ? -2.32 : -1.55; for (const [p, q] of [[S, N], [N, C], [C, K], [K, T], [T, E], [E, [-257, 339.9]]] as [Point, Point][]) { k.b.add(slab(p, q, .34, [h(low), h(q === K ? low - 1.6 : p === K ? low - 1.6 : low)], [h(cap(p)), h(cap(q))]), PALE); k.blocks.push({ ring: strip(p, q, .5), top: h(-.5), bottom: h(p === S ? low : p === T ? floor - .3 : -9) }) }
    k.b.add(slab([-257, 340.1], S, .34, [h(low), h(low)], [h(-1.55), h(-1.55)]), PALE)
    bars([[-257, 340.1, -1.55], [...S, -1.55], [...N, -1.55], [...C, -1.55]], 1.15); bars([[...C, -1.55], [...K, -2.32], [...T, -2.32], [...E, -1.55], [-257, 339.6, -1.55]], 1.3, '#eef1ee', .13)
    k.b.volume([[-256.6, 329], [-246.4, 329], [-245.6, 327.9], [-246, 327.4], [-256.8, 327.4]], h(soil), h(soil + .03), '#8b9a58'); k.deck([[-257, 339.7], [S[0], 339.7], N, C, K, T], (_x: number, z: number) => dip(z))
    // 벽 앞 길: 큰 계단 위 마당과 같은 높이
    { const walk: Point[] = [[-263, 313.2], [-261, 313.2], [-259.6, 316], [-257.8, 317.5], [-257.1, 339.9], [-260.8, 339.9]]; k.b.volume(walk, h(-9), h(floor), '#b7b3aa'); k.deck(walk, () => h(floor)); k.out.push(tiled(walk, h(floor) + .02)) }
    // 화단 둘레 풀 다발, 가로등, 보도 끝 난간과 디딤돌 줄
    const tuft = (x: number, z: number, y = k.y(x, z)) => { for (let i = 0; i < 11; i++) { const t = i * 2.4, r = .1 + i % 3 * .09, H = .6 + i * 7 % 5 * .11; k.b.add(new THREE.ConeGeometry(.045, H, 3).translate(0, H / 2, 0).rotateX(Math.sin(t) * .32).rotateZ(-Math.cos(t) * .32).translate(x + Math.cos(t) * r, y - .03, z + Math.sin(t) * r), ['#6f8f4c', '#87a35d', '#5f8044'][i % 3]) } }
    // 가운데 화단의 잎 넓은 붓꽃 다발
    { const leaf = (x: number, z: number, big: number) => { const y = k.y(x, z), parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 16; i++) { const t = i * 2.4, r = .06 + i % 4 * .05, H = (.62 + i * 7 % 5 * .08) * big, bend = .3 + i % 4 * .16; parts.push(new THREE.ConeGeometry(.05 * big, H, 3).scale(1, 1, .35).rotateY(t).translate(0, H / 2, 0).rotateX(Math.sin(t) * bend).rotateZ(-Math.cos(t) * bend).translate(x + Math.cos(t) * r, y - .03, z + Math.sin(t) * r)) } parts.forEach((g, i) => k.b.add(g, ['#7f967c', '#93a88c', '#6c8468'][i % 3])) }
      for (let i = 0; i < 26; i++) { const f = i / 25; leaf(mix(-253.4, -241.6, f) + Math.sin(i * 5) * .28, mix(304.2, 319.2, f) + Math.cos(i * 3) * .22, .95 + i * 7 % 4 * .12) } }
    for (let i = 0; i < 24; i++) { const f = i / 23; tuft(mix(-255.8, -246.2, f) + Math.sin(i * 9) * .35, mix(316.4, 325.4, f) + Math.cos(i * 7) * .35) } for (const [x, z] of [[-267.6, 303], [-266.9, 303.4], [-266.2, 304.8], [-264.4, 307.6], [-261.8, 311], [-261, 311.6]]) tuft(x, z)
    { const x = -258, z = 318.4, y = h(floor); k.b.add(new THREE.CylinderGeometry(.05, .07, 4.7, 10).translate(x, y + 2.35, z), '#8a9092'); k.b.box(1.5, .06, .06, x, y + 4.65, z, '#8a9092', .5); for (const d of [-.8, .8]) k.b.box(.5, .07, .24, x + Math.cos(.5) * d, y + 4.7, z - Math.sin(.5) * d, '#5e6466', .5) }
    { const a: Point = [-255.1, 314.1], c: Point = [-258, 317], y = (p: Point) => k.y(...p) - zero; bars([[...a, y(a)], [...c, floor]], 1.25, '#8b8f90', .14); k.b.add(slab(a, [-256, 315], .07, [h(y(a) + .75), h(y([-256, 315]) + .75)], [h(y(a) + 1.1), h(y([-256, 315]) + 1.1)]), '#8a7a66') }
    for (let i = 0; i < 7; i++) { const f = i / 6, a: Point = [mix(-262.6, -255.4, f), mix(304.2, 313.2, f)], c: Point = [mix(-265.4, -258.6, f), mix(305.8, 315, f)]; k.b.add(slab(a, c, .3, [k.y(...a) - .1, k.y(...c) - .1], [k.y(...a) + .05, k.y(...c) + .05]), '#6f7070') }
    { const x = -261.4, z = 313, y = k.y(x + 1.4, z); k.b.box(.34, .85, .06, x + .7, y + .4, z - .2, '#c9c2b4', 1.2); for (const [dx, dz, r] of [[.3, -.6, .3], [.9, .1, .36], [.1, -1.1, .26]]) k.b.add(new THREE.DodecahedronGeometry(r, 0).scale(1.3, .7, 1).translate(x + .5 + dx, y + r * .3, z + dz), '#a39a8c') }
    k.blocks.push({ ring: [[-257, 330.2], N, C, E], top: h(soil - .05), bottom: h(-9) }, { ring: [C, K, T, E], top: h(-2.55), bottom: h(-9) }, { ring: [[-257, 340.3], [-246.4, 340.3], [-246.3, 339.3], [-257, 339.3]], top: h(-1.5), bottom: h(-9) }, { ring: [[-257, 330], [-256.4, 330], [-256.4, 339.6], [-257, 339.6]], top: h(low), bottom: h(-9) })
    const yaw = Math.PI / 2 - .13; k.sign('MYONGJI CAMPUS COMPLEX', -245.52, 335.2, -2.2, .72, yaw, '#ffffff', undefined, zero); k.sign('MYONGJI CAMPUS COMPLEX', -245.6, 335.16, -2.25, .72, yaw, '#8d877b', undefined, zero)
    k.b.box(.04, .75, 3, -245.62, h(-3.1), 335.9, '#e9c95a', -.13); k.b.box(.04, .75, 2.9, -245.24, h(-3.1), 333, '#eef0f0', -.13); k.b.box(.05, .1, 5.9, -245.4, h(-2.76), 334.5, '#3a3d40', -.13); k.b.box(.05, .1, 5.9, -245.4, h(-3.44), 334.5, '#3a3d40', -.13)
    k.b.box(9.6, .06, .3, -246.05, k.y(-246, 334.8) + .02, 334.8, '#6f7476', Math.PI / 2 - .13)
    // 앞 화단: 낮은 돌, 안내판
    for (const [x, z] of [[-241.9, 330.1], [-242.2, 328.8], [-242.7, 327.4], [-243.4, 326.2]]) k.box(x, z, 1.35, .75, .6, '#96958f', Math.PI / 2 - .35, 0, true)
    k.b.box(.05, .8, 1, -243.7, k.y(-243.7, 325.2) + 1.6, 325.2, '#eadcc8', .2); for (const z of [324.9, 325.5]) k.b.box(.05, 1.3, .05, -243.7, k.y(-243.7, z) + .65, z, '#b9bfc0') }

  // MCC관 큰 계단: 25단, 남쪽은 비스듬한 난간벽
  { const foot = h(-6.45), up = 4.22, n = 25, X = (f: number) => mix(-246, -256.6, f), S = (f: number) => mix(354.9, 362.5, f) // 남쪽 끝은 찻길과 나란히 비스듬하다
    for (let i = 0; i < n; i++) { const y = foot + up * (i + 1) / n, x0 = X(i / n), x1 = i === n - 1 ? -257 : X((i + 1) / n), ring: Point[] = [[x0, 340.2], [x0, S(i / n)], [x1, S((i + 1) / n)], [x1, 340.2]]; k.b.volume(ring, foot - 1, y, i % 2 ? '#c6c1b5' : '#cfcabf'); k.b.add(slab([x0 - .03, 340.2], [x0 - .03, S(i / n)], .05, [y, y], [y + .012, y + .012]), '#938e83'); k.blocks.push({ ring, top: y, bottom: foot - 1 })
      for (let j = 0; j < 5; j++) { const z = 341.6 + j * 3.6 + i * .62 % 3.6; if (z + 1.3 < S(i / n) - .6) k.b.box(.05, .014, 1.3, x0 - .16, y + .006, z + .65, '#3a3d40') } }
    for (const [x, y] of [[-245.6, foot], [-257.35, foot + up]]) k.b.box(.6, .03, S(x < -250 ? 1 : 0) - 341, x, y + .03, (341 + S(x < -250 ? 1 : 0)) / 2, '#d59a2c')
    const rail = (z: number) => { const p: Point = [X(0), z], q: Point = [X(1), z]; for (const u of [.5, .95]) k.b.add(slab(p, q, .05, [foot + u, foot + up + u], [foot + u + .05, foot + up + u + .05]), '#c3cac9'); for (let i = 0; i <= 8; i++) k.b.box(.05, .95, .05, X(i / 8), foot + i / 8 * up + .48, z, '#c3cac9') }; rail(352.6); rail(353.2); rail(340.6)
    const a: Point = [-245.4, 354.7], c: Point = [-256.8, 362.9]; k.b.add(slab(a, c, .5, [foot - 1, foot - 1], [foot + .5, h(-1.75)]), PALE); k.b.add(slab(a, c, .6, [foot + .5, h(-1.75)], [foot + .58, h(-1.67)]), '#c7c1b5'); for (let i = 0; i < 6; i++) { const p = (f: number): Point => [mix(a[0], c[0], f / 6), mix(a[1], c[1], f / 6)]; k.blocks.push({ ring: strip(p(i), p(i + 1), .6), top: foot + 1.8 + i * .7, bottom: foot - 1 }) }
    k.b.add(slab(a, c, .05, [foot + 1.1, h(-1.1)], [foot + 1.15, h(-1.05)]), '#c3cac9'); bars([[-256.8, 362.4, -2.23], [-259.4, 365.3, -2.23], [-273.6, 378.9, -2.23], [-287.6, 392.2, -2.23], [-299.9, 403.9, -2.23]], 1.1, '#c9cfcc', .2)
    // 가게 앞: 짙은 문틀과 유리, 간판 글자
    const front = -260.72, door = 345; k.b.box(.5, 3.5, 7, front + .1, h(-.5), door, '#5c6063'); k.b.box(.54, 2.7, 5, front + .12, h(-.9), door, '#b9cdd0'); for (let i = 0; i <= 4; i++) k.b.box(.6, 2.7, .09, front + .12, h(-.9), door - 2.5 + i * 1.25, '#dfe3e3'); k.b.box(.6, .09, 5, front + .12, h(-.1), door, '#dfe3e3')
    for (const [z, w] of [[340.7, .8], [349.8, .9], [351.7, .9], [353.6, .9], [355.5, .9], [357.4, .9], [360, 2.2]]) { k.b.box(.14, 4.2, w, front + .03, h(-.15), z, '#4d6470'); k.b.box(.16, .07, w, front + .04, h(-.6), z, '#aeb8ba') } k.b.box(.4, .5, 2.4, front + .2, h(1.6), 360, '#3f5f74'); k.sign('7-ELEVEN', front + .43, 360, 1.6, .42, Math.PI / 2, '#ffffff', undefined, zero)
    const E = Math.PI / 2 + .034; k.sign('ASHLEY QUEENS', -258.92, 345.2, 3.15, .85, E, '#ffffff', undefined, zero); k.sign('ASHLEY QUEENS', -258.96, 345.16, 3.11, .85, E, '#8d877b', undefined, zero); k.sign('FITNESS', -258.5, 357.9, 3.2, .62, E, '#f0eee8', undefined, zero); k.sign('FITNESS', -258.54, 357.86, 3.16, .62, E, '#8d877b', undefined, zero); k.sign('헬스 골프 PT GX', -258.6, 353.8, 3.2, .5, E, '#d9662b', undefined, zero); k.b.box(.06, 1.3, .8, -258.6, h(-1.5), 349.4, '#b02a63') }
  // 앞마당에서 인도로 내려가는 네 단, 풀밭 돌턱
  { const edge: Point[] = [[-247.4, 357.6], [-245.4, 357.2], [-240.6, 353.9], [-236.6, 350.3], [-233.6, 346.2]]; for (let r = 0; r < 4; r++) for (let i = 1; i < edge.length; i++) { const push = r * .42, q = (p: Point): Point => [p[0] + push * .55, p[1] + push * .83], p = q(edge[i - 1]), e = q(edge[i]), y = h(-6.46 - r * .15); k.b.add(slab(p, e, .5, [y - 1, y - 1], [y, y]), r % 2 ? '#bdb9ae' : '#c8c4b9'); k.b.add(slab(p, e, .08, [y, y], [y + .012, y + .012]), '#77736b') }
    k.wall([[-243.2, 341.8], [-236.6, 341.8], [-234.2, 344.8], [-242.3, 351.2], [-243.2, 350.4], [-243.2, 341.8]], .38, '#55595c', { thick: .45 }) }

  // 행정동 앞 소나무 화단: 큰 돌로 두 단, 안쪽에 깃대 셋
  { const edge: Spot[] = [[-205.6, 321.6, -5], [-210, 322, -4.95], [-215, 323, -4.85], [-219.6, 324.8, -4.85], [-223.4, 328.1, -5.2], [-222, 329.8, -5.35], [-219.7, 331.8, -5.4], [-216.6, 334.1, -5.45], [-210.6, 332.9, -5.45], [-204.2, 326.6, -5.3]], tones = ['#8b857a', '#a0988a', '#7b776f', '#ada18d', '#8f8b83']
    for (let i = 1; i < edge.length; i++) { const a = edge[i - 1], c = edge[i], d = span(a, c), top = i < 4 ? -3.92 : -3.98, n = Math.max(1, Math.round(d / 1.25)); k.b.add(slab(flat(a), flat(c), .5, [h(-6.4), h(-6.4)], [h(top - .04), h(top - .04)]), '#57534c')
      for (const row of [0, 1, 2, 3, 4]) for (let j = 0; j < n; j++) { const off = row % 2 ? .5 : 0, f0 = Math.min(1, Math.max(0, (j + off) / n)), f1 = Math.min(1, (j + 1 + off) / n), p = at(a, c, f0 + .02 / d), q = at(a, c, f1 - .02 / d), y0 = top - (row + 1) * .5 + .02, y1 = top - row * .5; if (f1 - f0 > .05) k.b.add(slab(flat(p), flat(q), .58 + ((i * 7 + j * 3 + row) % 4) * .03, [h(y0), h(y0)], [h(y1), h(y1)]), tones[(i * 3 + j * 2 + row * 4) % 5]) }
      k.blocks.push({ ring: strip(flat(a), flat(c), .6), top: h(top), bottom: h(-7) }) }
    const bed: Point[] = [[-223.2, 328.1], [-219.6, 325], [-215, 323.2], [-210, 322.2], [-205.6, 321.8], [-204.4, 326.4], [-210.6, 332.6], [-216.6, 333.9], [-219.7, 331.6], [-222, 329.6]], lawn = h(-4.02); k.b.volume(bed, h(-6.6), lawn, '#7f9a55'); k.deck(bed, () => lawn); k.blocks.push({ ring: bed, top: lawn, bottom: h(-7) })
    // 건널목 앞 초록 그늘막
    { const x = -209.6, z = 336, y = k.y(x, z), P = Math.PI / 8; k.b.add(new THREE.CylinderGeometry(.05, .06, 3.1, 10).translate(x, y + 1.55, z), '#3b3f3d'); k.b.add(new THREE.CylinderGeometry(.12, 2.1, .62, 8, 1, true).rotateY(P).translate(x, y + 2.95, z), '#2f6a55'); k.b.add(new THREE.CylinderGeometry(2.1, .12, .56, 8, 1, true).rotateY(P).translate(x, y + 2.9, z), '#245142'); k.b.add(new THREE.CylinderGeometry(.34, .36, .1, 14).translate(x, y + .05, z), '#4a4d4c'); k.solid(x, z, .2, .2, 0, y + 2.6, y - 1) }
    // 돌단 위 깃대 셋. 가운데가 태극기, 바람 없는 날처럼 늘어진 모양
    const seat: Point = [-218.9, 327.5], turn = -Math.atan2(.8, 1.35), y = lawn, front = (d: number): Point => [seat[0] - .51 * d, seat[1] + .86 * d]; k.b.box(5.2, .62, .9, seat[0], y + .1, seat[1], '#b3b7b6', turn); { const [x, z] = front(.75); k.b.box(5.9, .36, .7, x, y + .05, z, '#a3a7a6', turn) }
    for (const [x, z, high] of [[-220.7, 326.3, 7.7], [-219.25, 327.2, 8.6], [-217.9, 328, 7.7]]) { const foot = y + .41, top = foot + high, main = high > 8; k.b.add(new THREE.CylinderGeometry(.035, .06, high, 8).translate(x, foot + high / 2, z), '#dfe2e2'); k.ball(x, top, z, .07, 1, 1, 1, 0, '#d8b65a'); for (const s of [-.13, .13]) k.b.box(.09, .95, .09, x + s * .86, foot + .47, z + s * .51, '#aeb4b5')
      for (let i = 0; i < 4; i++) { const t = 1.6 - i * .13, tone = main ? ['#f6f6f4', '#e6e8e8', '#f6f6f4', '#dcdfe0'][i] : ['#eef1f5', '#d3dbe8', '#e9edf3', '#c6d0e2'][i]; k.b.box(.1, t, .05, x + .07 + i * .085, top - .12 - i * .09 - t / 2, z, tone, i % 2 ? .6 : -.6) }
      if (main) { k.b.box(.2, .2, .11, x + .19, top - .72, z, '#c8313a'); k.b.box(.2, .18, .11, x + .2, top - .91, z, '#22509a') }
      k.blocks.push({ ring: [[x - .1, z - .1], [x + .1, z - .1], [x + .1, z + .1], [x - .1, z + .1]], top, bottom: y - 1 }) } }

  // 주차 정산소와 안내판
  { const x = -238.9, z = 323.2, yaw = .3, y = k.y(x, z), out = (a: number, d: number): Point => [x + a * Math.cos(yaw) + d * Math.sin(yaw), z - a * Math.sin(yaw) + d * Math.cos(yaw)]; k.box(x, z, 1.7, 2.5, 1.9, '#8f9494', yaw, 0, true); k.box(x, z, 1.76, 1.1, 1.5, '#4c5a62', yaw, 1.05); k.box(x, z, 1.3, 1.1, 1.96, '#3f4b52', yaw, 1.05); k.box(x, z, 2, .4, 2.2, '#c9b89c', yaw, 2.5); const [sx, sz] = out(1.03, 0); k.b.box(.05, .5, 2, sx, y + 2.8, sz, '#2a86c8', yaw); k.sign('주차요금정산소', out(1.07, 0)[0], out(1.07, 0)[1], 2.8, .3, yaw + Math.PI / 2, '#ffffff', undefined, y); const [px, pz] = out(.2, 1.6), py = k.y(px, pz); k.b.box(.95, 2, .16, px, py + 1.1, pz, '#e9e3cb', yaw); k.b.box(.97, .9, .18, px, py + 1.7, pz, '#2f7fb8', yaw); k.b.box(.97, .16, .18, px, py + .2, pz, '#2f7fb8', yaw); k.sign('P', out(.2, 1.7)[0], out(.2, 1.7)[1], 1.85, .5, yaw, '#ffffff', undefined, py)
    for (const [gx, gz, len, turn, tone] of [[-240.1, 321.2, 4.2, .6, '#e3c23a'], [-242, 320.9, 3.6, .6 + Math.PI, '#2f8fd0']] as const) { const gy = k.y(gx, gz); k.box(gx, gz, .35, 1, .35, '#2b3036', 0, 0, true); k.b.box(len, .1, .06, gx + Math.cos(turn) * len / 2, gy + .95, gz - Math.sin(turn) * len / 2, '#eef0f0', turn); k.b.box(1.5, .3, .04, gx + Math.cos(turn) * len * .5, gy + .85, gz - Math.sin(turn) * len * .5, tone, turn) } }

  // 큰길 신호등 팔에 달린 비보호 좌회전 표지
  { const [x, z] = avenue(158.2, 2), [px, pz] = avenue(158.4, 4.1), y = k.y(px, pz) + 6.35, yaw = Math.atan2(-.76, .65), on = (a: number, up: number, w: number, t: number) => k.b.box(w, t, .03, x + a * Math.cos(yaw) - .76 * .05, y + up, z - a * Math.sin(yaw) + .65 * .05, '#ffffff', yaw); k.b.box(1, 1.15, .05, x, y, z, '#1f57b8', yaw); on(.12, .1, .1, .5); on(-.08, .32, .45, .1); on(-.3, .32, .06, .32); on(-.36, .32, .06, .16); k.sign('비보호', x - .76 * .06, z + .65 * .06, 0, .26, yaw, '#ffffff', undefined, y - .4) }
  // 행정동 앞 보도 턱의 검은 난간
  for (const [a, c] of AVENUE_RAIL) { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(d / 2), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), at = (i: number): Point => [mix(a[0], c[0], i / n), mix(a[1], c[1], i / n)]; for (let i = 0; i <= n; i++) { const p = at(i), y = k.y(...p); k.b.box(.07, .95, .07, p[0], y + .47, p[1], '#2c3032'); if (i < n) { const q = at(i + 1), z = k.y(...q); for (const u of [.35, .62, .9]) k.b.add(slab(p, q, .045, [y + u, z + u], [y + u + .05, z + u + .05]), '#2c3032') } } k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, d, .12, yaw, k.y(...c) + 1.2, k.y(...a) - 1) }
}
