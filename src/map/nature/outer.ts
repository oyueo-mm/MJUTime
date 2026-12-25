import * as THREE from 'three'
import { net } from './net'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { grove, hump, kerb, row } from './draw'

/** 길 한가운데에서 옆으로 옮긴 선. 양수는 나아가는 쪽 오른편 */
const beside = (p: Point[], off: number): Point[] => p.map(([x, z], i) => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [x - (c[1] - a[1]) / d * off, z + (c[0] - a[0]) / d * off] })
const band = (p: Point[], from: number, to: number): Point[] => [...beside(p, from), ...beside(p, to).reverse()]
/** 운동장 북동쪽을 도는 길, 도서관 뒤 큰길, 과학관 아래 바깥길에서 차가 다니는 선 */
const RING: Point[] = [[262, -281], [273, -285], [283, -289], [292, -293], [301, -297], [311, -300], [321, -301], [331, -300], [340, -298], [349, -293], [357, -287], [363, -279], [370, -272], [381, -255], [393, -239], [404, -223], [414, -209]]
const NORTH: Point[] = [[239, -279], [202, -294], [164, -305], [128, -305.6]]
const SOUTH: Point[] = [[223, 96], [203, 100], [183, 104], [164, 108], [144, 112], [124, 116], [114, 118.4]]
/** 함박관 주차장 들머리 */
const DOOR: Point[] = [[86, 116], [95, 111], [101, 114.6], [106, 119.6], [100, 124.6], [92, 128]]
/** 버스 주차장. 남쪽 끝은 항공사진에서 쟀고, 항공사진에 없는 북쪽 넓이는 거리 사진으로 어림했다 */
export const BUSES: Point[] = [[416, -212], [424, -221], [440, -217], [462, -201], [478, -178], [480, -158], [482, -140], [482, -131], [474, -114], [470.4, -108.8], [460, -113], [449, -120], [438, -126.6], [426, -134], [420, -139], [421, -152], [421, -166], [421, -184], [415, -200]]

