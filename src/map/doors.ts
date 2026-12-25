import type { Point } from './campus'

/** 건물마다 문 자리와 그 앞에 서는 자리: 문 x, z, 앞 x, z. 문은 건물 모양을 만들며 놓은 자리다.
 *  back은 걷기를 시작할 때 문 앞 자리에서 더 물러서는 거리(기본 9m). low는 다리나 처마 아래에 문이 있는 곳(숫자면 땅에서 그만큼 위의 판까지는 밟는다). guess는 문을 확인하지 못해 앞마당 쪽으로 어림한 곳.
 *  more는 다른 층의 문. 길찾기는 문마다 재서 빠른 쪽으로 간다 */
interface Door { at: [number, number, number, number]; back?: number; low?: boolean | number; guess?: boolean; more?: [number, number, number, number][] }
const DOORS: Record<string, Door> = {
  'h-main': { at: [-345.5, 290, -345.3, 297] },
  'h-student': { at: [-259, 277.7, -258.6, 283] },
  'h-mirae': { at: [-418, 300, -417.4, 308] },
  'h-intl': { at: [-227.5, 197.2, -221, 197] },
  'h-admin': { at: [-209, 285.7, -209.2, 282], low: true },
  'h-library': { at: [-200.7, 252.9, -202, 255.2], low: true, more: [[-202.8, 225.8, -203.5, 227.6]] },
  'h-mcc': { at: [-260.4, 345, -245, 344], back: 4 },
  'h-dorm': { at: [-308.4, 211.3, -312.4, 208.4], low: 4 },
  'n-student': { at: [18.3, -200.7, 20.5, -197.4], low: true },
  'n-create': { at: [208.7, -131.8, 203.1, -128.1], low: true },
  'n-myeongjin': { at: [125.8, -46.1, 121.8, -43.5], low: true },
  'n-eng1': { at: [-2.6, -108.4, -5.9, -113.5], low: true },
  'n-eng5': { at: [36.9, -101.4, 40.9, -103.6] },
  'n-culture': { at: [341.8, -72.3, 346.6, -75.3], low: true },
  'n-gym': { at: [264.7, -62.7, 262, -66.9] },
  'n-eng2': { at: [-16.6, 16.5, -20, 18.6], low: true },
  'n-hambak': { at: [144.1, 20.5, 141.8, 17.2], low: true },
  'n-athlete': { at: [411.5, -10.1, 408.9, -14.4], low: true },
  'n-rotc': { at: [393.6, -88.7, 390.2, -86.7] },
  'n-design': { at: [-93.2, 105.9, -90.7, 109.1], low: true },
  'n-eng4': { at: [-266, 273.4, -262.4, 270.7], back: 5 },
  'n-lab14': { at: [-283.9, 330.7, -280.8, 328.2] },
  'n-lab15': { at: [-238.9, 291.3, -241.4, 288.2] },
  'n-bangmok': { at: [45.2, 56.6, 48.6, 54.4] },
  'n-coop': { at: [84.3, 83.3, 86.5, 86.6] },
  'n-lab18': { at: [-85.2, -140.2, -82.6, -136.5] },
  'n-eng3': { at: [-376.1, 252.4, -373.4, 253.6], back: 0 },
  'n-welfare': { at: [-3.6, -179.6, -.3, -181.8], low: true },
  'n-chapel': { at: [-3.6, -286, 1, -289] },
  'n-science': { at: [219, 41.2, 222, 45.9], back: 0 },
  'n-hybrid': { at: [-167, 404, -164.1, 401.8] },
  'n-dorm1': { at: [-455.6, -210.9, -452, -212.5] },
  'n-dorm2': { at: [-451.8, -255.4, -450.5, -249.5] },
  'n-dorm3': { at: [-349.9, -199.8, -347.8, -191] },
  'n-dorm4': { at: [-275.6, -244.7, -275.4, -238.3] },
  'n-dorm5': { at: [-376.2, -239.5, -377.7, -233.3] },
  'n-dormb': { at: [-335, -238.6, -335, -234.6], guess: true },
  'n-tennis': { at: [-75.8, 358.4, -72.8, 361.1] },
}
export interface Entry { door: Point; front: Point; back: number; low: number | null; guess: boolean }
/** 다른 문들의 앞자리(판 위) */
export const otherFronts = (id: string): Point[] => (DOORS[id]?.more ?? []).map(([, , x, z]) => [x, z])
export const entryOf = (id: string): Entry | null => { const d = DOORS[id]; return d ? { door: [d.at[0], d.at[1]], front: [d.at[2], d.at[3]], back: d.back ?? 9, low: d.low ? Number(d.low === true ? 0 : d.low) : null, guess: Boolean(d.guess) } : null }
