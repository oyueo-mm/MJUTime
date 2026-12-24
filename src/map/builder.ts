import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from './campus'

export const toShape = (ring: Point[]) => new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))
/** 유리로 다루는 색. 낮엔 하늘을 비추고 밤엔 안에서 불이 켜진다. */
const GLASS = new Set(['#7fb2b4', '#5f868c', '#3d6167', '#7fb4d0', '#8cc0c4', '#8fb4c4'])
export const glow = '#ffcf8a'

/** 색을 꼭짓점에 담아 건물마다 한두 번만 그리는 조립기. */
export class Builder {
  private readonly parts: Record<'solid' | 'glass', THREE.BufferGeometry[]> = { solid: [], glass: [] }
  add(geometry: THREE.BufferGeometry, color: string) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry; if (flat !== geometry) geometry.dispose()
    flat.deleteAttribute('uv')
    const count = flat.getAttribute('position').count, { r, g, b } = new THREE.Color(color), values = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) { values[i * 3] = r; values[i * 3 + 1] = g; values[i * 3 + 2] = b }
    flat.setAttribute('color', new THREE.BufferAttribute(values, 3)); this.parts[GLASS.has(color) ? 'glass' : 'solid'].push(flat)
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, angle = 0) { this.add(new THREE.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z), color) }
  volume(shape: Point[] | THREE.Shape, bottom: number, top: number, color: string) {
    if (Array.isArray(shape) && shape.length < 3) return
    this.add(new THREE.ExtrudeGeometry(Array.isArray(shape) ? toShape(shape) : shape, { depth: top - bottom, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, bottom, 0), color)
  }
  /** 아래와 위 윤곽이 다른 덩어리(벌어지는 벽) */
  loft(lower: Point[], upper: Point[], bottom: number, top: number, color: string) {
    const values: number[] = []
    lower.forEach((a, i) => { const j = (i + 1) % lower.length, b = lower[j], c = upper[j], d = upper[i]; values.push(a[0], bottom, a[1], b[0], bottom, b[1], c[0], top, c[1], a[0], bottom, a[1], c[0], top, c[1], d[0], top, d[1]) })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); this.add(g, color)
  }
  finish() {
    const meshes = (['solid', 'glass'] as const).filter(kind => this.parts[kind].length).map(kind => {
      const merged = mergeGeometries(this.parts[kind]); this.parts[kind].forEach(part => part.dispose())
      const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial(kind === 'glass' ? { vertexColors: true, roughness: .16, metalness: .45, emissive: glow, emissiveIntensity: 0 } : { vertexColors: true, roughness: .85 }))
      mesh.userData.glass = kind === 'glass'; return mesh
    })
    this.parts.solid = []; this.parts.glass = []; return meshes
  }
}
