import * as THREE from 'three'
import type { Builder } from '../builder'
import type { Point } from '../campus'
import { SOFT } from '../ink'
import { crackle, laid } from '../paint'
import { slab } from '../works'
import type { Kit } from '../yards'
import { nearby } from './near'
import { side, type Side } from './side'

/** 명진당 아래층과 앞마당. 2020년대 탐방 영상 두 편, 2025년 가을 사진, 항공사진에서 기둥 간격과 자리를 땄다 */
const NE: Point = [137.8, -104.2], NW: Point = [102.6, -82], SW: Point = [131.6, -37.1], IN: Point = [134, -70]
const STONE = '#bdbdb6', CAP = '#dcddd8', BRICK = '#c4c0b6', BLACK = '#25292b', PALE = '#cfcdc4', PANEL = '#b9b8b1', IRON = '#2c2e2f'
/** 창 한 칸. 기둥은 두 칸마다 선다 */
export const BAY = 2.12
const north = side(NE, NW, IN), west = side(NW, SW, IN), N = north.long / 20, W = west.long / 25
/** 북쪽 가운데 네 칸은 두 층 높이로 파인 현관, 양옆은 한 층 높이의 처마 밑 길. 서쪽 첫 칸까지 이어진다 */
const P0 = N * 6, P1 = N * 14, OPEN = N * 2, BACK = 2.4, DEEP = 3.6, LOW = 2.9, HIGH = 6.5
/** 서쪽 문 가운데가 벽을 따라간 거리 */
export const DOOR = west.long - W * 5, GATE = west.at(DOOR, -3.83)
const CORE: Point[] = [north.at(0, .3), north.at(OPEN, .3), north.at(OPEN, BACK), north.at(P0, BACK), north.at(P0, DEEP), north.at(P1, DEEP), north.at(P1, BACK), west.at(BACK, BACK), west.at(W * 2, BACK), west.at(W * 2, .3)]
const LOGGIA: Point[] = [north.at(OPEN), north.at(OPEN, BACK), north.at(P0, BACK), north.at(P0, DEEP), north.at(P1, DEEP), north.at(P1, BACK), west.at(BACK, BACK), west.at(W * 2, BACK), west.at(W * 2), NW]
/** 셋째 칸 문 앞 들머리: 보도에서 한 단 올라 두 담 사이로 들어간다. 벽을 따라간 거리와 벽에서 나온 거리 */
const COURT = [8.3, 12.6, 3.7]
const TOWER = [west.long - 34.7, west.long - 20.3]

/** 검은 곡선 다리에 나무 살을 얹은 긴 의자 */
function seat(b: Builder, s: Side, m: number, k: number, y: number, long = 1.7) {
  for (const d of [-.17, -.06, .05, .16]) s.box(b, m - long / 2, m + long / 2, y + .42, y + .46, k + d - .045, k + d + .045, '#6b4a33')
  for (const h of [.56, .68, .8]) s.box(b, m - long / 2, m + long / 2, y + h, y + h + .09, k + .22, k + .26, '#6b4a33')
  for (const e of [-long / 2 + .12, long / 2 - .12]) { s.box(b, m + e - .03, m + e + .03, y, y + .42, k - .2, k - .14, IRON); s.box(b, m + e - .03, m + e + .03, y, y + .9, k + .24, k + .29, IRON); s.box(b, m + e - .03, m + e + .03, y + .37, y + .42, k - .2, k + .28, IRON); s.box(b, m + e - .03, m + e + .03, y + .6, y + .64, k - .18, k + .26, IRON) }
}

