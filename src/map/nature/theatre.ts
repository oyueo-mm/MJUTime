import * as THREE from 'three'
import type { Point } from '../campus'
import type { Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { kerb, line, row } from './draw'
import { arc, side } from './side'

/** 원본 지도의 네모 두 채. 창고로 새로 그린다 */
export const SHED_OSM = new Set(['778045650', '778045651'])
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

/** 주름진 흰 막 지붕의 무대 */
function stage(k: Kit) {
  const { b } = k, y = k.y(-186, 243), edge: Point[] = [[-191, 234], [-186.4, 229], [-181, 234.4], [-176.4, 240], [-176.6, 246], [-179, 250.4], [-188, 254.6], [-192.6, 249]], high = [5.4, 6.4, 6, 5.6, 5.4, 6, 6.4, 5.4], tops: [Point, number][] = [[[-186.6, 236], 9.6], [[-183.6, 241.6], 10.4], [[-185, 247.6], 9.8]]
  k.platform([[-191, 235.6], [-184, 231.6], [-177.6, 240.6], [-178, 247], [-187, 253], [-191.6, 248.4]], y + .9, 'stone', '#c5c0b4', 1.6)
  // 막은 기둥 끝 세 곳에서 가장자리로 팽팽하게 내려온다
  const near = (p: Point) => tops.reduce((m, t) => Math.hypot(t[0][0] - p[0], t[0][1] - p[1]) < Math.hypot(m[0][0] - p[0], m[0][1] - p[1]) ? t : m), at = (p: Point, h: number): [number, number, number] => [p[0], y + h, p[1]], tri = (...p: [number, number, number][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, p[0], p[2], p[1]].flat(), 3)); g.computeVertexNormals(); b.add(g, '#f6f7f5') }
  const pinch = (a: Point, c: Point, ha: number, hc: number): [Point, number] => [[(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], (ha + hc) / 2 - .9]
  edge.forEach((p, i) => { const j = (i + 1) % edge.length, q = edge[j], a = near(p), c = near(q), [m, h] = pinch(p, q, high[i], high[j]); const inner: Point = [m[0] + (a[0][0] + c[0][0] - 2 * m[0]) * .12, m[1] + (a[0][1] + c[0][1] - 2 * m[1]) * .12]; tri(at(p, high[i]), at(inner, h), at(...a)); tri(at(inner, h), at(q, high[j]), at(...c)); if (a !== c) tri(at(inner, h), at(...a), at(...c)) })
  { const [p, q, r] = tops; for (const [a, c] of [[p, q], [q, r]] as const) { const [m, h] = pinch(a[0], c[0], a[1], c[1]); tri(at(...a), at(...c), at([m[0] + 1, m[1]], h - .6)) } }
  const post = (p: Point, h: number, r: number) => { const g = k.y(...p); b.add(new THREE.CylinderGeometry(r, r, y + h - g, 10).translate(p[0], (y + h + g) / 2, p[1]), '#dfe2e1'); k.solid(p[0], p[1], r * 2, r * 2, 0, y + h, g - 1) }
  edge.forEach((p, i) => { if (i % 2 === 0) post(p, high[i], .1) }); for (const p of [[-181, 235], [-178, 243.4], [-181, 250]] as Point[]) post(p, 7, .16)
  // 뒤판
  b.box(.3, 4.2, 15, -178.6, y + 3, 243.4, '#d9d7cf', .1); k.solid(-178.6, 243.4, .4, 15, .1, y + 5.2, y - 1)
}
function build(k: Kit) {
  stage(k)
  // 잔디 객석: 줄마다 낮은 돌턱
  const low = k.y(-196, 243)
  for (let i = 0; i <= ROWS; i++) { const r = IN + (OUT - IN) * i / ROWS, p = arc(X, Z, r, A0 + (i > ROWS - 2 ? 0 : 1), A1, 26); for (let j = 1; j < p.length; j++) { const [a, c] = [p[j - 1], p[j]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; k.b.box(d + .04, .5, i ? .34 : .6, m[0], low + RISE * i - .06, m[1], i ? '#aeb1a6' : '#d8d6cc', -Math.atan2(c[1] - a[1], c[0] - a[0])) } }
  // 숲속 단층 건물: ㄷ자 지붕과 콘크리트 마당. 벽과 높이는 어림
  { const G = k.y(-140, 250), f = side([-157, 257], [-132, 271], [-140, 250], G), wall = '#d3cdbf', slate = '#6c8080', block = (m0: number, m1: number, k0: number, k1: number, h: number) => { f.box(k.b, m0, m1, -1, h, k0, k1, wall); k.blocks.push({ ring: f.quad(m0, m1, k0, k1), top: G + h, bottom: G - 1 }); const mid = (k0 + k1) / 2, half = (k1 - k0) / 2 + .5; for (const s of [-1, 1]) { const p = (m: number, q: number, y: number): [number, number, number] => { const [x, z] = f.at(m, q); return [x, G + y, z] }; k.face([p(m0 - .5, mid, h + 1.5), p(m1 + .5, mid, h + 1.5), p(m1 + .5, mid + s * half, h), p(m0 - .5, mid + s * half, h)], slate) } for (const m of [m0, m1]) { const [a, c, t] = [f.at(m, k0), f.at(m, k1), f.at(m, mid)]; k.face([[a[0], G + h, a[1]], [c[0], G + h, c[1]], [t[0], G + h + 1.42, t[1]], [t[0], G + h + 1.42, t[1]]], wall) } }
    block(0, 28.4, 0, 8.4, 4.4); block(0, 14, 8.4, 18.2, 4.4); block(0, 13.6, 19.4, 28.6, 4)
    for (const m of [17, 21, 25]) { f.box(k.b, m - 1.5, m + 1.5, 0, 3, 8.36, 8.5, '#8d9798') } for (const q of [11, 15.4]) f.box(k.b, 13.96, 14.08, .9, 2.6, q - 1.2, q + 1.2, '#3d6167'); f.box(k.b, 13.56, 13.7, 0, 3, 21.6, 26, '#7e8b8d')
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
  trees: [...row([-226, 212], [-206, 202], 4, 2, 1), ...row([-188, 212], [-150, 203], 8, 3, 1.1), ...row([-164, 226], [-160, 246], 4, 0, 1), [-119.6, 250.6, 4, .8], [-118.4, 253, 4, .7]],
  build,
}
