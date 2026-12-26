import * as THREE from 'three'
import type { Point } from '../campus'
import type { Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { bars, grove, kerb, line, row, YELLOW } from './draw'
import type { Survey } from '../works'
import { arc, side } from './side'
import { nearby } from './near'
import { yews } from './topiary'
import { drape, leafWall } from '../ivy'

/** 60주년채플관. 주차장 쪽 긴 벽을 기준으로 2025년 거리뷰 여섯 자리의 카메라를 함께 풀어 쟀다(가로 50cm, 높이 20cm 안팎, 벽을 따라서는 1m). 0은 주차장 바닥 */
const A: Point = [12.5, -302.5], B: Point = [-45, -264.8], IN: Point = [-12.4, -258.8], R = 22.6
const wallAt = (y = 0) => side(A, B, IN, y), bare = wallAt(), LOT = bare.at(40, -4), FLOOR = 4.4
/** 둥근 몸통. 주차장 쪽은 k 5에서 곧게 잘렸다 */
const drum: Point[] = arc(IN[0], IN[1], R, 199, -85.6, 30)
/** 둥근 창 일곱의 자리와 아래 덩어리의 양 끝 */
const MODULE = 5.25, first = 29.17, W0 = 23.1, W1 = 66.4
/** 주차장 서쪽과 길 쪽 옹벽 자리, 길 쪽 옹벽 윗면 [m, 높이] */
const WEST = 67.2, NORTH = -20.7, TOP: Point[] = [[14.5, .1], [20, .8], [27, 1.6], [33, 2.2], [40, 3], [46, 3.5], [51, 4.1], [57, 4.6], [WEST, 4.9]]
/** 옹벽 위 심은 띠와 그 뒤 오르막 찻길과 보도, 서쪽 계단 위 언덕. 땅 점이 2m 간격이라 보도 밖까지 골라야 턱이 물결치지 않는다. 찻길 높이는 옹벽 높이에서 어림 */
export const chapelPads: Survey[] = [
  { ring: [bare.at(8, -25), bare.at(8, -31.4), bare.at(14, -34.4), bare.at(24, -36.6), bare.at(92, -36.6), bare.at(92, -25)], from: LOT, soft: 1.2, spots: ([[14, -.2, -.3], [20, .4, .1], [27, 1.2, .7], [33, 1.8, 1.2], [40, 2.5, 1.8], [46, 3, 2.3], [51, 3.5, 2.7], [57, 4, 3.1], [62, 4.2, 3.4], [68, 4.4, 3.7], [75, 4.4, 4], [83, 4.6, 4.4], [92, 5, 4.9]] as const).flatMap(([m, h, road]) => [[-25, (h + road) / 2 - .1], [-26, road], [-29.4, road], [-33, road - .1], [-36.4, road - .25]].map(([k, y]): [number, number, number] => [...bare.at(m, k), y])).concat([[-25, -.25], [-28, -.4], [-31, -.65], [-34, -.95]].map(([k, y]): [number, number, number] => [...bare.at(8, k), y])) },
  { ring: [bare.at(71, -.5), bare.at(77, -.5), bare.at(77, -24), bare.at(71, -24)], from: LOT, soft: .3, spots: [[70.4, -1, 2.3], [77, -1, 3.4], [70.4, -7, 2.3], [77, -7, 2.9], [70.6, -10, .9], [72.4, -10, 2.2], [77, -10, 2.7], [70.4, -13, 2.5], [77, -13, 3], [70.4, -17, 3.6], [77, -17, 3.8], [70.4, -21, 4.3], [77, -21, 4.4]].map(([m, k, y]): [number, number, number] => [...bare.at(m, k), y]) },
  // 옹벽까지 고른 주차장 바닥과 큰 계단 앞 마당
  { ring: [bare.at(-9, 1), bare.at(-8, -8), bare.at(2, -14), bare.at(13.4, -20.6), bare.at(20, -23.4), bare.at(69.4, -23.4), bare.at(69.4, 2.4), bare.at(3, 2.4), bare.at(3, 11.6), bare.at(-6, 11.6)], from: LOT, soft: 0, spots: [[-9, 0, -.3], [-6, -8, -.25], [-6, 10, -.5], [0, 11, -.45], [2, 2, -.1], [4, -10, -.05], [14, -20, -.2], [20, -10, 0], [40, -10, 0], [40, -20, 0], [66, -2, 0], [66, -20, 0], [66, -10, 0]].map(([m, k, y]): [number, number, number] => [...bare.at(m, k), y]) },
]

export function chapel(t: Tools): Built {
  const { b, foot, wall, lip, roof, no, solids } = t, G = foot(LOT), s = wallAt(G), stone = '#d2cdbf', white = '#dfdcd3', dark = '#5f6365', tile = '#5b6064'
  // 아래 덩어리: 거친 돌, 짙은 벽돌 띠, 흰 돌판, 짙은 띠, 둥근 돌 테
  const low = s.quad(W0, W1, 0, 9); wall([low], G - .1, G + 2.04, 'chapelrock', { down: true }); wall([s.quad(W0, W1, -.04, 9)], G + 2.04, G + 2.95, 'chapelbrick'); wall([low], G + 2.95, G + 6.4, 'chapelstone'); wall([s.quad(W0, W1, -.06, 9)], G + 6.4, G + 7, 'chapelbrick'); s.box(b, W0 - .2, W1 + .2, 7, 7.2, -.25, .5, '#e6e4dc'); roof([low], G + 7.02, '#c9cbc7', white, 0)
  { // 벽 위에 얹은 둥근 돌 테. 3m마다 이음매
    const tube = (m0: number, m1: number, r: number, tone: string) => { const [x, z] = s.at((m0 + m1) / 2, -.02); b.add(new THREE.CylinderGeometry(r, r, m1 - m0, 10, 1, true).rotateZ(Math.PI / 2).rotateY(s.yaw).translate(x, G + 7.48, z), tone) }
    tube(W0 - .6, W1 + .6, .34, '#e2e2de'); for (let m = 24.4; m < W1; m += 1.5) tube(m - .025, m + .025, .352, '#b9bbb6') }
  // 돌기둥 사이로 짙은 벽돌 띠가 끊긴다. 둥근 창 일곱, 그 아래 좁은 창, 둥근 창 사이 넓은 창 여섯
  const teal = '#2f5256', rim = '#c9cbc6'
  for (let i = 0; i < 7; i++) {
    const m = first + i * MODULE, ring = (r: number, k: number, tone: string) => { const [px, pz] = s.at(m, -k); b.add(new THREE.CylinderGeometry(r, r, .1, 24).rotateX(Math.PI / 2).rotateY(Math.atan2(-s.n[0], -s.n[1])).translate(px, G + 4.75, pz), tone) }
    ring(.6, 0, rim); ring(.55, .03, '#33504f'); s.box(b, m - .4, m + .4, 5.75, 6.4, -.1, .1, stone); s.box(b, m - .42, m + .42, 2.04, 2.96, -.12, .1, stone); if (i !== 3) s.window(b, m, .06, .42, 1.82, { rows: [.3], k: -.02, edge: .06, frame: '#dcdcd6', glass: teal })
    if (i < 6) { const c = m + MODULE / 2; s.window(b, c, 3.95, 3.2, 1.65, { split: [.2, .8], edge: .05, frame: rim, glass: teal }); for (const o of [-1.29, 1.29]) s.box(b, c + o - .3, c + o + .3, 3.97, 5.58, -.085, -.06, '#3a4547'); s.box(b, c - .9, c + .9, 3.99, 5.56, -.075, -.05, i % 2 ? '#2f4a4a' : '#38544f') }
  }
  s.window(b, first + 3 * MODULE, .1, 2.1, 1.8, { split: [.33, .67], rows: [.45], edge: .06, frame: '#dcdcd6', glass: teal }); s.box(b, 23.7, 26.7, 0, 2.04, -.08, .1, '#c6c1b4'); s.box(b, 23.95, 26.4, 0, 1.86, -.1, .1, '#23282a')
  // 뒤로 물러나며 오르는 두 단. 첫 단은 테 바로 뒤에 선다
  const t1 = s.quad(24, 66.3, .7, 9), t2 = s.quad(28.2, 62.3, 2.2, 9); wall([t1], G + 7, G + 9.8, 'chapelstone'); roof([t1], G + 9.8, '#c9c7bf', '#e2dfd6', .02); wall([t2], G + 9.8, G + 14, 'chapelstone'); roof([t2], G + 14, '#c9c7bf', '#e2dfd6', .02)
  for (let i = 0; i < 6; i++) s.window(b, first + (i + .5) * MODULE, 10.8, 1.5, .5, { k: 2.2, edge: .04, frame: rim, glass: teal })
  for (let i = 0; i < 7; i++) { const m = first + i * MODULE; s.box(b, m - .4, m + .4, 8.5, 9.1, .58, .8, stone) }
  // 앞으로 나온 ㄱ자 틀과 그 뒤 반달 홈
  for (let i = 1; i < 6; i++) { const m = first + i * MODULE; s.box(b, m - .42, m + .42, 9.8, 14.4, 1, 1.9, '#d6d3c9'); s.box(b, m - .42, m + .42, 13.4, 14.4, 1.8, 5.1, '#d6d3c9')
    const half = Array.from({ length: 13 }, (_, j): Point => [m + 1.25 * Math.cos(Math.PI * j / 12), 15.7 + 1.25 * Math.sin(Math.PI * j / 12)]); s.prism(b, half, 4.2, 5.1, '#7b7872'); s.box(b, m - 1.3, m + 1.3, 15.56, 15.72, 4.8, 5.2, '#e3e1d8') }
  // 둥근 몸통. 가로 이음 줄이 돈다
  const top = G + 19.3, low2 = Math.min(...drum.map(foot), G) - .5; wall([drum], low2, top, 'chapeldrum', { down: true }); roof([drum], top, '#b9bab3', '#dcdedb', .55); for (const h of [8.2, 11, 13.8, 16.6]) lip(drum, G + h, .06, '#bdbbb3', -.22)
  s.box(b, 34, 56, 19.3, 19.35, 7, 9.6, '#7f8583'); for (let m = 35; m < 56; m += 3.1) s.box(b, m, m + 1.9, 19.3, 20.4, 7.5, 8.7, '#d4d7d5')
  { const g = new THREE.ConeGeometry(4.6, 2, 4).rotateY(Math.PI / 4 + s.yaw).translate(IN[0] - .6, top + 1, IN[1]); b.add(g, '#5f868c') } { const a = -79 * Math.PI / 180, n: Point = [Math.cos(a), Math.sin(a)]; no([IN[0] + n[0] * (R + .3), IN[1] + n[1] * (R + .3)], top - 1.75, n[0], n[1], '#35519a', 3) }
  // 큰 계단 위 유리 현관과 차양
  // 현관 벽은 몸통까지 이어진 넓은 돌벽이고, 왼쪽에 흰 막, 오른쪽에 파란 판이 걸려 있다
  { const q = s.quad(W0, 32, .7, 17); wall([q], G + FLOOR - 1, G + 10, 'chapelstone', { down: true }); roof([q], G + 10, '#c9c7bf', '#e2dfd6', .12)
    s.box(b, W0 - .08, W0 + .1, FLOOR, FLOOR + 2.45, .9, 10.7, '#2a3134'); s.box(b, W0 - .12, W0, FLOOR + .05, FLOOR + 2.35, 2.4, 7.7, 'glass#4d6a6e'); for (let k = 2.4; k < 7.8; k += 1.06) s.box(b, W0 - .18, W0, FLOOR, FLOOR + 2.4, k - .04, k + .04, '#cfd5d3'); s.box(b, W0 - .16, W0, FLOOR + 2.4, FLOOR + 2.75, .9, 10.7, '#c5d6d0'); s.box(b, W0 - .2, W0, FLOOR + .15, FLOOR + 2.2, 8.2, 10.1, '#eceae8'); s.box(b, W0 - .22, W0, FLOOR + 1, FLOOR + 1.5, 8.6, 9.7, '#c98d84'); s.box(b, W0 - .2, W0, FLOOR + .1, FLOOR + 2.3, 1, 2.3, '#27406f')
    s.box(b, W0 - 3, W0, FLOOR + 3.05, FLOOR + 3.1, 1.6, 10, '#a9c4ba'); for (const k of [1.7, 4.4, 7.1, 9.8]) s.box(b, W0 - 3, W0, FLOOR + 2.93, FLOOR + 3.05, k - .04, k + .04, '#dfe5e2'); s.box(b, W0 - 3.05, W0 - 2.95, FLOOR + 2.9, FLOOR + 3.08, 1.6, 10, '#dfe5e2')
    for (const k of [3.4, 8.1]) for (const o of [-1, 1]) for (let i = 0; i < 6; i++) { const f = i / 6; s.box(b, W0 - 2.2 * (1 - f) - .2, W0 - 2.2 * (1 - f) + .2, FLOOR + 3.1 + 1.5 * f, FLOOR + 3.4 + 1.5 * f, k + o * (1 - f) * 1.1 - .05, k + o * (1 - f) * 1.1 + .05, '#e6eae8') }
    for (const k of [12.6, 13.2]) s.box(b, W0 - .22, W0 - .08, FLOOR, FLOOR + 4.6, k - .07, k + .07, '#d3d6d6'); solids.push({ ring: q, top: G + 10 }) }
  // 계단을 따라 내려오는 기와 담
  const steps: [number, number, number][] = [[1.5, 3.15, 1.6], [3.15, 4.9, 2.25], [4.9, 10.8, 3.1], [10.8, 12.6, 3.7], [12.6, 19.45, 4.4], [19.45, 21.3, 6.45], [21.3, W0, 7.05]]
  for (const [m0, m1, h] of steps) { // 돌 턱, 거친 돌, 짙은 벽돌 띠, 처마 밑 흰 회벽, 기와. 맨 위 두 칸은 흰 돌벽이 높고 처마 밑에만 띠가 있다
    const rough = Math.max(.42, Math.min(2.04, h - 1.45)), tall = h > 5, band = tall ? 2.95 : h - .82; wall([s.quad(m0, m1, 0, .7)], G - .6, G + rough, rough > .5 ? 'chapelrock' : 'chapelstone'); wall([s.quad(m0, m1, -.02, .72)], G + rough, G + band, 'chapelbrick'); wall([s.quad(m0, m1, 0, .7)], G + band, G + h - .3, 'chapelstone'); if (tall) wall([s.quad(m0, m1, -.02, .72)], G + h - .95, G + h - .55, 'chapelbrick')
    s.box(b, m0 - .1, m1 + .1, h - .36, h - .22, -.1, .8, dark); s.prism(b, [[m0 - .12, h - .22], [m1 + .12, h - .22], [m1 + .12, h - .1], [m0 - .12, h - .1]], -.26, .96, tile); s.box(b, m0 - .08, m1 + .08, h - .1, h + .04, -.06, .76, tile); s.box(b, m0 - .2, m1 + .2, h + .04, h + .2, .22, .48, '#4c5256'); s.box(b, m0 - .24, m0 - .02, h + .02, h + .36, .23, .47, '#596065')
    for (let m = m0; m < m1; m += .7) s.box(b, m - .1, m + .1, h - .2, h - .02, -.3, 1, '#777d80'); solids.push({ ring: s.quad(m0, m1, 0, .7), top: G + h }) }
  // 서쪽 끝에서 언덕으로 꺾여 오르는 기와 담
  for (const [k0, k1, h] of [[0, 4, 6.2], [4, 8.6, 7]] as const) { s.box(b, W1, W1 + .8, -1, h, k0, k1, white); s.box(b, W1 - .3, W1 + 1.1, h, h + .2, k0 - .15, k1 + .15, tile); s.box(b, W1 + .2, W1 + .6, h + .2, h + .4, k0 - .15, k1 + .15, '#4c5256') }
  // 학생회관 뒷길에서 들어오는 작은 문
  { const q: Point[] = [[-3.6, -238.6], [2.4, -242.4], [8, -233.4], [2.4, -229.8]], y = foot([18, -226]), e = side(q[3], q[2], [0, -240], y - 2.4); wall([q], y - 5, y + 1.5, 'chapelstone', { down: true }); roof([q], y + 1.5, '#c9cbc7', '#dfe0dc', .2); e.box(b, 1, 5.6, 0, 2.7, -.08, .1, '#2d3335'); e.window(b, 2.5, .05, 2.4, 2.5, { split: [.5], rows: [.8], k: -.1 }); e.box(b, .1, 6.6, 3.2, 3.45, -1.2, .1, '#dfe0dc'); solids.push({ ring: q, top: y + 1.5 }) }
  solids.push({ ring: low, top: G + 7 }, { ring: t1, top: G + 9.8 }, { ring: t2, top: G + 14 }, { ring: drum, top })
  return { base: G, top: top + 2, roof: top }
}

const stalls = (m0: number, m1: number, k0: number, k1: number) => Array.from({ length: Math.round((m1 - m0) / 2.55) + 1 }, (_, i) => line([bare.at(m0 + i * 2.55, k0), bare.at(m0 + i * 2.55, k1)], .12))
/** 길과 주차장 사이 심은 띠. 항공사진에서 잰 윤곽 */
const ISLAND: Point[] = [bare.at(WEST, -19.6), bare.at(16, -19.8), bare.at(13.9, -20.4), bare.at(13.1, -22), bare.at(14, -23.8), bare.at(16.4, -24.6), bare.at(50, -25), bare.at(WEST, -25.6)]
/** 채플관 앞 주차장, 큰 계단, 앞 정원, 언덕 */
export const chapelYard: Partial<Yard> = {
  floors: [{ ring: [bare.at(-7, -2.4), bare.at(65.6, -2.4), bare.at(65.6, -20), bare.at(-2, -20)], look: 'asphalt' }, { ring: bare.quad(1, 65.6, -2.4, .2), look: 'tan' }, { ring: [bare.at(65.6, .2), bare.at(68, .2), bare.at(68, -20), bare.at(65.6, -20)], look: 'grass' },
    // 큰 계단 앞 보도블록 마당
    { ring: [bare.at(2, 0), [8.6, -307], [10, -309], [13, -310], [20, -308.6], [22.8, -305.6], [24.2, -302], [24.8, -297], [24.6, -291], [18, -291.8], [14, -288]], look: 'tan' }, { ring: [[22.8, -305.6], [30, -304], [38, -302], [38, -291.4], [24.6, -291], [24.8, -297], [24.2, -302]], look: 'asphalt' }, { ring: ISLAND, look: 'grass' }, { ring: bare.quad(65.4, 67.4, -11.1, -8.7), look: 'stone' }],
  lines: [kerb(bare.at(1, -2.4), bare.at(65.6, -2.4), bare.at(65.6, -19.6)), kerb(bare.at(1, -2.4), [8.6, -307], [10, -309], [13, -310], [20, -308.6], [22.8, -305.6], [24.2, -302], [24.8, -297], [24.6, -291]), kerb(...ISLAND), ...stalls(5.4, 64.2, -3, -8.3), line([bare.at(5.4, -8.3), bare.at(64.4, -8.3)], .12), ...stalls(15.4, 64.4, -14.5, -19.5), line([bare.at(15.4, -14.5), bare.at(64.4, -14.5)], .12),
    // 장애인 칸, 들머리 횡단보도
    line([bare.at(6.7, -3.3), bare.at(6.7, -8.1)], 2.3, '#5b8fbe'), ...bars([3.2, -316], [6, -309.6], [3.2, 1], 5, .5),
    // 오르막 찻길의 미끄럼막이 띠와 가운데 노란 줄, 벽돌 깐 건널목
    ...Array.from({ length: 22 }, (_, i) => 14 + i * 2.2).filter(m => Math.abs(m - 50) > 2.4).map(m => line([bare.at(m, -25.8), bare.at(m, -32.6)], 1.1, '#686b69')), line([bare.at(50, -25.6), bare.at(50, -32.8)], 3.4, '#b39a78'), line([bare.at(15, -29.2), bare.at(47, -29.2)], .14, YELLOW)],
  clear: [[bare.at(-9, -4), bare.at(72, -3), bare.at(72, -27), bare.at(24, -26), bare.at(-2, -18)], bare.quad(-9, 30, -3, 13), [[8, -310], [21, -310], [34, -304], [36, -290], [18, -291], [10, -300]], [[-8, -246], [4, -246], [22, -226], [16, -222], [-4, -232]], [[-46, -262], [-36, -240], [-20, -234], [2, -236], [12, -250], [10, -266], [0, -280], [18, -290], [16, -304], [-50, -268]]],
  trees: [
    ...row(bare.at(17, -22), bare.at(65, -22.8), 6, 1, 1.15),
    // 계단 옆 비탈의 떨기나무와 앞 정원의 둥글게 깎은 향나무
    [7, -281.6, 8, .5], [10.6, -284, 8, .55], [5.4, -276.6, 0, .6], [12.6, -280, 0, .6], 
    ...grove([[13, -274], [30, -279], [48, -268], [46, -246], [34, -236], [22, -234], [14, -246]], 7.4, [3, 3, 0], 1.18), ...row([-49.6, -259], [-42, -248], 4, 16, 1.25), ...row([-54.6, -258], [-49, -247], 4, 16, 1.35), [-57.4, -262.6, 0, .95],
    // 서쪽 계단 옆 언덕의 덤불
    ...[[70.4, -3], [72, -5.6], [70.6, -6.6], [73.6, -3.2], [70.8, -13], [72.6, -14.6], [70.6, -16.4], [73.4, -18], [75.6, -6.4], [75.4, -14]].map(([m, k], i): [number, number, 4, number] => [...bare.at(m, k), 4, 1.1 + i * 3 % 4 * .12]),
    [-3, -223, 3, .75], [13, -231.4, 3, .8], [-12, -221, 3, .8], [-20, -217, 0, .6], [14, -238, 3, .85], [16.6, -229.6, 3, .8], [-27, -222, 3, .9], [-31, -216, 3, .85], [-50, -240, 3, .9], [-58, -232, 6, .9], [-64, -244, 6, .95], [-60, -222, 3, .9],
    
  ],
  hedges: [{ line: [[18.6, -290.6], [27, -290.8], [36.4, -290.6]], size: 1, flat: .6 }, { line: [[25, -285.6], [35, -286.6]], size: 1.05, gap: 1.3 }, { line: [bare.at(66.8, -23.4), bare.at(50, -23.2), bare.at(26, -23)], size: 1.6, flat: .8 }],
  build: k => {
    const G = k.y(...LOT), s = wallAt(G), yaw = Math.atan2(-s.u[0], -s.u[1]), stone = '#cfcdc4', mid = s.at(1.9, 6), base = k.y(...s.at(.9, 6)), rise = (G + FLOOR - base) / 28
    // 큰 계단 스물여덟 단, 가운데 참
    k.tiers(mid[0], mid[1], 10.4, 14, .335, rise, yaw, stone, 1.2, base); { const p = s.at(1.9 + 14 * .335 + 1.2, 6); k.tiers(p[0], p[1], 10.4, 14, .335, rise, yaw, stone, .6, base + 14 * rise) }
    k.platform([s.at(12.3, .6), s.at(W0 + .1, .6), s.at(W0 + .1, 11.2), s.at(12.3, 11.2)], G + FLOOR, 'stone', stone, 6)
    for (const [m0, m1, h0, h1] of [[1.6, 6.8, .9, 3], [6.8, 8, 3, 3], [8, 12.8, 3, FLOOR + .9], [12.8, W0 - .1, FLOOR + .9, FLOOR + .7]] as const) k.lean(s.at(m0, 11.4), s.at(m1, 11.4), .4, G + h0, G + h1, '#d9d9d4', undefined, { cap: '#e6e6e1', from: G - 2 })
    { const p = s.at(6.6, 11.4); k.b.box(.5, .5, .06, p[0] - s.n[0] * .24, G + 2.4, p[1] - s.n[1] * .24, '#e4a9a0', s.yaw) } { const p = s.at(.4, 11.7); k.b.box(.5, 1.1, .3, p[0], G + .5, p[1], '#f2f6f8', s.yaw); k.b.box(.52, .3, .32, p[0], G + .9, p[1], '#4aa3d0', s.yaw) }
    // 주차장 서쪽 끝: 골진 콘크리트 옹벽 사이로 산으로 오르는 계단
    const e = side(s.at(WEST, -1), s.at(WEST, NORTH), s.at(75, -8), G), n = side(s.at(TOP[0][0], NORTH), s.at(WEST, NORTH), s.at(40, -28), G), rib = '#a9a093', cap = '#8f877a', y = 2.6, { fine, close } = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, s.at(45, -12), G + 2)
    // 세로로 골진 콘크리트 옹벽: 골 사이 튀어나온 살을 좁은 간격으로
    const ribs = (w: typeof e, m0: number, m1: number, h0: number, h1: number) => { k.lean(w.at(m0), w.at(m1), .5, G + h0, G + h1, rib, undefined, { cap, from: G - 1.5 }); for (let m = m0 + .2; m < m1; m += .27) { const h = h0 + (h1 - h0) * (m - m0) / (m1 - m0) - .15; if (h > .2) w.box(fine, m - .055, m + .055, -.5, h, -.3, -.2, Math.floor(m * 3.7) % 6 ? '#9f9587' : '#8b8274') } }
    ribs(e, -1.2, 7.7, y, y); ribs(e, 10.1, 11.4, y + .1, y + .2); ribs(e, 11.4, e.long, y + .2, 4.9); for (let i = 1; i < TOP.length; i++) ribs(n, TOP[i - 1][0] - TOP[0][0], TOP[i][0] - TOP[0][0], TOP[i - 1][1], TOP[i][1])
    { const p = e.at(8.9, 0); k.tiers(p[0], p[1], 2.3, 15, .32, y / 15, Math.atan2(-e.n[0], -e.n[1]), '#7d766c', .8, G); for (const m of [7.7, 10.1]) k.lean(e.at(m, 0), e.at(m, 5.4), .35, G + y, G + y + .3, rib, undefined, { from: G - 1 }) }
    // 옹벽 뒤 흙: 땅 칸이 성겨 벽 바로 뒤가 꺼지지 않게 채운다
    for (let i = 1; i < TOP.length; i++) { const [m0, h0] = TOP[i - 1], [m1, h1] = TOP[i], a = s.at(m0, NORTH - 2.45), c = s.at(m1, NORTH - 2.45); k.lean(a, c, 4.6, G + h0 - .3, G + h1 - .3, '#6f8a45', undefined, { from: G - 1 })
      { const p = s.at(m0, NORTH - 4.77), q = s.at(m1, NORTH - 4.77), out: Point = [-s.n[0], -s.n[1]], y: [number, number] = [G + h0 - .3, G + h1 - .3]; leafWall(k, p, q, y, G - 1, out); drape(k, p, q, y, out, 1.1) }
      // 옹벽을 덮을 듯 우거진 산울타리
      for (let m = m0 + .5; m < m1; m += 1.35) for (const [o, r] of [[1.2, .92]]) { const [x, z] = s.at(m + o * .4, NORTH - o); k.grow(x, G + h0 + (h1 - h0) * (m - m0) / (m1 - m0) - .1, z, 17, r + Math.sin(m * 5 + o) * .07) } }
    for (const [m0, m1, h0, h1] of [[-1.2, 7.6, 2.3, 2.3], [10.3, e.long, 2.5, 4.6]]) k.lean(e.at(m0, 2.3), e.at(m1, 2.3), 4.2, G + h0, G + h1, '#6f8a45', undefined, { from: G - 1 })
    close()
    // 계단 남쪽 뾰족하게 다듬은 나무 둘, 큰 계단 왼쪽 정원의 다듬은 주목들
    yews(k, [[...s.at(66.4, -4), 4.4, 1], [...s.at(66.45, -6.9), 6.2, .85], [18.2, -286.6, 5.6, 2], [22.6, -287.6, 3.4, 1.15], [25.8, -288.6, 2.6, .95], [29.2, -287.8, 3.6, 1.4], [33.4, -288.8, 2.9, 1.15]])
    // 뒷문으로 내려가는 길과 검은 난간
    const h = k.y(18, -226); k.bridge([11.6, -226.6], [5.4, -231.6], 2.6, k.y(11.6, -226.6), h - 2.4, '#c9c4b4', '#c4c1b6')
  },
}
