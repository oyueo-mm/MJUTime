import * as THREE from 'three'
import type { Point } from '../campus'
import type { Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { arc, side } from './side'

/** 원본 지도에 네모로만 있는 건물들. 여기서 새로 그린다 */
export const HANOK_OSM = new Set(['778045655', '778045656', '778045657', '778045658', '778045659', '778045660', '778045661'])

/** 언덕 끝을 둥글게 두르는 블록 옹벽. 동쪽에서 서쪽으로 */
const WALL: Point[] = [[-189.6, -249.4], [-191.6, -253.4], [-192.8, -257.6], ...arc(-197.4, -259.8, 4.8, -10, -80, 4), [-203, -264.7], [-210, -264.7], [-217, -264.6], [-223, -264.4], ...arc(-223.6, -258.6, 5.8, -90, -180, 6), [-229.4, -254], [-229.2, -249]]
const TOP = 5.2, TILE = '#474d50', RIDGE = '#2f3437', WOOD = '#6b4a36', PLASTER = '#e9e5da', BASE = '#a7a195'

/** 옹벽 아래 텃밭 높이가 0 */
export const hanokPads: Survey[] = [
  { ring: [[-232, -266], [-228, -270], [-212, -276.6], [-196, -280], [-187, -279], [-186, -250], [-190.4, -250], [-194, -262], [-198, -265.6], [-224, -265.6], [-231, -261]], from: [-190, -281], soft: 2, spots: [[-230, -267, 2.6], [-226, -270, 1.9], [-212, -276, 1.1], [-196, -280, .2], [-188, -278, .1], [-224, -266, 2.1], [-210, -266, 1.5], [-196, -266, .9], [-189, -262, .9], [-187.4, -252, 2.4], [-230, -262, 3.4]] },
  { ring: [[-227.6, -249], [-227.8, -258], [-224.4, -262.6], [-198, -262.8], [-194.4, -259], [-191.6, -249.6], [-190, -245], [-194, -237], [-226, -238.6]], from: [-190, -281], soft: 1.4, spots: [[-226, -260, 6.3], [-210, -262, 6.3], [-196, -260, 6.3], [-210, -250, 6.4], [-222, -245, 6.6], [-196, -245, 6.5], [-210, -240, 6.8], [-224, -239.6, 7], [-194, -238, 6.9]] },
  // 온실 터: 동쪽 주차장보다 1.2m 높다
  { ring: [[-186, -278], [-153.6, -276.6], [-151.4, -262], [-150.2, -248], [-186.6, -251]], from: [-190, -281], soft: 1.2, spots: [[-185, -277, .4], [-184, -264, 1.2], [-168, -276, .9], [-154.4, -275, 1], [-153, -264, 1.2], [-168, -262, 1.2], [-152, -250, 1.3], [-170, -251, 1.4], [-185, -252, 1.6]] },
  // 담으로 두른 ㄱ자 집
  { ring: [[-183, -246.4], [-167, -239.2], [-174.6, -223.8], [-190, -231.4]], from: [-190, -281], soft: 2, spots: [[-183, -245, 5.6], [-168.4, -239, 5.4], [-175, -225, 5.8], [-189, -231.6, 6.4], [-179, -235, 5.8]] },
]

/** 기와지붕. 처마는 끝으로 갈수록 들리고 면은 안으로 휜다. hip이면 옆에도 처마를 두른다(팔작) */
function roof(k: Kit, x: number, z: number, yaw: number, w: number, d: number, y: number, rise: number, hip = false, tone = TILE) {
  const c = Math.cos(yaw), s = Math.sin(yaw), p = (a: number, e: number, h: number): [number, number, number] => [x + a * c + e * s, y + h, z - a * s + e * c]
  const lift = (f: number) => .42 * Math.abs(f) ** 3, sag = (v: number) => rise * (1 - v) ** 1.35, cut = hip ? .5 : 0, W = w / 2, D = d / 2, n = 8
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) for (const [v0, v1] of [[0, .25], [.25, .5], [.5, .75], [.75, 1]]) {
    const half = (v: number) => hip ? W - D * .85 * Math.min(1 - v, cut) / 1 : W, q = (f: number, v: number) => p(f * half(v), e * D * v, sag(v) + lift(f) * v ** 2)
    const [f0, f1] = [i / n * 2 - 1, (i + 1) / n * 2 - 1]; k.face([q(f0, v0), q(f1, v0), q(f1, v1), q(f0, v1)], i % 2 ? tone : '#4d5457')
    if (v1 === 1) k.face([q(f0, 1), q(f1, 1), [q(f1, 1)[0], q(f1, 1)[1] - .16, q(f1, 1)[2]], [q(f0, 1)[0], q(f0, 1)[1] - .16, q(f0, 1)[2]]], '#7d8284')
  }
  if (hip) for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { const [g0, g1] = [j / 2 - 1, (j + 1) / 2 - 1], q = (g: number, v: number) => p(e * (W - D * .85 * (1 - v)), g * D * v, sag(v) + lift(g) * v ** 2); k.face([q(g0, .5), q(g1, .5), q(g1, 1), q(g0, 1)], j % 2 ? tone : '#4d5457') }
  // 용마루와 합각 벽, 내림마루
  const top = hip ? W - D * .425 : W; k.b.box(top * 2, .34, .3, x, y + rise + .1, z, RIDGE, yaw); for (const e of [-1, 1]) { const [px, , pz] = p(e * top, 0, 0); k.b.box(.24, .62, .34, px, y + rise + .26, pz, RIDGE, yaw)
    const m = e * (top - .35), v = hip ? .5 : .8; k.face([p(m, -D * v, sag(v)), p(m, 0, rise - .05), p(m, D * v, sag(v)), p(m, 0, sag(v) - .1)], hip ? '#8c4a3a' : PLASTER)
    for (const g of [-1, 1]) for (let i = 0; i < 4; i++) { const v0 = i / 4, v1 = (i + 1) / 4, h = (v: number) => hip && v > .5 ? e * (W - D * .85 * (1 - v)) : e * top, a = p(h(v0), g * D * v0, sag(v0) + .12), b = p(h(v1), g * D * v1, sag(v1) + .12 + .42 * v1 ** 2 * (v1 > .9 ? 1 : .4)); beam(k, a, b, .2, RIDGE) } }
}
function beam(k: Kit, a: [number, number, number], b: [number, number, number], t: number, tone: string) {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = v.length(); k.b.add(new THREE.BoxGeometry(t, t, long).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), tone)
}
/** 기둥과 회벽, 살창으로 된 몸체. open이면 기둥만 선 마루 */
function body(k: Kit, x: number, z: number, yaw: number, w: number, d: number, h: number, up = .5, open = false) {
  const y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, e: number): Point => [x + a * c + e * s, z - a * s + e * c], put = (a: number, e: number, bw: number, bh: number, bd: number, h0: number, tone: string) => { const [px, pz] = at(a, e); k.b.box(bw, bh, bd, px, y + h0 + bh / 2, pz, tone, yaw) }
  put(0, 0, w + .9, up + 1.2, d + .9, -1.2, BASE); if (!open) put(0, 0, w - .16, h, d - .16, up, PLASTER); else put(0, 0, w, .18, d, up, '#8a6348')
  k.solid(x, z, w + .4, d + .4, yaw, y + up + (open ? .2 : h), y - 1)
  for (const [long, deep, turn] of [[w, d, 0], [d, w, 1]] as const) { const n = Math.max(1, Math.round(long / 2.5)), place = (a: number, e: number): Point => turn ? [e, a] : [a, e]
    for (const e of [-1, 1]) { for (let i = 0; i <= n; i++) { const [a, g] = place(-long / 2 + long * i / n, e * deep / 2); put(a, g, .24, h, .24, up, WOOD) }
      for (const v of open ? [h - .28] : [0, h * .32, h - .28]) { const [a, g] = place(0, e * deep / 2); put(a, g, turn ? .18 : long, .2, turn ? long : .18, up + v, WOOD) }
      if (!open) for (let i = 0; i < n; i++) if ((i + turn) % 3 !== 2) { const a0 = -long / 2 + long * (i + .5) / n, bw = long / n * .62; for (const [sz, tone, off] of [[bw, '#f1ead8', .02], [.05, WOOD, .06]] as const) for (const m of off > .05 ? [-bw / 2, -bw / 4, 0, bw / 4, bw / 2] : [0]) { const [a, g] = place(a0 + m, e * (deep / 2 + off)); put(a, g, turn ? .06 : sz, h * .5, turn ? sz : .06, up + h * .34, tone) } } } }
  return y + up + h
}
/** 옹벽에 붉은 블록으로 넣은 글자. 다섯 칸 일곱 줄 */
const LETTERS: Record<string, string> = { M: '10001110111010110101100011000110001', Y: '10001100010101000100001000010000100', O: '01110100011000110001100011000101110', N: '10001110011010110011100011000110001', G: '01111100001000010011100011000101111', J: '11111001000010000100001001010001000', I: '11111001000010000100001000010011111' }
/** 한 장 건너 튀어나온 블록이 바둑판처럼 보이는 옹벽 */
function blockWall(k: Kit) {
  const y0 = k.y(-210, -250) + .5, cell = .5, high = .3, rows = Math.round(TOP / high) + 1, word = 'MYONGJI', start = 21; let run = 0
  for (let i = 1; i < WALL.length; i++) { const a = WALL[i - 1], c = WALL[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), f = side(a, c, [-210, -255], y0), n = Math.max(1, Math.round(d / cell)), w = d / n
    k.wall([a, c], 0, '#6f6e68', { top: y0, thick: .5, cap: '#a5a297' })
    for (let j = 0; j < n; j++) { const col = Math.round((run + (j + .5) * w) / cell), low = Math.max(-rows * high, k.y(...f.at((j + .5) * w, -.8)) - y0 - .1)
      for (let r = 0; r < rows; r++) { if ((col + r) % 2) continue; const h = -.04 - (r + 1) * high; if (h < low - high) break
        // 두 줄이 글자 한 줄
        const m = col - start, letter = LETTERS[word[Math.floor(m / 7)]], u = m % 7, v = Math.floor((r - 2) / 1.7), red = m >= 0 && letter && u < 5 && v >= 0 && v < 7 && letter[v * 5 + u] === '1'
        f.box(k.b, j * w, (j + 1) * w, h, h + high, -.42, -.1, red ? '#8d4a40' : (col * 7 + r * 3) % 5 ? '#a5a298' : '#94918a') } }
    run += d }
}
/** 유리 온실: 뼈대가 촘촘한 박공 두 채, 앞의 유리 방과 화강석 계단. 영상과 항공사진으로 어림 */
function greenhouse(k: Kit) {
  const { b } = k, a: Point = [-154.4, -263.9], base = k.y(-156, -264), f = side(a, [-153.7, -272.6], [-170, -266], base), bar = '#c9cfce', glass = '#8cc0c4', G = '#7f8f90'
  // m은 북쪽으로, k는 서쪽으로
  const hall = (m0: number, m1: number, k0: number, k1: number, eave: number, peak: number) => { const mid = (m0 + m1) / 2, slope = (m: number) => eave + (peak - eave) * (1 - Math.abs(m - mid) / (m1 - mid)), P = (m: number, h: number, q: number): [number, number, number] => { const [x, z] = f.at(m, q); return [x, base + h, z] }
    f.box(b, m0, m1, -.8, .35, k0, k1, '#a9a79e'); f.prism(b, [[m0 + .06, .3], [m1 - .06, .3], [m1 - .06, eave], [mid, peak], [m0 + .06, eave]], k0 + .06, k1 - .06, glass)
    for (const q of [k0, k1]) { for (let i = 0; i <= 8; i++) { const m = m0 + (m1 - m0) * i / 8; f.box(b, m - .05, m + .05, .3, slope(m), q - .06, q + .06, bar) } for (const h of [1.2, 2.1, eave]) f.box(b, m0, m1, h - .04, h + .04, q - .06, q + .06, bar); for (const h of [eave + (peak - eave) * .33, eave + (peak - eave) * .66]) { const r = (m1 - mid) * (peak - h) / (peak - eave); f.box(b, mid - r, mid + r, h - .04, h + .04, q - .06, q + .06, bar) } for (const e of [m0, m1]) beam(k, P(e, eave, q), P(mid, peak, q), .16, bar) }
    const n = Math.round((k1 - k0) / 1.6); for (let i = 0; i <= n; i++) { const q = k0 + (k1 - k0) * i / n; for (const e of [m0, m1]) { beam(k, P(e, eave, q), P(mid, peak, q), .07, bar); f.box(b, e - .05, e + .05, .3, eave, q - .04, q + .04, bar) } }
    for (const e of [m0, m1]) { for (const h of [1.2, 2.1, eave]) f.box(b, e - .05, e + .05, h - .04, h + .04, k0, k1, bar); beam(k, P((e + mid) / 2, (eave + peak) / 2 + .03, k0), P((e + mid) / 2, (eave + peak) / 2 + .03, k1), .08, bar) } beam(k, P(mid, peak, k0), P(mid, peak, k1), .2, bar)
    k.blocks.push({ ring: f.quad(m0, m1, k0, k1), top: base + eave, bottom: base - 1 }) }
  hall(.4, 8.6, .2, 25.8, 3.3, 6.9); hall(-8.8, -.8, 1.2, 26, 3.1, 6.1); hall(-2.6, .6, -2.4, .2, 2.7, 3.7)
  // 유리 방의 문
  f.box(b, -2.1, -.1, .1, 2.35, -2.5, -2.36, '#dfe4e2'); for (const m of [-1.6, -.6]) f.box(b, m - .42, m + .42, .15, 2.2, -2.56, -2.44, '#4c5a60'); f.box(b, 5.6, 6.5, .4, 2, .1, .16, '#2f4470')
  // 앞 계단
  const [sx, sz] = f.at(-1.4, -6.6), low = k.y(sx, sz), n = Math.max(4, Math.ceil((base + .1 - low) / .17)), rise = (base + .1 - low) / n; k.platform(f.quad(-5.2, 2.2, -4, -2.3), base + .1, 'stone', '#a9a59b', 1.6); k.tiers(sx, sz, 7.4, n, 2.62 / n, rise, Math.atan2(-f.n[0], -f.n[1]), '#a19e95', .05, low)
  // 유리를 걷어 낸 남쪽 뼈대, 물통
  for (let q = 1; q < 25; q += 2.4) { const P = (m: number, h: number): [number, number, number] => { const [x, z] = f.at(m, q); return [x, base + h, z] }; beam(k, P(-13.4, 0), P(-13.4, 1.8), .08, bar); beam(k, P(-13.4, 1.8), P(-9, 2.6), .08, bar) } for (const [m, h] of [[-13.4, 1.8], [-11.2, 2.2]]) { const p = f.at(m, 1), q = f.at(m, 25); beam(k, [p[0], base + h, p[1]], [q[0], base + h, q[1]], .07, bar) }
  f.box(b, -13.6, -13.3, 0, .7, .6, 25.6, G); k.box(-150.8, -248.4, 2.8, 2.2, 2.4, '#5b8fb0', .1, 0, true); k.box(-181.6, -266, 2.4, 2.3, 2.6, '#b9c2bf', -.04, 0, true); k.box(-184.4, -256.6, 1.8, 2.2, 4, '#6d7a80', 0, 0, true)
}
function build(k: Kit) {
  blockWall(k); greenhouse(k)
  // 안채: 남북으로 긴 팔작지붕. 북쪽 끝은 높인 누마루
  { const h = body(k, -210.2, -249.6, Math.PI / 2, 13.4, 5.4, 2.7); roof(k, -210.2, -249.6, Math.PI / 2, 16.4, 8, h - .1, 2.2) } { const h = body(k, -210.2, -257, 0, 6.2, 4.4, 2.6, 1.9); roof(k, -210.2, -257, 0, 8.6, 6.6, h - .1, 1.9, true) }
  // 동쪽으로 붙은 낮은 채, 앞채, 서쪽 긴 채. 서쪽 채의 북쪽 끝은 트인 마루
  { const h = body(k, -203, -254.4, 0, 6, 4, 2.4); roof(k, -203, -254.4, 0, 7.4, 5.6, h - .1, 1.4) } k.box(-203, -249.6, 6.2, 2.6, 4, '#8f9a9b', 0, 0, true)
  { const h = body(k, -201.4, -240.6, 0, 7.6, 4, 2.4, .3); roof(k, -201.4, -240.6, 0, 9.2, 6, h - .1, 1.6) }
  { const h = body(k, -220.8, -243.4, Math.PI / 2, 9, 4.2, 2.5); roof(k, -220.8, -245.4, Math.PI / 2, 14.4, 6.2, h - .1, 1.9) } { body(k, -220.8, -250.2, Math.PI / 2, 4, 4.2, 2.5, .5, true) }
  // 옹벽 위 정자
  { const h = body(k, -220.6, -258, Math.PI / 2, 4.4, 4, 2.6, .5, true); roof(k, -220.6, -258, Math.PI / 2, 7, 6.2, h - .1, 1.8) }
  // 담으로 두른 ㄱ자 집
  { const yaw = -.434, u: Point = [Math.cos(yaw), -Math.sin(yaw)], v: Point = [Math.sin(yaw), Math.cos(yaw)], at = (a: number, d: number): Point => [-182.4 + u[0] * a + v[0] * d, -245.4 + u[1] * a + v[1] * d], N = at(6, 3.4), W = at(2.6, 8.6)
    { const h = body(k, ...N, yaw, 10.4, 4.2, 2.6); roof(k, ...N, yaw, 13, 6.6, h - .1, 1.9, true) } { const h = body(k, ...W, yaw + Math.PI / 2, 9.6, 4.2, 2.6); roof(k, ...W, yaw + Math.PI / 2, 12, 6.4, h - .1, 1.85, true) }
    for (const line of [[at(-.6, .4), at(-.8, 15.6)], [at(-.8, 15.6), at(6, 15.8)], [at(9, 15.9), at(15.4, 16)], [at(15.4, 16), at(15.6, .2)], [at(15.6, .2), at(-.6, .4)]]) tiled(k, line)
    // 솟은 문
    const g = at(7.5, 15.85), y = k.y(...g); for (const a of [6.1, 8.9]) { const p = at(a, 15.85); k.b.box(.26, 2.7, .26, p[0], y + 1.35, p[1], WOOD, yaw); k.solid(p[0], p[1], .3, .3, yaw, y + 3, y - 1) } roof(k, ...g, yaw, 4.2, 2.2, y + 2.6, .8) }
  // 텃밭: 두둑과 지지대, 그물 울타리
  for (let i = 0; i < 12; i++) { const x = -224 + i * 2.7; k.box(x, -268.4 - i * .22, 1.7, .2, 4.4 + i * .1, i % 3 ? '#8a7352' : '#74603f', .06); for (let j = 0; j < 4; j++) { const z = -266.9 - i * .22 - j * 1.1; if ((i * 5 + j) % 4) k.ball(x + (j % 2 ? .3 : -.3), k.y(x, z) + .32, z, .34, 1, .8, 1, 0, (i + j) % 2 ? '#5f8a43' : '#7a9c50'); if (i % 3 === 1) k.box(x, z, .05, 1.5, .05, '#c5cbc4') } }
  k.fence([[-226, -271.6], [-212, -275.4], [-196, -278.2]], 1.1, '#4d8f72', 2.2)
}
/** 한옥 담: 돌담 위에 기와 */
function tiled(k: Kit, [a, c]: Point[]) {
  k.wall([a, c], 1.5, '#a39c8d', { thick: .4 }); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 2)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0])
  for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, y = k.y(x, z) + 1.5; for (const s of [-1, 1]) k.b.add(new THREE.BoxGeometry(d / n + .02, .08, .5).rotateX(s * .5).translate(0, .1, s * .2).rotateY(yaw).translate(x, y, z), TILE); k.b.box(d / n + .02, .16, .18, x, y + .28, z, RIDGE, yaw) }
}
const row = (a: Point, c: Point, n: number, kind: Yard['trees'][number][2], s: number): Yard['trees'] => Array.from({ length: n }, (_, i) => [a[0] + (c[0] - a[0]) * i / (n - 1), a[1] + (c[1] - a[1]) * i / (n - 1), kind, s * (1 + Math.sin(i * 2.3) * .1)])

