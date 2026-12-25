import * as THREE from 'three'
import type { Point } from '../campus'
import type { Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { grove, kerb, line, row } from './draw'
import { arc, side } from './side'

/** 원본 지도의 네모 세 채. 창고와 매점으로 새로 그린다 */
export const SHED_OSM = new Set(['778045650', '778045651', '778045635'])
/** 야외극장 객석: 가운데와 안팎 반지름, 각도. 항공사진에서 읽음 */
const X = -166, Z = 243, IN = 35, OUT = 55.6, A0 = 147, A1 = 219, ROWS = 15, RISE = .3
const ring = (r0: number, r1: number, a0 = A0, a1 = A1): Point[] => [...arc(X, Z, r0, a0, a1, 14), ...arc(X, Z, r1, a1, a0, 14)]
const spot = (r: number, a: number): Point => arc(X, Z, r, a, a, 1)[0], FLAT: Point[] = [[-164, 233], [-170, 262], [-186, 266], ...arc(X, Z, IN, 156, 219, 8), [-184, 216], [-172, 226]]

export const theatrePads: Survey[] = [
  { ring: ring(IN - 1, OUT + 3), from: [-196, 243], soft: 5, spots: [150, 160, 170, 180, 190, 200, 210, 218].flatMap(a => [IN - 1, 39, 43, 47, 51, 55, 58.6].map((r): [number, number, number] => [...spot(r, a), Math.max(0, Math.min(1, (r - IN) / (OUT - IN))) * ROWS * RISE])) },
  { ring: FLAT, from: [-196, 243], soft: 4, spots: [[-190, 243, 0], [-180, 230, .2], [-180, 255, 0], [-170, 243, .1], [-196, 230, 0], [-196, 255, 0]] },
  { ring: [[-159, 257], [-145, 228], [-120, 241], [-133, 274]], from: [-140, 250], soft: 4, spots: [[-140, 250, 0]] },
  { ring: [[-101, -72], [-91, -79], [-80, -80], [-68, -60], [-78, -52], [-86, -48], [-94, -56]], from: [-88, -64], soft: 5, spots: [[-88, -64, 0], [-95, -70, .5], [-75, -62, -.4]] },
]

/** 뒤쪽 기울어진 기둥 넷에 줄로 매단 흰 판 지붕의 무대. 높이는 어림 */
function stage(k: Kit) {
  const { b } = k, y = k.y(-186, 243), top = y + .9, low = top + 6.9, roof: Point[] = [[-185, 231.6], [-178, 239], [-177.6, 249.6], [-188, 254.4], [-192.2, 248.6], [-189, 239]], WHITE = '#f1f2ef'
  k.platform([[-190.7, 233.5], [-184.8, 229], [-177.2, 238.6], [-177.2, 249.6], [-188, 254.6], [-192.8, 248.8]], top, 'stone', '#e2e2dc', 1.6)
  b.volume(roof, low + .5, low + 1, WHITE); b.volume(roof.map(([x, z]): Point => [x + (-183.6 - x) * .12, z + (243.6 - z) * .12]), low, low + .5, '#dfe1de')
  // 앞에 나란한 흰 판 넷
  for (let i = 0; i < 4; i++) k.box(-181.2 + i * .92, 235 + i * 1.2, .26, 3.3, .95, WHITE, -.65, top - k.y(-181.2 + i * .92, 235 + i * 1.2), true)
  // 기둥과 줄
  const bar = (a: [number, number, number], c: [number, number, number], r: number, tone: string, n: number) => { const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); b.add(g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), tone) }
  for (const z of [240.4, 242.6, 244.8, 247]) { const head: [number, number, number] = [-173.6, low + 3.6, z]; bar([-177.2, y - .4, z], head, .24, '#e6e9e8', 8); for (const x of [-187.6, -182.4]) bar(head, [x, low + 1, z + (z - 243.7) * .5], .035, '#cfd4d4', 3) }
  // 뒤 콘크리트 방
  k.box(-176.2, 244, 2.2, 4.6, 11, '#aaa79f', 0, 0, true); k.box(-177.6, 238.8, .45, low - top + .9, .9, WHITE, 0, 0, true); k.box(-177.6, 249.2, .8, low - top + .9, .8, WHITE, 0, 0, true)
}
function build(k: Kit) {
  stage(k)
  // 잔디 객석: 줄마다 낮은 돌턱
  const low = k.y(-196, 243)
  for (let i = 0; i <= ROWS; i++) { const r = IN + (OUT - IN) * i / ROWS, p = arc(X, Z, r, A0 + (i > ROWS - 2 ? 0 : 1), A1, 26); for (let j = 1; j < p.length; j++) { const [a, c] = [p[j - 1], p[j]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; k.b.box(d + .04, .5, i ? .34 : .6, m[0], low + RISE * i - (i ? .16 : .06), m[1], i ? '#98a47c' : '#d8d6cc', -Math.atan2(c[1] - a[1], c[0] - a[0])) } }
  // 숲속 단층 건물: ㄷ자 지붕과 콘크리트 마당. 벽과 높이는 어림
  { const G = k.y(-140, 250), f = side([-157, 257], [-132, 271], [-140, 250], G), wall = '#d3cdbf', slate = '#6c8080', block = (m0: number, m1: number, k0: number, k1: number, h: number) => { f.box(k.b, m0, m1, -1, h, k0, k1, wall); k.blocks.push({ ring: f.quad(m0, m1, k0, k1), top: G + h, bottom: G - 1 }); const mid = (k0 + k1) / 2, half = (k1 - k0) / 2 + .5; for (const s of [-1, 1]) { const p = (m: number, q: number, y: number): [number, number, number] => { const [x, z] = f.at(m, q); return [x, G + y, z] }; k.face([p(m0 - .5, mid, h + 1.5), p(m1 + .5, mid, h + 1.5), p(m1 + .5, mid + s * half, h), p(m0 - .5, mid + s * half, h)], slate) } for (const m of [m0, m1]) { const [a, c, t] = [f.at(m, k0), f.at(m, k1), f.at(m, mid)]; k.face([[a[0], G + h, a[1]], [c[0], G + h, c[1]], [t[0], G + h + 1.42, t[1]], [t[0], G + h + 1.42, t[1]]], wall) } }
    block(0, 28.4, 0, 8.4, 4.4); block(0, 14, 8.4, 18.2, 4.4); block(0, 13.6, 19.4, 28.6, 4)
    // 마당 쪽: 회색 띠 아래 칸마다 트인 앞면
    f.box(k.b, 14.1, 28.5, 0, 3.1, 8.36, 8.46, '#2b3336'); f.box(k.b, 14, 28.6, 3.1, 4.7, 8.3, 9.3, '#78858c'); for (let i = 0; i < 5; i++) f.box(k.b, 14.1 + i * 3.55, 14.3 + i * 3.55, 0, 3.1, 9, 9.2, '#6a757b')
    for (const q of [11, 15.4]) f.box(k.b, 13.96, 14.08, .9, 2.6, q - 1.2, q + 1.2, '#3d6167'); f.box(k.b, 13.56, 13.7, 0, 3, 21.6, 26, '#7e8b8d')
    for (const m of [3, 8, 13, 18, 23]) f.box(k.b, m - 1, m + 1, 1.2, 2.6, -.06, .02, '#3d6167'); k.wall([f.at(-1.6, -1), f.at(-1.6, 30), f.at(14, 30)], 1.6, '#bfbab0', { thick: .3 }) }
  // 산기슭 창고 네 채
  { const shed = (x: number, z: number, w: number, d: number, h: number, roof: string, wall: string) => { const yaw = .58, y = k.y(x, z); k.box(x, z, w, h, d, wall, yaw, 0, true); const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, e: number, u: number): [number, number, number] => [x + a * c + e * s, y + u, z - a * s + e * c]; for (const e of [-1, 1]) k.face([at(-w / 2 - .3, 0, h + .9), at(w / 2 + .3, 0, h + .9), at(w / 2 + .3, e * (d / 2 + .3), h), at(-w / 2 - .3, e * (d / 2 + .3), h)], roof); for (const a of [-1, 1]) k.face([at(a * w / 2, -d / 2, h), at(a * w / 2, d / 2, h), at(a * w / 2, 0, h + .85), at(a * w / 2, 0, h + .85)], wall) }
    shed(-93, -70.4, 8.4, 7.8, 2.8, '#b0553d', '#cfc8b8'); shed(-77.8, -63.8, 7.8, 13.6, 3.2, '#66757a', '#b9bcb6'); shed(-84.4, -56.4, 8.4, 8, 3, '#66757a', '#b9bcb6'); shed(-85, -77, 8, 3.4, 2.4, '#b9c4bf', '#a9a59a')
    k.box(-109.4, -74.6, 4, 2.4, 3.2, '#e2e4e0', 0, 0, true); k.box(-99, -49.6, 3.4, 1.6, 5, '#3f78b4', .06, 0, true); k.box(-102.6, -55.4, 5, .3, 2.6, '#dcd9cf', .2) }
  // 숲속에 남은 콘크리트 바닥
  { const p: Point[] = [[-238, -14], [-227, -26], [-216.6, -18.6], [-225, -2.6]]; k.platform(p, Math.max(...p.map(q => k.y(...q))) + .2, 'stone', '#8f8f86', 5) }
}
export const theatre: Partial<Yard> = {
  floors: [
    { ring: ring(OUT, OUT + 3), look: 'sand' }, { ring: [...arc(X, Z, IN - .3, 150, 219, 10), [-184, 222], [-178, 231], [-176, 252], [-186, 262]], look: 'grass' },
    { ring: [[-186.4, 221.4], [-176, 210.8], [-168, 217], [-162, 212.6], [-150, 209], [-149, 213], [-164, 219], [-167, 224], [-176, 232.4]], look: 'lot' },
    { ring: [[-68, 210.6], [-73.4, 209.8], [-82, 221.6], [-90.4, 231.8], [-97, 238], [-104, 244.4], [-98, 246.6], [-88, 246], [-83, 236], [-76, 226]], look: 'lot' }, { ring: [[-145, 230], [-131, 237.4], [-119, 243], [-106, 241.6], [-97, 236], [-94, 240], [-104, 246.6], [-117, 248.6], [-122, 256], [-129.4, 267], [-131, 262], [-141, 256], [-137, 246], [-132.6, 238.6]], look: 'lot' },
    { ring: [[-155, -88], [-146, -88], [-138, -78], [-128, -67], [-116, -60.6], [-100, -60], [-94, -54], [-98, -44], [-108, -46], [-128, -51.4], [-137, -58], [-146, -72]], look: 'sand' }, { ring: [[-100, -71], [-90, -78], [-70, -61], [-80, -52], [-90, -50]], look: 'soil' },
    // 산 중턱의 빈터
    { ring: [[-292, -126], [-268, -133], [-240, -130], [-216, -124], [-226, -114], [-246, -108], [-252, -94], [-270, -86], [-288, -92], [-296, -108]], look: 'sand' }, { ring: [[-288, -118], [-272, -124], [-256, -118], [-260, -98], [-276, -92], [-286, -100]], look: 'soil' },
  ],
  lines: [kerb([-186.4, 221.4], [-176, 232.4], [-167, 224]), ...[0, 1, 2, 3, 4].map(i => line([[-185.4 + i * 2.1, 220.2 - i * 2.1], [-181.8 + i * 2.1, 223.8 - i * 2.1]])), ...[0, 1, 2, 3].map(i => line([[-175.6 + i * 2.2, 231.6 - i * 2.1], [-178.8 + i * 2.2, 228 - i * 2.1]]))],
  clear: [ring(IN - 1, OUT + 4, 145, 221), FLAT, [[-188, 221], [-176, 209], [-148, 207], [-148, 214], [-176, 234]], [[-160, 257], [-146, 226], [-94, 235], [-94, 242], [-116, 250], [-132, 274]], [[-156, -88], [-140, -88], [-126, -72], [-102, -74], [-88, -81], [-68, -60], [-84, -46], [-100, -42], [-130, -50], [-146, -70]], [[-294, -126], [-268, -134], [-216, -126], [-246, -106], [-252, -92], [-270, -84], [-290, -92]], [[-240, -14], [-227, -28], [-214, -18], [-225, 0]]],
  trees: [...grove([[-104, 251], [-91, 247], [-89, 252], [-104, 262], [-116, 266]], 3.2, [4, 4, 5], 1.5), ...grove([[-100, 236], [-90, 224], [-86, 216], [-98, 216], [-108, 230]], 3.4, [4, 4, 5], 1.5), ...Array.from({ length: 11 }, (_, i) => [...spot(62 + i % 3, 156 + i * 5.2), 0, 1.2 + i % 3 * .15] as [number, number, 0, number]), ...row([-226, 212], [-206, 202], 4, 2, 1), ...row([-188, 212], [-150, 203], 8, 3, 1.1), ...row([-164, 226], [-160, 246], 4, 0, 1), [-119.6, 250.6, 4, .8], [-118.4, 253, 4, .7]],
  build,
}
