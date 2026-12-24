import { adminLane } from './admin'
import type { Builder } from './builder'
import type { Point } from './campus'
import { slab } from './works'
import type { Floor, Kit } from './yards'

/** 국제관 동쪽 아랫길 쪽 두 층, 정문 큰 계단, 남동쪽 현관과 경사로.
 *  자리와 높이는 공사 전 거리뷰 네 자리, 지금 색과 나무는 탐방 영상에서 읽었다. 오차 0.3~0.5m */
const SE: Point = [-225.7, 249.1], LONG = 71.1, D: Point = [-.0352, -.9994], N: Point = [.9994, -.0352], YAW = -Math.atan2(.9994, .0352)
/** 벽을 따라 s, 벽 밖으로 o */
const at = (s: number, o: number): Point => [SE[0] + D[0] * s + N[0] * o, SE[1] + D[1] * s + N[1] * o]
/** 행정동 앞마당과 이어지는 아랫길 높이 */
export const intlLane = (y: (x: number, z: number) => number) => adminLane(y) + .63
const FIRST = 1.5, DOOR = [47.2, 56.6], PORCH = [.8, 6.4]
const PANE = '#74878a', DARK = '#3f474b', WHITE = '#eeeeeb', PALE = '#d4d6d5', STONE = '#c4c1b8', RAIL = '#aab0b2'

/** 벽에 붙는 것: 창, 층 사이 두꺼운 띠, 유리문, 차양, 홈통. T는 서쪽 현관(3층) 바닥 */
export function intlEast(b: Builder, L: number, T: number, attic: number) {
  const put = (s0: number, s1: number, h0: number, h1: number, o0: number, o1: number, tone: string) => { const [x, z] = at((s0 + s1) / 2, (o0 + o1) / 2); b.box(s1 - s0, h1 - h0, o1 - o0, x, L + (h0 + h1) / 2, z, tone, YAW) }
  const pane = (s0: number, s1: number, h0: number, h1: number, n: number, bars = false) => {
    put(s0, s1, h0, h1, 0, .05, DARK); const w = (s1 - s0) / n; for (let i = 0; i < n; i++) { put(s0 + i * w + .05, s0 + (i + 1) * w - .05, h0 + .06, h1 - .5, .04, .07, i % 3 === 1 ? '#8d9d9c' : PANE); put(s0 + i * w + .05, s0 + (i + 1) * w - .05, h1 - .42, h1 - .06, .04, .07, '#62757a') }
    if (bars) for (let s = s0 + .15; s < s1; s += .3) put(s, s + .025, h0, h1, .1, .125, '#c9cccb')
  }
  const third = T - L
  put(7, LONG, 3.72, 5.3, 0, .28, '#c6ccd1'); put(7, LONG, 7.15, third + .9, 0, .2, '#c6ccd1'); put(7, LONG, 0, 1.55, 0, .1, PALE)
  for (let i = 0; i < 15; i++) { const s = 7.7 + i * 4.2 + (i % 2 ? -.15 : .15); pane(s, s + 2.95, 5.3, 7.15, 4); if (s + 2.95 < DOOR[0] - .2 || s > DOOR[1] + .2) pane(s, s + 2.95, 1.9, 3.55, 4, true); put(s + 3.45, s + 3.85, 0, 3.72, 0, .2, WHITE) }
  for (let s = 7; s < LONG; s += 8.4) put(s, s + .13, 3.7, attic - L, .28, .42, '#dcdedd')
  // 남동쪽 칸: 넓은 창 두 층, 움푹한 유리문
  pane(1.1, 6, 5.5, 7.2, 5); put(PORCH[0], PORCH[1], FIRST, 4, .02, .06, '#39474a'); for (const s of [.8, 2.6, 3.6, 4.6, 6.3]) put(s, s + .09, FIRST, 4, .05, .12, '#b9bfbf'); put(.8, 6.4, 3.5, 3.58, .05, .12, '#b9bfbf'); put(2.7, 4.6, FIRST + .05, 3.5, .06, .09, '#8fa39b')
  put(.5, 6.9, 4.05, 4.85, 0, 2.1, '#8c9091'); put(6.4, 6.9, 0, 4.05, 0, 2.1, '#a3a7a7'); put(.5, 6.9, 4, 4.06, 0, 2.05, '#c9cbc9')
  // 정문: 짙은 유리와 하얀 기둥 둘, 길게 나온 차양
  put(DOOR[0], DOOR[1], FIRST, 4.05, .02, .08, '#2f3c40'); for (let s = DOOR[0]; s <= DOOR[1]; s += 1.175) put(s, s + .08, FIRST, 4.05, .07, .13, '#9aa4a5'); put(DOOR[0], DOOR[1], 3.35, 3.42, .07, .13, '#9aa4a5')
  for (const s of [50, 53.4]) put(s, s + .55, FIRST, 4.05, .1, .7, WHITE)
  put(DOOR[0] - .7, DOOR[1] + .7, 4.05, 4.85, 0, 2.75, '#7e8b8f'); put(DOOR[0] - .75, DOOR[1] + .75, 4.3, 4.42, 0, 2.8, '#a9b6b8'); put(DOOR[0] - .75, DOOR[1] + .75, 4.74, 4.9, 0, 2.82, '#a9b6b8')
}

