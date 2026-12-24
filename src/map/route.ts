import type { Point } from './campus'
import { edgeDistance, inRing, type MapData } from './geo'

export interface Path { points: Point[]; meters: number; climb: number; minutes: number; profile: [number, number][] }
interface Edge { to: number; meters: number }
/** 찾아갈 곳: 점이나 건물 윤곽 */
export type Target = Point | Point[][]

const SKIP = new Set(['trunk', 'trunk_link', 'motorway', 'motorway_link'])
/** 평지 1분에 75m, 10m 오를 때마다 1분 더. */
const PACE = 75, CLIMB = 10, PIECE = 8
const isPoint = (target: Target): target is Point => typeof target[0] === 'number'

export class Paths {
  readonly nodes: Point[] = []
  private readonly edges: Edge[][] = []
  private readonly level: number[] = []
  constructor(data: MapData, private readonly at: (x: number, z: number) => number) {
    const known = new Map<string, number>()
    const node = (p: Point) => {
      const key = p.join(); let id = known.get(key)
      if (id === undefined) { id = this.nodes.push(p) - 1; this.edges.push([]); this.level.push(at(...p)); known.set(key, id) }
      return id
    }
    for (const road of data.roads) if (!SKIP.has(road.k)) for (let i = 1; i < road.p.length; i++) {
      const a = road.p[i - 1], b = road.p[i], count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / PIECE)); let before = node(a)
      for (let n = 1; n <= count; n++) { const next = node(n === count ? b : [a[0] + (b[0] - a[0]) * n / count, a[1] + (b[1] - a[1]) * n / count]); this.join(before, next); before = next }
    }
    this.bridge(data)
  }
  private join(a: number, b: number) {
    if (a === b) return
    const meters = Math.hypot(this.nodes[a][0] - this.nodes[b][0], this.nodes[a][1] - this.nodes[b][1])
    this.edges[a].push({ to: b, meters }); this.edges[b].push({ to: a, meters })
  }
  /** 지도에서 살짝 끊긴 길을 잇는다. 건물을 가로지르면 잇지 않는다. */
  private bridge(data: MapData) {
    const seen = new Uint8Array(this.nodes.length), groups: number[][] = []
    for (let i = 0; i < this.nodes.length; i++) if (!seen[i]) { const group = [i]; seen[i] = 1; for (const n of group) for (const e of this.edges[n]) if (!seen[e.to]) { seen[e.to] = 1; group.push(e.to) } groups.push(group) }
    groups.sort((a, b) => b.length - a.length); const main = [...groups[0]]
    for (const group of groups.slice(1)) {
      let best = 30, pair: [number, number] | null = null
      for (const a of group) for (const b of main) { const d = Math.hypot(this.nodes[a][0] - this.nodes[b][0], this.nodes[a][1] - this.nodes[b][1]); if (d < best && !this.crosses(this.nodes[a], this.nodes[b], data)) { best = d; pair = [a, b] } }
      if (pair) { this.join(...pair); main.push(...group) }
    }
  }
  private crosses(a: Point, b: Point, data: MapData) { return [.25, .5, .75].some(t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return data.buildings.some(item => inRing(x, z, item.p)) }) }
  private near(target: Target): [number, number][] {
    const gap = (p: Point) => isPoint(target) ? Math.hypot(p[0] - target[0], p[1] - target[1]) : Math.min(...target.map(ring => edgeDistance(...p, ring)))
    const all = this.nodes.map((p, i): [number, number] => [i, gap(p)]).filter(([i]) => this.edges[i].length), least = Math.min(...all.map(item => item[1]))
    return all.filter(item => item[1] <= least + 7)
  }
  find(from: Target, to: Target): Path | null {
    const cost = new Float64Array(this.nodes.length).fill(Infinity), back = new Int32Array(this.nodes.length).fill(-1), done = new Uint8Array(this.nodes.length)
    const ends = new Map(this.near(to)), heap: [number, number][] = []
    const push = (item: [number, number]) => { let i = heap.push(item) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up } }
    const pop = () => {
      const top = heap[0], last = heap.pop()!; if (!heap.length) return top
      heap[0] = last; for (let i = 0; ;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[k][0]) k = c; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k }
      return top
    }
    for (const [i, gap] of this.near(from)) { cost[i] = gap / PACE; push([cost[i], i]) }
    let best = Infinity, end = -1
    while (heap.length) {
      const [value, i] = pop(); if (done[i]) continue
      if (value >= best) break
      done[i] = 1; const last = ends.get(i); if (last !== undefined && value + last / PACE < best) { best = value + last / PACE; end = i }
      for (const e of this.edges[i]) {
        const next = value + e.meters / PACE + Math.max(0, this.level[e.to] - this.level[i]) / CLIMB
        if (next < cost[e.to]) { cost[e.to] = next; back[e.to] = i; push([next, e.to]) }
      }
    }
    if (end < 0) return null
    const ids = [end]; while (back[ids[0]] >= 0) ids.unshift(back[ids[0]])
    const points = ids.map(i => this.nodes[i]); if (isPoint(from)) points.unshift(from); if (isPoint(to)) points.push(to)
    return this.measure(points)
  }
  private measure(points: Point[]) {
    let meters = 0, climb = 0; const profile: [number, number][] = []
    points.forEach((p, i) => { const y = this.at(...p); if (i) { meters += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]); climb += Math.max(0, y - profile[i - 1][1]) } profile.push([meters, y]) })
    return { points, meters, climb, minutes: Math.max(1, Math.round(meters / PACE + climb / CLIMB)), profile }
  }
}
