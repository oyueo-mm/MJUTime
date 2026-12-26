import * as THREE from 'three'
import { willow } from './weep'
import { curb } from './curb'
import { skyway } from './hall'
import type { Point } from '../campus'
import { edgeDistance } from '../geo'
import type { Kit, Yard } from '../yards'
import { Sheets } from '../library'
import { masonry } from '../masonry'
import { BANK, deckTop } from './porch'
import { path } from './quad'
import { bars, dashes, grove, hump, kerb, line, row, WHITE, YELLOW, type Tree } from './draw'

/** 학생회관 앞길 좌표: s는 길을 따라 동북쪽으로, t는 길 가운데에서 남쪽으로 */
const at = (s: number, t: number): Point => [3 + .845 * s + .535 * t, -143 - .535 * s + .845 * t]
const band = (s0: number, s1: number, t0: number, t1: number): Point[] => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)]
const bed = (s0: number, s1: number): Point[] => [at(s0, -.6), at(s0 + .8, -1.15), at(s1 - .8, -1.15), at(s1, -.6), at(s1, .6), at(s1 - .8, 1.15), at(s0 + .8, 1.15), at(s0, .6)]
const LOT: Point[] = [[30.2, -181], [22.8, -188.6], [26, -192.6], [29, -194], [52.6, -209.2], [51, -214], [43.6, -226], [38, -231.8], [25.4, -226.4], [-10, -203.4], [-3, -190.6], [-.6, -184], [-4.6, -186.4], [-12, -198.4], [-17.4, -204], [-14, -209], [22, -233], [36, -239], [45.6, -236], [53, -228], [61.6, -219.6], [67.4, -210], [66, -206], [54, -195], [40.4, -184], [44.6, -177.6], [36, -172], [33.6, -174.6]]

