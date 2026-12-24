import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { bars, grove, line, row } from './draw'
import { bus } from './outer'

/** 북문 옆 주차장과 운동 코트. 테니스장, 족구장, 풋살장, 농구장이 한 높이로 이어진다. 자리와 색은 항공사진 */
const GROUND: Point[] = [[113, -297.5], [118, -297.5], [118, -300], [134, -300], [134, -297.5], [150, -296.5], [156, -298.4], [208, -283.4], [227.6, -271], [207, -207], [186, -212], [181, -202.4], [137, -215.6], [133, -224], [124, -234], [121, -246], [114, -256]]
const TENNIS: Point[] = [[156.6, -296.6], [205.6, -282.4], [194.8, -246.6], [144.8, -261.6]], FUTSAL: Point[] = [[146, -240], [139, -216.4], [180, -203.8], [187.4, -227.4], [146, -240]]
/** 서쪽 테니스장 두 단 */
const WEST: Point[][] = [[[-64.2, 217.4], [-5.3, 263.6], [-26.5, 291], [-84.7, 243.8], [-64.2, 217.4]], [[-64.2, 276.6], [-30, 300], [-54, 326], [-85.4, 302], [-64.2, 276.6]]]
/** 흙과 풀을 덮은 물탱크 건물 */
const TANK: Point[] = [[228.6, -257.6], [237.2, -259.4], [241.4, -236.8], [232.4, -235.4]]
const GREEN = '#7fb58c', RED = '#b9604f', FENCE = '#3f8a62'
/** 족구장 두 면: 긴 축의 양 끝 */
const NETS: [Point, Point][] = [[[144.4, -251.1], [164.1, -245.1]], [[169.1, -243.3], [188.9, -237.1]]]
const edge = ([a, c]: [Point, Point], w: number): Point[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [-(c[1] - a[1]) / d * w / 2, (c[0] - a[0]) / d * w / 2]; return [[a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]], [c[0] - n[0], c[1] - n[1]], [a[0] - n[0], a[1] - n[1]], [a[0] + n[0], a[1] + n[1]]] }

