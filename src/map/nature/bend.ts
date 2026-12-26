import type { Point } from '../campus'

/** 꺾인 점을 부드럽게 이은 가운데 줄 */
export const curve = (p: Point[], step = 1.2): Point[] => p.flatMap((b, i) => { if (!i) return [b]; const a = p[i - 1], z = p[i - 2] ?? a, c = p[i + 1] ?? b, n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), on = (k: 0 | 1, t: number) => .5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t * t * t); return Array.from({ length: n }, (_, j): Point => [on(0, (j + 1) / n), on(1, (j + 1) / n)]) })