export const hanok: Partial<Yard> = {
  floors: [
    { ring: [[-262, -237], [-240, -235.6], [-213, -238], [-200, -236.4], [-187.6, -230.6], [-160, -215.6], [-143.4, -207], [-141.4, -202.6], [-146, -202.8], [-162, -210.8], [-189, -226.4], [-201, -232], [-213, -233.8], [-240, -231.4], [-262, -232]], look: 'tan' },
    { ring: [[-184.6, -279.6], [-153, -278], [-151.8, -262], [-150, -247.6], [-152.6, -247], [-154, -250.6], [-186.6, -252]], look: 'soil' },
    { ring: [[-227, -266.4], [-198, -266.4], [-191, -262], [-187.4, -262], [-187.4, -278], [-196, -278.6], [-212, -275.6], [-226.6, -271.6]], look: 'soil' },
    { ring: [[-228.8, -249], [-229, -258], [-224, -264], [-198, -264.2], [-193.4, -260], [-190, -249], [-186, -244], [-192, -235], [-228, -238.6]], look: 'grass' },
    { ring: [[-217, -260], [-206, -260], [-198, -252], [-196, -245], [-206, -243.6], [-206, -239], [-217, -239.6]], look: 'sand' }, { ring: [[-183, -245.4], [-168.4, -238.8], [-175.2, -224.8], [-189.4, -231.4]], look: 'sand' },
  ],
  clear: [[[-232, -266], [-227, -272], [-196, -279], [-150, -278], [-148, -262], [-149, -246], [-166, -246], [-166, -238], [-174, -222], [-191, -230], [-197, -235.6], [-230, -238]]],
  trees: [
    // 큰 찻길과 뒷길 사이 가로수, 벽돌길 가로수, 온실 앞 둥근 나무, 집 둘레
    ...row([-236, -280.6], [-198, -288.4], 6, 0, 1.15), ...row([-240, -231.4], [-204, -230.6], 6, 0, .8), ...row([-198, -228.4], [-146, -202.6], 9, 0, .75), [-215.6, -266.2, 4, .4], [-225.6, -241, 1, .8], [-194.6, -243, 1, .7], [-196.8, -251, 4, .8], [-226.4, -257, 4, .7], [-176.4, -229, 4, .8], [-153, -277.4, 5, .8],
  ],
  hedges: [{ line: [[-197, -263.6], [-213, -263.8]], size: .7, gap: .8 }, { line: [[-150.4, -274.6], [-149.8, -269.4]], size: 1.7, gap: 1.7 }, { line: [[-152.2, -275], [-151.8, -270]], size: 1.4, gap: 1.6 }],
  build,
}
