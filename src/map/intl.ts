import { adminLane } from './admin'
import * as THREE from 'three'
import type { Builder } from './builder'
import { leaves } from './entry'
import type { Point } from './campus'
import { Sheets } from './library'
import { slab } from './works'
import { leafWall } from './ivy'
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
  for (let i = 0; i < 15; i++) { const s = 7.7 + i * 4.2 + (i % 2 ? -.15 : .15); pane(s, s + 2.95, 5.3, 7.15, 4); if (s + 2.95 < DOOR[0] - .2 || s > DOOR[1] + .2) pane(s, s + 2.95, 1.9, 3.55, 4, true); if (s + 3.85 < DOOR[0] || s + 3.45 > DOOR[1]) put(s + 3.45, s + 3.85, 0, 3.72, 0, .2, WHITE) }
  for (let s = 7; s < LONG; s += 8.4) put(s, s + .13, 3.7, attic - L, .28, .42, '#dcdedd')
  for (let y = third + 3.05; y + 1 < attic - L; y += 3.05) put(7, LONG, y - .5, y + .86, 0, .05, '#cdd1d3') // 층 사이 연한 잿빛 띠
  // 남동쪽 칸: 넓은 창 두 층, 움푹한 유리문
  pane(1.1, 6, 5.5, 7.2, 5); put(PORCH[0], PORCH[1], FIRST, 4, .02, .06, '#39474a'); for (const s of [.8, 2.6, 3.6, 4.6, 6.3]) put(s, s + .09, FIRST, 4, .05, .12, '#b9bfbf'); put(.8, 6.4, 3.5, 3.58, .05, .12, '#b9bfbf'); leaves(b, at(3.62, .12), L + FIRST, Math.PI / 2 + .0352, { w: .95, h: 2 })
  put(.5, 6.9, 4.05, 4.85, 0, 2.1, '#8c9091'); put(6.4, 6.9, 0, 4.05, 0, 2.1, '#a3a7a7'); put(.5, 6.9, 4, 4.06, 0, 2.05, '#c9cbc9')
  // 정문: 짙은 유리와 하얀 기둥 둘, 길게 나온 차양
  put(DOOR[0], DOOR[1], FIRST, 4.05, .02, .08, '#7d9496'); for (const [s0, s1] of [[DOOR[0] + 1.3, DOOR[0] + 2.4], [51, 52.1], [DOOR[1] - 1.2, DOOR[1] - .1]]) put(s0, s1, FIRST + 1.45, 3.3, .08, .1, '#5c7274'); for (let s = DOOR[0]; s <= DOOR[1]; s += 1.175) put(s, s + .08, FIRST, 4.05, .07, .13, '#9aa4a5'); put(DOOR[0], DOOR[1], 3.35, 3.42, .07, .13, '#9aa4a5')
  for (const s of [50, 53.4]) put(s, s + .75, FIRST, 4.05, .1, .7, '#b7b4ac')
  for (const [s0, s1] of [[DOOR[0] + .1, 49.9], [50.85, 53.3], [54.25, DOOR[1] - .1]]) { put(s0, s1, FIRST + 1.05, FIRST + 1.4, .09, .12, '#5c7bb0'); put(s0, s1, FIRST + .55, FIRST + 1.05, .09, .115, '#7f9296') }
  for (const s of [48.6, 52.1, 55]) leaves(b, at(s, .13), L + FIRST, Math.PI / 2 + .0352, { w: s > 54 ? .62 : .95, h: 1.84, note: s < 50 })
  put(DOOR[0] - .7, DOOR[1] + .7, 4.05, 4.85, 0, 2.75, '#7e8b8f'); for (let o = .2; o < 2.7; o += .22) put(DOOR[0] - .7, DOOR[1] + .7, 4.01, 4.05, o, o + .12, '#a09d96'); put(DOOR[0] - .75, DOOR[1] + .75, 4.3, 4.42, 0, 2.8, '#a9b6b8'); put(DOOR[0] - .75, DOOR[1] + .75, 4.74, 4.9, 0, 2.82, '#a9b6b8')
}