/** 북쪽과 서쪽 아래 두 층. low는 바닥, G는 위층이 시작되는 높이 */
export function myeongjinFront(o: { b: Builder; fine: Builder; group: THREE.Group; low: number; G: number; plinth: number; ring: Point[]; wall: (ring: Point[], from: number, to: number, only: (i: number) => boolean) => void; solids: { ring: Point[]; top: number; bottom?: number }[] }) {
  const { b, fine, group, low, G, solids } = o, tall = G - low, n = side(NE, NW, IN, low), w = side(NW, SW, IN, low), end = o.ring.slice(2)
  // 안벽과 위쪽 거친 벽돌벽
  o.wall([...CORE, ...end], low - 1, low + HIGH + .2, i => i < 9); const over = [n.at(0, .3), n.at(P0, .3), n.at(P0, DEEP), n.at(P1, DEEP), n.at(P1, .3), w.at(.3, .3), w.at(west.long, .3), ...end.slice(1)]
  o.wall(over, low + LOW, G, i => i < 2 || i === 3 || i === 4 || i === 5); o.wall([w.at(W * 2, .3), w.at(west.long, .3), ...end.slice(1), w.at(W * 2, 4)], low - 1, low + LOW, i => i === 0)
  // 바닥과 천장
  b.volume(LOGGIA, low - 1, low - .01, PALE); { const g = new THREE.ShapeGeometry(new THREE.Shape(LOGGIA.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, low + .005, 0); group.add(new THREE.Mesh(g, laid('granite'))) }
  n.box(b, OPEN, P0, LOW, LOW + .12, .05, BACK, CAP); n.box(b, P1, n.long, LOW, LOW + .12, .05, BACK, CAP); w.box(b, BACK, W * 2, LOW, LOW + .12, .05, BACK, CAP); n.box(b, P0, P1, HIGH, HIGH + .15, .05, DEEP, CAP); n.box(b, P0 - .1, P1 + .1, HIGH, tall - .3, 0, .3, BRICK)
  // 기둥: 골이 진 옅은 화강암, 흰 까치발 머리
  const pier = (s: Side, m: number, free: boolean, base = -.3) => {
    s.box(b, m - .45, m + .45, base, tall - 1, -.3, free ? .5 : .32, STONE); s.box(b, m - .55, m + .55, tall - 1, tall - .3, -.42, free ? .55 : .32, CAP); s.box(b, m - .5, m + .5, tall - 1.5, tall - 1, -.36, .3, '#d2d3cd')
    for (const e of [-.27, -.09, .09, .27]) s.box(fine, m + e - .025, m + e + .025, .1, tall - 1.5, -.312, -.29, '#a3a39d'); if (free) solids.push({ ring: s.quad(m - .45, m + .45, -.3, .5), top: low + LOW })
  }
  for (let i = 0; i <= 10; i++) { const m = Math.max(.45, Math.min(n.long - .45, i * N * 2)); pier(n, m, i > 0) }
  const posts = [.45, 2, 4, 6, 8, 17, 19, 21, 23, 25].map(i => i < 1 ? i : Math.min(w.long - .45, i * W)); posts.forEach((m, i) => { if (m < TOWER[0] || m > TOWER[1]) pier(w, m, i === 1) })
  /** 검은 틀 통유리. 문은 두 짝에 하나 */
  const glazing = (s: Side, m0: number, m1: number, k: number, door = false) => { const c = Math.max(1, Math.round((m1 - m0) / 1.05)); s.window(b, (m0 + m1) / 2, .08, m1 - m0 - .16, LOW - .2, { k, frame: BLACK, glass: '#34454a', split: Array.from({ length: c - 1 }, (_, i) => (i + 1) / c), rows: [.8] }); if (door) for (const e of [-.12, .12]) s.box(fine, (m0 + m1) / 2 + e - .02, (m0 + m1) / 2 + e + .02, .8, 1.5, k - .17, k - .13, '#d5d9d9') }
  for (const [a, c] of [[OPEN, P0], [P1, n.long - BACK]] as const) { const t = Math.max(1, Math.round((c - a) / (N * 2))); for (let i = 0; i < t; i++) glazing(n, a + (c - a) * i / t, a + (c - a) * (i + 1) / t, BACK - .06) } glazing(w, BACK, W * 2, BACK - .06)
  // 둘째 칸은 박물관 현수막, 셋째 칸은 한 짝이 열린 유리문
  for (const i of [1, 3]) glazing(w, i * W * 2 + .45, (i + 1) * W * 2 - .45, .24)
  { const a = W * 4 + .45, c = W * 6 - .45, d = a + 1.15, e = d + 1.1, sash = '#cfd4d4', k = .24; w.box(b, a, c, .05, LOW - .02, k, k + .06, '#1d2326'); w.box(b, d + .04, e - .04, .1, 2.1, k - .02, k, '#39403f'); for (const h of [1.62, 1.86]) w.box(fine, d + .2, e - .2, h, h + .05, k - .05, k - .02, '#f6f3e4'); w.box(fine, d + .04, e - .04, .1, .3, k - .05, k - .02, '#8f8c84'); const pane = (m0: number, m1: number, h0: number, h1: number, tone = '#5d7278') => w.window(b, (m0 + m1) / 2, h0, m1 - m0 - .1, h1 - h0, { k, frame: sash, glass: tone, edge: .05 })
    pane(a, d, .12, 2.12); pane(e, c, .12, 2.12); pane(a, d, 2.22, LOW - .08); pane(d, e, 2.22, LOW - .08); pane(e, c, 2.22, LOW - .08); w.box(b, d, e, .02, .07, k - .1, k + .1, '#9fa3a2')
    // 밖으로 연 문짝, 손잡이, 붙임종이
    w.box(b, e - .05, e - .01, .1, 2.12, k - 1.05, k, 'glass#8fa3a6'); for (const [h0, h1, k0, k1] of [[.08, .18, k - 1.08, k], [2.06, 2.14, k - 1.08, k], [.08, 2.14, k - 1.1, k - 1.04], [.08, 2.14, k - .06, k]] as const) w.box(b, e - .06, e, h0, h1, k0, k1, sash); w.box(fine, e - .1, e + .04, .85, 1.4, k - .96, k - .92, '#e3e6e6'); for (const [m, h, tone] of [[a + .4, 1.4, '#eef0ee'], [a + .8, 1.45, '#cf4336'], [e + .45, 1.4, '#e8e4d8']] as const) w.box(fine, m - .13, m + .13, h, h + .3, k - .1, k - .075, tone) }
  // 가운데 현관: 어두운 유리문 네 칸, 위는 잿빛 완자무늬 살
  for (let i = 0; i < 4; i++) glazing(n, P0 + i * N * 2, P0 + (i + 1) * N * 2, DEEP - .06, i === 1 || i === 2)
  n.box(b, P0, P1, LOW, HIGH, DEEP - .1, DEEP, '#5b6062'); for (const m of [P0, P1]) n.box(b, m - .06, m + .06, 0, HIGH, .3, DEEP, '#6d7173')
  { const u = N, bar = '#a9adab', k0 = DEEP - .2, k1 = DEEP - .09, line = (m0: number, m1: number, h0: number, h1: number) => n.box(fine, m0, m1, h0, h1, k0, k1, bar)
    for (let i = 0; i <= 8; i++) line(P0 + i * u - .05, P0 + i * u + .05, LOW, HIGH); for (let j = 0; j <= 3; j++) line(P0, P1, LOW + j * 1.2 - .04, LOW + j * 1.2 + .04)
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const m = P0 + i * u, h = LOW + j * 1.2, a = u * .25, c = .3; line(m + a, m + a + .06, h, h + 1.2 - c); line(m + u - a - .06, m + u - a, h + c, h + 1.2); line(m + a, m + u - a, h + .57, h + .63); line(m, m + a, h + c, h + c + .06); line(m + u - a, m + u, h + 1.2 - c - .06, h + 1.2 - c) } }
  // 벽돌벽의 작은 창. 모서리 칸은 북쪽이 막혔고 서쪽만 창이 있다
  const hole = (s: Side, m: number, h: number, wide = .95, high = 1.5, k = .27) => { s.window(b, m, h, wide, high, { k, frame: '#3a3431', glass: '#4c5a5e', rows: [.5] }); s.box(fine, m - wide / 2 - .12, m + wide / 2 + .12, h - .16, h - .06, k - .12, k, '#dcdbd4') }
  for (let i = 2; i < 18; i++) if (i < 6 || i > 13) hole(n, (i + .5) * N, 4.35); for (const h of [1.05, 4.35]) hole(n, N + .2, h)
  for (let i = 0; i < 8; i++) hole(w, (i + .5) * W + (i ? 0 : .25), 4.35)
  for (let i = 17; i < 25; i++) { if (i > 22) continue; hole(w, (i + .5) * W, 4.85); if (i !== 19 && i !== 20) hole(w, (i + .5) * W, 1.25, .95, 1.7) }
  // 마당 쪽 흰 밑벽은 계단탑부터 남쪽으로
  w.box(b, TOWER[0], w.long, -2, o.plinth, -.05, .34, '#e2e0d9'); for (const i of [17, 19, 21, 23]) w.box(b, i * W - .6, i * W + .6, -2, o.plinth, -.4, .1, '#e2e0d9'); w.box(b, w.long - 1.2, w.long, -2, o.plinth, -.4, .1, '#e2e0d9')
  // 유리에 붙은 벽보, 유리 앞 긴 의자
  for (const [m, h, wide, high, tone] of [[P1 + 1.2, 1.3, .6, .85, '#e8e4d8'], [P1 + 2, 1.35, .5, .7, '#d8b24a'], [P1 + 5.1, 1.2, .6, .85, '#dfe7ec'], [P1 + 6, 1.4, .42, .6, '#c5503f'], [P0 - 2.2, 1.3, .6, .85, '#e8e4d8']] as const) n.box(fine, m - wide / 2, m + wide / 2, h, h + high, BACK - .22, BACK - .2, tone)
  for (const m of [P1 + 2, P1 + 6.2, P1 + 9.4, P0 - 2, P0 - 6]) { seat(fine, n, m, BACK - .62, 0); solids.push({ ring: n.quad(m - .85, m + .85, BACK - .85, BACK - .3), top: low + .45 }) }
  // 서쪽 문: 스테인리스 틀 유리문, 검은 까치발에 얹은 얇고 평평한 처마
  { const f = o.plinth, k = .55; w.box(b, DOOR - 1.75, DOOR + 1.75, f - .1, f + 2.95, -.05, .32, '#a9a69d'); w.box(b, DOOR - 1.6, DOOR + 1.6, f, f + 2.75, -.07, .3, '#1f2527'); w.window(b, DOOR, f + .04, 3, 2.6, { k: k - .6, frame: '#b9bfc0', glass: '#4d6066', split: [.2, .5, .8], rows: [.8], edge: .07 })
    for (const e of [-.14, .14]) w.box(fine, DOOR + e - .02, DOOR + e + .02, f + .8, f + 1.6, -.26, -.2, '#e3e6e6'); for (const [e, h, tone] of [[-1.15, 1.45, '#e9ecec'], [-1.15, 1.1, '#cf4336'], [1.15, 1.45, '#3d8b52']] as const) w.box(fine, DOOR + e - .13, DOOR + e + .13, f + h, f + h + .26, -.17, -.155, tone)
    w.box(b, DOOR - 2.1, DOOR + 2.1, f + 3.12, f + 3.18, -1.7, .1, '#8f999b'); w.box(b, DOOR - 2.1, DOOR + 2.1, f + 3.06, f + 3.2, -1.76, -1.68, '#4a4f51')
    for (const e of [-1.9, -.65, .65, 1.9]) { w.box(b, DOOR + e - .03, DOOR + e + .03, f + 3.05, f + 3.12, -1.7, .1, BLACK); const [x, z] = w.at(DOOR + e, -.72), g = new THREE.BoxGeometry(.05, .05, 1.75); g.rotateX(-.42).rotateY(w.yaw).translate(x, low + f + 3.42, z); b.add(g, BLACK) } }
  solids.push({ ring: [...CORE, ...end], top: G }, { ring: LOGGIA, top: low, bottom: low - 3 }, { ring: LOGGIA, top: G, bottom: low + LOW })
}

