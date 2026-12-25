import type { CampusId, Point } from './campus'
import { AVENUE_CROSS, AVENUE_FENCE, AVENUE_WORDS } from './avenue'
import { inRing, type MapData } from './geo'

/** 길 폭(m) */
export const ROAD: Record<string, number> = { trunk: 16, trunk_link: 8, primary: 15, secondary: 12, tertiary: 10, residential: 6, unclassified: 6, service: 5.5, pedestrian: 5, living_street: 5, footway: 2.4, steps: 2.4, path: 1.6, track: 2.6, cycleway: 2.4 }
export interface Lane { k: string; p: Point[]; w: number; /** 옆 보도 폭 */ side: number; /** 가운데 노란 선 */ mid: boolean; /** 차로 점선 */ lanes: number; /** 가장자리 노란 선. 1과 -1은 한쪽만 */ edge: boolean | 1 | -1; /** 노란 선이 턱에서 떨어진 거리(m). 없으면 .4 */ inset?: number; /** 붉은 자전거길 없이 잿빛 보도만 */ grey?: boolean; campus: boolean; box: number[]; /** 선을 손으로 그린 큰길 */ drawn?: boolean }
/** 길을 가로지르는 줄무늬. u는 차가 가는 방향 */
export interface Crossing { x: number; z: number; u: Point; w: number; depth: number; hump: boolean; signal: boolean; /** 정지선을 손으로 그린 곳 */ drawn?: boolean; /** 엇갈린 줄 수 */ rows?: number }
export interface Street { lanes: Lane[]; crossings: Crossing[]; signals: { x: number; z: number; u: Point; w: number }[]; stops: { x: number; z: number; yaw: number; name: string }[]; words: { x: number; z: number; u: Point; text: string }[]; median: Point[]; fence: Point[][] }

/** 지나는 점으로 고른 길의 폭과 선. 항공사진과 거리뷰를 보고 잰 어림값. */
const SPECIAL: Record<CampusId, { near: Point; w: number; side?: number; mid?: boolean; edge?: boolean | 1 | -1; inset?: number; grey?: boolean }[]> = {
  human: [{ near: [-380, 494.8], w: 14, side: 4.6, mid: true }, { near: [-241, 319.5], w: 12.5 }, { near: [-234.6, 297], w: 8, edge: true }, { near: [-226.3, 295], w: 6.5, edge: false }, { near: [-252, 270], w: 5.8, mid: false }, { near: [-284.4, 235], w: 8.4 }, { near: [-219.4, 225], w: 7.2, mid: false, edge: false }, { near: [-355, 297.3], w: 5, edge: -1, inset: .85 }, { near: [-447.5, 340], w: 8, side: 3, mid: true, edge: true, grey: true }, { near: [-183.9, 303], w: 5.9, edge: true }],
  nature: [
    { near: [76, -320], w: 16, side: 3, mid: false, edge: true }, { near: [171, -91.5], w: 14, side: 2.4, mid: true }, { near: [51, 28.8], w: 14, side: 1.6, mid: true }, { near: [381, -109], w: 9, side: 1.6, mid: true },
    { near: [5, -144], w: 10, side: 2, mid: true }, { near: [105, 124], w: 8, mid: true }, { near: [-23, 87], w: 6 }, { near: [-260, -163], w: 7, mid: true }, { near: [-238.7, 204.9], w: 7, side: 2.2, mid: true }, { near: [-112.7, 203.6], w: 6.4 }, { near: [-28, -329], w: 9, side: .5, mid: true },
  ],
}
/** 원본 지도에 없는 자연캠퍼스 횡단보도. 항공사진과 거리뷰를 보고 놓았다. */
const HAND: [number, number, number, number, boolean?][] = [ // x, z, 가로지르는 길이, 줄 길이, 노란 턱
  [194.5, -52.5, 11, 4], 
  [0, 43, 9, 3, true], [252, -214, 8, 4], [-19, 37, 7, 3, true], [-207, 197.8, 6.4, 3], [178, 105.4, 9, 3, true], [-56, 187, 6, 3, true], [-109.6, 174.4, 6, 3], [-116.6, 176.4, 6, 3, true],
]
/** 바닥을 손으로 그린 곳. 자동으로 놓는 줄무늬를 넣지 않는다 */
const DRAWN: Point[][] = [[[12, 24], [40, 14], [62, 8], [54, -8], [104, -40], [136, -34], [178, -62], [192, -50], [140, -10], [72, 30], [20, 50], [8, 48]], [[200, -40], [216, -30], [262, 36], [272, 60], [262, 86], [230, 98], [200, 100], [200, 56], [244, 40], [190, -46]], [[96, -200], [108, -202], [150, -160], [246, -210], [240, -190], [200, -150], [236, 4], [214, -26], [188, -48], [150, -110], [90, -186]], [[-72, -124], [-30, -140], [40, -186], [92, -208], [106, -196], [92, -184], [40, -150], [-30, -96], [-72, -96]], [[36, -376], [100, -376], [112, -196], [92, -186], [60, -200], [36, -290]]]
const near = (p: Point, a: Point, b: Point) => { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / d / d)), x = a[0] + dx * t, z = a[1] + dz * t; return { d: Math.hypot(p[0] - x, p[1] - z), x, z, u: [dx / d, dz / d] as Point } }
const boxOf = (p: Point[], m: number) => [Math.min(...p.map(q => q[0])) - m, Math.min(...p.map(q => q[1])) - m, Math.max(...p.map(q => q[0])) + m, Math.max(...p.map(q => q[1])) + m]

