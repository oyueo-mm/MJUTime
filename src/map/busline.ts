import { avenue, local } from './avenue'
import type { Point } from './campus'
import type { MapData } from './geo'
import type { Crossing } from './street'

/** 7734번과 7612번이 다니는 길과 움직임(그림은 bus.ts).
 *  노선은 2026년 12월 카카오맵 버스 정보: 두 노선 모두 명지대삼거리에서 거북골로로 들어와 정문 앞을 지나 명지대사거리에서 증가로로 꺾는다.
 *  삼거리 북쪽(명지전문대)은 7734, 동쪽(홍연2교 종점)은 7612만 다닌다. 정류장은 지도 자료의 자리 가운데 가는 쪽 오른편에 있는 것. */
export type Line = '7734' | '7612'
/** 차 치수(m): 길이, 폭, 앞바퀴까지, 바퀴 사이 */
export const LONG = 10.95, WIDE = 2.49, NOSE = 2.65, BASE = 5.3
/** 학교 앞은 어린이 보호구역(30km/h) */
const SLOW = 8, FAST = 10.5, PULL = .95, BRAKE = 1.15, HARD = 6, GRIP = 1.5
/** 빨강을 만나는 차례: 초록, 노랑, 빨강(초) */
const GREEN = 34, AMBER = 3, RED = 16
export type Light = 'green' | 'amber' | 'red'
/** 삼거리와 사거리는 한 대씩 지난다 */
const FORK: Point = [34.4, 132.6], CROSS: Point = [-460, 566.1], GATE = 26

export interface Track {
  line: Line; /** 홍대 쪽으로 가는 길 */ out: boolean
  /** 1m마다 찍은 점. 뒤에서 앞으로 */
  at: Point[]; cap: Float32Array
  /** 앞 범퍼가 서는 자리 */
  stops: { s: number; name: string }[]
  /** 정지선. lead는 횡단보도 한가운데까지 */
  lights: number[]; crossings: number[]
  /** 삼거리와 사거리를 지나는 구간 */
  zones: [number, number][]
  /** 두 노선이 겹치는 구간과, 서로 견줄 기준 자리(정문 앞) */
  shared: [number, number]; mark: number
}
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** 가는 쪽 오른편으로 옮긴 줄. by는 처음부터 잰 거리마다의 폭 */
function lane(line: Point[], by: (s: number, total: number) => number): Point[] {
  const total = line.reduce((sum, p, i) => sum + (i ? gap(p, line[i - 1]) : 0), 0); let s = 0
  return line.map((p, i) => {
    if (i) s += gap(p, line[i - 1]); const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = gap(a, b) || 1, o = by(s, total)
    return [p[0] - (b[1] - a[1]) / d * o, p[1] + (b[0] - a[0]) / d * o]
  })
}
function pace(line: Point[], step: number): Point[] {
  const out: Point[] = [line[0]]; let left = step
  for (let i = 1; i < line.length; i++) { let a = line[i - 1]; const b = line[i]; let d = gap(a, b); while (d >= left) { a = [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d]; out.push(a); d -= left; left = step } left -= d }
  return out
}
const trim = (line: Point[], head: number, tail: number) => { const all = pace(line, 1); return all.slice(Math.round(head), all.length - Math.round(tail)) }
/** 두 줄을 둥글게 잇는다 */
function join(a: Point[], b: Point[]): Point[] {
  const p = a.at(-1)!, q = b[0], [ux, uz] = [p[0] - a.at(-4)![0], p[1] - a.at(-4)![1]], [vx, vz] = [b[3][0] - q[0], b[3][1] - q[1]], u = Math.hypot(ux, uz), v = Math.hypot(vx, vz), reach = gap(p, q) * .42
  const c: Point = [p[0] + ux / u * reach, p[1] + uz / u * reach], d: Point = [q[0] - vx / v * reach, q[1] - vz / v * reach]
  const arc = Array.from({ length: 23 }, (_, i): Point => { const t = (i + 1) / 24, m = 1 - t, k = [m ** 3, 3 * m * m * t, 3 * m * t * t, t ** 3]; return [0, 1].map(n => k[0] * p[n] + k[1] * c[n] + k[2] * d[n] + k[3] * q[n]) as Point })
  return [...a, ...arc, ...b]
}
const ease = (table: [number, number][]) => (s: number) => { if (s <= table[0][0]) return table[0][1]; for (let i = 1; i < table.length; i++) if (s < table[i][0]) { const [a, p] = table[i - 1], [b, q] = table[i], t = (s - a) / (b - a); return p + (q - p) * t * t * (3 - 2 * t) } return table.at(-1)![1] }
/** 거북골로에서 달리는 자리(기준선에서 벗어난 거리). 차선은 avenue.ts */
const EAST = ease([[0, 1.9], [20, 1.2], [66, 1.2], [80, 1.65], [100, 1.65], [150, 1.5], [186, 1.75], [283, 1.75]])
const WEST = ease([[0, -3.6], [14, -3.8], [24, -4.6], [66, -4.6], [80, -5], [150, -5], [157, -4.95], [168, -4.3], [179, -3.3], [283, -3.35]])