/** 구멍 뚫린 쇠 탁자와 팔걸이 의자 넷 */
function cafe(b: Builder, y: (x: number, z: number) => number, x: number, z: number, turn: number) {
  const g = y(x, z), mesh = '#77716a', leg = '#a3a5a2'; b.add(new THREE.CylinderGeometry(.55, .55, .035, 16).translate(x, g + .73, z), mesh); b.add(new THREE.CylinderGeometry(.04, .04, .7, 6).translate(x, g + .36, z), leg); for (let i = 0; i < 2; i++) b.box(.8, .04, .06, x, g + .03, z, leg, turn + i * Math.PI / 2)
  for (let i = 0; i < 4; i++) { const a = turn + .4 + i * Math.PI / 2 + Math.sin(x * 3 + i) * .16, s = Math.sin(a), c = Math.cos(a), r = .95 + Math.sin(z * 2 + i * 2) * .1, at = (p: number, q: number): Point => [x + s * (r + q) + c * p, z + c * (r + q) - s * p], put = (p: number, q: number, w: number, h: number, d: number, up: number, tone: string) => { const [px, pz] = at(p, q); b.box(w, h, d, px, g + up, pz, tone, a) }
    put(0, 0, .48, .035, .46, .43, mesh); put(0, .23, .46, .42, .035, .7, mesh); for (const p of [-.25, .25]) { put(p, 0, .035, .035, .46, .64, leg); put(p, -.21, .03, .64, .03, .32, leg); put(p, .22, .03, .9, .03, .45, leg) } }
}
/** 세워 둔 오토바이. 앞은 yaw 방향 */
function bike(b: Builder, y: number, x: number, z: number, yaw: number, tone: string) {
  const s = Math.sin(yaw), c = Math.cos(yaw), put = (q: number, h: number, w: number, high: number, d: number, t: string) => b.box(w, high, d, x + s * q, y + h, z + c * q, t, yaw)
  for (const q of [-.62, .62]) b.add(new THREE.TorusGeometry(.24, .065, 6, 12).rotateY(yaw + Math.PI / 2).translate(x + s * q, y + .3, z + c * q), '#1d1f20')
  put(0, .36, .3, .12, .8, tone); put(-.38, .6, .34, .36, .72, tone); put(-.34, .81, .3, .1, .78, '#232425'); put(.42, .66, .4, .62, .1, tone); put(.5, 1, .22, .2, .2, tone); put(.46, 1.08, .66, .04, .05, '#232425'); if (tone !== '#2f3d57') put(-.82, 1, .4, .34, .36, '#33373a')
}
/** 희고 푸른 잔돌을 둔덕지게 쌓은 화단 가장자리. 잔돌 뒤(동쪽)로 풀이 자란다. a에서 c로 w는 잔돌 폭 */
function pebbles(k: Kit, fine: Builder, a: Point, c: Point, w: number) {
  const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [u[1], -u[0]], at = (m: number, e: number): Point => [a[0] + u[0] * m + n[0] * e, a[1] + u[1] * m + n[1] * e]
  const S = 256, canvas = document.createElement('canvas'); canvas.width = canvas.height = S; const g = canvas.getContext('2d', SOFT)!; g.fillStyle = '#98a1a8'; g.fillRect(0, 0, S, S); let seed = 41; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < 620; i++) { const x = random() * S, y = random() * S, r = 5 + random() * 5, t = random() * 3, tone = ['#f4f5f2', '#eef0ee', '#e6eaeb', '#fbfbf8', '#f6f6f3', '#c3d3df', '#eef1f1', '#8fabc4', '#5f7f9f'][Math.floor(random() * 9)]; for (const X of [-S, 0, S]) for (const Y of [-S, 0, S]) { g.fillStyle = '#5c666f66'; g.beginPath(); g.ellipse(x + X + 1, y + Y + 1.5, r, r * .72, t, 0, 7); g.fill(); g.fillStyle = tone; g.beginPath(); g.ellipse(x + X, y + Y, r, r * .7, t, 0, 7); g.fill() } }
  const map = new THREE.CanvasTexture(canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const pos: number[] = [], uv: number[] = [], index: number[] = [], side = 8, rows = Math.ceil(d / .5)
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= side; j++) { const m = d * i / rows, f = j / side, end = Math.min(1, Math.min(m, d - m) / .35 + .15), [x, z] = at(m, (f - .5) * w), h = Math.sin(f * Math.PI) ** .7 * .27 * end * (1 + .12 * Math.sin(m * 5 + j)); pos.push(x, k.y(x, z) + h - (j % side ? 0 : .05), z); uv.push(m / 1.1, f * w * 1.25 / 1.1); if (i < rows && j < side) { const o = i * (side + 1) + j; index.push(o, o + 1, o + side + 1, o + 1, o + side + 2, o + side + 1) } }
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shape.setIndex(index); shape.computeVertexNormals(); const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map, roughness: .8, side: THREE.DoubleSide })); mesh.receiveShadow = true; k.out.push(mesh)
  for (let i = 0; i < d * 5; i++) { const m = random() * d, e = (random() - .5) * w * .94, [x, z] = at(m, e); fine.box(.09, .06, .07, x, k.y(x, z) + Math.sin((e / w + .5) * Math.PI) ** .7 * .27 + .01, z, ['#f6f7f4', '#a9c0d3', '#e8ecec', '#6687a8'][i % 4], i) }
  // 풀포기: 가는 잎
  for (let i = 0; i < d * 7; i++) { const m = random() * d, e = w / 2 + .06 + random() * .55, [x, z] = at(m, e), y = k.y(x, z), h = .2 + random() * .26; for (let j = 0; j < 3; j++) { const t = i * 2.4 + j * 2.1; fine.add(new THREE.ConeGeometry(.05, h, 3, 1, true).rotateZ(-.32).rotateY(-t).translate(x + Math.cos(t) * .06, y + h * .46, z + Math.sin(t) * .06), ['#6f9142', '#84a552', '#5d7f38'][(i + j) % 3]) } }
}
/** 나무껍질 무늬 둥근 휴지통. 은빛 봉투가 테두리로 나온다 */
function barkBin(k: Kit, fine: Builder, x: number, z: number) {
  const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.36, .34, .85, 12).translate(x, y + .42, z), '#6a5644'); k.b.add(new THREE.CylinderGeometry(.37, .38, .1, 12).translate(x, y + .86, z), '#c9ced0'); k.b.add(new THREE.CylinderGeometry(.3, .3, .02, 12).translate(x, y + .915, z), '#2b2c2d')
  for (let i = 0; i < 14; i++) fine.box(.04, .7, .03, x + Math.sin(i * .449) * .36, y + .42, z + Math.cos(i * .449) * .36, i % 2 ? '#54432f' : '#7d6853', i * .449); k.solid(x, z, .62, .62, 0, y + .9, y - .5)
}