export function readStreet(campus: CampusId, data: MapData): Street {
  const lanes = data.roads.map((r): Lane => {
    if (r.w) return { k: r.k, p: r.p, w: r.w, side: 4.2, mid: false, lanes: 0, edge: false, campus: false, box: boxOf(r.p, r.w / 2 + 5.2), drawn: true }
    const special = SPECIAL[campus].find(s => r.p.some((p, i) => i && near(s.near, r.p[i - 1], p).d < 2.5) && (ROAD[r.k] ?? 3) >= 5), w = special?.w ?? ROAD[r.k] ?? 3, inside = r.p.filter(p => inRing(...p, data.site)).length > r.p.length / 2
    const big = w >= 9, side = special?.side ?? (['secondary', 'tertiary', 'primary'].includes(r.k) ? 2.6 : 0)
    return { k: r.k, p: r.p, w, side, mid: special?.mid ?? (big && !r.one && r.k !== 'trunk'), lanes: w > 11.4 && !inside || r.k === 'trunk' ? Math.round(w / 3.3) : 0, edge: special?.edge ?? (big && r.k !== 'trunk'), inset: special?.inset, grey: special?.grey, campus: inside, box: boxOf(r.p, w / 2 + side + 1) }
  })
  const drive = lanes.filter(l => l.w >= 5 && l.k !== 'pedestrian')
  const onto = (p: Point, reach: number) => { let best: ReturnType<typeof near> & { lane: Lane } | null = null; for (const lane of drive) if (p[0] > lane.box[0] - reach && p[0] < lane.box[2] + reach && p[1] > lane.box[1] - reach && p[1] < lane.box[3] + reach) for (let i = 1; i < lane.p.length; i++) { const hit = near(p, lane.p[i - 1], lane.p[i]); if (hit.d < reach && (!best || hit.d < best.d - .1 || hit.d < best.d + .1 && lane.w > best.lane.w)) best = { ...hit, lane } } return best }
  const crossings: Crossing[] = campus === 'human' ? AVENUE_CROSS.map(c => ({ ...c })) : []
  for (const [x, z, signal] of data.marks.cross) { if (campus === 'nature' && DRAWN.some(ring => inRing(x, z, ring))) continue; const hit = onto([x, z], 5); if (hit && !hit.lane.drawn && !crossings.some(c => Math.hypot(c.x - hit.x, c.z - hit.z) < 7)) crossings.push({ x: hit.x, z: hit.z, u: hit.u, w: hit.lane.w - .6, depth: hit.lane.w > 8 ? 4 : 3, hump: false, signal: Boolean(signal) }) }
  if (campus === 'nature') for (const [x, z, w, depth, hump] of HAND) { const hit = onto([x, z], 14); if (hit) crossings.push({ x: hit.x, z: hit.z, u: hit.u, w: Math.min(w, hit.lane.w - .6), depth, hump: Boolean(hump), signal: false }) }
  const signals = data.marks.signal.map(p => { const hit = onto(p, 12); return { x: hit?.x ?? p[0], z: hit?.z ?? p[1], u: hit?.u ?? [1, 0] as Point, w: hit?.lane.w ?? 10 } })
  for (const s of signals) { // 신호등 옆 횡단보도는 신호로 건넌다
    const c = crossings.filter(c => Math.hypot(c.x - s.x, c.z - s.z) < 26).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (c && !c.signal) { c.signal = true; c.depth = 6 }
  }
  const stops = data.marks.bus.map(([x, z, name]) => { const hit = onto([x, z], 16); return { x, z, yaw: hit ? Math.atan2(hit.x - x, hit.z - z) : 0, name } })
  const words: Street['words'] = [], say = (p: Point, text: string, flip = false) => { const hit = onto(p, 6); if (hit) words.push({ x: hit.x, z: hit.z, u: flip ? [-hit.u[0], -hit.u[1]] : hit.u, text }) }
  if (campus === 'nature') { say([215, -15], '30') } else for (const { at, u, text } of AVENUE_WORDS) words.push({ x: at[0], z: at[1], u, text })
  // 거북골로 가운데 울타리
  const median: Point[] = [], fence = campus === 'human' ? AVENUE_FENCE : []
  return { lanes, crossings, signals, stops, words, median, fence }
}
export const shift = (line: Point[], by: number): Point[] => line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / d * by, z + (b[0] - a[0]) / d * by] })
