import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit } from '../yards'

/** 울타리에 친 그물. 비치는 면 하나로 그린다 */
export function net(k: Kit, lines: Point[][], h: number, color: string, opacity: number) {
  const v: number[] = []
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 8)), at = (t: number): Point => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]
    for (let s = 0; s < n; s++) { const p = at(s / n), q = at((s + 1) / n), yp = k.y(...p), yq = k.y(...q), quad = [[p[0], yp + .1, p[1]], [q[0], yq + .1, q[1]], [q[0], yq + h, q[1]], [p[0], yp + h, p[1]]]; for (const j of [0, 1, 2, 0, 2, 3]) v.push(...quad[j]) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals()
  k.out.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })))
}
