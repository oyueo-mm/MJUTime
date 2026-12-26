import * as THREE from 'three'
import { Builder, toShape } from './builder'
import type { Point } from './campus'
import { inRing } from './geo'
import { grained } from './grain'
import { SOFT } from './ink'
import type { Sheets } from './library'
import { kept } from './pictures'
import { cooled, Shades } from './shade'
import { slab } from './works'
import type { Kit } from './yards'

/** 국제관과 도서관을 잇는 구름다리와 그 끝의 마당, 도서관 3층 문.
 *  근거: 도서관 투어 영상(유튜브 0kEyZCwwWmk 340~366초), 2023년 산책 영상(CkrnYH8wEFE 349~361초, 457~467초), 봄에 찍은 공개 사진, 학교 3층 안내도, 항공사진.
 *  자리는 항공사진(0.5m 안팎), 문 자리와 높이는 영상과 겹쳐 맞춤. 어림: 벤치와 쓰레기통의 낱낱 자리(1m), 파라솔 색(찍은 때마다 다름), 문 안쪽 */

/** 문 앞 처마 밑은 벽이 물러나 있다. 남쪽으로 갈수록 얕아져 243.4에서 윗벽과 만난다 */
const DEPTH = 2.6, END = 243.4, LIP = 2.35
const niche = ([x, z]: Point) => x > -211.3 && x < -198 && z > 223.9 && z < END
export const carve = (ring: Point[]): Point[] => ring.map((p, i) => {
  if (!niche(p)) return p
  const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n: Point = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l], s = inRing(p[0] + n[0] * .5, p[1] + n[1] * .5, ring) ? 1 : -1, d = s * DEPTH * Math.min(1, (END - p[1]) / (END - 231))
  return [p[0] + n[0] * d, p[1] + n[1] * d]
})
/** 마당 쪽 벽선 둘: 윗벽(face)과 물러난 아랫벽(back). 문이 있는 북서쪽 끝에서 남쪽으로 */
export function walls(ring: Point[], end = 256) {
  const low = carve(ring), at = ring.map((_, i) => i).filter(i => ring[i][0] > -211.3 && ring[i][0] < -194 && ring[i][1] > 223.9 && ring[i][1] < end), order = ring[at[0]][1] < ring[at[at.length - 1]][1] ? at : at.reverse()
  return { face: order.map(i => ring[i]), back: order.map(i => low[i]) }
}
/** 선을 따라 s미터 간 자리와 그 방향 */
const along = (line: Point[], s: number) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]); if (s <= d || i === line.length - 1) { const u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; return { at: [a[0] + u[0] * s, a[1] + u[1] * s] as Point, u } } s -= d } throw new Error('짧은 선') }
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 대나무가 올라오는 빈 곳. 항공사진 */
const WELL: Point[] = [[-205.25, 230.25], [-203.2, 230.25], [-202.8, 241.25], [-204.15, 241.4], [-206.35, 239.25]]
/** 문 한가운데까지, 벽을 따라 북서쪽 끝에서 */
const DOOR_AT = 7.1, SHOP = 8.9
const WOOD = '#7a6e64', CORTEN = '#463c3a', BENCH = '#55342d', TABLE = '#6d3a32', FRAME = '#59625f'

