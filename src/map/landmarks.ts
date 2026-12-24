import * as THREE from 'three'
import { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point, SkinId } from './campus'
import { clip, middle, type Ground } from './geo'
import { court } from './paint'
import { plate } from './plate'
import { SKINS, skin } from './skin'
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
  const street = ground.at(-360, 424), field = street + 2 * F, campus = Math.max(field + 1.5, ground.at(-358, 304)), b = new Builder(), stone = '#d6d2c6', pale = '#e6e3d9', deckTone = '#c8a98c'
  const cut = (x0: number, x1: number, z0: number, z1: number) => clip(clip(clip(clip(ring, 0, x0, true), 0, x1, false), 1, z0, true), 1, z1, false)
  const X0 = -371.7, X1 = -356.5, high = cut(-460, -378, 311.4, 362), front = cut(-460, X0, 362, 500), meshes: THREE.Object3D[] = [], decks: Deck[] = [], solids: Solid[] = []
  const east: Point[] = [[X1, 304.6], [-284.6, 303.6], [-282, 313.6], [-271.4, 313.6], [-271.4, 302.2], [-269.6, 302.2], [-258.4, 316.4], [-258.4, 339.6], [-260.8, 339.8], [-260.8, 365], [-264, 368.6], [-301, 403.8], [X1, 404.5]]
  const shops: Point[] = [[-342.6, 404.5], [-301, 403.8], [-310.5, 412.2], [-315, 416.8], [-342.6, 418.6]], corner: Point[] = [[-388, 416], [X0, 414.6], [X0, 405.4], [-362.6, 405.4], [-362.6, 420], [-383, 421]]
  const wall = (part: Point[], from: number, to: number, name: SkinId) => meshes.push(new THREE.Mesh(walls([part], { base: from, top: to, bay: SKINS[name].bay, foot: p => Math.min(from, ground.at(...p)), down: true, id: 10 }), skin(name)))
  const edge = (part: Point[], y: number, h: number, w: number, tone: string, keep: (m: Point) => boolean = () => true) => part.forEach((p, i) => { const q = part[(i + 1) % part.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (d > .2 && keep(m)) b.box(d + w, h, w, m[0], y + h / 2, m[1], tone, -Math.atan2(q[1] - p[1], q[0] - p[0])) })
  const flat = (part: Point[], y: number, tone: string) => b.volume(part, y - .5, y, tone)


  // 서쪽: 북쪽이 한 층 더 높다
  const roofW = street + 4 * F, roofF = street + 3 * F
  wall(high, street, roofW, 'mccbrick'); flat(high, roofW, '#c9c6bb'); edge(high, roofW - .3, 1.3, .5, pale); wall(front, street, roofF, 'mccbrick'); flat(front, roofF, deckTone); edge(front, roofF - .3, 1.3, .5, pale)
  for (const k of [1, 2]) { for (const part of [high, front]) edge(part, street + k * F - .5, 1.2, 1.7, pale, m => part === high ? m[1] < 361 : m[1] > 363); edge(east, street + k * F - .5, 1.25, 1.7, pale, m => m[1] < 330 && k === 2) }
  // 동쪽 끝: 내민 처마 띠와 2층 가게 앞 마당. 거리뷰 다섯 자리에서 잰 자리
  const back: Point[] = [[-301, 403.8], [-264.5, 368.4], [-260.8, 361.5], [-260.8, 339.8]], porch = street + 4.05, shelf: Point[] = [[-257, 339.8], [-256.6, 362.6], [-258.2, 366.4], [-300.4, 404.6], ...back]
  b.volume([[-259.2, 339.8], [-258.3, 366.5], [-300.6, 404.8], ...back], field - .35, field + 1.2, '#dcd6ca'); b.volume(shelf, porch - 1, porch, '#dcd6ca'); decks.push({ ring: shelf, at: () => porch }); b.add(new THREE.CylinderGeometry(.42, .42, field - porch, 18).translate(-259.4, (field + porch) / 2, 364.8), '#d6d0c4'); edge(high, street + 3 * F - .5, 1.2, 1.7, pale)
  for (let i = 0; i < 6; i++) { b.box(10, .9, 2, -386, roofF + .5, 368 + i * 4, '#e6e9e7'); b.box(9.4, .1, 1.6, -386, roofF + 1, 368 + i * 4, '#5f868c') } for (let i = 0; i < 4; i++) { b.box(10, .9, 2, -388, roofW + .5, 328 + i * 4, '#e6e9e7'); b.box(9.4, .1, 1.6, -388, roofW + 1, 328 + i * 4, '#5f868c') }
  for (const z of [317, 354]) { b.box(18, 2.2, 8, -385, roofW + 1.1, z, '#8d9497'); for (let i = 0; i < 9; i++) b.box(18.2, .12, .5, -385, roofW + 2.3, z - 3.6 + i * .9, '#a9b0b2') }
  solids.push({ ring: high, top: roofW }, { ring: front, top: roofF })

  // 한 층짜리 앞쪽 가게와 그 위 마당
  for (const part of [shops, corner]) { wall(part, street, street + F, 'mccbrick'); flat(part, street + F, '#cfcbc0'); edge(part, street + F - .5, .9, .6, pale, m => part === shops ? m[1] > 405 : m[1] > 415); solids.push({ ring: part, top: street + F - .05 }); decks.push({ ring: part, at: () => street + F }) }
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
  const steps: [number, number, number, number][] = [[418.6, 405.4, street, street + F], [405.4, 393, street + F, street + F], [393, 361, street + F, field], [361, 331, field, field], [331, 304.6, field, campus]]
  const level = (_: number, z: number) => { if (z >= 418.6) return street; for (const [a, d, y0, y1] of steps) if (z <= a && z >= d) return y0 + (y1 - y0) * (a - z) / (a - d); return campus }
  for (const [i, [a, d, y0, y1]] of steps.entries()) {
    const xa = i ? X0 : -362.6, xb = i ? X1 : -342.6, W = xb - xa, mid = (xa + xb) / 2, n = y1 > y0 ? Math.round((y1 - y0) / .17) : 1, dz = (a - d) / n; decks.push({ ring: rect(xa, d, xb, a), at: level })
    for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 1) / n; b.box(W, y - street + 2, dz + .02, mid, (y + street - 2) / 2, a - dz * (i + .5), i % 2 ? '#d2cec2' : '#c9c5b8') }
    if (y1 > y0) for (const x of [xa + W / 3, xa + W * 2 / 3]) { const len = Math.hypot(a - d, y1 - y0), rail = new THREE.BoxGeometry(.07, .07, len).rotateX(Math.atan2(y1 - y0, a - d)).translate(x, (y0 + y1) / 2 + 1, (a + d) / 2); b.add(rail, '#9aa3a4'); for (let i = 0; i <= 6; i++) b.box(.05, 1, .05, x, y0 + (y1 - y0) * i / 6 + .5, a - (a - d) * i / 6, '#9aa3a4') }
  }
  // 계단 옆 비스듬한 풀밭
  const green = new THREE.BufferGeometry(), hill = [[-342.6, street + F + .3, 405.6], [-351, street + .3, 418.6], [-342.6, street + .3, 418.6]]; green.setAttribute('position', new THREE.Float32BufferAttribute(hill.flat(), 3)); green.computeVertexNormals(); b.add(green, '#7c9f58')

  return { meshes: [...meshes, ...b.finish()], base: street, top: roofW + 2.2, roof: field, decks, solids }
}
