import * as THREE from 'three'
import { grained } from './grain'
import { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point, SkinId } from './campus'
import { clip, inRing, middle, type Ground } from './geo'
import { spread, tiled } from './floor'
import { court } from './paint'
import { emblem } from './emblem'
import { plate } from './plate'
import { SKINS, skin } from './skin'
import { slab } from './works'
import { buildExit } from './exit'
import { buildTerrace } from './terrace'
import { ARCADE_TOP, ARCADE_WALL, buildArcade, ROOF_LAWNS } from './arcade'
import { walls } from './buildings'

interface Built { meshes: THREE.Object3D[]; base: number; top: number; roof: number; decks: Deck[]; solids: Solid[] }
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 농구장: 전체가 옅은 초록, 흰 줄만(항공사진) */
function hoops(c: CanvasRenderingContext2D, [[x0, z0], , [x1, z1]]: Point[]) {
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, a = (x1 - x0) / 2 - 1, h = (z1 - z0) / 2 - 1, arc = (x: number, r: number, from = 0, to = 7) => { c.beginPath(); c.arc(x, 0, r, from, to); c.stroke() }
  c.save(); c.translate(mx, mz); c.fillStyle = '#76a69b'; c.fillRect(x0 - mx, z0 - mz, x1 - x0, z1 - z0); c.strokeStyle = '#eef0ea'; c.lineWidth = .1; c.strokeRect(-a, -h, a * 2, h * 2); c.beginPath(); c.moveTo(0, -h); c.lineTo(0, h); c.stroke(); arc(0, 1.8)
  for (const s of [-1, 1]) { c.strokeRect(s > 0 ? a - 5.8 : -a, -2.45, 5.8, 4.9); arc(s * (a - 5.8), 1.8); arc(s * (a - 1.6), Math.min(h - .4, 6.75), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2) } c.restore()
}
const F = 4.55
/** 운동장 동쪽 끝. 내민 콘크리트 띠, 회색 벽돌, 세로 유리, 셔터. 거리뷰 여섯 자리에서 잰 자리와 높이 */
function mccEast(b: Builder, field: number, porch: number, bars: (line: [number, number, number][], up?: number, tone?: string) => void, decks: Deck[], solids: Solid[]) {
  const N: Point = [-269.4, 301.7], C: Point = [-261.2, 312.6], S: Point = [-259.2, 339.8], tone = '#d2cdc2', inner: Point[] = [[-260.8, 339.8], [-263, 313.2], [-267.8, 305], [-267.2, 304.6]], over: Point[] = [N, C, S, ...inner]
  b.volume(over, field - .62, field - .02, '#c3beb2'); decks.push({ ring: over, at: () => field }); solids.push({ ring: over, top: field - .05, bottom: field - .8 })
  const band = (a: Point, c: Point, low: [number, number], high: [number, number]) => { b.add(slab(a, c, .34, [field + low[0], field + low[1]], [field + high[0], field + high[1]]), tone); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / d * .25, nz = (c[0] - a[0]) / d * .25; solids.push({ ring: [[a[0] - nx, a[1] - nz], [c[0] - nx, c[1] - nz], [c[0] + nx, c[1] + nz], [a[0] + nx, a[1] + nz]], top: field + Math.max(...high) + 1, bottom: field + Math.min(...low) }) }
  const K: Point = [-267.2, 304.6]; band(N, K, [-4.4, -4.4], [.47, .5]); band(K, C, [-.95, -.85], [.5, .57]); band(C, S, [-.85, -.35], [.57, 1.2]); band([-271.4, 301.8], N, [-4.4, -4.4], [.47, .47])
  bars([[-271.3, 301.9, field + .47], [N[0], N[1], field + .47], [C[0], C[1], field + .57], [S[0], S[1], field + 1.2]], 1.15, '#d3dad8')
  // 벽을 따라 놓기: s는 벽 시작에서 잰 거리
  const along = (a: Point, c: Point) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], yaw = -Math.atan2(u[1], u[0]); return (s0: number, s1: number, y0: number, y1: number, out: number, t: number, color: string) => { const m = (s0 + s1) / 2; b.box(s1 - s0, y1 - y0, t, a[0] + u[0] * m + u[1] * out, (y0 + y1) / 2, a[1] + u[1] * m - u[0] * out, color, yaw) } }
  const shutter = (put: ReturnType<typeof along>, s0: number, s1: number, y0: number, y1: number, posts: number[]) => { put(s0, s1, y0, y1, .02, .08, '#8f8d89'); for (let y = y0 + .1; y < y1; y += .14) put(s0, s1, y, y + .045, .065, .03, '#6d6b68'); for (const s of [s0, ...posts, s1]) put(s - .05, s + .05, y0, y1 + .06, .07, .07, '#b9bab8'); put(s0, s1, y1, y1 + .08, .07, .07, '#b9bab8') }
  const top = field - .62, face = along([-263, 313.2], [-260.8, 339.8]), side = along([-267.8, 305], [-263, 313.2])
  shutter(face, .5, 2.55, porch - .25, top - .06, [1.5]); shutter(side, .95, 5.4, porch + 1.15, porch + 3.2, [2.45, 3.95, 4.7])
  const glass = (s0: number, s1: number, n: number) => { face(s0, s1, porch, top, .02, .08, '#456469'); face(s0, s1, porch, porch + .12, .07, .06, '#7e8787'); face(s0, s1, porch + 2.35, porch + 2.42, .07, .06, '#7e8787'); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; face(s - .035, s + .035, porch, top, .07, .06, '#7e8787') } }
  glass(6, 8.8, 4); for (const s of [10, 11.75, 14, 16, 18, 20, 22, 24]) glass(s, s + 1, 1)
}
/** 서쪽 건물의 남쪽 반: 내민 판 두 장, 뒤로 물러난 벽돌벽과 창, 둥근 기둥. 거리뷰 아홉 자리와 항공사진을 맞춰 잰 자리 */
function mccFront(b: Builder, h: { l1: number; field: number; roof: number }, wall: (part: Point[], from: number, to: number, name: SkinId, only?: (i: number) => boolean) => void, bars: (line: [number, number, number][], up?: number) => void, decks: Deck[], solids: Solid[]) {
  const slabs: Point[] = [[-408.7, 362], [-406.3, 398], [-388.4, 416.2], [-370.1, 414.6], [-370.3, 362]]
  const up: Point[] = [[-407.9, 362], [-406.1, 389.4], [-405.5, 398.4], [-397.3, 407], [-393.3, 406.6], [-386.9, 412.7], [-372.9, 412.3], [-372.9, 362]], low: Point[] = [[-407.9, 362], [-406.1, 389.4], [-405.5, 398.4], [-397.3, 407], [-395.9, 405.3], [-371.9, 402.8], [-371.9, 362]]
  for (const [y, t] of [[h.field, 1.35], [h.roof + .12, 1.4]]) b.volume(slabs, y - t, y, '#d3cec2'); decks.push({ ring: slabs, at: () => h.field })
  const ceil = h.roof - 1.2, under = h.field - 1.3; wall(up, h.field, ceil, 'mccslit', i => i === 0 || i === 4 || i === 5); wall(up, h.field, ceil, 'mccwall', i => i > 0 && i < 4); wall(up, h.field, ceil, 'mccdeck', i => i === 6)
  wall(low, h.l1, under, 'mccslit', i => i === 0); wall(low, h.l1 - .4, under, 'mccwall', i => i > 0 && i < 4); wall(low, h.l1, under, 'mccshop', i => i === 4); wall(low, h.l1 - 4.05, h.l1, 'mccdeck', i => i === 5); wall(low, h.l1, under + .16, 'mccbrick', i => i === 5) // 큰 계단 쪽 1층은 구멍 낸 벽돌. 겨울 영상 16초
  for (let i = 0; i < 6; i++) { const z = 390 + i * .8, x = -406.1 + (z - 389.4) * .0667 - .08; b.box(.1, ceil - h.field, .07, x, (ceil + h.field) / 2, z, '#8d9396'); if (i % 2) b.box(.06, ceil - h.field - .3, .5, x + .03, (ceil + h.field) / 2, z - .4, '#3d6167') }
  solids.push({ ring: up, top: ceil, bottom: h.field }, { ring: low, top: under })
  const post = (x: number, z: number, y0: number, y1: number) => { b.add(new THREE.CylinderGeometry(.5, .5, y1 - y0, 24).translate(x, (y0 + y1) / 2, z), '#cbc6ba'); solids.push({ ring: rect(x - .45, z - .45, x + .45, z + .45), top: y1, bottom: y0 }) }
  for (const [x, z] of [[-390.6, 413.5], [-383.9, 412.9], [-373.8, 412]]) post(x, z, h.l1 - .8, under); post(-390.6, 413.5, h.field, ceil)
  const rail = (line: Point[], y: number) => { bars(line.map(([x, z]) => [x, z, y])); for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Point = [-(q[1] - p[1]) / d * .1, (q[0] - p[0]) / d * .1]; solids.push({ ring: [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], top: y + 1.15, bottom: y }) } }
  rail([[-397, 407.1], [-388.3, 415.9], [-370.4, 414.3], [-370.5, 362.4]], h.field); rail([[-408.5, 363], [-406.1, 397.9], [-388.3, 415.9], [-370.4, 414.3], [-370.5, 363]], h.roof + .12)
}
/**
 * MCC관: 서쪽 베리타스홀, 동쪽 코이노니아홀(옥상 운동장), 그 사이 큰 계단.
 * 옥상 운동장과 계단은 실제로 걸어 올라간다. 단 높이는 거리뷰와 고도 자료로 어림.
 */
