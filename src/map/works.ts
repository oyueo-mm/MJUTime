import * as THREE from 'three'
import type { CampusId, Point } from './campus'
import { Builder } from './builder'
import { edgeDistance, inRing, type Ground } from './geo'
import { shift, type Street } from './street'

const LOOK = { stone: ['#8f8a80', '#a29c90'], block: ['#cbb893', '#d8c8a6'], plain: ['#b9b6ac', '#c9c6bc'], brick: ['#85584a', '#8a8a86'], rock: ['#666a6c', '#7f9a58'] } as const
/** 길 옆 축대. 길 위 두 점 사이에서 up이 있는 쪽이 높다. 거리뷰를 보고 놓았고 높이는 어림. */
interface Wall { span: [Point, Point]; up: Point; h: number; look: keyof typeof LOOK; rail?: boolean }
/** 바깥 계단. from이 아래, to가 위 */
interface Stair { from: Point; to: Point; w: number }
const WALLS: Record<CampusId, Wall[]> = {
  human: [
    { span: [[-297, 256], [-272, 184]], up: [-310, 225], h: 2.4, look: 'stone' }, // 생활관 오르막 서쪽
    { span: [[-290, 240], [-276, 212]], up: [-265, 235], h: .8, look: 'stone' }, // 같은 길 동쪽 화단
    { span: [[-251, 246], [-252, 196]], up: [-265, 220], h: 1.3, look: 'block' }, // 국제관 건너편
  ],
  nature: [
    { span: [[-300, -163], [-190, -170]], up: [-250, -120], h: 2.9, look: 'plain' }, // 생활관 뒷길
    { span: [[-168, -145], [-140, -110]], up: [-190, -90], h: 2.6, look: 'plain' }, // 창업보육센터 가는 길
    { span: [[-42, -74], [-44, -14]], up: [-75, -40], h: 3.6, look: 'rock' }, // 2공학관 위 자연석 벽. 바위 세 단
    { span: [[-128, -111], [-62, -110]], up: [-90, -60], h: 1.7, look: 'stone' },
    { span: [[150, -114], [178, -72]], up: [130, -60], h: 3, look: 'brick', rail: true }, // 명진당 정류장 뒤
  ],
}
/** 거리뷰에서 평평해 보이는 마당과 길. 두 점의 높이를 잇는 면으로 고른다 */
const PADS: Record<CampusId, { ring: Point[]; at: [Point, Point] }[]> = {
  human: [{ ring: [[-250, 256.4], [-242, 256.4], [-242, 263], [-250, 263]], at: [[-250, 259], [-249.5, 259.5]] }],
  nature: [
    { ring: [[41, -240.5], [36, -232], [-12, -201.5], [-17, -209.5]], at: [[38, -236.5], [-14, -205.5]] }, // 학생회관 뒷길
    { ring: [[14, -190], [34, -190], [49, -199], [58, -184], [41, -172], [17, -178]], at: [[50, -186], [16, -184]] }, // 학생회관 앞마당
    { ring: [[244, -52], [270, -67.5], [262, -84], [226, -63]], at: [[235, -58], [266, -76]] }, // 체육관 앞
    { ring: [[203, 46], [231, 28.6], [247, 47], [250, 58], [222, 70]], at: [[215, 45], [240, 58]] }, // 차세대과학관 앞마당
    { ring: [[20, 50], [47, 37.5], [51, 41.5], [24, 55]], at: [[24, 51], [47, 40]] }, // 방목학술정보관 옆 주차장
    { ring: [[86, 47], [104, 38], [158, 5], [163, 13.4], [110, 46.6], [93, 58]], at: [[106, 42], [158, 9]] }, // 함박관 앞 벽돌길
  ],
}
const STAIRS: Record<CampusId, Stair[]> = { human: [{ from: [-229, 259.6], to: [-242, 259.6], w: 4.6 }, { from: [-277.5, 298.7], to: [-291, 299.6], w: 7.6 }], nature: [] }

export interface Works { blocks: { ring: Point[]; top: number; bottom: number }[]; decks: { ring: Point[]; at: (x: number, z: number) => number }[]; build: () => ReturnType<Builder['finish']> }

/** 벽에 직각인 방향 */
const e0 = (a: Point, c: Point, k: 0 | 1) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return k ? (c[0] - a[0]) / d : -(c[1] - a[1]) / d }
const walk = (line: Point[], gap: number) => { const out: Point[] = [line[0]]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) } return out }

