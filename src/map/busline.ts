import { avenue, local } from './avenue'
import type { CampusId, Point } from './campus'
import type { MapData } from './geo'
import type { Crossing } from './street'

/** 학교 둘레를 다니는 시내버스의 길과 움직임(그림은 bus.ts).
 *  노선과 정류장 차례는 2026년 12월 26일 카카오맵 버스 정보. 인문: 거북골로(정문 앞)는 7017·7019·7021·7611·7612·7713·7734·8773과 밤의 N75,
 *  가좌로만 지나는 것은 7018·8774, 증가로만 지나는 것은 272·7738. 자연: 버스 종점은 5001-1A·B, 5600, 5700A·B, 정문 앞은 13, 큰길은 5000·5003A·B와 21.
 *  실제보다 훨씬 자주 온다(사용자 요청). */
export type Look = 'gas' | 'electric' | 'trunk' | 'coach' | 'city' | 'shuttle'
/** 노선 하나: 앞에 뜨는 가는 곳(없으면 번호만), 크기, 밤에만 다니는지 */
export interface Route { line: string; look: Look; heads: [string, string]; size: number; night?: boolean; /** 자료의 정류장 말고 서는 곳 */ halts?: [number, number, string][] }
const route = (line: string, look: Look, out = '', back = '', more: Partial<Route> = {}): Route => ({ line, look, heads: [out, back], size: 1, ...more })
/** 차 치수(m): 길이, 폭, 앞바퀴까지, 바퀴 사이 */
export const LONG = 10.95, WIDE = 2.49, NOSE = 2.65, BASE = 5.3
/** 학교 앞은 어린이 보호구역(30km/h) */
const SLOW = 8, FAST = 10.5, PULL = .95, BRAKE = 1.15, HARD = 6, GRIP = 1.5
/** 빨강을 만나는 차례: 초록, 노랑, 빨강(초) */
const GREEN = 45, AMBER = 3, RED = 21
export type Light = 'green' | 'amber' | 'red'
const FORK: Point = [34.4, 132.6], CROSS: Point = [-460, 566.1], GATE = 26
/** 한 대씩 지나는 갈림길과 종점 마당: 자리와 반지름 */
const KNOTS: Record<CampusId, [number, number, number][]> = { human: [[...FORK, GATE], [...CROSS, 34], [-31, 773, 24], [-563.5, 667.6, 18]], nature: [[83.4, -479, 22], [69.6, -385.5, 23], [81, -304, 18], [130, -283, 16.6], [-350, 231, 13], [-2, -313, 13], [181, -57, 15], [-15, 49, 13], [98, -199, 12], [96, .6, 17]] }

export interface Track {
  route: Route; /** 시내나 서울 쪽으로 가는 길 */ out: boolean
  /** 1m마다 찍은 점. 뒤에서 앞으로 */
  at: Point[]; cap: Float32Array
  /** 앞 범퍼가 서는 자리 */
  stops: { s: number; name: string }[]
  /** 정지선 */
  lights: number[]; /** 신호 횡단보도마다 바로 앞. 건너는 불이 켜질 때 아직 못 지난 버스가 선다 */ guards: number[]; crossings: number[]
  /** 한 대씩 지나는 구간. id는 갈림길 번호 */
  zones: Zone[]
}
interface Zone { id: number; a: number; b: number; /** 그 안의 길 */ line: Point[] }
/** 같은 길을 몇 초마다 한 대씩 번갈아 다니는 노선 묶음 */
export interface Flow { every: number; list: Track[] }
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
const back = (p: Point[]) => [...p].reverse()
/** 차례로 이은 길. 앞 줄의 끝과 다음 줄의 처음을 cut만큼 잘라 둥글게 잇는다 */
const chain = (first: Point[], ...rest: [number, number, Point[]][]) => rest.reduce((line, [tail, head, next]) => join(trim(line, 0, tail), trim(next, head, 0)), trim(first, 0, 0))
const flat = (by: number) => () => by
/** 처음이나 끝 m 동안 차선에서 by만큼 비켜 크게 돌 준비를 한다 */
const swing = (wide: number, head: number, tail: number, m = 45) => (s: number, l: number) => wide - head * Math.max(0, 1 - s / m) - tail * Math.max(0, 1 - (l - s) / m)

