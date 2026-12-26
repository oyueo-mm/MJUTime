import * as THREE from 'three'
import type { Point } from './campus'
import type { Kit } from './yards'

/** 길가 난간과 보도 바깥 줄. 거리뷰 아홉 자리에서 잰 자리 */
export const CURB: Point[] = [[-419.6, 380], [-414, 391.6], [-408.2, 403.8], [-404.8, 408.4], [-398, 413.3], [-392.7, 418.6], [-387.7, 424], [-380, 431.4], [-371.5, 439.4], [-363, 446.4]]
const BACK: Point[] = [[-416.2, 380.4], [-410.8, 391.6], [-405.8, 402], [-401.6, 407], [-396.4, 410.9], [-392, 415.2], [-383.6, 421.8], [-377.4, 428.4], [-369, 436.4], [-361, 443.2]]
/** 보도 바닥 */
export const SIDEWALK: Point[] = [[-425, 364.4], [-423.4, 371.6], [-422, 377], ...CURB.map(([x, z]): Point => [x - .55, z + .5]), ...[...BACK].reverse(), [-410.4, 390.4], [-416.8, 376.4], [-418.4, 366], [-420.4, 358]]
/** 길 건너 아파트 쪽 보도 */
export const ACROSS: Point[][] = [[[-427.4, 383.6], [-416.4, 405.2], [-408.4, 413.6], [-411, 415.8], [-419.2, 407], [-430.4, 385.4]], [[-399, 427.2], [-382, 440], [-366, 454.6], [-368, 457.2], [-384, 442.8], [-401.2, 429.8]]]
/** 벽을 따라 선 좁고 뾰족한 향나무. 거리뷰 네 자리에서 잰 줄 */
export const JUNIPERS: Point[] = [[-407.9, 389.9], [-407.8, 392.2], [-407.6, 394.2], [-407.5, 395.3], [-407.3, 396.8], [-407, 398.2], [-406.2, 399.6], [-405, 401], [-403.8, 402.2], [-403.1, 402.9], [-402.3, 403.8], [-401.7, 404.4], [-400.7, 405.4], [-400, 406.1]]
/** 흙밭의 짙은 나무 */
export const YEWS: Point[] = [[-398.4, 409], [-396.8, 408.8], [-395.4, 410], [-394, 410.8]]

