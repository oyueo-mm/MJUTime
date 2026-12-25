import * as THREE from 'three'
import { toShape } from './builder'
import type { Point } from './campus'
import { inRing } from './geo'
import { grained } from './grain'
import type { Sheets } from './library'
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
const WOOD = '#8f6754', CORTEN = '#5f3b33', BENCH = '#55342d', TABLE = '#6d3a32', FRAME = '#59625f'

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

  // 벽을 따라 놓인 나무 탁자와 옆에 기둥을 세운 파라솔. 서쪽 난간 앞에도 둘
  for (const [z, turn] of [[232.9, .35], [238.8, -.06], [242.7, .05], [247.8, -.04], [253, -.3]]) { const i = back.findIndex(p => p[1] >= z), x = back[i][0]; const reach = z > 252 ? 2.6 : 1.62; picnic(k, x - reach, z + .5, D, Math.PI / 2 + turn); parasol(k, x - .75, z - .9, x - reach + .2, z + .3, D, '#83675b') }
  for (const [z, pole] of [[232.3, 230.8], [236.6, 235.1]]) { picnic(k, -209.5, z, D, Math.PI / 2 - .05); parasol(k, -211.4, pole, -209.4, z - .1, D, '#d9d3c6') }

  // 남쪽 가장자리: 낮은 벽돌 화단, 붉은 철판, 등받이를 난간에 댄 벤치. 가운데는 비어 있다
  const bed = (x0: number, x1: number, z0: number, tone: string, h: number, size = .5) => { b.box(x1 - x0, h, 1.25, (x0 + x1) / 2, D + h / 2, z0 + .63, tone); b.box(x1 - x0 - .24, .05, 1, (x0 + x1) / 2, D + h, z0 + .63, '#5a4a34'); if (tone !== CORTEN) for (let y = .1; y < h; y += .1) b.box(x1 - x0 + .01, .012, 1.26, (x0 + x1) / 2, D + y, z0 + .63, '#8f7a58'); for (let x = x0 + .5, i = 0; x < x1 - .25; x += .72, i++) k.grow(x, D + h - .06, z0 + .6 + (i % 2 ? .1 : -.08), 4, size * (1 + i * 3 % 4 * .06)); k.blocks.push({ ring: rect(x0, z0, x1, z0 + 1.25), top: D + 1.1, bottom: D - 1 }) }
  bed(-232.8, -229.4, 255.2, '#b39c74', .42); bed(-225.4, -219.3, 255.2, '#b39c74', .42); bed(-218.6, -214.1, 255.2, CORTEN, .72); bed(-206, -201.8, 255.15, '#b39c74', .4, .54)
  for (const [x, w] of [[-232.9, 1.7], [-225.5, 1.45], [-218.8, 1.4]]) { b.box(.1, 1.3, w, x, D + .65, S - w / 2, CORTEN); k.blocks.push({ ring: rect(x - .06, S - w, x + .06, S), top: D + 1.3, bottom: D - 1 }) }
  for (const x of [-228.5, -226.5, -212.6, -209.6, -207.5, -200.6, -198.6]) seat(k, x, 255.98, D)
  // 둥근 불이 든 네모 등
  for (const [x, z] of [[-229.1, 255.7], [-206.4, 255.6]]) { b.box(.34, 1.25, .3, x, D + .62, z, '#5f6263'); b.add(new THREE.CylinderGeometry(.115, .115, .03, 20).rotateX(Math.PI / 2).translate(x, D + 1, z - .15), '#f2efe2'); k.lights.push([x, z - .4]); k.solid(x, z, .34, .3, 0, D + 1.25, D - .5) }
  // 파란 쓰레기통 두 쌍: 다리가 마당으로 꺾이는 난간 안쪽과 서쪽 난간 앞
  for (const [x, z] of [[-209.15, 249.4], [-209.1, 248.75], [-211.9, 239.6], [-211.85, 240.25]]) bin(k, x, z, D)
  // 접어 둔 주름문
  for (let i = 0; i < 8; i++) { const x = -246.6 + i * .11; for (const z of [255.1, 255.75]) b.box(.03, .95, .03, x, D + .5, z, '#c3c9ca'); b.add(new THREE.TorusGeometry(.325, .016, 6, 12, Math.PI).rotateY(Math.PI / 2).translate(x, D + .97, 255.42), '#c3c9ca') } k.solid(-246.2, 255.42, .9, .7, 0, D + 1.2, D - .5)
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
function parasol(k: Kit, px: number, pz: number, x: number, z: number, D: number, cloth: string) {
  const { b } = k, bar = (p: [number, number, number], q: [number, number, number], r: number, tone: string) => { const a = new THREE.Vector3(...p), v = new THREE.Vector3(...q).sub(a), l = v.length(); b.add(new THREE.CylinderGeometry(r, r, l, 8).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(...p), tone) }
  b.add(new THREE.CylinderGeometry(.42, .46, .12, 20).translate(px, D + .06, pz), '#232628'); bar([px, D, pz], [px, D + 2.5, pz], .032, '#4a4540'); bar([px, D + 1.5, pz], [x, D + 2.95, z], .022, '#4a4540'); bar([px, D + 2.5, pz], [px + (x - px) * .55, D + 2.45, pz + (z - pz) * .55], .018, '#4a4540')
  b.add(new THREE.ConeGeometry(1.5, .5, 8, 1, true).translate(x, D + 2.65, z), cloth); b.add(new THREE.ConeGeometry(1.49, .5, 8, 1, true).scale(-1, 1, 1).translate(x, D + 2.63, z), cloth); b.add(new THREE.CylinderGeometry(1.5, 1.5, .14, 8, 1, true).translate(x, D + 2.34, z), cloth); b.add(new THREE.CylinderGeometry(.16, .3, .08, 8).translate(x, D + 2.93, z), cloth); b.add(new THREE.SphereGeometry(.04, 8, 6).translate(x, D + 3, z), '#4a4540')
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; bar([x, D + 2.8, z], [x + Math.sin(a) * 1.46, D + 2.38, z + Math.cos(a) * 1.46], .012, '#5b4a40') }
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