export function buildMcc(ring: Point[], ground: Ground): Built {
  const street = ground.at(-360, 424), field = street + 2 * F, campus = Math.max(field + 1.5, ground.at(-358, 304)), b = new Builder(), pale = '#e6e3d9'
  const cut = (x0: number, x1: number, z0: number, z1: number) => clip(clip(clip(clip(ring, 0, x0, true), 0, x1, false), 1, z0, true), 1, z1, false)
  const X0 = -371.7, X1 = -356.5, /** 윗계단과 코이노니아홀 벽 사이 깊은 틈의 동쪽 끝 */ GAP = -354, high: Point[] = [[-411.2, 312.6], [-378.4, 310.8], [-377, 361.6], [-409.8, 362.4]], front = cut(-409.6, X0, 362, 500), meshes: THREE.Object3D[] = [], decks: Deck[] = [], solids: Solid[] = []
  const east: Point[] = [[X1, 304.6], [-284.6, 303.6], [-282, 313.6], [-271.4, 313.6], [-271.4, 301.8], [-269.4, 301.7], [-267.2, 304.6], [-267.8, 305], [-263, 313.2], [-260.8, 339.8], [-260.8, 365], [-264, 368.6], [-301, 403.8], [GAP, 404.5], [GAP, 380], [X1, 380]]
  /** 거리 쪽 테라스 바닥. 동쪽 앞마당과 같은 높이 */
  const L1 = street + 4.05, CON = '#dcd6ca'
  const shops: Point[] = [[-343.6, 404.5], [-301, 403.8], [-300.4, 404.6], [-310.4, 412.7], [-315, 417.5], [-343.6, 419.3]], under: Point[] = [[-342.6, 404.5], [-303, 404], [-311.6, 411.2], [-315.7, 415.6], [-342.6, 417.4]]
  const corner: Point[] = [[-391.8, 415], [-391.2, 411.2], [-395.9, 405.3], [X0, 402.8], [X0, 393.4], [X1, 393.4], [X1, 404], [-354.4, 404], [-354.4, 405.4], [-362.6, 405.4], [-362.6, 420], [-383, 421]], base: Point[] = [[-387, 414.6], [X0, 414.4], [X0, 405.4], [-363.6, 405.4], [-363.6, 418], [-382, 419]]
  const wall = (part: Point[], from: number, to: number, name: SkinId, only?: (i: number) => boolean) => meshes.push(new THREE.Mesh(walls([part], { base: from, top: to, bay: SKINS[name].bay, only, foot: p => Math.min(from, ground.at(...p)), down: true, id: 10 }), skin(name)))
  const edge = (part: Point[], y: number, h: number, w: number, tone: string, keep: (m: Point) => boolean = () => true) => part.forEach((p, i) => { const q = part[(i + 1) % part.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (d > .2 && keep(m)) b.box(d + w, h, w, m[0], y + h / 2, m[1], tone, -Math.atan2(q[1] - p[1], q[0] - p[0])) })
  const flat = (part: Point[], y: number, tone: string) => b.volume(part, y - .5, y, tone)


  // 서쪽: 북쪽이 한 층 더 높다
  const roofW = street + 4 * F, roofF = street + 3 * F
  const bars = (line: [number, number, number][], up = 1.15, tone = '#b9c1c2') => { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / .24)); if (d < .1) continue; for (const u of [.08, up]) b.add(slab([a[0], a[1]], [c[0], c[1]], .05, [a[2] + u, c[2] + u], [a[2] + u + .05, c[2] + u + .05]), tone); for (let j = 0; j <= n; j++) { const f = j / n, post = j % 8 === 0; b.box(post ? .06 : .028, up, post ? .06 : .028, a[0] + (c[0] - a[0]) * f, a[2] + (c[2] - a[2]) * f + up / 2, a[1] + (c[1] - a[1]) * f, tone) } } }
  /** 벽 밖으로 내민 콘크리트 띠와 그 위 난간 */
  const ledge = (part: Point[], y: number, keep: (m: Point) => boolean, out = 1.5, rail = true) => { edge(part, y - 1.7, 1.75, out * 2, CON, keep); if (!rail) return; const c = middle(part); part.forEach((p, i) => { const q = part[(i + 1) % part.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (d < 1 || !keep(m)) return; let nx = -(q[1] - p[1]) / d, nz = (q[0] - p[0]) / d; if ((m[0] - c[0]) * nx + (m[1] - c[1]) * nz < 0) { nx = -nx; nz = -nz } const w = out - .15; bars([[p[0] + nx * w, p[1] + nz * w, y + .05], [q[0] + nx * w, q[1] + nz * w, y + .05]]) }) }
  wall(high, street, roofW, 'mccdeck'); flat(high, roofW, '#b7a88f'); mccFront(b, { l1: L1, field, roof: roofF }, wall, bars, decks, solids); flat([[-408, 362], [-405.7, 397.7], [-388.1, 415.5], [-370.8, 414], [-371, 362]], roofF + .18, '#b3ab9b')
  for (const y of [L1, field, roofF, roofW]) { ledge(high, y, m => m[1] < 361, y === roofF ? .3 : 1.5, false) }
  // 북서쪽 모서리: 창 없는 잿빛 돌벽
  for (const [z0, z1] of [[312.4, 319.2], [320.4, 322.6], [325.4, 333]]) b.box(.3, roofW - field, z1 - z0, -411.2 + (z0 - 312.6) * .028, (roofW + field) / 2 - .8, (z0 + z1) / 2, '#858a89', .028); b.box(3.4, roofW - field, .3, -409.6, (roofW + field) / 2 - .8, 312.4, '#858a89', .055)
  bars([[X0 + 1.35, 393.2, L1 + .05], [X0 + 1.35, 376, L1 + .05]]); bars([[X0 + 1.35, 371.8, L1 + .05], [X0 + 1.35, 362, L1 + .05]])
  // 운동장 남쪽 풀밭 띠
  for (const [x, z, w, d] of [[-324.6, 397.4, 41, 8.6], [-350.8, 397.4, 6, 9.6]]) { b.box(w, .3, d, x, field + .1, z, '#8f9a68'); b.box(w + .3, .24, d + .3, x, field + .09, z, '#c9c5ba') }
  // 4층 옥상정원: 자갈 바닥, 쇠테 두른 마른풀밭, 낮은 등, 뾰족한 천창. 천창과 재료는 2021년 학교 영상, 풀밭 나눔은 항공사진의 가는 줄로 어림
  const floor = roofF + .18, beds: Point[][] = [[[-406.6, 364.5], [-399.2, 364.5], [-399.2, 376], [-405.9, 376]], [[-405.8, 377.6], [-399.2, 377.6], [-399.2, 391], [-405, 391]], [[-404.6, 393], [-392, 393], [-392, 409.5], [-403.9, 397.5]], [[-390.4, 393], [-381, 393], [-381, 399.4], [-390.4, 399.4]], [[-390.4, 402.4], [-372.4, 402.4], [-372.2, 412.4], [-388, 413], [-390.4, 410.6]], [[-384.4, 364.5], [-372.4, 364.5], [-372.4, 384.4], [-384.4, 384.4]], [[-379.4, 386], [-372.4, 386], [-372.4, 399.4], [-379.4, 399.4]]]
  let spin = 11; const chance = () => { spin = (spin * 16807) % 2147483647; return spin / 2147483647 }
  beds.forEach((bed, n) => {
    const c = middle(bed), rim = bed.map(([x, z]): Point => [x + Math.sign(x - c[0]) * .1, z + Math.sign(z - c[1]) * .1]); b.volume(rim, floor, floor + .1, '#55534e'); b.volume(bed, floor, floor + .13, ['#a08b5b', '#9c875a', '#a48d60'][n % 3])
    const xs = bed.map(q => q[0]), zs = bed.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
    for (let i = 0; i < (x1 - x0) * (z1 - z0) * .5; i++) { const x = x0 + chance() * (x1 - x0), z = z0 + chance() * (z1 - z0), h = .22 + chance() * .3; if (inRing(x, z, bed)) b.add(new THREE.ConeGeometry(.13 + chance() * .12, h, 4, 1, true).rotateY(chance() * 3).translate(x, floor + .1 + h / 2, z), ['#b5a269', '#8f9456', '#c0ab78'][i % 3]) }
  })
  for (const [x, z] of [[-398.6, 370], [-398.6, 384], [-398.4, 394], [-391.2, 401], [-380.2, 392], [-385.2, 374], [-371.8, 385.2], [-376, 401.8]]) { b.box(.09, .55, .09, x, floor + .27, z, '#2b2d2f'); for (const h of [.5, .6, .7]) b.add(new THREE.CylinderGeometry(.13, .13, .025, 10).translate(x, floor + h, z), '#2b2d2f'); b.add(new THREE.CylinderGeometry(.07, .07, .22, 8).translate(x, floor + .6, z), '#f3efdf') }
  /** 뾰족한 천창 하나. 북쪽 비탈만 유리 */
  const gable = (x: number, y: number, z: number, long: number, half: number, up: number) => {
    const tilt = Math.atan2(up, half), run = Math.hypot(up, half), cut = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, up)]); b.add(new THREE.ExtrudeGeometry(cut, { depth: long, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - long / 2, y, z), '#d3d8da')
    b.add(new THREE.BoxGeometry(long - .7, .05, run - .5).rotateX(-tilt).translate(x, y + up / 2 + .02, z - half / 2 - .02), '#4a636b'); for (let i = 1; i < 6; i++) b.add(new THREE.BoxGeometry(.06, .07, run - .5).rotateX(-tilt).translate(x - long / 2 + .35 + (long - .7) * i / 6, y + up / 2 + .03, z - half / 2 - .03), '#d3d8da')
  }
  // 동쪽 끝: 내민 처마 띠와 2층 가게 앞 마당. 거리뷰 다섯 자리에서 잰 자리
  const back: Point[] = [[-301, 403.8], [-264.5, 368.4], [-260.8, 361.5], [-260.8, 339.8]], porch = street + 4.05, shelf: Point[] = [[-257, 339.8], [-256.6, 362.4], [-259.3, 365.5], [-299.8, 404.1], ...back]
  b.volume(shelf, porch - 1.35, porch, '#dcd6ca'); meshes.push(tiled(shelf, porch + .02)); decks.push({ ring: shelf, at: () => porch });
  b.box(10.4, .9, 24, -391.4, floor + .45, 377.6, '#c4c9cb'); for (let i = 0; i < 6; i++) gable(-391.4, floor + .9, 367.6 + i * 3.95, 10.4, 1.9, 1.95); solids.push({ ring: [[-396.6, 365.6], [-386.2, 365.6], [-386.2, 389.6], [-396.6, 389.6]], top: floor + 1.9, bottom: floor }); for (let i = 0; i < 4; i++) { b.box(9.4, .5, 4.1, -394.6, roofW + .25, 327.8 + i * 4.1, '#c4c9cb'); gable(-394.6, roofW + .5, 327.8 + i * 4.1, 9.4, 1.95, 1.9) }
  // 태양광판 네 줄, 냉각탑과 배관, 나무 의자
  for (const [z, x] of [[315.6, -388.6], [322.6, -388.4], [351, -387], [358, -387]]) { for (const [d, h] of [[-1.15, .5], [1.15, .5]]) { b.add(new THREE.BoxGeometry(19, .07, 2.3).rotateX(.24).translate(x, roofW + h + .25, z + d), '#2b3a52'); for (let i = 0; i <= 12; i++) b.add(new THREE.BoxGeometry(.05, .02, 2.3).rotateX(.24).translate(x - 9.5 + i * 19 / 12, roofW + h + .295, z + d), '#8d98a5'); b.add(new THREE.BoxGeometry(19, .02, .05).rotateX(.24).translate(x, roofW + h + .295, z + d), '#8d98a5'); for (let i = 0; i <= 4; i++) b.box(.08, .9, .08, x - 9 + i * 4.5, roofW + .4, z + d - .8, '#9aa2a6') } }
  b.box(8.4, 2.6, 3.6, -406.2, roofW + 1.3, 329.6, '#d5d8d6'); for (const x of [-408, -404.6]) b.add(new THREE.CylinderGeometry(1.1, 1.1, .3, 20).translate(x, roofW + 2.7, 329.6), '#8e9698'); b.box(1.6, 1, 15, -404.4, roofW + .6, 345.4, '#a7adae'); for (const z of [355.4, 357.8, 360.2]) b.box(4, 1.5, 1.6, -402.8, roofW + .75, z, '#dcdedb')
  for (let i = 0; i < 4; i++) { const x = -382.4 + i * 2.6, z = 400.9; b.box(2.3, .07, .5, x, floor + .45, z, '#8a4f32'); for (const d of [-1, 1]) b.box(.08, .42, .46, x + d, floor + .21, z, '#5a3d2e') }
  solids.push({ ring: high, top: roofW }, { ring: front, top: roofF, bottom: roofF - 1.2 })

  // 한 층짜리 앞쪽 가게와 그 위 마당
  for (const [part, foot] of [[shops, under], [corner, base]]) { wall(foot, street - .3, L1 - 1.6, 'mccfront'); b.volume(part, L1 - 1.7, L1, CON); meshes.push(tiled(part, L1 + .02)); solids.push({ ring: foot, top: L1 - .05 }); decks.push({ ring: part, at: () => L1 }) }
  bars([[-343.4, 406.6, L1], [-343.4, 419.1, L1], [-315.1, 417.3, L1], [-310.6, 412.5, L1], [-300.8, 404.5, L1]]); bars([[-362.8, 405.6, L1], [-362.8, 419.8, L1], [-383, 420.8, L1], [-389.8, 415.2, L1]]); b.box(18, .24, 1.4, -372.5, L1 + .12, 418.7, '#cfcabd'); b.box(17.8, .26, 1.2, -372.5, L1 + .13, 418.7, '#5d4c39'); b.box(24, .45, 1.3, -329.6, L1 + .22, 416.2, '#7d9458')
  { const sign = (text: string, size: number, x: number, y: number, z: number, tone: string) => { for (const [d, t] of [[0, '#8d877b'], [.05, tone]] as const) { const m = plate(text, size, t); m.position.set(x + d * .6, y + d * .6, z + d); m.rotation.y = .0153; meshes.push(m) } }
    // 윗단 가게: 유리와 파란 판, 그 위 처마 띠
    const deep: Point[] = [[-342.6, 404.95], [-303.4, 404.35], [-303.4, 404.1], [-342.6, 404.6]]; wall(deep, L1, field - 1.1, 'mccshop'); b.volume([[X1, 403.4], [-301, 403.4], [-300.6, 404.9], [-342.4, 406.4], [X1, 407]], field - 1.15, field + 1.2, CON); const top = field - 1.15, tall = top - L1, mid = (top + L1) / 2 // 모퉁이: 둥근 기둥, 물러난 잿빛 벽의 문, 그 옆은 구멍 낸 벽돌. 겨울 영상 12초
    b.box(5, tall, .2, -351.9, mid, 404.62, '#8f9190'); b.box(3.3, 2.75, .12, -351.7, L1 + 1.38, 404.74, '#b9bcba'); b.box(2.9, 2.5, .1, -351.7, L1 + 1.27, 404.78, '#3f5358'); for (let i = 0; i <= 4; i++) b.box(.07, 2.5, .1, -353.15 + i * .725, L1 + 1.27, 404.83, '#aab1b1'); b.box(2.9, .07, .1, -351.7, L1 + 2.1, 404.83, '#aab1b1')
    wall([[-349.4, 404.95], [-342.6, 404.95], [-342.6, 404.5], [-349.4, 404.5]], L1, top, 'mccbrick'); b.add(new THREE.CylinderGeometry(.46, .46, tall, 24).translate(-355.6, mid, 405.98), '#d9d6cf'); solids.push({ ring: rect(-356, 405.58, -355.2, 406.38), top: field - 1.1, bottom: L1 - .1 })
    for (const x of [-341, -337.6, -331.4, -324.6, -318.2, -311.4]) b.box(1.1, 2.1, .06, x, L1 + 1.35, 405.02 - (x + 342.6) * .0153, '#5fa3b8')
    sign('ASHLEY QUEENS', 1.3, -330.8, field + .1, 406.05, '#ffffff'); sign('건땀', 1, -323.95, field + .12, 405.8, '#e0632a'); sign('FITNESS', .95, -321.1, field + .1, 405.7, '#5b5753'); sign('헬스 골프 PT GX', .66, -316.7, field + .1, 405.55, '#e0632a')
    for (const x of [-352, -338, -322, -309]) b.box(.7, 2, .5, x, field + 1.6, 404.6, '#c3c9ca') }
  const sunk = rect(-378, 311.4, X0, 362); b.volume(sunk, street - 1, field, '#cfcbc0'); b.volume(rect(-377.4, 313, -372.4, 320), field, field + .15, '#86a35c'); b.volume(rect(-377.4, 323, -372.4, 340), field, field + .15, '#86a35c'); solids.push({ ring: sunk, top: field - .05 }); decks.push({ ring: sunk, at: () => field })
  // 동쪽: 가게 두 층 위에 운동장
  const first = east.findIndex(p => p[0] === -271.4 && p[1] === 301.8), plain = (i: number) => i >= first && i < first + 6; const lead = east.findIndex(p => p[0] === -264), corner1 = lead - 1, tail = east.slice(lead + 2), high1 = [...east.slice(0, corner1), ...ARCADE_WALL, ...tail], topRing = [...east.slice(0, corner1), ...ARCADE_TOP, ...tail]
  // 큰길 쪽은 아래층만 앞으로 나오고 위층은 깊은 그늘 안에 있다
  wall(east, street, field, 'mccbrick', i => !plain(i) && (i < corner1 - 1 || i > lead + 1)); wall(east, street, field, 'mccwall', plain); wall(east, street, porch - 1.35, 'mccfront', i => i === corner1 || i === lead); wall(east, street, porch, 'mccbrick', i => i === corner1 - 1 || i === lead + 1); wall(high1, porch, field, 'mccbrick', i => i === corner1 - 1); wall(high1, porch, field - .5, 'mccgallery', i => i === corner1 || i === corner1 + 1)
  mccEast(b, field, porch, bars, decks, solids); meshes.push(...buildArcade(b, { street, porch, field }, bars, decks, solids)); flat(topRing, field - .06, '#bdb8ac'); meshes.push(spread('cement', [[topRing, field]]))
  for (const ring of ROOF_LAWNS) b.volume(ring, field - .06, field + .05, '#a9a598')
  meshes.push(spread('lawn', [...ROOF_LAWNS.map((ring): [Point[], number] => [ring, field + .06]), [rect(-345.1, 393.1, -304.1, 401.7), field + .26], [rect(-353.8, 392.6, -347.8, 402.2), field + .26], [rect(-377.4, 313, -372.4, 320), field + .16], [rect(-377.4, 323, -372.4, 340), field + .16],
    ...[[322.6, 337.6], [340.4, 346.6], [348.4, 367.4], [370, 379.4]].map(([z0, z1]): [Point[], number] => [rect(-355.2, z0, -349.6, z1), field + .07])])); solids.push({ ring: east, top: porch - .05 }, { ring: high1, top: field - .05, bottom: porch - .1 }); decks.push({ ring: topRing, at: () => field })
  const pitch: Point[] = [[-346, 322.4], [-275.4, 318.4], [-272, 369.6], [-342.6, 373.4]], courts = [rect(-342.6, 374.6, -322, 389.4), rect(-317, 374.4, -296.4, 389)]
  const paper = document.createElement('canvas'), k = 12; paper.width = 80 * k; paper.height = 72 * k; const c = paper.getContext('2d')!; c.setTransform(k, 0, 0, k, 347 * k, -319 * k); court(c, pitch, 'soccer'); for (const [text, x, z, size, wide] of [['MJU', -309, 345.9, 4.1, 10], ['MYONGJI UNIVERSITY', -313.4, 322, 1.15, 23]] as const) { c.save(); c.translate(x, z); c.rotate(Math.PI - .0566); c.scale(size / 30, size / 30); c.font = '700 40px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#eef0ea'; c.fillText(text, 0, 2, wide * 30 / size); c.restore() } // 북쪽에서 읽는 글씨
  c.fillStyle = '#cfb39c'; c.fillRect(-343, 373.9, 47.4, 16.2); for (const r of courts) hoops(c, r)
  const map = new THREE.CanvasTexture(paper); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 12
  for (const part of [rect(-343, 373.9, -295.7, 390.1), pitch]) { const g = new THREE.ShapeGeometry(new THREE.Shape(part.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, field + .04, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 347) / 80, 1 - (p.getZ(i) - 319) / 72); meshes.push(new THREE.Mesh(g, grained(new THREE.MeshStandardMaterial({ map, roughness: .95 }), part === pitch ? 'grass' : 'asphalt'))) }
  const wire = document.createElement('canvas'), w2 = wire.getContext('2d')!; wire.width = wire.height = 128; w2.fillStyle = '#000'; w2.fillRect(0, 0, 128, 128); w2.fillStyle = '#fff'; for (let i = 0; i < 8; i++) w2.fillRect(i * 16, 0, 2.4, 128); for (let i = 0; i < 2; i++) w2.fillRect(0, i * 64, 128, 3) // 철망: 5cm 살, 20cm 가로줄
  const thin = new THREE.CanvasTexture(wire); thin.wrapS = thin.wrapT = THREE.RepeatWrapping; thin.anisotropy = 12; const mesh = new THREE.MeshStandardMaterial({ color: '#232b29', transparent: true, alphaMap: thin, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })
  const fence = (points: Point[], h: number) => { for (let i = 0; i < points.length - 1; i++) { const p = points[i], q = points[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.ceil(d / 4); for (let s = 0; s <= n; s++) b.box(.1, h, .1, p[0] + (q[0] - p[0]) * s / n, field + h / 2, p[1] + (q[1] - p[1]) * s / n, '#333b38'); for (let y = .1; y <= h; y += h / 3) b.box(d, .045, .045, (p[0] + q[0]) / 2, field + y, (p[1] + q[1]) / 2, '#3c4542', a); const net = new THREE.Mesh(new THREE.PlaneGeometry(d, h), mesh), grid = net.geometry.getAttribute('uv'); for (let k = 0; k < grid.count; k++) grid.setXY(k, grid.getX(k) * d / .4, grid.getY(k) * h / .4); net.position.set((p[0] + q[0]) / 2, field + h / 2, (p[1] + q[1]) / 2); net.rotation.y = a; net.userData.net = true; meshes.push(net) } }
  fence([[-342.6, 374], [-271.4, 370.2], [-274.8, 318]], 5); fence([[-346.6, 322], [-343.2, 374]], 4.4); fence([[-346.6, 322], [-280.6, 318.3]], 4.4); fence([[-278.2, 318.2], [-274.8, 318]], 4.4); fence([[-343, 390.5], [-295.6, 390], [-295.6, 372]], 4)
  for (const [x, z, s] of [[-344.6, 348, 1], [-273.4, 344, -1]]) { b.box(.12, 2.4, .12, x + s * 1.2, field + 1.2, z - 3.6, '#f3f4f2'); b.box(.12, 2.4, .12, x + s * 1.2, field + 1.2, z + 3.6, '#f3f4f2'); b.box(.12, .12, 7.3, x + s * 1.2, field + 2.4, z, '#f3f4f2') }
  for (const [x, z] of [[-342, 382], [-322.6, 382], [-316.4, 382], [-297, 382]]) { b.box(.16, 3.2, .16, x, field + 1.6, z, '#4a5558'); b.box(.08, 1.05, 1.8, x, field + 3.3, z, '#f3f4f2') }
  // 난간: 남쪽과 동쪽 끝
  edge(east, field, .25, .35, pale, m => m[1] > 325 && m[0] < -262 && m[0] > X1 + 1 && !(m[0] > -290 && m[1] > 380)); for (const [p, q] of [[[X1, 379], [X1, 380]], [[X1, 380], [GAP, 380]], [[GAP, 380], [GAP, 404.5]]] as [Point, Point][]) { b.add(slab(p, q, .3, [field - .5, field - .5], [field + .5, field + .5]), pale); bars([[...p, field + .5], [...q, field + .5]], .6); solids.push({ ring: rect(p[0] - .2, p[1] - .2, q[0] + .2, q[1] + .2), top: field + 2, bottom: field - .4 }) } east.forEach((p, i) => { const q = east[(i + 1) % east.length], m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (m[1] < 325 || d < 1 || i >= corner1 - 1 && i <= lead || i > lead + 1 || m[0] < X1 + 2 || m[0] > -300) return; const a = -Math.atan2(q[1] - p[1], q[0] - p[0]); b.box(d, .07, .07, m[0], field + 1.25, m[1], '#c9cfcd', a); for (let s = 0; s < d; s += 1.6) b.box(.05, 1.2, .05, p[0] + (q[0] - p[0]) * s / d, field + .62, p[1] + (q[1] - p[1]) * s / d, '#c9cfcd') })
  // 북쪽: 풀을 심은 단으로 종합관 앞길까지 오른다
  meshes.push(...buildTerrace(b, field, (x, z) => ground.at(x, z), bars, decks, solids)); meshes.push(...buildExit(b, field, (x, z) => ground.at(x, z), bars, decks, solids))

  // 가운데 길: 거리 → 큰 계단 → 1층 위 마당 → 큰 계단 → 운동장 높이의 줄무늬 길 → 계단 → 캠퍼스 길. 자리는 항공사진, 높이는 위에서 내려다본 거리뷰로 확인
  /** 아랫계단은 열두 단, 참, 열세 단(겨울 산책 영상). 참 깊이는 어림 */
  const HALF = street + (L1 - street) * 12 / 25, TOP = 406.4, ZA = 411.4, ZB = 413.6
  /** 윗계단 중간 참 */
  const REST = (L1 + field) / 2, P1 = -365.9, W1 = -367.6, E1 = -361.4, steps: [number, number, number, number, number, number][] = [[418.6, ZB, street, HALF, -362.6, -343.4], [ZB, ZA, HALF, HALF, -362.6, -343.4], [ZA, TOP, HALF, L1, -362.6, -343.4], [TOP, 393.4, L1, L1, X0, X1], [393.4, 387.1, L1, REST, P1, X1], [387.1, 385.3, REST, REST, P1, X1], [385.3, 379, REST, field, P1, X1], [379, 317.4, field, field, P1, X1], [317.4, 306.6, field, campus, W1, E1], [306.6, 303.9, campus, campus, -378.6, E1]]
  const level = (_: number, z: number) => { if (z >= 418.6) return street; for (const [a, d, y0, y1] of steps) if (z <= a && z >= d) return y0 + (y1 - y0) * (a - z) / (a - d); return campus }
  // 아랫단은 동쪽이 비스듬하다
  const JOG = -347.6, slant = (z: number) => z < 406.6 ? -343.4 : z < ZA ? -343.4 + (JOG + 343.4) * (z - 406.6) / (ZA - 406.6) : z < ZB ? JOG : Math.max(-352, JOG + (-352 - JOG) * (z - ZB) / (418.6 - ZB))
  for (const [j, [a, d, y0, y1, xa, xb]] of steps.entries()) { const i = Math.max(0, j - 2) // 앞의 셋은 아랫계단
    const n = y1 > y0 ? Math.round((y1 - y0) / .17) : 1, dz = (a - d) / n; decks.push({ ring: i ? rect(xa, d, xb, a) : [[xa, d], [slant(d), d], ...(j === 2 ? [[-343.4, 406.6] as Point] : []), [slant(a), a], [xa, a]], at: level })
    for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * (k + 1) / n, z = a - dz * (k + .5), x1 = i ? xb : slant(z); if (i !== 1) b.box(x1 - xa, y - street + 2, dz + .02, (xa + x1) / 2, (y + street - 2) / 2, z, i === 3 ? '#b9b8b3' : i < 5 && y1 > y0 ? k % 2 ? '#bdbcb7' : '#b5b4af' : k % 2 ? '#d2cec2' : '#c9c5b8'); if (i < 5 && y1 > y0) { b.box(x1 - xa, .012, .04, (xa + x1) / 2, y + .005, a - dz * k - .03, '#8f8e89'); if (!k) b.box(x1 - xa - .5, .02, .3, (xa + x1) / 2, y0 + .02, a + .45, '#e0b43a'); if (k === n - 1 && i !== 2) b.box(x1 - xa - .5, .02, .3, (xa + x1) / 2, y1 + .02, d - .4, '#e0b43a') } }
    if (y1 > y0 && i > 4) for (const x of [(xa + xb) / 2]) { const len = Math.hypot(a - d, y1 - y0), rail = new THREE.BoxGeometry(.07, .07, len).rotateX(Math.atan2(y1 - y0, a - d)).translate(x, (y0 + y1) / 2 + 1, (a + d) / 2); b.add(rail, '#9aa3a4'); for (let k = 0; k <= 6; k++) b.box(.05, 1, .05, x, y0 + (y1 - y0) * k / 6 + .5, a - (a - d) * k / 6, '#9aa3a4') }
  }
  // 계단 위에서 가게 앞 마당으로 이어지는 바닥. 벽을 따라 짙은 띠
  { const r: Point[] = [[-362.6, 404], [-342.6, 404], [-342.6, 406.6], [-343.4, 406.6], [-343.4, TOP], [-362.6, TOP]]; b.volume(r, L1 - 1.2, L1, CON); meshes.push(tiled(r, L1 + .02)); decks.push({ ring: r, at: () => L1 }); b.box(11.4, .02, .5, -348.6, L1 + .03, 405.1, '#57504b') }
  // 줄무늬 길과 서쪽 빈 마당, 두 성큰가든 사이 다리
  for (const r of [rect(W1, 317.4, P1, 342), rect(-373.8, 342, P1, 353.4)]) { b.volume(r, street - 1, field, '#cdc9be'); decks.push({ ring: r, at: () => field }) }
  for (let i = 0; i < 20; i++) { const z = 320.2 + i * 3.02, x = z < 342 ? W1 + .2 : P1 + .15; b.box(-359.9 + i * .1 - x, .012, 1, (x - 359.9 + i * .1) / 2, field + .008, z, '#a5a299') }
  { const z0 = 372, z1 = 375.8, r = rect(X0 - .2, z0, P1, z1), w = P1 - X0, x = (X0 + P1) / 2; decks.push({ ring: r, at: () => field }); b.volume(r, field - .7, field, CON); b.volume(r, L1 - .9, L1, CON); b.volume(rect(X0, z0 + .25, P1, z1 - .25), L1, field - .7, '#6f979c'); for (const z of [z0 + .2, z1 - .2]) for (let i = 0; i <= 4; i++) b.box(.07, field - L1 - .7, .08, X0 + w * i / 4, (field + L1 - .7) / 2, z, '#c3cacb'); for (const z of [z0, z1]) b.box(w, .06, .08, x, L1 + 2.4, z, '#c3cacb') }
  // 성큰가든: 1층 바닥의 나무 길, 자갈밭과 풀 다발, 버팀목 댄 나무
  for (const [z0, z1] of [[353.4, 372], [375.8, 393.4]]) {
    const x0 = X0, x1 = P1, mid = (z0 + z1) / 2, d = z1 - z0; b.volume(rect(x0, z0, x1, z1), street - 1, street, '#d8d3c4'); b.box(1.7, .1, d, x1 - 1.9, street + .05, mid, '#8d8072'); for (let k = -4; k <= 4; k++) b.box(.02, .012, d, x1 - 1.9 + k * .19, street + .106, mid, '#6d6257')
    for (const z of [z0, z1]) { const top = z === 372 || z === 375.8 ? L1 - .9 : z === 393.4 ? L1 : field; b.box(x1 - x0, top - street, .3, (x0 + x1) / 2, (top + street) / 2, z + (z === z0 ? -.16 : .16), '#b9b6ab') }
    for (let z = z0 + .5; z < z1; z += .8) { const top = Math.max(L1, level(0, z)) - 1.2; b.box(.35, top - street, .12, x1 - .16, (top + street) / 2, z, '#8b8f90') }
    for (let i = 0; i < 34; i++) { const x = x0 + .5 + i * 37 % 29 / 29 * 2.9, z = z0 + .6 + i * 53 % 34 / 34 * (d - 1.2); for (let q = 0; q < 5; q++) { const t = q * 1.26 + i; b.add(new THREE.ConeGeometry(.03, .42, 3).translate(0, .2, 0).rotateX(Math.sin(t) * .5).rotateZ(-Math.cos(t) * .5).translate(x, street, z), q % 2 ? '#7f9a52' : '#96ad66') } } for (let z = z0 + .4; z < z1; z += .7) for (let q = 0; q < 4; q++) { const t = q * 1.57 + z; b.add(new THREE.ConeGeometry(.03, .4, 3).translate(0, .2, 0).rotateX(Math.sin(t) * .5).rotateZ(-Math.cos(t) * .5).translate(x1 - .7, street, z), '#86a058') }
    for (const f of [.15, .5, .85]) { const x = x0 + 1.9, z = z0 + d * f; b.add(new THREE.CylinderGeometry(.05, .09, 5.4, 7).translate(x, street + 2.7, z), '#8a7d6d'); for (let q = 0; q < 3; q++) { const t = q * 2.1, px = x + Math.cos(t) * .85, pz = z + Math.sin(t) * .85, g = new THREE.CylinderGeometry(.035, .035, 1.75, 6).rotateX(Math.sin(t) * -.5).rotateZ(Math.cos(t) * .5).translate((x + px) / 2, street + .8, (z + pz) / 2); b.add(g, '#a8784e') } for (let q = 0; q < 14; q++) { const t = q * 2.4, h = 2.3 + q * .21; b.add(new THREE.CylinderGeometry(.012, .035, 1.9, 5).translate(0, .95, 0).rotateZ(-Math.cos(t) * .6).rotateX(Math.sin(t) * .6).translate(x, street + h, z), '#8a7d6d'); for (const [u, r] of [[.72, .2], [1.08, .24], [.95, .17]] as const) b.add(new THREE.IcosahedronGeometry(r, 0).scale(1.3, .8, 1.1).translate(x + Math.cos(t + (u - 1) * .5) * u, street + h + u * 1.38, z + Math.sin(t + (u - 1) * .5) * u), q % 2 ? '#93ab5f' : '#a4b96f') } }
    // 가장자리 난간벽. 떨어지지 않게 막는다
    for (const [p, q] of [...(z1 === 393.4 ? [] : [[[x1, z0], [x1, z1]]]), [[x0, z0], [x1, z0]], [[x0, z1], [x1, z1]]] as [Point, Point][]) { const yp = level(0, p[1]), yq = level(0, q[1]); b.add(slab(p, q, .26, [yp - 1.3, yq - 1.3], [yp + .55, yq + .55]), CON); bars([[...p, yp + .55], [...q, yq + .55]], .55); const m = 6; for (let k = 0; k < m; k++) { const u: Point = [p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m], v: Point = [p[0] + (q[0] - p[0]) * (k + 1) / m, p[1] + (q[1] - p[1]) * (k + 1) / m], y = Math.max(level(0, u[1]), level(0, v[1])); solids.push({ ring: [[u[0] - .2, u[1] - .2], [v[0] + .2, u[1] - .2], [v[0] + .2, v[1] + .2], [u[0] - .2, v[1] + .2]], top: y + 2, bottom: y - 1.5 }) } }
  }
  // 윗계단 양옆: 콘크리트 옆판과 세로살 난간이 참에서 두 번 꺾인다. 동쪽은 깊은 틈을 따라 남쪽 끝까지
  const flank = (p: Point, q: Point, yp: number, yq: number) => { b.add(slab(p, q, .24, [yp - .75, yq - .75], [yp + .2, yq + .2]), CON); bars([[...p, yp + .2], [...q, yq + .2]], 1.1); for (let k = 0; k < 6; k++) { const at = (f: number): [number, number, number] => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, yp + (yq - yp) * f], u = at(k / 6), v = at((k + 1) / 6); solids.push({ ring: rect(Math.min(u[0], v[0]) - .15, Math.min(u[1], v[1]) - .15, Math.max(u[0], v[0]) + .15, Math.max(u[1], v[1]) + .15), top: Math.max(u[2], v[2]) + 1.3, bottom: Math.min(u[2], v[2]) - .9 }) } }
  for (const [x, line] of [[P1, [375.8, 379, 385.3, 387.1, 393.4]], [X1, [380, 385.3, 387.1, 393.4, 404]]] as [number, number[]][]) for (let i = 1; i < line.length; i++) flank([x, line[i - 1]], [x, line[i]], level(0, line[i - 1]), level(0, line[i]))
  flank([X1, 404], [-354.4, 404], L1, L1); b.volume(rect(X1, 380, GAP, 404), street - 1, street + .05, '#8b8a84')
  // 윗마당: 캠퍼스 길과 같은 높이. 검은 화분, 나무 바닥, 길 쪽은 벽돌벽과 창
  for (const z of [329, 332, 335, 338]) { b.box(.08, 1.9, 1.5, W1 + .02, field + 1.1, z, '#53757b'); b.box(.1, 1.98, .06, W1 + .03, field + 1.1, z, '#98a1a2'); for (const e of [-.76, .76]) b.box(.1, 2, .06, W1 + .03, field + 1.1, z + e, '#98a1a2') }
  { const T = campus, ring: Point[] = [[-378.6, 306.6], [W1, 306.6], [W1, 342], [-373.8, 342], [-373.8, 361.4], [-377, 361.4]]; b.volume(ring, T - .6, T, '#cfcbc0'); decks.push({ ring, at: () => T }); solids.push({ ring, top: T - .05 }); meshes.push(new THREE.Mesh(walls([ring], { base: field, top: T - 1.5, bay: 2.4, foot: () => field, only: i => i > 0 && i < 4, id: 10 }), skin('mccbrick')))
    const line: Point[] = [[W1, 306.8], [W1, 342], [-373.8, 342], [-373.8, 361.4]]; for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]]; b.add(slab(p, q, .3, [T - 1.6, T - 1.6], [T + .15, T + .15]), CON); bars([[...p, T + .15], [...q, T + .15]], 1.05, '#8f9799'); const w = .2; solids.push({ ring: [[Math.min(p[0], q[0]) - w, Math.min(p[1], q[1]) - w], [Math.max(p[0], q[0]) + w, Math.min(p[1], q[1]) - w], [Math.max(p[0], q[0]) + w, Math.max(p[1], q[1]) + w], [Math.min(p[0], q[0]) - w, Math.max(p[1], q[1]) + w]], top: T + 2, bottom: T - .2 }) }
    b.volume(rect(-375, 308.4, -368.4, 317), T, T + .85, '#2b2d2e'); b.volume(rect(-374.8, 308.6, -368.6, 316.8), T + .8, T + .9, '#7d8a4e'); solids.push({ ring: rect(-375, 308.4, -368.4, 317), top: T + .85, bottom: T - 1 }); for (let i = 0; i < 40; i++) b.add(new THREE.IcosahedronGeometry(.34 + i % 3 * .07, 0).scale(1.2, .8, 1.1).translate(-374.4 + i * 29 % 40 / 40 * 5.6, T + 1.1, 309 + i * 17 % 40 / 40 * 7.4), ['#8f8f55', '#7e8d4c', '#a08a5a'][i % 3])
    b.volume(rect(-374.4, 320.4, -370.6, 341.4), T, T + .16, '#5d5149'); for (let z = 320.7; z < 341.4; z += .3) b.box(3.8, .01, .025, -372.5, T + .165, z, '#463c36'); b.volume(rect(-370.6, 320.4, W1 - .3, 341.4), T, T + .22, '#7f9a55'); for (let i = 0; i < 22; i++) b.add(new THREE.IcosahedronGeometry(.4, 0).scale(1, 1.1, 1).translate(-369.3 + i % 3 * .5, T + .55, 321 + i * .92), ['#87a258', '#73914b'][i % 2]) }
  // 파라솔 놓인 나무 바닥과 그 옆 작은 뜰
  b.volume(rect(-359.8, 324.2, -355.6, 378.6), field - .02, field + .03, '#5a5049'); for (let z = 324.5; z < 378.6; z += .4) b.box(4.2, .006, .03, -357.7, field + .033, z, '#463d37')
  for (const [z, i] of [328.8, 333.4, 338.8, 343.2, 346.9, 351.6, 356, 359.8, 369.9].map((z, i) => [z, i])) { const x = -359.2 + (z - 328.8) * .055, r = i === 8 ? 1.85 : 1.4, tone = [0, 2, 3, 5, 6].includes(i) ? '#e3c9d2' : '#eceeee'; b.box(.07, 2.5, .07, x, field + 1.25, z, '#e4e4e2'); b.add(new THREE.ConeGeometry(r, .55, 8).translate(x, field + 2.55, z), tone); b.add(new THREE.CylinderGeometry(.42, .42, .05, 14).translate(x, field + .74, z), '#5b4a40'); for (const t of [.6, 2.2, 3.8, 5.3]) { const cx = x + Math.cos(t) * .85, cz = z + Math.sin(t) * .85; b.box(.42, .05, .42, cx, field + .45, cz, '#4b4743', -t); b.box(.05, .42, .42, cx + Math.cos(t) * .2, field + .68, cz + Math.sin(t) * .2, '#4b4743', -t); b.box(.05, .45, .05, cx, field + .22, cz, '#4b4743') } }
  for (const [z0, z1] of [[322.6, 337.6], [340.4, 346.6], [348.4, 367.4], [370, 379.4]]) b.volume(rect(-355.2, z0, -349.6, z1), field - .02, field + .06, '#86a058'); for (const [x, z, w, d] of [[-354.6, 326, 1.6, 1.6], [-354.4, 332.6, 1.4, 3], [-354.4, 352.6, 1.4, 3], [-354.4, 362, 1.6, 1.6]]) { b.box(w, .55, d, x, field + .27, z, '#2f3132'); solids.push({ ring: rect(x - w / 2, z - d / 2, x + w / 2, z + d / 2), top: field + .55, bottom: field - 1 }) } for (let i = 0; i < 9; i++) b.add(new THREE.IcosahedronGeometry(.42, 0).scale(1.3, .75, 1).translate(-354.4 + i * .5, field + .25, 323.3), '#6f8c47')
  // 아랫계단 동쪽: 엠블럼이 누운 세모꼴 인조 잔디 비탈, 계단 쪽 난간, 남쪽에 비스듬히 오르는 흰 난간벽
  { const W: Point = [-352.1, 418.7], N: Point = [-343.5, 406.6], S: Point = [-343.5, 418.7], up = L1 - .12, tall = (x: number) => street + (up - street) * Math.max(0, Math.min(1, (x - W[0]) / (S[0] - W[0])))
    const face = (tri: [Point, number][], tone: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap(([[x, z], y]) => [x, y, z]), 3)); g.computeVertexNormals(); b.add(g, tone) }
    // 인조 잔디 한 장. 이음매는 비탈을 따라 곧다. 참 자리에서 한 번 꺾인다
    const A: Point = [JOG - .1, ZA], B: Point = [JOG - .1, ZB], v = (p: Point): [Point, number] => [p, tall(p[0])], turf = '#66793f'
    for (const [p, q] of [[N, A], [A, B], [B, W]]) face([v(S), v(p), v(q)], turf)
    for (const z of [408.6, 410.6, 412.6, 414.6, 416.6]) { const x0 = Math.max(W[0], slant(z) + .15), l = (x: number, dz: number): [Point, number] => [[x, z + dz], tall(x) + .012]; face([l(x0, .02), l(S[0], .02), l(S[0], -.02)], '#58693a'); face([l(x0, .02), l(S[0], -.02), l(x0, -.02)], '#58693a') }
    decks.push({ ring: [W, S, N, A, B], at: x => tall(x) })
    { const x = -345.3, z = 412.6; meshes.push(emblem(b, x, tall(x), z, Math.atan2(up - street, S[0] - W[0]), 1.5)); solids.push({ ring: rect(x - 1.3, z - 1.3, x + 1.3, z + 1.3), top: tall(x) + .3, bottom: street - 1 }) }
    // 계단 쪽 턱과 난간. 참을 따라 한 번 평평해진다. 아래에 손잡이 한 줄 더
    { const line = [N, A, B, W].map((p): [number, number, number] => [p[0], p[1], tall(p[0]) + .12]); bars(line, 1.1); for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], P: Point = [p[0], p[1]], Q: Point = [q[0], q[1]], n = 5; b.add(slab(P, Q, .22, [street - 1, street - 1], [p[2], q[2]]), CON); b.add(slab([P[0] - .09, P[1]], [Q[0] - .09, Q[1]], .045, [p[2] + .72, q[2] + .72], [p[2] + .765, q[2] + .765]), '#aab1b2')
      for (let k = 0; k < n; k++) { const at = (f: number): [number, number, number] => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f], u = at(k / n), w = at((k + 1) / n); solids.push({ ring: [[u[0] - .08, u[1]], [w[0] - .08, w[1]], [w[0] + .08, w[1]], [u[0] + .08, u[1]]], top: Math.max(u[2], w[2]) + 1.1, bottom: Math.min(u[2], w[2]) - 1 }) } } }
    // 테라스 끝 난간은 막힌다. 그 뒤 짙은 나무 살 가림막
    solids.push({ ring: rect(-343.5, 406.6, -343.3, 419.1), top: L1 + 1.15, bottom: L1 - .3 }, { ring: rect(-343.1, 412.2, -342.7, 416.8), top: L1 + 1.6, bottom: L1 - .3 }); for (let i = 0; i < 11; i++) b.box(.05, .1, 4.6, -342.95, L1 + .12 + i * .145, 414.5, i % 2 ? '#43363a' : '#4b3b3d'); for (const z of [412.3, 414.5, 416.7]) b.box(.08, 1.65, .08, -342.88, L1 + .82, z, '#33292c')
    b.add(slab([W[0] - .1, 418.8], [S[0], 418.8], .3, [street - 1, street - 1], [street + .55, L1 + .5]), '#e8e4da'); bars([[W[0], 418.8, street + .55], [S[0], 418.8, L1 + .5]], .55); for (let k = 0; k < 5; k++) { const x0 = W[0] + 8.6 * k / 5, x1 = W[0] + 8.6 * (k + 1) / 5; solids.push({ ring: rect(x0, 418.65, x1, 418.95), top: tall(x1) + 1.1, bottom: street - 1 }) } }

  return { meshes: [...meshes, ...b.finish()], base: street, top: roofW + 2.2, roof: field, decks, solids }
}