/** 다니는 길을 짓는다. 길이 자료에 없으면 빈 목록 */
export function flows(campus: CampusId, data: MapData, crossings: Crossing[]): Flow[] {
  const ground = (p: Point[]) => p.filter((q, i) => !i || gap(q, p[i - 1]) > .5) // 이어 붙인 자리의 같은 점은 하나로
  const paths = campus === 'human' ? human(data, ground) : nature(data, ground)
  const [x0, z0, x1, z1] = data.box, inside = (p: Point) => p[0] > x0 + 3 && p[0] < x1 - 3 && p[1] > z0 + 3 && p[1] < z1 - 3
  const finish = (line: Point[], { look, halts }: Route) => {
    let at = pace(line, 1); for (let pass = 0; pass < 3; pass++) at = at.map((_, i) => { const r = Math.min(3, i, at.length - 1 - i); let x = 0, z = 0; for (let k = -r; k <= r; k++) { x += at[i + k][0]; z += at[i + k][1] } return [x / (2 * r + 1), z / (2 * r + 1)] })
    at = pace(at, 1).filter(inside)
    const side = (q: Point, reach: number) => { let s = -1, best = reach; at.forEach((p, i) => { const d = gap(p, q); if (d < best) { best = d; s = i } }); if (s < 1) return null; const a = at[s - 1], b = at[Math.min(at.length - 1, s + 1)], d = gap(a, b) || 1; return { s, right: ((q[1] - a[1]) * (b[0] - a[0]) - (q[0] - a[0]) * (b[1] - a[1])) / d } }
    const stops = (halts ?? data.marks.bus).flatMap(([x, z, name]) => { const hit = side([x, z], 12); return hit && hit.right > .5 && hit.s > 25 && hit.s < at.length - 12 ? [{ s: hit.s + 4, name }] : [] }).sort((a, b) => a.s - b.s).filter((stop, i, all) => !i || stop.s - all[i - 1].s > 40)
    const zones = KNOTS[campus].flatMap(([x, z, r], id) => { const out: Zone[] = []; let a = -1; at.forEach((p, i) => { const on = gap(p, [x, z]) < r; if (on && a < 0) a = i; if (a >= 0 && (!on || i === at.length - 1)) { out.push({ id, a, b: i, line: at.slice(a, i + 1) }); a = -1 } }); return out }).sort((a, b) => a.a - b.a)
    const over = (list: Crossing[]) => list.flatMap(c => { const hit = side([c.x, c.z], c.w / 2 + 1); return hit ? [{ s: hit.s, c }] : [] }).sort((a, b) => a.s - b.s), fork = campus === 'human' ? zones.find(z => z.id === 0) : undefined
    const guards = over(crossings.filter(c => c.signal)).map(({ s, c }) => s - c.depth / 2 - (c.drawn ? 3.9 : 2.4)), lights = guards.map(s => fork && s >= fork.a + 12 && s <= fork.b ? fork.a - .6 : s).filter((s, i, all) => !i || s - all[i - 1] > 45) /* 정문 앞 두 신호는 하나로 바뀐다. 삼거리를 지나서 만나는 횡단보도는 삼거리에 들기 전에 선다 */
    const cap = new Float32Array(at.length); at.forEach((p, i) => { const a = at[Math.max(0, i - 5)], b = at[Math.min(at.length - 1, i + 5)], t1 = Math.atan2(p[1] - a[1], p[0] - a[0]), t2 = Math.atan2(b[1] - p[1], b[0] - p[0]), bend = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))) / 5, [s, o] = local(p); cap[i] = Math.min(campus === 'human' && s > -40 && s < 420 && Math.abs(o) < 9 || look === 'shuttle' ? SLOW : FAST, Math.sqrt(GRIP / Math.max(1e-4, bend))) })
    for (let i = at.length - 2; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[i + 1] ** 2 + 2 * .8)) // 굽이에 닿기 전에 미리 늦춘다
    return { at, cap, stops, lights, guards, crossings: over(crossings).map(c => c.s), zones }
  }
  return paths.map(({ every, list }) => { const made = new Map<Point[], ReturnType<typeof finish>>(); return { every, list: list.map(([route, out, line]) => { if (!made.has(line)) made.set(line, finish(line, route)); return { route, out, ...made.get(line)! } }) } })
}
type Plan = { every: number; list: [Route, boolean, Point[]][] }[]