/** 자료에서 두 끝이 a와 b에 가장 가까운 길을 찾아 a에서 b로 놓는다 */
function road(data: MapData, a: Point, b: Point, kind = 'secondary'): Point[] {
  let best: Point[] = [], miss = 30
  for (const r of data.roads) if (r.k === kind) for (const p of [r.p, [...r.p].reverse()]) { const d = gap(p[0], a) + gap(p.at(-1)!, b); if (d < miss) { miss = d; best = p } }
  return best
}
/** 네 갈래: 노선 둘 × 방향 둘. 길이 자료에 없으면 빈 목록 */
export function tracks(data: MapData, crossings: Crossing[]): Track[] {
  const north = [road(data, FORK, [-209.2, -175.9]), road(data, [-209.2, -175.9], [-239.7, -214.8]), road(data, [-239.7, -214.8], [-259, -239.4])], east = road(data, FORK, [227.8, 380.5])
  const upper = road(data, avenue(283.6, -.8), FORK, 'tertiary'), lower = data.roads.filter(r => r.k === 'tertiary').map(r => r.p).find(p => p.some(q => gap(q, CROSS) < 1)), south = [road(data, [-774.6, 414.1], [-35.3, 774.9]), road(data, [-35.3, 774.9], [-23.5, 790.2]), road(data, [-23.5, 790.2], [10.9, 840.3])]
  if ([...north, east, upper, ...south].some(p => p.length < 2) || !lower) return []
  const legs = { north: north.flat(), east, upper, lower: lower.slice(lower.findIndex(q => gap(q, CROSS) < 1)), south: south.flat().slice(south[0].findIndex(q => gap(q, CROSS) < 1)) }
  const back = (p: Point[]) => [...p].reverse(), ground = (p: Point[]) => p.filter((q, i) => !i || gap(q, p[i - 1]) > .5) // 이어 붙인 자리의 같은 점은 하나로
  const street = (out: boolean): Point[] => { const list: Point[] = []; for (let i = 0; i <= 131; i++) { const s = out ? 272 - i * 2 : 10 + i * 2; list.push(avenue(s, (out ? WEST : EAST)(s))) } return list }
  const wide = 4.35
  const make = (line: Line, out: boolean): Track => {
    const leg = ground(line === '7734' ? legs.north : legs.east), right = (line === '7734') === out; let at: Point[] // 삼거리에서 오른쪽으로 꺾는지
    if (out) {
      const come = trim(lane(back(leg), (s, l) => wide - (right ? 2 : 2.4) * Math.max(0, 1 - (l - s) / 45)), 0, right ? 11 : 20)
      const go = trim(lane(back(ground(legs.upper)), s => 2.4 - (right ? 1 : 0) * Math.max(0, 1 - s / 45)), right ? 11 : 20, 16), cross = trim(lane(back(ground(legs.lower)), (s, l) => 2.3 + 2.8 * Math.sin(Math.PI * Math.min(1, s / Math.max(1, l * .75))) ** 2), 16, 20), away = trim(lane(ground(legs.south), () => wide), 21, 14)
      at = join(join(join(join(come, go), street(true)), cross), away)
    } else {
      const come = trim(lane(back(ground(legs.south)), (s, l) => wide - 4.4 * Math.max(0, 1 - (l - s) / 55)), 14, 17), cross = trim(lane(ground(legs.lower), (s, l) => 2.5 - 2.4 * Math.max(0, 1 - s / (l * .5))), 17, 16), go = trim(lane(ground(legs.upper), (s, l) => 2.4 - (right ? 1 : 0) * Math.max(0, 1 - (l - s) / 45)), 16, right ? 11 : 17)
      at = join(join(join(join(come, cross), street(false)), go), trim(lane(leg, s => wide - (right ? 2 : 0) * Math.max(0, 1 - s / 45)), right ? 11 : 19, 0))
    }
    at = pace(at, 1); for (let pass = 0; pass < 3; pass++) at = at.map((_, i) => { const r = Math.min(3, i, at.length - 1 - i); let x = 0, z = 0; for (let k = -r; k <= r; k++) { x += at[i + k][0]; z += at[i + k][1] } return [x / (2 * r + 1), z / (2 * r + 1)] }); at = pace(at, 1)
    const [x0, z0, x1, z1] = data.box, inside = (p: Point) => p[0] > x0 + 3 && p[0] < x1 - 3 && p[1] > z0 + 3 && p[1] < z1 - 3; at = at.filter(inside)
    const side = (q: Point, reach: number) => { let s = -1, best = reach; at.forEach((p, i) => { const d = gap(p, q); if (d < best) { best = d; s = i } }); if (s < 1) return null; const a = at[s - 1], b = at[Math.min(at.length - 1, s + 1)], d = gap(a, b) || 1; return { s, right: ((q[1] - a[1]) * (b[0] - a[0]) - (q[0] - a[0]) * (b[1] - a[1])) / d } }
    const stops = data.marks.bus.flatMap(([x, z, name]) => { const hit = side([x, z], 12); return hit && hit.right > .5 && hit.s > 25 && hit.s < at.length - 12 ? [{ s: hit.s + 4, name }] : [] }).sort((a, b) => a.s - b.s).filter((stop, i, all) => !i || stop.s - all[i - 1].s > 40)
    const over = (list: Crossing[]) => list.flatMap(c => { const hit = side([c.x, c.z], c.w / 2 + 1); return hit ? [{ s: hit.s, c }] : [] }).sort((a, b) => a.s - b.s)
    const near = (q: Point) => at.reduce((best, _, i) => gap(at[i], q) < gap(at[best], q) ? i : best, 0), pivot = near(FORK), fork: [number, number] = [pivot - GATE, pivot + GATE], turn = near(CROSS)
    const lights = over(crossings.filter(c => c.signal)).map(({ s, c }) => s - c.depth / 2 - (c.drawn ? 3.9 : 2.4)).filter((s, i, all) => (!i || s - all[i - 1] > 45) && (s < pivot - 14 || s > fork[1])) /* 정문 앞 두 신호는 하나로 바뀐다 */
    const cap = new Float32Array(at.length); at.forEach((p, i) => { const a = at[Math.max(0, i - 5)], b = at[Math.min(at.length - 1, i + 5)], t1 = Math.atan2(p[1] - a[1], p[0] - a[0]), t2 = Math.atan2(b[1] - p[1], b[0] - p[0]), bend = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))) / 5, [s, o] = local(p); cap[i] = Math.min(s > -40 && s < 420 && Math.abs(o) < 9 ? SLOW : FAST, Math.sqrt(GRIP / Math.max(1e-4, bend))) })
    for (let i = at.length - 2; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[i + 1] ** 2 + 2 * .8)) // 굽이에 닿기 전에 미리 늦춘다
    return { line, out, at, cap, stops, lights, crossings: over(crossings).map(c => c.s), zones: [fork, [turn - GATE + 4, turn + GATE - 4]], shared: out ? [fork[1], at.length] : [0, fork[0]], mark: near(avenue(153, out ? -5 : 1.5)) }
  }
  return [make('7734', true), make('7612', true), make('7734', false), make('7612', false)]
}
/** 신호등 색. t는 초 */
export const lightAt = (t: number): Light => { const k = t % (GREEN + AMBER + RED); return k < GREEN ? 'green' : k < GREEN + AMBER ? 'amber' : 'red' }

