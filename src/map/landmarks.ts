import * as THREE from 'three'
import { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point, SkinId } from './campus'
import { clip, middle, type Ground } from './geo'
import { court } from './paint'
import { plate } from './plate'
import { SKINS, skin } from './skin'
import { slab } from './works'
import { walls } from './buildings'

interface Built { meshes: THREE.Object3D[]; base: number; top: number; roof: number; decks: Deck[]; solids: Solid[] }
function rounded(ring: Point[]) {
  const shape = new THREE.Shape()
  ring.forEach((b, i) => {
    const toward = (p: Point): Point => { const t = Math.min(.24, 1.8 / Math.hypot(p[0] - b[0], p[1] - b[1])); return [b[0] + (p[0] - b[0]) * t, b[1] + (p[1] - b[1]) * t] }
    const u = toward(ring[(i + ring.length - 1) % ring.length]), v = toward(ring[(i + 1) % ring.length])
    if (i) shape.lineTo(u[0], -u[1]); else shape.moveTo(u[0], -u[1])
    shape.quadraticCurveTo(b[0], -b[1], v[0], -v[1])
  })
  shape.closePath(); return shape
}
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 방목학술정보관: 물결치는 청록 유리 띠, 갈색 나무 옥상, 가운데 천창. 치수는 추정. */
export function buildLibrary(ring: Point[], ground: Ground): Built {
  const base = Math.max(...ring.map(p => ground.at(...p))), low = Math.min(...ring.map(p => ground.at(...p))), height = 15, f = 3.75
  const b = new Builder(), white = '#eef2ef', glass = '#7fb2b4', wood = '#a56a49'
  const south = clip(ring, 1, 222, true), north = clip(ring, 1, 201, false), spine = clip(clip(clip(ring, 0, -193, true), 1, 201, true), 1, 222, false)
  b.volume(rounded(ring), low - 1, base + f, '#3d6167')
  for (const part of [south, north, spine]) b.volume(rounded(part), base + f, base + height - .1, glass)
  const roof = rounded(ring), hole = new THREE.Path()
  hole.moveTo(-216, -202); hole.lineTo(-197, -202); hole.quadraticCurveTo(-188, -212, -197, -222); hole.lineTo(-216, -222); hole.closePath(); roof.holes.push(hole)
  b.volume(roof, base + height - 2.6, base + height, glass); b.volume(roof, base + height, base + height + .25, white)
  const facade = (part: Point[], bottom: number, top: number) => {
    const points = rounded(part).getPoints(5)
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], c = points[i + 1], dx = c.x - a.x, dz = a.y - c.y, length = Math.hypot(dx, dz), angle = -Math.atan2(dz, dx)
      if (length < .15) continue
      for (let y = bottom; y <= top + .01; y += f) b.box(length, .3, .34, (a.x + c.x) / 2, base + y, -(a.y + c.y) / 2, white, angle)
      const bays = Math.max(1, Math.round(length / .9)) // 세로 유리판
      for (let n = 0; n < bays; n++) { const t = (n + .5) / bays; b.box(.07, top - bottom, .2, a.x + dx * t, base + (bottom + top) / 2, -a.y + dz * t, '#c2dcd6', angle) }
    }
  }
  for (const part of [south, north, spine]) facade(part, f, height)
  for (const [x, z] of [[-217, 202], [-216, 219]]) b.add(new THREE.CylinderGeometry(.65, .65, height - 2.6, 12).translate(x, base + (height - 2.6) / 2, z), white)
  b.box(18, .25, 12, -207, base + f + .1, 211, wood)
  const inner = (part: Point[], k: number) => { const m = middle(part); return part.map(([x, z]): Point => [m[0] + (x - m[0]) * k, m[1] + (z - m[1]) * k]) }, y = base + height + .25
  b.volume(rounded(inner(south, .93)), y, y + .12, wood); b.volume(rounded(inner(north, .9)), y, y + .12, wood)
  const sky = rect(-187, 219, -166, 236); b.volume(inner(sky, 1.08), y, y + 1, white); b.volume(sky, y + 1, y + 1.7, '#8cc0c4'); for (let i = 1; i < 8; i++) { b.box(.12, .12, 17, -187 + 21 * i / 8, y + 1.75, 227.5, white); b.box(21, .12, .12, -176.5, y + 1.75, 219 + 17 * i / 8, white) }
  for (let i = 0; i < 6; i++) b.box(2.6, 1.4, 1.2, -162 + i * 3.2, y + .8, 189, '#c9cfcd'); b.box(9, 2.6, 8, -153, y + 1.4, 197, '#dfe4e2')
  // 국제관과 잇는 다리, 이름 기둥
  b.box(10, .5, 5, -211, base + 2 * f, 211, wood); for (const z of [208.6, 213.4]) b.box(10, 1.1, .08, -211, base + 2 * f + .8, z, '#c9cfcd')
  const mark: Point = [-196, 262], g = ground.at(...mark), text = plate('LIBRARY', .8, '#ffffff'); b.box(1.5, 5.4, .8, mark[0], g + 2.7, mark[1], '#23272a'); text.position.set(mark[0], g + 3.2, mark[1] + .42); text.rotation.z = -Math.PI / 2
  return { meshes: [...b.finish(), text], base, top: base + height + 2, roof: base + height, decks: [], solids: [{ ring, top: base + height }] }
}

