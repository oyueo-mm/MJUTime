import { straighten as avenueRoads } from './avenue'
import { HANOK_OSM } from './nature/hanok'
import { POND } from './nature/hill'
import { straighten } from './nature/roads'
import { SHED_OSM } from './nature/theatre'
import { remeasure } from './nature/track'
import { VILLAGE, VILLAGE_OSM } from './nature/village'
import { refit } from './park'
import type { CampusId, Point } from './campus'

export interface MapData {
  origin: number[]; box: number[]; site: Point[]
  /** 2m 격자. 5cm 단위로 앞 칸과의 차이만 담는다. detail(칸 번호 x0,z0,x1,z1) 밖은 4m 격자와 같은 면이다. */
  terrain: { size: number; step: number; detail: number[]; delta: number[] }
  marks: { cross: [number, number, number][]; signal: Point[]; bus: [number, number, string][] }
  buildings: { id: string; p: Point[]; h?: number; /** 항공사진에서 본 지붕과 벽 색 */ roof?: string; wall?: string; /** 따로 짓는 집: 자리와 부딪힘만 쓴다 */ own?: true }[]
  roads: { k: string; one?: 1; p: Point[]; /** 재서 아는 찻길 폭 */ w?: number }[]
  areas: { k: string; s?: string; p: Point[] }[]
}
export async function loadMap(campus: CampusId): Promise<MapData> {
  const file = campus === 'human' ? await import('./data/human.json') : await import('./data/nature.json')
  const data = file.default as unknown as MapData; return campus === 'nature' ? moved(data, [4.6, -5.5]) : { ...data, buildings: refit(data.buildings), roads: avenueRoads(data.roads) }
}
/** 위성 사진에서 건물을 찾아낸 자료(Overture)가 함박산 등줄기의 송전탑을 7층 건물로 잘못 읽었다. 항공사진에는 숲과 송전탑뿐이라 빼고 `nature/pylon.ts`가 탑을 세운다 */
const PYLON = 'e22'
/** 원본 지도의 자연캠퍼스 건물과 운동장은 항공사진·거리뷰보다 남서쪽으로 7m쯤 밀려 있다. 길은 거의 맞고 몇 곳만 따로 옮긴다. */
function moved(data: MapData, [dx, dz]: Point): MapData {
  const line = <T extends { p: Point[] }>(one: T): T => ({ ...one, p: one.p.map(([x, z]): Point => [Math.round((x + dx) * 10) / 10, Math.round((z + dz) * 10) / 10]) })
  return { ...data, roads: straighten(data.roads.map(r => ({ ...r, p: r.p.map((p): Point => p[0] === -410.6 && r.p.length === 10 ? [-383, -231] : p) }))), // 4동 마당 길은 돌계단 앞에서 끝난다
    buildings: [...data.buildings.filter(b => b.id !== PYLON && !HANOK_OSM.has(b.id) && !SHED_OSM.has(b.id) && !VILLAGE_OSM.has(b.id)).map(b => b.id === 'e52' ? { ...b, p: b.p.map(([x, z]): Point => [x + 1.7, z + 5.8]) } /* 동진마을 앞 길가 집: 그대로 옮기면 찻길 한가운데 선다 */ : line(b)), ...VILLAGE], areas: data.areas.filter(a => !(a.k === 'parking' && [-151.4, 79.1, -401.5].some(x => Math.abs(a.p[0][0] - x) < .1))).map(a => ['pitch', 'track'].includes(a.k) ? remeasure(line(a)) : a.k === 'water' && a.p[0][0] < -470 ? { ...a, p: POND } : a) }
}
export function inRing(x: number, z: number, ring: Point[]) {
  // 여는 동안 수백만 번 묻는다. 앞 점을 들고 다니며 한 번씩만 읽는다
  const n = ring.length; if (!n) return false
  let result = false, b = ring[n - 1], bx = b[0], bz = b[1]
  for (let i = 0; i < n; i++) {
    const a = ring[i], ax = a[0], az = a[1]
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) result = !result
    b = a; bx = ax; bz = az
  }
  return result
}
export function edgeDistance(x: number, z: number, ring: Point[]) {
  const n = ring.length; if (!n) return Infinity
  let best = Infinity, ax = ring[n - 1][0], az = ring[n - 1][1]
  for (let i = 0; i < n; i++) {
    const b = ring[i], bx = b[0], bz = b[1], dx = bx - ax, dz = bz - az
    let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t
    const ox = x - ax - dx * t, oz = z - az - dz * t, d = ox * ox + oz * oz
    if (d < best) best = d
    ax = bx; az = bz
  }
  return Math.sqrt(best)
}
export const middle = (ring: Point[]): Point => [ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length]
/** 이름표를 세울 안쪽 자리. 한가운데가 벽에서 5m 넘게 안쪽이면 그대로, 아니면 벽에서 가장 먼 곳 */
export function heart(center: Point, rings: Point[][]): Point {
  const depth = (x: number, z: number) => Math.max(...rings.map(ring => inRing(x, z, ring) ? edgeDistance(x, z, ring) : -1))
  let best = center, far = depth(...center); if (far > 5) return best
  const all = rings.flat(), xs = all.map(p => p[0]), zs = all.map(p => p[1])
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 2) { const d = depth(x, z); if (d > far + .01) { far = d; best = [x, z] } }
  return best
}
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

