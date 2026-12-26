import * as THREE from 'three'
import { pylon } from './mirae'
import type { Point } from './campus'
import { ROOF_PLANTS, ROWS_FRONT } from './facing'
import { Sheets } from './library'
import { masonry } from './masonry'
import { laid } from './paint'
import type { Kind } from './trees'
import { slab } from './works'
import type { Floor, Kit } from './yards'

/** 도서관 길가: 동쪽 두 단 돌담과 돌계단, 북쪽 산울타리와 차 들어오는 곳.
 *  자리는 항공사진과 거리뷰 열두 방향, 높이는 거리뷰에서 읽었다. 돌담 뒤 안쪽 폭은 나무에 가려 어림 */
const TALL: Point[] = [[-137, 257.6], [-135.8, 255.6], [-135.2, 253], [-135.1, 249]]
const LOW: Point[] = [[-135.1, 249], [-135.3, 236], [-136.2, 229.2]], HIGH: Point[] = [[-135.4, 248.6], [-136.7, 244], [-137.2, 237], [-138.4, 232.2], [-140.6, 229.8]]
const NORTH: Point[] = [[-138.8, 220.4], [-138.9, 216], [-141.1, 198], [-142.8, 181.6], [-144.4, 173.4]]
const WHITE: Point[] = [[-142.4, 217.4], [-143.4, 210], [-145.6, 196], [-147.4, 186]]
const ISLE: Point[] = [[-147.4, 172.9], [-149.8, 174.6], [-152, 178], [-152.4, 181], [-150.6, 181.9], [-148, 180.6], [-146.2, 176.6], [-146, 173.4]]
/** 계단 위 바닥 높이는 계단 아래에서 잰다 */
const FOOT: Point = [-137.45, 224.8], RISE = .158, STEPS = 13

