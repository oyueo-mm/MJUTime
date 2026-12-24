import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clip, type Ground } from './geo'
import type { Point } from './campus'

/** 색상별로 모아 한 번에 그리는 조립기. */
export class Builder {
  private parts = new Map<string, THREE.BufferGeometry[]>()
  add(geometry: THREE.BufferGeometry, color: string) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    if (flat !== geometry) geometry.dispose()
    flat.deleteAttribute('uv')
    this.parts.set(color, [...this.parts.get(color) ?? [], flat])
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, angle = 0) {
    this.add(new THREE.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z), color)
  }
  volume(shape: Point[] | THREE.Shape, bottom: number, top: number, color: string) {
    if (Array.isArray(shape) && shape.length < 3) return
    this.add(new THREE.ExtrudeGeometry(Array.isArray(shape) ? toShape(shape) : shape, { depth: top - bottom, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, bottom, 0), color)
  }
  finish() {
    const meshes = [...this.parts].map(([color, parts]) => {
      const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color, roughness: .8 }))
      parts.forEach(part => part.dispose()); return mesh
    })
    this.parts.clear(); return meshes
  }
}
export const toShape = (ring: Point[]) => new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))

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

/** 방목학술정보관: 열린 중정 위로 유리 띠가 지나가는 형태. 치수는 추정. */
export function buildBangmok(ring: Point[], ground: Ground) {
  const base = Math.max(...ring.map(p => ground.at(...p))), low = Math.min(...ring.map(p => ground.at(...p))), height = 15, f = 3.75
  const b = new Builder(), white = '#f1f1ea', glass = '#7fb2b4'
  const south = clip(ring, 1, 222, true), north = clip(ring, 1, 201, false), spine = clip(clip(clip(ring, 0, -193, true), 1, 201, true), 1, 222, false)
  b.volume(rounded(ring), low - 1, base + f, '#3d6167')
  for (const part of [south, north, spine]) b.volume(rounded(part), base + f, base + height - .1, glass)
  const roof = rounded(ring), hole = new THREE.Path()
  hole.moveTo(-216, -202); hole.lineTo(-197, -202); hole.quadraticCurveTo(-188, -212, -197, -222); hole.lineTo(-216, -222); hole.closePath(); roof.holes.push(hole)
  b.volume(roof, base + height - 2.6, base + height, glass); b.volume(roof, base + height, base + height + .3, white)
  const facade = (part: Point[], bottom: number, top: number) => {
    const points = rounded(part).getPoints(5)
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], c = points[i + 1], dx = c.x - a.x, dz = a.y - c.y, length = Math.hypot(dx, dz), angle = -Math.atan2(dz, dx)
      if (length < .15) continue
      for (let y = bottom; y <= top + .01; y += f) b.box(length, .22, .3, (a.x + c.x) / 2, base + y, -(a.y + c.y) / 2, white, angle)
      const bays = Math.max(1, Math.round(length / 2))
      for (let n = 0; n < bays; n++) { const t = (n + .5) / bays; b.box(.12, top - bottom, .24, a.x + dx * t, base + (bottom + top) / 2, -a.y + dz * t, '#c4dbd4', angle) }
    }
  }
  for (const part of [south, north, spine]) facade(part, f, height)
  for (const [x, z] of [[-217, 202], [-216, 219]]) b.add(new THREE.CylinderGeometry(.65, .65, height - 2.6, 12).translate(x, base + (height - 2.6) / 2, z), white)
  b.box(18, .25, 12, -207, base + f + .1, 211, '#b9af94')
  b.volume(rounded(south.map(([x, z]) => [-200 + (x + 200) * .82, 238 + (z - 238) * .78])), base + height + .3, base + height + .45, '#8aa87a')
  return { meshes: b.finish(), base, top: base + height }
}

/** MCC: 서쪽 베리타스홀(높음), 동쪽 코이노니아홀(옥상 운동장), 가운데 계단. 치수는 추정. */
export function buildMcc(ring: Point[], ground: Ground) {
  const base = ground.at(-360, 415) + .3, f = 3.8, b = new Builder(), glass = '#5f868c', white = '#efeee2'
  const campusLevel = ground.at(-362, 306) + .1
  const piece = (x0: number, x1: number, z0: number, z1: number) => clip(clip(clip(clip(ring, 0, x0, true), 0, x1, false), 1, z0, true), 1, z1, false)
  const west = piece(-435, -378, 302, 417), east = piece(-347, -239, 302, 417), tall = piece(-435, -378, 302, 365)
  for (const part of [west, east]) { b.volume(part, base - 4, base + 2 * f, glass); for (const n of [1, 2]) b.volume(part, base + n * f, base + n * f + .35, white) }
  b.volume(tall, base + 2 * f, base + 4 * f, glass); for (const n of [3, 4]) b.volume(tall, base + n * f, base + n * f + .35, white)
  b.volume(west, base + 2 * f + .35, base + 2 * f + .6, '#8fae7c'); b.volume(tall, base + 4 * f + .35, base + 4 * f + .6, '#8fae7c'); b.volume(east, base + 2 * f + .35, base + 2 * f + .6, '#b9b8a6')
  for (const [part, isWest] of [[west, true], [east, false]] as const) part.forEach((u, i) => {
    const v = part[(i + 1) % part.length], dx = v[0] - u[0], dz = v[1] - u[1], length = Math.hypot(dx, dz), floors = isWest && Math.max(u[1], v[1]) <= 366 ? 4 : 2, count = Math.ceil(length / 4)
    for (let n = 0; n < count; n++) b.box(.55, f * floors, .65, u[0] + dx * (n + .5) / count, base + f * floors / 2, u[1] + dz * (n + .5) / count, '#dedfd0', -Math.atan2(dz, dx))
  })
  b.box(26, 2.6, 12, -409, base + 4 * f + 1.8, 324, '#9dacab'); b.box(29, .4, 14, -409, base + 4 * f + 3.3, 324, white)
  const field = base + 2 * f + .75
  b.volume(piece(-341, -265, 308, 358), field, field + .2, '#5f9e6d')
  for (const x of [-337, -303, -269]) b.box(.3, .06, 43, x, field + .24, 333, '#fff')
  for (const z of [311.5, 354.5]) b.box(68, .06, .3, -303, field + .24, z, '#fff')
  b.add(new THREE.RingGeometry(5.8, 6.1, 40).rotateX(-Math.PI / 2).translate(-303, field + .27, 333), '#fff')
  for (const z of [308, 358]) { for (let x = -342; x <= -264; x += 6) b.box(.15, 3, .15, x, field + 1.5, z, '#9aaea6'); b.box(78, .1, .1, -303, field + 3, z, '#9aaea6') }
  const stair = (z0: number, z1: number, y0: number, y1: number, count: number) => {
    const depth = (z0 - z1) / count
    for (let n = 0; n < count; n++) b.box(30, Math.abs(y1 - y0) / count + .4, depth + .15, -362.5, y0 + (y1 - y0) * (n + .5) / count, z0 - depth * (n + .5), '#dcdacb')
  }
  stair(414, 381, base + .2, base + f, 18); b.box(30, .4, 12, -362.5, base + f, 375, '#dcdacb')
  stair(369, 333, base + f, base + 2 * f, 18); stair(333, 304, base + 2 * f, campusLevel, 12)
  b.volume(piece(-388, -305, 389, 417), base - .1, base + .15, '#d7ceb7')
  return { meshes: b.finish(), base, top: base + 4 * f }
}