/** 마당의 탁자 자리는 항공사진에서 땄다 */
const TABLES: [number, number, number][] = [[91, -61.2, 0], [95.6, -62.6, .7], [93.2, -58.8, 1.4], [94.9, -56, .3], [97.4, -53.4, 1], [101.2, -50.3, .5], [102.7, -47.2, 1.2], [104.3, -44.6, .2], [106, -42, .9], [107, -39.2, .4], [104, -66.4, 1.1], [109, -57, .6], [112.6, -47.4, .1], [113, -29.8, .6], [115.8, -26.8, 0], [116.6, -23.6, 1], [119.6, -23.4, .4], [124.6, -34.6, .8], [125.6, -28.4, .2]]
/** 명진당 둘레와 볕 마당에 놓인 것들 */
export function myeongjinYard(k: Kit, low: number) {
  const group = new THREE.Group(), { fine, close } = nearby(group, [110, -62], low + 2, 150)
  for (const [x, z, t] of TABLES) { cafe(fine, k.y, x, z, t); k.solid(x, z, 1, 1, 0, k.y(x, z) + .75, k.y(x, z) - .5) }
  pebbles(k, fine, [98.3, -62], [107.4, -47.9], .85); pebbles(k, fine, [116.7, -31.8], [121.1, -25.4], .85)
  // 처마 밑 둘째 칸 벽에 건 박물관 현수막
  { const [x, z] = west.at(W * 3, .06); k.banner('museum', x, z, W * 2 - 1.3, 1.7, 2.12, Math.atan2(-west.n[0], -west.n[1]), { base: low, back: 0, sag: .03 }) }
  // 맷돌 같은 큰 돌 화분, 5공학관 쪽 다리 달린 돌 그릇
  k.box(109.4, -31.6, 1.9, .18, 1.6, '#9b978c', .5, 0, true); { const y = k.y(109.4, -31.6); k.b.add(new THREE.CylinderGeometry(.74, .6, .6, 16).translate(109.4, y + .48, -31.6), '#aaa79c'); k.b.add(new THREE.CylinderGeometry(.58, .58, .03, 16).translate(109.4, y + .78, -31.6), '#5f5c53'); k.solid(109.4, -31.6, 1.3, 1.3, .5, y + .78, y - .5) }
  { const [x, z] = [89.4, -64.2], y = k.y(x, z); for (let i = 0; i < 3; i++) k.b.box(.18, .4, .18, x + Math.sin(i * 2.1) * .34, y + .2, z + Math.cos(i * 2.1) * .34, '#8f8b80', i * 2.1); k.b.add(new THREE.CylinderGeometry(.62, .42, .42, 14).translate(x, y + .6, z), '#a5a196'); k.b.add(new THREE.CylinderGeometry(.5, .5, .02, 14).translate(x, y + .815, z), '#5b5a50'); k.solid(x, z, 1, 1, 0, y + .8, y - .5) }
  barkBin(k, fine, 91.2, -69.9); barkBin(k, fine, 121.4, -20)
  // 서쪽 길가 나무 옆의 파란 플라스틱 통: 흰 봉투가 테두리로 나온다
  { const [x, z] = [95.6, -55], y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.33, .27, .78, 14).translate(x, y + .39, z), '#3f8fd0'); k.b.add(new THREE.CylinderGeometry(.35, .35, .09, 14).translate(x, y + .77, z), '#dbe5ec'); k.b.add(new THREE.CylinderGeometry(.29, .29, .02, 14).translate(x, y + .82, z), '#31404c'); k.solid(x, z, .55, .55, 0, y + .8, y - .5) }
  // 테라스 계단 옆 잔디의 넓적한 돌
  for (const [x, z, r] of [[109, -101.6, .8], [107.7, -100.9, .6], [110.2, -102.6, .5]] as const) k.rock(x, z, r, '#8e918f')
  // 북서쪽 모퉁이: 판을 댄 낮은 담이 모퉁이 기둥 옆에서 갈라져, 한 줄은 찻길 쪽으로, 한 줄은 벽을 따라간다. 셋째 칸 앞에서 두 담 사이가 트여 문으로 들어간다
  const w = side(NW, SW, IN, 0), top = low + .95, [c0, c1, out] = COURT, screen = (a: Point, c: Point) => { k.lean(a, c, .28, top, top, PANEL, undefined, { cap: PALE, from: low - 1 }); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let m = .45; m < d - .1; m += .45) fine.box(.025, .86, .3, a[0] + (c[0] - a[0]) * m / d, top - .5, a[1] + (c[1] - a[1]) * m / d, '#8f8e88', t) }
  screen(w.at(1.1, -1.5), w.at(1.7, -3.8)); screen(w.at(1.1, -1.5), w.at(c0 - .14, -2.2)); screen(w.at(c0 - .14, -2.2), w.at(c0 - .14, -out)); screen(w.at(c1 + .14, .1), w.at(c1 + .14, -out + .1))
  k.platform([w.at(.95, .4), w.at(1.2, -1.45), w.at(c0, -2.1), w.at(c0, .4)], low + .05, 'granite', PALE, 1); k.platform([w.at(c0, .4), w.at(c0, -out), w.at(c1, -out), w.at(c1, .4)], low + .13, 'granite', '#a7a59d', 1)
  // 담 아래 환기 살창, 넷째 칸의 실외기와 흰 물받이
  { const [x, z] = w.at(5.4, -2.12), t = w.yaw - .1; k.b.box(1.7, .42, .06, x, low + .22, z, '#3c4042', t); for (let i = 0; i < 6; i++) { const [px, pz] = w.at(4.7 + i * .28, -2.16 - i * .02); fine.box(.05, .42, .05, px, low + .22, pz, '#7b7e7c', t) } }
  { const [x, z] = w.at(15, -.12); k.b.box(.85, .62, .34, x, low + .95, z, '#d5d4cc', w.yaw); const [fx, fz] = w.at(14.86, -.3); k.b.add(new THREE.CylinderGeometry(.23, .23, .03, 14).rotateX(Math.PI / 2).rotateY(w.yaw).translate(fx, low + .95, fz), '#6d706e'); const [px, pz] = w.at(17.75, -.05); k.b.add(new THREE.CylinderGeometry(.06, .06, 5.6, 8).translate(px, low + 2.8, pz), '#e4e4de') }
  { const [x, z] = w.at(6.2, -3.05), y = k.y(x, z), t = Math.PI / 2 + w.yaw + .5; k.b.box(.62, 2.3, .2, x, y + 1.15, z, '#eceff0', t); k.b.box(.5, 1.5, .24, x, y + .95, z, '#3f8cc9', t); for (let i = 0; i < 5; i++) fine.box(.34 - i % 3 * .05, .05, .26, x, y + (i < 2 ? 2.08 - i * .15 : 1.45 - (i - 2) * .2), z, i < 2 ? '#2c5f97' : '#e6eef4', t); k.solid(x, z, .62, .24, t, y + 2.2, y - 1) }
  // 서쪽 문 옆: 왼쪽 둥근 떨기, 오른쪽 긴 돌 그릇과 오토바이
  for (const [m, o, s] of [[39.6, 1.7, .62], [38.2, 1.5, .55], [36.9, 1.8, .6], [20.4, 1.7, .6], [21.9, 1.5, .66], [23.3, 1.7, .56]] as const) { const p = w.at(m, -o); k.grow(p[0], k.y(...p), p[1], 4, s) }
  { const p = w.at(46.2, -1.7), y = k.y(...p); k.b.box(1.5, .5, .62, p[0], y + .25, p[1], '#a29e92', w.yaw); k.b.box(1.26, .02, .4, p[0], y + .505, p[1], '#5d5b52', w.yaw); k.solid(...p, 1.5, .62, w.yaw, y + .5, y - .5) }
  const tones = ['#2b2d2f', '#c8cccd', '#9b2f2a', '#2f3d57', '#e3e4e0', '#3a3d3f'], park = (p: Point, yaw: number, i: number) => { bike(fine, k.y(...p), p[0], p[1], yaw, tones[i % tones.length]); k.solid(p[0], p[1], .5, 1.6, yaw, k.y(...p) + .9, k.y(...p) - .5) }
  for (let i = 0; i < 3; i++) park(w.at(48.4 + i * 1.05, -2.1), w.yaw + .12 * i, i);
  // 찻길 북쪽 오토바이 칸
  for (const [i, tone] of [[0, 1], [1, 0], [3, 2], [4, 5], [6, 3], [7, 4]] as const) { park([86.9 + i * .86, -99.9 + i * 1.3], .98, tone) }
  // 북서쪽 돌바닥: 찻길 쪽에 주황·검정 띠를 두른 쇠 말뚝 넷과 바닥의 주차 금지 딱지
  for (let i = 0; i < 4; i++) { const x = 98 + i * .98, z = -82.9 + i * 1.44, y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.055, .055, .8, 8).translate(x, y + .4, z), '#aeb4b6'); for (const [h, c] of [[.62, '#e77a27'], [.5, '#26282a'], [.38, '#e77a27']] as const) k.b.add(new THREE.CylinderGeometry(.06, .06, .1, 8).translate(x, y + h, z), c); k.solid(x, z, .2, .2, 0, y + .8, y - .5) }
  // 쇠 말뚝 안쪽 바닥의 주차 금지 딱지
  for (const [x, z] of [[97.6, -86.6], [99.6, -84.8], [101, -82.6]] as const) { const at = (a: number, d: number, up: number): [number, number, number] => { const p: Point = [x + a * .56 - d * .83, z + a * .83 + d * .56]; return [p[0], k.y(...p) + up, p[1]] }; for (const [a, d, up, tone] of [[.36, .24, .012, '#eceae4'], [.2, .05, .018, '#d9652f']] as const) k.face([at(-a, -d, up), at(-a, d, up), at(a, d, up), at(a, -d, up)], tone) }
  // 서쪽 문으로 가는 길: 모양이 제각각인 판돌
  { const Q: Point[] = [[103.8, -34.4], [119.4, -45.5], [122.6, -41.2], [106.8, -30.3]], nx = 20, nz = 5, at = (i: number, j: number): Point => { const u = i / nx, v = j / nz, p = (c: 0 | 1) => (Q[0][c] * (1 - u) + Q[1][c] * u) * (1 - v) + (Q[3][c] * (1 - u) + Q[2][c] * u) * v; return [p(0), p(1)] }, pos: number[] = [], uv: number[] = [], index: number[] = []
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, z] = at(i, j); pos.push(x, k.y(x, z) + .035, z); uv.push(x / 5, z / 5); if (i < nx && j < nz) { const o = j * (nx + 1) + i; index.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals()
    const map = new THREE.CanvasTexture(crackle(['#cfc7b6', '#d9d2c3', '#c3bcad', '#d3ccc0'], '#a09684', 7, 2.4)); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .95 })); mesh.receiveShadow = true; k.out.push(mesh) }
  close(); k.out.push(group)
}

