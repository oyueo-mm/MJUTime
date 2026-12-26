import type { Point } from '../campus'
import type { Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { side } from './side'

/** 1·5공학관 사이 정문. 틀 앞면은 5공학관 앞벽보다 6.4m 길 쪽에, 3m 떨어져 선다(항공사진과 학교 영상). out은 틀 앞면에서 길 쪽으로, m은 틀의 5공학관 쪽 끝에서 1공학관 쪽으로 간 거리 */
const at = (out: number, m: number): Point => [46.38 + out * .843 - m * .538, -96.77 - out * .538 - m * .843]
const area = (o0: number, o1: number, m0: number, m1: number): Point[] => [at(o0, m0), at(o1, m0), at(o1, m1), at(o0, m1)]
/** 단 높이와 세 번 꺾이는 참 */
const RISE = .1417, SIX = RISE * 6, HEAD = 8.95

export const stepPad: Survey = {
  ring: [at(-17.4, -5.5), at(-6.4, -5.5), at(-6.4, -12), at(16, -12), at(20, -5), at(26, -4), at(27, 9), at(26, 17.8), at(-17.4, 17.8)], from: [64, -108], soft: 1.5,
  spots: ([...[-16.4, -13, -9.6].flatMap(o => [[o, -2, 1.9], [o, 3, 1.9], [o, 9, 1.9]]), [-16.4, 14.2, 3.4], [-10.4, 14.2, 2.9], [-5, -2, 2.3], [-5, -7, 1], [-5, -11, .3], [-5, 1, 1.9], [-5, 6, 1.9], [-5, 12, 1.9], [0, 2, 1.8], [0, 6, 1.8], [0, 11, 1.8], ...[1, 5, 9, 13].flatMap(m => [[2.4, m, 1.1], [4.8, m, 1], [7, m, .7], [9, m, .1], [11.6, m, .1], [14, m, -.1], [16.4, m, -.06], [20, m, -.06]]), [.6, -1.6, 2.3], [4, -1.6, 1.75], [8, -1.6, 1.05], [12, -1.6, .55], [15.6, -1.6, .05], [3, -5, 1], [8, -5, .5], [14, -5, .1], [3, -9, .25], [10, -9, .1], [16, -9, 0], [-4, 14.4, 2.8], [0, 14.4, 2.5], [5, 14.6, 1.7], [10, 15, .9], [15, 15.6, .2], [19, 16, -.05], ...[0, 6, 12, 16].map(m => [24, m, -.25])] as [number, number, number][]).map(([o, m, y]) => [...at(o, m), y]),
}

/** 콘크리트 큰 틀, 유리벽과 문, 세 번에 나눠 오르는 넓은 돌계단. 학교 드론 장면과 탐방 영상으로 잼 */
function build(k: Kit) {
  const { b } = k, base = k.y(...at(18, 6)), f = side(at(0, 0), at(0, 12.3), at(-5, 6), base), floor = SIX * 3, rough = '#c6c3b9', dark = '#3d454a', glass = '#5d7480', granite = '#8f8f8c', yaw = Math.atan2(.843, -.538)
  // 계단과 참
  for (const [out, m0, m1, step] of [[16.2, .6, 14.2, 0], [9.2, .4, 13.4, 1], [2.3, .2, 12.4, 2]] as const) k.tiers(...at(out, (m0 + m1) / 2), m1 - m0, 6, .33, RISE, yaw, granite, .02, base + SIX * step)
  k.platform(area(9.18, 14.25, .4, 14), base + SIX, 'stone', '#a3a29c', 1.6); k.platform(area(2.28, 7.25, .2, 13.2), base + SIX * 2, 'stone', '#a3a29c', 1.6); k.platform(area(-9, .34, 0, 12.4), base + floor, 'stone', '#a3a29c', 2.6)
  // 틀
  for (const [m0, m1] of [[0, 1.1], [11.2, 12.3]] as const) { f.box(b, m0, m1, 0, HEAD, 0, 9, rough); k.blocks.push({ ring: f.quad(m0, m1, 0, 9), top: base + HEAD, bottom: base - 1 }) }
  f.box(b, 0, 12.3, 7.9, HEAD, 0, 9, rough); f.box(b, .35, 11.95, HEAD, HEAD + .05, .35, 8.8, '#d3c4a4'); f.box(b, 0, 12.3, 7.6, HEAD, -.03, .02, '#b7b4aa'); f.box(b, 1.1, 11.2, 7.86, 7.92, .3, 8.9, '#b9b7af')
  for (let m = 2.2; m < 11; m += 2.2) for (const d of [1.6, 4.2]) f.box(b, m - .12, m + .12, 7.6, 7.9, d - .12, d + .12, '#a9a79f')
  // 안쪽: 왼쪽은 두 층 높이 유리, 오른쪽은 문 위로 내민 방
  f.box(b, 1.1, 11.2, floor, 7.9, 8.7, 9, '#4a4f52'); f.box(b, 1.1, 6.7, floor, 7.88, 5.9, 6, dark); for (let i = 0; i < 4; i++) for (const [h0, h1] of [[.12, 2.1], [2.2, 3.7], [3.8, 5.2]]) f.box(b, 1.2 + i * 1.38, 2.5 + i * 1.38, floor + h0, floor + h1, 5.84, 5.95, h0 > 3 ? '#4c5a60' : glass)
  f.box(b, 6.7, 11.2, floor + 2.75, floor + 3.75, 3.4, 8.7, rough); f.box(b, 6.7, 11.2, floor + 3.75, 7.88, 3.45, 8.7, dark); for (let i = 0; i < 4; i++) f.box(b, 6.85 + i * 1.09, 7.86 + i * 1.09, floor + 3.85, floor + 5.15, 3.38, 3.5, '#7d929b')
  f.box(b, 6.7, 11.2, floor, floor + 2.75, 5.6, 5.8, '#b3b0a7'); f.box(b, 7.15, 10.75, floor, floor + 2.4, 5.5, 5.65, '#dfe4e4'); for (let i = 0; i < 4; i++) f.box(b, 7.25 + i * .87, 8.02 + i * .87, floor + .08, floor + 2.05, 5.45, 5.6, i === 1 ? '#262d31' : '#8ea3ab')
  k.blocks.push({ ring: f.quad(1.1, 6.7, 5.8, 9), top: base + 7.9, bottom: base - 1 }, { ring: f.quad(6.7, 11.2, 5.45, 9), top: base + 7.9, bottom: base - 1 }, { ring: f.quad(6.7, 11.2, 3.4, 5.45), top: base + 7.9, bottom: base + floor + 2.75 }, { ring: f.quad(0, 12.3, 0, 9), top: base + HEAD, bottom: base + 7.6 })
  // 오른쪽 풀밭의 낮은 등
  for (const p of [at(4, 13.8), at(10.4, 14.4), at(16.4, 15)]) { k.box(...p, .16, .95, .16, '#7e8385', yaw, 0, true); k.box(...p, .2, .12, .2, '#d9dcd6', yaw, .83) }
}
export const steps: Partial<Yard> = {
  floors: [{ ring: area(15.8, 26.6, -1, 15.6), look: 'stone' }],
  trees: [[...at(4.6, -3), 4, .72], [...at(8.4, -4.2), 4, .66], [...at(12.4, -6), 1, .6], [...at(3.6, 14), 1, .55], [...at(9, 14.6), 6, .45], [...at(12.4, 14.8), 6, .42]],
  build,
}
