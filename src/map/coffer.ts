import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'

/** 움푹한 콘크리트 틀 한 칸. blank는 창 없는 칸, flat은 파이지 않은 칸 */
export interface Cell { tone: string; kind?: 'window' | 'blank' | 'flat' | 'louver' }
type Spot = [m: number, y: number, out: number]
const JOINT = '#33322f', FRAME = '#5b5752', shade = (tone: string, by: number) => `#${new THREE.Color(tone).multiplyScalar(by).getHexString()}`

/** 벽 한 면을 움푹한 칸으로 채운다. 왼쪽 끝 p에서 오른쪽 끝 q로(밖에서 볼 때). 칸 속은 위가 깊고 아래로 올수록 얕아지며, 창은 그 비스듬한 면에 붙는다 */
export function coffers(b: Builder, p: Point, q: Point, y0: number, y1: number, cols: number, rows: number, edge: number, cell: (col: number, row: number) => Cell) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], W = (long - edge * 2) / cols, H = (y1 - y0) / rows, bag = new Map<string, number[]>()
  const quad = (tone: string, ...s: [Spot, Spot, Spot, Spot]) => { const v = s.map(([m, y, o]) => [p[0] + u[0] * m - u[1] * o, y, p[1] + u[1] * m + u[0] * o]), to = bag.get(tone) ?? []; for (const i of [0, 1, 2, 0, 2, 3]) to.push(...v[i]); bag.set(tone, to) }
  const flat = (tone: string, m0: number, m1: number, a: number, c: number, o = 0) => quad(tone, [m0, a, o], [m1, a, o], [m1, c, o], [m0, c, o])
  const side = cell(0, rows - 1).tone; flat(side, 0, edge, y0, y1); flat(side, long - edge, long, y0, y1); for (const m of [edge, long - edge]) flat(JOINT, m - .02, m + .02, y0, y1, .012)
  for (let row = 0; row < rows; row++) { const y = y0 + row * H; flat(JOINT, edge, long - edge, y - .02, y + .02, .012)
    for (let col = 0; col < cols; col++) {
      const { tone: plain, kind = 'window' } = cell(col, row), n = (col * 7 + row * 13 + col * row * 3) % 11, tone = shade(plain, .97 + n * .005), m0 = edge + col * W, m1 = m0 + W; if (col) flat(JOINT, m0 - .014, m0 + .014, y, y + H, .012)
      if (kind === 'flat') { flat(tone, m0, m1, y, y + H); continue }
      const F = .15, lo = y + .14, hi = y + H - .1, a = m0 + F, c = m1 - F, sill = y + .4, ceil = hi - .05, IN = .07, near = -.17, far = -.7, o = (v: number) => near + (far - near) * (v - sill) / (ceil - sill)
      flat(tone, m0, a, y, y + H); flat(tone, c, m1, y, y + H); flat(tone, a, c, y, lo); flat(tone, a, c, hi, y + H)
      quad(shade(tone, 1.02), [a, lo, 0], [c, lo, 0], [c - IN, sill, near], [a + IN, sill, near]); quad(shade(tone, .42), [a + IN, ceil, far], [c - IN, ceil, far], [c, hi, 0], [a, hi, 0])
      quad(shade(tone, .78), [a, lo, 0], [a + IN, sill, near], [a + IN, ceil, far], [a, hi, 0]); quad(shade(tone, .84), [c - IN, sill, near], [c, lo, 0], [c, hi, 0], [c - IN, ceil, far])
      const lean = (t: string, x0: number, x1: number, v0: number, v1: number, up = 0) => quad(t, [x0, v0, o(v0) + up], [x1, v0, o(v0) + up], [x1, v1, o(v1) + up], [x0, v1, o(v1) + up])
      lean(shade(tone, .95), a + IN, c - IN, sill, ceil - .5); lean(shade(tone, .66), a + IN, c - IN, ceil - .5, ceil)
      const mid = (m0 + m1) / 2, w = Math.min(.66, W * .27), w0 = y + .93, w1 = y + H * .76
      if (kind === 'blank') { if (n % 3 === 0) lean(shade(tone, .9), mid - .5 + n * .07, mid - .44 + n * .07, sill, w1, .006); continue }
      for (const [x, t, deep] of [[-w, .09, .4], [w - .12, .07, .34], [.1, .11, .26]] as const) lean(shade(tone, .84), mid + x, mid + x + t, w0 - deep, w0, .006) // 창턱에서 흘러내린 물때
      const lit = n % 5 > 2, cut = w0 + (w1 - w0) * .36, x0 = mid - w, x1 = mid + w, pane = lit ? ['#8cc0c4', '#5f868c', '#8cc0c4'] : ['#8fbfb8', '#5a7574', '#a4cbc4'], top = kind === 'louver' ? w1 - .42 : w1
      lean(FRAME, x0 - .06, x1 + .06, w0 - .06, w1 + .06, .01); lean(pane[0], x0, x1, cut + .03, top, .02); lean(pane[1], x0, mid - .025, w0, cut - .03, .02); lean(pane[2], mid + .025, x1, w0, cut - .03, .02); lean('#4b4a47', x0 - .06, x1 + .06, w1 - .07, w1 + .06, .03)
      if (kind === 'louver') for (let i = 0; i < 5; i++) lean('#c3c6c0', x0, x1, top + .04 + i * .075, top + .085 + i * .075, .035)
    } }
  for (const [tone, v] of bag) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, tone) }
}
