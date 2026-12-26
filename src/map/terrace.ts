import { SOFT } from './ink'
import * as THREE from 'three'
import { fresh } from './pictures'
import type { Builder } from './builder'
import type { Point } from './campus'
import type { Deck, Solid } from './buildings'
import { inRing } from './geo'
import { formwork } from './nature/form'
import { slab } from './works'

/**
 * 종합관 앞: 광장 → 화단 두 단 → 가운데 산책로 → 화단 세 단이나 앉는 단, 구령대 → 자갈 도랑 → 흙길.
 * 자리는 항공사진(20cm 안팎), 생김새는 2023~2025년 산책 영상 네 편. 단마다의 높이는 영상에서 본 비율이라 어림.
 */
/** 광장 끝 난간벽의 선. 나머지는 여기서 남쪽으로 잰 거리 */
const edge = (x: number) => 307.2 - .0525 * (x + 360), P = (x: number, o: number): Point => [x, edge(x) + o]
type Low = 'bed' | 'seat' | 'stage'
/** 계단 사이 칸. 위 화단의 양 끝, 아래쪽의 양 끝과 쓰임 */
const BAYS: [number, number, number, number, Low][] = [[-361.3, -348.1, -361.3, -347.8, 'bed'], [-345.7, -342.7, -345.3, -342.3, 'bed'], [-340.2, -329.6, -339.9, -329.2, 'seat'], [-327, -319, -327, -318.4, 'stage'], [-316.6, -306, -316.4, -305.9, 'seat'], [-303.7, -300.7, -303.2, -300.2, 'bed']]
/** 계단 줄. 위쪽과 아래쪽의 양 끝, 도랑 위 판이 흰지 */
const CLIMBS: [number, number, number, number, boolean][] = [[-348.1, -345.7, -347.8, -345.3, false], [-342.7, -340.2, -342.3, -339.9, true], [-329.6, -327, -329.2, -327, false], [-319, -316.6, -318.4, -316.4, false], [-306, -303.7, -305.9, -303.2, true], [-300.7, -298.2, -300.2, -297.7, false]]
/** 동쪽 끝은 모서리를 두 번 꺾어 계단 옆으로 감는다. 안쪽 선부터 */
const END: Record<'top' | 'five' | 'north' | 'south' | 'three' | 'two' | 'kerb', Point[]> = {
  top: [P(-298.2, 0), [-293.6, 303.8], [-292.6, 302.6], [-292.6, 300.7]], five: [P(-298.24, 1.85), [-292.3, 305.5], [-290.9, 303.9], [-290.9, 300.7]],
  north: [P(-298.24, 3.5), [-291.6, 307], [-289.2, 304.3], [-289.2, 300.7]], south: [P(-297.8, 5.3), [-290.4, 308.7], [-287.4, 305.2], [-287.4, 300.7]],
  three: [P(-297.7, 6.35), [-289.9, 309.9], [-286.1, 305.6], [-286.1, 300.7]], two: [P(-297.7, 7.55), [-289.4, 311.1], [-285, 306], [-285, 300.7]], kerb: [P(-297.7, 8.9), [-288.9, 312.3], [-284, 306.5], [-284, 300.7]],
}
const mix = (a: Point[], c: Point[], t: number) => a.map((p, i): Point => [p[0] + (c[i][0] - p[0]) * t, p[1] + (c[i][1] - p[1]) * t])
const row = (x0: number, x1: number, o: number) => [P(x0, o), P(x1, o)]
/** 화단마다 벽 쪽(남)과 뒤쪽 선 */
const UPPER: [Point[], Point[]][] = [...BAYS.flatMap(([x0, x1]): [Point[], Point[]][] => [[row(x0, x1, 3.6), row(x0, x1, 2.05)], [row(x0, x1, 1.85), row(x0, x1, .25)]]), [END.north, mix(END.five, END.north, .1)], [END.five, mix(END.top, END.five, .14)]]
const LOWER: [Point[], Point[]][] = [...BAYS.filter(b => b[4] === 'bed').flatMap(([, , x0, x1]): [Point[], Point[]][] => [[row(x0, x1, 8.9), row(x0, x1, 7.7)], [row(x0, x1, 7.7), row(x0, x1, 6.55)], [row(x0, x1, 6.55), row(x0, x1, 5.3)]]), [END.kerb, END.two], [END.two, END.three], [END.three, END.south]]
const inset = (line: Point[], d: number): Point[] => { const [a, c] = [line[0], line[line.length - 1]], u = line[1], v = line[line.length - 2], cut = (p: Point, q: Point): Point => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l] }; return [cut(a, u), ...line.slice(1, -1), cut(c, v)] }
/** 옆으로 퍼지는 향나무. 높이는 심을 때 단 위로 잡힌다 */
export const TERRACE_HEDGES = [...UPPER.flatMap(([s, n]) => [.3, .56, .82].map(t => ({ line: inset(mix(s, n, t), .35), size: .25, gap: .4 }))), ...LOWER.flatMap(([s, n]) => [.4, .74].map(t => ({ line: inset(mix(s, n, t), .35), size: .25, gap: .4 })))]
/** 위 두 화단의 어린나무 */
export const TERRACE_TREES: [number, number, 8, number][] = UPPER.flatMap(([s, n], k) => { const out: [number, number, 8, number][] = [], gap = k % 2 ? 2.5 : 3.3, line = inset(mix(s, n, .6), .9); for (let i = 1, left = k % 2 ? .5 : 1.3; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (; left < d; left += gap) out.push([a[0] + (c[0] - a[0]) * left / d, a[1] + (c[1] - a[1]) * left / d, 8, .5 + (out.length * 7 + k * 3) % 5 * .045]); left -= d } return out })

