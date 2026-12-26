import { close, goals, tower } from './goals'
import * as THREE from 'three'
import { net } from './net'
import { gateway, opened } from './gateway'
import { BANK, edge as verge, hall } from './slopes'
import { FUTSAL, TENNIS as SIX, WEST } from './pitch'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { bars, grove, line, row } from './draw'
import { bus } from './outer'

/** 북문 옆 주차장과 운동 코트. 테니스장, 족구장, 풋살장, 농구장이 한 높이로 이어진다. 자리와 색은 항공사진 */
const GROUND: Point[] = [[113, -297.5], [118, -297.5], [118, -300], [134, -300], [134, -297.5], [150, -296.5], [156, -298.4], [208, -283.4], [227.6, -271], [207, -207], [186, -212], [181, -202.4], [137, -215.6], [133, -224], [124, -234], [121, -246], [114, -256]]
const TENNIS: Point[] = [[156.6, -296.6], [205.6, -282.4], [194.8, -246.6], [144.8, -261.6]]
/** 테니스장 서쪽 울타리가 3m 불룩 나온 자리. 안에 네 단짜리 관람석이 있다(2025년 거리뷰) */
const BULGE: Point[] = [TENNIS[0], [153.8, -297.6], [146.3, -275.3], [149.1, -274.3]]
/** 흙과 풀을 덮은 물탱크 건물 */
const TANK: Point[] = [[228.6, -257.6], [237.2, -259.4], [241.4, -236.8], [232.4, -235.4]]
const GREEN = '#8dbb99', RED = '#b35d5b', FENCE = '#55b06c'
/** 족구장 두 면: 긴 축의 양 끝 */
const NETS: [Point, Point][] = [[[144.4, -251.1], [164.1, -245.1]], [[169.1, -243.3], [188.9, -237.1]]]
const edge = ([a, c]: [Point, Point], w: number): Point[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [-(c[1] - a[1]) / d * w / 2, (c[0] - a[0]) / d * w / 2]; return [[a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]], [c[0] - n[0], c[1] - n[1]], [a[0] - n[0], a[1] - n[1]], [a[0] + n[0], a[1] + n[1]]] }

