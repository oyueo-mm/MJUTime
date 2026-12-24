import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'
import { plate } from './plate'
import { slab } from './works'

/** 생활관 위쪽. 2018년 드론 영상과 최근 항공사진(흰 옥상)을 견줬다. 서쪽은 꼭대기까지 벽돌, 동쪽은 하얀 판벽 위로 콘크리트 테가 돈다. 갈라지는 자리는 창 칸으로 어림 */
const J: Point = [-319.5, 240.6]
export const DORM_WEST = (r: Point[]): Point[] => [J, r[10], r[11], r[12], r[13]]
export const DORM_EAST = (r: Point[]): Point[] => [...r.slice(0, 10), J, ...r.slice(13)]
export const DORM_HOUSE: Point[] = [[-322.2, 222.6], [-314.9, 216.7], [-307.3, 224.8], [-314.6, 230.7]]
const mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
const long = (a: Point, c: Point) => Math.hypot(c[0] - a[0], c[1] - a[1])
/** 서쪽 끝 승강기 탑 */
export const DORM_TOWER = (r: Point[]): Point[] => [mix(r[12], r[11], -.03), mix(r[11], r[12], -.03), mix(r[11], r[10], .32), mix(r[12], r[13], .24)]

export function dormTop(b: Builder, r: Point[], high: number, top: number): THREE.Mesh[] {
  const FIN = '#cbc5ba', BRIM = '#9b948a', outer = [...r.slice(1, 10), J], inner = [r[13], r[14], r[15], r[16], r[0]]
  for (const line of [outer, inner]) for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], c = line[i], d = long(a, c), n = Math.max(1, Math.round(d / 3.6)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), end = i === line.length - 1 ? 0 : .5 / d
    b.add(slab(mix(a, c, -.4 / d), mix(a, c, 1 + end), 1.25, [top + 1.05, top + 1.05], [top + 1.45, top + 1.45]), BRIM); b.add(slab(a, c, .24, [top - .1, top - .1], [top + .55, top + .55]), FIN)
    for (let k = 0; k <= n; k++) { const [x, z] = mix(a, c, k / n); b.box(.28, top + 1.1 - high - .2, .62, x, (top + 1.3 + high) / 2, z, FIN, yaw) }
  }
  const rail = (a: Point, c: Point) => { const d = long(a, c), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), m = mix(a, c, .5); for (const h of [.4, .75, 1.1]) b.box(d, .05, .05, m[0], top + h, m[1], '#a9b3ae', yaw); for (let k = 0; k <= d / 1.8; k++) { const [x, z] = mix(a, c, k * 1.8 / d); b.box(.05, 1.1, .05, x, top + .55, z, '#a9b3ae') } }
  rail(J, r[10]); rail(r[10], mix(r[10], r[11], .68)); b.add(slab(mix(r[12], r[13], .3), mix(r[12], r[13], .95), .9, [top + 1.1, top + 1.1], [top + 1.4, top + 1.4]), BRIM); for (let k = 0; k < 6; k++) { const [x, z] = mix(r[12], r[13], .3 + k * .13); b.box(.24, 1.2, .24, x, top + .55, z, FIN) }
  // 실외기와 환기통
  const cooler = (x: number, z: number, yaw: number, h = 1.5) => { b.box(.95, h, .5, x, top + h / 2 + .1, z, '#e4e5e2', yaw); for (const v of h > 1.3 ? [.45, 1.05] : [.6]) b.box(.55, .5, .54, x, top + v + .1, z, '#8f9594', yaw) }
  const vent = (x: number, z: number, yaw: number) => { b.box(1.8, .55, .9, x, top + .28, z, '#c9cbc6', yaw); for (const v of [-.45, .45]) { const px = x + v * Math.cos(yaw), pz = z - v * Math.sin(yaw); b.add(new THREE.CylinderGeometry(.2, .2, .5, 8).translate(px, top + .75, pz), '#d9dbd9'); b.add(new THREE.SphereGeometry(.27, 8, 6).translate(px, top + 1.02, pz), '#bfc4c4') } }
  { const a = r[10], c = mix(r[10], r[11], .62), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let i = 0; i < 8; i++) { const [x, z] = mix(a, c, i / 8); cooler(x + .3, z - 1.4, yaw) } for (let i = 0; i < 9; i++) for (const v of [0, .9]) cooler(-325 - i * 1.05 + v * .3, 229.6 + i * .32 + v, yaw + .1, i % 3 ? 1.6 : 1.2) }
  for (const [x, z, yaw] of [[-292.6, 187.4, 0], [-288.4, 188.2, 0], [-292.8, 194, -.2], [-288.6, 195.4, -.2], [-294.2, 200.6, -.4], [-290, 203, -.4], [-298.4, 208.4, -.7], [-294.4, 212, -.7], [-302.8, 215.6, -.9], [-299.6, 219.6, -.9], [-317, 234.4, -.5], [-326.4, 236.6, -.35], [-331.6, 239.6, -.2], [-335.4, 237.4, -.2]] as const) vent(x, z, yaw)
  for (let i = 0; i < 9; i++) for (const v of [0, 1.2]) cooler(-295.4 + v, 179.4 + i * 1.15, Math.PI / 2, 1.5)
  // 옥탑 접시 안테나와 창
  { const h = top + 3.7, [p, q] = [DORM_HOUSE[3], DORM_HOUSE[2]], yaw = -Math.atan2(q[1] - p[1], q[0] - p[0]); for (const [f, w] of [[.3, .5], [.52, 1.7], [.72, .5]]) { const [x, z] = mix(p, q, f); b.box(w, .8, .16, x, top + 2.3, z, '#3b4246', yaw) }
    for (const [x, z, s] of [[-316.4, 227.8, .75], [-314.6, 228.6, .95]]) { b.add(new THREE.SphereGeometry(s, 14, 6, 0, Math.PI * 2, 0, .9).rotateX(Math.PI * .62).translate(x, h + .9, z), '#dedcd6'); b.box(.08, 1, .08, x, h + .4, z, '#8d9391') } }
  const eight = plate('8', 2.1, '#4c70b0'), a = r[8], c = r[7], d = long(a, c), m = mix(a, c, .78), n = [-(c[1] - a[1]) / d, (c[0] - a[0]) / d]; eight.position.set(m[0] + n[0] * .42, top - .65, m[1] + n[1] * .42); eight.rotation.y = Math.atan2(n[0], n[1])
  return [eight]
}
