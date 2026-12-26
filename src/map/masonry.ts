import type { Point } from './campus'
import type { Look, Sheets } from './library'
import { slab } from './works'
import type { Kit } from './yards'

type Rise = (p: Point) => number
export const mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]

/** 돌담과 그 뒤 흙. bare는 갓돌 없이 돌이 윗면까지 그대로 보이는 담 */
export function masonry(k: Kit, s: Sheets, face: Look = 'granite', bare = false) {
  const walk = k.y
  /** 돌담 한 줄: 무늬 벽, 갓돌, 부딪힘 */
  const stone = (line: Point[], top: Rise, low: Rise = p => walk(...p) - .8, t = .5, look: Look = face) => {
    if (bare) { const o = t / 2 - .04, side = (e: number) => line.map((p, i): Point => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] - (c[1] - a[1]) / d * e, p[1] + (c[0] - a[0]) / d * e] }), one = side(o); s.band([...one, ...side(-o).reverse(), one[0]], low, top, look) }
    else s.band(line, low, top, look)
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]); if (bare) for (let n = Math.max(1, Math.round(d / 1.5)), j = 0; j < n; j++) { const p = mix(a, c, j / n), q = mix(a, c, (j + 1) / n); k.b.add(slab(p, q, t - .08, [top(p) - .12, top(q) - .12], [top(p), top(q)]), '#8e8a80') } else k.b.add(slab(a, c, t, [top(a) - .03, top(c) - .03], [top(a) + .05, top(c) + .05]), look === 'split' ? '#8a7f70' : '#a3a29c'); k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, d, t, -Math.atan2(c[1] - a[1], c[0] - a[0]), Math.max(top(a), top(c)), Math.min(low(a), low(c))) }
  }
  /** 두 선 사이를 흙으로 잇는다 */
  const soil = (a: Point[], c: Point[], ya: Rise, yc: Rise, n: number, tone = '#7f8a4e') => {
    const along = (line: Point[], f: number) => { const l = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])); let d = f * l.reduce((x, y) => x + y, 0); for (let i = 0; i < l.length; i++) { if (d <= l[i] + 1e-6) return mix(line[i], line[i + 1], d / l[i]); d -= l[i] } return line[line.length - 1] }
    // 높이를 먼저 다 잰다. 깔면서 재면 앞 칸 흙 위에서 재게 되어 칸 사이가 벌어진다
    const rows = Array.from({ length: n + 1 }, (_, i) => { const p = along(a, i / n), t = along(c, i / n); return { p, t, low: ya(p), high: yc(t) } })
    for (let i = 0; i < n; i++) { const { p, t } = rows[i], { p: q, t: r } = rows[i + 1], y = [rows[i].low, rows[i + 1].low, rows[i + 1].high, rows[i].high]; k.face([[p[0], y[0], p[1]], [q[0], y[1], q[1]], [r[0], y[2], r[1]], [t[0], y[3], t[1]]], i % 2 || tone !== '#7f8a4e' ? tone : '#76854a'); k.deck([p, q, r, t], () => (y[0] + y[1] + y[2] + y[3]) / 4) }
  }
  return { stone, soil }
}
