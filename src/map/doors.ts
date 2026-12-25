import type { Point } from './campus'

/** 건물마다 문 자리와 그 앞에 서는 자리: 문 x, z, 앞 x, z. 문은 건물 모양을 만들며 놓은 자리다.
 *  back은 걷기를 시작할 때 문 앞 자리에서 더 물러서는 거리(기본 9m). low는 다리나 처마 아래에 문이 있는 곳. guess는 문을 확인하지 못해 앞마당 쪽으로 어림한 곳 */
interface Door { at: [number, number, number, number]; back?: number; low?: boolean; guess?: boolean }
const DOORS: Record<string, Door> = {
  'h-main': { at: [-345.5, 290, -345.3, 297] },
  'h-student': { at: [-259, 277.7, -258.6, 283] },
  'h-mirae': { at: [-418, 300, -417.4, 308] },
  'h-intl': { at: [-227.5, 197.2, -221, 197] },
  'h-admin': { at: [-209, 285.7, -209.2, 282], low: true },
  'h-library': { at: [-198, 253.3, -200.3, 254.8], low: true },
  'h-mcc': { at: [-260.4, 345, -245, 344], back: 4 },
  'h-dorm': { at: [-308.4, 211.3, -312.4, 208.4], low: true },
  'n-student': { at: [18.3, -200.7, 20.5, -197.4], low: true },
  'n-create': { at: [208.7, -131.8, 203.1, -128.1], low: true },
  'n-myeongjin': { at: [126.5, -45, 122.5, -42.4], low: true },
  'n-eng1': { at: [-2.6, -108.4, -5.9, -113.5], low: true },
  'n-eng5': { at: [33.1, -95.4, 37.1, -97.6] },
  'n-culture': { at: [340.7, -74.2, 344.9, -76.8], low: true },
  'n-gym': { at: [264.7, -62.7, 262, -66.9] },
  'n-eng2': { at: [-16.6, 16.5, -20, 18.6], low: true },
  'n-hambak': { at: [144.1, 20.5, 141.8, 17.2], low: true },
  'n-athlete': { at: [411.5, -10.1, 408.9, -14.4], low: true },
  'n-rotc': { at: [393.6, -88.7, 390.2, -86.7] },
  'n-design': { at: [-93.2, 105.9, -90.7, 109.1], low: true },
  'n-eng4': { at: [-266, 273.4, -262.4, 270.7], back: 5 },
  'n-lab14': { at: [-283.9, 330.7, -280.8, 328.2] },
  'n-lab15': { at: [-238.9, 291.3, -241.4, 288.2] },
  'n-bangmok': { at: [44.7, 58.4, 48.4, 57] },
  'n-coop': { at: [84.3, 83.3, 86.5, 86.6] },
  'n-lab18': { at: [-85.2, -140.2, -82.9, -136.9], guess: true },
  'n-eng3': { at: [-377.1, 254.6, -373.5, 256.2], back: 0 },
  'n-welfare': { at: [-3.6, -179.6, -.3, -181.8], low: true },
  'n-chapel': { at: [-2.5, -286.7, 1, -289] },
  'n-science': { at: [219, 41.2, 222, 45.9], back: 0 },
  'n-hybrid': { at: [-167, 404, -164.1, 401.8] },
  'n-dorm1': { at: [-455.6, -210.9, -452, -212.5] },
  'n-dorm2': { at: [-451.8, -255.4, -450.5, -249.5] },
  'n-dorm3': { at: [-363.2, -195.2, -362.2, -191], guess: true },
  'n-dorm4': { at: [-275.6, -244.7, -275.4, -238.3] },
  'n-dorm5': { at: [-376.2, -239.5, -377.7, -233.3] },
  'n-dormb': { at: [-335, -238.6, -335, -234.6], guess: true },
  'n-tennis': { at: [-75.8, 358.4, -72.8, 361.1] },
}
export interface Entry { door: Point; front: Point; back: number; low: boolean; guess: boolean }
export const entryOf = (id: string): Entry | null => { const d = DOORS[id]; return d ? { door: [d.at[0], d.at[1]], front: [d.at[2], d.at[3]], back: d.back ?? 9, low: Boolean(d.low), guess: Boolean(d.guess) } : null }