/** 꼭대기 층: 아래 벽보다 조금 내민 잿빛 금속판, 칸마다 셋씩 뚫린 네모 구멍, 양 끝이 세모난 박공지붕. 2025년 거리뷰와 영상, 지붕 높이(1.4m)는 어림 */
export function intlTop(b: Builder, ring: Point[], y0: number, y1: number) {
  const OUT = .18, PLATE = '#bcc3c5', TRIM = '#5d6467', eave = y1 - .15, ridge = eave + 1.4, [nw, ne, se, sw] = ring
  const face = (p: Point, q: Point, gable: boolean, holes: number[]) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [u[1], -u[0]], yaw = -Math.atan2(u[1], u[0]), put = (m: number, o: number, w: number, a: number, c: number, t: number, tone: string) => b.box(w, c - a, t, p[0] + u[0] * m + n[0] * o, (a + c) / 2, p[1] + u[1] * m + n[1] * o, tone, yaw), lift = (m: number) => gable ? (ridge - eave) * (1 - Math.abs(m / d * 2 - 1)) : 0
    put(d / 2, 0, d + OUT * 2, y0, eave, OUT * 2, PLATE); put(d / 2, OUT, d + OUT * 2, y0 - .1, y0 + .06, .12, '#9da2a1')
    if (gable) { const g = new THREE.BufferGeometry(), at = (m: number, y: number) => [p[0] + u[0] * m + n[0] * OUT, y, p[1] + u[1] * m + n[1] * OUT]; g.setAttribute('position', new THREE.Float32BufferAttribute([...at(0, eave), ...at(d / 2, ridge), ...at(d, eave), ...at(0, eave), ...at(d, eave), ...at(d / 2, ridge)], 3)); g.computeVertexNormals(); b.add(g, PLATE)
      for (const [a, c] of [[0, d / 2], [d / 2, d]]) b.add(slab([p[0] + u[0] * a + n[0] * OUT, p[1] + u[1] * a + n[1] * OUT], [p[0] + u[0] * c + n[0] * OUT, p[1] + u[1] * c + n[1] * OUT], .2, [eave + lift(a) - .06, eave + lift(c) - .06], [eave + lift(a) + .1, eave + lift(c) + .1]), TRIM) } else put(d / 2, OUT, d + OUT * 2, eave - .06, eave + .1, .2, TRIM)
    for (let m = .35; m < d; m += .7) { if (!holes.some(h => Math.abs(h - m) < .44)) put(m, OUT + .015, .035, y0 + .06, eave + lift(m) - .05, .03, '#a3abad'); else { put(m, OUT + .015, .035, y0 + .06, y0 + 1, .03, '#a3abad'); put(m, OUT + .015, .035, y0 + 2.5, eave + lift(m) - .05, .03, '#a3abad') } }
    for (const m of holes) { put(m, OUT + .01, .78, y0 + 1.05, y0 + 2.45, .03, '#33393b'); put(m + .33, OUT + .02, .12, y0 + 1.05, y0 + 2.45, .03, '#6b7173'); put(m, OUT + .03, .86, y0 + .99, y0 + 1.05, .07, '#dcdedc') } }
  const threes = (d: number, from: number) => { const out: number[] = []; for (let i = 0; ; i++) { const c = from + i * 4.2; if (c + 1.6 > d) return out; out.push(c - 1.05, c, c + 1.05) } }, long = Math.hypot(ne[0] - se[0], ne[1] - se[1]), wide = Math.hypot(se[0] - sw[0], se[1] - sw[1])
  const ends = Array.from({ length: 10 }, (_, i) => 1.3 + i * (wide - 2.6) / 9); face(se, sw, true, ends); face(nw, ne, true, ends); face(ne, se, false, threes(long, long - 68.2)); face(sw, nw, false, threes(long, 3))
  const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [ms, mn] = [mid(sw, se), mid(nw, ne)], slope = (a: Point, c: Point, d: Point, e: Point) => { const g = new THREE.BufferGeometry(), P = (p: Point, y: number) => [p[0], y, p[1]], v = [P(a, eave + .08), P(c, eave + .08), P(d, ridge + .08), P(e, ridge + .08)]; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].flatMap(i => v[i]), 3)); g.computeVertexNormals(); b.add(g, '#dcdedd') }
  slope(sw, nw, mn, ms); slope(se, ne, mn, ms)
}
/** 서쪽 벽 남쪽 끝의 계단칸: 조금 나온 잿빛 벽과 하늘빛 넓은 창, 홈통. 2025년 거리뷰 */
export function intlWest(b: Builder, T: number, attic: number) {
  const at = (m: number, o: number): Point => [-245.8 - .0323 * m - .9995 * o, 249.7 - .9995 * m + .0323 * o], put = (m: number, w: number, y0: number, y1: number, o: number, t: number, tone: string) => { const [x, z] = at(m, o); b.box(t, y1 - y0, w, x, (y0 + y1) / 2, z, tone, .0323) }
  put(3.5, 5.4, T + 3.2, attic, .15, .3, '#c9cccb'); put(.4, .8, T + 3.2, attic, .3, .6, '#eeeeeb')
  for (let k = 1; k < 6; k++) { const y = T + k * 3.05 + .85; if (y + 1.7 > attic) break; put(3.5, 4.3, y - .07, y + 1.77, .3, .1, '#e9ebea'); for (let i = 0; i < 4; i++) put(1.5 + i * 1.33 - .02 * i, 1.16, y, y + 1.15, .36, .04, (i + k) % 3 ? '#a9cdec' : '#7b8790'); put(3.5, 4.2, y + 1.22, y + 1.7, .36, .04, '#9dbfdd') }
  for (const m of [6.4, 14.8, 23.2, 31.6, 40, 60, 68]) put(m, .13, T, attic, .16, .14, '#e6e7e4')
}

