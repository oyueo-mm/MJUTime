import * as THREE from 'three'
import type { Point } from '../campus'
import { laid } from '../paint'
import { slab } from '../works'
import type { Kit } from '../yards'
import { nearby } from './near'

/**
 * 창조예술관 광장 북쪽 끝. 광장 바닥이 옹벽 윗선까지 그대로 이어지고, 벽 밑은 보도 높이의 풀밭이다.
 * 2025년 거리뷰 네 자리와 항공사진으로 쟀다
 */
/** 옹벽 바깥선: 서쪽 계단 끝에서 주차장 들머리까지 */
const EDGE: Point[] = [[163.2, -129.35], [166.2, -130.8], [170.2, -133.3], [175.2, -136.8], [180.5, -140.4]]
/** 벽 안쪽에서 광장 바닥과 만나는 선 */
const BACK: Point[] = [[166.1, -125.9], [169.2, -127.4], [172.4, -130.4], [177, -133.8], [182, -137.2]]
/** 벽 밑 풀밭의 바깥선 */
export const VERGE: Point[] = [[163.4, -131], [165.2, -134.4], [168.6, -137.4], [174, -141.4], [180.2, -145], [179.1, -143.2], ...EDGE.slice().reverse()]
/** 풀밭 가장자리의 낮은 산울타리와 벽 밑 떨기 띠 */
export const VERGE_HEDGES = [{ line: [[163.6, -131.6], [165.4, -134.5], [168.8, -137.5], [174.2, -141.5], [180.2, -144.9]] as Point[], w: .9, h: .55 }, { line: [[166.6, -131.7], [170, -133.9], [175, -137.4], [179.6, -140.6]] as Point[], w: .7, h: .4 }]

export function plazaEdge(k: Kit, deckTop: number) {
  const T = k.soil(169, -125.6) + .03, drop = [0, 0, -.03, -.12, deckTop - T], rows = EDGE.map((p, i) => ({ p, q: BACK[i], y: T + drop[i] })), wall = '#989b98', cap = '#b9bab5', steel = '#7d8486'
  const group = new THREE.Group(), { fine, close } = nearby(group, [172, -134.6], T, 170)
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], c = rows[i], ring = [a.p, c.p, c.q, a.q], ys = [a.y, c.y, c.y, a.y], g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(ring.flatMap(([x, z], n) => [x, ys[n], z]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ring.flatMap(([x, z]) => [x, -z]), 2)); g.setIndex([0, 2, 1, 0, 3, 2]); g.computeVertexNormals()
    const mesh = new THREE.Mesh(g, laid('stone', '#adaeaf')); mesh.receiveShadow = true; k.out.push(mesh)
    const d = Math.hypot(c.p[0] - a.p[0], c.p[1] - a.p[1]), u: Point = [(c.p[0] - a.p[0]) / d, (c.p[1] - a.p[1]) / d]; k.way(ring, (x, z) => a.y + (c.y - a.y) * Math.max(0, Math.min(1, ((x - a.p[0]) * u[0] + (z - a.p[1]) * u[1]) / d)))
  }
  // 벽: 큰 돌판 줄눈, 윗선의 덮개돌과 쇠난간. 들머리 옆 끝은 꺾여 내려간다
  const line = [...rows.map(({ p, y }) => ({ p, y })), { p: [179.1, -143.2] as Point, y: deckTop }]
  for (let i = 1; i < line.length; i++) {
    const { p: a, y: ya } = line[i - 1], { p: c, y: yc } = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), at = (m: number, o = 0): Point => [a[0] + (c[0] - a[0]) * m / d + (c[1] - a[1]) / d * o, a[1] + (c[1] - a[1]) * m / d - (c[0] - a[0]) / d * o], h = (m: number) => ya + (yc - ya) * m / d, low = Math.min(k.soil(...at(0, .8)), k.soil(...at(d, .8))) - .8
    k.lean(a, c, .36, ya + .1, yc + .1, wall, undefined, { cap, from: low })
    for (let m = .6; m < d; m += 1.2) { const [x, z] = at(m, .18); fine.box(.025, h(m) - low, .02, x, (h(m) + low) / 2, z, '#7c7f7c', yaw) } for (let r = .75; r < 3.6; r += .75) if (Math.min(ya, yc) - r > low) fine.add(slab(at(0, .18), at(d, .18), .02, [ya - r, yc - r], [ya - r + .025, yc - r + .025]), '#7c7f7c')
    for (const u of [.24, 1.08]) k.b.add(slab(a, c, .05, [ya + u, yc + u], [ya + u + .05, yc + u + .05]), steel); const n = Math.max(1, Math.round(d / 1.8)); for (let j = 0; j <= n; j++) { const m = j * d / n, [x, z] = at(m); k.b.box(.07, 1.05, .07, x, h(m) + .6, z, steel, yaw) } for (let m = .14; m < d; m += .14) { const [x, z] = at(m); fine.box(.022, .82, .022, x, h(m) + .68, z, steel, yaw) }
    { const [x, z] = at(d / 2); k.solid(x, z, d, .3, yaw, Math.max(ya, yc) + 1.1, Math.min(ya, yc) - .4) }
    // 서쪽 끝 난간 바깥에 묶은 흰 현수막. 두 칸에 걸쳐 있다
    if (i === 2) { const p = rows[0], d0 = Math.hypot(a[0] - p.p[0], a[1] - p.p[1]), n: Point = [(a[1] - p.p[1]) / d0, -(a[0] - p.p[0]) / d0], from: Point = [p.p[0] + (a[0] - p.p[0]) * 1.2 / d0 + n[0] * .08, p.p[1] + (a[1] - p.p[1]) * 1.2 / d0 + n[1] * .08], to = at(1.8, .08); k.hang('shuttle', [to[0], h(1.8) + 1.16, to[1]], [from[0], ya + 1.16, from[1]], .88) }
  }
  // 계단 옆 모서리의 화강암 기둥
  { const [x, z] = EDGE[0], y = k.soil(x - .8, z - .4); k.b.box(.62, T + .32 - y + .6, .62, x, (T + .32 + y - .6) / 2, z, '#a9aaa6', -Math.atan2(.759, .651)); k.b.box(.72, .1, .72, x, T + .36, z, cap, -Math.atan2(.759, .651)); k.solid(x, z, .62, .62, 0, T + .4, y - .6) }
  close(); k.out.push(group)
}