const CON = '#a5a197', CAP = '#b7b3a8', SOIL = '#6e6a4c', STEP = ['#b3afa5', '#bebab0'], WALK = '#cbc6ba', WHITE = '#e4e2dc', RAIL = '#a3a9a8'
let looks: { sand: THREE.Material; cobble: THREE.Material } | null = null
fresh(() => { looks = null })
const cloth = (canvas: HTMLCanvasElement) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12; return new THREE.MeshStandardMaterial({ map, roughness: .95 }) }
/** 다져진 마사토. 한 장이 6m */
function earth() {
  const N = 512, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!; canvas.width = canvas.height = N; let s = 37; const r = () => (s = s * 16807 % 2147483647) / 2147483647; c.fillStyle = '#b8a588'; c.fillRect(0, 0, N, N)
  for (let i = 0; i < 70; i++) { const x = r() * N, y = r() * N, a = 20 + r() * 60, tone = i % 2 ? '#d8c9ae' : '#8f7d62'; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, a); g.addColorStop(0, tone + '30'); g.addColorStop(1, tone + '00'); c.fillStyle = g; c.fillRect(x + dx - a, y + dy - a, a * 2, a * 2) } }
  for (let i = 0; i < 16000; i++) { c.fillStyle = ['#efe4cc30', '#6b5c4530', '#8a765a30'][i % 3]; const k = 1 + r() * 1.6; c.fillRect(r() * N, r() * N, k, k) }
  return canvas
}
/** 도랑에 깐 강자갈. 한 장이 3m */
function pebbles() {
  const N = 512, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!; canvas.width = canvas.height = N; let s = 91; const r = () => (s = s * 16807 % 2147483647) / 2147483647; c.fillStyle = '#565248'; c.fillRect(0, 0, N, N)
  for (let i = 0; i < 900; i++) { const x = r() * N, y = r() * N, a = 9 + r() * 13, q = a * (.6 + r() * .3), turn = r() * 3, tone = ['#a39d90', '#8d887d', '#b9b2a2', '#77736b', '#9a8f7c'][i % 5]; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -a || x + dx > N + a || y + dy < -a || y + dy > N + a) continue; c.fillStyle = '#3f3c35'; c.beginPath(); c.ellipse(x + dx + 1.5, y + dy + 2, a, q, turn, 0, 7); c.fill(); c.fillStyle = tone; c.beginPath(); c.ellipse(x + dx, y + dy, a - 1, q - 1, turn, 0, 7); c.fill(); c.fillStyle = '#ffffff26'; c.beginPath(); c.ellipse(x + dx - a * .2, y + dy - q * .25, a * .5, q * .4, turn, 0, 7); c.fill() } }
  return canvas
}

