import type { Point } from '../campus'
import type { Yard } from '../yards'
import { kerb, line, row, YELLOW, type Tree } from './draw'
import { boulders } from './eng'

/** 복지관 남서쪽에서 2공학관 옆으로 도는 길과 바위 비탈. 길과 바위 줄 자리는 항공사진, 생김새는 거리 사진 여섯 장 */
const WEST: Point[] = [[-39.8, -70], [-40.2, -63], [-44, -57.5], [-50, -50], [-55, -43], [-57.2, -37], [-57.1, -32], [-55.2, -27.4]]
const EAST: Point[] = [[-32.6, -63], [-34, -60], [-36.6, -55.4], [-39.8, -51.8], [-43.6, -48.8], [-47.4, -45.4], [-49.8, -41], [-50.5, -36], [-49.8, -31]]
const back = (p: Point[]) => [...p].reverse()
/** 줄을 오른쪽(+)으로 d만큼 비킨다 */
const aside = (p: Point[], d: number): Point[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [q[0] - (c[1] - a[1]) / l * d, q[1] + (c[0] - a[0]) / l * d] })
/** 아래 바위 줄, 위 바위 줄, 맨 위 바위 줄 */
const LOW: Point[] = [[-46.6, -61.4], [-50.4, -56.6], [-54.4, -51.4], [-58.4, -44.6], [-60.6, -38], [-60.4, -31.4], [-58.4, -25.4], [-55.8, -19.4], [-53.4, -13.6]]
const MIDDLE: Point[] = [[-50, -64.6], [-54.4, -59], [-59, -53.4], [-63.2, -46.6], [-65.6, -39], [-65, -31], [-62.4, -23.4], [-58.6, -15.6], [-54.6, -8]]
const HIGH: Point[] = [[-69.4, -42], [-70, -34], [-68, -22], [-60.6, -8]]
/** 줄을 따라 gap마다 한 점 */
export const along = (p: Point[], gap: number): Point[] => { const out: Point[] = []; let left = 0; for (let i = 1; i < p.length; i++) { const [a, c] = [p[i - 1], p[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (; left < d; left += gap) out.push([a[0] + (c[0] - a[0]) * left / d, a[1] + (c[1] - a[1]) * left / d]); left -= d } return out }
const DARK = ['#8d918d', '#9b9f99', '#7f8480', '#a3a59d']
/** 바위 위로 늘어진 떨기와 바위틈의 작은 떨기 */
const DRAPE: Tree[] = [...along(aside(LOW, .9), 1.5).map((p, i): Tree => [...p, 4, 1.05 + (i * 5 % 4) * .12]), ...along(aside(MIDDLE, .9), 1.7).map((p, i): Tree => [...p, 4, 1.2 + (i * 5 % 4) * .15]), ...along(aside(LOW, -.75), 5.2).map((p): Tree => [...p, 4, .55])]

export const bluff: Partial<Yard> = {
  floors: [
    { ring: [...WEST, ...back(EAST), [-32.6, -70]], look: 'asphalt' },
    { ring: [...WEST.slice(1), ...back(aside(WEST, 3).slice(1))], look: 'grass' },
    { ring: [...EAST, ...back(aside(EAST, -1.7))], look: 'brick' },
  ],
  lines: [kerb(...WEST), kerb(...EAST), line([[-37, -62], [-39.4, -58]], .14, YELLOW), line([[-42, -54.6], [-44.8, -51.8]], .14, YELLOW), line([[-49.4, -46.2], [-51.4, -43.8]], .14, YELLOW)],
  clear: [[...WEST, ...back(EAST)], [...EAST, ...back(aside(EAST, -1.7))], [...WEST.slice(1), ...back(aside(WEST, 6.4).slice(1))]],
  trees: [
    ...DRAPE, ...along([[-48.2, -11.8], [-42.9, -1.8], [-40.4, 4.6], [-37, 13.2]], 2.3).map((p, i): Tree => [...p, 4, .62 + i * 5 % 4 * .14]),
    ...row([-54.6, -64.6], [-66.4, -49], 6, 4, 1.8), ...row([-68, -44], [-67.6, -31], 4, 4, 1.8),
  ],
  hedges: [{ line: [[-51.6, -10.6], [-47, -1.6], [-43.8, 5.4], [-39.4, 14.6]], size: 1.5, gap: 1.6 }, { line: [[-53, -9.6], [-48.6, -.6], [-45.4, 6.4], [-41, 15.6]], size: 1.8, gap: 2 }],
  build: k => {
    boulders(k, LOW, 1.45, { tones: DARK, bare: true }); boulders(k, MIDDLE, 1.5, { tones: DARK, bare: true }); boulders(k, HIGH, 1.4, { tones: DARK, bare: true }); boulders(k, [[-49, -11.4], [-43.7, -1.4], [-41.2, 5], [-37.8, 13.6]], .9, { tones: DARK, bare: true })
    boulders(k, [[-52.9, -22.6], [-51.6, -18.8], [-49.6, -12.8]], 1.05, { tones: DARK, bare: true, tall: 1.25 })
    // 굽은 길 표지 둘과 주황 기둥의 볼록 거울. 자리는 두 사진의 각도로 잰 것
    const post = (x: number, z: number, h: number, tone: string) => { k.box(x, z, .08, h, .08, tone); k.solid(x, z, .2, .2, 0, k.y(x, z) + h, k.y(x, z)); return k.y(x, z) }, yaw = 2.45
    for (const [x, z, plate] of [[-54.8, -43.4, 1], [-57.2, -39.6, 0]]) { const y = post(x, z, 2.5, '#b4b9ba'), at = (r: number, sides: number, up: number, tone: string, out: number) => { const s = Math.sin(yaw), c = Math.cos(yaw), n = sides, p = Array.from({ length: n }, (_, i): [number, number, number] => { const a = Math.PI / 2 + i * Math.PI * 2 / n; return [x + Math.cos(a) * r * c + s * out, y + up + Math.sin(a) * r, z - Math.cos(a) * r * s + c * out] }); for (let i = 1; i < n - 1; i += 2) k.face([p[0], p[i], p[i + 1], p[(i + 2) % n]], tone) }
      at(.5, 3, 2.5, '#d8402f', .06); at(.36, 3, 2.5, '#f0a63a', .08); if (plate) { at(.32, 12, 1.85, '#d8402f', .06); at(.25, 12, 1.85, '#f3f3ef', .08); k.sign('20', x + Math.sin(yaw) * .1, z + Math.cos(yaw) * .1, 1.85, .26, yaw, '#23282b', undefined, y) } }
    { const x = -58.4, z = -35.8, y = post(x, z, 2.3, '#d9672e'), t = 2.2, s = Math.sin(t), c = Math.cos(t); for (const [r, tone, out] of [[.5, '#d9672e', .05], [.43, '#b9c7cc', .08]] as [number, string, number][]) { const p = Array.from({ length: 12 }, (_, i): [number, number, number] => { const a = i * Math.PI / 6; return [x + Math.cos(a) * r * c + s * out, y + 2.2 + Math.sin(a) * r, z - Math.cos(a) * r * s + c * out] }); for (let i = 1; i < 11; i += 2) k.face([p[0], p[i], p[i + 1], p[(i + 2) % 12]], tone) } }
    k.lantern(-58.6, -30.4)
  },
}
