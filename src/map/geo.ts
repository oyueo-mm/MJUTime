import type { CampusId, Point } from './campus'

export interface MapData {
  origin: number[]; box: number[]; site: Point[]
  /** 4m 격자. 5cm 단위로 앞 칸과의 차이만 담는다. */
  terrain: { size: number; step: number; delta: number[] }
  marks: { cross: [number, number, number][]; signal: Point[]; bus: [number, number, string][] }
  buildings: { id: string; p: Point[]; h?: number }[]
  roads: { k: string; one?: 1; p: Point[] }[]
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

/** 땅. 길과 터를 고르는 일은 scripts/map/build.py에서 미리 한다. */
export class Ground {
  readonly step: number
  readonly cols: number
  readonly heights: Float32Array
  private readonly min: Point
  constructor(data: MapData) {
    const { size, step, delta } = data.terrain; let level = 0
    this.min = [data.box[0], data.box[1]]; this.step = step; this.cols = size; this.heights = Float32Array.from(delta, d => (level += d) / 20)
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
