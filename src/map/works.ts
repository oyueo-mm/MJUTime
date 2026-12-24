import * as THREE from 'three'
import type { CampusId, Point } from './campus'
import { Builder } from './builder'
import { edgeDistance, inRing, type Ground } from './geo'
import { relevel } from './nature/heights'
import { pads } from './nature/pads'
import { shift, type Street } from './street'

const LOOK = { stone: ['#8f8a80', '#a29c90'], block: ['#cbb893', '#d8c8a6'], plain: ['#b9b6ac', '#c9c6bc'], brick: ['#85584a', '#8a8a86'], rock: ['#666a6c', '#7f9a58'] } as const
/** 길 옆 축대. 길 위 두 점 사이에서 up이 있는 쪽이 높다. 거리뷰를 보고 놓았고 높이는 어림. */
interface Wall { span: [Point, Point]; up: Point; h: number; look: keyof typeof LOOK; rail?: boolean }
/** 바깥 계단. from이 아래, to가 위 */
interface Stair { from: Point; to: Point; w: number }
const WALLS: Record<CampusId, Wall[]> = {
  human: [
  ],
  nature: [
    { span: [[-300, -163], [-190, -170]], up: [-250, -120], h: 2.9, look: 'plain' }, // 생활관 뒷길
    { span: [[-168, -145], [-140, -110]], up: [-190, -90], h: 2.6, look: 'plain' }, // 창업보육센터 가는 길
    { span: [[-63, -44], [-60.6, -28]], up: [-85, -30], h: 3, look: 'rock' }, { span: [[-60.6, -28], [-42, 11]], up: [-80, 10], h: 3, look: 'rock' }, // 2공학관 찻길 건너 자연석 벽
    { span: [[-128, -111], [-62, -110]], up: [-90, -60], h: 1.7, look: 'stone' },
  ],
}
/** 거리뷰에서 평평해 보이는 마당과 길. 두 점의 높이를 잇는 면으로 고른다 */
/** sharp: 옆 땅은 그대로 두고 판다. drop: 두 번째 점을 그만큼 낮춘다 */
export type Pad = { ring: Point[]; at: [Point, Point]; drop?: number; sharp?: boolean }
/** 거리뷰 여러 자리에서 잰 높이. from의 땅을 0으로 놓고 [x, z, 높이]를 잇는다. soft는 바깥 땅과 섞는 폭, plane은 비탈(둘레 점들로 기운 면을 맞춘다) */
export type Survey = { ring: Point[]; from: Point; spots: [number, number, number][]; soft?: number; plane?: boolean }
/** 학생회관 앞을 잴 때 0으로 놓은 자리 */
export const PLAZA: Point = [-252.2, 293.8]
const PADS: Record<CampusId, (Pad | Survey)[]> = {
  human: [
    { ring: [[-287.8, 280], [-287.8, 297.6], [-279, 300.8], [-272, 301.4], [-258, 301], [-251.5, 299.5], [-250.6, 285], [-252, 277], [-262, 278], [-276, 279]], from: PLAZA, soft: 3, spots: [[-252.2, 293.8, 0], [-260.7, 298.1, .2], [-251.5, 299.5, -.75], [-263, 284, .9], [-254, 282, .9], [-251, 280, 1.2], [-274, 283.3, 1.15], [-274.2, 292.8, .9], [-285.9, 293.5, 1.75], [-287.5, 285, 1.95], [-284, 285.2, 1.95], [-276, 283.6, 1.5], [-282.3, 285.5, 1.77], [-280.1, 295.5, 1.24], [-278.3, 299.8, .95], [-287.5, 297, 1.6], [-263.7, 286.7, .7], [-268.4, 287, .84], [-262.8, 290.3, .46], [-263.6, 295.3, .3], [-272, 301, .5]] },
    { ring: [[-300, 281], [-289.6, 281], [-289.6, 295], [-293.6, 295.4], [-293.6, 300.6], [-300, 300.6]], from: PLAZA, soft: 0, spots: [[-293.8, 297, 7.2], [-290, 288, 7.4], [-300, 290, 7.6]] },
    // 정문: 올라가는 길과 나가는 길, 횡단보도, MCC관 앞마당
    { ring: [[-250.9, 299.4], [-248, 297.4], [-236.8, 312.8], [-231.8, 319.4], [-222, 325.6], [-207, 322], [-210, 334], [-222, 338], [-230, 346], [-234, 353], [-250, 367], [-258, 371], [-259, 330.4], [-245.6, 330.4], [-245.4, 327.6], [-249.8, 320.4], [-262, 308.6], [-267, 303], [-261, 300.6]], from: PLAZA, plane: true, soft: 7, spots: [[-252.2, 293.8, 0], [-251.5, 299.5, -.75], [-260.7, 298.1, .2], [-263.6, 303, -.3], [-256, 302, -.75], [-245, 309, -2.45], [-240, 316.5, -3.75], [-238.9, 314.7, -3.66], [-236.2, 318.2, -4.2], [-237, 312.8, -3.66], [-234.7, 316.1, -4.12], [-233.9, 321.3, -4.65], [-231.8, 318.9, -4.54], [-231.2, 328.4, -5.17], [-225.5, 336.1, -5.53], [-245.5, 327.4, -5.1], [-250.4, 321.3, -4.05], [-260.5, 308, -1.5], [-254.5, 315.4, -3], [-245.1, 330.2, -5.71], [-257, 332, -5.8], [-257, 339, -6.2], [-246.4, 340.1, -6.28], [-243, 343, -6.45], [-238, 339.6, -6.15], [-245, 349, -6.5], [-246.4, 356, -6.5], [-257, 350, -6.5], [-257, 361, -6.6], [-241, 353, -6.45], [-235, 347, -6.35], [-248, 361.6, -6.95], [-238, 354.6, -6.9], [-250, 366.4, -7.05], [-258, 371, -7.05], [-222, 341, -5.95], [-210, 332, -5.8], [-207, 322, -5.2], [-220.1, 315.4, -4.24], [-224, 326, -5.1], [-215, 328, -5.3]] },
    // MCC관 남서쪽 앞길. 거리뷰 아홉 자리에서 잰 고른 오르막
    { ring: [[-355, 465], [-374, 453], [-388, 439], [-398, 428], [-410, 418], [-420, 405], [-428, 390], [-433.6, 376], [-421.6, 369.6], [-416, 380], [-410, 391.8], [-404.6, 399.4], [-396.4, 407.4], [-391.6, 411], [-391.8, 415], [-383.6, 421.4], [-377.2, 428.2], [-368.8, 436.2], [-360.6, 443], [-347, 452]], from: [-360, 424], plane: true, soft: 2.5, spots: [[-356.6, 464.2, 0.15], [-352.0, 459.0, 0.15], [-347.4, 453.8, 0.15], [-370.7, 451.8, 1.20], [-366.0, 446.6, 1.20], [-361.3, 441.4, 1.20], [-385.0, 439.0, 2.35], [-380.3, 433.8, 2.35], [-375.6, 428.6, 2.35], [-392.8, 431.9, 2.90], [-387.9, 426.9, 2.90], [-383.0, 421.9, 2.90], [-399.4, 424.9, 3.60], [-394.6, 419.8, 3.60], [-389.8, 414.7, 3.60], [-405.8, 419.4, 4.25], [-401.2, 414.2, 4.25], [-396.6, 409.0, 4.25], [-414.9, 410.9, 5.00], [-409.2, 406.9, 5.00], [-403.5, 402.9, 5.00], [-424.8, 392.9, 6.85], [-418.6, 389.6, 6.85], [-412.4, 386.3, 6.85], [-434.0, 375.9, 9.10], [-427.8, 372.6, 9.10], [-421.6, 369.3, 9.10]] },
    // MCC관 윗마당과 운동장 계단이 보도와 턱 없이 이어진다
    { ring: [[-378, 301], [-285, 301], [-285, 306.3], [-378, 306.3]], from: [-358, 302], soft: 0, spots: [[-378, 301.6, -0.1], [-378, 306.2, -0.14], [-372, 301.6, -0.16], [-372, 306.2, -0.2], [-358, 301.6, -0.16], [-358, 306.2, -0.2], [-350, 301.6, -0.11], [-350, 306.2, -0.15], [-340, 301.6, -0.27], [-340, 306.2, -0.31], [-330, 301.6, -0.69], [-330, 306.2, -0.73], [-320, 301.6, -1.07], [-320, 306.2, -1.11], [-310, 301.6, -1.42], [-310, 306.2, -1.46], [-300, 301.6, -2.2], [-300, 306.2, -2.24], [-290, 301.6, -3.38], [-290, 306.2, -3.42], [-285, 301.6, -4.1], [-285, 306.2, -4.14]] },
    // MCC관 성큰가든 두 곳. 거리 높이까지 파낸다
    { ring: [[-374, 351.6], [-363.6, 351.6], [-363.6, 395], [-374, 395]], from: [-360, 424], soft: 0, spots: [[-369, 373, -1]] },
    // MCC관 동쪽 벽 앞 길과 그 북쪽 풀밭
    { ring: [[-272, 302.6], [-268.6, 302], [-263.6, 308], [-259.4, 315.4], [-257.4, 318], [-257, 339.6], [-264, 339.6], [-266, 313]], from: PLAZA, soft: 1, spots: [[-269, 302.6, -.25], [-267, 305, -.6], [-265.4, 308.4, -1.15], [-263.6, 311.6, -2.05], [-262.6, 313.6, -2.5], [-260, 317, -2.6], [-259.4, 328, -2.6], [-259.4, 339, -2.6]] },
    // 정문 왼쪽 평평한 길, 그 위 화단
    { ring: [[-231.6, 319], [-234.4, 312.9], [-237.1, 306.4], [-238.6, 294.4], [-239.8, 284], [-231, 284], [-231, 304.2], [-222.2, 305.4], [-220.4, 309.6], [-207, 311], [-207, 321.6], [-222, 325.4]], from: PLAZA, plane: true, soft: 1.5, spots: [[-231.8, 318.9, -4.54], [-234.2, 312.9, -4.5], [-236.9, 306.6, -4.7], [-238.4, 294.4, -4.6], [-239.6, 284.4, -4.4], [-231, 284.4, -4.4], [-231, 295, -4.6], [-228.6, 304.4, -4.52], [-228.6, 312, -4.56], [-220.1, 315.4, -4.24], [-221, 309.6, -4.3], [-207, 311, -4.3], [-207, 321, -5.1], [-224, 324, -5], [-228.5, 319, -4.7]] },
    { ring: [[-232.6, 318.6], [-235.3, 312.8], [-238, 306.2], [-239.6, 294.4], [-240.8, 284], [-247, 284], [-246, 291], [-245.4, 296], [-247.8, 297.6], [-237.2, 312.6]], from: PLAZA, soft: 0, spots: [[-232.6, 318.4, -4.2], [-234.6, 313.6, -3.75], [-237.6, 306.2, -3.5], [-238.6, 299, -2.9], [-239.4, 294.4, -2.5], [-240.8, 284.4, -1.95], [-237.2, 312.6, -3.5], [-242, 306, -2.15], [-245.6, 300.8, -1.3], [-247.4, 297.8, -.8], [-245.6, 295.6, -.4], [-246.4, 290, .3], [-247, 284.4, .8]] },
    { ring: [[-252, 249], [-247.4, 249], [-247.4, 262], [-252, 262]], at: [[-250, 254], [-249.5, 254.5]], sharp: true },
    // 미래관 앞 찻길과 주차장, 지하로 내려가는 길
    { ring: [[-441.6, 314], [-441.6, 334.6], [-411.4, 335.4], [-411, 312.8], [-400, 309], [-384, 302], [-384, 293.5], [-396, 291], [-401.4, 279], [-404.8, 279], [-403.6, 299], [-425, 300.6], [-446, 302.6]], from: [-405.6, 304.5], soft: 1.2, spots: [[-405.6, 304.5, 0], [-421, 309, .15], [-413, 305.5, -.08], [-422.7, 306.2, .09], [-400.3, 302.8, -.39], [-396, 294.3, -.37], [-403.7, 298.8, -.36], [-387, 299.1, .05], [-384, 297, .1], [-399, 282, -.2], [-446, 306, .25], [-436, 308, .15], [-440, 316, .1], [-440, 333, -.05], [-426, 325, 0], [-413, 333, -.1], [-413, 314, -.05], [-398, 308, -.3]] },
    { ring: [[-430.6, 335], [-411.8, 335], [-411.8, 349], [-420.4, 349], [-420.4, 353.4], [-430.6, 353.4]], from: [-405.6, 304.5], soft: 0, spots: [[-426, 336, -4.4], [-416, 340, -4.4], [-426, 345, -4], [-426, 353, -3.5]] },
    // 생활관 앞마당 아래와 그 둘레 비탈. 이어서 옆으로 평평한 오르막
    { ring: [[-304, 236], [-296, 234], [-289.9, 230.6], [-281.6, 221], [-280.6, 213], [-277.8, 209], [-279.6, 203], [-287, 199], [-298, 206], [-308, 226]], from: [-284.4, 230], soft: 5, spots: [[-296, 231.6, .8], [-290, 226, .6], [-284, 219, .7], [-287, 213.4, 1.6], [-283.6, 211, 1.7], [-279.4, 208, .8], [-284, 205, 3.4], [-287, 201, 4.4], [-296, 212, 1], [-301.4, 231, 3.2], [-303, 234.4, 4.2], [-300, 224, 1]] },
    { ring: [[-294.2, 243.4], [-293.2, 238.6], [-292.4, 233.4], [-291, 228.8], [-282.6, 219], [-276, 219], [-279, 231.6], [-280, 238], [-280, 243]], from: [-284, 243], soft: 1, spots: [[-286, 243, 0], [-291, 238, 0.28], [-285, 238, 0.28], [-280, 238, 0.32], [-290.4, 232, 0.86], [-284, 232, 0.86], [-280, 232, 0.91], [-287, 227.4, 1.16], [-283, 227, 1.16], [-278, 226, 1.22], [-281, 221.4, 1.41], [-277, 220, 1.44]] },
    // 생활관 동쪽 벽 아래. 등고선은 건물을 짓기 전 언덕이라 벽을 덮는다
    { ring: [[-292, 172], [-277, 172], [-275.6, 186], [-277, 198], [-279.6, 206], [-285, 207], [-292, 200]], from: [-272.4, 200], soft: 2, spots: [[-277, 173, 0], [-276, 186, .1], [-277, 198, .1], [-279.6, 205, .9], [-284, 174, 1.1], [-284, 186, 1.6], [-285, 198, 1.9], [-286, 205, 2.4], [-291, 186, 2]] },
    // 행정동 북쪽 마당, 이어서 앞길과 도서관 앞 숲. 큰길보다 한 층쯤 높다
    { ring: [[-221.6, 268], [-213.4, 265.6], [-213.4, 257], [-184, 257], [-181.6, 268], [-203, 287], [-221.6, 287.6]], from: PLAZA, soft: 1.5, spots: [[-221, 269, -3.85], [-213.4, 257, -3.95], [-213.4, 265, -3.9], [-200, 258, -3.95], [-186, 258, -3.95], [-184, 268, -4], [-204, 268, -3.95], [-194, 274, -4.05], [-213, 276, -4.15], [-203, 278, -4.2], [-203, 285.6, -4.4], [-213, 286, -4.4], [-221, 286, -4.4]] },
    { ring: [[-194, 249], [-149.6, 249], [-149.6, 258.4], [-194, 258.4]], from: PLAZA, soft: 1, spots: [[-193, 254, -3.95], [-183, 254, -3.95], [-171, 254, -4.12], [-163, 254, -4.26], [-151, 254, -4.36]] },
    { ring: [[-209.4, 308.6], [-209.4, 316], [-206, 315.4], [-199.6, 313.6], [-195.4, 312.4], [-190.2, 310.6], [-183.8, 305.7], [-176.7, 299.7], [-166.6, 290.8], [-156.6, 282], [-146.6, 273.3], [-141.9, 269], [-140.2, 266.6], [-139.6, 263.8], [-139.6, 257.4], [-149, 257.4], [-160, 257.6], [-184, 256.6], [-181.8, 268.4], [-202.8, 286]], from: PLAZA, soft: 0, spots: [[-209.4, 312.6, -4.42], [-206, 312, -4.55], [-203, 298, -4.6], [-195, 310, -4.64], [-184, 303, -4.66], [-190, 290, -4.6], [-175, 295, -4.66], [-168, 288.6, -4.66], [-168, 286.4, -4.66], [-162.6, 288, -4.6], [-170, 280, -4.7], [-160.4, 280, -4.7], [-165, 280, -4.7], [-165, 283, -4.7], [-161, 284, -4.7], [-172, 275.6, -3.96], [-165, 275.6, -3.96], [-160, 275.6, -3.96], [-157.6, 281, -3.94], [-155, 281, -3.94], [-180, 272, -3.94], [-165, 272, -3.94], [-150, 273, -3.94], [-142, 270, -4], [-142, 259, -4.34], [-155, 260, -4.36], [-155, 267, -4.36], [-163, 260, -4.26], [-163, 267, -4.26], [-171, 260, -4.12], [-171, 267, -4.12], [-183, 260, -3.94], [-183, 266, -3.96]] },
    { ring: [[-154.6, 258.8], [-141.8, 258.8], [-141.8, 270.8], [-154.6, 270.8]], from: PLAZA, soft: 0, spots: [[-148, 264, -5.4]] },
    { ring: [[-230.4, 305], [-222.4, 305], [-222.4, 283.4], [-230.4, 283.4]], at: [[-226.4, 305], [-226.4, 287]], drop: 4, sharp: true },
  ],
  nature: pads,
}
const STAIRS: Record<CampusId, Stair[]> = { human: [{ from: [-233.6, 262.4], to: [-246.6, 263.2], w: 2.4 }, { from: [-279.6, 298], to: [-293.8, 298.2], w: 4.8 }], nature: [{ from: [353, -27.4], to: [341.6, -19.4], w: 5 }] }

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
  const b = new Builder(), blocks: Works['blocks'] = [], decks: Works['decks'] = [], free = (p: Point) => !built.some(ring => inRing(...p, ring) || edgeDistance(...p, ring) < 1)
  const onLane = (p: Point) => street.lanes.some(l => l.w >= 5 && l.p.some((q, i) => { if (!i) return false; const o = l.p[i - 1], dx = q[0] - o[0], dz = q[1] - o[1], t = Math.max(0, Math.min(1, ((p[0] - o[0]) * dx + (p[1] - o[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - o[0] - dx * t, p[1] - o[1] - dz * t) < l.w / 2 + .3 }))
  if (campus === 'nature') relevel(ground)
  for (const pad of PADS[campus]) if ('spots' in pad) {
    const { ring, from, spots, soft = 3, plane } = pad, zero = ground.at(...from)
    for (let k = 0; k < ground.cols * ground.cols; k++) { const p = ground.point(k % ground.cols, Math.floor(k / ground.cols)), far = inRing(...p, ring) ? 0 : edgeDistance(...p, ring); if (far > soft) continue; const high = plane ? tilt(spots, p) : blend(spots, p), t = soft ? far / soft : 0; ground.heights[k] += (zero + high - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) }
  } else {
    const { ring, at: [a, c], drop = 0, sharp } = pad
    const dx = c[0] - a[0], dz = c[1] - a[1], ya = ground.at(...a), slope = ((drop ? ya - drop : ground.at(...c)) - ya) / (dx * dx + dz * dz)
    for (let j = 0; j < ground.cols; j++) for (let i = 0; i < ground.cols; i++) { const p = ground.point(i, j), inside = inRing(...p, ring), far = inside ? 0 : edgeDistance(...p, ring); if (far > (sharp ? .01 : 5)) continue; const k = j * ground.cols + i, t = far / 5, want = ya + ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) * slope; ground.heights[k] += (want - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) }
  }
  const plans = WALLS[campus].flatMap(wall => {
    const off = (l: Point[], at: Point) => l.reduce((best, p, i) => { const d = Math.hypot(p[0] - at[0], p[1] - at[1]); return d < best[0] ? [d, i] : best }, [1e9, 0])
    const lane = street.lanes.filter(l => l.w >= 5).map(l => ({ w: l.w, side: l.side, all: walk(l.p, 2.5) })).map(l => ({ ...l, a: off(l.all, wall.span[0]), c: off(l.all, wall.span[1]) })).sort((p, q) => p.a[0] + p.c[0] - q.a[0] - q.c[0])[0]
    const road = lane.all.slice(Math.min(lane.a[1], lane.c[1]), Math.max(lane.a[1], lane.c[1]) + 1); if (road.length < 4) return []
    const m = road.length >> 1, [px, pz] = road[m - 1], [qx, qz] = road[m], side = (qx - px) * (wall.up[1] - pz) - (qz - pz) * (wall.up[0] - px) > 0 ? -1 : 1, line = shift(road, -side * (lane.w / 2 + lane.side + .9))
    const foot = walk(line, 2.5), back = shift(foot, -side * 2.6), last = foot.length - 1
    // 양 끝은 땅에 묻히듯 낮아진다
    const tops = foot.map((p, i) => ground.at(...p) + .15 + (wall.h - .15) * Math.min(1, i / 3, (last - i) / 3))
    return [{ wall, side, foot, back, tops }]
  })
  // 벽 뒤 땅: 벽 윗면보다 낮으면 돋운다. 멀어지면 원래 땅으로 돌아간다.
  for (const { foot, back, tops } of plans) for (let j = 0; j < ground.cols; j++) for (let i = 0; i < ground.cols; i++) {
    const p = ground.point(i, j); let best = 9, k = 0; back.forEach((q, n) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; k = n } })
    if (best >= 9) continue
    const nx = back[k][0] - foot[k][0], nz = back[k][1] - foot[k][1], deep = ((p[0] - foot[k][0]) * nx + (p[1] - foot[k][1]) * nz) / Math.hypot(nx, nz); if (deep < 2) continue
    const at = j * ground.cols + i, want = tops[k] - .08 - Math.max(0, deep - 3) * .5; ground.heights[at] = Math.max(ground.heights[at], want)
  }
  for (const { wall, side, foot, back, tops } of plans) for (let i = 1; i < foot.length; i++) {
    const a = foot[i - 1], c = foot[i], mid: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; if (!free(mid) || !free(back[i]) || onLane(mid) || onLane(back[i]) || onLane(back[i - 1])) continue
    const low = Math.min(ground.at(...a), ground.at(...c)) - .8, top = (tops[i - 1] + tops[i]) / 2, d = Math.hypot(c[0] - a[0], c[1] - a[1]), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]), [body, cap] = LOOK[wall.look]
    const ya = tops[i - 1], yc = tops[i], ga = ground.at(...a), gc = ground.at(...c)
    b.add(slab(a, c, .5, [low, low], [ya, yc]), body); b.add(slab(a, c, .62, [ya, yc], [ya + .14, yc + .14]), cap)
    if (wall.look === 'rock') for (let k = 0; k < 6; k++) { const row = k % 3, f = ((k >> 1) * .5 + (row === 1 ? .25 : 0) + .15) % 1, r = 1.12 + Math.abs(Math.sin(i * 7.1 + k * 3.3)) * .3, y = ga + (gc - ga) * f + .35 + row * 1.15; if (y > ya + (yc - ya) * f + .4) continue; const n = [e0(a, c, 0), e0(a, c, 1)]; b.add(new THREE.DodecahedronGeometry(r, 0).scale(1.05, .72, .6).rotateY(turn + Math.sin(i * 3 + k) * .4).translate(a[0] + (c[0] - a[0]) * f - n[0] * side * .15, y, a[1] + (c[1] - a[1]) * f - n[1] * side * .15), ['#6f7376', '#7d8183', '#8a8c8a'][(i + k) % 3]) }
    else if (wall.look !== 'plain') for (let h = .45; h < Math.max(ya - ga, yc - gc) - .1; h += .45) { const y0 = Math.min(ga + h, ya - .06), y1 = Math.min(gc + h, yc - .06); b.add(slab(a, c, .53, [y0, y1], [y0 + .04, y1 + .04]), '#7a766d') } // 돌 줄눈
    if (wall.rail) { b.box(d, .06, .06, mid[0], top + 1.05, mid[1], '#5b6264', turn); b.box(.06, 1, .06, a[0], top + .55, a[1], '#5b6264') }
    const ring: Point[] = [a, c, back[i], back[i - 1]]; const e = back[i - 1], f = back[i], lift = (p: Point, y: number) => [p[0], y, p[1]], bed = new THREE.BufferGeometry(), quad = side > 0 ? [lift(a, ya), lift(e, ya), lift(c, yc), lift(c, yc), lift(e, ya), lift(f, yc)] : [lift(a, ya), lift(c, yc), lift(e, ya), lift(c, yc), lift(f, yc), lift(e, ya)]; bed.setAttribute('position', new THREE.Float32BufferAttribute(quad.flat(), 3)); bed.computeVertexNormals(); b.add(bed, '#86a35c')
     blocks.push({ ring, top, bottom: low })
  }
  for (const { from, to, w } of STAIRS[campus]) {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / L, uz = (to[1] - from[1]) / L, y0 = ground.at(...from), y1 = ground.at(...to), rise = y1 - y0; if (rise < .6) continue
    const n = Math.round(rise / .16), run = L / n, turn = -Math.atan2(uz, ux), spot = (t: number, s: number): Point => [from[0] + ux * t - uz * s, from[1] + uz * t + ux * s], half = w / 2
    const at = (x: number, z: number) => y0 + rise * Math.max(0, Math.min(1, ((x - from[0]) * ux + (z - from[1]) * uz) / L)); decks.push({ ring: [spot(0, -half), spot(L, -half), spot(L, half), spot(0, half)], at })
    for (let i = 0; i < n; i++) { const y = y0 + rise * (i + 1) / n, p = spot((i + .5) * run, 0); b.box(run + .02, 1.6, w, p[0], y - .8, p[1], i % 2 ? '#c6c2b8' : '#cfcbc1', turn); const e = spot(i * run + .05, 0); b.box(.06, .02, w, e[0], y + .005, e[1], '#8d897f', turn) }
    for (const s of [-half - .2, half + .2]) { const p = spot(0, s), q = spot(L, s), low = Math.min(y0, y1) - 1; b.add(slab(p, q, .35, [low, low], [y0 + .35, y1 + .35]), '#d9d7d0'); for (const h of [.75, 1.2]) b.add(slab(p, q, .06, [y0 + h, y1 + h], [y0 + h + .06, y1 + h + .06]), '#9aa3a4') } // 양옆 낮은 벽과 난간
    for (const s of [-half - .2, half + .2]) for (let i = 0; i < L; i += 1.5) {
      const t = Math.min(L, i + .75), p = spot(t, s), y = y0 + rise * t / L; b.box(.05, .9, .05, p[0], y + .8, p[1], '#9aa3a4')
      const q = (dt: number, ds: number) => spot(t + dt, s + ds); blocks.push({ ring: [q(-.76, -.18), q(.76, -.18), q(.76, .18), q(-.76, .18)], top: y + 1.5, bottom: y - 2 })
    }
  }
  return { blocks, decks, build: () => { const meshes = b.finish(); meshes.forEach(m => { m.castShadow = m.receiveShadow = true }); return meshes } }
}