export const INTL_FLOORS: { ring: Point[]; look: Floor }[] = [
  { ring: [[-233.4, 249.9], [-226, 249.9], [-223, 246], [-223, 178.4], [-214.8, 178.4], [-213.9, 200], [-213.4, 230], [-213.4, 266], [-221.6, 266.2], [-221.6, 287], [-230.8, 287], [-233.4, 274]], look: 'asphalt' },
  { ring: [[-213.4, 230], [-206, 230], [-197, 238], [-192, 250], [-192, 258], [-213.4, 258]], look: 'slab' },
  { ring: [[-227, 242], [-223, 242], [-223.1, 202.6], [-228, 202.6]], look: 'grass' }, { ring: [[-228, 191.8], [-223.2, 191.8], [-223.4, 178.4], [-228.4, 178.4]], look: 'grass' },
]
/** 정원사가 다듬은 향나무 자리(벽을 따라 잰 거리) */
const JUNIPER = [9.4, 14.6, 20, 25.2, 30.6, 36, 41.4, 60.4, 66]

/** 아랫길 막다른 끝: 셔터 문, 돌담 위 검은 큰 돌, 산울타리, 아파트로 오르는 돌계단. 2023년 탐방 영상에서 자리와 높이를 어림 */
function northEnd(k: Kit) {
  const b = k.b, s = new Sheets(), line: Point[] = [[-224.2, 177.2], [-220, 176.7], [-216.6, 176.4], [-214.8, 176.9]], y = Math.max(...line.map(p => k.y(...p))), rise = [2.05, 2.05, 1.5, .6], back = 172.2, up = y + 1.9
  for (let i = 1; i < line.length; i++) k.lean(line[i - 1], line[i], .36, y + rise[i - 1], y + rise[i], '#9d968a', undefined, { cap: '#b5afa2', from: y - 1.2 })
  s.band(line.map(([x, z]): Point => [x, z + .2]), y - 1, p => { for (let i = 1; i < line.length; i++) if (p[0] <= line[i][0] + .01) return y + rise[i - 1] + (rise[i] - rise[i - 1]) * (p[0] - line[i - 1][0]) / (line[i][0] - line[i - 1][0]); return y + .6 }, 'rubble')
  b.volume([[-224.2, 177], [-220, 176.5], [-216.6, 176.2], [-214.7, 176.4], [-214.7, back], [-224.2, back]], y - 1, y + .55, '#6a5d49'); b.volume([[-224.2, 176.9], [-218.6, 176.3], [-216.2, 174.6], [-214.7, 174], [-214.7, back], [-224.2, back]], y, up, '#6a6348'); k.blocks.push({ ring: [[-224.2, 177.2], [-216.6, 176.4], [-214.7, 176.6], [-214.7, back], [-224.2, back]], top: up, bottom: y - 1 })
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const x = -222.6 + i * 1.32 + j * .5 - j * j * .1, z = 176.1 - j * .42 + i * -.06; b.box(1.22 + (i * 5 + j * 3) % 4 * .06, .36, .62, x, y + 2.02 + j * .33, z, ['#5c5b59', '#666461', '#514f4e', '#6f6c68'][(i * 3 + j) % 4], .1 + ((i * 7 + j * 5) % 5 - 2) * .05) }
  for (const [p, q, out] of [[[-224.2, back - .02], [-214.7, back - .02], [0, -1]], [[-224.22, back], [-224.22, 176.9], [-1, 0]], [[-214.68, back], [-214.68, 174], [1, 0]]] as [Point, Point, Point][]) leafWall(k, p, q, [up, up], y - 1, out)
  for (let x = -224; x < -214.6; x += .72) for (const [z, h] of [[173.1, up + .1], [173.8, up]]) k.grow(x, h, z, 4, .95); for (const [x, z] of [[-217, 175.6], [-215.6, 175.4], [-216.2, 175.9]]) k.grow(x, y + .5, z, 4, .7)
  for (const [x, z, kind, size] of [[-219, 172.8, 0, 1.05], [-215.4, 173.2, 3, 1.15], [-223, 172.8, 0, .9]] as const) k.grow(x, up, z, kind, size)
  // 셔터 문과 나무 살 울타리
  b.box(3.5, 2.7, .5, -226.1, y + 1.35, 177.1, '#d9dbd9'); b.box(2.9, 2.25, .06, -226.1, y + 1.13, 177.38, '#e6e9ea'); for (let i = 0; i < 15; i++) b.box(2.9, .02, .03, -226.1, y + .15 + i * .15, 177.42, '#b3b9bb'); k.solid(-226.1, 177, 3.6, .9, 0, y + 2.7, y - 1); b.box(3.6, .12, .8, -226.1, y + 2.76, 177.1, '#c3c5c2')
  for (let i = 0; i < 24; i++) { const x = -227.8 + i * .15; b.box(.03, 1, .03, x, y + 3.3, 177.2, '#a5593a'); if (i % 8 === 0) b.box(.09, 1.1, .09, x, y + 3.35, 177.2, '#8d4a30') } for (const u of [2.86, 3.3, 3.8]) b.box(3.6, .06, .05, -226.1, y + u, 177.2, '#a5593a')
  // 돌계단: 열 단, 쇠 난간, 양옆 큰 돌
  const x0 = -213.4, foot = 178.6, n = 11, h = (up - k.y(x0, foot)) / n; for (let i = 0; i < n; i++) b.box(2.1, .5 + i * h, .34, x0, k.y(x0, foot) + (i + 1) * h - (.5 + i * h) / 2, foot - .16 - i * .32, i % 2 ? '#a9a59b' : '#b3afa5')
  const low = k.y(x0, foot), top = foot - n * .32; k.way([[x0 - 1.05, top], [x0 + 1.05, top], [x0 + 1.05, foot], [x0 - 1.05, foot]], (_, z) => low + (up - low) * Math.max(0, Math.min(1, (foot - z) / (foot - top)))); k.platform([[-214.7, back], [-212.2, back], [-212.2, top], [-214.7, top]], up, 'stone', '#a9a59b', 3); k.ways.push({ ring: [[-214.7, back], [-212.2, back], [-212.2, top], [-214.7, top]], at: () => up })
  for (const e of [-1.1, 1.1]) { b.add(slab([x0 + e, foot], [x0 + e, top], .06, [low + .95, up + .95], [low + 1.02, up + 1.02]), RAIL); b.add(slab([x0 + e, foot], [x0 + e, top], .04, [low + .5, up + .5], [low + .55, up + .55]), RAIL); for (let i = 0; i <= 3; i++) { const f = i / 3; b.box(.06, 1, .06, x0 + e, low + (up - low) * f + .5, foot + (top - foot) * f, RAIL) } k.solid(x0 + e, (foot + top) / 2, .1, foot - top, 0, up + 1, low - 1) }
  for (const [x, z, w, u, d] of [[-211.6, 178.2, 1.2, .55, .9], [-211.4, 177.2, 1.1, 1.05, 1], [-211.5, 176, 1.2, 1.6, 1.2], [-215, 178, .9, .5, .8], [-211.4, 174.6, 1.2, 1.95, 1.6]]) k.box(x, z, w, u, d, '#77756e', .2, 0, true); k.wall([[-214.7, 172.3], [-210.8, 172.3]], 1, '#8a6a50', { thick: .2 })
  k.out.push(...s.finish())
}