function human(data: MapData, ground: (p: Point[]) => Point[]): Plan {
  const north = [road(data, FORK, [-209.2, -175.9]), road(data, [-209.2, -175.9], [-239.7, -214.8]), road(data, [-239.7, -214.8], [-259, -239.4])], east = road(data, FORK, [227.8, 380.5]), upper = road(data, avenue(283.6, -.8), FORK, 'tertiary')
  const long = data.roads.filter(r => r.k === 'tertiary').map(r => r.p).find(p => p.some(q => gap(q, CROSS) < 1)), ring = road(data, [-774.6, 414.1], [-35.3, 774.9]), tail = [road(data, [-35.3, 774.9], [-23.5, 790.2]), road(data, [-23.5, 790.2], [10.9, 840.3])], west = road(data, [-774.6, 414.1], [-853.1, 361.8]), river = [road(data, [228.8, 597.1], [-26.7, 768.8]), road(data, [-26.7, 768.8], [-35.3, 774.9])], bank = road(data, [-35.3, 774.9], [-93.1, 823.8])
  if ([...north, east, upper, ring, ...tail, west, ...river, bank].some(p => p.length < 2) || !long) return []
  // 삼거리에서 N 북쪽, E 동쪽. 사거리에서 D 백련시장 쪽, S 남가좌 쪽, W 연가초 쪽
  const k = long.findIndex(q => gap(q, CROSS) < 1), c = ring.findIndex(q => gap(q, CROSS) < 1), N = ground(north.flat()), E = ground(east), D0 = ground(ring.slice(c)), D = ground([...D0, ...tail.flat()]), S = ground(back(long.slice(0, k + 1))), W = ground([...back(ring.slice(0, c + 1)), ...west]), low = ground(long.slice(k)), lower = back(low), H = ground(river.flat())
  const street = (out: boolean): Point[] => Array.from({ length: 132 }, (_, i) => { const s = out ? 272 - i * 2 : 10 + i * 2; return avenue(s, (out ? WEST : EAST)(s)) })
  const wide = 4.35, near = 2.5
  /** 삼거리에서 사거리 앞까지 */
  const down = (from: 'N' | 'E') => { const right = from === 'N'; return chain(lane(back(from === 'N' ? N : E), swing(wide, 0, right ? 2 : 2.4)), [right ? 11 : 20, right ? 11 : 20, lane(back(ground(upper)), swing(2.4, right ? 1 : 0, 0))], [16, 0, street(true)]) }
  const up = (to: 'N' | 'E', line: Point[]) => { const right = to === 'E'; return chain(line, [16, 0, street(false)], [0, 16, lane(ground(upper), swing(2.4, 0, right ? 1 : 0))], [right ? 11 : 17, right ? 11 : 19, lane(to === 'N' ? N : E, swing(wide, right ? 2 : 0, 0))]) }
  /** 사거리를 빠져나가는 길. 앞의 볼록한 데는 정류장으로 붙는 자리 */
  const leave = (from: 'N' | 'E', to: 'D' | 'S' | 'W') => { const bay = lane(lower, (s, l) => 2.3 + 2.8 * Math.sin(Math.PI * Math.min(1, s / Math.max(1, l * .75))) ** 2 - (to === 'W' ? 1.6 * Math.max(0, 1 - (l - s) / 30) : 0)), [cut, head, line] = { D: [20, 21, lane(D, flat(wide))], S: [9, 9, lane(S, flat(near))], W: [13, 13, lane(W, swing(wide, 1.6, 0))] }[to] as [number, number, Point[]]; return chain(down(from), [0, 16, bay], [cut, head, line]) }
  const enter = (to: 'N' | 'E', from: 'D' | 'S' | 'W' | 'H') => {
    const along = lane(back(D), swing(wide, 0, 4.4, 55)), river = () => chain(lane(H, swing(1.8, 0, 1)), [13, 13, lane(back(D0), swing(wide, 1.6, 4.4, 55))])
    const [line, cut, head, tight] = { D: [along, 17, 17, 2.4], H: [from === 'H' ? river() : along, 17, 17, 2.4], S: [lane(back(S), flat(near)), 9, 9, 0], W: [lane(back(W), flat(wide)), 15, 15, 0] }[from] as [Point[], number, number, number]
    return up(to, chain(line, [cut, head, lane(low, s => near - tight * Math.max(0, 1 - s / 38))]))
  }
  // 272는 남가좌동을 한 바퀴 도는 길: 골목에서 올라와 사거리에서 오른쪽, 홍남교에서 다시 오른쪽
  const hill = way(data, [[-430.5, 842.7], [-443, 818.6], [-457.6, 794.6], [-507.8, 718.1], [-562.9, 668]]), bend = S.reduce((best, p, i) => gap(p, [-562.9, 668]) < gap(S[best], [-562.9, 668]) ? i : best, 0)
  const loop = hill.length > 1 ? chain(lane(hill, swing(1.1, 0, 1.6, 25)), [11, 11, lane(back(S.slice(0, bend + 1)), swing(near, .8, 1.2))], [13, 13, lane(D0, swing(wide, 1.6, 1.8))], [13, 13, lane(ground(bank), swing(2.4, .9, 0))]) : null
  const R = {
    a: route('7734', 'gas', '홍대입구', '진관차고지'), b: route('7612', 'electric'), c: route('7021', 'gas', '을지로입구', '은평차고지'), d: route('7713', 'electric'), e: route('7017', 'gas', '롯데백화점', '은평차고지'), f: route('7611', 'electric'), g: route('7019', 'gas', '서소문', '은평차고지'), h: route('8773', 'gas', '홍대입구역', '구산동'),
    n: route('N75', 'trunk', '', '', { night: true }), i: route('7018', 'gas', '서린동'), j: route('8774', 'gas', '서대문구청', '구산동'), k: route('7738', 'electric'), l: route('272', 'trunk')
  }
  const nd = leave('N', 'D'), ed = leave('E', 'D'), ns = leave('N', 'S'), es = leave('E', 'S'), nw = leave('N', 'W'), dn = enter('N', 'D'), de = enter('E', 'D'), sn = enter('N', 'S'), se = enter('E', 'S'), wn = enter('N', 'W'), hn = enter('N', 'H')
  const ne = chain(lane(back(N), flat(wide)), [5, 5, lane(E, flat(wide))]), en = chain(lane(back(E), flat(wide)), [5, 5, lane(N, flat(wide))]), wd = chain(lane(back(W), flat(wide)), [6, 6, lane(D, flat(wide))]), dw = chain(lane(back(D), flat(wide)), [6, 6, lane(W, flat(wide))])
  return [
    { every: 24, list: [[R.a, true, nd], [R.b, true, ed], [R.c, true, nd], [R.d, true, es], [R.g, true, nw], [R.a, true, nd], [R.b, true, ed], [R.e, true, nd], [R.f, true, ns], [R.h, true, nd], [R.n, true, ns]] },
    { every: 24, list: [[R.b, false, de], [R.a, false, dn], [R.f, false, sn], [R.c, false, hn], [R.g, false, wn], [R.b, false, de], [R.a, false, dn], [R.d, false, se], [R.e, false, hn], [R.h, false, dn], [R.n, false, sn]] },
    { every: 75, list: [[R.i, true, ne], [R.j, true, ne]] }, { every: 80, list: [[R.i, false, en], [R.j, false, en]] },
    { every: 85, list: [[R.k, true, wd]] }, { every: 90, list: [[R.k, false, dw]] }, ...loop ? [{ every: 100, list: [[R.l, true, loop] as [Route, boolean, Point[]]] }] : []
  ]
}
/** 자료의 길을 따라 들른 자리들을 차례로 잇는다. 끊기면 빈 줄 */
function way(data: MapData, through: Point[]): Point[] {
  const out: Point[] = []
  for (let i = 1; i < through.length; i++) {
    const [a, b] = [through[i - 1], through[i]]; let best: Point[] = [], miss = 6
    for (const r of data.roads) { const p = r.p.findIndex(q => gap(q, a) < 3), q = r.p.findIndex(q => gap(q, b) < 3); if (p < 0 || q < 0 || p === q) continue; const d = gap(r.p[p], a) + gap(r.p[q], b); if (d < miss) { miss = d; best = p < q ? r.p.slice(p, q + 1) : back(r.p.slice(q, p + 1)) } }
    if (!best.length) return []; out.push(...best)
  }
  return out.filter((q, i) => !i || gap(q, out[i - 1]) > .5)
}

