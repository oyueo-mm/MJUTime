import * as THREE from 'three'
import type { Point } from './campus'
import { terrace } from './library'
import { stele } from './monument'
import { slab } from './works'
import type { Kit } from './yards'

const RAIL = '#a9b1b3', STEP = '#b9b2a4', rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 국제관 4·5층 사이에서 생활관 언덕으로 건너는 통로와 계단, 숲속 양호거사비. 통로 자리는 항공사진 */
export function humanWoods(k: Kit) {
  const b = k.b, y0 = terrace(k.y) + 1.2 + 1.5, z0 = 199.4, z1 = 202.6, mid = (z0 + z1) / 2, w = z1 - z0, end = k.y(-271.4, mid) + .05, n = 18, rise = (end - y0) / n, run = .36
  const rail = (x0: number, x1: number, ya: number, yb: number) => { const m = Math.max(1, Math.round((x0 - x1) / 1.5)); for (const z of [z0 + .08, z1 - .08]) { for (let i = 0; i <= m; i++) { const f = i / m; b.box(.06, 1.05, .06, x0 + (x1 - x0) * f, ya + (yb - ya) * f + .52, z, RAIL) } for (const u of [.3, .55, .8, 1.05]) b.add(slab([x0, z], [x1, z], u > 1 ? .07 : .035, [ya + u - .05, yb + u - .05], [ya + u, yb + u]), RAIL); k.solid((x0 + x1) / 2, z, x0 - x1, .12, 0, Math.max(ya, yb) + 1.05, Math.min(ya, yb) - .5) } }
  // 건물에서 나오는 평평한 다리
  const x0 = -248.9, x1 = -258.4; b.box(x0 - x1, .4, w, (x0 + x1) / 2, y0 - .2, mid, '#a9a59a'); k.way(rect(x1, z0, x0, z1), () => y0); rail(x0, x1, y0, y0)
  for (const x of [-252.4, -256.2]) for (const z of [z0 + .4, z1 - .4]) { const g = k.y(x, z) - .5; b.box(.4, y0 - .3 - g, .4, x, (y0 - .3 + g) / 2, z, '#bdb9ae') }
  // 두 번에 나눠 오르는 계단. 가운데 소나무 한 그루
  const first = 12, x2 = x1 - first * run, x3 = x2 - 2.6, yMid = y0 + rise * first, flight = (from: number, y: number, half: number) => { for (let i = 0; i < half; i++) { const x = from - run * (i + .5), top = y + rise * (i + 1), low = Math.min(k.y(x, z0), k.y(x, z1), top) - .5; b.box(run + .01, top - low, w, x, (top + low) / 2, mid, i % 2 ? STEP : '#c2bbad'); b.box(.03, .04, w, from - run * i + .01, top - .02, mid, '#8f897c') } k.way(rect(from - half * run, z0, from, z1), x => y + rise * Math.min(half, Math.floor((from - x) / run) + 1)); rail(from, from - half * run, y, y + rise * half) }
  flight(x1, y0, first); { const low = Math.min(k.y(x2, z0), k.y(x3, z1)) - .6; b.box(x2 - x3, yMid - low, w, (x2 + x3) / 2, (yMid + low) / 2, mid, STEP); k.way(rect(x3, z0, x2, z1), () => yMid); rail(x2, x3, yMid, yMid) } flight(x3, yMid, n - first)
  { const x4 = x3 - (n - first) * run; b.box(1.6, 1, w + .4, x4 - .75, end - .5, mid, '#b0aa9e'); k.way(rect(x4 - 1.55, z0, x4, z1), () => end); k.ways.push({ ring: rect(-274, z0 + .4, x4 - 1.5, z1 - .4), at: k.y }) } // 생활관 마당까지 나가는 길목도 비운다
  k.bin(-257.4, z1 + .9, 0, '#2c56b0')
  { const x = -258.8, z = z0 - .6, g = k.y(x, z); b.add(new THREE.CylinderGeometry(.045, .06, y0 + 2.9 - g, 8).translate(x, (y0 + 2.9 + g) / 2, z), '#c4c7c4'); for (const d of [-.32, .32]) k.ball(x + d, y0 + 2.8, z, .24, 1, .85, 1, 0, '#e7dfc4') }
  stele(k)
}
