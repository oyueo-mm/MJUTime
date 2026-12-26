import * as THREE from 'three'
import { stelePads } from './monument'
import type { CampusId, Point } from './campus'
import { Builder } from './builder'
import { edgeDistance, inRing, type Ground } from './geo'
import { avenue } from './avenue'
import { settle } from './heights'
import { relevel } from './nature/heights'
import { pads } from './nature/pads'
import { formwork } from './nature/form'
import { STORE_WALK } from './shopfront'
import { shift, type Street } from './street'
import { WELL2 } from './nature/back2'

const LOOK = { stone: ['#8f8a80', '#a29c90'], block: ['#cbb893', '#d8c8a6'], plain: ['#b9b3a2', '#c4bfb0'], brick: ['#85584a', '#8a8a86'], rock: ['#666a6c', '#7f9a58'] } as const
/** 길 옆 축대. 길 위 두 점 사이에서 up이 있는 쪽이 높다. 거리뷰를 보고 놓았고 높이는 어림. */
interface Wall { span: [Point, Point]; up: Point; h: number; look: keyof typeof LOOK; rail?: boolean; /** x 자리마다 다른 높이. 서쪽부터 */ rise?: [number, number][] }
/** 바깥 계단. from이 아래, to가 위 */
/** rest: 중간 참. from에서 잰 거리 두 개와, 참의 높이를 재는 땅과 거기서 더 올라간 높이. 남쪽은 난간 없이 트인다(both면 양쪽 난간) */
interface Stair { from: Point; to: Point; w: number; wood?: true | string; tone?: [string, string]; rest?: { span: [number, number]; at: Point; up: number; both?: true; /** 참의 남쪽 난간을 튼다 */ open?: true } }
const WALLS: Record<CampusId, Wall[]> = {
  human: [
  ],
  nature: [
    // 생활관 가는 길. 끊기지 않는 콘크리트 옹벽. 서쪽 절반의 높이는 거리뷰 여섯 자리에서 쟀다
    { span: [[-371, -166], [-72, -111]], up: [-300, -130], h: 2.7, look: 'plain', rise: [[-371, 3.3], [-362, 3.7], [-350, 4], [-330, 3.8], [-314, 3.6], [-312, 3.1], [-303, 3.4], [-300, 2.5], [-295.5, 2.4], [-294, 2.05], [-262, 2.05], [-240, 2.7]] },
  ],
}
/** 거리뷰에서 평평해 보이는 마당과 길. 두 점의 높이를 잇는 면으로 고른다 */
/** sharp: 옆 땅은 그대로 두고 판다. drop: 두 번째 점을 그만큼 낮춘다 */
export type Pad = { ring: Point[]; at: [Point, Point]; drop?: number; sharp?: boolean }
/** 거리뷰 여러 자리에서 잰 높이. from의 땅을 0으로 놓고 [x, z, 높이]를 잇는다. soft는 바깥 땅과 섞는 폭, plane은 비탈(둘레 점들로 기운 면을 맞춘다) */
export type Survey = { ring: Point[]; from: Point; spots: [number, number, number][]; soft?: number; plane?: boolean }
/** 있는 땅 위에 더하는 둔덕. lift는 그 자리에서 더할 높이 */
export type Lift = { ring: Point[]; lift: (x: number, z: number) => number }
/** 식으로 적은 비탈. from의 땅을 0으로 놓고 shape가 그 자리의 높이를 준다. edge를 적으면 고르기 전 그 점들의 높이를 셋째로 받는다. soft는 바깥 땅과 섞는 폭 */
export type Shape = { ring: Point[]; from: Point; shape: (x: number, z: number, edge: number[]) => number; soft: number; edge?: Point[] }
/** 계단 밑 땅을 깎는다. 양 끝 [x, 높이를 재는 자리, 더하는 높이]를 x를 따라 잇고, 그보다 높은 땅만 낮춘다 */
export type Trench = { ring: Point[]; under: [[number, Point, number], [number, Point, number]]; soft: number }
/** 학생회관 앞을 잴 때 0으로 놓은 자리 */
export const PLAZA: Point = [-252.2, 293.8]
/** 도서관 앞 계단 참에서 이어지는 쉼 자리. foot 땅에서 up만큼 위, 계단 참과 같은 높이 */
export const TERRACE_SEAT: { ring: Point[]; foot: Point; up: number } = { foot: [-231, 262], up: 3.36, ring: [[-243.1, 264.3], [-240.3, 264.45], [-239.1, 266.2], [-238.7, 270], [-239.3, 273.6], [-240.7, 276.4], [-242.8, 276.2], [-243.35, 270]] }
/** 쉼 자리 난간 아래에 한 단 낮게 놓인 긴 의자 자리. 위치는 사용자의 기억, 높이와 폭은 어림. 땅을 오려 내려면 볼록해야 한다 */
export const TERRACE_STEP: { ring: Point[]; up: number } = { up: 2.5, ring: [[-239.5, 265.1], [-236.7, 265.1], [-236.2, 269], [-236.5, 272.4], [-237.1, 274.2], [-239, 274]] }
/** 학생회관 서쪽 벽 좌표: m은 북쪽 모서리에서 남쪽으로, d는 벽에서 서쪽으로 */
export const westSide = (m: number, d = 0): Point => [-286.1 + .0737 * m - .9973 * d, 256.6 + .9973 * m + .0737 * d]
/** 학생회관 북쪽 벽 좌표: m은 동쪽 모서리에서 서쪽으로, d는 벽에서 북쪽으로 */
export const northSide = (m: number, d = 0): Point => [-255.5 - .99719 * m - .07495 * d, 254.3 + .07495 * m - .99719 * d]
/** 꺼진 자리를 두른 낮은 담. 동쪽 끝에서 북쪽 벽을 따라가다 서쪽 벽의 계단참에서 끝난다. 벽 이음매 간격으로 2025년 거리뷰 네 자리를 풀어 잰 것(20cm 안팎): 담은 벽에서 1.5~2.3m */
export const SUNKEN_WALL: Point[] = [northSide(-.4, .1), northSide(-.4, 1.5), northSide(.4, 2.15), northSide(2, 2.3), northSide(11, 2.2), northSide(20, 2.05), northSide(26, 1.85), northSide(29.6, 1.6), westSide(-1.6, -.4), westSide(-1.45, .2), westSide(-1.1, .72), westSide(-.6, 1), westSide(0, 1.14), westSide(2.4, 1.36), westSide(4.6, 1.5), westSide(5.2, 1.53)]
/** 학생회관 북쪽과 서쪽 벽 밑의 꺼진 자리와 그 바닥 높이(1층 바닥 3.11). 바닥은 안 보여 어림. 서쪽은 붉은 경사로 밑까지 이어진다. 땅을 오려 내려면 고리마다 볼록해야 한다 */
export const SUNKEN: { rings: Point[][]; up: number } = { up: 3, rings: [
  [northSide(-.4, -.3), ...SUNKEN_WALL.slice(1, 13), westSide(.3, 1.17), westSide(.3, -.3)],
  [westSide(.3, -.3), westSide(.3, 1.17), ...SUNKEN_WALL.slice(13), westSide(20.4, 1.6), westSide(20.4, -.3)],
] }
/** 종합관 동쪽 초록 지붕 아래 지하 계단 자리와 그 바닥 높이. 깊이는 어림 */
export const STAIRWELL: { ring: Point[]; up: number } = { up: 4.66, ring: [[-298.7, 275.4], [-295.34, 275.4], [-295.34, 283.02], [-298.7, 283.02]] }
/** 미래관 서쪽 찻길: 가운데 자리, 동북쪽으로 난 방향, 높이 */
export const MIRAE_LINE: [number, number, number, number, number][] = [[-472, 297, .744, -.667, 0], [-484.4, 283.2, .744, -.667, 1.75], [-495.2, 271.1, .726, -.687, 3.6], [-507.1, 259.2, .85, -.53, 6.4]]
/** 축대 위와 언덕을 덮은 덩굴 */
export const MIRAE_IVY = [[1, 8.7, 1], [1, 11.6, 1.2], [1, 13, 1.3], [2, 8.7, 1], [2, 11.6, 1.2], [2, 13, 1.3]].map(([i, d, size]) => ({ line: [i, i + 1].map((j): Point => [MIRAE_LINE[j][0] + MIRAE_LINE[j][2] * d, MIRAE_LINE[j][1] + MIRAE_LINE[j][3] * d]), size })).concat([{ line: [[-500.4, 254.6], [-494.4, 251.6]], size: 1.4 }, { line: [[-499, 252.4], [-493.4, 249.6]], size: 1.4 }, { line: [[-476, 270.8], [-466, 270], [-452, 270.6], [-440, 270.4]], size: 1.4 }])
export const MIRAE_ROAD = (near: number, far: number, from = 0): Point[] => { const row = (d: number) => MIRAE_LINE.slice(from).map(([x, z, nx, nz]): Point => [x + nx * d, z + nz * d]); return [...row(near), ...row(far).reverse()] }
/** MCC관 앞길이 큰길로 내려오는 끝. 그대로 두면 사거리 가운데에 1m 턱이 져 버스가 튄다. 큰길 높이에서 고르게 올린다. 공개판 땅은 `settle`이 이미 이어 놓아, 여기서 또 펴면 도리어 턱이 진다 */
/** 미래관 앞 주차장 밑으로 내려가는 길. 공개판 땅에서는 남쪽 마당이 주차장보다 그만큼 낮아 길이 도리어 올라가므로 `DIVE_OURS`로 바꾼다 */
const DIVE: Survey = { ring: [[-430.6, 335], [-411.8, 335], [-411.8, 349], [-420.4, 349], [-420.4, 353.4], [-430.6, 353.4]], from: [-405.6, 304.5], soft: 0, spots: [[-426, 336, -4.4], [-416, 340, -4.4], [-426, 345, -4], [-426, 353, -3.5]] }
const DIVE_OURS: Shape = { ring: [[-430.6, 335], [-411.8, 335], [-411.8, 354], [-430.6, 354]], from: [-405.6, 304.5], soft: 1, edge: [[-426, 356], [-416, 356], [-412, 356]], shape: (x, z, [a, b, c]) => { const south = x < -416 ? a + (b - a) * Math.max(0, x + 426) / 10 : b + (c - b) * Math.min(1, (x + 416) / 4); return south - (354 - z) * (x < -420.4 ? .05 : .01) } }
const CORNER = { ring: [[-353, 469], [-343.5, 458.5], [-369, 436], [-377, 445]] as Point[], at: [[-345, 465], [-373, 440.5]] as [Point, Point] }
/** 다리 어귀의 길은 나무판보다 이만큼 낮다. 다리 높이는 낮추기 전 땅에서 잰다(`terrace`) */
export const GATE_DIP = .2
const PADS: Record<CampusId, (Pad | Survey | Lift | Shape | Trench)[]> = {
  human: [
    ...stelePads, STORE_WALK,
    { ring: [[-287.8, 280], [-287.8, 297.6], [-279, 300.8], [-272, 301.4], [-258, 301], [-251.5, 299.5], [-250.6, 285], [-252, 277], [-262, 278], [-276, 279]], from: PLAZA, soft: 3, spots: [[-252.2, 293.8, 0], [-260.7, 298.1, .2], [-251.5, 299.5, -.75], [-263, 284, .9], [-254, 282, .9], [-251, 280, 1.2], [-274, 283.3, 1.15], [-274.2, 292.8, .9], [-285.9, 293.5, 1.75], [-287.5, 285, 1.95], [-284, 285.2, 1.95], [-276, 283.6, 1.5], [-282.3, 285.5, 1.77], [-280.1, 295.5, 1.24], [-278.3, 299.8, .95], [-287.5, 297, 1.6], [-263.7, 286.7, .7], [-268.4, 287, .84], [-262.8, 290.3, .46], [-263.6, 295.3, .3], [-272, 301, .5]] },
    { ring: [[-300, 281], [-289.6, 281], [-289.6, 295], [-293.6, 295.4], [-293.6, 300.6], [-300, 300.6]], from: PLAZA, soft: 0, spots: [[-293.8, 297, 7.2], [-290, 288, 7.4], [-300, 290, 7.6]] },
    // 미래관 서쪽 문 앞 마당과 건물을 따라가는 길. 문턱(미래관 앞길 +0.92m)보다 한 단 낮다
    { ring: [[-457, 303], [-450.4, 302.6], [-434.6, 301.4], [-434.6, 303.9], [-448.4, 305.1], [-449.4, 306.2], [-456.4, 306.6]], from: [-405.6, 304.5], soft: 1.6, spots: [[-456, 304.5, .8], [-452, 304.5, .8], [-450, 304, .76], [-444, 303.6, .42], [-438, 303, .22], [-434.8, 302.8, .16]] },
    // 종합관 동쪽 문 앞. 길과 같은 높이
    { ring: [[-304.4, 287.6], [-299.6, 287.4], [-299.6, 294.6], [-303.4, 294.8]], from: PLAZA, soft: 2, spots: [[-300, 290, 7.6], [-304, 290, 7.55], [-302, 294, 7.45]] },
    // 정문: 올라가는 길과 나가는 길, 횡단보도, MCC관 앞마당
    { ring: [[-250.9, 299.4], [-248, 297.4], [-236.8, 312.8], [-231.8, 319.4], [-222, 325.6], [-207, 322], [-210, 334], [-222, 338], [-230, 346], [-234, 353], [-250, 367], [-258, 371], [-259, 330.4], [-245.6, 330.4], [-245.4, 327.6], [-249.8, 320.4], [-262, 308.6], [-267, 303], [-261, 300.6]], from: PLAZA, plane: true, soft: 7, spots: [[-252.2, 293.8, 0], [-251.5, 299.5, -.75], [-260.7, 298.1, .2], [-263.6, 303, -.3], [-256, 302, -.75], [-245, 309, -2.45], [-240, 316.5, -3.75], [-238.9, 314.7, -3.66], [-236.2, 318.2, -4.2], [-237, 312.8, -3.66], [-234.7, 316.1, -4.12], [-233.9, 321.3, -4.65], [-231.8, 318.9, -4.54], [-231.2, 328.4, -5.17], [-225.5, 336.1, -5.53], [-245.5, 327.4, -5.1], [-250.4, 321.3, -4.05], [-260.5, 308, -1.5], [-254.5, 315.4, -3], [-245.1, 330.2, -5.71], [-257, 332, -5.8], [-257, 339, -6.2], [-246.4, 340.1, -6.28], [-243, 343, -6.45], [-238, 339.6, -6.15], [-245, 349, -6.5], [-246.4, 356, -6.5], [-257, 350, -6.5], [-257, 361, -6.6], [-241, 353, -6.45], [-235, 347, -6.35], [-248, 361.6, -6.95], [-238, 354.6, -6.9], [-250, 366.4, -7.05], [-258, 371, -7.05], [-222, 341, -5.95], [-210, 332, -5.8], [-207, 322, -5.2], [-220.1, 315.4, -4.24], [-224, 326, -5.1], [-215, 328, -5.3]] },
    // MCC관 남서쪽 앞길. 거리뷰 아홉 자리에서 잰 고른 오르막
    { ring: [[-355, 465], [-374, 453], [-388, 439], [-398, 428], [-410, 418], [-420, 405], [-428, 390], [-433.6, 376], [-421.6, 369.6], [-416, 380], [-410, 391.8], [-404.6, 399.4], [-396.4, 407.4], [-391.6, 411], [-391.8, 415], [-383.6, 421.4], [-377.2, 428.2], [-368.8, 436.2], [-360.6, 443], [-347, 452]], from: [-360, 424], plane: true, soft: 2.5, spots: [[-356.6, 464.2, 0.15], [-352.0, 459.0, 0.15], [-347.4, 453.8, 0.15], [-370.7, 451.8, 1.20], [-366.0, 446.6, 1.20], [-361.3, 441.4, 1.20], [-385.0, 439.0, 2.35], [-380.3, 433.8, 2.35], [-375.6, 428.6, 2.35], [-392.8, 431.9, 2.90], [-387.9, 426.9, 2.90], [-383.0, 421.9, 2.90], [-399.4, 424.9, 3.60], [-394.6, 419.8, 3.60], [-389.8, 414.7, 3.60], [-405.8, 419.4, 4.25], [-401.2, 414.2, 4.25], [-396.6, 409.0, 4.25], [-414.9, 410.9, 5.00], [-409.2, 406.9, 5.00], [-403.5, 402.9, 5.00], [-424.8, 392.9, 6.85], [-418.6, 389.6, 6.85], [-412.4, 386.3, 6.85], [-434.0, 375.9, 9.10], [-427.8, 372.6, 9.10], [-421.6, 369.3, 9.10]] },
    CORNER,
    // 큰길 모퉁이 남서쪽. 거리뷰에서 잰 상가 앞마당 끝(아래 표)보다 턱 하나 15cm 낮은 찻길로 편다. 서쪽 끝 두 점은 그대로 이은 어림
    { ring: [[-364, 474], [-352, 484], [-390, 524], [-428, 548], [-446, 533], [-432, 512], [-413, 496.4], [-391, 478], [-375.5, 465]], from: [-360, 424], soft: 3, spots: [[-366, 476, -1.2], [-358, 482, -1.2], [-391, 497, -1.3], [-383, 506, -1.3], [-414, 515, -1.3], [-405, 526, -1.3], [-440, 534, -1.3], [-430, 545, -1.3], [-400, 488, -1.05], [-376, 467, -0.85]] },
    // 모퉁이 상가 앞마당
    { ring: [[-387, 450.2], [-382, 446], [-373, 452], [-368, 458.6], [-366, 465], [-371, 473], [-392, 490], [-412, 506], [-421, 498], [-416, 488.6], [-396.4, 471.6], [-392, 456.6]], from: [-360, 424], soft: 1.5, spots: [[-386, 448.6, 1.25], [-382, 449.4, 0.85], [-374, 453.6, 0.45], [-368.4, 459.4, -0.25], [-380, 455.6, -0.15], [-375, 461.6, -0.65], [-367, 466, -0.75], [-371, 472, -1.05], [-385, 476, -0.85], [-392, 488, -1.15], [-404, 492, -0.95], [-412, 504, -1.15]] },
    // 길 건너 옹벽 아래 화단
    { ring: [[-429.6, 386], [-419, 406.6], [-410.8, 415.4], [-407, 420.4], [-413.8, 427.6], [-423.6, 412.8], [-433.2, 398.2]], from: [-360, 424], soft: 1, spots: [[-431, 396, 9.05], [-427, 398, 7.65], [-421.4, 411.4, 5.85], [-419.6, 413.9, 5.45], [-416.8, 418.4, 4.85], [-414.1, 422.4, 4.35], [-411.6, 426, 3.65], [-429.6, 386, 7.45], [-424, 396.6, 6.35], [-419, 406.6, 5.35], [-411, 415.4, 4.45], [-407, 420.4, 3.75]] },
    // 상가 주차장 입구 비탈
    { ring: [[-404.8, 417.6], [-407.2, 421], [-415.4, 427.4], [-409.2, 438.2], [-402.6, 431], [-397.8, 428.2], [-399.4, 424.4]], from: [-360, 424], soft: 0, spots: [[-404.6, 418.4, 3.95], [-401.4, 423, 3.55], [-398, 427.8, 3.15], [-405.4, 425, 3.15], [-411.6, 426, 2.45], [-405.3, 435.5, 2.45], [-403, 430.6, 2.85]] },
    // 주차장 입구 아래 화단
    { ring: [[-402, 430.4], [-399, 428], [-384, 440.4], [-380.6, 445.6], [-387, 450.6], [-394.6, 457], [-407.6, 437]], from: [-360, 424], soft: 1, spots: [[-402, 431, 3.15], [-384.4, 442.6, 2.25], [-381, 445.6, 1.65], [-405.3, 435.5, 3.15], [-401, 442.2, 3.05], [-396.7, 448.6, 2.65], [-394, 454.8, 2.25], [-387, 450.4, 1.35]] },
    // 아파트 정문 옆 마당
    { ring: [[-441, 362], [-450, 343], [-463, 343], [-468, 352], [-466, 366], [-462, 374], [-450, 369]], from: [-441, 364], soft: 2, spots: [[-441, 364, 0.00], [-446, 352, 0.70], [-450, 346, 1.40], [-463, 344, 3.10], [-466, 352, 2.60], [-462, 357, 2.20], [-460, 364, 1.80], [-462, 371, 1.50], [-450, 368, 0.60], [-452, 360, 1.20]] },
    // MCC관 윗마당과 운동장 계단이 보도와 턱 없이 이어진다
    { ring: [[-378, 301], [-294.4, 301], [-294.4, 306.3], [-378, 306.3]], from: [-358, 302], soft: 0, spots: [[-378, 301.6, -.1], [-378, 306.2, -.14], [-358, 301.6, -.16], [-358, 306.2, -.2], [-340, 301.6, -.2], [-340, 306.2, -.24], [-320, 301.6, -.28], [-320, 306.2, -.3], [-306, 301.6, -.36], [-306, 306.2, -.4], [-295, 301.6, -.42], [-295, 306.2, -.46]] },
    { ring: [[-300, 296], [-293, 295.8], [-293, 302], [-300, 302]], from: [-358, 302], soft: 1.5, spots: [[-300, 299, -.42], [-293, 299, -.42]] },
    // MCC관 성큰가든 두 곳. 거리 높이까지 파낸다
    { ring: [[-374, 351.6], [-363.6, 351.6], [-363.6, 395], [-374, 395]], from: [-360, 424], soft: 0, spots: [[-369, 373, -1]] },
    // MCC관 동쪽 벽 앞 길과 그 북쪽 풀밭
    // 비탈길 옆 화단 밑: 돌벽 뒤 흙이 벽 앞과 비탈길로 비어져 나오지 않게 낮춘다
    { ring: [[-284.4, 301.2], [-275.5, 301.2], [-276.6, 304], [-277.4, 307], [-279, 310], [-280, 313], [-284.4, 313]], from: [-273.8, 300.6], soft: 0, spots: [[-280, 302, 0], [-280, 312, 0]] },
    { ring: [[-272, 302.6], [-268.6, 302], [-263.6, 308], [-259.4, 315.4], [-257.4, 318], [-257, 339.6], [-264, 339.6], [-266, 313]], from: PLAZA, soft: 1, spots: [[-269, 302.6, -.25], [-267, 305, -.6], [-265.4, 308.4, -1.15], [-263.6, 311.6, -2.05], [-262.6, 313.6, -2.5], [-260, 317, -2.6], [-259.4, 328, -2.6], [-259.4, 339, -2.6]] },
    // 정문 왼쪽 평평한 길, 그 위 화단
    { ring: [[-232.6, 319.6], [-235.8, 313.4], [-238.6, 306.8], [-240.3, 294.6], [-241.5, 284], [-231, 284], [-231, 304.2], [-222.2, 305.4], [-220.4, 309.6], [-207, 311], [-207, 321.6], [-222, 325.4]], from: PLAZA, plane: true, soft: 1.5, spots: [[-231.8, 318.9, -4.54], [-234.2, 312.9, -4.5], [-236.9, 306.6, -4.7], [-238.4, 294.4, -4.6], [-239.6, 284.4, -4.4], [-231, 284.4, -4.4], [-231, 295, -4.6], [-228.6, 304.4, -4.52], [-228.6, 312, -4.56], [-220.1, 315.4, -4.24], [-221, 309.6, -4.3], [-207, 311, -4.3], [-207, 321, -5.1], [-224, 324, -5], [-228.5, 319, -4.7]] },
    { ring: [[-233.4, 319], [-236.5, 313.2], [-239.3, 306.6], [-241, 294.6], [-242.2, 284], [-247, 284], [-246, 291], [-245.4, 296], [-247.8, 297.6], [-237.2, 312.6]], from: PLAZA, soft: 0, spots: [[-232.6, 318.4, -4.2], [-234.6, 313.6, -3.75], [-237.6, 306.2, -3.5], [-238.6, 299, -2.9], [-239.4, 294.4, -2.5], [-240.8, 284.4, -1.95], [-237.2, 312.6, -3.5], [-242, 306, -2.15], [-245.6, 300.8, -1.3], [-247.4, 297.8, -.8], [-245.6, 295.6, -.4], [-246.4, 290, .3], [-247, 284.4, .8]] },
    { ring: [[-252, 249], [-247.4, 249], [-247.4, 262], [-252, 262]], at: [[-250, 254], [-249.5, 254.5]], sharp: true },
    // 미래관 서쪽 오르막 찻길과 보도, 그 옆 돌축대 두 단, 놀이터 마당. 등고선은 언덕이 보도를 덮는다
    { ring: MIRAE_ROAD(-7.4, 10.2), from: [-472, 297], soft: 2.5, spots: MIRAE_LINE.flatMap(([x, z, nx, nz, y]) => [-6, 0, 9].map((d): [number, number, number] => [x + nx * d, z + nz * d, y])) },
    { ring: MIRAE_ROAD(10.2, 12.7, 1), from: [-472, 297], soft: 0, spots: MIRAE_LINE.slice(1).map(([x, z, nx, nz, y]): [number, number, number] => [x + nx * 11, z + nz * 11, y + 2.9]) },
    { ring: MIRAE_ROAD(12.7, 15.6, 1), from: [-472, 297], soft: 0, spots: MIRAE_LINE.slice(1).map(([x, z, nx, nz, y]): [number, number, number] => [x + nx * 14, z + nz * 14, y + 5.8]) },
    { ring: [[-478.8, 279.4], [-466.4, 292.6], [-457, 305.4], [-455, 304.6], [-457.6, 280.6], [-468, 278]], from: [-472, 297], soft: 1, spots: [[-476, 282.6, 1], [-467.4, 292.6, .1], [-468, 280, .4], [-458.6, 283, -.7], [-457.4, 303, -1.1], [-462, 299, -.5]] },
    // 미래관 앞 찻길과 주차장, 지하로 내려가는 길
    { ring: [[-441.6, 314], [-441.6, 334.6], [-411.4, 335.4], [-411, 312.8], [-400, 309], [-384, 302], [-384, 293.5], [-396, 291], [-401.4, 279], [-404.8, 279], [-403.6, 299], [-425, 300.6], [-446, 302.6]], from: [-405.6, 304.5], soft: 1.2, spots: [[-405.6, 304.5, 0], [-421, 309, .15], [-413, 305.5, -.08], [-422.7, 306.2, .09], [-400.3, 302.8, -.39], [-396, 294.3, -.37], [-403.7, 298.8, -.36], [-387, 299.1, .05], [-384, 297, .1], [-399, 282, -.2], [-446, 306, .25], [-436, 308, .15], [-440, 316, .1], [-440, 333, -.05], [-426, 325, 0], [-413, 333, -.1], [-413, 314, -.05], [-398, 308, -.3]] },
    DIVE,
    // 생활관 앞마당 아래와 그 둘레 비탈. 이어서 옆으로 평평한 오르막
    { ring: [[-314, 242], [-304, 238.6], [-296, 235.4], [-289.4, 230], [-281.2, 220.4], [-280.6, 213], [-277.8, 209], [-279.6, 203], [-287, 199], [-298, 206], [-308, 226]], from: [-284.4, 230], soft: 3, spots: [[-298, 234.6, 2.2], [-290, 226, .6], [-284, 219, .5], [-287, 213.4, .6], [-283.4, 212.4, .6], [-280.4, 208, .5], [-284, 205, .8], [-287, 201, 1.2], [-296, 212, 1], [-302.6, 235, 3], [-307, 238.2, 3.3], [-313, 240.8, 3.5], [-300, 224, 1]] },
    // 생활관 뒤: 4층 높이 벽돌 마당과 그 동쪽 3층쯤 높이 정원, 북쪽 끝을 돌아 내려가는 비탈(높이는 옛 등고선 언저리로 어림). 뒷문 쪽은 골목 높이로 이어진다
    { ring: [[-313, 184], [-308.2, 184], [-308.4, 194.6], [-312.4, 204], [-303, 206], [-309.4, 214.8], [-314.9, 217.6], [-321.2, 215.4], [-322.4, 212], [-322.4, 199], [-315, 198.8], [-313.6, 193.6]], from: [-284.4, 230], soft: 3.4, spots: [[-312, 187, 13.1], [-311, 196, 13.1], [-318, 202, 13.1], [-318, 212, 13.1], [-308, 210, 13.1]] },
    // 생활관 정원. 뒤뜰 판 밑까지 3m 넓게 낮춰야 판 밑 땅이 정원과 계단으로 비어져 나오지 않는다
    { ring: [[-311.6, 194], [-311.6, 187.4], [-309.4, 185.6], [-308.6, 179.6], [-305.4, 174.8], [-300.4, 173.6], [-296, 174.4], [-294.6, 191], [-300, 212], [-309.4, 212], [-314.6, 206.8], [-316, 203]], from: [-284.4, 230], soft: 0, spots: [[-302, 180, 9.7], [-303, 190, 9.7], [-306, 200, 9.7]] },
    // 생활관 뒷마당 서쪽에서 종합관 북쪽 날개 문까지: 영상에서 거의 평평하다. 옛 비탈을 돋우고 남쪽 끝은 축대로 끊는다(높이는 어림)
    { ring: [[-342.6, 237], [-358.4, 237], [-358.4, 249.2], [-341.6, 249.2]], from: [-284.4, 230], soft: 2, spots: [[-343, 237, 13.85], [-348, 237, 14.4], [-353, 237, 15.2], [-358, 237, 15.7], [-346, 243, 13.8], [-352, 243, 14.6], [-358, 243, 14.9], [-344, 249, 13.7], [-350, 249, 13.7], [-357, 249, 13.8]] },
    { ring: [[-304.2, 170], [-303.8, 176.8], [-297.4, 176.6], [-281.6, 173.4], [-281, 168.4]], from: [-284.4, 230], soft: 1.5, spots: [[-302, 173, 9.2], [-298, 172.6, 8], [-292, 171.8, 6.4], [-287, 170.8, 5], [-282, 170, 4.6]] },
    { ring: [[-294.2, 243.4], [-293.2, 238.6], [-292.4, 233.4], [-291, 228.8], [-282.6, 219], [-276, 219], [-279, 231.6], [-280, 238], [-280, 243]], from: [-284, 243], soft: 1, spots: [[-286, 243, 0], [-291, 238, 0.28], [-285, 238, 0.28], [-280, 238, 0.32], [-290.4, 232, 0.86], [-284, 232, 0.86], [-280, 232, 0.91], [-287, 227.4, 1.16], [-283, 227, 1.16], [-278, 226, 1.22], [-281, 221.4, 1.41], [-277, 220, 1.44]] },
    // 생활관 동쪽 벽을 따라 북쪽 붉은 계단까지 오르는 길. 2023년 영상에서 기울기 10%를 넘고, 북쪽 끝은 골목 집 1층 창보다 높다. 높이는 어림
    { ring: [[-292, 172], [-279.4, 171.6], [-279, 172.9], [-274.8, 173.6], [-273.9, 186], [-274.2, 198], [-275.4, 210.4], [-282.4, 210.6], [-286, 207], [-292, 200]], from: [-284.4, 230], soft: 3, spots: [210, 201, 192, 183, 175].flatMap((z, i): [number, number, number][] => [-276, -280, -284, -290].map(x => [x, z, [.3, 1.5, 2.8, 4.1, 5][i]])) },
    // 국제관에서 생활관 마당으로 오르는 통로 밑(`woods.ts`)
    { ring: [[-274, 198.8], [-248.8, 198.8], [-248.8, 203.2], [-274, 203.2]], under: [[-258.4, [-250, 254], 2.04], [-269.4, [-275.3, 201], -.7]], soft: 1.6 },
    // 다리 어귀: 턱 앞 길을 다리 폭만큼 고르게. 앞의 것들이 (-250, 254)에서 재므로 그 뒤에 둔다
    { ring: [[-252, 251.6], [-248, 251.6], [-248, 257.4], [-252, 257.4]], from: [-250, 254], soft: 3.4, spots: [[-250, 254, -GATE_DIP]] },
    // 행정동 북쪽 마당, 이어서 앞길과 도서관 앞 숲. 큰길보다 한 층쯤 높다
    { ring: [[-221.6, 268], [-213.4, 265.6], [-213.4, 257], [-184, 257], [-181.6, 268], [-203, 287], [-221.6, 287.6]], from: PLAZA, soft: 1.5, spots: [[-221, 269, -3.85], [-213.4, 257, -3.95], [-213.4, 265, -3.9], [-200, 258, -3.95], [-186, 258, -3.95], [-184, 268, -4], [-204, 268, -3.95], [-194, 274, -4.05], [-213, 276, -4.15], [-203, 278, -4.2], [-203, 285.6, -4.4], [-213, 286, -4.4], [-221, 286, -4.4]] },
    // 국제관 동쪽 길. 앞마당과 같은 높이로 가다가 정문 계단 앞에서부터 북쪽으로 오른다
    { ring: [[-229, 262], [-229, 249], [-231, 178], [-213.4, 178], [-211.4, 196], [-208.6, 212], [-205, 220], [-196.6, 226], [-195.4, 236], [-194.4, 250], [-192.6, 257.4], [-213, 262]], from: PLAZA, soft: 1.5, spots: [[-226, 260, -3.95], [-212, 260, -3.95], [-222, 235, -3.95], [-204, 240, -3.95], [-221, 214, -3.9], [-220.5, 205, -3.75], [-220.5, 195, -3.25], [-220.5, 190, -2.8], [-220.5, 184, -2.2], [-220.5, 178, -1.7]] },
    { ring: [[-236.6, 247], [-228, 247], [-228, 250], [-212, 250], [-212, 268.5], [-220.8, 268.5], [-220.8, 288], [-231, 288], [-239.4, 284.4], [-235.4, 274], [-233.6, 266], [-234.2, 256], [-236, 252.4]], from: PLAZA, soft: 0, spots: [[-226, 258, -3.95], [-226, 270, -4], [-226, 287, -4.4]] },
    // 붉은 다리 밑 풀비탈과 은행나무 비탈. 아랫길과 윗길 사이를 고르게 잇는다
    { ring: [[-247.4, 246.4], [-236.6, 246.4], [-236, 252.4], [-234.2, 256], [-233.8, 266], [-247.4, 266]], at: [[-232, 257], [-247.8, 257]], sharp: true },
    { ring: [[-247.4, 265.8], [-233.8, 265.8], [-235.4, 274], [-239.4, 284.2], [-247.4, 284.2]], at: [[-232.6, 274.6], [-247.9, 270]], sharp: true },
    // 돌담이 비스듬히 지나는 두 칸점은 조금 낮춘다. 그대로면 2m 칸의 빗변이 담 앞 찻길로 솟는다
    { ring: [[-235.4, 269.3], [-234.2, 269.3], [-234.2, 270.5], [-235.4, 270.5]], lift: () => -.62 }, { ring: [[-237.4, 273.3], [-236.2, 273.3], [-236.2, 274.5], [-237.4, 274.5]], lift: () => -.5 },
    { ring: [[-194, 249], [-149.6, 249], [-149.6, 258.4], [-194, 258.4]], from: PLAZA, soft: 1, spots: [[-193, 254, -3.95], [-183, 254, -3.95], [-171, 254, -4.12], [-163, 254, -4.26], [-151, 254, -4.36]] },
    { ring: [[-209.4, 308.6], [-209.4, 316], [-206, 315.4], [-199.6, 313.6], [-195.4, 312.4], [-190.2, 310.6], [-183.8, 305.7], [-176.7, 299.7], [-166.6, 290.8], [-156.6, 282], [-146.6, 273.3], [-141.9, 269], [-140.2, 266.6], [-139.6, 263.8], [-139.6, 257.4], [-149, 257.4], [-160, 257.6], [-184, 256.6], [-181.8, 268.4], [-202.8, 286]], from: PLAZA, soft: 0, spots: [[-209.4, 312.6, -4.42], [-206, 312, -4.55], [-203, 298, -4.6], [-195, 310, -4.64], [-184, 303, -4.66], [-190, 290, -4.6], [-175, 295, -4.66], [-168, 288.6, -4.66], [-168, 286.4, -4.66], [-162.6, 288, -4.6], [-170, 280, -4.7], [-160.4, 280, -4.7], [-165, 280, -4.7], [-165, 283, -4.7], [-161, 284, -4.7], [-172, 275.6, -3.96], [-165, 275.6, -3.96], [-160, 275.6, -3.96], [-157.6, 281, -3.94], [-155, 281, -3.94], [-180, 272, -3.94], [-165, 272, -3.94], [-150, 273, -3.94], [-142, 270, -4], [-142, 259, -4.34], [-155, 260, -4.36], [-155, 267, -4.36], [-163, 260, -4.26], [-163, 267, -4.26], [-171, 260, -4.12], [-171, 267, -4.12], [-183, 260, -3.94], [-183, 266, -3.96]] },
    { ring: [[-154.6, 258.8], [-141.8, 258.8], [-141.8, 270.8], [-154.6, 270.8]], from: PLAZA, soft: 0, spots: [[-148, 264, -5.4]] },
    { ring: [[-231, 305], [-222.4, 305], [-222.4, 283.4], [-231, 283.4]], at: [[-226.4, 305], [-226.4, 287]], drop: 4.25, sharp: true },
    // 학생회관과 종합관 사이 길. 3층 바닥(9.95)보다 2m 낮다.
    { ring: [[-300.6, 262.4], [-296, 256], [-291, 250.4], [-289.2, 253], [-288.8, 259], [-282.4, 259], [-282, 281], [-289.6, 281], [-289.8, 291.4], [-297, 296], [-300.6, 288]], from: PLAZA, soft: 1.5, spots: [[-291, 250.6, 7.92], [-296, 257, 8.05], [-289, 258, 7.95], [-294, 266, 7.97], [-286, 268, 7.95], [-300, 272, 7.95], [-286, 279, 7.8], [-293, 279, 7.85], [-300, 284, 7.7], [-290, 291, 7.45], [-297, 295, 7.35]] },
    // 종합관 뒤 찻길 서쪽. 날개 밑을 지나 미래관 옆에서 막힌다. 높이는 동쪽에서 이어 어림
    { ring: [[-337, 260.6], [-398, 263.2], [-402.8, 266], [-403, 277.6], [-337, 273.4]], from: PLAZA, soft: 0, spots: [[-338, 267, 8.2], [-338, 261, 8.2], [-370, 268, 8.3], [-398, 266, 8.4], [-398, 276, 8.4]] },
    // 종합관 뒤 찻길. 1층 기둥 높이가 끝까지 같아 평평하다. 돌담 뒤 2.4m까지 판다
    { ring: [[-296, 256], [-299, 255.6], [-301.6, 258.4], [-305, 259.8], [-338, 260.4], [-338, 272], [-300.4, 270.6], [-300.4, 262.4]], from: PLAZA, soft: 0, spots: [[-298, 257, 8], [-300, 266, 7.97], [-318, 266, 8.05], [-338, 267, 8.2], [-338, 261, 8.2], [-312, 260, 8.05]] },
  ],
  nature: pads,
}
/** 공개판 땅에서만 더 고르는 곳. MCC관 모퉁이 큰길: 오르막 어귀의 보도 높이가 찻길까지 번져 15m에 1.3m 꺼지던 것을, 양쪽에서 잰 보도 사이로 고르게 편다.
 *  [기준선에서 간 거리, 높이]. 상가 쪽 앞마당에서 잰 값(-25에서 -.75, -32에서 -1.05)보다 턱만큼 낮다. 그 동쪽은 이은 어림 */
