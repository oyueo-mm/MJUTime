import type { CampusId, Point } from './campus'

export interface MapData {
  origin: number[]; box: number[]; site: Point[]
  terrain: { size: number; heights: number[] }
  buildings: { id: string; p: Point[]; h?: number }[]
  roads: { k: string; p: Point[] }[]
  areas: { k: string; s?: string; p: Point[] }[]
}
export async function loadMap(campus: CampusId): Promise<MapData> {
  const file = campus === 'human' ? await import('./data/human.json') : await import('./data/nature.json')
  return file.default as unknown as MapData
}
export function inRing(x: number, z: number, ring: Point[]) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j]
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) result = !result
  }
  return result
}
export function edgeDistance(x: number, z: number, ring: Point[]) {
  let best = Infinity
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best
}
export const middle = (ring: Point[]): Point => [ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length]
export function area(ring: Point[]) {
  return ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z }, 0) / 2
}
export function clip(ring: Point[], axis: 0 | 1, bound: number, greater: boolean): Point[] {
  const out: Point[] = [], inside = (p: Point) => greater ? p[axis] >= bound : p[axis] <= bound
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    if (inside(a)) out.push(a)
    if (inside(a) !== inside(b)) { const t = (bound - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
  })
  return out
}

interface Pad { ring: Point[]; y: number; blend: number; box: number[] }
/** 10m 고도 격자를 4m 격자로 풀고, 운동장·주차장·연못은 평평하게 고른다. */
export class Ground {
  readonly step = 4
  readonly cols: number
  readonly heights: Float32Array
  private readonly min: Point
  private readonly dem: Float32Array
  constructor(private readonly data: MapData) {
    const { size, heights } = data.terrain
    this.dem = new Float32Array(heights.length)
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { // 가벼운 3x3 평활화
      let sum = 0, weight = 0
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const x = i + di, z = j + dj
        if (x < 0 || z < 0 || x >= size || z >= size) continue
        const w = (di ? 1 : 2) * (dj ? 1 : 2); sum += heights[z * size + x] * w; weight += w
      }
      this.dem[j * size + i] = sum / weight
    }
    this.min = [data.box[0], data.box[1]]
    this.cols = Math.floor((data.box[2] - data.box[0]) / this.step) + 1
    this.heights = new Float32Array(this.cols * this.cols)
    const tracks = data.areas.filter(a => a.k === 'track').map(a => a.p)
    const pads: Pad[] = data.areas.filter(a => ['track', 'pitch', 'water', 'parking'].includes(a.k))
      .filter(a => a.k === 'track' || !tracks.some(ring => inRing(...middle(a.p), ring)))
      .map(a => {
        const levels = a.p.map(([x, z]) => this.raw(x, z)), xs = a.p.map(p => p[0]), zs = a.p.map(p => p[1])
        const y = a.k === 'water' ? Math.min(...levels) : levels.reduce((s, v) => s + v, 0) / levels.length
        return { ring: a.p, y, blend: 12, box: [Math.min(...xs) - 12, Math.min(...zs) - 12, Math.max(...xs) + 12, Math.max(...zs) + 12] }
      })
    for (let j = 0; j < this.cols; j++) for (let i = 0; i < this.cols; i++) {
      const x = this.min[0] + i * this.step, z = this.min[1] + j * this.step
      let y = this.raw(x, z)
      for (const pad of pads) {
        if (x < pad.box[0] || x > pad.box[2] || z < pad.box[1] || z > pad.box[3]) continue
        const t = inRing(x, z, pad.ring) ? 1 : Math.max(0, 1 - edgeDistance(x, z, pad.ring) / pad.blend)
        y += (pad.y - y) * t * t * (3 - 2 * t)
      }
      this.heights[j * this.cols + i] = y
    }
  }
  private raw(x: number, z: number) {
    const { size } = this.data.terrain, span = this.data.box[2] - this.data.box[0]
    return sample(this.dem, size, (x - this.min[0]) / span * (size - 1), (z - this.min[1]) / span * (size - 1))
  }
  at(x: number, z: number) { return sample(this.heights, this.cols, (x - this.min[0]) / this.step, (z - this.min[1]) / this.step) }
  /** MCC처럼 땅을 파고 앉은 건물: 윤곽 안쪽 땅만 낮춘다. */
  lower(ring: Point[], y: number) {
    for (let j = 0; j < this.cols; j++) for (let i = 0; i < this.cols; i++)
      if (inRing(this.min[0] + i * this.step, this.min[1] + j * this.step, ring)) this.heights[j * this.cols + i] = y
  }
  point(i: number, j: number): Point { return [this.min[0] + i * this.step, this.min[1] + j * this.step] }
}
/** 지형 메시와 같은 삼각형으로 보간해 걷기 높이와 화면이 어긋나지 않게 한다. */
function sample(grid: ArrayLike<number>, size: number, fx: number, fz: number) {
  const x = Math.max(0, Math.min(size - 1.001, fx)), z = Math.max(0, Math.min(size - 1.001, fz)), i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j
  const a = grid[j * size + i], b = grid[j * size + i + 1], c = grid[(j + 1) * size + i], d = grid[(j + 1) * size + i + 1]
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)
}
