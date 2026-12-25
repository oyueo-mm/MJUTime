import * as THREE from 'three'
import type { Builder } from '../builder'
import type { Point } from '../campus'

/** 벽 하나를 기준으로 한 좌표. m은 a에서 c쪽으로 간 거리, k는 안쪽으로 들어간 거리(바깥은 음수), h는 바닥 y0에서 잰 높이 */
export function side(a: Point, c: Point, inside: Point, y0 = 0) {
  const long = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / long, (c[1] - a[1]) / long], s = (inside[0] - a[0]) * -u[1] + (inside[1] - a[1]) * u[0] > 0 ? 1 : -1, n: Point = [-u[1] * s, u[0] * s], yaw = -Math.atan2(u[1], u[0])
  const at = (m: number, k = 0): Point => [a[0] + u[0] * m + n[0] * k, a[1] + u[1] * m + n[1] * k]
  /** 벽에 붙은 상자. 벽 속에 묻히는 뒷면은 그리지 않는다 */
  const slab = (b: Builder, m0: number, m1: number, h0: number, h1: number, k0: number, k1: number, tone: string) => { const [x, z] = at((m0 + m1) / 2, (k0 + k1) / 2), g = new THREE.BoxGeometry(m1 - m0, h1 - h0, Math.abs(k1 - k0)), index = Array.from(g.index!.array), cut = s > 0 ? 24 : 30; index.splice(cut, 6); g.setIndex(index); b.add(g.rotateY(yaw).translate(x, y0 + (h0 + h1) / 2, z), tone) }
  return {
    long, u, n, yaw, at, y0,
    /** 네모 고리 */
    quad: (m0: number, m1: number, k0: number, k1: number): Point[] => [at(m0, k0), at(m1, k0), at(m1, k1), at(m0, k1)],
    /** 상자: m0~m1, h0~h1, k0~k1 */
    box(b: Builder, m0: number, m1: number, h0: number, h1: number, k0: number, k1: number, tone: string) { const [x, z] = at((m0 + m1) / 2, (k0 + k1) / 2); b.box(m1 - m0, h1 - h0, Math.abs(k1 - k0), x, y0 + (h0 + h1) / 2, z, tone, yaw) },
    /** 벽을 마주 보고 그린 모양 [m, h]를 k0~k1 두께로 */
    prism(b: Builder, shape: Point[], k0: number, k1: number, tone: string) {
      // 두께 축은 u와 위쪽에서 오른손 방향으로 정해지므로, 안쪽이 그 반대면 뒤집어 놓는다
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(shape.map(([m, h]) => new THREE.Vector2(m, h))), { depth: k1 - k0, bevelEnabled: false }).translate(0, 0, s > 0 ? k0 : -k1)
      g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(u[0], 0, u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-u[1], 0, u[0])).setPosition(a[0], y0, a[1])); b.add(g, tone)
    },
    /** 유리창: 테두리, 유리, 세로 살. split은 살 자리(0~1), shade는 깊이 들어간 창 위쪽 그늘 */
    window(b: Builder, m: number, h: number, w: number, tall: number, o: { split?: number[]; rows?: number[]; frame?: string; glass?: string; edge?: number; k?: number; shade?: boolean } = {}) {
      const k = o.k ?? 0, e = o.edge ?? .08, f = o.frame ?? '#e6e8e6'; slab(b, m - w / 2 - e, m + w / 2 + e, h - e, h + tall + e, k - .05, k + .05, f); slab(b, m - w / 2, m + w / 2, h, h + tall, k - .07, k + .04, `glass${o.glass ?? '#3d6167'}`); if (o.shade) slab(b, m - w / 2, m + w / 2, h + tall - .16, h + tall, k - .08, k, '#23292d')
      for (const v of o.split ?? []) slab(b, m - w / 2 + w * v - .035, m - w / 2 + w * v + .035, h, h + tall, k - .1, k, f); for (const v of o.rows ?? []) slab(b, m - w / 2, m + w / 2, h + tall * v - .03, h + tall * v + .03, k - .1, k, f)
    },
  }
}
export type Side = ReturnType<typeof side>
/** 원호 위의 점들. 각도는 도, +x에서 +z 쪽으로 */
export const arc = (x: number, z: number, r: number, from: number, to: number, n: number): Point[] => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [x + r * Math.cos(t), z + r * Math.sin(t)] })