const MOUTH: [number, number][] = [[20, -.12], [10, -.05], [0, -.12], [-8, -.25], [-15, -.5], [-25, -.92], [-32, -1.18], [-40, -1.27]]
const EASED: Survey = { ring: [avenue(20, -4), avenue(20, 7), avenue(-40, 7), avenue(-40, -4)], from: [-360, 424], soft: 4, spots: MOUTH.flatMap(([s, y]) => [-3, 2, 7].map((o): [number, number, number] => [...avenue(s, o), y])) }
const STAIRS: Record<CampusId, Stair[]> = { human: [{ from: [-233.6, 262.4], to: [-246.6, 263.2], w: 3, tone: ['#b5a48a', '#c0b096'], rest: { span: [7.2, 8.7], at: TERRACE_SEAT.foot, up: TERRACE_SEAT.up, both: true, open: true } }], nature: [{ from: [8.7, 59.8], to: [4.3, 52.4], w: 1.8, wood: '#4b4737' } /* 방목기념관 서쪽 숲으로 내려가는 통나무 계단. 2025년 거리뷰 두 자리로 쟀다 */, { from: [353, -27.4], to: [341.6, -19.4], w: 5 }, { from: [376, -104.8], to: [381, -96.4], w: 2.6 }, { from: [-211.4, 184.6], to: [-217.6, 193.4], w: 1.8 }, { from: [-55, -26.2], to: [-50.8, -13.4], w: 1.7, wood: true }] }

