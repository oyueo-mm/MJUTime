import * as THREE from 'three'
import type { Point } from './campus'
import { terrace } from './library'
import { slab } from './works'
import type { Kit } from './yards'

const RAIL = '#a9b1b3', STEP = '#b9b2a4', rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 국제관에서 건너온 통로가 생활관 옆 마당에 닿는 자리. 마당 난간이 여기서만 트인다 */
export const LINK = { x: -274.5, z0: 199.4, z1: 202.6 }

/** 국제관 4·5층 사이에서 생활관 동쪽 마당으로 건너는 통로와 계단, 숲속 양호거사비. 통로 자리는 항공사진, 계단의 꺾임과 칸수, 비석 자리는 어림 */
export function humanWoods(k: Kit) {
  const b = k.b, y0 = terrace(k.y) + 1.2 + 1.5, { z0, z1 } = LINK, mid = (z0 + z1) / 2, w = z1 - z0, end = k.y(LINK.x - .8, mid) + .02, n = Math.max(14, Math.min(26, Math.round((end - y0) / .17))), rise = (end - y0) / n, run = Math.min(.36, 11.6 / n)
  const rail = (x0: number, x1: number, ya: number, yb: number) => { const m = Math.max(1, Math.round((x0 - x1) / 1.5)); for (const z of [z0 + .08, z1 - .08]) { for (let i = 0; i <= m; i++) { const f = i / m; b.box(.06, 1.05, .06, x0 + (x1 - x0) * f, ya + (yb - ya) * f + .52, z, RAIL) } for (const u of [.3, .55, .8, 1.05]) b.add(slab([x0, z], [x1, z], u > 1 ? .07 : .035, [ya + u - .05, yb + u - .05], [ya + u, yb + u]), RAIL); k.solid((x0 + x1) / 2, z, x0 - x1, .12, 0, Math.max(ya, yb) + 1.05, Math.min(ya, yb) - .5) } }
  // 건물에서 나오는 평평한 다리
  const x0 = -248.9, x1 = -258.4; b.box(x0 - x1, .4, w, (x0 + x1) / 2, y0 - .2, mid, '#a9a59a'); k.way(rect(x1, z0, x0, z1), () => y0); rail(x0, x1, y0, y0)
  for (const x of [-252.4, -256.2]) for (const z of [z0 + .4, z1 - .4]) { const g = k.y(x, z) - .5; b.box(.4, y0 - .3 - g, .4, x, (y0 - .3 + g) / 2, z, '#bdb9ae') }
  // 두 번에 나눠 오르는 계단. 가운데 소나무 한 그루
  const first = Math.round(n * .6), x2 = x1 - first * run, x3 = x2 - 2.6, yMid = y0 + rise * first, flight = (from: number, y: number, half: number) => { for (let i = 0; i < half; i++) { const x = from - run * (i + .5), top = y + rise * (i + 1), low = Math.min(k.y(x, z0), k.y(x, z1), top) - .5; b.box(run + .01, top - low, w, x, (top + low) / 2, mid, i % 2 ? STEP : '#c2bbad'); b.box(.03, .04, w, from - run * i + .01, top - .02, mid, '#8f897c') } k.way(rect(from - half * run, z0, from, z1), x => y + rise * Math.min(half, Math.floor((from - x) / run) + 1)); rail(from, from - half * run, y, y + rise * half) }
  flight(x1, y0, first); { const low = Math.min(k.y(x2, z0), k.y(x3, z1)) - .6; b.box(x2 - x3, yMid - low, w, (x2 + x3) / 2, (yMid + low) / 2, mid, STEP); k.way(rect(x3, z0, x2, z1), () => yMid); rail(x2, x3, yMid, yMid) } flight(x3, yMid, n - first)
  { const x4 = x3 - (n - first) * run, x5 = LINK.x - .3; b.box(x4 - x5, 3, w, (x4 + x5) / 2, end - 1.5, mid, '#b0aa9e'); k.way(rect(x5, z0, x4, z1), () => end); rail(x4, LINK.x, end, end); k.ways.push({ ring: rect(LINK.x - 3, z0 + .2, x5, z1 - .2), at: k.y }) } // 마당 어귀까지 비운다
  k.bin(-257.4, z1 + .9, 0, '#2c56b0')
  { const x = -258.8, z = z0 - .6, g = k.y(x, z); b.add(new THREE.CylinderGeometry(.045, .06, y0 + 2.9 - g, 8).translate(x, (y0 + 2.9 + g) / 2, z), '#c4c7c4'); for (const d of [-.32, .32]) k.ball(x + d, y0 + 2.8, z, .24, 1, .85, 1, 0, '#e7dfc4') }

  // 양호거사비: 구름 머릿돌, 넓적한 받침, 붉은 벽돌담, 쇠기둥과 사슬
  { const x = -256.6, z = 218.4, t = .7, g = k.y(x, z), c = Math.cos(t), s = Math.sin(t), at = (a: number, d: number): Point => [x + c * a + s * d, z - s * a + c * d], stone = '#8d8f88'
    b.box(1.7, .5, 1.35, x, g + .1, z, '#84867e', t); b.box(1.45, .16, 1.1, x, g + .42, z, '#94968e', t); b.box(.92, 2.3, .34, x, g + 1.62, z, stone, t); k.solid(x, z, 1.5, 1.1, t, g + 3.4, g - 1)
    { const [px, pz] = at(0, 0); b.box(1.12, .62, .46, px, g + 3.06, pz, '#7f827b', t); for (const [a, h, r] of [[-.42, 3.2, .24], [.42, 3.2, .24], [0, 3.36, .32], [-.24, 3.02, .22], [.24, 3.02, .22]] as const) { const [qx, qz] = at(a, .08); k.ball(qx, g + h, qz, r, 1.1, .9, .9, t, '#888b84') } }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 17; j++) if ((i * 3 + j) % 7) { const [px, pz] = at(-.32 + i * .128, .172); b.box(.035, .045, .008, px, g + .72 + j * .112, pz, '#74766f', t) }
    const wall = (p: Point, q: Point) => k.wall([p, q], 0, '#8e4f3c', { cap: '#7a4434', thick: .3, top: Math.max(k.y(...p), k.y(...q), g) + .95 }); wall(at(-1.9, -1.5), at(1.9, -1.5)); wall(at(1.9, -1.5), at(2.3, -.1)); wall(at(-1.9, -1.5), at(-2.3, -.1))
    const posts = [[-1.5, 1.35], [0, 1.5], [1.5, 1.35], [1.65, 0], [-1.65, 0]].map(([a, d]) => at(a, d)); for (const [px, pz] of posts) { const h = k.y(px, pz); b.add(new THREE.CylinderGeometry(.04, .04, 1, 10).translate(px, h + .5, pz), '#b4babc'); k.ball(px, h + 1.05, pz, .075, 1, 1, 1, 0, '#d2d6d7') }
    for (const [i, j] of [[4, 0], [0, 1], [1, 2], [2, 3]]) { const [p, q] = [posts[i], posts[j]], m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], hp = k.y(...p) + .85, hq = k.y(...q) + .85, hm = (hp + hq) / 2 - .18; b.add(slab(p, m, .025, [hp - .02, hm - .02], [hp, hm]), '#7a4a3c'); b.add(slab(m, q, .025, [hm - .02, hq - .02], [hm, hq]), '#7a4a3c') }
    const [ix, iz] = at(-2.6, 1.5), h = k.y(ix, iz); b.box(.5, 1.9, .1, ix, h + .95, iz, '#25282b', t); b.box(.4, 1.1, .11, ix, h + 1.25, iz, '#3a3f43', t) }
}