export function bus(k: Kit, x: number, z: number, yaw: number, body: string, band: string) {
  const c = Math.cos(yaw), s = Math.sin(yaw), y = k.y(x, z), part = (w: number, h: number, d: number, a: number, up: number, tone: string, e = 0) => k.b.box(w, h, d, x + a * c + e * s, y + up, z - a * s + e * c, tone, yaw)
  part(10.8, 1.15, 2.46, 0, 1, body); part(10.8, .3, 2.48, 0, .75, band); part(10.7, 1.05, 2.42, 0, 2.08, '#20292e'); part(10.8, .5, 2.46, 0, 2.85, body); part(4.6, .2, 1.7, -1.4, 3.18, '#d5d9da')
  for (const a of [-3.6, -1.2, 1.2, 3.6]) part(.12, 1.06, 2.44, a, 2.08, body)
  for (const a of [-3.3, 3.5]) for (const e of [-1.13, 1.13]) k.b.add(new THREE.CylinderGeometry(.48, .48, .28, 14).rotateX(Math.PI / 2).translate(a, .48, e).rotateY(yaw).translate(x, y, z), '#17191b')
  part(.05, .22, 2, 5.42, .75, '#f4f0dd'); k.solid(x, z, 10.8, 2.5, yaw, y + 3.2, y)
}
export const outer: Partial<Yard> = {
  floors: [
    { ring: BUSES, look: 'asphalt' }, { ring: band(RING.slice(7, -1), 2.8, 6.4), look: 'grass' }, { ring: band(SOUTH, -4, -6.4), look: 'asphalt' }, { ring: band(SOUTH, 2.3, 4.5), look: 'brick' }, { ring: DOOR, look: 'asphalt' },
  ],
  lines: [kerb(...beside(SOUTH, 2.2)), ...hump([221.8, -290.4], [225, -281.4], [-2.8, -1.1], 9), { p: beside(SOUTH, -4), w: .14, tone: '#f2f2ee' }],
  clear: [DOOR, band(RING, 9, -9), BUSES, band(NORTH, -4, -11), band(SOUTH, 2.3, 4.6)],
  trees: [
    // 과학관 아래 바깥길 남쪽 풀숲: 길에서 숲 안이 들여다보이지 않는다
    ...[-8.6, -11.4].flatMap((off, j) => { const p = beside(SOUTH, off); return p.slice(1).flatMap((c, i) => row(p[i], [c[0] + (p[i][0] - c[0]) * .12, c[1] + (p[i][1] - c[1]) * .12], 8 - j * 2, 4, 1.7 + j * .7)) }),
    ...row([237.5, -271.4], [165, -298], 17, 7, 1.15), ...row([158, -298.4], [142, -299], 5, 7, 1.15),
    ...grove([[427, -131], [437, -124], [448, -117.6], [458, -110.6], [450, -106], [438, -112], [430, -122]], 4, [4, 4, 0], 1.2), ...grove([[485, -134], [487, -156], [484, -180], [468, -204], [476, -208], [500, -180], [498, -140]], 6, [0, 0, 8], 1.2),
  ],
  build: k => {
    // 주차장 남쪽 끝의 가건물과 창고, 적재함. 높이는 어림
    const hut = (x: number, z: number, w: number, h: number, d: number, yaw: number, wall: string, roof: string) => { k.box(x, z, w, h, d, wall, yaw, 0, true); k.box(x, z, w + .5, .22, d + .5, roof, yaw, h); k.box(x, z, w * .5, 1, d + .06, '#59666c', yaw, 1.1) }
    hut(426.6, -135.2, 11, 2.7, 3.8, -.52, '#e4e4df', '#dfe0da'); hut(436.2, -130.2, 7.6, 3.2, 7.2, -.52, '#dadcd8', '#4e8fd6'); hut(443, -126.6, 5, 2.7, 5, -.52, '#cfd4d0', '#c5cdc8'); hut(458, -135.4, 9.6, 4.4, 6.4, .7, '#e6e8e6', '#eceeec'); hut(452.4, -131, 7.4, 3.2, 4, .7, '#4f6f62', '#37594c')
    for (const [x, z] of [[473, -128], [469, -121.4], [471.4, -116.6], [468.6, -111.6]]) { k.box(x, z, 4, 1.6, 2.5, '#6b5148', -.42, .15, true); k.box(x, z, 3.7, .06, 2.2, '#4a3a34', -.42, 1.73) }
    k.fence(BUSES.slice(8, 13), 1.8, '#c9cdca', 2.6)
    k.fence(beside(RING, -6.2), 1.7, '#c9cfcf', 2.8); net(k, [beside(RING, -6.2)], 1.7, '#7fb59a', .3)
    // 운동장 쪽 높은 그물
    // 전광판 뒷면
    { const y = k.y(384.6, -236.4), yaw = -Math.atan2(16, 11); for (const o of [-3.4, 3.4]) { const x = 384.6 + Math.cos(yaw) * o, z = -236.4 - Math.sin(yaw) * o; k.b.box(.7, 5, .7, x, y + 2.5, z, '#7fb3ad', yaw); k.solid(x, z, .9, .9, yaw, y + 5, y) } k.b.box(11, 4.6, 1.3, 384.6, y + 7.2, -236.4, '#30363d', yaw) }
    k.fence(beside([[225.6, -284.4], ...NORTH.slice(1)], 4.6), 1.15, '#5d463a', 2)
    bus(k, 446, -204, .95, '#e9ecea', '#2f9f8f'); bus(k, 438, -186, 1.05, '#c9303a', '#f1f1ee'); bus(k, 441.4, -184.6, 1.05, '#33363b', '#c9303a')
    bus(k, 446, -158, .1, '#eceeee', '#2f5fb0'); bus(k, 459, -152, .1, '#eceeee', '#c9303a'); bus(k, 465, -170, 1.2, '#c9303a', '#eceeee'); bus(k, 469, -168.6, 1.2, '#2f78b8', '#2b2f33')
  },
}