function hoop(k: Kit, x: number, z: number, yaw: number) { const s = Math.sin(yaw), c = Math.cos(yaw), y = k.y(x, z); k.b.box(.24, 3.2, .24, x, y + 1.6, z, '#e8eaea'); k.b.box(.16, .16, 1.5, x + s * .7, y + 3.1, z + c * .7, '#e8eaea', yaw); k.b.box(1.8, 1.1, .06, x + s * 1.4, y + 3.45, z + c * 1.4, '#f4f5f5', yaw); k.b.box(.5, .05, .5, x + s * 1.7, y + 3.05, z + c * 1.7, '#d2622f', yaw); k.solid(x, z, .5, .5, yaw, y + 3, y) }
function lights(k: Kit, x: number, z: number, yaw: number) { k.pole(x, z, 11); const y = k.y(x, z); for (const h of [10.3, 11]) k.b.box(2.6, .4, .3, x, y + h, z, '#e6e9e8', yaw); k.solid(x, z, .3, .3, 0, y + 6, y) }
export const courts: Partial<Yard> = {
  floors: [{ ring: [[237.4, -259.6], [241.6, -261.6], [244.4, -262], [245.4, -248], [244, -247], [239.6, -248]], look: 'asphalt' }, { ring: GROUND, look: 'asphalt' }, { ring: [[121.6, -246], [140, -247], [143.6, -240.4], [137, -216], [133, -224], [124, -234]], look: 'stone' }],
  lines: [
    line([[181.1, -289.5], [169.8, -254.1]], 51, '#5a9179'), line([[141.4, -251.7], [191.6, -236.3]], 15.2, RED), line([[215.7, -272.8], [196.7, -211.2]], 20, RED), ...NETS.flatMap(n => [line(n, 6.8, GREEN), line(edge(n, 6.8), .12)]),
    ...bars([114, -295], [114, -258], [4.8, 0], 15, .12), ...bars([152.4, -291], [141, -250], [-4.8, -1.4], 17, .12), ...bars([124.4, -309.6], [124.4, -299.4], [3.4, 0], 10, .5),
  ],
  clear: [GROUND, TANK, [[234, -270], [243, -270], [246, -262], [248, -240], [248, -230], [238, -230]], [[250, -277], [264, -277], [258, -258], [257, -240], [260, -218], [249, -218]], [[-65, 212], [2, 264], [-25, 302], [-54, 331], [-92, 302], [-90, 244]]], trees: [...row([-62, 216.4], [-4.4, 261.4], 26, 5, 1.05), ...row([-3.6, 265.6], [-24, 292.6], 11, 5, 1), ...row([-84, 304.6], [-55, 327.6], 13, 5, .9), ...grove([[112, -214], [126, -224], [136, -212.5], [180, -199.5], [206, -200], [226, -206], [236, -204], [214, -188], [190, -172], [176, -166], [164, -172], [150, -186], [132, -200]], 5, [7, 0, 8, 0, 7, 3], 1.3), ...row([152, -298.6], [222, -279], 11, 7, 1.7), ...grove([[218, -232], [226, -231], [234, -232], [242, -230], [241, -218], [234, -212], [224, -212], [216, -218]], 4.6, [0, 1, 7, 3], 1.15), [245, -246, 1, 1.75], [243.4, -238.6, 1, 1.4], [238.4, -265, 0, 1.2], [230, -266, 7, 1.2], ...row([227.6, -248], [229.8, -237], 4, 4, 1.35), ...row([111, -297], [112, -260], 9, 7, 1.15)],
  hedges: [{ line: [[232, -262.6], [240.6, -263.8], [241.6, -266]], size: 1.5 }, { line: [[242.6, -247.4], [244, -240], [244.4, -234]], size: 1.2 }, { line: [[229.6, -202.6], [228.4, -204.6], [236, -210.4], [237.6, -208.4], [229.6, -202.6]], size: 1 }, { line: [[158, -299.4], [206, -285.2]], size: .8 }],
  build: k => {
    // 물탱크 건물: 길 쪽은 흰 벽에 철문과 창, 지붕은 풀밭
    { const g = Math.min(...TANK.map(p => k.y(...p))), top = k.y(...TANK[1]) + 3.4, put = (i: number, m: number, w: number, y0: number, y1: number, t: number, tone: string) => { const a = TANK[i], c = TANK[(i + 1) % 4], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; k.b.box(w, y1 - y0, t, a[0] + u[0] * m, (y0 + y1) / 2, a[1] + u[1] * m, tone, -Math.atan2(u[1], u[0])) }, low = k.y(238.6, -254)
      k.b.volume(TANK, g - 1.5, top, '#dfe0dc'); k.b.volume(TANK.map(([x, z]): Point => [235 + (x - 235) * .93, -247.4 + (z + 247.4) * .97]), top, top + .12, '#7d9a55'); put(0, 4.4, 9, top - .1, top + .45, .35, '#eff0ed'); put(1, 11.5, 23.2, top - .1, top + .45, .35, '#eff0ed'); k.blocks.push({ ring: TANK, top, bottom: g - 2 })
      put(1, 6.6, 2.6, low - .1, low + 2.4, .16, '#b9c1c4'); put(1, 6.6, .06, low, low + 2.4, .2, '#868e91'); put(1, 2.6, 1.7, low + 1.1, low + 2.2, .16, '#4a5a63'); put(1, 2.6, 1.9, low + 1, low + 1.1, .24, '#eceeeb') }
    // 농구장에서 이어지는 흰 지붕 길
    { const y = k.y(225, -235); k.b.box(2.6, .2, 4, 225.2, y + 2.7, -235, '#f0f1ef', -.2); k.b.box(7, .16, 1, 220.4, y + 2.6, -233.6, '#f0f1ef', .24); for (const [x, z] of [[224.4, -236.4], [226, -233.6], [221.6, -233.9], [217.6, -232.9]]) k.b.box(.12, 2.8, .12, x, k.y(x, z) + 1.3, z, '#c9cdcc') }
    // 울타리에 친 초록 그물
    { const v: number[] = []; for (const ring of [[...TENNIS, TENNIS[0]], FUTSAL, ...WEST]) for (let i = 1; i < ring.length; i++) { const [a, c] = [ring[i - 1], ring[i]], ya = k.y(...a), yc = k.y(...c), p = [[a[0], ya + .1, a[1]], [c[0], yc + .1, c[1]], [c[0], yc + 2.9, c[1]], [a[0], ya + 2.9, a[1]]]; for (const j of [0, 1, 2, 0, 2, 3]) v.push(...p[j]) }
      const net = new THREE.BufferGeometry(); net.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); net.computeVertexNormals(); k.out.push(new THREE.Mesh(net, new THREE.MeshStandardMaterial({ color: '#4fae7c', transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }))) }
    k.fence([...TENNIS, TENNIS[0]], 3.4, FENCE, 2.6); k.fence(FUTSAL, 3.4, FENCE, 2.6)
    k.fence([[206, -276.4], [226.4, -270.4]], 3, FENCE, 2.6); for (const n of NETS) { const m: Point = [(n[0][0] + n[1][0]) / 2, (n[0][1] + n[1][1]) / 2]; k.fence([[m[0] + 1.1, m[1] - 3.6], [m[0] - 1.1, m[1] + 3.6]], 1.1, '#dfe3e2', 7.2) }
    for (const ring of WEST) k.fence(ring, 3, FENCE, 2.8)
    // 서쪽 테니스장 사이 청록 지붕 둘
    for (const [x, z] of [[-67.6, 266.6], [-41, 285.4]]) { const y = k.y(x, z), yaw = -.63, c = Math.cos(yaw), s = Math.sin(yaw); k.b.box(14, .16, 2.6, x, y + 2.7, z, '#4fc3ae', yaw); for (const a of [-6.6, -2.2, 2.2, 6.6]) for (const e of [-1.1, 1.1]) k.b.box(.1, 2.7, .1, x + a * c + e * s, y + 1.35, z - a * s + e * c, '#dfe4e3'); k.bench(x - 3, z + 2.2, yaw); k.bench(x + 3, z - 2.2, yaw) }
    // 테니스 네트와 코트 옆 긴 천막
    for (const [x, z] of [[159.4, -276], [174.8, -271.4], [190, -267]]) k.b.box(12, .95, .05, x, k.y(x, z) + .5, z, '#2f3a40', -.297)
    { const x = 148.2, z = -280, yaw = -1.855, y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw); k.b.box(17, .16, 2.8, x, y + 2.6, z, '#f1f3f3', yaw); for (const a of [-8, -4, 0, 4, 8]) for (const e of [-1.2, 1.2]) k.b.box(.09, 2.6, .09, x + a * c + e * s, y + 1.3, z - a * s + e * c, '#c9cdcc'); k.bench(x, z, yaw) }
    hoop(k, 215.6, -271.6, 3.44); hoop(k, 206.8, -242.6, .3); hoop(k, 206.4, -241.4, 3.44); hoop(k, 197, -212.4, .3)
    for (const [x, z] of [[158, -238], [179, -231.4], [167.4, -274.6], [182, -270.4], [197.6, -266]] as Point[]) lights(k, x, z, -.297)
    // 풋살 골대
    for (const [x, z] of [[144.4, -227.4], [183.4, -215.2]]) { const y = k.y(x, z), yaw = 1.27; for (const s of [-1.5, 1.5]) k.b.box(.1, 2, .1, x + Math.cos(yaw) * s, y + 1, z - Math.sin(yaw) * s, '#f2f3f1'); k.b.box(3.1, .1, .1, x, y + 2, z, '#f2f3f1', yaw) }
    // 농구장 옆 쉼터 지붕 셋
    for (const [x, z] of [[215.4, -217], [209, -206.6], [201.8, -203.8]]) { const y = k.y(x, z); k.b.box(4, .18, 3.4, x, y + 2.7, z, '#eceeee', -.297); for (const a of [-1.6, 1.6]) for (const e of [-1.3, 1.3]) k.b.box(.12, 2.7, .12, x + a, y + 1.35, z + e, '#7d6450'); k.table(x, z) }
    bus(k, 119, -268, .8, '#c9303a', '#eceeee'); bus(k, 122, -250, -.25, '#c9303a', '#eceeee')
  },
}