/** 바퀴 달린 흰 농구대: 뒤 받침에서 비스듬히 뻗은 두 팔이 판을 든다. (x, z)는 받침, yaw 쪽으로 뻗는다 */
function hoop(k: Kit, b: Kit['b'], x: number, z: number, yaw: number) {
  const s = Math.sin(yaw), c = Math.cos(yaw), y = k.y(x, z), white = '#e6e8e6', at = (m: number, o: number): Point => [x + s * m + c * o, z + c * m - s * o]
  const beam = (m0: number, y0: number, m1: number, y1: number, o: number, t: number) => { const [px, pz] = at((m0 + m1) / 2, o); b.add(new THREE.BoxGeometry(t, t, Math.hypot(m1 - m0, y1 - y0)).rotateX(-Math.atan2(y1 - y0, m1 - m0)).rotateY(yaw).translate(px, y + (y0 + y1) / 2, pz), white) }
  const box = (w: number, h: number, d: number, m: number, up: number, tone: string, o = 0) => { const [px, pz] = at(m, o); b.box(w, h, d, px, y + up, pz, tone, yaw) }
  box(1.3, .34, 1.7, -.3, .25, white); for (const o of [-.45, .45]) { beam(-1, .4, 1.5, 3.35, o, .1); beam(-.1, .4, .35, 1.95, o, .07); beam(.5, .4, 1.5, 2.75, o, .06) } for (const [m, h] of [[-.4, 1.1], [.25, 1.87], [.9, 2.64]]) box(.9, .06, .06, m, h, white)
  box(1.8, 1.05, .05, 1.62, 3.42, '#f3f4f3'); box(.6, .04, .06, 1.63, 3.5, '#50565a'); box(.6, .04, .06, 1.63, 3.05, '#50565a'); for (const o of [-.3, .3]) box(.04, .45, .06, 1.63, 3.28, '#50565a', o)
  { const [px, pz] = at(1.95, 0); b.add(new THREE.TorusGeometry(.23, .018, 5, 14).rotateX(Math.PI / 2).translate(px, y + 3.05, pz), '#d2622f'); b.add(new THREE.CylinderGeometry(.22, .14, .4, 8, 1, true).translate(px, y + 2.84, pz), '#eceeec') }
  const [px, pz] = at(-.3, 0); k.solid(px, pz, 1.4, 1.8, yaw, y + 1.6, y)
}
export const courts: Partial<Yard> = {
  floors: [
    // 서쪽 테니스장: 찻길 벽돌 포장, 그 턱 안쪽 풀 비탈, 관람석 뒤 돌 타일 쉼터와 콘크리트 통로(2025년 거리뷰와 항공사진)
    { ring: [verge(33, BANK), hall(-5, 5), hall(5, 5.4), hall(11.5, 8.4), hall(12, 13), hall(24, 15), hall(24, 19), [-92, 262], [-97, 250], [-100, 243], [-91, 231], [-83, 221]], look: 'brick' }, { ring: [verge(33.4, 0), verge(33, BANK), hall(-5, 5), hall(5, 5.4), hall(11.5, 8.4), hall(13, 8.4), hall(13, 5.8), hall(10, 5.8), hall(10, .2), hall(0, .2), hall(0, -1.2), verge(2, -.6)], look: 'grass' }, { ring: [hall(13, 5.8), hall(25, 5.8), hall(25, 13), hall(12, 12.4)], look: 'grey' }, { ring: [hall(25, 5.8), hall(74, 5.8), hall(74, 7.4), hall(37, 10.6), hall(25, 10.6)], look: 'stone' },
    // 농구장 옆 콘크리트 바닥과 쉼터 밑
    { ring: [[213.4, -233.6], [218.4, -232], [216.6, -222], [218.6, -216], [214.6, -212.6], [211, -205], [201, -200.8], [198.6, -206], [206.4, -205.6], [208.4, -211], [210.6, -221]], look: 'stone' },
    { ring: [[243.6, -217], [245.7, -217], [245.9, -232], [243.8, -232]], look: 'soil' }, { ring: [[242.4, -232], [246, -232], [246.1, -235.4], [242.8, -235.4]], look: 'stone' }, { ring: [[242.6, -234.6], [242.6, -233.2], [236, -231.2], [229, -233], [229, -234.2], [236, -232.5]], look: 'stone' }, { ring: [[242.2, -235.6], [246.1, -235.6], [246, -248.8], [243.4, -249.6], [240.4, -247]], look: 'soil' }, { ring: [[237.4, -259.6], [241.6, -261.6], [244.4, -262], [245.4, -248], [244, -247], [239.6, -248]], look: 'asphalt' }, { ring: GROUND, look: 'asphalt' }, { ring: [[121.6, -246], [140, -247], [143.6, -240.4], [137, -216], [133, -224], [124, -234]], look: 'stone' }],
  lines: [
    line([verge(19, BANK), hall(-5, 5), hall(5, 5.4), hall(11.5, 8.4)], .3, '#cfccc3'),
    line([[181.1, -289.5], [169.8, -254.1]], 51, '#5a9179'), line([[141.4, -251.7], [191.6, -236.3]], 15.2, RED), line([[215.7, -272.8], [196.7, -211.2]], 20, RED), ...NETS.flatMap(n => [line(n, 6.8, GREEN), line(edge(n, 6.8), .1)]),
    ...bars([114, -295], [114, -258], [4.8, 0], 15, .12), ...bars([152.4, -291], [141, -250], [-4.8, -1.4], 17, .12),
  ],
  clear: [GROUND, TANK, [[234, -270], [243, -270], [246, -262], [248, -240], [248, -230], [238, -230]], [[250, -277], [264, -277], [258, -258], [257, -240], [260, -218], [249, -218]], [[-65, 212], [2, 264], [-25, 302], [-54, 331], [-92, 302], [-90, 244]]], trees: [...row([-62, 216.4], [-4.4, 261.4], 26, 5, 1.6), ...row([-3.6, 265.6], [-24, 292.6], 11, 5, 1), ...grove([[112, -214], [126, -224], [136, -212.5], [180, -199.5], [206, -200], [226, -206], [238, -212], [216, -202], [194, -190], [180, -183], [164, -178], [150, -188], [132, -200]], 5.4, [7, 7, 0, 7, 8, 7], 1.3), ...grove([[218, -232], [226, -231], [234, -232], [242, -230], [241, -218], [234, -212], [224, -212], [216, -218]], 4.4, [7, 7, 7, 0, 7], 1.3), ...row([242.4, -217], [243, -230.6], 9, 4, .85), [245, -246, 1, 1.75], [243.4, -238.6, 1, 1.4], [238.4, -265, 0, 1.2], [230, -266, 7, 1.2], ...row([227.6, -248], [229.8, -237], 4, 4, 1.35), ...row([111, -297], [112, -260], 9, 7, 1.15)],
  hedges: [{ line: [[215.2, -281.8], [225.2, -276.8], [232, -273.4]], size: 1.5, gap: 1.7 }, { line: [[232, -262.6], [239, -263.4], [240, -265.6]], size: 1.5 }, { line: [[240, -265.6], [238, -269], [233.6, -272.4], [227.6, -275.2]], size: 1.3 }, { line: [[243.6, -248], [244.6, -242], [244.6, -236.4]], size: .75 }, { line: [[229.6, -202.6], [228.4, -204.6], [236, -210.4], [237.6, -208.4], [229.6, -202.6]], size: 1 }],
  build: k => {
    // 물탱크 건물: 길 쪽은 흰 벽에 철문과 창, 지붕은 풀밭
    { const g = Math.min(...TANK.map(p => k.y(...p))), top = k.y(...TANK[1]) + 3.4, put = (i: number, m: number, w: number, y0: number, y1: number, t: number, tone: string) => { const a = TANK[i], c = TANK[(i + 1) % 4], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; k.b.box(w, y1 - y0, t, a[0] + u[0] * m, (y0 + y1) / 2, a[1] + u[1] * m, tone, -Math.atan2(u[1], u[0])) }, low = k.y(238.6, -254)
      k.b.volume(TANK, g - 1.5, top, '#dfe0dc'); k.b.volume(TANK.map(([x, z]): Point => [235 + (x - 235) * .93, -247.4 + (z + 247.4) * .97]), top, top + .12, '#7d9a55'); put(0, 4.4, 9, top - .1, top + .45, .35, '#eff0ed'); put(1, 11.5, 23.2, top - .1, top + .45, .35, '#eff0ed'); k.blocks.push({ ring: TANK, top, bottom: g - 2 })
      put(1, 6.6, 2.6, low - .1, low + 2.4, .16, '#b9c1c4'); put(1, 6.6, .06, low, low + 2.4, .2, '#868e91'); put(1, 2.6, 1.7, low + 1.1, low + 2.2, .16, '#4a5a63'); put(1, 2.6, 1.9, low + 1, low + 1.1, .24, '#eceeeb'); for (const m of [17.6, 21.6]) { put(1, m, 1.1, low + 1.7, low + 2.3, .16, '#4a5a63'); put(1, m, 1.25, low + 1.62, low + 1.7, .22, '#c9ccc8') } }
    k.rocks([[245.6, -235.8], [245.7, -242], [245.4, -248], [243.4, -249.4]], .42, '#a9a79e')
    // 농구장에서 이어지는 흰 지붕 길
    { const y = k.y(225, -235); k.b.box(2.6, .2, 4, 225.2, y + 2.7, -235, '#f0f1ef', -.2); k.b.box(7, .16, 1, 220.4, y + 2.6, -233.6, '#f0f1ef', .24); for (const [x, z] of [[224.4, -236.4], [226, -233.6], [221.6, -233.9], [217.6, -232.9]]) k.b.box(.12, 2.8, .12, x, k.y(x, z) + 1.3, z, '#c9cdcc') }
    const { fine, close: shut } = close(k, [178, -248]), [a, b, e, g] = FUTSAL
    // 드나드는 문은 모두 2025년 거리뷰에서 잰 자리(오차 1m): 북문 옆 테니스장은 주차장 쪽 돌 표지 옆, 풋살장은 족구장 쪽 서쪽 끝, 서쪽 위 코트는 컨테이너 옆 모서리. 서쪽 아래 코트는 관람석 쪽에 울타리가 없다
    const main = opened([...BULGE.slice(1), TENNIS[3], TENNIS[2], TENNIS[1], TENNIS[0]], 2, 8.7, 11), ball = opened([a, b, e, g], 3, 40.2, 42.2), upper = opened(WEST[1].slice(0, 4), 3, 29.6, 32.9), court = main.line, lower: Point[] = [hall(17, .1), WEST[0][3], ...WEST[0].slice(0, 3)]
    gateway(k, main.door, [175, -270], 2.8, FENCE); gateway(k, ball.door, [163, -222], 2.8, FENCE); gateway(k, upper.door, [-57, 303], 3.4, '#4dc766')
    net(k, [court, lower, upper.line], 2.7, '#5fbf80', .24); net(k, [lower, [upper.line[upper.line.length - 1], WEST[1][3], WEST[1][2]]], 1.15, '#1c5f49', .86); net(k, [ball.line.slice(2), ball.line.slice(0, 2)], 3.3, '#5fbf80', .3); net(k, [[a, b]], 4.2, '#3f8a62', .4); net(k, [[ball.door[0], g]], 1.9, '#4f9f8f', .62)
    k.fence(court, 2.8, FENCE, 2.6); k.fence(ball.line.slice(2), 3.4, FENCE, 2.6); k.fence(ball.line.slice(0, 2), 3.4, FENCE, 2.6); k.fence([a, b], 4.3, FENCE, 3.2)
    // 관람석: 콘크리트 바닥 위 쇠틀에 얹은 긴 의자 네 줄. 경기장 쪽이 낮다
    { const u: Point = [-.319, .948], o: Point = [-.948, -.319], at = (m: number, d: number): Point => [TENNIS[0][0] + u[0] * m + o[0] * d, TENNIS[0][1] + u[1] * m + o[1] * d], yaw = -Math.atan2(u[1], u[0]), y = k.y(...at(11.75, 1.5)), put = (m: number, d: number, w: number, h: number, t: number, up: number, tone: string) => { const [x, z] = at(m, d); fine.box(w, h, t, x, y + up, z, tone, yaw) }
      for (let i = 0; i < 4; i++) { const d = .45 + i * .68, up = .42 + i * .4; put(11.75, d, 21.6, .06, .34, up, '#b9c0c0'); put(11.75, d + .36, 21.6, .05, .3, up - .3, '#8f9797'); for (let m = 1; m < 23; m += 2.15) put(m, d, .06, up, .06, up / 2, '#7b8484') }
      for (const h of [.5, 1, 1.5]) put(11.75, 2.72, 21.6, .05, .05, h, '#7b8484'); const [x, z] = at(11.75, 1.5); k.solid(x, z, 21.6, 2.7, yaw, y + 1.6, y - 1) }
    // 울타리 모서리 앞의 돌 표지
    k.box(142.7, -269.6, .95, .22, .7, '#c4c5c2', -1.25, 0, true); k.box(142.7, -269.6, .75, .95, .5, '#d6d7d4', -1.25, .2, true)
    // 족구장 서쪽 끝의 돌 말뚝과 낮은 턱
    k.bollards([[143.2, -258.6], [138.7, -243.6]], 2, '#ab9f8c')
    // 테니스장 북동쪽 모서리의 이끼 낀 콘크리트 담. 높이는 거리 사진으로 어림
    { const a: Point = [191.6, -287], n = 6, u: Point = [.9601, .2796], yaw = -Math.atan2(u[1], u[0]); for (let i = 0; i < n; i++) { const m = i * 2.3 + 1.15; k.box(a[0] + u[0] * m, a[1] + u[1] * m, 2.26, 3.1, .22, i % 2 ? '#857d45' : '#7b7440', yaw, 0, true) } k.box(a[0] + u[0] * 6.9, a[1] + u[1] * 6.9, 13.9, .14, .3, '#99925f', yaw, 3.1) }
    k.fence([[206, -276.4], [226.4, -270.4]], 2.8, FENCE, 2.6); net(k, [[[206, -276.4], [226.4, -270.4]]], 2.7, '#5fbf80', .16)
    for (const ring of [lower, upper.line]) k.fence(ring, 3, FENCE, 2.8)
    // 서쪽 테니스장 두 단 사이의 콘크리트 관람석 다섯 단. 자리는 항공사진, 단 수와 높이는 두 코트 높이 차이로 어림. 청록 그늘 지붕 둘은 그 위에 선다
    { const a: Point = [-85.2, 245.4], u: Point = [.777, .63], o: Point = [-.63, .777], at = (m: number, d: number): Point => [a[0] + u[0] * m + o[0] * d, a[1] + u[1] * m + o[1] * d], low = k.y(...at(36, -1.5)), top = Math.max(low + 1.5, k.y(-60, 290) - .1), n = 5, deep = 1, rise = (top - low) / n, yaw = Math.atan2(-o[0], -o[1])
      k.deck([at(10, .3), at(73, .3), at(73, .3 + n * deep + .6), at(10, .3 + n * deep + .6)], (x, z) => low + rise * Math.min(n, Math.max(1, 1 + Math.floor(((x - a[0]) * o[0] + (z - a[1]) * o[1] - .3) / deep))))
      // 코트는 북서쪽으로 갈수록 낮아서, 낮은 쪽 반에는 디딤 턱을 한 단 더 놓아야 걸어 오른다
      { const [x, z] = at(27, -.1), y = low + .12; k.b.box(19.6, 1, .8, x, y - .5, z, '#a9a69c', yaw); k.deck([at(17.2, -.5), at(36.8, -.5), at(36.8, .32), at(17.2, .32)], () => y) }
      k.tiers(...at(41.5, .3), 63, n, deep, rise, yaw, '#b3b0a6', .6, low)
      for (const m of [27.6, 57.6]) { const [x, z] = at(m, 3), turn = -Math.atan2(u[1], u[0]), y = top; k.b.box(14, .14, 3, x, y + 2.3, z, '#4fc3ae', turn); for (const e of [-6.6, -2.2, 2.2, 6.6]) for (const d of [1.7, 4.4]) { const [p, q] = at(m + e, d), foot = low + rise * Math.min(n, 1 + Math.floor((d - .3) / deep)); k.b.box(.09, y + 2.3 - foot, .09, p, (y + 2.3 + foot) / 2, q, '#dfe4e3', turn) } } }
    // 관람석 뒤 쉼터: 낮은 평상 둘과 그 위에 친 검은 그늘막, 나무 의자. 자리는 거리뷰와 항공사진에서 어림
    { const yaw = -Math.atan2(.63, .777), y = k.y(...hall(18, 9)); for (const [m, d, tone] of [[16.4, 9.2, '#b9bec0'], [21.4, 9, '#4a4442']] as const) { const [x, z] = hall(m, d); k.box(x, z, 4.2, .1, 2.6, tone, yaw, .42); k.solid(x, z, 4.2, 2.6, yaw, k.y(x, z) + .5, k.y(x, z) - 1); for (const a of [-1.9, 1.9]) for (const o of [-1.1, 1.1]) { const [p, q] = hall(m + a, d + o); k.box(p, q, .09, .45, .09, '#3b3f41', yaw) } }
      const [x, z] = hall(19.4, 8.8); k.b.box(10.6, .05, 4.4, x, y + 2.5, z, '#33373a', yaw); for (const m of [14.3, 19.4, 24.5]) for (const d of [6.8, 10.8]) { const [p, q] = hall(m, d); k.b.box(.07, 2.5, .07, p, y + 1.25, q, '#8d9698', yaw) }
      k.bench(...hall(12.6, 7.4), yaw + Math.PI) }
    // 테니스 네트: 북문 옆 세 면과 서쪽 여섯 면
    for (const [x, z, yaw] of [[159.4, -276, -.297], [174.8, -271.4, -.297], [190, -267, -.297], ...SIX.map(([p, q]) => [p, q, -.668])]) { k.b.box(12, .9, .04, x, k.y(x, z) + .48, z, '#5b6b70', yaw); k.b.box(12, .07, .05, x, k.y(x, z) + .93, z, '#eef0ee', yaw) }
    hoop(k, fine, 215.6, -271.6, 3.44); hoop(k, fine, 206.8, -242.6, .3); hoop(k, fine, 206.4, -241.4, 3.44); hoop(k, fine, 197, -212.4, .3)
    // 조명탑: 테니스장 네 귀와 족구장·풋살장 사이 둘(거리뷰 두 자리씩에서 방향을 맞대어 잰 자리, 오차 1m)
    for (const [x, z, wide] of [[152, -289.7, 2.6], [145.4, -271.7, 3.4], [206.4, -277, 2.6], [199.4, -256.6, 2.6], [158, -238, 3.4], [179, -231.4, 3.4]]) tower(k, x, z, -.297, 12.5, wide)
    goals(k, fine, [{ at: [143.9, -227.7], back: [-.955, -.29], w: 3, h: 2, deep: 1 }, { at: [182.4, -216], back: [.955, .29], w: 3, h: 2, deep: 1 }])
    shut()
    // 농구장 옆 쉼터 지붕 셋
    for (const [x, z] of [[215.4, -217], [209, -206.6], [201.8, -203.8]]) { const y = k.y(x, z); k.b.box(4, .18, 3.4, x, y + 2.7, z, '#eceeee', -.297); for (const a of [-1.6, 1.6]) for (const e of [-1.3, 1.3]) k.b.box(.12, 2.7, .12, x + a, y + 1.35, z + e, '#7d6450'); k.table(x, z) }
    bus(k, 119, -268, .8, '#c9303a', '#eceeee'); bus(k, 122, -250, -.25, '#c9303a', '#eceeee')
  },
}