export function humanIntl(k: Kit) {
  northEnd(k)
  const L = intlLane(k.y), top = L + FIRST, b = k.b, ring = (s0: number, s1: number, o0: number, o1: number): Point[] => [at(s0, o0), at(s1, o0), at(s1, o1), at(s0, o1)]
  const rail = (p: Point, q: Point, yp: number, yq: number, hard = false) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 1.3)); for (let i = 0; i <= n; i++) { const f = i / n; b.box(.05, .95, .05, p[0] + (q[0] - p[0]) * f, yp + (yq - yp) * f + .47, p[1] + (q[1] - p[1]) * f, RAIL) } for (const u of [.32, .64, .95]) b.add(slab(p, q, u > .9 ? .07 : .035, [yp + u, yq + u], [yp + u + .05, yq + u + .05]), RAIL); if (hard) k.solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d, .08, -Math.atan2(q[1] - p[1], q[0] - p[0]), yp + 1, yp - .5) }
  // 정문 앞 넓은 단. 길이 북쪽으로 오르니 북쪽 끝은 단이 땅에 묻힌다
  k.platform(ring(DOOR[0] - .8, DOOR[1] + .8, 0, 2.7), top, 'stone', '#8f908d', 2.4)
  { const [x, z] = at((DOOR[0] + DOOR[1]) / 2, 2.7 + 9 * .31); k.tiers(x, z, DOOR[1] - DOOR[0], 9, .31, FIRST / 9, Math.PI / 2 + .0352, STONE, 0, L) }
  for (const [o, w, tone] of [[1.55, .5, '#6d7889'], [1.1, .22, '#b06a60'], [2.15, .32, '#d2b05a']] as const) b.add(slab(at(DOOR[0] + .2, o), at(DOOR[1] - .2, o), w, [top, top], [top + .018, top + .018]), tone) // 문 앞 색 띠와 점자 띠. 2023년 영상
  for (const s of [DOOR[0] - .25, DOOR[1] + .25]) { const p = at(s, 2.6), q = at(s, 5.7); k.lean(p, q, .34, top + .75, Math.max(L, k.y(...q)) + .85, '#e6e4de'); k.lean(at(s, 0), p, .3, top + .75, top + .75, '#e6e4de') }
  for (const s of [DOOR[0] + .1, DOOR[1] - .1]) rail(at(s, 2.7), at(s, 5.45), top, L); for (const [s, w, tone, face] of [[DOOR[0] - .35, .62, '#2a2f3a', '#8fa6cf'], [53.75, .5, '#2a2f3a', '#8fa6cf'], [DOOR[1] - .75, .72, '#f1f3f4', '#6f9ad0']] as const) { const [x, z] = at(s, .82); b.box(w, tone[1] === 'f' ? 2.1 : 1.15, .06, x, top + (tone[1] === 'f' ? 1.15 : 1.75), z, tone, YAW); const [u, v] = at(s, .87); b.box(w * .6, tone[1] === 'f' ? .9 : .16, .03, u, top + (tone[1] === 'f' ? 1.45 : 2.05), v, face, YAW) }
  // 향나무 밭과 낮은 둘레돌
  for (const [s0, s1] of [[7.4, DOOR[0] - .9], [DOOR[1] + .9, LONG]]) {
    k.wall([at(s0, 3.9), at(s1, 3.9)], .42, '#b4afa2', { cap: '#cbc7bb', thick: .28 }); k.wall([at(s0, 0), at(s0, 3.9)], .42, '#b4afa2', { cap: '#cbc7bb', thick: .28 })
    for (const [o, gap, size] of [[2.95, .95, .58], [2.05, 1.15, .68], [1, 1.3, .62]]) for (let s = s0 + .7 + o * .2; s < s1 - .5; s += gap) { const [x, z] = at(s, o + Math.sin(s * 2) * .14); k.grow(x, k.y(x, z), z, 4, size * (.88 + (s * 7 % 1) * .24)) }
  }
  JUNIPER.forEach((s, i) => { const [x, z] = at(s, 1.85), y = k.y(x, z); k.grow(x, y, z, 14, .96 + i % 3 * .06); k.solid(x, z, .5, .5, 0, y + 3, y - 1) })
  for (const s of [43.6, 45.4]) { const [x, z] = at(s, 2.2); k.pole(x, z, 11.5) }
  // 남동쪽 현관: 바닥, 동쪽으로 내려가는 계단, 남벽을 따라 내려가는 경사로
  k.platform([at(6.9, 0), at(6.9, 2.1), at(-2.1, 2.1), [-227.2, 251.3], [-227.2, 249.5], [-225.7, 249.5]], top, 'stone', '#b9b6ad', 2.2)
  { const [x, z] = at(3.4, 2.1 + 9 * .3); k.tiers(x, z, 4, 9, .3, FIRST / 9, Math.PI / 2 + .0352, STONE, 0, L); for (const s of [1.3, 5.5]) rail(at(s, 2.1), at(s, 4.8), top, L) }
  rail(at(1.2, 2.05), at(-2, 2.05), top, top, true); rail(at(5.6, 2.05), at(6.8, 2.05), top, top, true)
  // 길에서 북쪽으로 들어와 모퉁이를 돌아 동쪽으로 오른다
  const foot: Point = [-231.8, 250.5], TURN = .32, head: Point = [-227.2, 250.4], h = (x: number) => L + TURN + (FIRST - TURN) * Math.max(0, Math.min(1, (x - foot[0]) / (head[0] - foot[0])))
  const lay = (p: Point, q: Point, w: number, yp: number, yq: number) => b.add(slab(p, q, w, [L - .6, L - .6], [yp, yq]), '#bdbab1'), IN = 254.4, into = (z: number) => L + .02 + (TURN - .02) * Math.max(0, Math.min(1, (IN - z) / (IN - 251.3)))
  lay([foot[0], 250.42], [head[0], 250.42], 1.6, h(foot[0]), top); lay([-233.4, 250.42], [foot[0], 250.42], 1.6, L + TURN, L + TURN); lay([-232.35, IN], [-232.35, 251.2], 1.3, into(IN), into(251.2))
  k.deck([[foot[0], 249.6], [-227.1, 249.6], [-227.1, 251.3], [foot[0], 251.3]], x => h(x)); k.deck([[-233.6, 249.6], [foot[0], 249.6], [foot[0], 251.3], [-233.6, 251.3]], () => L + TURN); k.deck([[-233, 251.3], [-231.7, 251.3], [-231.7, IN], [-233, IN]], (_, z) => into(z))
  k.lean([-231.62, 253.6], [-231.62, 251.35], .16, L + .32, L + TURN + .28, WHITE, undefined, { from: L - .6 }); k.lean([-231.62, 251.35], [-227.2, 251.35], .16, L + TURN + .28, top + .25, WHITE, undefined, { from: L - .6 }); k.lean([-227.2, 251.35], [-223.6, 251.35], .16, top + .25, top + .25, WHITE, undefined, { from: L - .6 }); rail([-231.62, 253.6], [-231.62, 251.35], L + .1, L + TURN); rail([-231.62, 251.35], [-227.2, 251.35], L + TURN, top); rail([-227.2, 251.35], at(-2, 2.05), top, top, true)
  // 풀비탈 아래 거친 돌담
  const foothill: [Point, Point, number][] = [[[-233.7, 249.6], [-233.3, 254.4], .5], [[-233.3, 254.4], [-232.7, 260.9], .5], [[-232.6, 264.1], [-232.9, 269.6], .72], [[-232.9, 269.6], [-234.6, 275], .72], [[-234.6, 275], [-235.7, 280.6], .8], [[-235.7, 280.6], [-239.2, 286.6], .8]]
  for (const [p, q, up] of foothill) k.lean(p, q, .4, L + up, L + up, '#4b4d4c', undefined, { cap: '#747572', from: L - .8 })
  // 계단 북쪽은 짙은 회색 낮은 돌담이고 그 위에 긴 돌판을 얹어 걸터앉는다. 2025년 탐방 영상, 길이와 높이는 어림
  for (const [p, q, up] of foothill) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(d / .64)), rows = Math.round(up / .17), nx = (q[1] - p[1]) / d * .2, nz = (p[0] - q[0]) / d * .2, yaw = -Math.atan2(q[1] - p[1], q[0] - p[0])
    for (let j = 0; j < rows; j++) for (let i = 0; i < n - j % 2; i++) { const t = (i + .5 + j % 2 * .5) / n; b.box(d / n - .04, .155, .06, p[0] + (q[0] - p[0]) * t + nx, L + .1 + j * .17, p[1] + (q[1] - p[1]) * t + nz, ['#5d5e5d', '#6a6b69', '#535554', '#626260'][(i * 3 + j * 5) % 4], yaw) } }
  k.lean([-233.12, 255.3], [-232.8, 259.3], .78, L + .72, L + .72, '#b3b0a7', undefined, { from: L + .5 })
}