/** 공원 쪽 돌난간. a에서 c로, 틈(gap)은 계단 자리 */
export function balustrade(k: Kit, a: Point, c: Point, low: number, parapet: number, gap: [number, number]) {
  const s = side(a, c, IN, low), group = new THREE.Group(), { fine, close } = nearby(group, s.at(s.long / 2), low), run = (m0: number, m1: number) => { const n = Math.max(1, Math.round((m1 - m0) / 2.2)), d = (m1 - m0) / n; s.box(k.b, m0, m1, -.02, .16, -.13, .13, PALE); s.box(k.b, m0, m1, .8, .94, -.15, .15, '#dbd9d0'); for (let i = 0; i <= n; i++) s.box(k.b, m0 + i * d - .16, m0 + i * d + .16, 0, 1.02, -.17, .17, PALE); for (let i = 0; i < n; i++) for (let j = 1; j < 5; j++) s.box(fine, m0 + (i + j / 5) * d - .07, m0 + (i + j / 5) * d + .07, .1, .82, -.07, .07, '#d3d1c8'); const [x, z] = s.at((m0 + m1) / 2); k.solid(x, z, m1 - m0, .3, s.yaw, low + 1.2, low - 1) }
  s.box(k.b, 0, parapet, -1.4, .95, -.2, .2, PANEL); s.box(k.b, -.06, parapet + .06, .95, 1.06, -.28, .28, '#c9c8c1'); { const [x, z] = s.at(parapet / 2); k.solid(x, z, parapet, .34, s.yaw, low + 1.2, low - 1.4) }
  run(parapet + .1, gap[0]); run(gap[1], s.long); close(); k.out.push(group)
  // 잔디에서 테라스로 오르는 작은 돌계단과 옅은 손잡이
  const m = (gap[0] + gap[1]) / 2, w = gap[1] - gap[0] - .4, foot = s.at(m, -2.7), g = k.y(...foot), n = Math.max(3, Math.ceil((low - g) / .17)), step = 2.55 / n, yaw = Math.atan2(-s.n[0], -s.n[1]), start = s.at(m, -.15 - 2.55); k.tiers(start[0], start[1], w, n, step, (low - g) / n, yaw, '#bcb9ae', .15, g)
  for (const e of [m - w / 2 + .06, m + w / 2 - .06]) { for (const [q, h] of [[-2.55, g - low], [-1.35, (g - low) / 2], [-.15, 0]]) s.box(k.b, e - .03, e + .03, h, h + .95, q - .03, q + .03, '#dfe1de'); const [x0, z0] = s.at(e, -2.55), [x1, z1] = s.at(e, -.15); k.b.add(slab([x0, z0], [x1, z1], .06, [g + .92, low + .92], [g + .98, low + .98]), '#dfe1de') }
}