type Rail = (line: Point[], y: number, up?: number, tone?: string, gap?: number) => void
export function skyBridge(k: Kit, D: number, ring: Point[], brow: Point[], sheets: Sheets, rail: Rail, thin: (line: Point[], top: number, bottom: number, t?: number) => void) {
  const { b } = k, { face, back } = walls(ring, 257.4), S = 256.5
  // 붉은 갈색 나무판 바닥. 빈 곳은 뚫는다
  const yard: Point[] = [[-248.7, 251.5], ...brow, ...walls(ring).back, [-195.6, S], [-248.4, S]]
  { const shape = toShape(yard); shape.holes.push(new THREE.Path(WELL.map(([x, z]) => new THREE.Vector2(x, -z)))); const floor = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, D, 0), grained(new THREE.MeshStandardMaterial({ color: WOOD, roughness: .9 }), 'wood')); floor.receiveShadow = true; k.out.push(floor)
    b.volume(yard, D - .85, D - .5, '#8d8778'); for (let i = 0; i < yard.length; i++) b.add(slab(yard[i], yard[(i + 1) % yard.length], .04, [D - .5, D - .5], [D - .02, D - .02]), '#8d8778')
    k.deck(yard, () => D); k.blocks.push({ ring: yard, top: D - .04, bottom: D - .85 }) }
  // 빈 곳: 낮은 베이지 턱, 쇠난간, 안에서 올라온 대나무
  { const edge = [...WELL, WELL[0]]; b.volume(WELL, D - .5, D - .44, '#4b4031'); for (let i = 1; i < edge.length; i++) b.add(slab(edge[i - 1], edge[i], .16, [D - .5, D - .5], [D + .3, D + .3]), '#d6cfbd')
    rail(edge, D + .28, .88, '#d3dadb', 1.5); k.blocks.push({ ring: WELL, top: D + 1.2, bottom: D - 1 }); bamboo(k, D - .44) }

  // 문과 유리: 처마 밑 북서쪽은 맑은 유리, 가운데쯤 두 짝 문, 그 오른쪽부터 물결 유리
  { const total = back.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - back[i - 1][0], p[1] - back[i - 1][1]) : 0, 0), W = 1.9
    const put = (s: number, y: number, w: number, h: number, t: number, out: number, tone: string, line = back) => { const { at: [x, z], u } = along(line, s); b.box(w, h, t, x - u[1] * out, D + y, z + u[0] * out, tone, -Math.atan2(u[1], u[0])) }
    // 밑에서 보는 면이라 빛을 못 받는다. 스스로 조금 밝게 둔다
    { const lip = face.flatMap((p, i): Point[] => { if (!niche(p)) return []; const dx = p[0] - back[i][0], dz = p[1] - back[i][1], l = Math.hypot(dx, dz) || 1; return [[p[0] + dx / l * .13, p[1] + dz / l * .13]] })
      const eave = new THREE.ShapeGeometry(toShape([...lip, ...back.filter((_, i) => niche(face[i])).reverse()])).rotateX(-Math.PI / 2).translate(0, D + LIP - .01, 0); k.out.push(new THREE.Mesh(eave, new THREE.MeshStandardMaterial({ color: '#b3aa9c', emissive: '#4a453e', roughness: .9, side: THREE.DoubleSide }))) }
    b.add(slab(face[0], back[0], .3, [D, D], [D + LIP, D + LIP]), '#c9c2b0'); thin([face[0], back[0]], D + LIP, D - 1, .3)
    const cut = (s0: number, s1: number) => { const line: Point[] = [along(back, s0).at]; let s = 0; for (let i = 1; i < back.length; i++) { s += Math.hypot(back[i][0] - back[i - 1][0], back[i][1] - back[i - 1][1]); if (s > s0 + .02 && s < s1 - .02) line.push(back[i]) } line.push(along(back, s1).at); return line }
    const seam = face.filter(niche).length, first = back.slice(0, seam).reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - back[i - 1][0], p[1] - back[i - 1][1]) : 0, 0)
    const pane = (s0: number, s1: number) => { const line = cut(s0, s1); for (let i = 1; i < line.length; i++) b.add(slab(line[i - 1], line[i], .06, [D + .08, D + .08], [D + LIP, D + LIP]), 'glass#3f5250') }
    pane(0, DOOR_AT - W / 2 - .08); pane(DOOR_AT + W / 2 + .08, SHOP)
    for (const s of [.06, 1.6, 3.2, 4.8, SHOP]) put(s, LIP / 2, .07, LIP, .14, 0, FRAME)
    for (const [s, w] of [[3.05, 6], [8.5, .72]]) { put(s, .06, w, .1, .1, .02, FRAME); put(s, LIP - .05, w, .1, .1, .02, FRAME) }
    // 두 짝 유리문: 굵은 테, 긴 손잡이, 붙은 종이, 앞에 깔판
    put(DOOR_AT, LIP / 2, W, LIP, .05, -.06, 'glass#2b3a39'); for (const o of [-1, 1]) { put(DOOR_AT + o * (W / 2 + .05), LIP / 2, .1, LIP, .2, .04, '#8f9994'); put(DOOR_AT + o * (W / 2 - .04), 1.08, .06, 2.1, .08, .02, '#aab3ae'); put(DOOR_AT + o * .035, 1.08, .05, 2.1, .08, .02, '#aab3ae'); put(DOOR_AT + o * .14, 1.15, .035, 1.5, .035, .13, '#e6ebea'); for (const y of [.5, 1.8]) put(DOOR_AT + o * .14, y, .03, .03, .1, .08, '#c8cfcd'); put(DOOR_AT + o * W / 4, .09, W / 2 - .08, .14, .08, .02, '#aab3ae'); put(DOOR_AT + o * .5, 1.38, .26, .3, .02, .05, '#eef0ee') }
    put(DOOR_AT, 2.17, W, .08, .1, .03, '#aab3ae'); put(DOOR_AT, 2.26, .5, .13, .06, .08, '#2f7a50'); put(DOOR_AT, .012, W + .5, .024, 1.1, .75, '#4a4d4c'); put(DOOR_AT - 1.55, 1.35, .24, .34, .02, .06, '#eef0ee'); put(DOOR_AT - 2.05, 1.2, .3, .22, .02, .06, '#eef0ee'); put(DOOR_AT + 1.28, 1.35, .2, .3, .02, .06, '#eef0ee')
    { const { at: [x, z], u } = along(back, DOOR_AT - 1.5); b.add(new THREE.CylinderGeometry(.16, .16, .14, 16).translate(x - u[1] * .9, D + LIP - .07, z + u[0] * .9), '#e7e6df') }
    // 물결 유리. 243.4부터는 윗벽과 한 면이라 끝까지 이어진다
    sheets.band(cut(SHOP, first), D - .1, D + LIP + .02, 'channel'); sheets.band(cut(first, total), D - .1, D + 2.82, 'channel')
    for (let i = 1; i < face.length; i++) { const low = niche(face[i]); b.add(slab(face[i - 1], face[i], .22, [D + (low ? LIP : 2.74), D + (low ? LIP : 2.74)], [D + (low ? LIP + .14 : 2.88), D + (low ? LIP + .14 : 2.88)]), '#b9b2a2') }
    const by = (line: Point[], z: number) => { let s = 0; for (let i = 1; i < line.length; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (line[i][1] >= z) return s + d * (z - line[i - 1][1]) / (line[i][1] - line[i - 1][1]); s += d } return s }
    // 세로로 긴 창 셋은 두 층에 걸치고, 처마 밑에는 좁은 창 둘. 어두운 살판 둘
    for (const z of [243.95, 246.3, 249.3]) { const s = by(face, z); put(s, 3.6, .8, 7.2, .14, .02, FRAME, face); for (const [y, h, tone] of [[1.05, 1.9, '#b4c5bb'], [2.38, .52, '#8fa29a'], [4.55, 3.1, '#a9bdb4'], [6.68, .85, '#9fb3aa']] as const) put(s, y, .64, h, .06, .09, tone, face) }
    for (const z of [236.2, 239.2]) { const s = by(back, z); put(s, LIP / 2, .56, LIP, .12, .02, FRAME); put(s, .9, .42, 1.6, .06, .08, '#a9bbb2'); put(s, 2, .42, .42, .06, .08, '#7f918a') }
    for (const [s, w, line] of [[by(back, 241.4), 1.5, back], [by(face, 251.8), 1.9, face]] as const) { put(s, 1.12, w, 2.24, .1, .04, '#4b5654', line); for (let i = 0; i <= w / .27; i++) { const { u } = along(line, s), [x, z] = along(line, s).at, o = -w / 2 + i * .27; b.box(.035, 2.24, .05, x + u[0] * o - u[1] * .11, D + 1.12, z + u[1] * o + u[0] * .11, '#6f7d79', -Math.atan2(u[1], u[0])) } } }

  const shades = new Shades()
  // 벽을 따라 놓인 나무 탁자와 옆에 기둥을 세운 파라솔. 서쪽 난간 앞에도 둘
  for (const [z, turn] of [[232.9, .35], [238.8, -.06], [242.7, .05], [247.8, -.04], [253, -.3]]) { const i = back.findIndex(p => p[1] >= z), x = back[i][0]; const reach = z > 252 ? 2.6 : 1.62; picnic(k, x - reach, z + .5, D, Math.PI / 2 + turn); parasol(k, shades, x - .75, z - .9, x - reach + .2, z + .3, D, '#83675b') }
  for (const [z, pole] of [[232.3, 230.8], [236.6, 235.1]]) { picnic(k, -209.5, z, D, Math.PI / 2 - .05); parasol(k, shades, -211.4, pole, -209.4, z - .1, D, '#d9d3c6') }
  picnic(k, -205.4, 252.7, D, .05); shades.finish(k)

  const dark = new Builder()
  // 남쪽 가장자리: 낮은 벽돌 화단, 붉은 철판, 등받이를 난간에 댄 벤치. 가운데는 비어 있다
  const bed = (x0: number, x1: number, z0: number, tone: string, h: number, size = .5) => { b.box(x1 - x0, h, 1.25, (x0 + x1) / 2, D + h / 2, z0 + .63, tone); b.box(x1 - x0 - .24, .05, 1, (x0 + x1) / 2, D + h, z0 + .63, '#5a4a34'); if (tone !== CORTEN) for (let y = .1; y < h; y += .1) b.box(x1 - x0 + .01, .012, 1.26, (x0 + x1) / 2, D + y, z0 + .63, '#8f7a58'); for (let x = x0 + .5, i = 0; x < x1 - .25; x += .72, i++) k.grow(x, D + h - .06, z0 + .6 + (i % 2 ? .1 : -.08), 4, size * (1 + i * 3 % 4 * .06)); k.blocks.push({ ring: rect(x0, z0, x1, z0 + 1.25), top: D + 1.1, bottom: D - 1 }) }
  bed(-231.3, -229.4, 255.2, '#b39c74', .42); bed(-225.4, -219.3, 255.2, '#b39c74', .42); bed(-218.6, -214.1, 255.2, CORTEN, .72); bed(-206, -201.8, 255.15, '#b39c74', .4, .54)
  for (const [x, w] of [[-225.5, 1.45], [-218.8, 1.4]]) { b.box(.1, 1.3, w, x, D + .65, S - w / 2, CORTEN); k.blocks.push({ ring: rect(x - .06, S - w, x + .06, S), top: D + 1.3, bottom: D - 1 }) }
  for (const x of [-228.5, -226.5, -212.6, -209.6, -207.5, -200.6, -198.6]) seat(k, x, 255.98, D)
  // 둥근 불이 든 네모 등
  for (const [x, z] of [[-229.1, 255.7], [-206.4, 255.6]]) { b.box(.34, 1.25, .3, x, D + .62, z, '#5f6263'); b.add(new THREE.CylinderGeometry(.115, .115, .03, 20).rotateX(Math.PI / 2).translate(x, D + 1, z - .15), '#f2efe2'); k.lights.push([x, z - .4]); k.solid(x, z, .34, .3, 0, D + 1.25, D - .5) }
  // 난간이 시작하는 자리의 키 큰 화분: 세로 골이 진 짙은 철판, 난간 밖으로 조금 나간다. 크기는 사진에서 셈(20cm 안팎)
  { const x0 = -233.6, x1 = -231.4, z0 = 254.95, z1 = 257, h = 1.6, x = (x0 + x1) / 2, z = (z0 + z1) / 2; dark.box(x1 - x0, h, z1 - z0, x, D + h / 2, z, '#3f3837'); for (let i = 0; i <= 13; i++) for (const e of [x0, x1]) dark.box(.05, h, .07, e, D + h / 2, z0 + (z1 - z0) * i / 13, '#4c4341'); for (let i = 0; i <= 14; i++) for (const e of [z0, z1]) dark.box(.07, h, .05, x0 + (x1 - x0) * i / 14, D + h / 2, e, '#4c4341')
    for (let i = 0; i < 6; i++) k.grow(x0 + .4 + i % 3 * .7, D + h - .14, z0 + .55 + Math.floor(i / 3) * .9, 4, .26); k.blocks.push({ ring: rect(x0, z0, x1, z1), top: D + h, bottom: D - 1 }) }
  // 화단 끝마다 선 가는 기둥: 길 쪽으로 둥근 불이 위아래 둘. 자리는 사진에서 셈(1m 안팎)
  const spots = new Builder(); for (const x of [-229.05, -225.95, -218.95, -213.7]) { b.box(.2, 1.18, .2, x, D + .59, 254.86, '#4c4a4a'); for (const y of [.78, 1.02]) spots.add(new THREE.CylinderGeometry(.075, .075, .02, 16).rotateZ(Math.PI / 2).translate(x - .11, D + y, 254.86), '#ffffff'); k.lights.push([x, 254.4]); k.solid(x, 254.86, .2, .2, 0, D + 1.2, D - .5) }
  { const glow = new THREE.MeshBasicMaterial({ color: '#d5d3ca' }), mesh = new THREE.Mesh(spots.finish()[0].geometry, glow); mesh.userData.lamp = (level: number) => glow.color.set(level ? '#fff6dc' : '#d5d3ca'); k.out.push(mesh) }
  // 파란 쓰레기통 두 쌍: 다리가 마당으로 꺾이는 난간 안쪽과 서쪽 난간 앞
  for (const [x, z] of [[-209.15, 249.4], [-209.1, 248.75], [-211.9, 239.6], [-211.85, 240.25]]) bin(k, x, z, D)
  k.out.push(...cooled(dark)); bridgeGate(k, D)
}