export interface Works { blocks: { ring: Point[]; top: number; bottom: number }[]; decks: { ring: Point[]; at: (x: number, z: number) => number }[]; build: () => ReturnType<Builder['finish']> }

/** 벽에 직각인 방향 */
const e0 = (a: Point, c: Point, k: 0 | 1) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return k ? (c[0] - a[0]) / d : -(c[1] - a[1]) / d }
const walk = (line: Point[], gap: number) => { const out: Point[] = [line[0]]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) } return out }

/** 가까운 점일수록 세게 섞은 높이 */
function blend(spots: Survey['spots'], p: Point) { let sum = 0, all = 0; for (const [x, z, y] of spots) { const w = 1 / ((x - p[0]) ** 2 + (z - p[1]) ** 2 + .3) ** 1.5; sum += y * w; all += w } return sum / all }
/** 둘레 점들에 맞춘 기운 면의 높이. 비탈이 계단처럼 끊기지 않는다 */
function tilt(spots: Survey['spots'], p: Point) {
  const m = [0, 0, 0, 0, 0, 0], r = [0, 0, 0]; for (const [x, z, y] of spots) { const dx = x - p[0], dz = z - p[1], w = 1 / (dx * dx + dz * dz + 3) ** 1.6; m[0] += w; m[1] += w * dx; m[2] += w * dz; m[3] += w * dx * dx; m[4] += w * dx * dz; m[5] += w * dz * dz; r[0] += w * y; r[1] += w * y * dx; r[2] += w * y * dz }
  m[3] += 1e-3; m[5] += 1e-3; const [a, b, c, d, e, f] = m, det = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d); return (r[0] * (d * f - e * e) - b * (r[1] * f - e * r[2]) + c * (r[1] * e - d * r[2])) / det
}