export const INTL_FLOORS: { ring: Point[]; look: Floor }[] = [
  { ring: [[-233.4, 249.9], [-226, 249.9], [-223, 246], [-223, 178.4], [-214.8, 178.4], [-213.9, 200], [-213.4, 230], [-213.4, 266], [-221.6, 266.2], [-221.6, 287], [-230.8, 287], [-233.4, 274]], look: 'asphalt' },
  { ring: [[-213.4, 230], [-206, 230], [-197, 238], [-192, 250], [-192, 258], [-213.4, 258]], look: 'stone' },
  { ring: [[-227, 242], [-223, 242], [-223.1, 202.6], [-228, 202.6]], look: 'grass' }, { ring: [[-228, 191.8], [-223.2, 191.8], [-223.4, 178.4], [-228.4, 178.4]], look: 'grass' },
]
/** 정원사가 다듬은 향나무 자리(벽을 따라 잰 거리) */
const JUNIPER = [9.4, 14.6, 20, 25.2, 30.6, 36, 41.4, 60.4, 66]

export function humanIntl(k: Kit) {
  const L = intlLane(k.y), top = L + FIRST, b = k.b, ring = (s0: number, s1: number, o0: number, o1: number): Point[] => [at(s0, o0), at(s1, o0), at(s1, o1), at(s0, o1)]
  const rail = (p: Point, q: Point, yp: number, yq: number, hard = false) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 1.3)); for (let i = 0; i <= n; i++) { const f = i / n; b.box(.05, .95, .05, p[0] + (q[0] - p[0]) * f, yp + (yq - yp) * f + .47, p[1] + (q[1] - p[1]) * f, RAIL) } for (const u of [.32, .64, .95]) b.add(slab(p, q, u > .9 ? .07 : .035, [yp + u, yq + u], [yp + u + .05, yq + u + .05]), RAIL); if (hard) k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d, .08, -Math.atan2(q[1] - p[1], q[0] - p[0]), yp + 1, yp - .5) }
  // 정문 앞 넓은 단. 길이 북쪽으로 오르니 북쪽 끝은 단이 땅에 묻힌다
  k.platform(ring(DOOR[0] - .8, DOOR[1] + .8, 0, 2.7), top, 'stone', '#8f908d', 2.4)
  { const [x, z] = at((DOOR[0] + DOOR[1]) / 2, 2.7 + 9 * .31); k.tiers(x, z, DOOR[1] - DOOR[0], 9, .31, FIRST / 9, Math.PI / 2 + .0352, STONE, 0, L) }
  for (const s of [DOOR[0] - .25, DOOR[1] + .25]) { const p = at(s, 2.6), q = at(s, 5.7); k.lean(p, q, .34, top + .75, Math.max(L, k.y(...q)) + .85, '#cfcdc5'); k.lean(at(s, 0), p, .3, top + .75, top + .75, '#cfcdc5') }
  // 향나무 밭과 낮은 둘레돌
  for (const [s0, s1] of [[7.4, DOOR[0] - .9], [DOOR[1] + .9, LONG]]) {
    k.wall([at(s0, 3.9), at(s1, 3.9)], .42, '#b4afa2', { cap: '#cbc7bb', thick: .28 }); k.wall([at(s0, 0), at(s0, 3.9)], .42, '#b4afa2', { cap: '#cbc7bb', thick: .28 })
    for (let s = s0 + .8; s < s1 - .4; s += 1.05) { const [x, z] = at(s, 3.2 + Math.sin(s * 2) * .12); k.ball(x, k.y(x, z) + .42, z, .62, 1, .72, .95, s, ['#6d7a3f', '#7b7d45', '#5f7338'][Math.floor(s * 3) % 3]) }
  }
  JUNIPER.forEach((s, i) => { const [x, z] = at(s, 1.75), y = k.y(x, z), r = 1 + i % 3 * .08; b.box(.2, 1.7, .2, x, y + .85, z, '#5d4c3c', i); [[0, 2.75, .95], [.75, 2.05, .78], [-.72, 1.85, .82], [.15, 1.55, .85], [-.25, 3.3, .6]].forEach(([d, h, q], j) => { const [px, pz] = at(s + d * r, 1.75 + (j % 2 ? .35 : -.2)); k.ball(px, y + h * r, pz, q * r, 1.15, .72, 1, j, ['#55813f', '#628f48', '#5b8843'][(i + j) % 3]) }); k.solid(x, z, .5, .5, 0, y + 3, y - 1) })
  for (const s of [43.6, 45.4]) { const [x, z] = at(s, 2.2); k.pole(x, z, 11.5) }
  // 남동쪽 현관: 바닥, 동쪽으로 내려가는 계단, 남벽을 따라 내려가는 경사로
  k.platform([at(6.9, 0), at(6.9, 2.1), at(-2.1, 2.1), [-227.2, 251.3], [-227.2, 249.5], [-225.7, 249.5]], top, 'stone', '#b9b6ad', 2.2)
  { const [x, z] = at(3.4, 2.1 + 9 * .3); k.tiers(x, z, 4, 9, .3, FIRST / 9, Math.PI / 2 + .0352, STONE, 0, L); for (const s of [1.3, 5.5]) rail(at(s, 2.1), at(s, 4.8), top, L) }
  rail(at(1.2, 2.05), at(-2, 2.05), top, top, true); rail(at(5.6, 2.05), at(6.8, 2.05), top, top, true)
  const foot: Point = [-234.6, 250.5], head: Point = [-227.2, 250.4], h = (x: number) => L + .03 + FIRST * Math.max(0, Math.min(1, (x - foot[0]) / (head[0] - foot[0])))
  k.lean([foot[0], 250.42], [head[0], 250.42], 1.6, h(foot[0]), top, '#bdbab1'); k.blocks.pop(); k.deck([[foot[0], 249.6], [-227.1, 249.6], [-227.1, 251.3], [foot[0], 251.3]], x => h(x))
  k.lean([-233.6, 251.35], [-223.6, 251.35], .16, L + .35, top + .25, WHITE); rail([-233.6, 251.35], [-227.2, 251.35], L + .1, top); rail([-227.2, 251.35], at(-2, 2.05), top, top, true)
  // 풀비탈 아래 거친 돌담
  const foothill: [Point, Point, number][] = [[[-234.9, 251.9], [-234.2, 256], .62], [[-234.2, 256], [-233.8, 260.9], .62], [[-233.6, 264.2], [-235.4, 273.6], .5]]
  for (const [p, q, up] of foothill) k.lean(p, q, .4, L + up, L + up, '#9c8f78', undefined, { cap: '#b0a48d', from: L - .8 })
}
