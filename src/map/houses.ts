import type { Point } from './campus'
import type { Kit } from './yards'

/** 종합관 뒤 언덕 위 주택 여섯 채. 자리는 항공사진, 층수와 벽은 2025년 골목 거리뷰, 뒷면 창은 어림.
 *  ring은 서북 모서리부터 시계 방향 */
interface House { ring: [Point, Point, Point, Point]; floors: number; wall: string; roof: string; trim: string; hut?: string; mansard?: true }
export const BACK_HOUSES: House[] = [
  { ring: [[-420, 238.5], [-396, 234], [-395, 242.4], [-420, 249.6]], floors: 3, wall: '#d8cbb6', roof: '#dfe0dc', trim: '#e6e2d8', hut: '#d5d2c8' },
  { ring: [[-406, 219.4], [-396.4, 217.6], [-395.4, 223.6], [-405, 226]], floors: 3, wall: '#a5a6a4', roof: '#d9dad6', trim: '#c4c5c2' },
  { ring: [[-388, 219], [-381.6, 217.2], [-380.4, 222.4], [-386.6, 224.4]], floors: 3, wall: '#c9c4b8', roof: '#5f8f70', trim: '#dcd8cd', hut: '#c9c4b8' },
  { ring: [[-387.4, 232], [-379.6, 230.6], [-378, 238.6], [-386.4, 241]], floors: 2, wall: '#6f5248', roof: '#d6d7d3', trim: '#dedbd2', hut: '#e2dfd6' },
  { ring: [[-377, 230.2], [-369.6, 228.2], [-368.2, 237.8], [-375.8, 240.2]], floors: 3, wall: '#7d5a4d', roof: '#6d9a7b', trim: '#4f3b36', hut: '#e4e6e4', mansard: true },
  { ring: [[-367.4, 230.4], [-360.4, 228.4], [-358, 238.2], [-365.6, 239.4]], floors: 1, wall: '#77564a', roof: '#4b4d4e', trim: '#8d8a83' },
]

export function backHouses(k: Kit) {
  for (const { ring, floors, wall, roof, trim, hut, mansard } of BACK_HOUSES) {
    const levels = ring.map(p => k.soil(...p)), base = Math.min(...levels), high = Math.max(...levels), top = high + floors * 3 + .4
    const inset = (d: number): Point[] => { const c: Point = [ring.reduce((s, p) => s + p[0], 0) / 4, ring.reduce((s, p) => s + p[1], 0) / 4]; return ring.map(([x, z]): Point => { const far = Math.hypot(x - c[0], z - c[1]), f = (far - d) / far; return [c[0] + (x - c[0]) * f, c[1] + (z - c[1]) * f] }) }
    k.b.volume(ring, base - 1.5, top, wall); k.b.volume(inset(-.25), top, top + .22, trim); k.blocks.push({ ring, top: top + 1, bottom: base - 2 })
    if (mansard) { k.b.volume(inset(.3), top + .22, top + 2.2, '#5a3f3a'); k.b.volume(inset(.6), top + 2.2, top + 2.3, roof) } else { k.b.volume(inset(.35), top + .22, top + .3, roof); for (let i = 0; i < 4; i++) { const p = inset(.1)[i], q = inset(.1)[(i + 1) % 4], d = Math.hypot(q[0] - p[0], q[1] - p[1]); k.b.box(d, .75, .14, (p[0] + q[0]) / 2, top + .6, (p[1] + q[1]) / 2, trim, -Math.atan2(q[1] - p[1], q[0] - p[0])) } }
    if (hut) { const [a, c] = [ring[0], ring[2]], x = a[0] * .62 + c[0] * .38, z = a[1] * .62 + c[1] * .38, y = top + (mansard ? 2.3 : .3); k.b.box(2.8, 2.3, 2.6, x, y + 1.15, z, hut, -Math.atan2(ring[1][1] - a[1], ring[1][0] - a[0])); k.b.box(3.1, .14, 2.9, x, y + 2.35, z, trim, -Math.atan2(ring[1][1] - a[1], ring[1][0] - a[0])) }
    for (let i = 0; i < 4; i++) { // 벽마다 창
      const p = ring[i], q = ring[(i + 1) % 4], d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], o: Point = [u[1], -u[0]], yaw = -Math.atan2(u[1], u[0]), n = Math.max(1, Math.round(d / 3.6))
      const put = (s: number, out: number, w: number, y0: number, y1: number, tone: string) => k.b.box(w, y1 - y0, .08, p[0] + u[0] * s + o[0] * out, (y0 + y1) / 2, p[1] + u[1] * s + o[1] * out, tone, yaw)
      for (let f = 0; f < floors; f++) { const y = high + f * 3; for (let j = 0; j < n; j++) { const s = d * (j + .5) / n, w = i % 2 ? 1.1 : 1.7; put(s, .02, w + .16, y + .95, y + 2.25, '#d9dad6'); put(s, .05, w, y + 1.03, y + 2.17, (f + j) % 3 ? '#5e6e70' : '#7d8c8a'); put(s, .07, .06, y + 1.03, y + 2.17, '#d9dad6') } if (f) put(d / 2, .02, d, y - .1, y + .06, trim) }
    }
  }
}
