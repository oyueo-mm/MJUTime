import * as THREE from 'three'
import type { Point } from '../campus'
import type { Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { grove, kerb, line, row } from './draw'
import { nearby } from './near'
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

/** 접은 종이처럼 주름진 흰 지붕을 뒤쪽 기둥 넷에 줄로 매단 무대. 사진과 항공사진에서 읽고 높이는 어림 */
function stage(k: Kit) {
  type P3 = [number, number, number]
  const { b } = k, y = k.y(-186, 243), top = y + .9, low = top + 5.6, WHITE = '#f1f2ef', rim: Point[] = [[-190.7, 233.5], [-184.8, 229], [-177.2, 238.6], [-177.2, 249.6], [-188, 254.6], [-192.8, 248.8]]
  k.platform(rim, top, 'stone', '#e2e2dc', 1.6); b.volume(rim.map(([x, z]): Point => [x + (-184.6 - x) * .17, z + (242.8 - z) * .17]), top - .1, top + .015, '#a0907c')
  // 지붕: 앞 처마를 따라 골과 마루가 번갈아 네 번. 뒤로 갈수록 좁아진다
  const front: Point[] = [[-185.4, 228.6], [-191, 233.6], [-192.8, 249], [-187.6, 255]], back: Point[] = [[-175.8, 236.6], [-177.4, 250.6]], n = 8, long = front.slice(1).map((p, i) => Math.hypot(p[0] - front[i][0], p[1] - front[i][1])), all = long.reduce((m, d) => m + d, 0)
  const eave = (f: number): Point => { let m = f * all, i = 0; while (i < 2 && m > long[i]) m -= long[i++]; const t = m / long[i]; return [front[i][0] + (front[i + 1][0] - front[i][0]) * t, front[i][1] + (front[i + 1][1] - front[i][1]) * t] }
  const at = (i: number, v: number, drop = 0): P3 => { const f = i / n, e = eave(f), r: Point = [back[0][0] + (back[1][0] - back[0][0]) * f, back[0][1] + (back[1][1] - back[0][1]) * f]; return [r[0] + (e[0] - r[0]) * v, low + .9 * v * v + (i % 2 ? .6 + .95 * v : 0) - drop, r[1] + (e[1] - r[1]) * v] }
  for (let i = 0; i < n; i++) { for (const [v0, v1] of [[0, .5], [.5, 1]]) { k.face([at(i, v0), at(i + 1, v0), at(i + 1, v1), at(i, v1)], i % 2 ? '#eceeea' : '#f6f7f4'); k.face([at(i, v0, .2), at(i, v1, .2), at(i + 1, v1, .2), at(i + 1, v0, .2)], i % 2 ? '#d6d9d6' : '#e2e4e1') } for (const v of [0, 1]) k.face([at(i, v), at(i + 1, v), at(i + 1, v, .2), at(i, v, .2)], WHITE) }
  for (const i of [0, n]) k.face([at(i, 0), at(i, 1), at(i, 1, .2), at(i, 0, .2)], WHITE)
  // 북쪽 끝에 나란히 선 흰 판 넷, 뒤를 두르는 휜 흰 벽, 남쪽 끝 낮은 벽
  for (let i = 0; i < 4; i++) k.box(-181.2 + i * .92, 235 + i * 1.2, .26, 3.3, .95, WHITE, -.65, top - k.y(-181.2 + i * .92, 235 + i * 1.2), true)
  { const bend: Point[] = [[-178.6, 238.9], [-177.9, 241.2], [-177.7, 243.6], [-178, 246], [-178.9, 248.3], [-180.4, 250.3]]; for (let i = 1; i < bend.length; i++) k.lean(bend[i - 1], bend[i], .22, top + 4.3, top + 4.3, WHITE, undefined, { from: top }) }
  { const fold: Point[] = [[-181, 250.4], [-181.9, 251.7], [-183.4, 251.5], [-184.3, 252.7]]; for (let i = 1; i < fold.length; i++) k.lean(fold[i - 1], fold[i], .22, top + 2.7, top + 2.7, WHITE, undefined, { from: top }) }
  // 기둥과 줄. 기둥은 지붕 뒤를 뚫고 올라가 마루마다 줄을 건다
  const bar = (a: P3, c: P3, r: number, tone: string, sides: number) => { const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), g = new THREE.CylinderGeometry(r, r, d.length(), sides, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); b.add(g.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), tone) }
  for (let i = 1; i < n; i += 2) { const foot = at(i, .02), head: P3 = [foot[0] + 1.9, low + 4.2, foot[2]]; bar([foot[0] - .6, y - .4, foot[2]], head, .2, '#e6e9e8', 8); k.solid(foot[0] - .3, foot[2], .5, .5, 0, low, y - 1); for (const v of [.42, .9]) bar(head, at(i, v), .035, '#cfd4d4', 3) }
  k.box(-175.9, 244, 2, 4.4, 10, '#dcddd8', 0, 0, true)
}
function build(k: Kit) {
  stage(k)
  // 돌 객석: 줄마다 희끗하고 납작한 돌을 호를 따라 깐다. 가까이서는 돌 하나하나, 멀리서는 회색 띠
  const low = k.y(-196, 243), seats = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, [-208, 243], low, 130), tones = ['#c3c4bd', '#b3b4ad', '#cfcfc7', '#a9aaa2', '#bdbab0'], chance = (i: number, j: number) => { const v = Math.sin(i * 91.7 + j * 47.3) * 43758.5453; return v - Math.floor(v) }
  for (let i = 0; i <= ROWS; i++) { const r = IN + (OUT - IN) * i / ROWS, from = A0 + (i > ROWS - 2 ? 0 : 1), p = arc(X, Z, r, from, A1, 26), h = low + RISE * i
    for (let j = 1; j < p.length; j++) { const [a, c] = [p[j - 1], p[j]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; k.b.box(d + .04, .5, i ? .5 : .6, m[0], h - (i ? .16 : .06), m[1], i ? '#9ba183' : '#d8d6cc', -Math.atan2(c[1] - a[1], c[0] - a[0])) }
    // 돌 사이에 네 줄기 통로가 난다
    if (i) for (let a = from, j = 0; a < A1; j++) { const w = .62 + .5 * chance(i, j), turn = w / r * 180 / Math.PI, mid = a + turn / 2; a += turn + .05 * 180 / Math.PI / r; if ([165, 183, 201].some(q => Math.abs(q - mid) < .7) || chance(j, i + 40) > .94) continue; const [x, z] = spot(r + .02 + .1 * chance(i + 7, j), mid), t = mid * Math.PI / 180; seats.fine.box(w, .16, .5 + .16 * chance(j, i), x, h + .06 + .03 * chance(i, j + 9), z, tones[Math.floor(chance(i + 3, j + 5) * 5)], -t + Math.PI / 2 + (chance(i, j + 20) - .5) * .06) } }
  seats.close()
  // 바깥 흙길 가의 붉은 등
  for (const a of [152, 171, 190, 209]) { const [x, z] = spot(OUT + 3.6, a), h = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.06, .09, 3.6, 7).translate(x, h + 1.8, z), '#7d4034'); k.b.add(new THREE.CylinderGeometry(.15, .17, .5, 7).translate(x, h + .25, z), '#7d4034'); k.b.add(new THREE.CylinderGeometry(.17, .1, .14, 7).translate(x, h + 3.62, z), '#7d4034'); k.b.add(new THREE.SphereGeometry(.24, 8, 6).translate(x, h + 3.88, z), '#eef0ec'); k.lights.push([x, z]); k.solid(x, z, .3, .3, 0, h + 3.6, h - .5) }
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
  lines: [kerb(...arc(X, Z, OUT + 3, A0, A1, 18)), kerb([-186.4, 221.4], [-176, 232.4], [-167, 224]), ...[0, 1, 2, 3, 4].map(i => line([[-185.4 + i * 2.1, 220.2 - i * 2.1], [-181.8 + i * 2.1, 223.8 - i * 2.1]])), ...[0, 1, 2, 3].map(i => line([[-175.6 + i * 2.2, 231.6 - i * 2.1], [-178.8 + i * 2.2, 228 - i * 2.1]]))],
  clear: [ring(IN - 1, OUT + 4, 145, 221), FLAT, [[-188, 221], [-176, 209], [-148, 207], [-148, 214], [-176, 234]], [[-160, 257], [-146, 226], [-94, 235], [-94, 242], [-116, 250], [-132, 274]], [[-156, -88], [-140, -88], [-126, -72], [-102, -74], [-88, -81], [-68, -60], [-84, -46], [-100, -42], [-130, -50], [-146, -70]], [[-294, -126], [-268, -134], [-216, -126], [-246, -106], [-252, -92], [-270, -84], [-290, -92]], [[-240, -14], [-227, -28], [-214, -18], [-225, 0]]],
  trees: [...grove([[-104, 251], [-91, 247], [-89, 252], [-104, 262], [-116, 266]], 3.2, [4, 4, 5], 1.5), ...grove([[-100, 236], [-90, 224], [-86, 216], [-98, 216], [-108, 230]], 3.4, [4, 4, 5], 1.5), ...Array.from({ length: 11 }, (_, i) => [...spot(62 + i % 3, 156 + i * 5.2), 0, 1.2 + i % 3 * .15] as [number, number, 0, number]), ...row([-226, 212], [-206, 202], 4, 2, 1), ...row([-188, 212], [-150, 203], 8, 3, 1.1), ...row([-164, 226], [-160, 246], 4, 0, 1), [-119.6, 250.6, 4, .8], [-118.4, 253, 4, .7]],
  build,
}