export interface Pit { ring: Point[]; y: number; /** 둘레 네모. 처음 잴 때 적는다 */ box?: number[] }
/** 볼록한 자리 밖에 남는 조각들 */
export function outside(part: Point[], ring: Point[]): Point[][] {
  const out: Point[][] = [], turn = Math.sign(area(ring)); let rest = part
  for (let i = 0; i < ring.length && rest.length > 2; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], side = ([x, z]: Point) => ((bx - ax) * (z - az) - (bz - az) * (x - ax)) * turn, half = (sign: 1 | -1) => { const got: Point[] = []; rest.forEach((p, j) => { const q = rest[(j + 1) % rest.length], a = side(p) * sign, b = side(q) * sign; if (a >= 0) got.push(p); if (a > 0 && b < 0 || a < 0 && b > 0) got.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]) }); return got }
    const off = half(-1); if (off.length > 2 && Math.abs(area(off)) > 1e-4) out.push(off); rest = half(1)
  }
  return out
}

/** 땅. 길과 터를 고르는 일은 scripts/map/build.py에서 미리 한다. */
export class Ground {
  readonly step: number
  readonly cols: number
  readonly heights: Float32Array
  /** 담 안쪽으로 곧게 꺼진 자리. ring은 볼록해야 한다. 땅 그물은 world.ts가 이 모양대로 오려 낸다 */
  readonly pits: Pit[] = []
  private readonly min: Point
  private readonly detail: number[]
  constructor(data: MapData) {
    const { size, step, delta, detail } = data.terrain; this.detail = detail; let level = 0
    this.min = [data.box[0], data.box[1]]; this.step = step; this.cols = size; this.heights = Float32Array.from(delta, d => (level += d) / 20)
    const h = this.heights, n = size // 반올림 때문에 생기는 틈을 없앤다
    for (let j = 0; j < n - 1; j += 2) for (let i = 0; i < n - 1; i += 2) if (!this.fine(i, j)) {
      const k = j * n + i, a = h[k], b = h[k + 2], c = h[k + 2 * n], d = h[k + 2 * n + 2]
      h[k + 1] = (a + b) / 2; h[k + n] = (a + c) / 2; h[k + n + 1] = (b + c) / 2; h[k + n + 2] = (b + d) / 2; h[k + 2 * n + 1] = (c + d) / 2
    }
  }
  at(x: number, z: number) { for (const pit of this.pits) { const box = pit.box ??= [Math.min(...pit.ring.map(p => p[0])), Math.min(...pit.ring.map(p => p[1])), Math.max(...pit.ring.map(p => p[0])), Math.max(...pit.ring.map(p => p[1]))]; if (x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3] && inRing(x, z, pit.ring)) return pit.y } return this.over(x, z) }
  /** 꺼진 자리를 덮어 본 높이 */
  over(x: number, z: number) { return sample(this.heights, this.cols, (x - this.min[0]) / this.step, (z - this.min[1]) / this.step) }
  /** 점들에서 room 안에 들 수 있는 칸만 훑는다. 칸 전체를 돌면 여는 데 몇 초가 더 걸린다. */
  around(points: Point[], room: number, visit: (k: number, p: Point) => void) {
    const span = (axis: 0 | 1) => { const all = points.map(p => (p[axis] - this.min[axis]) / this.step), more = room / this.step + 1; return [Math.max(0, Math.floor(Math.min(...all) - more)), Math.min(this.cols - 1, Math.ceil(Math.max(...all) + more))] }
    const [i0, i1] = span(0), [j0, j1] = span(1)
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * this.cols + i, this.point(i, j))
  }
  /** MCC처럼 땅을 파고 앉은 건물: 윤곽 안쪽 땅만 낮춘다. */
  lower(ring: Point[], y: number) {
    this.around(ring, 0, (k, p) => { if (inRing(...p, ring)) this.heights[k] = y })
  }
  /** 2m로 촘촘히 그릴 칸인지 */
  fine(i: number, j: number) { const [x0, z0, x1, z1] = this.detail; return i >= x0 && i < x1 && j >= z0 && j < z1 }
  point(i: number, j: number): Point { return [this.min[0] + i * this.step, this.min[1] + j * this.step] }
}
/** 지형 메시와 같은 삼각형으로 보간해 걷기 높이와 화면이 어긋나지 않게 한다. */
function sample(grid: ArrayLike<number>, size: number, fx: number, fz: number) {
  const x = Math.max(0, Math.min(size - 1.001, fx)), z = Math.max(0, Math.min(size - 1.001, fz)), i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j
  const a = grid[j * size + i], b = grid[j * size + i + 1], c = grid[(j + 1) * size + i], d = grid[(j + 1) * size + i + 1]
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)
}