const curb: Point[] = [[-131.3, 266], [-131.2, 257.6], [-131.8, 240], [-133.6, 226], [-136, 216], [-138.6, 198], [-140.2, 181.6], [-141.8, 173.4]]
export const BOOK_FLOORS: { ring: Point[]; look: Floor }[] = [
  { ring: [...NORTH, [-147.4, 186], [-150.6, 191.4], [-147.6, 204], [-150.6, 214], [-143, 221]], look: 'grass' },
  { ring: [[-170.8, 172], [-147.6, 169.4], [-148.2, 172.4], [-150.6, 174.4], [-153.4, 178.4], [-157.4, 184], [-162, 187.8], [-168, 189.4], [-203, 189.4], [-203.4, 185.4], [-200, 182.8], [-180, 181.6], [-171, 181.4]], look: 'asphalt' },
  { ring: [[-150.6, 174.4], [-153.4, 178.4], [-157.4, 184], [-162, 187.8], [-164, 189.8], [-153, 189.8], [-150.4, 192], [-147.4, 186], [-148.6, 182.4], [-152.6, 181.6], [-152, 178]], look: 'pink' },
  { ring: [[-144.4, 173.4], [-141.8, 173.4], [-142.2, 170.8], [-147.6, 171.4], [-147.4, 172.9], [-146, 173.4]], look: 'pink' }, { ring: ISLE, look: 'grass' },
  { ring: [[-214, 179.2], [-171, 173.8], [-171, 181.4], [-180, 181.6], [-200, 182.8], [-203.4, 185.4], [-214, 186]], look: 'grass' },
  { ring: [[-214, 176], [-171, 171], [-171, 173.8], [-214, 179.2]], look: 'stone' },
  { ring: [[-213.6, 183.8], [-204.4, 182.6], [-204, 185.2], [-213.4, 186.6]], look: 'asphalt' },
  { ring: [[-204.4, 182.4], [-199, 181], [-192, 180.4], [-182, 179], [-171, 177.6], [-171, 175.9], [-182, 177.3], [-192.2, 178.7], [-199.6, 179.3], [-205, 180.8]], look: 'pink' },
  { ring: [[-137, 266], ...TALL, ...LOW.slice(1), ...NORTH, ...[...curb].reverse()], look: 'paver' },
]
export const BOOK_CROSS: [number, number, number, number, number, number][] = [[-159.4, 171.5, .09, 1, 21, 1.8], [-147.4, 167.2, 1, -.1, 5.6, 2.6], [-127.8, 260.6, .118, .993, 6, 3.6], [-135, 279.7, .76, -.65, 7.8, 3.6]]
const YELLOW = '#e0b43a', PAINT = '#e9e9e4'
/** 노랑·흰 줄 볼록 횡단보도: 자리, 찻길 방향, 길 폭 */
const HUMP = { at: [-137.2, 183] as Point, u: [.1177, .993] as Point, w: 6.6 }
export const BOOK_LINES: { p: Point[]; w: number; tone: string }[] = [
  { p: [[-133.6, 264.6], [-133.5, 255], [-133.5, 240], [-134.7, 229], [-135.7, 224.5], [-137.4, 216], [-139.8, 198], [-141.3, 183], [-142.9, 174.6]], w: .3, tone: '#bf9a52' }, // 점자띠
  ...[[262, 257], [255, 249], [246.5, 241], [238, 232], [229.5, 224]].map(([a, c]) => ({ p: [a, c].map((z): Point => { const i = Math.max(1, curb.findIndex(p => p[1] <= z)), [p, q] = [curb[i - 1], curb[i]], f = (p[1] - z) / (p[1] - q[1]); return [p[0] + (q[0] - p[0]) * f + .55, z] }), w: .2, tone: YELLOW })), // 턱 옆 끊긴 노란 선
  { p: [[-154.4, 173.4], [-156, 176.6], [-159.6, 180.6], [-164.6, 183.6], [-171, 184.6]], w: .16, tone: YELLOW },
  { p: [[-160.4, 173.6], [-162.4, 177], [-165.8, 179.6], [-170.4, 180.8]], w: .15, tone: PAINT },
  ...[0, 1, 2, 3, 4, 5].map(i => ({ p: [[-170.4 + i * 1.6, 173.8 + (i > 2 ? 0 : .1)], [-169.8 + i * 1.5 + 1.6, 179.9 - i * .72]] as Point[], w: .13, tone: YELLOW })),
  { p: [[-157.4, 173.8], [-158.8, 176.8]], w: .16, tone: PAINT }, { p: [[-159.3, 176.2], [-158.8, 176.9], [-158, 176.6]], w: .16, tone: PAINT },
  { p: [[-151.6, 174.2], [-154.4, 178.4], [-158.2, 184]], w: .13, tone: PAINT },
  // 자전거 자리
  { p: [[-213.4, 186.4], [-213.6, 183.6], [-204.6, 182.4], [-204.4, 185.2], [-213.4, 186.4]], w: .13, tone: YELLOW }, ...[1, 2, 3, 4, 5].map(i => ({ p: [[-213.6 + i * 1.5, 183.6 - i * .2], [-213.4 + i * 1.5, 186.4 - i * .2]] as Point[], w: .11, tone: YELLOW })),
]
export const BOOK_CLEAR: Point[][] = [[[-215, 173], [-170, 168], [-131, 168], [-131, 258], [-152, 258], [-146, 232], [-152, 215], [-152, 190], [-215, 190]]]
/** 산울타리는 잎 덩이를 두 줄로 겹쳐 네모나게 보이게 한다 */
export const BOOK_HEDGES: { line: Point[]; size: number; gap?: number }[] = [{ line: [[-171.6, 174.3], [-209, 178.95]], size: .92, gap: .62 }, { line: [[-172, 175.1], [-209, 179.7]], size: .92, gap: .7 }, { line: [[-203, 184.6], [-196, 184]], size: .7, gap: 1.6 }]
export const BOOK_TREES: [number, number, Kind, number, number?][] = [
  // 도서관 북쪽 기둥 앞: 고깔로 깎은 나무와 둥근 덤불
  [-160.4, 187.6, 5, .62, .95], [-167.4, 188.2, 5, .62, .95], [-162.6, 187.9, 4, .72], [-163.8, 188, 4, .74], [-165.4, 188.1, 4, .66], [-172.4, 188.6, 4, .7],
  // 돌담 사이 소나무와 낮은 나무
  [-136.3, 250.6, 3, 1.15, 1.35], [-137.6, 252.8, 3, 1.05, 1.4], [-136.9, 254.8, 3, 1.1, 1.3], [-136.6, 247.4, 3, 1, 1.35], [-136.1, 241.8, 6, .55], [-136.4, 233.4, 3, 1.05, 1.45], [-137.6, 231, 3, .95, 1.4], [-141.6, 235, 0, .55], [-141.6, 232.4, 5, .6], [-140, 227.4, 5, 1.15, 1.1],
  // 계단 북쪽
  // 하얀 담 앞 잔디에 소나무 다섯, 그 북쪽은 담을 덮은 큰 향나무. 2026년 거리뷰 두 자리에서 줄기 방향으로 잰 자리
  ...[[-139.7, 213.6], [-140.2, 210.4], [-140.7, 207.2], [-141.1, 204], [-141.6, 200.8]].map(([x, z], i): [number, number, Kind, number, number] => [x, z, 16, .94 + i * 5 % 4 * .05, 1 + i % 3 * .05]),
  [-140.4, 218.2, 0, .5], [-140.2, 216.6, 5, .8, 1.05], [-141, 215.2, 5, .62, .95], [-146.2, 210, 0, .62], [-146.6, 204.6, 0, .7],
  ...[[-143, 197.4], [-143.6, 194.4], [-143.9, 191.2], [-144.4, 188], [-144.8, 185]].flatMap(([x, z], i) => [[0, 0, 1.9], [-1, .9, 1.6], [.5, -1.1, 1.45], [-1.1, -.8, 1.7]].map(([dx, dz, s], j): [number, number, Kind, number, number] => [x + dx, z + dz, 13, s * (1.1 + (i * 3 + j) % 4 * .07), .92 + (i + j * 2) % 3 * .1])), ...[[-142.2, 196], [-142.6, 193], [-142.9, 189.6], [-143.4, 186.4], [-143.9, 183.4]].map(([x, z], i): [number, number, Kind, number] => [x, z, 4, .8 + i * 3 % 4 * .1]), [-147.4, 192.6, 0, .95], [-149, 188.6, 0, .85],
  // 들머리 섬
  [-149.8, 177, 3, 1.05, 1.45], [-147.8, 175.4, 3, 1.1, 1.4], [-146.8, 183.6, 0, .85], [-149.4, 184.6, 0, .72],
  // 북쪽 산울타리 뒤 은행나무
  ...[-174.6, -181.4, -188, -195, -202, -208.6].map((x, i): [number, number, Kind, number] => [x, 178.1 - (x + 174) * .115, i % 3 === 1 ? 0 : 2, 1.02 + i * 7 % 4 * .06]),
]