type Bars = (line: [number, number, number][], up?: number, tone?: string) => void
export function buildTerrace(b: Builder, field: number, ground: (x: number, z: number) => number, bars: Bars, decks: Deck[], solids: Solid[]): THREE.Mesh[] {
  looks ??= { sand: cloth(earth()), cobble: cloth(pebbles()) }
  const west = ground(-358, 302), east = ground(-299, 302), meshes: THREE.Mesh[] = [], fronts: Parameters<typeof formwork>[0] = []; let run = 0
  /** 광장 높이와 산책로 높이. 동쪽 끝에서는 평평하다 */
  const T = (x: number) => west + (east - west) * Math.max(0, Math.min(1, (x + 358) / 59)), W = (x: number) => field + (T(x) - field) * .5
  type Y = (x: number) => number
  /** 볼록한 바닥을 가진 덩어리. 윗면은 x를 따라 기운다 */
  const lump = (ring: Point[], y: Y, tone: string, low = field - .6) => {
    let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1] }); const r = area > 0 ? [...ring].reverse() : ring, v: number[] = [], up = (p: Point) => [p[0], y(p[0]), p[1]], down = (p: Point) => [p[0], low, p[1]]
    for (let i = 1; i < r.length - 1; i++) v.push(...up(r[0]), ...up(r[i]), ...up(r[i + 1])); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; v.push(...down(p), ...up(q), ...up(p), ...down(p), ...down(q), ...up(q)) })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, tone)
  }
  /** 천을 입힌 윗면 */
  const sheet = (ring: Point[], y: Y, look: THREE.Material, span: number) => { const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) { p.setY(i, y(p.getX(i))); uv.setXY(i, p.getX(i) / span, p.getZ(i) / span) } g.computeVertexNormals(); const mesh = new THREE.Mesh(g, look); mesh.receiveShadow = true; meshes.push(mesh) }
  /** 두 줄 사이를 칸칸이 */
  const cells = (s: Point[], n: Point[], each: (ring: Point[], i: number) => void) => { for (let i = 1; i < s.length; i++) each([s[i - 1], s[i], n[i], n[i - 1]], i) }
  const hold = (ring: Point[], y: Y, plants = -.06) => { decks.push({ ring, at: x => y(x) }); solids.push({ ring, top: Math.min(...ring.map(p => y(p[0]))) + plants, bottom: field - .6 }) }
  const face = (line: Point[], low: Y, high: Y) => { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / d * .012, nz = (c[0] - a[0]) / d * .012; fronts.push({ a: [a[0] + nx, a[1] + nz], c: [c[0] + nx, c[1] + nz], low: [low(a[0]), low(c[0])], high: [high(a[0]), high(c[0])], m: run }); run += d } }
  /** 콘크리트 벽과 그 뒤 흙 */
  const bed = (s: Point[], n: Point[], low: Y, high: Y) => {
    const back = mix(s, n, Math.min(.4, .2 / Math.hypot(n[0][0] - s[0][0], n[0][1] - s[0][1]))), soil: Y = x => high(x) - .07
    cells(s, back, ring => lump(ring, high, CAP)); cells(back, n, ring => lump(ring, x => soil(x) - .02, CON)); cells(inset(back, .12), inset(n, .12), ring => lump(ring, soil, SOIL, field)); cells(s, n, ring => hold(ring, soil, .35)); face(s, low, high) // 심은 것까지 막아 화단을 밟고 오르지 않는다
    for (const k of [0, s.length - 1]) b.add(slab([s[k][0] + (k ? -.06 : .06), s[k][1]], [n[k][0] + (k ? -.06 : .06), n[k][1]], .12, [low(s[k][0]), low(n[k][0])], [high(s[k][0]), high(n[k][0])]), CAP)
  }
  const part = (from: Y, to: Y, t: number): Y => x => from(x) + (to(x) - from(x)) * t, F: Y = () => field, tops: [Y, Y, Y] = [x => Math.min(field + .36, part(F, W, .24)(x)), part(F, W, .6), part(F, W, .97)], mid = part(W, T, .37), high = part(W, T, .76), brow: Y = x => T(x) + .42
  // 화단. 위 두 단과 난간벽, 아래 세 단
  UPPER.forEach(([s], k) => { if (k % 2) cells(mix(s, UPPER[k - 1][1], 1.05), mix(s, UPPER[k][1], .02), ring => decks.push({ ring, at: x => mid(x) })) }) // 두 화단 사이 벽 두께
  UPPER.forEach(([s, n], k) => k % 2 ? bed(s, n, mid, high) : bed(s, n, W, mid)); LOWER.forEach(([s, n], k) => bed(s, n, k % 3 ? tops[k % 3 - 1] : F, tops[k % 3]))
  for (const [s, n] of [...BAYS.map(([x0, x1]) => [row(x0, x1, .25), row(x0, x1, 0)]), [mix(END.top, END.five, .14), END.top]]) { cells(s, n, ring => { lump(ring, brow, CAP); solids.push({ ring, top: T(ring[0][0]) + .8, bottom: field }) }); face(s, high, brow) }
  // 가운데 산책로와 북쪽 턱
  cells([P(-361.3, 5.3), P(-329, 5.3), P(-297.8, 5.3), ...END.south.slice(1)], [P(-361.3, 3.46), P(-329, 3.46), P(-297.8, 3.46), ...END.north.slice(1)], ring => { lump(ring, W, WALK); hold(ring, W) }); { const seam = [P(-329.1, 5.3), P(-328.9, 5.3), P(-328.9, 3.46), P(-329.1, 3.46)]; decks.push({ ring: seam, at: W }) } // 판이 맞닿은 이음매
  for (const [x0, x1] of BAYS) lump([...row(x0, x1, 3.85), ...row(x0, x1, 3.6).reverse()], x => W(x) + .1, CAP); cells(mix(END.north, END.south, .14), END.north, ring => lump(ring, x => W(x) + .1, CAP))
  for (let x = -360; x < -298; x += 3) b.add(slab(P(x, 3.85), P(x, 5.3), .03, [W(x), W(x)], [W(x) + .008, W(x) + .008]), '#a7a297')
  // 계단
  const climb = (x0: number, x1: number, near: number, far: number, low: Y, top: Y) => { const m = (x0 + x1) / 2, n = Math.max(1, Math.round((top(m) - low(m)) / .165)), deep = (near - far) / n; for (let i = 0; i < n; i++) { const y = part(low, top, (i + 1) / n), o = near - i * deep; lump([...row(x0, x1, o), ...row(x0, x1, far).reverse()], y, STEP[i % 2]); b.add(slab(P(x0, o - .03), P(x1, o - .03), .04, [y(x0), y(x1)], [y(x0) + .006, y(x1) + .006]), '#8f8b82') } const ring = [...row(x0 - .06, x1 + .06, near + .02), ...row(x0 - .06, x1 + .06, far - .02).reverse()]; /* 옆 단과 살짝 겹쳐야 이음새로 발이 안 빠진다 */ decks.push({ ring, at: (x, z) => low(x) + (top(x) - low(x)) * Math.max(0, Math.min(1, (near - z + edge(x)) / (near - far))) }) }
  const bank: Y = () => field + .12
  for (const [x0, x1, x2, x3, white] of CLIMBS) { climb(x0, x1, 3.6, 0, W, T); climb(x2, x3, 8.9, 5.3, bank, W); const ring = [...row(x2, x3, 10.7), ...row(x2, x3, 8.9).reverse()]; lump(ring, bank, white ? WHITE : '#c4c0b6'); decks.push({ ring, at: bank }) }
  for (const [, , x0, x1, use] of BAYS) {
    if (use === 'seat') { const cut = [5.3, 6.5, 7.3, 8.1, 8.9]; for (let k = 0; k < 4; k++) { const y = part(F, W, 1 - k / 4), ring = [...row(x0, x1, cut[k + 1]), ...row(x0, x1, cut[k]).reverse()]; lump(ring, y, k % 2 ? '#aeaaa0' : '#b9b5ab'); hold(ring, y); face(row(x0, x1, cut[k + 1]), part(F, W, .75 - k / 4), y) } }
    if (use === 'stage') { // 구령대: 산책로 높이의 넓은 판, 흰 난간
      const ring = [...row(x0, x1, 9.1), ...row(x0, x1, 5.3).reverse()], [sw, se, ne, nw] = ring, up = (p: Point): [number, number, number] => [p[0], p[1], W(p[0]) + .02], at = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
      lump(ring, W, WALK); hold(ring, W); face([sw, se], F, W); face([se, ne], F, W); face([nw, sw], F, W); const line = [at(nw, ne, .34), nw, sw, se, ne, at(ne, nw, .34)]; bars(line.map(up), 1.05, '#e6e8e6')
      for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / d * .08, nz = (q[0] - p[0]) / d * .08; solids.push({ ring: [[p[0] - nx, p[1] - nz], [q[0] - nx, q[1] - nz], [q[0] + nx, q[1] + nz], [p[0] + nx, p[1] + nz]], top: W(p[0]) + 1.05, bottom: W(p[0]) - .1 }) }
      const vent = at(sw, se, .3), y = field + .75; b.box(1.1, .5, .16, vent[0], y, vent[1] + .06, '#8f8c84', .0525); b.box(.96, .36, .03, vent[0], y, vent[1] + .15, '#3a3b3a', .0525)
    }
  }
  // 자갈 도랑: 큰 돌, 삐죽한 풀, 운동장 쪽 턱
  const ditch: Point[] = [P(-361.3, 10.5), P(-289, 10.5), P(-289, 8.9), P(-361.3, 8.9)]; sheet(ditch, () => field + .06, looks.cobble, 3); decks.push({ ring: ditch, at: () => field + .05 })
  const kerb = (x0: number, x1: number) => lump([...row(x0, x1, 10.72), ...row(x0, x1, 10.5).reverse()], bank, CAP); [-361.3, ...CLIMBS.flatMap(c => [c[2], c[3]]), -289].forEach((x, i, all) => { if (i % 2) kerb(all[i - 1], x) }); lump([P(-289.2, 10.72), P(-289, 10.72), P(-289, 8.7), P(-289.2, 8.7)], bank, CAP)
  const open = (x: number) => x > -361 && x < -289.4 && !CLIMBS.some(c => x > c[2] - .3 && x < c[3] + .3); let seed = 53; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 420; i++) { const x = -361 + r() * 71.6, [, z] = P(x, 9.05 + r() * 1.3), s = .07 + r() * .09; if (open(x)) b.add(new THREE.IcosahedronGeometry(s, 0).scale(1.35, .7, 1).rotateY(r() * 6).translate(x, field + .07, z), ['#a39d90', '#8d887d', '#b9b2a2', '#7b776e'][i % 4]) }
  for (let i = 0; i < 230; i++) { const x = -360.8 + r() * 71.2, [, z] = P(x, 9.1 + r() ** .6 * 1.3), tall = .35 + r() * .4; if (!open(x)) continue; const v: number[] = []; for (let k = 0; k < 9; k++) { const t = r() * 6.3, l = tall * (.35 + r() * .5), h = tall * (.7 + r() * .4), sx = -Math.sin(t) * .018, sz = Math.cos(t) * .018, px = x + Math.cos(t) * l, pz = z + Math.sin(t) * l, y = field + .05; v.push(x - sx, y, z - sz, px, y + h, pz, x + sx, y, z + sz, x + sx, y, z + sz, px, y + h, pz, x - sx, y, z - sz) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, n) => n % 3 === 1 ? 1 : 0), 3)); b.add(g, ['#8f9c4e', '#7f9145', '#a9a363', '#6f8440'][i % 4]) }
  // 흙길. 서쪽 처음은 잿빛 보도블록과 쇠 덮개, 말뚝 둘
  const path: Point[] = [P(-352.4, 10.7), P(-289, 10.7), [-288.7, 312.2], [-283.9, 306.5], [-283.9, 301.3], [-281.7, 301.4], [-280.4, 313.7], [-271.6, 313.7], [-272.2, 317.6], [-346, 321.6], [-352.4, 321.9]]
  b.volume(path, field - .3, field + .03, '#b8a588'); sheet(path, () => field + .036, looks.sand, 6)
  const tiles: Point[] = [P(-361.3, 10.7), P(-352.4, 10.7), [-352.4, 321.9], [-361.3, 322.3]]; b.volume(tiles, field - .3, field + .04, '#a5a5a0'); for (let x = -361.2; x < -352.4; x += .6) b.box(.02, .004, tiles[3][1] - tiles[0][1] - .3, x, field + .043, (tiles[3][1] + P(x, 10.7)[1]) / 2, '#8a8a86'); for (let z = 318.1; z < 322; z += .6) b.box(8.9, .004, .02, -356.85, field + .043, z, '#8a8a86')
  for (const x of [-360.6, -352.6]) { b.box(.36, .02, 4, x, field + .045, 319.9, '#5c6062'); for (let z = 318; z < 321.8; z += .13) b.box(.3, .01, .05, x, field + .058, z, '#2f3233') }
  for (const z of [318.9, 320.7]) { b.add(new THREE.CylinderGeometry(.07, .07, .85, 12).translate(-352, field + .46, z), '#2f3335'); b.add(new THREE.CylinderGeometry(.075, .075, .05, 12).translate(-352, field + .8, z), '#c9cdcc'); solids.push({ ring: [[-352.1, z - .1], [-351.9, z - .1], [-351.9, z + .1], [-352.1, z + .1]], top: field + .9, bottom: field - .2 }) }
  // 광장 끝: 벽을 따라 밝은 보도, 안쪽은 나무 밑 흙
  const flag: Y = x => T(x) + .04, dirt: Y = x => T(x) + .025, inner: Point[] = [P(-298.2, -1.45), [-294.8, 302.2], [-294.3, 301.6], [-294.3, 295.9]], outer: Point[] = [P(-298.2, 0), [-293.6, 303.8], [-292.6, 302.6], [-292.6, 295.9]]
  const pave = (s: Point[], n: Point[]) => cells(s, n, ring => { lump(ring, flag, '#cdcac1'); hold(ring, flag) }); pave([P(-361.3, 0), P(-330, 0), P(-298.2, 0)], [P(-361.3, -1.45), P(-330, -1.45), P(-298.2, -1.45)]); pave(outer, inner)
  for (let x = -361; x < -298; x += .9) b.add(slab(P(x, -1.4), P(x, -.02), .015, [flag(x), flag(x)], [flag(x) + .005, flag(x) + .005]), '#aeaba2'); for (let z = 296.4; z < 302; z += .9) b.box(1.7, .005, .015, -293.45, flag(-293) + .003, z, '#aeaba2')
  const yard: Point[] = [P(-298.2, -1.45), [-294.8, 302.2], [-294.3, 301.6], [-294.3, 295.9], [-299.6, 296.3], P(-299.6, -1.45)], strip: Point[] = [P(-361.3, -1.45), P(-330, -1.45), P(-299.6, -1.45), P(-299.6, -3.1), P(-330, -3.1), P(-361.3, -3.1)]
  for (const ring of [yard, strip]) { sheet(ring, dirt, looks.sand, 6); decks.push({ ring, at: x => dirt(x) }) }
  // 어린나무 버팀목
  for (const [x, z] of TERRACE_TREES) { const y = Math.max(mid(x), decks.reduce((best, d) => inRing(x, z, d.ring) ? Math.max(best, d.at(x, z)) : best, field)); for (let i = 0; i < 3; i++) { const t = i * 2.1 + x; b.add(new THREE.CylinderGeometry(.025, .025, 1.5, 5).rotateX(Math.sin(t) * -.42).rotateZ(Math.cos(t) * .42).translate(x + Math.cos(t) * .32, y + .72, z + Math.sin(t) * .32), '#97856c') } }
  // 동쪽 끝 계단: 학생회관 마당 → 운동장 높이 → 산책로 높이 → 광장
  const Z0 = 295.95, Z1 = 300.45, foot = ground(-277.4, 298), rise = field - foot, steps = Math.max(1, Math.round(rise / .168)), x0 = -281.8 + Math.max(3.5, steps * .27), t = T(-292), w = W(-292)
  const flight = (from: number, to: number, y0: number, y1: number) => {
    const n = Math.max(1, Math.round((y1 - y0) / .168)), run = (from - to) / n; decks.push({ ring: [[from, Z0], [to, Z0], [to, Z1], [from, Z1]], at: x => y0 + (y1 - y0) * Math.max(0, Math.min(1, (from - x) / (from - to))) })
    for (let i = 0; i < n; i++) { const x = from - i * run, y = y0 + (y1 - y0) * (i + 1) / n; b.box(run + .02, 1.8, Z1 - Z0, x - run / 2, y - .9, (Z0 + Z1) / 2, STEP[i % 2]); b.box(.05, .008, Z1 - Z0, x - .04, y + .003, (Z0 + Z1) / 2, '#8a867d') }
    for (const z of [Z0 + .1, Z1 - .1]) { if (z > 299 && y0 < field - .1) continue; b.add(slab([from, z], [to, z], .24, [y0 - 1, y1 - 1], [y0 + .3, y1 + .3]), CAP); bars([[from, z, y0 + .3], [to, z, y1 + .3]], .95, RAIL); for (let i = 0; i < 4; i++) { const a = from + (to - from) * i / 4, c = from + (to - from) * (i + 1) / 4; solids.push({ ring: [[a, z - .14], [c, z - .14], [c, z + .14], [a, z + .14]], top: y0 + (y1 - y0) * (i + 1) / 4 + 1.2, bottom: y0 - 1 }) } }
  }
  const rest = (from: number, to: number, y: number, south: number) => { const ring: Point[] = [[from, Z0], [to, Z0], [to, south], [from, south]]; b.volume(ring, y - 1.8, y, '#c4c0b6'); decks.push({ ring, at: () => y }); b.add(slab([from, Z0 + .1], [to, Z0 + .1], .24, [y - 1, y - 1], [y + .3, y + .3]), CAP); bars([[from, Z0 + .1, y + .3], [to, Z0 + .1, y + .3]], .95, RAIL); solids.push({ ring: [[from, Z0 - .04], [to, Z0 - .04], [to, Z0 + .24], [from, Z0 + .24]], top: y + 1.2, bottom: y - 1 }) }
  flight(x0, -281.8, foot, field + .04); rest(-281.8, -284, field + .04, 301.35); flight(-284, -287.4, field + .04, w); rest(-287.4, -289.2, w, 300.75); flight(-289.2, -292.6, w, t + .04)
  meshes.push(formwork(fronts, '#aaa79d')); for (const mesh of meshes) mesh.receiveShadow = true
  return meshes
}