/** 자연캠: 큰길, 정문 앞 로터리, 정문 안 버스 종점. 로터리와 종점 마당 안의 자리는 우리 땅 그림에서 쟀다 */
function nature(data: MapData, ground: (p: Point[]) => Point[]): Plan {
  const T: Point = [83.4, -479], top = road(data, T, [51.8, -619.7]), far = road(data, T, [644.5, -539.7]), mid = road(data, T, [70.9, -397]), hill = road(data, [47.8, -369.5], [-634.1, -336.4], 'tertiary'); if ([top, far, mid, hill].some(p => p.length < 2)) return []
  const wide = 4.35, N = ground(top), E = ground(far), M = ground(mid), W = ground(hill)
  // 큰길에서 로터리 앞까지, 로터리 앞에서 큰길로
  const inN = chain(lane(back(N), flat(wide)), [6, 6, lane(M, swing(3.6, 0, 1.2, 30))]), inE = chain(lane(back(E), flat(wide)), [15, 15, lane(M, swing(3.6, 0, 1.2, 30))]), outN = (p: Point[]) => chain(p, [6, 6, lane(N, flat(wide))]), outE = (p: Point[]) => chain(p, [13, 13, lane(E, swing(wide, 1.6, 0))])
  // 로터리 서쪽을 돌아 정문 왼쪽 문, 오른쪽으로 들어 정류장, 마당을 돌아 나와 다시 정문
  const goIn: Point[] = [[64.4, -394], [62.6, -386], [64.4, -377.4], [67, -366], [69.4, -346], [71.4, -331], [72.4, -323], [73.6, -315], [78.6, -305.4], [88, -302.2], [100, -301.6], [122, -301.6]], yard: Point[] = [[126, -301.6], [131.4, -299.2], [132.2, -293.4], [128, -287.6], [123.4, -281.6], [125.6, -275], [132, -272.6], [137.6, -276.4], [139.6, -284], [139.6, -292.6], [137, -300.4], [130.6, -305.6], [122, -306.6]], goOut: Point[] = [[100, -306.6], [91.6, -307.2], [86.6, -311.4], [83.7, -317.2], [82.3, -324], [80.9, -334], [79, -346], [76.9, -360], [76.2, -374], [76.8, -387], [77.4, -400]]
  const round = [...goIn, ...yard, ...goOut], inner = (p: Point[]) => curve(p), exit = lane(back(M), flat(3.6))
  const visit = (from: Point[], to: (p: Point[]) => Point[]) => to(chain(from, [9, 0, inner(round)], [0, 20, exit]))
  const past = chain(lane(back(E), flat(wide)), [13, 13, lane(N, swing(wide, 0, 0))]), pastBack = chain(lane(back(N), flat(wide)), [15, 15, lane(E, flat(wide))])
  /** 명원 앞에서는 찻길이 자료보다 북쪽으로 비켜 있고 남쪽에 화단이 있다 */
  const aside = (p: Point[], by: number) => p.map(([x, z]): Point => [x, z - by * Math.max(0, Math.min(1, (70 - Math.abs(x + 308)) / 32))])
  // 13번: 로터리에서 서쪽 길로 나갔다가, 돌아올 때는 로터리를 반 바퀴 돈다
  const west = chain(inN, [9, 0, curve([[64.4, -394], [59.8, -384.6], [52, -375.4]])], [0, 12, aside(lane(W, flat(2.4)), .7)]), home = outN(chain(aside(lane(back(W), flat(2.5)), 2.8), [4, 0, curve([[52.8, -367.6], [59.6, -374.8], [68, -377.2], [75.4, -381], [77.2, -390], [77.6, -400]])], [0, 20, exit]))
  const seoul = visit(inN, outN), river = visit(inE, outE)
  const coach = (line: string, a = '', b = '') => route(line, 'coach', a, b)
  return [
    { every: 75, list: [[coach('5001-1A', '신논현역'), true, seoul], [coach('5001-1B', '신논현역'), true, seoul]] }, { every: 60, list: [[coach('5700A', '강변역'), true, river], [coach('5600', '강변역'), true, river], [coach('5700B', '강변역'), true, river]] },
    { every: 45, list: [[coach('5000', '서울역'), true, past], [coach('5003A', '신논현역'), true, past], [route('21', 'city', '', '', { size: .82 }), true, past], [coach('5003B', '신논현역'), true, past]] }, { every: 45, list: [[coach('5003A'), false, pastBack], [coach('5000'), false, pastBack], [coach('5003B'), false, pastBack], [route('21', 'city', '', '', { size: .82 }), false, pastBack]] },
    { every: 100, list: [[route('셔틀버스', 'shuttle', '', '', { size: .76, halts: HALTS }), true, outN(chain(inN, [9, 0, curve(CAMPUS())], [0, 20, exit]))]] },
    { every: 110, list: [[route('13', 'city'), false, west]] }, { every: 110, list: [[route('13', 'city'), true, home]] }
  ]
}
/** 학교 셔틀버스가 서는 곳. 차례는 학교 누리집의 진입로 셔틀: 명진당, 제3공학관, 함박관, 창조관, 채플관 앞 버스관리사무소 */
const HALTS: [number, number, string][] = [[67, -346, '정문'], [138.6, -32.2, '명진당'], [-318, 229.5, '제3공학관'], [132.4, -17.8, '함박관'], [167, -108.3, '창조예술관'], [14, -315.6, '채플관']]
/** 셔틀버스가 캠퍼스를 도는 길. 찻길 자리는 우리 땅 그림에서 쟀고, 어디서 차를 돌리는지는 어림(제3공학관 주차장 어귀, 채플관 앞) */
function CAMPUS(): Point[] {
  const west: Point[] = curve([[-20.4, 66], [-22.5, 80.0], [-22.7, 100.0], [-23.6, 115.1], [-28.5, 128.8], [-35.8, 141.6], [-45.3, 152.5], [-59.4, 160.7], [-77.4, 167.5], [-99.4, 174.2], [-109.5, 177.1], [-119.5, 180.1], [-134.3, 184.5], [-149.3, 188.3], [-164.5, 190.5], [-179.5, 192.9], [-192.4, 195.4], [-206.5, 197.9], [-219.7, 200.4], [-234.8, 203.7], [-246.9, 207.2], [-258.3, 210.8], [-278.2, 218.4], [-300.0, 225.0], [-318.0, 226.7]])
  const hall: Point[] = [[104, -4.8], [93, 2.3], [82, 9.2], [66, 18.6], [50, 27.2], [27, 37], [6, 44.4]], aisle = (s: number) => 1 + .7 * Math.max(0, Math.min(1, (s - 26) / 38)), aisleBack = (s: number, l: number) => aisle(l - s) /* 함박관 앞 주차장 사이는 좁아 한 대씩 지난다 */, tight = (s: number, l: number) => 1.6 + .5 * Math.min(1, Math.min(s, l) / 150)
  return [
    [64.4, -394], [62.6, -386], [64.4, -377.4], [67, -366], [69.4, -346], [71.4, -331], [72.4, -322], [74, -312], [76.8, -301], [79.2, -290], [84.8, -253], [89.6, -220], [92.8, -205], [99.8, -192], [111.1, -177.9], [122.1, -161.7], [143.8, -130.4], [165.4, -95.2], [177.6, -75.9], [182.4, -67], [183.3, -59.5], [179.2, -52.6], [168.3, -45.9], [145.1, -32.4], [123.4, -18.4], [113.6, -11.8],
    ...lane(hall, aisle), [-6, 47.6], [-13.5, 50.6], [-18.6, 56.2], ...lane(west, tight),
    [-328, 225.4], [-338, 224.3], [-345.5, 223.4], [-350, 224], [-354, 226.6], [-356.6, 230.2], [-358.5, 234.3], [-358.7, 236.6], [-358.0, 238.8], [-356.5, 240.6], [-354.5, 241.8], [-352.1, 242.1], [-349.9, 241.5], [-348.0, 240.2], [-346.7, 238.2], [-346.3, 235.9], [-346.2, 233.2], [-346, 231.1], [-343.8, 229], [-340, 228.1], [-336, 227.9], [-329, 228.2], ...lane(back(west), tight),
    [-15.8, 57.4], [-12, 53], [-6, 49.4], ...lane(back(hall), aisleBack), [113.8, -9.8], [125, -16.4], [146.8, -29.5], [168, -42], [180, -48.6], [188, -55.4], [189.4, -62.5], [184.2, -72],
    [170.8, -97.4], [148.8, -133.4], [125.6, -164.6], [109, -188], [101.8, -201], [99.2, -218], [94.4, -253], [88.6, -289], [86.4, -301], [82.4, -307.4], [75, -311.6], [66, -312.4], [58.5, -308.8], [50, -304.2], [42, -303.2], [34, -304.5], [25.5, -309.4], [18, -311.7], [13, -312.5], [8.6, -313.2], [4.2, -315], [0.4, -318.5], [-1.7, -319.9], [-4.1, -320.4], [-6.6, -320.0], [-8.7, -318.7], [-10.2, -316.7], [-10.9, -314.3], [-10.6, -311.8], [-9.4, -309.6], [-7.5, -308.0], [-5.1, -307.2], [-2.6, -307.4], [2, -309.4], [7.5, -311.6], [13, -312.4], [19, -311.2], [25, -307], [31, -303.4], [42, -300.8], [50, -301], [56, -304.2], [62, -308], [67, -309.2], [73, -308.8], [79, -310.8], [82.8, -317], [82.3, -324], [80.9, -334], [79, -346], [76.9, -360], [76.2, -374], [76.8, -387], [77.4, -400],
  ]
}
/** 정문 차단기: 기둥 자리. 막대는 동쪽으로 뻗고 버스가 오면 bus.ts가 올린다 */
export const ARMS: Point[] = [[69, -320], [69, -322.2], [80.4, -324]]
/** 점들을 지나는 부드러운 줄 */
function curve(p: Point[]): Point[] {
  const out: Point[] = []; for (let i = 1; i < p.length; i++) { const a = p[Math.max(0, i - 2)], b = p[i - 1], c = p[i], d = p[Math.min(p.length - 1, i + 1)], n = Math.max(2, Math.round(gap(b, c))); for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)) as Point) } }
  return [...out, p.at(-1)!]
}

