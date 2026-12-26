import type { Point } from './campus'

/** levels는 점마다의 발 높이. 다리 밑과 위를 가른다 */
export interface Path { points: Point[]; levels: number[]; meters: number; climb: number; minutes: number; profile: [number, number][] }
/** 찾아갈 곳. at은 문 앞, low면 다리나 처마 밑의 아랫바닥(땅에서 그 높이까지의 판은 밟는다), rings는 문까지 못 갈 때 대신 다가갈 건물 */
export interface Target { at: Point; low?: number; rings?: Point[][] }
/** 길찾기가 아는 세상 */
export interface Space {
  box: number[]
  floor: (x: number, z: number, from?: number) => number
  soil: (x: number, z: number) => number
  push: (x: number, z: number, r: number, level: number) => Point
  /** 둘레 r 안에 벽도 나무도 없는지 */
  clear: (x: number, z: number, r: number, level: number) => boolean
  /** 1m 가는 값. 포장길 1, 풀밭은 더 크게. level은 다리나 단 위일 때의 발 높이 */
  cost: (x: number, z: number, level?: number) => number
}

/** 평지 1분에 75m, 10m 오를 때마다 1분 더. */
const PACE = 75, CLIMB = 10
/** 몸 반지름, 한 걸음에 오르내리는 턱, 찾다가 그만둘 칸 수 */
const BODY = .61, LIFT = .46, LIMIT = 260_000, HASTE = 1.25, /** 판 끝에서 떨어질 거리 */ EDGE = .35
const WAYS: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]
interface Cell { x: number; z: number; y: number; open: boolean; roomy: boolean; cost: number }

