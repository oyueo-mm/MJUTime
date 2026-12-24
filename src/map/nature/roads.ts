import type { Point } from '../campus'

/** 원본 지도의 길이 실제보다 옆으로 밀린 곳 [x, z, 옮길 dx, dz]. 운동장 둘레, 서쪽 산길, 아래쪽 바깥길, 생활관 앞길. 거리 사진 자리로 구한 추정값(1m 안팎) */
const NUDGE = [
  214, 104, -0.8, -4, 194, 107, -0.8, -4.1, 175, 111, -0.7, -3.8, 155, 115, -0.7, -4, 135, 118, -0.7, -3.7, 116, 122, -0.6, -3.1, 265, -280, -0, -0, 283, -288, -0.9, -2.1, 302, -294, -0.8, -4.2, 320, -295, 0.6, -6.8, 338, -292, 2.2, -7.2, 354, -283, 4, -4.8, 366, -269, 5, -3.5, 377, -252, 4.9, -3.5, 389, -236, 4.9, -3.4, 400, -220, 5, -3.6, 412, -203, 5.9, -4.2, 319, -111, 3.9, -2.9, 307, -127, 4.1, -3.1, 296, -143, 4.7, -3.5, 283, -159, 4.9, -3.7, 271, -175, 5.4, -4, 259, -192, 6.2, -3.1, 250, -211, 4.3, -1.8, 248, -232, 2.7, -0.2, 247, -252, 2.8, -0.4, -180, 196, -0.5, -2.1, -199, 200, -0.7, -3.2, -219, 204, -0.8, -3.7, -238, 208, -0.7, -3.1, -257, 215, -1.5, -4.2, -79, -111, 0, -3.2, -99, -111, 0, -3.4, -152, -126, 6.8, -5.8, -165, -141, 5.8, -5, -178, -157, 5.3, -4.5, -188, -169, 2.3, -5.8, -212, -174, -1.4, -5.6, -232, -169, -0.8, -4,
]
const REACH = 26
/** 길을 실제 자리로 옮긴다. 둘레 길도 함께 움직여 갈림길이 끊기지 않는다 */
export function straighten<T extends { p: Point[] }>(roads: T[]): T[] {
  const move = ([x, z]: Point): Point => {
    let sum = 0, a = 0, b = 0, best = 1e9
    for (let i = 0; i < NUDGE.length; i += 4) { const d = Math.hypot(NUDGE[i] - x, NUDGE[i + 1] - z); if (d > REACH * 2) continue; best = Math.min(best, d); const w = 1 / (d * d + 160) ** 2; sum += w; a += w * NUDGE[i + 2]; b += w * NUDGE[i + 3] }
    if (best > REACH) return [x, z]
    const k = Math.min(1, (REACH - best) / 12) / sum; return [Math.round((x + a * k) * 10) / 10, Math.round((z + b * k) * 10) / 10]
  }
  return roads.map(road => { // 긴 토막은 잘게 나눠 휘게 한다
    const p: Point[] = [road.p[0]]
    for (let i = 1; i < road.p.length; i++) { const [a, c] = [road.p[i - 1], road.p[i]], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 14), parts = Array.from({ length: n - 1 }, (_, k): Point => [a[0] + (c[0] - a[0]) * (k + 1) / n, a[1] + (c[1] - a[1]) * (k + 1) / n]); if (parts.some(q => move(q)[0] !== q[0] || move(q)[1] !== q[1])) p.push(...parts); p.push(c) }
    return { ...road, p: p.map(move) }
  })
}