/** 도서관 동쪽 벽을 따라 남북으로 이어지는 벽돌길. 준공 사진과 1층 평면도, 2026년 거리뷰로 확인. 북쪽 끝 비탈과 남쪽 높이 차는 어림 */
const PATH: [number, number, number][] = [[258, -152.6, -138.8], [252, -152.6, -138.8], [247.6, -150, -138.8], [240, -147.2, -138.8], [238.4, -147.6, -142.9], [235, -149, -142.9], [230, -150.6, -142.9], [224, -152.6, -143.4], [217.6, -152.9, -146.8], [211, -153, -146.8], [204, -153.4, -146.8]]
function backPath(k: Kit, plaza: number) {
  const high = k.soil(-153, 254) + .02, low = plaza + .02, NORTH_Z = 217.6, END = 204
  const edge = (z: number): Point => { const i = Math.max(1, PATH.findIndex(r => r[0] <= z)), [z0, w0, e0] = PATH[i - 1], [z1, w1, e1] = PATH[i], f = (z0 - z) / (z0 - z1); return [w0 + (w1 - w0) * f, e0 + (e1 - e0) * f] }
  const y = (x: number, z: number) => z >= 252 ? high : z > 240 ? low + (high - low) * (z - 240) / 12 : z >= NORTH_Z ? low : low + (k.soil(x, END) + .02 - low) * Math.min(1, (NORTH_Z - z) / (NORTH_Z - END))
  // 윗면: 두 걸음마다 끊어 문양을 입힌다
  const lines = [...new Set([...PATH.map(r => r[0]), ...Array.from({ length: 27 }, (_, i) => 256 - i * 2)])].sort((a, c) => c - a), spot: number[] = [], uv: number[] = [], index: number[] = [], M = 4
  lines.forEach((z, j) => { const [w, e] = edge(z); for (let i = 0; i <= M; i++) { const x = w + (e - w) * i / M; spot.push(x, y(x, z), z); uv.push(x / 2.7, z / 2.7); if (j && i) { const a = (j - 1) * (M + 1) + i, c = a + M + 1; index.push(a - 1, a, c - 1, a, c, c - 1) } } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(spot, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); k.out.push(new THREE.Mesh(g, laid('slab')))
  // 붉은 띠와 짙은 회색 띠가 길을 가로지른다
  for (let z = 256, i = 0; z > 206; z -= 2.6, i++) { const d = i % 3 === 2 ? .9 : .45, a = edge(z), c = edge(z - d); k.face([[a[0], y(a[0], z) + .012, z], [a[1], y(a[1], z) + .012, z], [c[1], y(c[1], z - d) + .012, z - d], [c[0], y(c[0], z - d) + .012, z - d]], i % 2 ? '#8b8580' : '#c4927f') }
  for (let i = 1; i < PATH.length; i++) { const [z0, w0, e0] = PATH[i - 1], [z1, w1, e1] = PATH[i]; k.deck([[w0 - .4, z0 + .05], [e0, z0 + .05], [e1, z1], [w1 - .4, z1]], y) } // 이음매와 도서관 벽 밑을 겹쳐 틈으로 빠지지 않게
  // 북쪽 비탈 옆 낮은 돌담
  const tone = '#a9a59b'; for (const [z0, z1] of [[217.6, 211], [211, 204]]) k.lean([-146.65, z0], [-146.65, z1], .3, y(-146.8, z0) + .4, y(-146.8, z1) + .4, tone, undefined, { from: k.soil(-146.6, 211) - .6, cap: '#c3bfb4' }); k.lean([-146.65, 217.5], [-143.3, 217.5], .3, plaza + .4, plaza + .4, tone, undefined, { from: k.soil(-145, 217) - .6, cap: '#c3bfb4' })
  // 계단집 남쪽: 지하에 빛을 들이는 낮은 유리 지붕
  { const x0 = -142.8, x1 = -139.8, z0 = 248.8, z1 = 257.2, top = high + .42, mid = (x0 + x1) / 2; k.b.volume([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], plaza - .4, top, '#c9c2b2'); for (const s of [-1, 1]) { const x = mid + s * (x1 - x0) / 2; k.face(s < 0 ? [[x, top, z1], [mid, top + .5, z1], [mid, top + .5, z0], [x, top, z0]] : [[mid, top + .5, z1], [x, top, z1], [x, top, z0], [mid, top + .5, z0]], '#a9c0bd'); for (let i = 0; i <= 6; i++) { const z = z0 + (z1 - z0) * i / 6; k.b.add(slab([mid, z], [x, z], .07, [top + .46, top - .04], [top + .54, top + .04]), '#d8d0bd') } }
    for (const [z, d] of [[z0, -1], [z1, 1]]) k.face(d > 0 ? [[x0, top, z], [x1, top, z], [mid, top + .5, z], [mid, top + .5, z]] : [[x1, top, z], [x0, top, z], [mid, top + .5, z], [mid, top + .5, z]], '#93aaa7'); k.solid(mid, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, top + .5, plaza - 1) }
}

export function humanBookside(k: Kit) {
  const s = new Sheets(), walk = k.y, foot = walk(...FOOT), plaza = foot + RISE * STEPS, mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
  const { stone, soil } = masonry(k, s, 'pale', true)

  { const y = Math.min(k.y(...ROWS_FRONT[0]), k.y(...ROWS_FRONT[1])); for (const [x, h, z, kind, size] of ROOF_PLANTS) k.grow(x, y + h, z, kind, size) } // 길 건너 옥상 마당

  // 남쪽: 높은 한 단이 두 단으로 갈라진다
  const top = plaza + .25, bench = (p: Point) => walk(...p) + .85
  stone(TALL, () => top); stone(LOW, bench); stone(HIGH, () => plaza + .12)
  soil(LOW, [[-135.4, 248.6], [-136.6, 244], [-137.1, 237], [-138.3, 232.2], [-139.4, 230.2]], p => bench(p) - .04, p => walk(...p) + .95, 9)
  { const y = bench([-136.2, 229.2]); stone([[-136.2, 229.2], [-138.6, 229.5]], () => y); stone([[-138.6, 229.5], [-140.6, 229.8]], () => plaza + .12) }
  // 계단 위 마당과 나무 자리
  k.platform([[-143.3, 222.2], [-141, 230], [-138.8, 232.5], [-137.6, 237], [-137.1, 244], [-135.8, 248.7], [-135.6, 253], [-136.2, 255.5], [-137.4, 257.4], [-150.4, 257.4], [-146.6, 247], [-145, 239], [-147.6, 232], [-151, 225], [-152.9, 217.6], [-143.4, 217.6]], plaza, 'stone', '#8f8f8a', 3)
  // 화분, 계단과 마당 사이에 벌어진 틈. 북쪽 돌 칸은 흙을 채운다
  k.platform([[-142.9, 225], [-142.1, 225], [-141.9, 226.4], [-141.5, 228], [-140.7, 229.6], [-141, 230.4]], plaza - .012, 'stone', '#8f8f8a', 1.6)
  for (const [ring, y] of [[[[-143.5, 217.5], [-141.2, 217.5], [-141.2, 220.9], [-143.5, 221.7]], plaza + .05], [[[-141, 229.8], [-138.5, 229.5], [-137.9, 233], [-138.8, 233], [-141, 230.4]], bench([-136.2, 229.2]) - .03]] as [Point[], number][]) { k.b.volume(ring, y - 1, y, '#7f8a4d'); k.deck(ring, () => y) }
  { const bed: Point[] = [[-135.2, 248.7], [-137, 244], [-137.5, 237], [-138.7, 232.5], [-140.8, 230.2], [-142.8, 232], [-142.8, 238.4], [-138.7, 238.4], [-138.7, 257.3], [-137.3, 257.3], [-136.1, 255.5], [-135.5, 253]]; k.b.volume(bed, plaza - .3, plaza + .07, '#7f8a4d'); k.deck(bed, () => plaza + .07) }
  backPath(k, plaza)
  for (let z = 240; z < 250; z += 2.1) k.grow(-137.6, plaza + .05, z, 4, .8)
  k.tiers(-137.5, 224.1, 3.6, STEPS, .35, RISE, Math.atan2(.95, -.31), '#aeaba3', 1.2, foot)
  // 계단 남쪽: 둥글게 나온 돌 화분과 향나무
  { const face: Point[] = [[-138, 225.85], [-137.2, 226.5], [-136.6, 227.8], [-136.9, 229.2]], rear: Point[] = [[-142.2, 224.9], [-142, 226.4], [-141.6, 228], [-140.8, 229.6]], rise = (p: Point) => Math.max(plaza - .7, walk(...p) + 1.1)
    stone(face, rise); stone([[-138, 225.85], [-142.1, 224.5]], p => p[0] > -139 ? rise(p) : plaza + .3); soil(face, rear, p => rise(p) - .04, () => plaza + .1, 4)
    for (const [x, z] of [[-138, 227], [-137.8, 228.4], [-139.2, 226.6], [-139, 228.8]]) k.grow(x, plaza - .5, z, 4, .62) }
  // 북쪽: 낮은 돌담, 풀밭, 하얀 담
  const line = (p: Point) => walk(...p) + .8, wall = (p: Point) => Math.max(plaza + .1, walk(...p) + (p[1] < 187 ? .9 : 1.95))
  const rim = (p: Point) => walk(...p) + .42 + .53 * Math.max(0, Math.min(1, (p[1] - 181) / 5))
  stone(NORTH, line); stone([[-138.8, 220.4], [-143.3, 221.6]], p => p[0] > -140 ? line(p) : plaza + .1); stone([[-141.2, 220.8], [-141.1, 217.4], [-143.4, 217.4]], () => plaza + .1)
  soil(NORTH.slice(0, 4), [[-142.6, 220.8], ...WHITE], p => line(p) - .04, p => walk(...p) + .95, 20); soil(NORTH.slice(3), [[-147.4, 186], [-147.8, 181], [-146.2, 176.6], [-146, 173.4]], p => line(p) - .04, rim, 6); stone([NORTH[4], [-146, 173.4]], p => p[0] > -145 ? line(p) : rim(p)); k.lean([-147.4, 186], [-147.8, 181], .25, wall([-147.4, 186]), rim([-147.8, 181]) + .1, '#d9d7d0')
  for (let i = 1; i < WHITE.length; i++) k.lean(WHITE[i - 1], WHITE[i], .25, wall(WHITE[i - 1]), wall(WHITE[i]), '#d9d7d0')
  for (const [x, z] of [[-139.8, 218.6], [-139.9, 216.9], [-139.8, 213], [-142, 218.4], [-142.4, 219.8]]) k.grow(x, x < -141 ? plaza + .1 : line([x, z]) - .1, z, 4, .42)
  // 전봇대와 전깃줄, 멈춤 표지. 2026년 거리뷰, 줄 높이는 어림
  { const posts: Point[] = [[-131.8, 252.6], [-132.9, 232], [-136.2, 213.4], [-138.9, 193.6]]; for (const [x, z] of posts) pylon(k, x, z, false); for (let i = 1; i < posts.length; i++) for (const [up, off] of [[9.7, -.8], [9.7, .8], [8.2, .1]]) { const [a, c] = [posts[i - 1], posts[i]], ya = walk(...a) + up, yc = walk(...c) + up; for (let j = 0; j < 6; j++) { const at = (f: number): [Point, number] => [[a[0] + (c[0] - a[0]) * f + off, a[1] + (c[1] - a[1]) * f], ya + (yc - ya) * f - 2.4 * f * (1 - f)], [p, y] = at(j / 6), [q, e] = at((j + 1) / 6); k.b.add(slab(p, q, .035, [y, e], [y + .035, e + .035]), '#2b2d2f') } }
    const x = -132.1, z = 258.4, y = walk(x, z), face = (r: number, d: number, tone: string) => k.b.add(new THREE.CylinderGeometry(r, r, .03, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(x, y + 2.3, z + d), tone); k.b.add(new THREE.CylinderGeometry(.035, .035, 2.6, 8).translate(x, y + 1.3, z), '#b9bdbd'); face(.42, .05, '#f3f3f0'); face(.39, .07, '#c3262c'); k.sign('정지', x, z + .1, 2.42, .24, 0, '#ffffff', undefined, y); k.sign('STOP', x, z + .1, 2.15, .18, 0, '#ffffff', undefined, y); k.solid(x, z, .2, .2, 0, y + 2.6, y - 1) }

  // 북쪽 끝, 돌담 위 깎은 산울타리. 그 남쪽은 떨기 없이 트인 잔디다
  { const row: Point[] = [[-143.7, 181.8], [-145, 175.2]]
    for (let i = 1; i < row.length; i++) { const [a, c] = [row[i - 1], row[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(d / 1.9), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let j = 0; j < n; j++) { const p = mix(a, c, j / n), q = mix(a, c, (j + 1) / n), y = [line(p), line(q)]; k.b.add(slab(p, q, .85, [y[0] - 1.1, y[1] - 1.1], [y[0] + .78, y[1] + .78]), (i + j) % 2 ? '#557a35' : '#5b8139'); k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / n, .85, yaw, Math.max(...y) + .8, y[0] - 1)
      for (const [f, e] of [[.17, -.22], [.5, .2], [.83, -.2]]) { const g = mix(p, q, f); k.grow(g[0] + e, y[0] + (y[1] - y[0]) * f + .42, g[1], 4, .4); k.grow(g[0] + .34, y[0] + (y[1] - y[0]) * f - .1, g[1] + .1, 4, .4) } } } }
  // 볼록 횡단보도
  { const { at: [x, z], u, w } = HUMP, spot = (t: number, v: number): Point => [x + u[0] * t - u[1] * v, z + u[1] * t + u[0] * v], rows = [[-1.9, .02], [-1.1, .1], [1.1, .1], [1.9, .02]], lift = (t: number) => Math.abs(t) < 1.1 ? .1 : .02 + .08 * Math.max(0, 1.9 - Math.abs(t)) / .8
    const patch = (v0: number, v1: number, up: number, tone: string) => { for (let i = 1; i < rows.length; i++) { const [[t0, h0], [t1, h1]] = [rows[i - 1], rows[i]]; k.face(([[t0, v0, h0], [t0, v1, h0], [t1, v1, h1], [t1, v0, h1]]).map(([t, v, h]): [number, number, number] => { const p = spot(t, v); return [p[0], k.soil(...p) + h + up, p[1]] }), tone) } }
    const n = 12; for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n; patch(a, a + w / n, 0, '#77736b'); patch(a + .05, a + w / n - .05, .012, i % 2 ? PAINT : YELLOW) }
    k.deck([spot(-1.9, -w / 2), spot(1.9, -w / 2), spot(1.9, w / 2), spot(-1.9, w / 2)], (px, pz) => k.soil(px, pz) + lift((px - x) * u[0] + (pz - z) * u[1])) }

  // 들머리 섬: 낮은 돌 테두리, 등과 깃발
  stone([...ISLE, ISLE[0]], p => walk(...p) + .45, p => walk(...p) - .4, .36); soil([ISLE[0], ISLE[1], ISLE[2], ISLE[3]], [ISLE[7], ISLE[6], ISLE[5], ISLE[4]], p => walk(...p) + .4, p => walk(...p) + .4, 4)
  k.lamp(-153, 182.6, .6)
  // 북쪽 산울타리: 네모나게 깎았다
  { const a: Point = [-172, 174.6], c: Point = [-209, 179.15], n = 19, yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let i = 0; i < n; i++) { const p = mix(a, c, i / n), q = mix(a, c, (i + 1) / n), y = [walk(...p), walk(...q)]; k.b.add(slab(p, q, .9, [y[0] - .3, y[1] - .3], [y[0] + 1.2, y[1] + 1.2]), i % 2 ? '#557a35' : '#5b8139'); k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 2.1, 1.15, yaw, y[0] + 1.4, y[0] - 1) } }
  // 벽돌 길 옆 긴 돌 걸상 셋, 자전거 자리와 푸른 팻말
  for (const [x, z] of [[-200.4, 178.6], [-195.6, 178], [-190.8, 177.4]]) k.box(x, z, 2.3, .48, .5, '#aeaaa0', -.12, 0, true)
  for (let i = 0; i < 6; i++) { const x = -212.7 + i * 1.5, z = 184.2 - i * .2, y = walk(x, z); for (const e of [-.52, .52]) k.b.add(new THREE.TorusGeometry(.31, .025, 6, 20).rotateY(Math.PI / 2).translate(x, y + .34, z + e), '#25282a'); const tone = ['#c9cdd0', '#2f5f9c', '#d7d9d6', '#3a3d40', '#b9423a', '#dfe2e0'][i]; k.b.box(.04, .04, .72, x, y + .62, z - .02, tone); k.b.box(.04, .34, .04, x, y + .5, z + .2, tone); k.b.box(.04, .5, .04, x, y + .58, z - .42, tone); k.b.box(.14, .06, .24, x, y + .78, z + .24, '#1f2224'); k.b.box(.5, .04, .04, x, y + .92, z - .42, '#1f2224') }
  { const x = -208.6, z = 182.2, y = walk(x, z); k.b.box(.05, 1.5, .05, x, y + .75, z, '#9aa0a2'); k.b.box(.75, .95, .04, x, y + 1.35, z + .03, '#2560b5'); k.b.box(.5, .4, .02, x, y + 1.4, z + .06, '#eef1f4') }
  // 지하주차장 들머리: 하얀 담, 차단기, 안내 기둥
  { const side: Point[] = [[-180, 181.8], [-190, 182.1], [-199, 182.9], [-202.4, 184.8], [-203.6, 188.6]]; for (let i = 1; i < side.length; i++) k.lean(side[i - 1], side[i], .28, walk(...side[i - 1]) + .95, walk(...side[i]) + .95, '#dcdad2', undefined, { cap: '#efeee9' })
    for (const [x, z, dir] of [[-178.6, 185.2, 1], [-175.4, 185.2, -1]]) { const y = walk(x, z); k.b.box(.4, 1.1, .5, x, y + .55, z, '#33383c'); k.b.box(.08, .09, 3, x, y + 1, z + dir * 1.7, '#e8e6df'); k.solid(x, z, .4, .5, 0, y + 1.1, y - 1) }
    const y = walk(-177, 185.2); k.b.box(2.6, .16, .7, -177, y + .08, 185.2, '#c9c7c0'); k.b.box(.5, 1.6, .35, -177, y + .9, 185.2, '#2c3338') }
  // 주차 안내소: 하늘색 띠 지붕
  { const x = -181.6, z = 184.4, y = walk(x, z); k.b.box(2.3, 2.3, 1.7, x, y + 1.15, z, '#e9ebea'); k.b.box(2.34, 1, 1.5, x, y + 1.5, z, '#33434a'); k.b.box(1.8, 1, 1.74, x, y + 1.5, z, '#33434a'); k.b.box(3, .5, 2.3, x, y + 2.55, z, '#2f6fb3'); k.b.box(2.8, .06, 2.1, x, y + 2.83, z, '#e6e8e6'); k.solid(x, z, 2.4, 1.8, 0, y + 2.8, y - 1) }
  // 건물 앞 둥근 향나무
  for (const [x, z] of [[-160.4, 187.6], [-167.4, 188.2]]) { const y = walk(x, z); k.solid(x, z, 1, 1, 0, y + 2.6, y - 1) }
  for (const [x, z] of [[-149.6, 185.6], [-154, 185.4], [-158.4, 185.6], [-162.8, 185.8]]) { const y = walk(x, z); for (let i = 0; i < 5; i++) k.b.box(.13, .16, .13, x, y + .08 + i * .16, z, i % 2 ? '#e9e6e0' : '#d8452f') }
  k.out.push(...s.finish())
}