const warning = kept<string, THREE.CanvasTexture>()
/** 길 쪽 주름문. 문 여는 시간처럼 북쪽 절반을 열어 두었다(사진은 닫힌 때). 남쪽 끝은 접힌 문이 들어가는 은색 통.
 *  2026년 12월 사진 세 장. 어림: 살 간격(37cm), 통의 깊이 */
function bridgeGate(k: Kit, D: number) {
  const b = new Builder(), X = -247.5, W = .32, CHROME = '#9ba0a2', tube = (p: number[], q: number[], r: number, tone = CHROME) => { const a = new THREE.Vector3(...p as [number, number, number]), v = new THREE.Vector3(...q as [number, number, number]).sub(a), l = v.length(); b.add(new THREE.CylinderGeometry(r, r, l, 8, 1, true).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(a.x, a.y, a.z), tone) }
  // 다리 어귀: 판 앞의 짙은 나무 옆면과 화강석 턱
  k.b.box(.1, .3, 5.1, -248.68, D - .13, 253.95, '#43413e'); for (let i = 0; i < 5; i++) k.b.box(.52, .5, 1, -248.98, D - .37, 251.98 + i * 1.02, i % 2 ? '#bab8b1' : '#c4c1ba'); k.deck([[-249.24, 251.5], [-248.6, 251.5], [-248.6, 256.5], [-249.24, 256.5]], () => D - .12)
  // 북쪽 끝의 올록볼록한 철판 경사로와 시멘트로 때운 바닥, 그 앞 빗물받이
  { const y0 = k.soil(-250.3, 251.9) + .05, z = 251.98; k.b.add(slab([-250, z], [-248.55, z], .96, [y0 - .1, D - .1], [y0, D + .025]), '#c3c7c8'); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { const f = (i + .5) / 9; k.b.box(.07, .012, .02, -250 + 1.45 * f, y0 + (D + .025 - y0) * f + .004, z - .4 + j * .16, '#e2e5e5', (i + j) % 2 ? .75 : -.75) } k.way([[-250.05, z - .48], [-248.5, z - .48], [-248.5, z + .48], [-250.05, z + .48]], x => y0 + (D + .025 - y0) * Math.max(0, Math.min(1, (x + 250) / 1.45)))
    const flat = (ring: [number, number][], up: number, tone: string) => { const at = ring.map(([x, q]): [number, number, number] => [x, k.soil(x, q) + up, q]); for (let i = 2; i < at.length; i++) k.face([at[0], at[i - 1], at[i], at[i]], tone) }; flat([[-249.9, 251.2], [-249.8, 252.9], [-250.5, 253.2], [-251.1, 252.6], [-251.2, 251.7], [-250.7, 251.1]], .035, '#a5a49f')
    const gx = -250.05, gz = 253.85, gy = k.soil(gx, gz) + .03; k.b.box(.95, .03, .5, gx, gy, gz, '#74726d'); for (let i = 0; i < 9; i++) for (const e of [-.11, .11]) k.b.box(.045, .012, .17, gx - .38 + i * .095, gy + .014, gz + e, '#262524', e * 2.4) }
  // 문살: 아치 일곱, 사이를 잇는 엇갈린 살, 하나 걸러 붉은 바퀴
  const posts = Array.from({ length: 7 }, (_, i) => 255.12 - i * .37); posts.forEach((z, i) => {
    for (const e of [-W, W]) tube([X + e, D + (i % 2 ? .16 : .1), z], [X + e, D + 1.02, z], .024); b.add(new THREE.TorusGeometry(W, .024, 7, 16, Math.PI).scale(1, .62, 1).translate(X, D + 1.02, z), CHROME); tube([X - W, D + .2, z], [X + W, D + .2, z], .01)
    if (i % 2 === 0) for (const e of [-W, W]) { b.add(new THREE.CylinderGeometry(.055, .055, .04, 14).rotateZ(Math.PI / 2).translate(X + e, D + .055, z), '#54403e'); b.add(new THREE.CylinderGeometry(.026, .026, .046, 10).rotateZ(Math.PI / 2).translate(X + e, D + .055, z), '#2b2d2e') }
    if (i) for (const e of [-W, W]) for (const [low, high] of [[.26, .62], [.5, .86]]) { tube([X + e, D + low, z], [X + e, D + high, z + .37], .013); tube([X + e, D + high, z], [X + e, D + low, z + .37], .013) } })
  const z0 = posts[posts.length - 1]; k.solid(X, (z0 + 255.2) / 2, W * 2 + .06, 255.2 - z0, 0, D + 1.25, D - .5)
  // 길을 건너는 짧은 과속방지턱
  { const x = -257.6, z = 248.7, y = k.y(x, z), hump = new THREE.CylinderGeometry(.52, .52, .9, 24, 1, false, -.36, .72); b.add(hump.rotateX(-Math.PI / 2).rotateY(Math.PI / 2 - .5).translate(x, y - .44, z), '#d9a24a'); for (const e of [-.52, .52]) b.add(new THREE.CylinderGeometry(.52, .52, .16, 24, 1, false, -.36, .72).rotateX(-Math.PI / 2).rotateY(Math.PI / 2 - .5).translate(x + Math.cos(.5) * e, y - .445, z + Math.sin(.5) * e), '#2b2d2f') }
  // 통: 앞뒤가 둥글게 이어진 은색 철판, 길 쪽에 안내
  const shell = new THREE.Shape(); shell.moveTo(-.42, 0); shell.lineTo(-.42, .92); shell.absarc(0, .92, .42, Math.PI, 0, true); shell.lineTo(.42, 0); b.add(new THREE.ExtrudeGeometry(shell, { depth: 1.2, bevelEnabled: false, curveSegments: 10 }).translate(X, D, 255.14), '#a3a9ab'); for (const z of [255.12, 256.35]) { const rim = new THREE.TorusGeometry(.42, .02, 6, 18, Math.PI); b.add(rim.translate(X, D + .92, z), '#d9dddd') } b.box(.7, .95, .02, X, D + .55, 255.125, '#33383a')
  k.solid(X, 255.75, .84, 1.24, 0, D + 1.35, D - 1)
  let map = warning.get('gate'); if (!map) { const c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!; c.width = 384; c.height = 256; p.fillStyle = '#e9ebea'; p.fillRect(0, 0, 384, 256); p.strokeStyle = '#4a4f55'; p.lineWidth = 5; p.strokeRect(8, 8, 368, 240); p.fillStyle = '#23272b'; p.textAlign = 'center'; const font = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif'; p.font = `800 58px ${font}`; p.fillText('경  고', 192, 76); p.font = `700 27px ${font}`; ['본 시설은 출입구 오픈시', '이용이 가능하며, 오픈시간 외', '출입을 일체 금지합니다.'].forEach((t, i) => p.fillText(t, 192, 124 + i * 37)); p.fillStyle = '#33383a'; p.fillRect(118, 212, 148, 26); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; warning.set('gate', map) }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(.66, .44), new THREE.MeshStandardMaterial({ map, roughness: .5 })); board.rotation.y = -Math.PI / 2; board.position.set(X - .445, D + .74, 255.72); k.out.push(board)
  k.out.push(...cooled(b))
}

/** 벤치까지 한 몸인 나무 탁자. yaw가 긴 쪽 방향 */
function picnic(k: Kit, x: number, z: number, D: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), put = (a: number, d: number, y: number, w: number, h: number, t: number, tone = TABLE) => k.b.box(w, h, t, x + a * c + d * s, D + y, z - a * s + d * c, tone, yaw)
  for (let i = -2; i <= 2; i++) put(0, i * .155, .74, 1.8, .045, .14, i % 2 ? '#75433a' : TABLE)
  for (const e of [-1, 1]) { for (const d of [.68, .84]) put(0, e * d, .44, 1.8, .045, .14) }
  for (const a of [-.62, .62]) { put(a, 0, .4, .05, .09, 1.72, '#5b2f29'); put(a, 0, .69, .05, .08, .7, '#5b2f29'); for (const e of [-1, 1]) k.b.add(new THREE.BoxGeometry(.05, .8, .1).rotateX(e * -.52).translate(a, .36, e * .43).rotateY(yaw).translate(x, D, z), '#5b2f29') }
  k.solid(x, z, 1.85, 1.8, yaw, D + .78, D - .5)
}
/** 옆 기둥 파라솔: 검은 받침, 구부러진 팔, 여덟 폭 천 */
function parasol(k: Kit, shades: Shades, px: number, pz: number, x: number, z: number, D: number, cloth: string) {
  const { b } = k, bar = (p: [number, number, number], q: [number, number, number], r: number, tone: string) => { const a = new THREE.Vector3(...p), v = new THREE.Vector3(...q).sub(a), l = v.length(); b.add(new THREE.CylinderGeometry(r, r, l, 8).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(...p), tone) }
  b.add(new THREE.CylinderGeometry(.42, .46, .12, 20).translate(px, D + .06, pz), '#232628'); bar([px, D, pz], [px, D + 2.5, pz], .032, '#4a4540'); bar([px, D + 1.5, pz], [x, D + 2.95, z], .022, '#4a4540')
  const rib = (a: number) => { const p = new THREE.Vector3(x, D + 2.8, z), v = new THREE.Vector3(x + Math.sin(a) * 1.46, D + 2.38, z + Math.cos(a) * 1.46).sub(p), l = v.length(); shades.open.add(new THREE.CylinderGeometry(.012, .012, l, 6).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(p.x, p.y, p.z), '#5b4a40') }; shades.fold(x, D + 2.95, z, cloth)
  shades.open.add(new THREE.ConeGeometry(1.5, .5, 8, 1, true).translate(x, D + 2.65, z), cloth); shades.open.add(new THREE.ConeGeometry(1.49, .5, 8, 1, true).scale(-1, 1, 1).translate(x, D + 2.63, z), cloth); shades.open.add(new THREE.CylinderGeometry(1.5, 1.5, .14, 8, 1, true).translate(x, D + 2.34, z), cloth); shades.open.add(new THREE.CylinderGeometry(.16, .3, .08, 8).translate(x, D + 2.93, z), cloth); shades.open.add(new THREE.SphereGeometry(.04, 8, 6).translate(x, D + 3, z), '#4a4540')
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rib(a) }
  k.solid(px, pz, .5, .5, 0, D + 1.6, D - .5)
}
/** 세로 살 등받이가 남쪽을 등진 벤치 */
function seat(k: Kit, x: number, z: number, D: number) {
  const { b } = k; for (const o of [-.24, -.08, .08]) b.box(1.8, .04, .14, x, D + .44, z + o, BENCH)
  for (const y of [.52, .92]) b.box(1.8, .07, .05, x, D + y, z + .24, BENCH); for (let i = 0; i < 15; i++) b.box(.05, .36, .03, x - .84 + i * .12, D + .72, z + .24, BENCH)
  for (const e of [-.86, .86]) { b.box(.06, .44, .06, x + e, D + .22, z - .26, BENCH); b.box(.06, .95, .06, x + e, D + .48, z + .24, BENCH); b.box(.06, .05, .52, x + e, D + .64, z - .02, BENCH); b.box(.06, .2, .06, x + e, D + .54, z - .26, BENCH) }
  k.solid(x, z, 1.8, .6, 0, D + .46, D - .5)
}
function bin(k: Kit, x: number, z: number, D: number) {
  const { b } = k; b.box(.5, .82, .56, x, D + .45, z, '#1f55a8'); b.add(new THREE.CylinderGeometry(.28, .28, .5, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, D + .86, z), '#3f86cf'); b.box(.02, .22, .34, x + .25, D + .92, z, '#1c2024'); b.box(.02, .09, .34, x + .26, D + .62, z, '#eef2f4'); b.box(.02, .16, .16, x + .26, D + .36, z, '#dfe7ee'); k.solid(x, z, .5, .56, 0, D + 1.1, D - .5)
}
function bamboo(k: Kit, y: number) {
  let seed = 23; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, greens = ['#75823f', '#66773a', '#87904c', '#596b35'], leaf = greens.map(() => [] as number[])
  for (let i = 0; i < 46; i++) { const z = 230.8 + r() * 9.8, x = -204.2 + (r() - .5) * 1.5 - (z > 236 ? .25 : 0), h = 2 + r() * 1.7, lean = (r() - .5) * .5, tilt = (r() - .5) * .5; if (!inRing(x, z, WELL)) continue
    k.b.add(new THREE.CylinderGeometry(.006, .011, h, 5).translate(0, h / 2, 0).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, lean / h, 0, tilt / h, 0)).translate(x, y, z), i % 3 ? '#6f7440' : '#8f8a52')
    for (let j = 0; j < 95; j++) { const f = .32 + r() * .68, a = r() * Math.PI * 2, o = .05 + r() * .34, cx = x + lean * f + Math.cos(a) * o, cz = z + tilt * f + Math.sin(a) * o, cy = y + h * f + (r() - .4) * .25, l = .09 + r() * .08, w = .011, ax = Math.cos(a), az = Math.sin(a), dip = -.05 - r() * .08; leaf[j % 4].push(cx - az * w, cy, cz + ax * w, cx + az * w, cy, cz - ax * w, cx + ax * l, cy + dip, cz + az * l) } }
  leaf.forEach((v, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...v.reduce<number[]>((o, _, j) => { if (j % 9 === 0) o.push(...v.slice(j + 3, j + 6), ...v.slice(j, j + 3), ...v.slice(j + 6, j + 9)); return o }, [])], 3)); g.computeVertexNormals(); k.b.add(g, greens[i]) })
}
