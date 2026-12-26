import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'
import { inRing, middle } from './geo'

/** 둘레 집들의 옥상. 항공사진에서 보이는 것들(옥탑방, 물탱크, 화분, 실외기, 차양, 태양광, 빨래)을 집 번호로 고르게 섞는다. 자리는 장식.
 *  full이 아니면(캠퍼스에서 80m 밖) 셋에 하나만 잔물건까지 놓는다 */
export function rooftop(b: Builder, ring: Point[], top: number, i: number, wall: string, full = true) {
  const c = middle(ring); let u: Point = [1, 0], long = 0
  ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > long) { long = d; u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d] } })
  const v: Point = [-u[1], u[0]], yaw = -Math.atan2(u[1], u[0]), across = (a: Point) => ring.map(p => (p[0] - c[0]) * a[0] + (p[1] - c[1]) * a[1]), U = across(u), V = across(v), [u0, u1, v0, v1] = [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)]
  const at = (m: number, n: number): Point => [c[0] + u[0] * m + v[0] * n, c[1] + u[1] * m + v[1] * n], fits = (m: number, n: number, w: number, d: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([e, f]) => inRing(...at(m + e * (w / 2 + .3), n + f * (d / 2 + .3)), ring))
  const box = (m: number, n: number, w: number, d: number, h0: number, h1: number, tone: string) => { const [x, z] = at(m, n); b.box(w, h1 - h0, d, x, top + (h0 + h1) / 2, z, tone, yaw) }
  const y = -.33, flip = i % 2 ? 1 : -1, flop = i % 4 > 1 ? 1 : -1, W = 2.7 + i * 3 % 4 * .4, D = 2.5 + i * 5 % 3 * .35, H = 2 + i % 3 * .2
  let hut: [number, number] | null = null
  for (const k of [.3, .2, .08, 0]) { const m = flip * (flip > 0 ? u1 : -u0) * k * 2, n = flop * (flop > 0 ? v1 : -v0) * k * 2; if (fits(m, n, W, D)) { hut = [m, n]; break } }
  if (hut) { // 계단실: 얇은 지붕판과 문, 작은 창
    const [m, n] = hut, inward = -flip; box(m, n, W, D, y, H, i % 5 === 2 ? '#d8d4c9' : wall); box(m, n, W + .5, D + .5, H, H + .16, ['#b5b2a9', '#8f938f', '#5f8a74', '#c9c6bd'][i % 4]); if (full) { box(m + inward * W / 2, n - D * .15, .1, .95, y, 1.75, ['#5a6f78', '#8a5a44', '#7d8587', '#3f6a5a'][i % 4]); box(m, n - flop * D / 2, .95, .1, .7, 1.45, '#56666b') }
    if (i % 3 === 0) { const [x, z] = at(m + .3 * flip, n); b.add(new THREE.CylinderGeometry(.72, .78, 1.15, full ? 10 : 7, 1, true).translate(x, top + H + .75, z), ['#e0c14c', '#5d8fc0', '#d9dbd6'][i % 9 / 3 | 0]); b.add(new THREE.ConeGeometry(.74, .22, full ? 10 : 7, 1, true).translate(x, top + H + 1.43, z), ['#cfae3a', '#4c7cab', '#c4c7c1'][i % 9 / 3 | 0]) }
  }
  if (!full && i % 3) return
  const [hm, hn] = hut ?? [0, 0], m = hut ? -hm * .75 : 0, n = hut ? -hn * .75 : 0, free = (a: number, e: number, w: number, d: number) => fits(a, e, w, d) && !(hut && Math.abs(a - hm) < (w + W) / 2 + .2 && Math.abs(e - hn) < (d + D) / 2 + .2)
  const kind = i * 7 % 8
  if (kind < 3) for (let k = 0; k < 4; k++) { const a = m + (k - 1.5) * 1.35, e = flop > 0 ? v0 + .75 : v1 - .75; if (!free(a, e, 1.1, .45)) continue; box(a, e, 1.15, .42, y, .12, ['#9a5a40', '#5f4a3c', '#7f8582'][(i + k) % 3]); const [x, z] = at(a, e); b.add(new THREE.IcosahedronGeometry(.5, 0).scale(1.05, .6 + k * 3 % 4 * .16, .55).rotateY(yaw).translate(x, top + .36, z), ['#567c3e', '#6b9048', '#466b38'][(i + k * 2) % 3]) } // 텃밭 화분
  if (kind === 1 || kind === 5) for (let k = 0; k < 3; k++) { const a = m + (k - 1) * 1.15; if (free(a, n, .85, .4)) { box(a, n, .85, .36, y + .1, .42, '#dcddd9'); box(a - .1, n + .19, .5, .04, y + .18, .34, '#858b8b') } } // 실외기
  if (kind === 2 && free(m, n, 2.8, 2.2)) { for (const [e, f] of [[-1.3, -1], [1.3, -1], [1.3, 1], [-1.3, 1]]) box(m + e, n + f, .1, .1, y, 1.95, '#7b7f7d'); box(m, n, 3, 2.4, 1.95, 2.05, ['#5f9a7c', '#c9a35a', '#a9c4cc'][i % 3]); box(m, n, 1.5, .8, .2, .27, '#a67c50'); for (const f of [-.62, .62]) box(m, n + f, 1.4, .3, y + .3, .06, '#8a6844') } // 차양 아래 평상
  if (kind === 4) for (let k = 0; k < 3; k++) { const a = m + (k - 1) * 1.25; if (!free(a, n, 1.1, 1.9)) continue; const [x, z] = at(a, n); b.add(new THREE.BoxGeometry(1.15, .06, 1.9).rotateX(-.42).rotateY(yaw).translate(x, top + .5, z), '#27395a'); box(a, n - .6, .06, .06, y, .7, '#8f9594') } // 태양광
  if (kind === 6 && free(m, n, 3.4, .5)) { for (const e of [-1.6, 1.6]) box(m + e, n, .07, .07, y, 1.5, '#8f9594'); box(m, n, 3.2, .03, 1.42, 1.45, '#d9dbd8'); for (let k = 0; k < 4; k++) box(m - 1.2 + k * .8, n, .6, .04, .62 + k % 2 * .2, 1.42, ['#eceae2', '#7fa0c4', '#d98a8a', '#e6cf86'][(k + i) % 4]) } // 빨래
}

/** 네 모서리 낮은 집의 모임지붕 */
export function hipped(b: Builder, ring: Point[], top: number, i: number) {
  const c = middle(ring), grow = (f: number) => ring.map((p): Point => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]), tone = ['#7c4a3b', '#565b5e', '#8a5a42', '#4f6b62'][i % 4]
  const a = ring.reduce((s, p, k) => { const q = ring[(k + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0), up = a < 0 ? (r: Point[]) => r : (r: Point[]) => [...r].reverse()
  b.volume(grow(1.07), top - .3, top - .05, '#cfc9bb'); b.loft(up(grow(1.07)), up(grow(.22)), top - .05, top + 1.9, tone); b.volume(grow(.22), top + 1.85, top + 1.95, tone)
}
