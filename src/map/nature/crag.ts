import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit } from '../yards'

const TONES = ['#868784', '#9a9a95', '#737472', '#a5a39d', '#8b8983', '#7c7d7b', '#958c7e'], GAP = '#2f302e'
/** 모서리를 깎고 앞면을 울퉁불퉁하게 만든 돌덩이 */
function block(w: number, h: number, d: number, seed: number) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 1), i4 = g.index!, keep = g.groups.filter((_, i) => i !== 3 && i !== 5).flatMap(q => Array.from(i4.array.slice(q.start, q.start + q.count))); g.setIndex(keep); g.clearGroups() // 바닥과 뒷면은 안 보인다
  const p = g.getAttribute('position'), r = (i: number, s: number) => Math.sin(i * 12.9 + s * 78.2 + seed * 3.17) * .5
  for (let i = 0; i < p.count; i++) { // 같은 자리의 점은 같이 움직인다
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], id = Math.round((x + 1) * 4 + (y + 1) * 40 + (z + 1) * 400), corner = x && y ? .8 : 1, front = z > 0
    p.setXYZ(i, (x * corner + r(id, 1) * .1) * w, (y * corner + r(id, 2) * .1) * h, z * d + (front ? r(id, 3) * .42 - (corner < 1 ? .16 : 0) : 0)) }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat
}
/** 큰 자연석을 낱낱이 쌓은 축대. 기둥마다 한 덩이로 서거나 두세 덩이로 포개지고, 틈은 어둡고 풀이 난다. out은 길 쪽 */
export function crag(k: Kit, path: Point[], out: Point, tall = 3.9) {
  let i = 0; for (let j = 1; j < path.length; j++) {
    const [a, c] = [path[j - 1], path[j]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = u[1] * out[0] - u[0] * out[1] > 0 ? [u[1], -u[0]] : [-u[1], u[0]], yaw = Math.atan2(n[0], n[1]), at = (m: number, o: number): Point => [a[0] + u[0] * m + n[0] * o, a[1] + u[1] * m + n[1] * o]
    { const p = at(0, -.3), q = at(d, -.3); k.lean(p, q, .5, k.y(...at(0, .6)) + tall - .7, k.y(...at(d, .6)) + tall - .7, GAP, undefined, { from: Math.min(k.y(...at(0, .6)), k.y(...at(d, .6))) - 1 }) }
    if (j > 1) { const p = at(0, .1), h = tall * .96; k.b.add(block(1.7, h, 1.3, i + .5).rotateY(yaw).translate(p[0], k.y(...at(0, .6)) - .3 + h / 2, p[1]), 'rock' + TONES[j % 6]) } // 꺾이는 자리를 메운다
    const count = Math.max(1, Math.round(d / 2.2)), step = d / count
    for (let m = 0; m < count; m++, i++) {
      const r = (s: number) => Math.abs(Math.sin(i * s + 1.3)), y = k.y(...at((m + .5) * step, .6)) - .3, top = tall * (.92 + r(5.3) * .2), split = r(3.7), parts = split > .74 ? [1] : split > .3 ? [.42 + r(8.8) * .22] : [.3 + r(2.9) * .1, .66 + r(6.6) * .08]; if (parts[0] !== 1) parts.push(1)
      let low = 0; for (const [e, f] of parts.entries()) { const h = (f - low) * top, w = step * (.95 + r(4.1 + e) * .1), s = i * 5 + e, p = at((m + .5) * step + (r(7.7 + e) - .5) * .22, .1 - (low + f) * .22 + r(9.3 + e) * .22)
        k.b.add(block(w, h * 1.02, 1.25, s).rotateX(-.07).rotateZ((r(1.9 + e) - .5) * .12).rotateY(yaw).translate(p[0], y + low * top + h / 2, p[1]), 'rock' + TONES[Math.floor(r(11.1 + e * 3) * 6.99)])
        if (f < 1 && r(6.1 + e) > .45) { const q = at((m + r(2.3)) * step, .72 - f * .3); k.grow(q[0], y + f * top - .25, q[1], 4, .32 + r(4.9) * .28) } low = f }
      if (i % 2) { const q = at((m + .5) * step, .15); k.grow(q[0], y + top - .45, q[1], 4, .75 + r(3.1) * .5) }
    }
    const mid = at(d / 2, .1); k.solid(mid[0], mid[1], d, 1.3, -Math.atan2(u[1], u[0]), Math.max(k.y(...a), k.y(...c)) + tall, Math.min(k.y(...a), k.y(...c)) - 1)
  }
}