/** 양 끝 높이가 다른 벽 한 칸 */
function slab(a: Point, c: Point, thick: number, low: [number, number], high: [number, number]) {
  const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / d * thick / 2, nz = (c[0] - a[0]) / d * thick / 2
  const v = [[a[0] - nx, low[0], a[1] - nz], [c[0] - nx, low[1], c[1] - nz], [c[0] + nx, low[1], c[1] + nz], [a[0] + nx, low[0], a[1] + nz], [a[0] - nx, high[0], a[1] - nz], [c[0] - nx, high[1], c[1] - nz], [c[0] + nx, high[1], c[1] + nz], [a[0] + nx, high[0], a[1] + nz]]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0, 4, 7, 6, 4, 6, 5].flatMap(i => v[i]), 3)); g.computeVertexNormals(); return g
}

/** 축대 뒤 땅을 돋우고, 벽과 계단을 준비한다. 건물보다 먼저 불러야 한다. */
export function groundwork(campus: CampusId, ground: Ground, street: Street, built: Point[][]): Works {
  const b = new Builder(), blocks: Works['blocks'] = [], decks: Works['decks'] = [], free = (p: Point) => !built.some(ring => inRing(...p, ring) || edgeDistance(...p, ring) < 1)
  const onLane = (p: Point) => street.lanes.some(l => l.w >= 5 && l.p.some((q, i) => { if (!i) return false; const o = l.p[i - 1], dx = q[0] - o[0], dz = q[1] - o[1], t = Math.max(0, Math.min(1, ((p[0] - o[0]) * dx + (p[1] - o[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - o[0] - dx * t, p[1] - o[1] - dz * t) < l.w / 2 + .3 }))
  for (const { ring, at: [a, c] } of PADS[campus]) {
    const dx = c[0] - a[0], dz = c[1] - a[1], ya = ground.at(...a), slope = (ground.at(...c) - ya) / (dx * dx + dz * dz)
    for (let j = 0; j < ground.cols; j++) for (let i = 0; i < ground.cols; i++) { const p = ground.point(i, j), inside = inRing(...p, ring), far = inside ? 0 : edgeDistance(...p, ring); if (far > 5) continue; const k = j * ground.cols + i, t = far / 5, want = ya + ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) * slope; ground.heights[k] += (want - ground.heights[k]) * (1 - t * t * (3 - 2 * t)) }
  }
  const plans = WALLS[campus].flatMap(wall => {
    const off = (l: Point[], at: Point) => l.reduce((best, p, i) => { const d = Math.hypot(p[0] - at[0], p[1] - at[1]); return d < best[0] ? [d, i] : best }, [1e9, 0])
    const lane = street.lanes.filter(l => l.w >= 5).map(l => ({ w: l.w, side: l.side, all: walk(l.p, 2.5) })).map(l => ({ ...l, a: off(l.all, wall.span[0]), c: off(l.all, wall.span[1]) })).sort((p, q) => p.a[0] + p.c[0] - q.a[0] - q.c[0])[0]
    const road = lane.all.slice(Math.min(lane.a[1], lane.c[1]), Math.max(lane.a[1], lane.c[1]) + 1); if (road.length < 4) return []
    const m = road.length >> 1, [px, pz] = road[m - 1], [qx, qz] = road[m], side = (qx - px) * (wall.up[1] - pz) - (qz - pz) * (wall.up[0] - px) > 0 ? -1 : 1, line = shift(road, -side * (lane.w / 2 + lane.side + .9))
    const foot = walk(line, 2.5), back = shift(foot, -side * 2.6), last = foot.length - 1
    // 양 끝은 땅에 묻히듯 낮아진다
    const tops = foot.map((p, i) => ground.at(...p) + .15 + (wall.h - .15) * Math.min(1, i / 3, (last - i) / 3))
    return [{ wall, side, foot, back, tops }]
  })
  // 벽 뒤 땅: 벽 윗면보다 낮으면 돋운다. 멀어지면 원래 땅으로 돌아간다.
  for (const { foot, back, tops } of plans) for (let j = 0; j < ground.cols; j++) for (let i = 0; i < ground.cols; i++) {
    const p = ground.point(i, j); let best = 9, k = 0; back.forEach((q, n) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; k = n } })
    if (best >= 9) continue
    const nx = back[k][0] - foot[k][0], nz = back[k][1] - foot[k][1], deep = ((p[0] - foot[k][0]) * nx + (p[1] - foot[k][1]) * nz) / Math.hypot(nx, nz); if (deep < 2) continue
    const at = j * ground.cols + i, want = tops[k] - .08 - Math.max(0, deep - 3) * .5; ground.heights[at] = Math.max(ground.heights[at], want)
  }
  for (const { wall, side, foot, back, tops } of plans) for (let i = 1; i < foot.length; i++) {
    const a = foot[i - 1], c = foot[i], mid: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; if (!free(mid) || !free(back[i]) || onLane(mid) || onLane(back[i]) || onLane(back[i - 1])) continue
    const low = Math.min(ground.at(...a), ground.at(...c)) - .8, top = (tops[i - 1] + tops[i]) / 2, d = Math.hypot(c[0] - a[0], c[1] - a[1]), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]), [body, cap] = LOOK[wall.look]
    const ya = tops[i - 1], yc = tops[i], ga = ground.at(...a), gc = ground.at(...c)
    b.add(slab(a, c, .5, [low, low], [ya, yc]), body); b.add(slab(a, c, .62, [ya, yc], [ya + .14, yc + .14]), cap)
    if (wall.look === 'rock') for (let k = 0; k < 6; k++) { const row = k % 3, f = ((k >> 1) * .5 + (row === 1 ? .25 : 0) + .15) % 1, r = 1.12 + Math.abs(Math.sin(i * 7.1 + k * 3.3)) * .3, y = ga + (gc - ga) * f + .35 + row * 1.15; if (y > ya + (yc - ya) * f + .4) continue; const n = [e0(a, c, 0), e0(a, c, 1)]; b.add(new THREE.DodecahedronGeometry(r, 0).scale(1.05, .72, .6).rotateY(turn + Math.sin(i * 3 + k) * .4).translate(a[0] + (c[0] - a[0]) * f - n[0] * side * .15, y, a[1] + (c[1] - a[1]) * f - n[1] * side * .15), ['#6f7376', '#7d8183', '#8a8c8a'][(i + k) % 3]) }
    else if (wall.look !== 'plain') for (let h = .45; h < Math.max(ya - ga, yc - gc) - .1; h += .45) { const y0 = Math.min(ga + h, ya - .06), y1 = Math.min(gc + h, yc - .06); b.add(slab(a, c, .53, [y0, y1], [y0 + .04, y1 + .04]), '#7a766d') } // 돌 줄눈
    if (wall.rail) { b.box(d, .06, .06, mid[0], top + 1.05, mid[1], '#5b6264', turn); b.box(.06, 1, .06, a[0], top + .55, a[1], '#5b6264') }
    const ring: Point[] = [a, c, back[i], back[i - 1]]; const e = back[i - 1], f = back[i], lift = (p: Point, y: number) => [p[0], y, p[1]], bed = new THREE.BufferGeometry(), quad = side > 0 ? [lift(a, ya), lift(e, ya), lift(c, yc), lift(c, yc), lift(e, ya), lift(f, yc)] : [lift(a, ya), lift(c, yc), lift(e, ya), lift(c, yc), lift(f, yc), lift(e, ya)]; bed.setAttribute('position', new THREE.Float32BufferAttribute(quad.flat(), 3)); bed.computeVertexNormals(); b.add(bed, '#86a35c')
     blocks.push({ ring, top, bottom: low })
  }
  for (const { from, to, w } of STAIRS[campus]) {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / L, uz = (to[1] - from[1]) / L, y0 = ground.at(...from), y1 = ground.at(...to), rise = y1 - y0; if (rise < .6) continue
    const n = Math.round(rise / .16), run = L / n, turn = -Math.atan2(uz, ux), spot = (t: number, s: number): Point => [from[0] + ux * t - uz * s, from[1] + uz * t + ux * s], half = w / 2
    const at = (x: number, z: number) => y0 + rise * Math.max(0, Math.min(1, ((x - from[0]) * ux + (z - from[1]) * uz) / L)); decks.push({ ring: [spot(0, -half), spot(L, -half), spot(L, half), spot(0, half)], at })
    for (let i = 0; i < n; i++) { const y = y0 + rise * (i + 1) / n, p = spot((i + .5) * run, 0); b.box(run + .02, 1.6, w, p[0], y - .8, p[1], i % 2 ? '#c6c2b8' : '#cfcbc1', turn); const e = spot(i * run + .05, 0); b.box(.06, .02, w, e[0], y + .005, e[1], '#8d897f', turn) }
    for (const s of [-half - .2, half + .2]) for (let i = 0; i < L; i += 1.5) { // 양옆 낮은 벽과 난간
      const t = Math.min(L, i + .75), p = spot(t, s), y = y0 + rise * t / L; b.box(1.52, 2.6, .35, p[0], y - .6, p[1], '#d9d7d0', turn); b.box(.05, .9, .05, p[0], y + 1.1, p[1], '#5b6264'); b.box(1.56, .06, .06, p[0], y + 1.55, p[1], '#5b6264', turn)
      const q = (dt: number, ds: number) => spot(t + dt, s + ds); blocks.push({ ring: [q(-.76, -.18), q(.76, -.18), q(.76, .18), q(-.76, .18)], top: y + 1.5, bottom: y - 2 })
    }
  }
  return { blocks, decks, build: () => { const meshes = b.finish(); meshes.forEach(m => { m.castShadow = m.receiveShadow = true }); return meshes } }
}