/** 1m 칸을 실제로 걸어 보며 길을 찾는다. 벽, 난간, 나무, 계단을 걷는 사람과 똑같이 본다. */
export class Paths {
  private readonly cells = new Map<number, Cell>()
  constructor(private readonly space: Space) {}
  /** 자리를 4mm까지 가른다. 뭉뚱그리면 다른 길을 찾다 본 옆자리를 가져와, 살펴보지 않은 모서리를 지난다 */
  private key(x: number, z: number, y: number) { return (Math.round((x - this.space.box[0]) * 256) * 1048576 + Math.round((z - this.space.box[1]) * 256)) * 1024 + Math.round(y * 2) + 256 }
  private cell(x: number, z: number, from: number): Cell {
    const { space } = this, y = space.floor(x, z, from), key = this.key(x, z, y), known = this.cells.get(key); if (known) return known
    const open = space.clear(x, z, BODY, y), bare = y - space.soil(x, z) < .06, roomy = open && space.clear(x, z, 1.1, y)
    const cell = { x, z, y, open, roomy, cost: open ? space.cost(x, z, bare ? undefined : y) + (roomy ? 0 : .35) : 9 }; this.cells.set(key, cell); return cell
  }
  /** 한 칸에서 옆 칸으로. 못 가면 null */
  private stride(a: Cell, x: number, z: number): { to: Cell; cost: number } | null {
    const mx = (a.x + x) / 2, mz = (a.z + z) / 2, my = this.space.floor(mx, mz, a.y); if (Math.abs(my - a.y) > LIFT) return null
    const to = this.cell(x, z, my); if (!to.open || Math.abs(to.y - my) > LIFT || !(a.roomy && to.roomy) && !this.space.clear(mx, mz, BODY, my)) return null
    for (const f of [.15, .3, .7, .85]) if (Math.abs(this.space.floor(a.x + (x - a.x) * f, a.z + (z - a.z) * f, f < .5 ? a.y : to.y) - (f < .5 ? a.y : to.y)) > LIFT) return null // 칸 사이에 낀 얇고 낮은 담
    const d = Math.hypot(x - a.x, z - a.z), rise = to.y - a.y, tilt = Math.abs(rise) / d, bare = to.cost > 1.4 || Math.abs(to.y - this.space.soil(x, z)) < .06
    return { to, cost: d * (a.cost + to.cost) / 2 / PACE + Math.max(0, rise) / CLIMB + (bare && tilt > .3 ? d * (tilt - .3) * 14 / PACE : 0) } // 맨 비탈은 되도록 피한다
  }
  /** 곧장 걸어서 갈 때의 값. shy면 높은 판의 끝에 한 뼘 안으로 붙어 가는 길도 버린다(걷다 어깨가 밀리면 떨어진다) */
  private straight(a: Cell, c: Cell, shy = false) {
    const d = Math.hypot(c.x - a.x, c.z - a.z), n = Math.max(1, Math.ceil(d / .8)); let at = a, sum = 0
    for (let i = 1; i <= n; i++) { const next = this.stride(at, i === n ? c.x : a.x + (c.x - a.x) * i / n, i === n ? c.z : a.z + (c.z - a.z) * i / n); if (!next) return Infinity; sum += next.cost; at = next.to }
    // 담 모서리처럼 한 뼘만 꺼진 곳도 밟지 않게 촘촘히 본다
    for (let i = 1, k = Math.ceil(d / .1), y = a.y; i < k; i++) { const next = this.space.floor(a.x + (c.x - a.x) * i / k, a.z + (c.z - a.z) * i / k, y); if (Math.abs(next - y) > LIFT) return Infinity; y = next; if (shy && i % 2) for (const e of [-EDGE, EDGE]) if (y - this.space.floor(a.x + (c.x - a.x) * i / k - (c.z - a.z) / d * e, a.z + (c.z - a.z) * i / k + (c.x - a.x) / d * e, y) > .6) return Infinity }
    return Math.abs(at.y - c.y) < .1 ? sum : Infinity
  }
  private start({ at: [x, z], low }: Target): Cell {
    const { space } = this, from = low === undefined ? Infinity : space.soil(x, z) + low, [a, b] = space.push(x, z, BODY + .01, space.floor(x, z, from)); return this.cell(a, b, from)
  }
  find(from: Target, to: Target): Path | null {
    if (this.cells.size > 600_000) this.cells.clear()
    const first = this.start(from), last = this.start(to), [x0, z0] = [first.x, first.z], cost = new Map<Cell, number>([[first, 0]]), back = new Map<Cell, Cell>(), done = new Set<Cell>(), heap: [number, Cell][] = []
    const ahead = (c: Cell) => Math.hypot(c.x - last.x, c.z - last.z) / PACE + Math.max(0, last.y - c.y) / CLIMB
    const push = (item: [number, Cell]) => { let i = heap.push(item) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up } }
    const pop = () => {
      const top = heap[0], end = heap.pop()!; if (!heap.length) return top
      heap[0] = end; for (let i = 0; ;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[k][0]) k = c; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k }
      return top
    }
    push([ahead(first), first]); let end: Cell | null = null, close: Cell | null = null, gap = Infinity
    const wall = (c: Cell) => to.rings ? Math.min(...to.rings.map(ring => reach(c.x, c.z, ring))) : Math.hypot(c.x - last.x, c.z - last.z)
    while (heap.length && done.size < LIMIT) {
      const [, c] = pop(); if (done.has(c)) continue
      done.add(c); const d = Math.hypot(c.x - last.x, c.z - last.z)
      if (d < 1.6 && Math.abs(c.y - last.y) < 1 && this.straight(c, last) < Infinity) { end = c; break }
      if (d < gap + 6 && d < 70) { const w = wall(c) + d * .15 + Math.abs(c.y - last.y); if (w < gap) { gap = w; close = c } }
      const base = cost.get(c)!
      for (const [dx, dz] of WAYS) {
        const next = this.stride(c, Math.round(c.x - x0 + dx) + x0, Math.round(c.z - z0 + dz) + z0); if (!next || done.has(next.to)) continue
        const sum = base + next.cost; if (sum < (cost.get(next.to) ?? Infinity) - 1e-9) { cost.set(next.to, sum); back.set(next.to, c); push([sum + ahead(next.to) * HASTE, next.to]) }
      }
    }
    if (!end && !(close && gap < 25)) return null
    const cells = end ? [last, end] : [close!]; for (let c = back.get(cells.at(-1)!); c; c = back.get(c)) cells.push(c)
    return this.measure(this.pull(cells.reverse()))
  }
  /** 칸을 따라 꺾인 길을 팽팽하게 당긴다 */
  private pull(cells: Cell[]) {
    const sums = [0]; for (let i = 1; i < cells.length; i++) { const a = cells[i - 1], c = cells[i], go = this.stride(a, c.x, c.z)?.cost ?? this.straight(a, c); sums.push(sums[i - 1] + (go < Infinity ? go : Math.hypot(c.x - a.x, c.z - a.z) * 4 / PACE)) }
    const out = [cells[0]]
    for (let i = 0; i < cells.length - 1;) { let next = i + 1; for (let j = i + 2, miss = 0; j < cells.length && j < i + 70 && miss < 4; j++) if (this.straight(cells[i], cells[j], true) <= (sums[j] - sums[i]) * 1.07 + 1e-6) { next = j; miss = 0 } else miss++; out.push(cells[next]); i = next }
    return out
  }
  private measure(cells: Cell[]): Path {
    let meters = 0, climb = 0; const profile: [number, number][] = [[0, cells[0].y]]
    for (let i = 1; i < cells.length; i++) { const a = cells[i - 1], c = cells[i], d = Math.hypot(c.x - a.x, c.z - a.z), n = Math.max(1, Math.ceil(d / 4)); let y = a.y; for (let k = 1; k <= n; k++) { const next = k === n ? c.y : this.space.floor(a.x + (c.x - a.x) * k / n, a.z + (c.z - a.z) * k / n, y + 2); climb += Math.max(0, next - y); y = next; profile.push([meters + d * k / n, y]) } meters += d }
    return { points: cells.map((c): Point => [c.x, c.z]), levels: cells.map(c => c.y), meters, climb, minutes: Math.max(1, Math.round(meters / PACE + climb / CLIMB)), profile }
  }
}
/** 윤곽까지 거리. 안이면 0 */
function reach(x: number, z: number, ring: Point[]) {
  let best = Infinity, inside = false
  ring.forEach(([ax, az], i) => { const [cx, cz] = ring[(i + 1) % ring.length], dx = cx - ax, dz = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); if (az > z !== cz > z && x < (cx - ax) * (z - az) / (cz - az) + ax) inside = !inside })
  return inside ? 0 : best
}