/** 양 끝 높이가 다른 벽 한 칸 */
export function slab(a: Point, c: Point, thick: number, low: [number, number], high: [number, number]) {
  const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / d * thick / 2, nz = (c[0] - a[0]) / d * thick / 2
  const v = [[a[0] - nx, low[0], a[1] - nz], [c[0] - nx, low[1], c[1] - nz], [c[0] + nx, low[1], c[1] + nz], [a[0] + nx, low[0], a[1] + nz], [a[0] - nx, high[0], a[1] - nz], [c[0] - nx, high[1], c[1] - nz], [c[0] + nx, high[1], c[1] + nz], [a[0] + nx, high[0], a[1] + nz]]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0, 4, 7, 6, 4, 6, 5].flatMap(i => v[i]), 3)); g.computeVertexNormals(); return g
}

/** 축대 뒤 땅을 돋우고, 벽과 계단을 준비한다. 건물보다 먼저 불러야 한다. */
export function groundwork(campus: CampusId, ground: Ground, street: Street, built: Point[][]): Works {
  const b = new Builder(), blocks: Works['blocks'] = [], decks: Works['decks'] = [], boxes = built.map(ring => [Math.min(...ring.map(p => p[0])) - 1, Math.min(...ring.map(p => p[1])) - 1, Math.max(...ring.map(p => p[0])) + 1, Math.max(...ring.map(p => p[1])) + 1]), free = (p: Point) => !built.some((ring, i) => p[0] >= boxes[i][0] && p[0] <= boxes[i][2] && p[1] >= boxes[i][1] && p[1] <= boxes[i][3] && (inRing(...p, ring) || edgeDistance(...p, ring) < 1))
  const onLane = (p: Point) => street.lanes.some(l => l.w >= 5 && l.p.some((q, i) => { if (!i) return false; const o = l.p[i - 1], dx = q[0] - o[0], dz = q[1] - o[1], t = Math.max(0, Math.min(1, ((p[0] - o[0]) * dx + (p[1] - o[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - o[0] - dx * t, p[1] - o[1] - dz * t) < l.w / 2 + .3 }))
  const ours = campus === 'human' && settle(ground); if (campus === 'nature') relevel(ground)
  for (const pad of ours ? [...PADS[campus].filter(pad => pad !== CORNER).map(pad => pad === DIVE ? DIVE_OURS : pad), EASED] : PADS[campus]) if ('under' in pad) {
    const { ring, under: [[xa, a, ua], [xc, c, uc]], soft } = pad, ya = ground.at(...a) + ua, yc = ground.at(...c) + uc
    ground.around(ring, soft, (k, p) => { const far = inRing(...p, ring) ? 0 : edgeDistance(...p, ring); if (far > soft) return; const want = ya + (yc - ya) * Math.max(0, Math.min(1, (p[0] - xa) / (xc - xa))), t = far / soft; if (ground.heights[k] > want) ground.heights[k] += (want - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) })
  } else if ('lift' in pad) ground.around(pad.ring, 0, (k, p) => { if (inRing(...p, pad.ring)) ground.heights[k] += pad.lift(...p) })
  else if ('shape' in pad) {
    const { ring, from, shape, soft } = pad, zero = ground.at(...from), edge = (pad.edge ?? []).map(p => ground.at(...p) - zero)
    ground.around(ring, soft, (k, p) => { const far = inRing(...p, ring) ? 0 : edgeDistance(...p, ring); if (far > soft) return; const t = soft ? far / soft : 0; ground.heights[k] += (zero + shape(...p, edge) - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) })
  } else if ('spots' in pad) {
    const { ring, from, spots, soft = 3, plane } = pad, zero = ground.at(...from)
    ground.around(ring, soft, (k, p) => { const far = inRing(...p, ring) ? 0 : edgeDistance(...p, ring); if (far > soft) return; const high = plane ? tilt(spots, p) : blend(spots, p), t = soft ? far / soft : 0; ground.heights[k] += (zero + high - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) })
  } else {
    const { ring, at: [a, c], drop = 0, sharp } = pad
    const dx = c[0] - a[0], dz = c[1] - a[1], ya = ground.at(...a), slope = ((drop ? ya - drop : ground.at(...c)) - ya) / (dx * dx + dz * dz)
    ground.around(ring, 5, (k, p) => { const far = inRing(...p, ring) ? 0 : edgeDistance(...p, ring); if (far > (sharp ? .01 : 5)) return; const t = far / 5, want = ya + ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) * slope; ground.heights[k] += (want - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) })
  }
  const tall = (wall: Wall, x: number) => { const r = wall.rise; if (!r) return wall.h; const i = r.findIndex(q => q[0] > x); if (i <= 0) return r[i ? r.length - 1 : 0][1]; const [p, q] = [r[i - 1], r[i]]; return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) }, fronts: Parameters<typeof formwork>[0] = []; let run = 0
  const plans = WALLS[campus].flatMap(wall => {
    const off = (l: Point[], at: Point) => l.reduce((best, p, i) => { const d = Math.hypot(p[0] - at[0], p[1] - at[1]); return d < best[0] ? [d, i] : best }, [1e9, 0])
    const lane = street.lanes.filter(l => l.w >= 5).map(l => ({ w: l.w, side: l.side, all: walk(l.p, 2.5) })).map(l => ({ ...l, a: off(l.all, wall.span[0]), c: off(l.all, wall.span[1]) })).sort((p, q) => p.a[0] + p.c[0] - q.a[0] - q.c[0])[0]
    const road = lane.all.slice(Math.min(lane.a[1], lane.c[1]), Math.max(lane.a[1], lane.c[1]) + 1); if (road.length < 4) return []
    const m = road.length >> 1, [px, pz] = road[m - 1], [qx, qz] = road[m], side = (qx - px) * (wall.up[1] - pz) - (qz - pz) * (wall.up[0] - px) > 0 ? -1 : 1, line = shift(road, -side * (lane.w / 2 + lane.side + .9))
    const foot = walk(line, 2.5), back = shift(foot, -side * 2.6), last = foot.length - 1
    // 양 끝은 땅에 묻히듯 낮아진다
    const tops = foot.map((p, i) => ground.at(...p) + .15 + (tall(wall, p[0]) - .15) * (wall.rise ? Math.min(1, (p[0] < foot[last >> 1][0] ? 1 : Math.min(i, last - i) / 3)) : Math.min(1, i / 3, (last - i) / 3)))
    return [{ wall, side, foot, back, tops }]
  })
  // 벽 뒤 땅: 벽 윗면보다 낮으면 돋운다. 멀어지면 원래 땅으로 돌아간다.
  for (const { foot, back, tops } of plans) ground.around(back, 9, (at, p) => {
    let best = 9, k = 0; back.forEach((q, n) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; k = n } })
    if (best >= 9) return
    const nx = back[k][0] - foot[k][0], nz = back[k][1] - foot[k][1], deep = ((p[0] - foot[k][0]) * nx + (p[1] - foot[k][1]) * nz) / Math.hypot(nx, nz); if (deep < 2) return
    const want = tops[k] - .08 - Math.max(0, deep - 3) * .5; ground.heights[at] = Math.max(ground.heights[at], want)
  })
  for (const { wall, side, foot, back, tops } of plans) for (let i = 1; i < foot.length; i++) {
    const a = foot[i - 1], c = foot[i], mid: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; if (!free(mid) || !free(back[i]) || onLane(mid) || onLane(back[i]) || onLane(back[i - 1])) continue
    const low = Math.min(ground.at(...a), ground.at(...c)) - .8, top = (tops[i - 1] + tops[i]) / 2, d = Math.hypot(c[0] - a[0], c[1] - a[1]), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]), [body, cap] = LOOK[wall.look]
    const ya = tops[i - 1], yc = tops[i], ga = ground.at(...a), gc = ground.at(...c)
    b.add(slab(a, c, .5, [low, low], [ya, yc]), body); b.add(slab(a, c, .62, [ya, yc], [ya + .14, yc + .14]), cap)
    if (wall.look === 'rock') for (let k = 0; k < 6; k++) { const row = k % 3, f = ((k >> 1) * .5 + (row === 1 ? .25 : 0) + .15) % 1, r = 1.12 + Math.abs(Math.sin(i * 7.1 + k * 3.3)) * .3, y = ga + (gc - ga) * f + .35 + row * 1.15; if (y > ya + (yc - ya) * f + .4) continue; const n = [e0(a, c, 0), e0(a, c, 1)]; b.add(new THREE.DodecahedronGeometry(r, 0).scale(1.05, .72, .6).rotateY(turn + Math.sin(i * 3 + k) * .4).translate(a[0] + (c[0] - a[0]) * f - n[0] * side * .15, y, a[1] + (c[1] - a[1]) * f - n[1] * side * .15), ['#6f7376', '#7d8183', '#8a8c8a'][(i + k) % 3]) }
    else if (wall.look !== 'plain') for (let h = .45; h < Math.max(ya - ga, yc - gc) - .1; h += .45) { const y0 = Math.min(ga + h, ya - .06), y1 = Math.min(gc + h, yc - .06); b.add(slab(a, c, .53, [y0, y1], [y0 + .04, y1 + .04]), '#7a766d') } // 돌 줄눈
    else { // 거푸집 자국 그림을 입힌 앞면
      const o = (p: Point, q: Point): Point => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] - (q[0] - p[0]) / l * .27, p[1] - (q[1] - p[1]) / l * .27] }, p = o(a, back[i - 1]), q = o(c, back[i]), turnRound = (q[0] - p[0]) * (p[1] - back[i - 1][1]) - (q[1] - p[1]) * (p[0] - back[i - 1][0]) < 0
      fronts.push(turnRound ? { a: q, c: p, low: [low, low], high: [yc, ya], m: -run - d } : { a: p, c: q, low: [low, low], high: [ya, yc], m: run }); run += d
    }
    if (wall.rail) { b.box(d, .06, .06, mid[0], top + 1.05, mid[1], '#5b6264', turn); b.box(.06, 1, .06, a[0], top + .55, a[1], '#5b6264') }
    const ring: Point[] = [a, c, back[i], back[i - 1]]; const e = back[i - 1], f = back[i], lift = (p: Point, y: number) => [p[0], y, p[1]], bed = new THREE.BufferGeometry(), quad = side > 0 ? [lift(a, ya), lift(e, ya), lift(c, yc), lift(c, yc), lift(e, ya), lift(f, yc)] : [lift(a, ya), lift(c, yc), lift(e, ya), lift(c, yc), lift(f, yc), lift(e, ya)]; bed.setAttribute('position', new THREE.Float32BufferAttribute(quad.flat(), 3)); bed.computeVertexNormals(); b.add(bed, '#86a35c')
    // 땅이 벽 윗면까지 차지 않는 끝에서 흙이 떠 보이지 않게 뒤와 옆을 막는다
    const heel = Math.min(ground.at(...e), ground.at(...f)) - .4; b.add(slab(e, f, .12, [heel, heel], [ya, yc]), '#7a9554'); for (const [k, p, q, y] of [[1, a, e, ya], [foot.length - 1, c, f, yc]] as const) if (i === k) b.add(slab(p, q, .3, [low, low], [y, y]), body)
     blocks.push({ ring, top, bottom: low })
  }
  for (const { from, to, w, wood, rest, tone = ['#c6c2b8', '#cfcbc1'] } of STAIRS[campus]) {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / L, uz = (to[1] - from[1]) / L, y0 = ground.at(...from), y1 = ground.at(...to), rise = y1 - y0; if (rise < .6) continue
    const turn = -Math.atan2(uz, ux), spot = (t: number, s: number): Point => [from[0] + ux * t - uz * s, from[1] + uz * t + ux * s], half = w / 2, along = (x: number, z: number) => (x - from[0]) * ux + (z - from[1]) * uz
    const mid = rest ? Math.max(.32, Math.min(rise - .64, ground.at(...rest.at) + rest.up - y0)) : 0, legs: [number, number, number, number][] = rest ? [[0, rest.span[0], 0, mid], [rest.span[0], rest.span[1], mid, mid], [rest.span[1], L, mid, rise]] : [[0, L, 0, rise]]
    for (const [k, [t0, t1, r0, r1]] of legs.entries()) {
      const d = t1 - t0, up = r1 - r0, n = up ? Math.max(1, Math.round(up / .16)) : 1, run = d / n, open = rest && !rest.both ? -half - .92 : -half, ya = y0 + r0, yc = y0 + r1
      decks.push({ ring: [spot(t0, k ? open : -half), spot(t1, k ? open : -half), spot(t1, half), spot(t0, half)], at: (x, z) => ya + up * Math.max(0, Math.min(1, (along(x, z) - t0) / d)) })
      if (!up) { const p = spot((t0 + t1) / 2, (open + half) / 2); b.box(d + .02, 1.6, half - open, p[0], ya - .8, p[1], '#cbc7bd', turn) }
      else for (let i = 0; i < n; i++) { const y = ya + up * (i + 1) / n, p = spot(t0 + (i + .5) * run, 0); b.box(run + .02, 1.6, w, p[0], y - .8, p[1], wood ? (i % 2 ? '#7d6a58' : '#87735f') : tone[i % 2 ? 0 : 1], turn); const e = spot(t0 + i * run + .05, 0); b.box(.06, .02, w, e[0], y + .005, e[1], '#8d897f', turn) }
      if (rest && !rest.both && k === 2) { const p = spot(t0, open + .46), q = spot(t1, open + .46), low = ya - 1; b.add(slab(p, q, .92, [low, low], [ya + .1, yc + .1]), '#aaa69b') } // 풀 단이 그대로 와 닿는 남쪽 턱
      for (const s of [-half - .2, half + .2]) { // 양옆 낮은 벽과 난간
        const south = rest && !rest.both && s < 0, from = south ? t0 + d * .42 : t0; if (south && k < 2 || rest?.open && s < 0 && k === 1) continue
        const f = (from - t0) / d, p = spot(from, s), q = spot(t1, s), low = Math.min(ya, yc) - 1, yb = ya + up * f, thin = south ? .035 : .06; if (!south) b.add(slab(p, q, .35, [low, low], [ya + .35, yc + .35]), typeof wood === 'string' ? '#5d4c3c' : wood ? '#7b7a73' : '#d9d7d0')
        for (const h of [.75, 1.2]) b.add(slab(p, q, thin, [yb + h, yc + h], [yb + h + thin, yc + h + thin]), typeof wood === 'string' ? wood : wood ? '#a4532f' : '#9aa3a4')
        for (let i = 0; i < t1 - from; i += 1.5) {
          const t = Math.min(t1, from + i + .75), p = spot(t, s), y = ya + up * (t - t0) / d; b.box(.05, .9, .05, p[0], y + .8, p[1], typeof wood === 'string' ? wood : wood ? '#a4532f' : '#9aa3a4')
          const q = (dt: number, ds: number) => spot(t + dt, s + ds), e = Math.min(.76, t1 - t + .01), g = Math.min(.76, t - from + .01); blocks.push({ ring: [q(-g, -.18), q(e, -.18), q(e, .18), q(-g, .18)], top: y + 1.5, bottom: y - 2 })
        }
      }
    }
  }
  if (campus === 'human') ground.pits.push(...SUNKEN.rings.map(ring => ({ ring, y: ground.at(...PLAZA) - .1 + SUNKEN.up })), { ring: STAIRWELL.ring, y: ground.at(...PLAZA) - .1 + STAIRWELL.up - .02 }, { ring: TERRACE_SEAT.ring, y: ground.at(...TERRACE_SEAT.foot) + TERRACE_SEAT.up - .04 }, { ring: TERRACE_STEP.ring, y: ground.at(...TERRACE_SEAT.foot) + TERRACE_STEP.up - .04 })
  if (campus === 'nature') ground.pits.push({ ring: WELL2.ring, y: ground.at(...WELL2.foot) - .1 + WELL2.up })
  return { blocks, decks, build: () => { const meshes = b.finish((x, z) => ground.at(x, z)); if (fronts.length) meshes.push(formwork(fronts)); meshes.forEach(m => { m.castShadow = m.receiveShadow = true }); return meshes } }
}