/** 복지관 남쪽 벽의 바깥 계단 자리. at은 벽을 따라 m, 바깥으로 o */
export const BALCONY = (() => { const a: Point = [-9.8, -156.2], d = Math.hypot(15.2, 9.8), u: Point = [15.2 / d, -9.8 / d], at = (m: number, o: number): Point => [a[0] + u[0] * m - u[1] * o, a[1] + u[1] * m + u[0] * o]; return { at, yaw: -Math.atan2(u[1], u[0]), door: at(8.4, 1.2), storey: 2.9 } })()
/** 보도에서 그 문까지 */
const PATH_IN: Point[] = [BALCONY.at(8.4, .4), BALCONY.at(8.4, 7.4)]
const round = (s: number, size = 1): Tree => [...at(s, 0), 4, size]
/** 쇠 난간 한 칸. 양 끝 바닥 높이가 달라도 된다 */
function rail(k: Kit, a: Point, c: Point, ya: number, yc: number) {
  const d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], n = Math.max(1, Math.round(d / 1.1))
  for (const h of [.5, 1]) k.b.add(new THREE.BoxGeometry(Math.hypot(d, yc - ya), .05, .05).rotateZ(Math.atan2(yc - ya, d)).rotateY(yaw).translate(m[0], (ya + yc) / 2 + h, m[1]), '#c3c8c8')
  for (let i = 0; i <= n; i++) k.b.box(.05, 1, .05, a[0] + (c[0] - a[0]) * i / n, ya + (yc - ya) * i / n + .5, a[1] + (c[1] - a[1]) * i / n, '#c3c8c8', yaw)
  k.solid(m[0], m[1], d, .08, yaw, Math.max(ya, yc) + 1, Math.min(ya, yc) + .1)
}
export const student: Partial<Yard> = {
  floors: [
    // 복지동 쪽: 찻길이 벽까지 닿는다
    { ring: [[-17.6, -202], [4.6, -168], [8.4, -170.4], [-13.8, -204.6]], look: 'asphalt' },
    // 복지관 북쪽 벽을 따라 도는 옆길
    { ring: [[-14.6, -207], [-17.6, -201], [-33, -191.4], [-37.4, -194.4], [-36, -197], [-20.4, -206.6], [-15.6, -210]], look: 'asphalt' },
    // 복지관 서북쪽 옆문으로 드는 길
    { ring: [[-34.6, -196.0], [-25.8, -182.1], [-29.1, -179.9], [-35.0, -189.1], [-49.6, -190], [-50.6, -191.8], [-37.5, -194.2]], look: 'tan' },
    { ring: [[-13, -193], [2, -194], [3.6, -190.4], [3.2, -186.2], [-.4, -184], [-2.4, -180], [-9, -188]], look: 'asphalt' }, { ring: [[-2.6, -180], [-.9, -175.4], [5, -166.6], [5, -165], [-4.4, -179]], look: 'stone' },
    { ring: [at(-20, -12), at(98, -12), at(98, -10), at(-20, -10)], look: 'shade' },
    { ring: [[29.6, -180.2], [40.2, -184.4], [54, -195.4], [67, -207], [80, -203], at(98, -10), at(44, -10), [36, -176]], look: 'shade' },
    { ring: band(-22, 42, -10.6, -7), look: 'brick' }, { ring: band(52, 97, -12.6, -7), look: 'brick' }, { ring: band(2, 43, 7, 10.2), look: 'brick' }, { ring: band(57, 101, 7, 9.6), look: 'tan' },
    // 앞길과 삼거리, 주차 마당, 뒷길
    { ring: [at(-22, -7.8), at(43, -7.8), at(52, -7.3), at(100, -7), [92, -190], at(100, 7.3), at(58, 7), at(42, 7.8), at(4, 7.9), [-.6, -127], [-14, -116.4], [-22, -111.6], [-33, -108], [-40, -99], [-60, -99], [-70, -110], [-70, -119.4], [-54, -119.4], [-44, -119.6], [-36.4, -124.8], [-33, -132], [-27.4, -136]], look: 'asphalt' },
    { ring: LOT, look: 'asphalt' },
    // 18동 모퉁이: 벽돌 보도와 건물 옆으로 도는 흙길
    { ring: [[-44, -119.6], [-36.4, -124.8], [-33, -132], [-34.8, -133], [-38, -126.6], [-45, -121.6], [-54, -121.4], [-54, -119.4]], look: 'brick' }, { ring: path([-37.4, -127.4], [-40, -136], 1.3), look: 'soil' }, { ring: path([-40, -136], [-45, -144.6], 1.3), look: 'soil' }, { ring: path([-45, -144.6], [-50.6, -149.4], 1.3), look: 'soil' },
    // 들머리 돌포장과 쉼터
    { ring: [[25.8, -192.4], [28.4, -194.2], [22, -203.4], [15.4, -199.2], [16.6, -194.4], [19.6, -195.4]], look: 'stone' },
    { ring: [[3, -178.4], [21, -189.4], [24, -187.6], [30.2, -181], [7.6, -166.6]], look: 'tan' },
    { ring: [[3.2, -186.6], [9.6, -190.6], [16.6, -194.6], [15.4, -199], [3.6, -191]], look: 'shade' },
    { ring: [BALCONY.at(6.6, -2), BALCONY.at(10.2, -2), BALCONY.at(10.2, 7.6), BALCONY.at(6.9, 7.6)], look: 'stone' }, { ring: [BALCONY.at(2, 0), BALCONY.at(6.7, 0), BALCONY.at(6.9, 2.8), BALCONY.at(2, 2.8)], look: 'stone' },
    { ring: bed(-6, 37), look: 'soil' }, { ring: bed(56, 97), look: 'soil' },
  ],
  lines: [
    kerb(at(-22, -7.8), at(37.6, -7.8), [34.6, -175.6], [30.4, -181.2], [23.4, -188.4]), kerb([44.6, -177.6], at(52, -7.3), at(100, -7), [84, -204]), kerb([44.6, -177.6], [40.4, -184], [54, -195], [66, -206]), kerb(at(100, 7.3), at(58, 7), [51.4, -163.6]), kerb([41.6, -157], at(42, 7.8), at(4, 7.9)), kerb([-70, -119.4], [-54, -119.4], [-44, -119.6], [-36.4, -124.8], [-33, -132]), kerb([-27.4, -136], at(-22, -7.8)),
    kerb(...bed(-6, 37), at(-6, -.6)), kerb(...bed(56, 97), at(56, -.6)), line([[-14, -209], [22, -233], [36, -239], [45.6, -236]], .3, '#cfccc3'),
    // 차선: 화단 옆 노란 선, 가장자리 주차선
    ...[-1.6, 1.6].flatMap(t => [line([at(-6, t), at(37, t)], .13, YELLOW), line([at(56, t), at(97, t)], .13, YELLOW)]), ...[-5.6, 5.6].map(t => line([at(t < 0 ? -20 : 4, t), at(36, t)], .11)), ...[-6.9, 6.7].map(t => line([at(58, t), at(97, t)], .13, YELLOW)), ...Array.from({ length: 10 }, (_, i) => line([at(-19 + i * 6, -5.6), at(-19 + i * 6, -7.7)], .11)), ...Array.from({ length: 6 }, (_, i) => line([at(5 + i * 6, 5.6), at(5 + i * 6, 7.7)], .11)),
    // 1공학관 서쪽 갈림길: 굽은 노란 점선과 밝은 이음 바닥
    line([[-48.0, -110.6], [-42.6, -105.2]], 3.6, '#a9aaa6'), ...dashes([-52.3, -102.6], [-51.2, -105.7], 1, .9, .16, YELLOW), ...dashes([-50.8, -106.1], [-48.5, -108.4], 1, .9, .16, YELLOW), ...dashes([-49.1, -108.4], [-55.7, -110.6], 1, .9, .16, YELLOW),
    ...dashes(at(38, -.3), at(46, -.3), 2.4, 1.4), ...Array.from({ length: 11 }, (_, i) => line([at(-22 + i * 1.2, 1.4), at(-20.6 + i * 1.2, -1.4)], .13, YELLOW)), line([at(-23, 1.6), at(-8, 1.6)], .13, YELLOW), line([at(-23, -1.6), at(-8, -1.6)], .13, YELLOW), line([at(-23, -5.4), at(-23, -1)], .45),
    // 횡단보도와 턱
    ...bars([-32.6, -131.4], [-27.6, -134.2], [1.1, 2.1], 7),
    ...bars([45, -177], [52.2, -164.8], [2.7, -1.6], 13), ...bars([34.6, -175.6], [42.4, -180.2], [1.5, 2.5], 9), ...bars([41.4, -156.2], [47.6, -160.2], [.9, 1.6], 8), ...bars([82.6, -201.2], [90.4, -189.2], [2.8, -1.6], 13), ...bars([94.2, -192.4], [103, -200.6], [1.8, 2.7], 12),
    ...hump([49.4, -179.4], [51.7, -175.7], [2.9, -1.8], 3, .62), ...hump([50.8, -171.8], [53.7, -167], [3.1, -1.9], 4, .62), ...hump([30, -166.8], [32, -163.2], [2.9, -1.8], 3, .62), ...hump([33, -161], [36.3, -156], [3, -1.8], 4, .62), ...hump([-3.8, -137], [-1, -132.2], [2.4, -1.4], 4, .62), ...hump([82, -192.6], [84.8, -187.8], [2.8, -1.7], 4, .62),
    // 장애인 주차 두 칸과 주차선
    // 푸른 칸에 흰 빗금과 휠체어 표시 자리
    line([[33.6, -189.6], [38.9, -193.1]], 4.6, '#3f9fd8'), line([[35, -187.6], [40.2, -191.1], [37.6, -195.1], [32.3, -191.6], [35, -187.6]], .14, WHITE), ...[1.9, 3.9, 4.4].map(m => line([[35 + m * .83, -187.6 - m * .56], [32.4 + m * .83, -191.6 - m * .56]], .13, WHITE)), ...Array.from({ length: 5 }, (_, i) => line([[34.7 - i * .5 + 1.62, -188.1 - i * .78 - 1.1], [34.2 - i * .5 + 3.2, -188.9 - i * .78 - 1.5]], .16, WHITE)), ...[[33.9, -189.9], [38.1, -192.7]].map(([x, z]) => line([[x + .3, z - .45], [x - .3, z + .45]], .7, '#e8eef2')),
    ...Array.from({ length: 9 }, (_, i) => line([[38.4 + i * 2.25, -192.8 - i * 1.45], [41.2 + i * 2.25, -197.2 - i * 1.45]], .1)), line([[-43.4, -119], [-40.6, -114.4]], .45), line([[-29.4, -121.4], [-25.6, -116]], .45),
  ],
  words: [], clear: [[[-36, -150], [-32, -192], [-22, -212], [36, -242], [50, -240], [70, -214], [86, -206], [104, -196], [60, -156], [40, -150], [-2, -126], [-40, -96], [-72, -96], [-72, -122], [-40, -124]]],
  trees: [
    [63.2, -182, 15, .8],
    // 18동 모퉁이 소나무와 다듬은 향나무
    [-46.4, -123.7, 6, .75], [-41.8, -126.9, 6, .72], [-37.6, -129.8, 6, .8], [-49.4, -123.4, 5, .8], [-40.8, -129.6, 5, .85], [-38, -134.4, 3, 1.1], ...row([-41.4, -134], [-48.6, -146.4], 7, 5, .8),
    ...[-3, 1.4, 5, 9.6, 13, 17, 20, 27, 33].map((s, i) => round(s, .56 + i * 7 % 5 * .15)), ...[58, 62.4, 65, 70, 74.6, 77, 82, 88, 92.6].map((s, i) => round(s, .56 + i % 3 * .1)), [...at(23.6, 0), 1, .8], [...at(11.4, 0), 11, .85], [...at(86, 0), 8, 1.02],
    ...row(at(-13, -9), at(35, -9), 8, 2, .86), ...row(at(54.6, -9.2), at(94, -9.2), 6, 2, 1.05), ...row(at(9, 9), at(40, 9), 5, 0, .62), ...row(at(60, 10.4), at(98, 10.4), 6, 0, .64),
    // 쉼터의 나무
    [8, -174.4, 8, .72], [12.6, -178, 11, .72], [16.4, -175.6, 8, .74], [20, -180.6, 0, .58], [23.6, -181.4, 8, .62], [5.1, -175.2, 11, .74], [29, -179, 0, .85], [14, -183, 8, .58], [12, -193, 0, .55], [6, -189.6, 0, .5],
    ...grove([at(-14, -11.6), at(36, -11.6), [30, -175.4], [9.6, -163.6], [4, -160], [-10, -154.6], [-22, -146]], 3.6, [4, 4, 8, 0], .9).filter(([x, z]) => edgeDistance(x, z, PATH_IN) > 3 && edgeDistance(x, z, [BALCONY.at(2, 1.4), BALCONY.at(7, 1.4)]) > 2.6), [...at(-3, -13.6), 11, .75], [...at(-6.6, -14), 11, .7],
    // 뒤와 옆의 소나무 숲
    ...grove([[-22, -212], [-14, -211], [22, -235], [34, -241], [24, -250], [2, -236], [-10, -226]], 5, [3, 6, 3, 3], .95), ...grove([[44, -240], [56, -229], [68, -212], [80, -206], [84, -222], [76, -236], [66, -252], [48, -256]], 5, [3, 7, 3, 0], 1.05), ...grove([[34, -243], [46, -241], [44, -262], [30, -262]], 4.8, [3, 7, 3], 1.08),
    ...grove([[44, -183], [54, -192.6], [66, -203], [78, -202], at(94, -15.6), at(56, -15.6)], 3.1, [4, 4, 4, 6], .95),
    // 복지관 서쪽 비탈: 층층이 다듬은 소나무와 단풍
    [-45.6, -187, 6, .62], [-41.4, -180.6, 6, .66], [-37, -173, 6, .6], [-33, -166, 6, .64], [-29.6, -160.6, 11, .6], [-27.4, -156, 6, .6], [-25, -151.6, 11, .55], [-42, -199, 8, .8], [-50, -199, 6, .8],
    ...row([-42.6, -186], [-26, -157], 9, 4, .5),
  ],
  hedges: [{ line: [at(-18, -11.2), at(2, -11.2)], size: .85 }, { line: [at(-18, -12.3), at(1.6, -12.3)], size: .85 }, { line: [at(7.6, -11.2), at(34, -11.2)], size: .85 }, { line: [at(8, -12.3), at(20, -12.3)], size: .85 }, { line: [at(55, -13.2), at(94, -13.2)], size: 1.35, gap: 1.2 }, { line: [at(55, -14.6), at(94, -14.6)], size: 1.6, gap: 1.4 }, { line: [[30.4, -193.9], [52.4, -208.1]], size: .62, gap: 1 }, { line: [[.3, -188.6], [13.3, -197]], size: .6 }, { line: [[13.8, -228.4], [10.4, -231.2]], size: .6 }],
  build: k => {
    // 학생회관 동쪽 들머리의 넓은 돌계단
    { const a: Point = [52.4, -209.2], d = Math.hypot(12.4, 20.2), u: Point = [-12.4 / d, -20.2 / d], n: Point = [-u[1], u[0]], p = (m: number, o: number): Point => [a[0] + u[0] * m + n[0] * o, a[1] + u[1] * m + n[1] * o], G = k.y(24, -197), foot = Math.min(k.y(...p(1, 4.2)), k.y(...p(5, 4.2))), c = p(2.9, 4), yaw = Math.atan2(n[0], n[1])
      k.tiers(c[0], c[1], 4.6, 7, .36, (G - foot) / 7, yaw, '#85888a', 2.1, foot)
      for (const m of [.55, 5.25]) { rail(k, p(m, 1.4), p(m, 4), G, foot + .16); rail(k, p(m, -.3), p(m, 1.4), G, G) } }
    // 복지관 남쪽 바깥 계단: 둥근 창 뚫린 판 앞뒤로 꺾어 오른다
    { const { at: q, yaw, door, storey } = BALCONY, g = k.y(...door), n = 9, run = .33, rise = storey / n / 2, slab = (m0: number, m1: number, o0: number, o1: number, top: number, t: number, tone: string) => { const [x, z] = q((m0 + m1) / 2, (o0 + o1) / 2); k.b.box(m1 - m0, t, o1 - o0, x, top - t / 2, z, tone, yaw); k.solid(x, z, m1 - m0, o1 - o0, yaw, top, top - t) }, side = 6.67, turn = side - n * run
      for (const i of [0, 1]) { const f = g + i * storey; for (let j = 0; j < n; j++) { slab(side - (j + 1) * run, side - j * run, .12, 1.45, f + rise * (j + 1), i ? .3 : rise * (j + 1) + 1, j % 2 ? '#b3ab98' : '#bdb5a2'); if (j < n - 1) slab(turn + j * run, turn + (j + 1) * run, -1.3, -.1, f + rise * (n + j + 1), .3, '#aaa391') }
        const mid = f + rise * n; slab(2.35, turn, -1.3, 1.45, mid, .28, '#c5b48c'); slab(turn + (n - 1) * run, 6.95, -1.3, -.1, f + storey, .3, '#aaa391'); slab(6.66, 10, -2, 1.45, f + storey, .28, '#c5b48c')
        rail(k, q(side, 1.4), q(turn, 1.4), f, mid); rail(k, q(turn, 1.4), q(2.4, 1.4), mid, mid); rail(k, q(2.4, 1.4), q(2.4, 0), mid, mid); rail(k, q(6.95, 1.4), q(9.95, 1.4), f + storey, f + storey); rail(k, q(9.95, 1.4), q(9.95, 0), f + storey, f + storey)
        const [x, z] = q(5.4, .08), h = f + 1.75; for (const [r, tone, o] of [[.62, '#d5d8d5', 0], [.52, '#2c3538', .03]] as [number, string, number][]) k.b.add(new THREE.CylinderGeometry(r, r, .06, 28).rotateX(Math.PI / 2).rotateY(yaw).translate(x + Math.sin(yaw) * o, h, z + Math.cos(yaw) * o), tone) }
      { const [x, z] = q(5.3, 0), h = storey * 2 + 1.5; k.b.box(3.2, h, .16, x, g + h / 2 - .4, z, '#b5b9b8', yaw); k.solid(x, z, 3.2, .16, yaw, g + h - .4, g - 1); for (let i = 1; i < 6; i++) { const [a, c] = q(5.3, .085); k.b.box(3.2, .03, .01, a, g + i * 1.15, c, '#989d9c', yaw) } }
      // 문 앞 난간과 세운 알림판
      for (const m of [6.7, 10.2]) rail(k, q(m, 4.6), q(m, 7), k.y(...q(m, 4.6)), k.y(...q(m, 7))); for (const [m, tone] of [[9.7, '#7a4f9e'], [10.1, '#2d3f86']] as [number, string][]) { const [x, z] = q(m, 2); k.box(x, z, .5, 1.6, .1, tone, yaw, 0, true) } }
    // 1공학관 앞 늘어진 나무 넷: 가지가 사람 키까지 내려온다
    willow(k, [[-31.4, -104, 4.4, 4.9, 3.9], [-26.4, -107.6, 4.3, 5, 4], [-29, -98.6, 3.6, 4.7, 3.6], [-20.8, -111.2, 3.8, 4.7, 3.7]])
    // 갈림길 모퉁이의 둥근 화분과 주황 안내대
    { const [x, z] = [-47.2, -101.9], y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.62, .5, .45, 14).translate(x, y + .2, z), '#77736a'); k.grow(x, y + .3, z, 4, .5); k.solid(x, z, 1.1, 1.1, 0, y + .5, y - .5) }
    { const [x, z] = [-46.8, -103.7], y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.13, .24, .9, 12).translate(x, y + .45, z), '#e2562b'); k.b.box(.34, .3, .26, x, y + 1.05, z, '#e2562b', .7); k.b.box(.36, .1, .28, x, y + 1.05, z, '#f0efea', .7) }
    k.bench(-40.4, -123, -.61)
    // 옆길가 잔디에 놓인 석물과 둥근 등
    k.globe(-21, -207.4); for (const [x, z, w, d, h, t] of [[-17.8, -210.4, 1.7, .9, .5, -.55], [-19.6, -209.4, 1.1, .7, .35, -.4], [-22.4, -207.6, 1.6, .9, .45, -.6], [-25.6, -205.8, 1.3, .7, .3, -.5], [-28.4, -204.2, .9, .7, .4, -.3]]) k.box(x, z, w, h, d, '#b9b4a8', t, 0, true); k.ball(-17.8, k.y(-17.8, -210.4) + .72, -210.4, .36, 1.2, .8, .9, .4, '#8f897c')
    // 복지관 서북쪽 옆벽을 따라 놓인 파란 아치 지붕과, 남쪽 끝 비탈을 받친 자연석 담
    { const A: Point = [-32.8, -192.4], U: Point = [.5363, .844], N: Point = [-.844, .5363], p = (m: number, o: number): Point => [A[0] + U[0] * m + N[0] * o, A[1] + U[1] * m + N[1] * o], yaw = -Math.atan2(U[1], U[0]), y = k.y(...p(4, 1.8)), R = 1.65, eave = y + 2.35, S = 8, long = 13
      const arc = (i: number): [number, number] => { const t = Math.PI * i / S; return [1.85 - Math.cos(t) * R, eave + Math.sin(t) * .95] }
      for (let i = 0; i < S; i++) { const [o0, h0] = arc(i), [o1, h1] = arc(i + 1), len = Math.hypot(o1 - o0, h1 - h0), [x, z] = p(long / 2 - 1.5, (o0 + o1) / 2); k.b.add(new THREE.BoxGeometry(long, .05, len + .02).rotateX(-Math.atan2(h1 - h0, o1 - o0)).rotateY(yaw).translate(x, (h0 + h1) / 2, z), i % 2 ? '#7d9dc4' : '#86a5ca'); for (let m = -1.5; m <= long - 1.5; m += 1.3) { const [a, c] = p(m, (o0 + o1) / 2); k.b.add(new THREE.BoxGeometry(.07, .07, len + .03).rotateX(-Math.atan2(h1 - h0, o1 - o0)).rotateY(yaw).translate(a, (h0 + h1) / 2 + .04, c), '#dfe5ea') } }
      for (const o of [.2, 3.5]) { const [x, z] = p(long / 2 - 1.5, o); k.b.box(long, .1, .1, x, eave, z, '#c8ced2', yaw) } for (let m = -1.4; m < long - 1; m += 2.55) { const [x, z] = p(m, 3.5), g = k.y(x, z); k.b.box(.1, eave - g + .1, .1, x, (eave + g) / 2, z, '#c8ced2', yaw); k.solid(x, z, .2, .2, yaw, eave, g - 1) }
      const s = new Sheets(), { stone } = masonry(k, s), a = p(43.8, -.2), c = p(43.8, 5); stone([a, c], ([x]) => k.y(...p(45.6, 0)) + .25 - (a[0] - x) * .18, ([x, z]) => k.y(x - 1, z - 1.6) - .8, .5, 'field'); k.out.push(...s.finish()) }
    const cyl = (x: number, z: number, r: number, h: number, from: number, tone: string, top = r) => k.b.add(new THREE.CylinderGeometry(top, r, h, 16).translate(x, from + h / 2, z), tone)
    // 명원 둘레와 맞은편, 가운데 띠의 돌 턱
    curb(k, [[51.4, -163.6], at(58, 7), at(98, 7.3)], [[52, -163.4], at(60, 7), at(97, 7.3)]); curb(k, [at(4, 7.9), at(40, 7.8)], [at(40, 7.8)]); curb(k, [at(-20, -7.8), at(36, -7.8)], [at(36, -7.8)]); curb(k, [at(54, -7.3), at(97, -7)], [at(55, -7.3), at(96, -7)]); { const m = bed(56, 97); curb(k, [...m, m[0]], []) }
    // 흰 기둥 등과 깃발. 2025년 7월 거리뷰의 여섯 자리(잰 값에서 3m 안, 화단 안으로 맞춤)
    for (const s of [-4.6, 15, 35.6, 57.4, 75.8, 94]) { const [x, z] = at(s, 0), y = k.y(x, z)
      if (s === 57.4) { cyl(x, z, .09, 4.4, y, '#2a2c2e', .06); cyl(x, z, .2, .4, y, '#2a2c2e'); cyl(x, z, .17, .4, y + 4.4, '#efe9d6', .3); cyl(x, z, .42, .3, y + 4.8, '#26282a', .08) } // 건널목 옆 하나만 네모갓 검은 등
      else { cyl(x, z, .1, 5.2, y, '#dfe2e1', .07); cyl(x, z, .2, .08, y, '#aeb2b1'); cyl(x, z, .15, .5, y + 5.2, '#f3f2ec'); cyl(x, z, .16, .1, y + 5.7, '#55595b') }
      k.flags(x, z, .56); k.solid(x, z, .3, .3, 0, y + 5, y - 1) }
    // 쉼터 안쪽 돌담: 앞길 쪽 비탈을 받친다
    { const [a, c] = BANK, floor = deckTop(k.y), n = 12, p = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], top = (f: number) => Math.max(floor + 1.55 - f * .5, k.y(p(f)[0] + 1.3, p(f)[1] + 2.3) + .45); for (let i = 0; i < n; i++) { const q = p(i / n), e = p((i + 1) / n); k.lean(q, e, .5, top(i / n), top((i + 1) / n), i % 2 ? '#6f6a62' : '#777168', undefined, { cap: '#8d877c' }); const len = Math.hypot(e[0] - q[0], e[1] - q[1]), yaw = -Math.atan2(e[1] - q[1], e[0] - q[0]); for (let h = 0; h < 3; h++) for (let j = 0; j < 3; j++) { const f = (j + .3 + h % 2 * .4) / 3.4, x = q[0] + (e[0] - q[0]) * f, z = q[1] + (e[1] - q[1]) * f, y = k.y(x, z) + .25 + h * .45; if (y < top(i / n) - .2) k.b.box(len / 3.6, .36, .1, x - Math.sin(yaw) * .27, y, z - Math.cos(yaw) * .27, ['#5f5b54', '#87817a', '#746e66'][(i + h + j) % 3], yaw) } } }
    k.wall([BANK[0], [5.7, -165.9]], 1, '#777168', { cap: '#8d877c', top: deckTop(k.y) + 1.55 })
    // 들머리 흰 난간, 꽃밭 턱
    for (const l of [[[23.4, -189.6], [20, -192.4], [18.6, -196.4]], [[27.4, -193.4], [24.4, -197.6]]] as Point[][]) k.fence(l, .95, '#e9ebe8', 1.2)
    k.wall([[.2, -186.6], [9.6, -191.6], [15.4, -194.8]], .3, '#c9c4b7')
    // 하늘색 안내 기둥, 우체통, 초록 표지
    k.box(42.6, -180, .75, 2.1, .3, '#4fa5d8', .9, 0, true); k.box(42.6, -180, .62, 1.7, .32, '#8cc4e6', .9, .28); k.box(32.6, -178.6, .36, .3, .36, '#3a3d40', .5); k.box(32.6, -178.6, .5, 1.05, .5, '#cf2a22', .5, .25, true); k.box(32.6, -178.6, .58, .07, .58, '#a81f19', .5, 1.28); k.box(33.6, -178, .7, 1.7, .12, '#2f8f86', .5, 0, true); for (const back of [0, Math.PI]) { const s = Math.sin(.5 + back), c = Math.cos(.5 + back), at = (x: number, z: number, by: number): Point => [x + s * by, z + c * by]; k.sign('우편', ...at(32.6, -178.6, .28), .95, .2, .5 + back, '#ffffff', undefined, k.y(32.6, -178.6)); k.box(...at(32.6, -178.6, .26), .3, .035, .02, '#3a1513', .5 + back, 1.12); for (const [i, name] of ['학생회관', '학생복지관'].entries()) k.sign(name, ...at(33.6, -178, .085), 1.38 - i * .24, .15, .5 + back, '#ffffff', undefined, k.y(33.6, -178)) }
    for (const [x, z] of [[34.6, -181.4], [40, -182.6], [31.4, -189.6], [-26, -124.6]]) { const y = k.y(x, z); cyl(x, z, .24, .05, y, '#26292b'); cyl(x, z, .15, .68, y + .04, '#e2602c', .03); cyl(x, z, .115, .13, y + .3, '#f2f1ec', .09) }
    // 버스 회차 앞 큰 현수막 틀
    { const x = -59.6, z = -95.2, yaw = 2.264, y = k.y(x, z) - .4, n: Point = [Math.sin(yaw), Math.cos(yaw)], u: Point = [Math.cos(yaw), -Math.sin(yaw)]; for (const s of [-3.5, 3.5]) k.b.box(.25, 8.4, .35, x + u[0] * s, y + 4.2, z + u[1] * s, '#4d5257', yaw); k.b.box(7, 2, .3, x, y + 7.2, z, '#3f3a42', yaw); k.sign('함께의 가치를 아는 인재', x + n[0] * .18, z + n[1] * .18, 7.4, .5, yaw, '#e9e4ec', undefined, y); const post = (s: number): Point => [x + u[0] * s + n[0] * .1, z + u[1] * s + n[1] * .1]; for (const [i, art] of (['award', 'ipp', 'academy', 'women', 'chip', 'science'] as const).entries()) k.banner(art, x + n[0] * .22, z + n[1] * .22, 6.4, .8, 6.12 - i * .92, yaw, { base: y, sag: .05, to: [post(-3.5), post(3.5)], wrap: .2 }); k.solid(x, z, 7.2, .5, yaw, y + 8, y - 1) }
    // 건물 뒤 철골 다리: 흰 살 옆면
    { const steel = '#6d655c', p0: Point = [6.4, -212.8], p1: Point = [1.4, -221.4], q = k.y(5, -217) + 5.1, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), t = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), at2 = (f: number, e: number): Point => [p0[0] + (p1[0] - p0[0]) * f + Math.sin(t) * e, p0[1] + (p1[1] - p0[1]) * f + Math.cos(t) * e]; const m = at2(.5, 0); k.b.box(len, .3, 5.8, m[0], q, m[1], '#8a847a', t); for (let i = 0; i <= 4; i++) { const c = at2(i / 4, 0); k.b.box(.22, .42, 6, c[0], q - .34, c[1], steel, t) }
      for (const e of [-2.8, 2.8]) { for (const f of [.04, .96]) { const c = at2(f, e); k.box(c[0], c[1], .3, q - k.y(...c), .3, steel, t, 0, true) } { const c = at2(.5, e * .97); k.b.box(len, 4.3, .05, c[0], q + 2.3, c[1], '#77838a', t) } for (let i = 0; i < 15; i++) { const c = at2(.5, e); k.b.box(len, i === 7 ? .24 : .13, .14, c[0], q + .3 + i * .29, c[1], '#d3d9da', t) } for (const f of [0, .25, .5, .75, 1]) { const c = at2(f, e); k.b.box(.1, 4.4, .16, c[0], q + 2.3, c[1], '#b4bcbe', t) } }
      const s0 = at2(1, -2), s1: Point = [s0[0] - 6.4, s0[1] + 3.8], y1 = k.y(...s1), N = 16; for (let i = 0; i < N; i++) { const f = (i + .5) / N, y = q + (y1 - q) * f; k.b.box(.42, .06, 1.3, s0[0] + (s1[0] - s0[0]) * f, y, s0[1] + (s1[1] - s0[1]) * f, '#7a7268', .54) } for (const e of [-.65, .65]) k.b.add(slab2(s0, s1, e, q, y1), steel) }
    skyway(k)
  },
}
function slab2(a: Point, c: Point, e: number, y0: number, y1: number) { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / d * e, nz = (c[0] - a[0]) / d * e; return new THREE.BoxGeometry(Math.hypot(d, y1 - y0), .25, .06).rotateZ(Math.atan2(y1 - y0, d)).rotateY(-Math.atan2(c[1] - a[1], c[0] - a[0])).translate((a[0] + c[0]) / 2 + nx, (y0 + y1) / 2 - .05, (a[1] + c[1]) / 2 + nz) }