/** 신호등 색. t는 초 */
export const lightAt = (t: number): Light => { const k = t % (GREEN + AMBER + RED); return k < GREEN ? 'green' : k < GREEN + AMBER ? 'amber' : 'red' }
/** 한 차례 안의 모든 불. 큰길이 빨강인 동안 횡단보도가 한꺼번에 열리고(정문 앞 셋), 그다음 정문에서 나오는 차가 간다.
 *  CLEAR는 정지선을 막 지난 버스가 두 번째 횡단보도까지 빠져나갈 시간 */
export interface Phase { road: Light; gate: Light; walk: boolean; /** 깜빡이느라 꺼진 때 */ dark: boolean; /** 건널 수 있는 남은 초. 0이면 안 보임 */ left: number; /** 곧 켜지거나 켜져 있어 차가 횡단보도에 들면 안 되는 때 */ shut: boolean }
const CLEAR = 5, WALK = 10, STEADY = 3, EXIT = 3
export function phaseAt(t: number): Phase {
  const road = lightAt(t), k = t % (GREEN + AMBER + RED) - GREEN - AMBER - CLEAR, walk = k >= 0 && k < WALK, out = k - WALK - 1
  return { road, gate: out >= 0 && out < EXIT ? 'green' : out >= EXIT && out < EXIT + 1.5 ? 'amber' : 'red', walk, dark: walk && k >= STEADY && k % 1 >= .5, left: walk && k >= STEADY ? Math.ceil(WALK - k) : 0, shut: k >= -3 && k < WALK }
}
/** 버스 한 대. s는 앞 범퍼가 있는 자리 */
export interface Bus { track: Track; s: number; v: number; /** 정류장에 선 남은 시간 */ rest: number; /** 다음에 설 정류장 */ next: number; /** 문이 열린 만큼 0~1 */ door: number; braking: boolean; /** 깜빡이: 1 오른쪽, -1 왼쪽 */ turn: number; /** 0이면 길에 있음, 1이면 쉬는 차 */ away: number; /** 갈림길 앞에서 기다린 시간과 그 갈림길 */ wait: number; zone: Zone | null }
interface Hold { bus: Bus; zone: Zone }
export interface Person { x: number; z: number }
export function spot(track: Track, s: number): Point { const i = Math.max(0, Math.min(track.at.length - 2, Math.floor(s))), t = s - i, a = track.at[i], b = track.at[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }

/** 캠퍼스마다 굴리는 대수. 가벼운 모드에서는 반만, 뜸하게 */
export const FLEET: Record<CampusId, [number, number]> = { human: [28, 14], nature: [19, 10] }, THIN = 2

/** 버스들의 움직임. 그림과 땅은 모른다. 차는 정해진 대수를 돌려 쓰고, 묶음마다 때가 되면 쉬는 차가 다음 노선을 맡아 들어온다 */
export class Traffic {
  readonly buses: Bus[] = []; time = 0; night = false
  private readonly due: number[]; private readonly turn: number[]
  /** slow는 오는 간격을 몇 배로 늘릴지 */
  constructor(readonly flows: Flow[], count: number, private readonly slow = 1) {
    this.due = flows.map((f, i) => f.every * slow * (i * .382 % 1)); this.turn = flows.map(() => 0)
    if (flows.length) for (let i = 0; i < count; i++) this.buses.push({ track: flows[0].list[0], s: 0, v: 0, rest: 0, next: 0, door: 0, braking: false, turn: 0, away: 1, wait: 0, zone: null })
  }
  /** 처음부터 길에 버스가 있게 미리 돌려 둔다 */
  warm(seconds: number) { for (let t = 0; t < seconds; t += .2) this.step(.2) }
  /** 쉬는 차를 길에 세운다. 자리가 없으면 false */
  enter(track: Track, s = LONG * track.route.size + 1) {
    const bus = this.buses.find(b => b.away), p = spot(track, s); if (!bus || this.buses.some(b => !b.away && b !== bus && gap(spot(b.track, b.s - 5), p) < 34)) return false
    bus.track = track; bus.s = s; bus.v = track.cap[Math.floor(s)] * .8; bus.next = track.stops.findIndex(stop => stop.s > s + 30); if (bus.next < 0) bus.next = track.stops.length; bus.rest = bus.door = bus.away = bus.turn = bus.wait = 0; bus.zone = null; bus.braking = false; return true
  }
  get light(): Light { return lightAt(this.time) }
  get phase(): Phase { return phaseAt(this.time) }
  /** person은 땅에 선 사람. 길에 있으면 그 앞에서 선다 */
  step(dt: number, person: Person | null = null) {
    this.time += dt; const { light } = this
    this.flows.forEach(({ every, list }, i) => {
      if (this.time < this.due[i]) return; let k = this.turn[i]; for (let n = 0; n < list.length && list[k % list.length].route.night && !this.night; n++) k++
      if (this.enter(list[k % list.length])) { this.turn[i] = k + 1; this.due[i] = Math.max(this.due[i] + every * this.slow, this.time + every * this.slow * .5) } else this.due[i] = this.time + 2
    })
    this.held.forEach((list, id) => { if (list.some(h => this.past(h))) this.held.set(id, list.filter(h => !this.past(h))) })
    for (const bus of this.buses) {
      if (bus.away) continue; const { track } = bus; if (bus.s >= track.at.length - 2) { bus.away = 1; continue }
      const want = this.limit(bus, light, person, dt), stop = track.stops[bus.next]
      if (bus.rest > 0) { // 문 열고 닫기까지 끝나야 떠난다
        bus.rest -= dt; bus.v = 0; bus.braking = true; const open = bus.rest > 1.2; bus.door += Math.sign(+open - bus.door) * Math.min(dt / .9, Math.abs(+open - bus.door)); if (bus.rest <= 0) { bus.rest = 0; bus.door = 0; bus.next++ } bus.turn = bus.rest < 1.6 ? -1 : 1; continue
      }
      const before = bus.v; bus.v = want < bus.v ? Math.max(want, bus.v - HARD * dt) : Math.min(want, bus.v + PULL * (1 - .45 * bus.v / FAST) * dt); if (bus.v < .02 && want < .05) bus.v = 0
      bus.braking = bus.v < before - .25 * dt || bus.v === 0; bus.s += bus.v * dt
      if (stop && stop.s - bus.s < .12 && bus.v < .4) { bus.rest = 6 + (bus.next * 7 + track.at.length) % 4; bus.v = 0 }
      bus.turn = stop && stop.s - bus.s < 22 ? 1 : bus.turn === -1 && bus.v < 5 && bus.next && bus.s - track.stops[bus.next - 1].s < 14 ? -1 : this.bend(bus)
    }
  }
  /** 갈림길을 다 빠져나갔는지 */
  private past({ bus: b, zone: z }: Hold) { return Boolean(b.away) || !b.track.zones.includes(z) || b.s < z.a - 45 || b.s - LONG > z.b }
  /** 꺾기 전 깜빡이 */
  private bend({ track, s }: Bus) { const a = spot(track, s), b = spot(track, s + 6), c = spot(track, s + 24), d = spot(track, s + 30), e = spot(track, s - 7), f = spot(track, s - 1), way = (p: Point, q: Point, r: Point, t: Point) => (q[0] - p[0]) * (t[1] - r[1]) - (q[1] - p[1]) * (t[0] - r[0]), k = way(a, b, c, d) + way(e, f, a, b); return Math.abs(k) < 13 ? 0 : Math.sign(k) }
  private limit(bus: Bus, light: Light, person: Person | null, dt: number) {
    const { track, s, v } = bus, to = (d: number, brake = BRAKE) => d <= .02 ? 0 : Math.sqrt(2 * brake * d); let want = track.cap[Math.min(track.cap.length - 1, Math.floor(s) + 1)]
    const stop = track.stops[bus.next]; if (stop) want = Math.min(want, Math.max(stop.s - s > .1 ? .3 : 0, to(stop.s - s)))
    if (light !== 'green') for (const line of track.lights) { const d = line - s; if (d > -.3 && (light === 'red' || v * v < 2 * 2 * d)) want = Math.min(want, to(d - .1)) }
    if (light === 'red' && this.phase.shut) for (const line of track.guards) { const d = line - s; if (d > -.3 && v * v < 2 * 3 * Math.max(.1, d)) want = Math.min(want, to(d - .1)) }
    let blocked: Zone | null = null
    for (const z of track.zones) { // 갈림길은 길이 겹치는 버스끼리 차례로 지난다. 먼저 온 차가 맡아 둔다
      const d = z.a - s; if (d > 40 || s - LONG > z.b) continue; const held = this.held.get(z.id) ?? []; if (held.some(h => h.bus === bus && h.zone === z)) continue
      if (d <= 0 || d < v * v / 2 / BRAKE + 4 && !bus.rest && !(stop && stop.s < z.a - .5) && !held.some(h => h.bus !== bus && this.crosses(z, h.zone)) && !this.buses.some(b => !b.away && b !== bus && b.zone && b.zone.id === z.id && b.wait > Math.max(6, bus.wait) && this.crosses(z, b.zone))) this.held.set(z.id, [...held, { bus, zone: z }]); else { want = Math.min(want, to(d - .5)); if (d < 3 && v < .1 && !bus.rest) blocked = z }
    }
    if (blocked !== bus.zone) { bus.zone = blocked; bus.wait = 0 } else if (blocked) bus.wait += dt
    const here = spot(track, s), one = spot(track, s + 1)
    for (const b of this.buses) { // 가는 길 위, 같은 쪽으로 가는 앞차
      if (b === bus || b.away) continue; const long = LONG * b.track.route.size, rear = spot(b.track, b.s - long); if (gap(rear, here) > 46 && gap(spot(b.track, b.s), here) > 46) continue
      const [fx, fz] = spot(b.track, b.s - long + 1), ux = fx - rear[0], uz = fz - rear[1]
      if (b.track === track || b.track.at === track.at) { if (b.s > s) want = Math.min(want, to(b.s - long - s - 2.6)); continue }
      if ((rear[0] - here[0]) * (one[0] - here[0]) + (rear[1] - here[1]) * (one[1] - here[1]) < -3 && b.s - long > 0) continue
      let best = 2.2, ahead = -1; for (let d = 0; d < 46; d += 1.5) { const q = spot(track, s + d), m = gap(q, rear); if (m > 5) { d += Math.floor((m - 5) / 1.5) * 1.5; continue } /* 1m에 1m보다 더 다가갈 수는 없다 */ if (m < best) { const n = spot(track, s + d + 1); if ((n[0] - q[0]) * ux + (n[1] - q[1]) * uz > .4) { best = m; ahead = d } } }
      if (ahead >= 0) want = Math.min(want, to(ahead - 3.4))
    }
    if (person) { const d = this.meet(bus, person); if (d !== null) want = Math.min(want, to(d - 2.2, 1.9)) }
    return want
  }
  private readonly held = new Map<number, Hold[]>(); private readonly pairs = new Map<Zone, Map<Zone, boolean>>()
  /** 갈림길에서 두 길이 겹치는지. 같은 데로 들어와 앞뒤로 가는 사이는 아니다 */
  private crosses(a: Zone, b: Zone) {
    if (a === b) return false; const row = this.pairs.get(a) ?? new Map<Zone, boolean>(), known = row.get(b); this.pairs.set(a, row); if (known !== undefined) return known
    const hit = gap(a.line[0], b.line[0]) > 2.5 && a.line.some(m => b.line.some(n => gap(m, n) < WIDE + 1.1)); row.set(b, hit); return hit
  }
  /** 사람이 가는 길에 있으면 앞 범퍼에서 거기까지. 횡단보도에서는 건너려는 사람도 기다린다 */
  private meet({ track, s, v }: Bus, { x, z }: Person) {
    const p = spot(track, s), reach = 9 + v * v / 3; if (Math.hypot(p[0] - x, p[1] - z) > reach + 6) return null
    for (let d = 0; d <= reach; d += .5) { const q = spot(track, s + d), n = spot(track, s + d + 1), near = Math.hypot(q[0] - x, q[1] - z), ahead = (x - q[0]) * (n[0] - q[0]) + (z - q[1]) * (n[1] - q[1]); if (ahead < -.3 || ahead > .8) continue; if (near < WIDE / 2 + (track.crossings.some(c => Math.abs(c - s - d) < 3.5) ? 2 : .75)) return d }
    return null
  }
}