/** MCC관 남서쪽 모퉁이 앞: 난간, 화분턱, 흙밭, 내려가는 계단 */
export function humanCorner(k: Kit) {
  const dark = '#2a2c2e'
  k.fence(CURB.slice(0, 4), 1.05, dark, 2); k.fence(CURB.slice(4), 1.05, dark, 2); k.fence([[-427.6, 385], [-416.9, 405.2], [-409.8, 412.6]], 1.05, dark, 2); k.fence([[-399, 428], [-382.4, 440.4], [-368.4, 453.2]], 1.05, dark, 2)
  for (const [x, z] of [[-402.4, 410.4], [-400.8, 411.6]]) { k.b.add(new THREE.CylinderGeometry(.08, .09, .95, 10).translate(x, k.y(x, z) + .47, z), dark); k.solid(x, z, .2, .2, 0, k.y(x, z) + .95, k.y(x, z) - .5) }
  // 정원 쪽 갈색 난간
  k.fence([[-381, 426.2], [-377, 429], [-368.6, 436.8], [-360.8, 443.4]], 1.05, '#5f5046', 2.2)
  // 향나무 앞 낮은 돌턱
  // 처마 밑은 k.y가 윗판 높이를 주므로 바깥 보도에서 높이를 가져온다
  { const a = k.y(-406.6, 403.4), c = k.y(-402, 407.8), e = k.y(-394, 413.6), curb = (p: Point, q: Point, yp: number, yq: number, t: number) => k.lean(p, q, t, yp, yq, '#b9b6ab', undefined, { cap: '#cfccc1', from: Math.min(yp, yq) - 1.2 }); curb([-406, 402.8], [-401.6, 407.2], a + .5, c + .5, .28); curb([-401.6, 407.2], [-399, 406.9], c + .5, c + .5, .28); for (const [p, q] of [[[-396.2, 407.6], [-393.4, 408.4]], [[-393.4, 408.4], [-391.6, 411.2]], [[-391.6, 411.2], [-392.6, 414.4]]] as [Point, Point][]) curb(p, q, e + .3, e + .3, .24) }
  // 길에서 가게 앞마당으로 내려가는 계단
  { const x0 = -382, x1 = -376, /** 처마 밑 벽까지 */ z0 = 419.2, z1 = 425.2, hi = k.y(-383, 423.4), lo = k.y(-374.6, 423.2), n = Math.max(2, Math.round((hi - lo) / .165)); for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, x = x0 + w * (i + .5), y = hi - (hi - lo) * i / n; k.b.box(w + .01, y - lo + 1.4, z1 - z0, x, (y + lo - 1.4) / 2, (z0 + z1) / 2, i % 2 ? '#c4c0b4' : '#cdc9bd'); k.deck([[x - w / 2, z0], [x + w / 2 + .01, z0], [x + w / 2 + .01, z1], [x - w / 2, z1]], () => y) } { const w = 1.5; k.b.box(w, 1.2, z1 - z0, x0 - w / 2 + .01, hi - .6, (z0 + z1) / 2, '#cdc9bd'); k.deck([[x0 - w, z0], [x0 + .01, z0], [x0 + .01, z1], [x0 - w, z1]], () => hi) } /** 옆 흙을 막는 높이 */ const bank = Math.max(lo + .55, k.y(x1, z1 + 2.4) + .3); k.lean([x0, z1 + .15], [x1, z1 + .15], .3, hi + .55, bank, '#c9c5ba', undefined, { cap: '#dad7cc', from: lo - 1 }) }
  // MCC 서쪽 테라스 화단: 어린 나무 넷과 떨기. 2026년 거리뷰
  { const y = k.y(-360, 424) + 4.3; for (const [x, z, s] of [[-379.6, 418.6, .5], [-374.4, 418.7, .42], [-369.6, 418.7, .5], [-365, 418.7, .4]] as const) k.grow(x, y, z, 0, s); for (let i = 0; i < 18; i++) k.grow(-381 + i, y - .06, 418.7 + (i % 3 - 1) * .2, 4, .4 + i * 7 % 5 * .05) }
  // MCC 앞마당과 큰길 보도 사이 낮은 돌계단 네 단. 자리는 거리뷰 두 방향, 높이는 땅을 따른다
  { const line: Point[] = [[-248.8, 359.8], [-245.4, 358], [-240.4, 354.6], [-235.4, 351.4], [-232, 349.3]], n = 4, side = (d: number): Point[] => line.map((p, i): Point => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] - (c[1] - a[1]) / l * d, p[1] + (c[0] - a[0]) / l * d] }), inner = side(-1), high = inner.map(p => k.y(...p) + .03)
    for (let i = 0; i < n; i++) { const row = side(i * .42 - .2), top = row.map((p, j) => Math.max(high[j] + .1 - i * .13, k.y(...p) + .03)); for (let j = 1; j < row.length; j++) k.lean(row[j - 1], row[j], .43, top[j - 1], top[j], i % 2 ? '#aeaaa0' : '#bdb9ae') } }
  // 가로등, 전봇대, 볼록거울, 속도 표지
  { const pole = (x: number, z: number, h: number, r: number, tone: string) => { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(r * .8, r, h, 10).translate(x, y + h / 2, z), tone); k.solid(x, z, r * 2, r * 2, 0, y + h, y - 1); return y }
    for (const [x, z] of [[-397.2, 411.2], [-411.4, 391]]) { const y = pole(x, z, 4.6, .07, '#6f7476'); k.b.box(1.1, .07, .16, x - .4, y + 4.6, z + .3, '#6f7476', .7) }
    { const y = pole(-392.6, 417.4, 7.4, .15, '#55595b'); k.b.box(7, .14, .14, -395.6, y + 6.2, 419.2, '#6f7476', .55); for (const [d, t] of [[0, '#cf2a2e'], [.02, '#f6f6f3']] as const) k.b.add(new THREE.CylinderGeometry(d ? .23 : .3, d ? .23 : .3, .04, 24).rotateX(Math.PI / 2).translate(-392.6, y + 2.9, 417.6 + d), t); k.sign('30', -392.6, 417.65, 2.9, .26, 0, '#25282b', undefined, y) }
    { const y = pole(-393.8, 416.6, 2.6, .045, '#c4392f'); k.b.add(new THREE.CylinderGeometry(.42, .42, .06, 24).rotateX(Math.PI / 2).rotateY(.4).translate(-393.7, y + 2.5, 416.75), '#d8602f'); k.b.add(new THREE.CylinderGeometry(.36, .36, .06, 24).rotateX(Math.PI / 2).rotateY(.4).translate(-393.68, y + 2.5, 416.79), '#a9b7bd') } }
}