const F = 4.55
/**
 * MCC관: 서쪽 베리타스홀, 동쪽 코이노니아홀(옥상 운동장), 그 사이 큰 계단.
 * 옥상 운동장과 계단은 실제로 걸어 올라간다. 단 높이는 거리뷰와 고도 자료로 어림.
 */
export function buildMcc(ring: Point[], ground: Ground): Built {
  const street = ground.at(-360, 424), field = street + 2 * F, campus = Math.max(field + 1.5, ground.at(-358, 304)), b = new Builder(), stone = '#d6d2c6', pale = '#e6e3d9'
  const cut = (x0: number, x1: number, z0: number, z1: number) => clip(clip(clip(clip(ring, 0, x0, true), 0, x1, false), 1, z0, true), 1, z1, false)
  const X0 = -371.7, X1 = -356.5, high = cut(-460, -378, 311.4, 362), front = cut(-460, X0, 362, 500), meshes: THREE.Object3D[] = [], decks: Deck[] = [], solids: Solid[] = []
  const east: Point[] = [[X1, 304.6], [-284.6, 303.6], [-282, 313.6], [-271.4, 313.6], [-271.4, 302.2], [-269.6, 302.2], [-258.4, 316.4], [-258.4, 339.6], [-260.8, 339.8], [-260.8, 365], [-264, 368.6], [-301, 403.8], [X1, 404.5]]
  /** 거리 쪽 테라스 바닥. 동쪽 앞마당과 같은 높이 */
  const L1 = street + 4.05, CON = '#dcd6ca'
  const shops: Point[] = [[-343.6, 404.5], [-301, 403.8], [-300.4, 404.6], [-310.4, 412.7], [-315, 417.5], [-343.6, 419.3]], under: Point[] = [[-342.6, 404.5], [-303, 404], [-311.6, 411.2], [-315.7, 415.6], [-342.6, 417.4]]
  const corner: Point[] = [[-390, 415.2], [X0, 414.6], [X0, 395], [-354.4, 395], [-354.4, 405.4], [-362.6, 405.4], [-362.6, 420], [-383, 421]], base: Point[] = [[-387, 414.6], [X0, 414.4], [X0, 405.4], [-363.6, 405.4], [-363.6, 418], [-382, 419]]
  const wall = (part: Point[], from: number, to: number, name: SkinId) => meshes.push(new THREE.Mesh(walls([part], { base: from, top: to, bay: SKINS[name].bay, foot: p => Math.min(from, ground.at(...p)), down: true, id: 10 }), skin(name)))
  const edge = (part: Point[], y: number, h: number, w: number, tone: string, keep: (m: Point) => boolean = () => true) => part.forEach((p, i) => { const q = part[(i + 1) % part.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (d > .2 && keep(m)) b.box(d + w, h, w, m[0], y + h / 2, m[1], tone, -Math.atan2(q[1] - p[1], q[0] - p[0])) })
  const flat = (part: Point[], y: number, tone: string) => b.volume(part, y - .5, y, tone)


  // 서쪽: 북쪽이 한 층 더 높다
  const roofW = street + 4 * F, roofF = street + 3 * F
  const bars = (line: [number, number, number][], up = 1.15, tone = '#b9c1c2') => { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / .24)); if (d < .1) continue; for (const u of [.08, up]) b.add(slab([a[0], a[1]], [c[0], c[1]], .05, [a[2] + u, c[2] + u], [a[2] + u + .05, c[2] + u + .05]), tone); for (let j = 0; j <= n; j++) { const f = j / n, post = j % 8 === 0; b.box(post ? .06 : .028, up, post ? .06 : .028, a[0] + (c[0] - a[0]) * f, a[2] + (c[2] - a[2]) * f + up / 2, a[1] + (c[1] - a[1]) * f, tone) } } }
  /** 벽 밖으로 내민 콘크리트 띠와 그 위 난간 */
  const ledge = (part: Point[], y: number, keep: (m: Point) => boolean, out = 1.5, rail = true) => { edge(part, y - 1.7, 1.75, out * 2, CON, keep); if (!rail) return; const c = middle(part); part.forEach((p, i) => { const q = part[(i + 1) % part.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (d < 1 || !keep(m)) return; let nx = -(q[1] - p[1]) / d, nz = (q[0] - p[0]) / d; if ((m[0] - c[0]) * nx + (m[1] - c[1]) * nz < 0) { nx = -nx; nz = -nz } const w = out - .15; bars([[p[0] + nx * w, p[1] + nz * w, y + .05], [q[0] + nx * w, q[1] + nz * w, y + .05]]) }) }
  wall(high, street, roofW, 'mccdeck'); flat(high, roofW, '#c9c6bb'); wall(front, street, roofF, 'mccdeck'); flat(front, roofF, '#a99c80')
  for (const y of [L1, field, roofF, roofW]) { if (y < roofW) ledge(front, y, m => m[1] > 363, 1.5, y > L1); ledge(high, y, m => m[1] < 361) }
  edge(east, field - .5, 1.25, 1.7, pale, m => m[1] < 330); bars([[X0 + 1.35, 394.8, L1 + .05], [X0 + 1.35, 361, L1 + .05]])
  // 운동장 남쪽 풀밭 띠
  for (const [x, z, w, d] of [[-324.6, 397.4, 41, 8.6], [-350.8, 397.4, 6, 9.6], [-351.6, 379, 5, 9]]) { b.box(w, .3, d, x, field + .1, z, '#8f9a68'); b.box(w + .3, .24, d + .3, x, field + .09, z, '#c9c5ba') }
  // 지붕 텃밭: 하얀 긴 의자 줄과 천창
  for (let i = 0; i < 26; i++) { const z = 366 + i * 1.75, x = -380 - (i * 37 % 22), w = 5 + i * 13 % 8; if (z > 390 || x > -385 || x < -398) { const c = Math.max(-405, Math.min(-375, x)); if (z < 412 && c > -405 + Math.max(0, z - 397) * 1.06 + w / 2) b.box(w, .3, .35, c, roofF + .15, z, '#d9d6cc') } } for (const [x, z, w, d] of [[-382, 412.6, 18, 2], [-378, 394, 7, 2.4], [-402, 398, 5, 2]]) b.box(w, .5, d, x, roofF + .25, z, '#6f8a52')
  // 동쪽 끝: 내민 처마 띠와 2층 가게 앞 마당. 거리뷰 다섯 자리에서 잰 자리
  const back: Point[] = [[-301, 403.8], [-264.5, 368.4], [-260.8, 361.5], [-260.8, 339.8]], porch = street + 4.05, shelf: Point[] = [[-257, 339.8], [-256.6, 362.6], [-258.2, 366.4], [-300.4, 404.6], ...back]
  b.volume([[-259.2, 339.8], [-258.3, 366.5], [-300.6, 404.8], ...back], field - .35, field + 1.2, '#dcd6ca'); b.volume(shelf, porch - 1, porch, '#dcd6ca'); decks.push({ ring: shelf, at: () => porch }); b.add(new THREE.CylinderGeometry(.42, .42, field - porch, 18).translate(-259.4, (field + porch) / 2, 364.8), '#d6d0c4'); 
  b.box(10.4, .8, 24, -391.4, roofF + .4, 377.6, '#8d9395'); for (let i = 0; i < 6; i++) b.box(8.4, .12, 1.9, -391.4, roofF + .84, 367.6 + i * 3.95, '#4f86a6'); for (let i = 0; i < 4; i++) { b.box(10, .9, 2, -388, roofW + .5, 328 + i * 4, '#e6e9e7'); b.box(9.4, .1, 1.6, -388, roofW + 1, 328 + i * 4, '#5f868c') }
  for (const z of [317, 354]) { b.box(18, 2.2, 8, -385, roofW + 1.1, z, '#8d9497'); for (let i = 0; i < 9; i++) b.box(18.2, .12, .5, -385, roofW + 2.3, z - 3.6 + i * .9, '#a9b0b2') }
  solids.push({ ring: high, top: roofW }, { ring: front, top: roofF })

  // 한 층짜리 앞쪽 가게와 그 위 마당
  for (const [part, foot] of [[shops, under], [corner, base]]) { wall(foot, street - .3, L1 - 1.6, 'mccshop'); b.volume(part, L1 - 1.7, L1, CON); solids.push({ ring: foot, top: L1 - .05 }); decks.push({ ring: part, at: () => L1 }) }
  bars([[-343.4, 407.6, L1], [-343.4, 419.1, L1], [-315.1, 417.3, L1], [-310.6, 412.5, L1], [-300.8, 404.5, L1]]); bars([[-362.8, 405.6, L1], [-362.8, 419.8, L1], [-383, 420.8, L1], [-389.8, 415.2, L1]]); b.box(18, .5, 1.6, -372.5, L1 + .25, 418.6, '#6f8a52'); b.box(24, .45, 1.3, -329.6, L1 + .22, 416.2, '#7d9458')
  { const sign = (text: string, size: number, x: number, y: number, z: number, tone: string) => { for (const [d, t] of [[0, '#8d877b'], [.05, tone]] as const) { const m = plate(text, size, t); m.position.set(x + d * .6, y + d * .6, z + d); meshes.push(m) } }
    // 윗단 가게: 유리와 파란 판, 그 위 처마 띠
    const deep: Point[] = [[-342.6, 404.95], [-303.4, 404.35], [-303.4, 404.1], [-342.6, 404.6]]; wall(deep, L1, field - 1.1, 'mccshop'); b.volume([[X1, 403.4], [-301, 403.4], [-300.6, 404.9], [-342.4, 406.4], [X1, 407]], field - 1.15, field + 1.2, CON); b.box(13.6, field - L1 - 1.2, .2, -349.6, (field + L1 - 1.2) / 2, 404.62, '#2c3336'); for (let i = 0; i <= 6; i++) b.box(.1, 3, .14, -353.6 + i * 1.5, L1 + 1.5, 404.78, '#c9d0d0'); b.box(9.2, 3, .1, -349.1, L1 + 1.5, 404.74, '#5d7f86'); b.box(.8, field - L1 - 1.1, .8, -355.6, (field + L1 - 1.1) / 2, 406.2, CON)
    for (const x of [-341, -337.6, -331.4, -324.6, -318.2, -311.4]) b.box(1.1, 2.1, .06, x, L1 + 1.35, 405.02 - (x + 342.6) * .0153, '#5fa3b8')
    sign('ASHLEY QUEENS', .95, -331.4, field + .15, 406.05, '#ffffff'); sign('FITNESS 헬스 골프 PT GX', .62, -319.4, field + .1, 405.62, '#d9662b')
    const mark = new THREE.Mesh(new THREE.CylinderGeometry(.82, .82, .08, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1f6b4d', roughness: .6 })); mark.position.set(-319.6, L1 - .85, 417.86); mark.rotation.y = .06; meshes.push(mark); sign('카페', .62, -319.6, L1 - .85, 417.94, '#ffffff')
    for (const x of [-352, -338, -322, -309]) b.box(.7, 2, .5, x, field + 1.6, 404.6, '#c3c9ca') }
  const sunk = rect(-378, 311.4, X0, 362); b.volume(sunk, street - 1, field, '#cfcbc0'); b.volume(rect(-377.4, 313, -372.4, 320), field, field + .15, '#86a35c'); b.volume(rect(-377.4, 323, -372.4, 340), field, field + .15, '#86a35c'); solids.push({ ring: sunk, top: field - .05 }); decks.push({ ring: sunk, at: () => field })
  // 동쪽: 가게 두 층 위에 운동장
  wall(east, street, field, 'mccbrick'); flat(east, field, '#bdb8ac'); solids.push({ ring: east, top: field - .05 }); decks.push({ ring: east, at: () => field })
  const pitch: Point[] = [[-346, 322.4], [-275.4, 318.4], [-272, 369.6], [-342.6, 373.4]], courts = [rect(-342.6, 374.6, -322, 389.4), rect(-317, 374.4, -296.4, 389)]
  const paper = document.createElement('canvas'), k = 12; paper.width = 80 * k; paper.height = 72 * k; const c = paper.getContext('2d')!; c.setTransform(k, 0, 0, k, 347 * k, -319 * k); court(c, pitch, 'soccer'); for (const r of courts) court(c, r, 'basketball')
  const map = new THREE.CanvasTexture(paper); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 12
  for (const part of [pitch, ...courts]) { const g = new THREE.ShapeGeometry(new THREE.Shape(part.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, field + .04, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 347) / 80, 1 - (p.getZ(i) - 319) / 72); meshes.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .95 }))) }
  const fence = (points: Point[], h: number) => { for (let i = 0; i < points.length - 1; i++) { const p = points[i], q = points[i + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.ceil(d / 4); for (let s = 0; s <= n; s++) b.box(.1, h, .1, p[0] + (q[0] - p[0]) * s / n, field + h / 2, p[1] + (q[1] - p[1]) * s / n, '#5c6a66'); for (let y = .1; y <= h; y += h / 5) b.box(d, .035, .035, (p[0] + q[0]) / 2, field + y, (p[1] + q[1]) / 2, '#6d7b77', a) } }
  fence([[-342.6, 374], [-271.4, 370.2], [-274.8, 318]], 5); fence([[-346.6, 322], [-343.2, 374]], 3); fence([[-343, 390.5], [-295.6, 390], [-295.6, 372]], 4)
  for (const [x, z, s] of [[-344.6, 348, 1], [-273.4, 344, -1]]) { b.box(.12, 2.4, .12, x + s * 1.2, field + 1.2, z - 3.6, '#f3f4f2'); b.box(.12, 2.4, .12, x + s * 1.2, field + 1.2, z + 3.6, '#f3f4f2'); b.box(.12, .12, 7.3, x + s * 1.2, field + 2.4, z, '#f3f4f2') }
  for (const [x, z] of [[-342, 382], [-322.6, 382], [-316.4, 382], [-297, 382]]) { b.box(.16, 3.2, .16, x, field + 1.6, z, '#4a5558'); b.box(.08, 1.05, 1.8, x, field + 3.3, z, '#f3f4f2') }
  // 난간: 남쪽과 동쪽 끝
  edge(east, field, .25, .35, pale, m => m[1] > 325); east.forEach((p, i) => { const q = east[(i + 1) % east.length], m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (m[1] < 325 || d < 1 || m[0] < X1 + 2) return; const a = -Math.atan2(q[1] - p[1], q[0] - p[0]); b.box(d, .07, .07, m[0], field + 1.25, m[1], '#c9cfcd', a); for (let s = 0; s < d; s += 1.6) b.box(.05, 1.2, .05, p[0] + (q[0] - p[0]) * s / d, field + .62, p[1] + (q[1] - p[1]) * s / d, '#c9cfcd') })
  // 북쪽: 풀 섞인 긴 돌계단으로 종합관 앞길까지 오른다
  const slope = rect(X1, 304.6, -284, 318), lift = (x: number) => Math.max(0, ground.at(x, 302) - field), part = (z: number) => Math.max(0, Math.min(1, (318 - z) / 13)); decks.push({ ring: slope, at: (x, z) => field + lift(x) * part(z) })
  for (let x = X1; x < -284; x += 5) {
    const strip = clip(clip(slope, 0, x, true), 0, x + 5, false), h = lift(x + 2.5), n = Math.max(1, Math.round(h / .42)); if (h < .1) continue
    for (let i = 0; i < n; i++) { const step = clip(clip(strip, 1, 318 - (i + 1) * 13 / n, true), 1, 318 - i * 13 / n, false); if (step.length > 2) b.volume(step, field - .2, field + h * (i + 1) / n, i % 2 ? '#a9b588' : stone) }
    const rest = clip(strip, 1, 305, false); if (rest.length > 2) b.volume(rest, field - .2, field + h, stone)
  }

  // 큰 계단: 거리 → 1층 위 마당 → 운동장 → 캠퍼스 길
  const steps: [number, number, number, number][] = [[418.6, 405.4, street, L1], [405.4, 395, L1, L1], [395, 361, L1, field], [361, 331, field, field], [331, 304.6, field, campus]]
  const level = (_: number, z: number) => { if (z >= 418.6) return street; for (const [a, d, y0, y1] of steps) if (z <= a && z >= d) return y0 + (y1 - y0) * (a - z) / (a - d); return campus }
  // 아랫단은 동쪽이 비스듬하고, 윗단 서쪽에는 아래층까지 뚫린 마당이 있다
  const slant = (z: number) => Math.max(-352, Math.min(-343.4, -343.4 - (z - 406.6) * .72)), P1 = -366.4
  for (const [i, [a, d, y0, y1]] of steps.entries()) {
    const xa = i === 0 ? -362.6 : i === 2 ? P1 : X0, xb = i === 0 ? -343.4 : X1, W = xb - xa, n = y1 > y0 ? Math.round((y1 - y0) / .17) : 1, dz = (a - d) / n; decks.push({ ring: i ? rect(xa, d, xb, a) : [[xa, d], [-343.4, d], [-343.4, 406.6], [-352, 418.6], [xa, a]], at: level })
    for (let k = 0; k < n; k++) { const y = y0 + (y1 - y0) * (k + 1) / n, z = a - dz * (k + .5), x1 = i ? xb : slant(z); if (i !== 1) b.box(x1 - xa, y - street + 2, dz + .02, (xa + x1) / 2, (y + street - 2) / 2, z, k % 2 ? '#d2cec2' : '#c9c5b8') }
    if (y1 > y0) for (const x of i ? [xa + W / 2] : [xa + 4.4, xa + 8.8]) { const len = Math.hypot(a - d, y1 - y0), rail = new THREE.BoxGeometry(.07, .07, len).rotateX(Math.atan2(y1 - y0, a - d)).translate(x, (y0 + y1) / 2 + 1, (a + d) / 2); b.add(rail, '#9aa3a4'); for (let k = 0; k <= 6; k++) b.box(.05, 1, .05, x, y0 + (y1 - y0) * k / 6 + .5, a - (a - d) * k / 6, '#9aa3a4') }
  }
  { const p: Point = [-352.2, 418.9], q: Point = [-343.5, 406.6]; b.add(slab(p, q, .4, [street - 1, L1 - 1.7], [street + .95, L1 + .1]), CON); bars([[...p, street + .95], [...q, L1 + .1]], .5); for (let k = 0; k < 5; k++) { const at = (f: number): Point => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], u = at(k / 5), v = at((k + 1) / 5); solids.push({ ring: [[u[0] - .15, u[1] - .15], [v[0] - .15, v[1] - .15], [v[0] + .2, v[1] + .15], [u[0] + .2, u[1] + .15]], top: street + 1.4 + (L1 - street) * (k + 1) / 5 }) } }
  for (const [z0, z1] of [[361, 371.4], [376, 395]]) { b.volume(rect(X0, z0, P1, z1), street - 1, street, '#8f8c84'); b.box(P1 - X0, 1.5, .3, (X0 + P1) / 2, level(0, z1) - .3, z1, CON) } b.box(P1 - X0, .5, 4.6, (X0 + P1) / 2, level(0, 373.7) - .25, 373.7, CON); decks.push({ ring: rect(X0, 371.4, P1, 376), at: () => level(0, 373.7) })
  b.add(slab([P1, 395], [P1, 361], .3, [L1 - 1, field - 1], [L1 + .9, field + .9]), CON); bars([[P1, 395, L1 + .9], [P1, 361, field + .9]], .35)

  return { meshes: [...meshes, ...b.finish()], base: street, top: roofW + 2.2, roof: field, decks, solids }
}
