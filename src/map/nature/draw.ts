import type { Point } from '../campus'
import { inRing } from '../geo'
import type { Kind } from '../trees'
import type { Yard } from '../yards'

export type Line = NonNullable<Yard['lines']>[number]
export type Tree = Yard['trees'][number]
export const WHITE = '#e6e4dc', YELLOW = '#d9ab35', KERB = '#cfccc3'
const mix = (a: Point, c: Point, f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
/** 여러 장소를 하나로 합친다 */
export function gather(...parts: Partial<Yard>[]): Yard {
  const all = <K extends 'floors' | 'clear' | 'trees' | 'hedges' | 'cross' | 'words'>(key: K) => parts.flatMap(part => (part[key] ?? []) as Yard[K][number][]) as Yard[K]
  return { floors: all('floors'), clear: all('clear'), trees: all('trees'), hedges: all('hedges'), cross: all('cross'), words: all('words'), lines: parts.flatMap(part => part.lines ?? []), build: async (kit, rest) => { let from = performance.now(); for (const part of parts) { await part.build?.(kit); if (rest && performance.now() - from > 40) { await rest(); from = performance.now() } } } }
}
export const line = (p: Point[], w = .14, tone = WHITE): Line => ({ p, w, tone })
export const kerb = (...p: Point[]): Line => ({ p, w: .28, tone: KERB })
/** 횡단보도·과속턱 줄: a에서 c로 늘어놓고, 막대 하나는 reach만큼 뻗는다 */
export const bars = (a: Point, c: Point, reach: Point, n: number, w = .5, tone = WHITE): Line[] => Array.from({ length: n }, (_, i) => { const p = mix(a, c, (i + .5) / n); return { p: [p, [p[0] + reach[0], p[1] + reach[1]]], w, tone } })
/** 노랑과 흰색이 번갈아 놓인 턱 */
export const hump = (a: Point, c: Point, reach: Point, n: number, w = .55): Line[] => bars(a, c, reach, n * 2, w).map((b, i) => i % 2 ? { ...b, tone: '#e2deca' } : { ...b, tone: '#dcae3c' })
/** 끊어진 차선 */
export const dashes = (a: Point, c: Point, on = 3, off = 5, w = .14, tone = WHITE): Line[] => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), out: Line[] = []; for (let s = 0; s < d; s += on + off) out.push({ p: [mix(a, c, s / d), mix(a, c, Math.min(1, (s + on) / d))], w, tone }); return out }
/** 나무 한 줄 */
export const row = (a: Point, c: Point, n: number, kind: Kind, s: number): Tree[] => Array.from({ length: n }, (_, i) => { const p = mix(a, c, i / Math.max(1, n - 1)); return [p[0], p[1], kind, s * (1 + Math.sin(i * 5.3 + a[0]) * .1)] })
/** 숲: 윤곽 안에 들쭉날쭉 심는다. 종류는 돌아가며 */
export function grove(ring: Point[], gap: number, kinds: Kind[], s: number): Tree[] {
  const out: Tree[] = [], x0 = Math.min(...ring.map(p => p[0])), x1 = Math.max(...ring.map(p => p[0])), z0 = Math.min(...ring.map(p => p[1])), z1 = Math.max(...ring.map(p => p[1])); let seed = Math.abs(Math.round(x0 * 31 + z0 * 17)) + 7
  const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  for (let j = 0, z = z0; z <= z1; j++, z += gap * .87) for (let x = x0 + (j % 2) * gap / 2; x <= x1; x += gap) { const p: Point = [x + (random() - .5) * gap * .6, z + (random() - .5) * gap * .6], kind = kinds[Math.floor(random() * kinds.length)], size = s * (.8 + random() * .4); if (inRing(...p, ring)) out.push([Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, kind, size]) }
  return out
}