/** 버스 한 대. s는 앞 범퍼가 있는 자리 */
export interface Bus { track: Track; s: number; v: number; /** 정류장에 선 남은 시간 */ rest: number; /** 다음에 설 정류장 */ next: number; /** 문이 열린 만큼 0~1 */ door: number; braking: boolean; /** 깜빡이: 1 오른쪽, -1 왼쪽 */ turn: number; /** 노선을 한 번 돌고 쉬는 시간 */ away: number }
export interface Person { x: number; z: number }
export function spot(track: Track, s: number): Point { const i = Math.max(0, Math.min(track.at.length - 2, Math.floor(s))), t = s - i, a = track.at[i], b = track.at[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }

/** 버스들의 움직임. 그림과 땅은 모른다 */
export class Traffic {
  readonly buses: Bus[] = []; time = 0
  constructor(readonly tracks: Track[], each: number) {
    tracks.forEach((track, i) => { for (let k = 0; k < each; k++) { const s = track.at.length * (k + .22 + .5 * (i % 2)) / each % track.at.length; this.buses.push(this.enter({ track, s: LONG + 1, v: 0, rest: 0, next: 0, door: 0, braking: false, turn: 0, away: 0 }, Math.max(LONG + 1, s))) } })
  }
  private enter(bus: Bus, s: number) { bus.s = s; bus.v = bus.track.cap[Math.floor(s)] * .8; bus.next = bus.track.stops.findIndex(stop => stop.s > s + 30); if (bus.next < 0) bus.next = bus.track.stops.length; bus.rest = bus.door = bus.away = 0; return bus }
  get light(): Light { return lightAt(this.time) }
  /** person은 땅에 선 사람. 길에 있으면 그 앞에서 선다 */
  step(dt: number, person: Person | null = null) {
    this.time += dt; const { light } = this
    for (const bus of this.buses) {
      const { track } = bus
      if (bus.away > 0) { bus.away -= dt; if (bus.away <= 0) { if (this.buses.some(b => b !== bus && b.track.out === track.out && b.away <= 0 && b.s < 60)) bus.away = 3; else this.enter(bus, LONG + 1) } continue }
      if (bus.s >= track.at.length - 2) { bus.away = 6; continue }
      const want = this.limit(bus, light, person), stop = track.stops[bus.next]
      if (bus.rest > 0) { // 문 열고 닫기까지 끝나야 떠난다
        bus.rest -= dt; bus.v = 0; bus.braking = true; const open = bus.rest > 1.2; bus.door += Math.sign(+open - bus.door) * Math.min(dt / .9, Math.abs(+open - bus.door)); if (bus.rest <= 0) { bus.rest = 0; bus.door = 0; bus.next++ } bus.turn = bus.rest < 1.6 ? -1 : 1; continue
      }
      const before = bus.v; bus.v = want < bus.v ? Math.max(want, bus.v - HARD * dt) : Math.min(want, bus.v + PULL * (1 - .45 * bus.v / FAST) * dt); if (bus.v < .02 && want < .05) bus.v = 0
      bus.braking = bus.v < before - .25 * dt || bus.v === 0; bus.s += bus.v * dt
      if (stop && stop.s - bus.s < .12 && bus.v < .4) { bus.rest = 9 + (bus.next * 7 + track.at.length) % 5; bus.v = 0 }
      bus.turn = stop && stop.s - bus.s < 22 ? 1 : bus.turn === -1 && bus.v < 5 && bus.next && bus.s - track.stops[bus.next - 1].s < 14 ? -1 : this.bend(bus)
    }
  }
  /** 꺾기 전 깜빡이 */
  private bend({ track, s }: Bus) { const a = spot(track, s), b = spot(track, s + 6), c = spot(track, s + 24), d = spot(track, s + 30), e = spot(track, s - 7), f = spot(track, s - 1), way = (p: Point, q: Point, r: Point, t: Point) => (q[0] - p[0]) * (t[1] - r[1]) - (q[1] - p[1]) * (t[0] - r[0]), k = way(a, b, c, d) + way(e, f, a, b); return Math.abs(k) < 13 ? 0 : Math.sign(k) }
  private limit(bus: Bus, light: Light, person: Person | null) {
    const { track, s, v } = bus, to = (d: number, brake = BRAKE) => d <= .02 ? 0 : Math.sqrt(2 * brake * d); let want = track.cap[Math.min(track.cap.length - 1, Math.floor(s) + 1)]
    const stop = track.stops[bus.next]; if (stop) want = Math.min(want, Math.max(stop.s - s > .1 ? .3 : 0, to(stop.s - s)))
    if (light !== 'green') for (const line of track.lights) { const d = line - s; if (d > -.3 && (light === 'red' || v * v < 2 * 2 * d)) want = Math.min(want, to(d - .1)) }
    track.zones.forEach(([a], i) => { if (s < a && a - s < 60 && this.buses.some(b => b !== bus && b.away <= 0 && b.s > b.track.zones[i][0] && b.s - LONG < b.track.zones[i][1])) want = Math.min(want, to(a - s - .5)) })
    for (const b of this.buses) { // 같은 쪽으로 가는 앞차
      if (b === bus || b.away > 0 || b.track.out !== track.out) continue; const same = b.track === track; if (!same && (b.s - LONG > b.track.shared[1] || b.s < b.track.shared[0])) continue
      const ahead = same ? b.s - s : b.s - b.track.mark - (s - track.mark); if (ahead > 0 || ahead === 0 && this.buses.indexOf(b) < this.buses.indexOf(bus)) want = Math.min(want, to(ahead - LONG - 2.6))
    }
    if (person) { const d = this.meet(bus, person); if (d !== null) want = Math.min(want, to(d - 2.2, 1.9)) }
    return want
  }
  /** 사람이 가는 길에 있으면 앞 범퍼에서 거기까지. 횡단보도에서는 건너려는 사람도 기다린다 */
  private meet({ track, s, v }: Bus, { x, z }: Person) {
    const p = spot(track, s), reach = 9 + v * v / 3; if (Math.hypot(p[0] - x, p[1] - z) > reach + 6) return null
    for (let d = 0; d <= reach; d += .5) { const q = spot(track, s + d), n = spot(track, s + d + 1), near = Math.hypot(q[0] - x, q[1] - z), ahead = (x - q[0]) * (n[0] - q[0]) + (z - q[1]) * (n[1] - q[1]); if (ahead < -.3 || ahead > .8) continue; if (near < WIDE / 2 + (track.crossings.some(c => Math.abs(c - s - d) < 3.5) ? 2 : .75)) return d }
    return null
  }
}
