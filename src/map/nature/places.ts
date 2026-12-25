import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { row } from './draw'
import { curve, ribbon } from './myeongwon'
import { slab } from '../works'
import { yews } from './topiary'

/** 가는 철제 다리: 돌판 바닥, 옆 보, 네 줄 난간 */
const steel = (k: Kit, a: Point, c: Point, w: number, h: number) => {
  const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], t = -Math.atan2(u[1], u[0]), at = (s: number, v: number): Point => [a[0] + u[0] * s + n[0] * v, a[1] + u[1] * s + n[1] * v], bar = (v: number, up: number, tall: number, wide: number, tone: string) => { const [x, z] = at(d / 2, v); k.b.box(d, tall, wide, x, h + up, z, tone, t) }
  bar(0, -.09, .18, w, '#b9bbb8'); for (const s of [-1, 1]) { const v = s * w / 2; bar(v, -.22, .5, .3, '#3d4247'); bar(v, -.9, 1.1, .16, '#474c52'); bar(v, -1.5, .22, .34, '#5a6066'); for (const up of [.25, .47, .69]) bar(v, up, .035, .035, '#7d858a'); bar(v, 1.05, .07, .08, '#626a70'); for (let m = 0; m <= d + .1; m += 1.5) { const [x, z] = at(Math.min(m, d), v); k.b.box(.06, 1.05, .1, x, h + .52, z, '#6f767c', t) } const [x, z] = at(d / 2, v); k.solid(x, z, d, .2, t, h + 1.1, h - .6) }
  for (let m = 2; m < d; m += 3) { const [x, z] = at(m, 0); k.b.box(.14, .9, w, x, h - .7, z, '#3d4247', t) }
  for (const s of [-1, 1]) { const p = at(d * .55, s * 1.2), g = k.y(...p); k.b.box(.4, h - .5 - g, .4, p[0], (h - .5 + g) / 2, p[1], '#7b8287', t) }
  k.deck([at(-.4, -w / 2), at(d + .3, -w / 2), at(d + .3, w / 2), at(-.4, w / 2)], () => h)
}

/** 방목기념관 뒤 벽돌 오솔길 둘: 언덕에서 내려오는 길과 산학협력관 마당으로 이어진 길 */
const YARDWAYS: Point[][] = [curve([[20.6, 74], [29, 76], [38, 78], [46, 81], [52, 86], [56.4, 92], [61, 97]]), curve([[59, 97.6], [64, 97.6], [70, 95.4], [78, 92.2]])]

export const places: Partial<Yard> = {
  floors: [
    // 방목기념관 뒤 잔디 언덕의 오솔길과 뜰
...YARDWAYS.map(way => ({ ring: ribbon(way, 1.9), look: 'tan' as const })), { ring: [[69.4, 66], [72, 66], [82.6, 88.6], [84, 92.6], [76, 93.4]], look: 'tan' },
    { ring: [[18, 52], [70, 23], [71.4, 30], [58, 38], [44, 45.4], [38.8, 47.8], [22, 58.6]], look: 'asphalt' }, { ring: [[20, 68], [26.6, 66], [31, 73.6], [28.6, 76.4], [21, 75]], look: 'brick' },
    
    
  ],
  cross: [],
  clear: [[[4, 56], [24, 60], [46, 70], [70, 64], [84, 92], [60, 100], [4, 98]], [[18, 50], [46, 34], [72, 22], [80, 40], [76, 66], [52, 60], [20, 72]], [[86, 40], [160, -4], [172, 14], [100, 62]], [[119, -22], [136, -26], [140, -8], [152, 18], [134, 24]], [[160, -40], [176, -46], [192, -4], [180, -4]]],
  trees: [
    
    ...row([180, -34], [196, -12], 5, 3, .9), ...row([176.6, -40], [184, -28], 3, 7, 1),
      [71.6, 38.4, 3, .8], [75, 44, 3, .9], [20.4, 57, 5, .8], ...[[64, 88.8, 1.9], [62, 88, 1.45], [66, 88, 1.5], [61.6, 90, 1.3], [64, 91, 1.4], [66.4, 90, 1.35], [64.2, 86.8, 1.35]].map(([x, z, r]): [number, number, 4, number] => [x, z, 4, r]), [50.4, 91, 1, .62], [48.8, 67.8, 0, .72], [52.2, 65.4, 1, .85], [55.6, 62.6, 0, .85], [58.4, 58.8, 1, .75], [43.8, 73, 8, .42], [9, 62, 3, 1.1], [14, 66, 3, 1.15], [17, 71, 0, 1], [7, 72, 3, 1.1], [12, 78, 3, 1.05], [18, 82, 3, .95], [6, 84, 0, 1.1], [10, 92, 3, 1], [133.4, -13.6, 0, .9], [137, -9.6, 0, .85],
  ],
  hedges: [{ line: [[63, 75.6], [69.8, 71.6]], size: .8 }, { line: [[132, -12.6], [138.6, -7]], size: .8, gap: 1.6 }, { line: [[167.2, -31.6], [174.4, -19.6]], size: .6 }, { line: [[172.6, -34.4], [179.6, -22.6]], size: .6 }],
  build: k => {
    // 체육관 옆 흰 경사로 둘: 땅에서 오르내려 2층 문에서 만난다
    { const g = k.y(240, -50), tone = '#d9d3bf', side = '#e4dfcd', run = (line: Point[], h0: number, h1: number) => { const all = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0); let gone = 0; for (let i = 1; i < line.length; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); k.bridge(line[i - 1], line[i], 2.5, g + h0 + (h1 - h0) * gone / all, g + h0 + (h1 - h0) * (gone + d) / all, tone, side); gone += d } }
      run([[243.6, -17.4], [238.6, -25.4], [242.8, -41.4]], k.y(243.6, -17.4) - g + .05, 2.5); k.platform([[241.4, -41], [241.8, -43.4], [244, -44.6], [246.6, -43.6], [247, -41]], g + 2.5, 'stone', side, 1.2); run([[245.6, -41.4], [241.8, -26], [250.8, -11.6]], 2.5, 4.4)
      run([[251.6, -5.4], [257.4, 3.4], [272.6, 6.4]], k.y(251.6, -5.4) - g + .05, 2.5); k.platform([[272, 7.8], [274.6, 6.8], [275, 4.4], [273.4, 2]], g + 2.5, 'stone', side, 1.2); run([[272.8, 3], [259, .2], [252.4, -9.6]], 2.5, 4.4); k.platform([[249.4, -12.6], [253.6, -8.6], [256.4, -10.6], [252, -16.6]], g + 4.4, 'stone', side, .9) }
    // 방목기념관 앞: 넓은 계단은 동쪽으로 갈수록 찻길에 묻히고, 동쪽 끝은 비탈길로 오른다. 마당, 난간, 깃대, 산학협력관으로 가는 다리
    const road = k.y(53.5, 28.7), top = road + 1.7, u: Point = [.9, -.435], v0: Point = [.435, .9], O: Point = [41, 44.3], n = 15, stone = '#d2c8b0'
    // 난간 줄: 동쪽 담 끝에서 다리 앞까지. 디딤판은 이 줄에서 끝난다
    const E0: Point = [69.2, 32.9], E1: Point = [58.9, 40.3], east = (back: number) => { const p: Point = [O[0] + v0[0] * back, O[1] + v0[1] * back], cut = (a: Point, c: Point) => { const d: Point = [c[0] - a[0], c[1] - a[1]]; return ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / (u[0] * d[1] - u[1] * d[0]) }; return Math.min(cut([69.9, 28.5], E0), cut(E0, E1)) }
    const edge = (a: number, back: number): Point => [O[0] + u[0] * a + v0[0] * back, O[1] + u[1] * a + v0[1] * back], B = (n - 1) * .33 - .1
    k.platform([edge(-1.4, B), edge(13.6, B), [57.75, 38.73], E1, [64, 47.4], [60, 50], [46.4, 63.2], [46.6, 58.7], [43.7, 54.5], [41.2, 49.9]], top, 'stone', stone, 9)
    for (let i = 0; i < n; i++) { const back = i * .33, h = top - (n - 1 - i) * .16 - .005, a0 = -2, a1 = east(back), W = a1 - a0, [x, z] = edge((a0 + a1) / 2, back), yaw = Math.atan2(-u[1], u[0]); k.b.box(W, h - road + 3, .34, x, (h + road - 3) / 2, z, i & 1 ? '#bfa996' : '#b7a28f', yaw); k.b.box(W, .03, .36, x, h + .003, z, i & 1 ? '#ddd1c0' : '#e4d9c9', yaw); k.b.box(W, .03, .05, x - v0[0] * .16, h + .004, z - v0[1] * .16, '#978b7c', yaw); k.solid(x, z, W, .34, yaw, h, road - 3) }
    { const a: Point = [68.65, 32.13], c: Point = [58.3, 39.5], h0 = k.y(68.65, 32) + .3; k.b.add(slab(a, c, 1.9, [road - 3, road - 3], [h0, top + .01]), '#d8cfbd'); const d = Math.hypot(c[0] - a[0], c[1] - a[1]), w: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], q = (m: number, o: number): Point => [a[0] + w[0] * m - w[1] * o, a[1] + w[1] * m + w[0] * o]; k.deck([q(0, -.95), q(d, -.95), q(d, 1.25), q(0, 1.25)], (x, z) => h0 + (top + .01 - h0) * Math.max(0, Math.min(1, ((x - a[0]) * w[0] + (z - a[1]) * w[1]) / d)))
      // 찻길에서 비탈로 이어지는 세모난 포장. 서쪽으로 갈수록 좁아지며 계단에 닿는다
      const A = q(0, .95), C = q(d * .62, .95), g = q(1, 2.2), ground = Math.max(k.y(...g), road) + .03, hc = h0 + (top - h0) * .62; k.face([[A[0], h0, A[1]], [C[0], hc, C[1]], [g[0], ground, g[1]], [g[0], ground, g[1]]], '#d3c9b8')
      const det = (C[1] - g[1]) * (A[0] - g[0]) + (g[0] - C[0]) * (A[1] - g[1]); k.deck([A, C, g], (x, z) => { const i = ((C[1] - g[1]) * (x - g[0]) + (g[0] - C[0]) * (z - g[1])) / det, j = ((g[1] - A[1]) * (x - g[0]) + (A[0] - g[0]) * (z - g[1])) / det; return i * h0 + j * hc + (1 - i - j) * ground }) }
    const rail = (line: Point[]) => { for (let i = 1; i < line.length; i++) { const [a, e] = [line[i - 1], line[i]], d = Math.hypot(e[0] - a[0], e[1] - a[1]), t = -Math.atan2(e[1] - a[1], e[0] - a[0]), q = Math.max(1, Math.round(d / 2)); for (const h of [.35, .6, .85, 1.1]) k.b.box(d, .05, .05, (a[0] + e[0]) / 2, top + h, (a[1] + e[1]) / 2, '#c3c9c8', t); for (let j = 0; j <= q; j++) k.b.box(.07, 1.1, .07, a[0] + (e[0] - a[0]) * j / q, top + .55, a[1] + (e[1] - a[1]) * j / q, '#c3c9c8'); const s = Math.sin(t) * .1, c = Math.cos(t) * .1; k.blocks.push({ ring: [[a[0] - s, a[1] - c], [e[0] - s, e[1] - c], [e[0] + s, e[1] + c], [a[0] + s, a[1] + c]], top: top + 1.1, bottom: top - 1 }) } }
    yews(k, ([[68.2, 37.6, 4.2, 2], [61.8, 42.4, 3.6, 1.7]] as const).map(([x, z, up, r]) => [x, z, top + up - k.y(x, z), r])); rail([E0, E1]); for (const [x, z] of [[65.4, 37.2], [64.2, 38], [63, 38.8]]) { k.b.add(new THREE.CylinderGeometry(.05, .1, 13, 6).translate(x, top + 6.5, z), '#d3d7d7'); k.b.add(new THREE.SphereGeometry(.1, 8, 6).translate(x, top + 13, z), '#c9cdcd') }
    { const a: Point = [60.7, 47.5], c: Point = [72.2, 67.2], d = Math.hypot(c[0] - a[0], c[1] - a[1]), v: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], yaw = -Math.atan2(v[1], v[0]); steel(k, a, c, 4.6, top + .01)
      // 화강석 바닥, 문 앞 화분 둘
      for (let i = 0; i * .9 < d; i++) for (let j = 0; j < 4; j++) { const s = i * .9 + .45, o = -1.65 + j * 1.1; k.b.box(.87, .02, 1.07, a[0] + v[0] * s - v[1] * o, top + .02, a[1] + v[1] * s + v[0] * o, ['#d3cdc0', '#c9c3b6', '#d9d4c8', '#cdc6b7'][(i * 7 + j * 3) % 4], yaw) }
      for (const o of [-1.7, 1.7]) { const x = c[0] - v[0] * 1.2 - v[1] * o, z = c[1] - v[1] * 1.2 + v[0] * o; k.b.add(new THREE.CylinderGeometry(.24, .17, .42, 10).translate(x, top + .23, z), '#b5683f'); k.b.add(new THREE.ConeGeometry(.24, .75, 8).translate(x, top + .8, z), '#4d6b37') } }
     k.lean([73.2, 27.4], [69.7, 33.2], .4, k.y(73.2, 27.4) + .65, top + .05, '#ddd3c1', undefined, { cap: '#e6dece', from: road - 3 })
    // 정원: 배전함, 그림 타일 붙은 낮은 담과 위의 회양목, 돌무더기 비탈, 긴 의자
    k.box(57, 80, 1.7, 2.2, 1.3, '#dfe3e3', .2, 0, true); { const a: Point = [63.4, 76.6], c: Point = [70.6, 72.4], yaw = Math.atan2(4.2, 7.2), g = k.y(67, 75); k.wall([a, c], 0, '#d9c892', { top: g + 1.7, cap: '#e3d6ab', thick: .4 }); for (const m of [.12, .3, .42]) { const x = a[0] + (c[0] - a[0]) * m + .12, z = a[1] + (c[1] - a[1]) * m + .2; k.b.box(1.15, 1.4, .06, x, g + .85, z, '#eceeea', yaw); k.b.box(.4, .7, .08, x, g + .9, z, '#3f454c', yaw) } k.bench(68.8, 74.8, yaw) } k.table(48.6, 104.4, 0, '#8a5f3e', '#5d4029', '#94683f'); k.table(46, 101.4, 1, '#8a5f3e', '#5d4029', '#94683f')
    for (const [o, r] of [[0, .6], [-1.5, .5]]) k.rocks([[48.6, 70.4 + o], [54, 68.6 + o], [60, 66.6 + o], [67.4, 65.6 + o]], r, '#a3a098')
    // 차세대과학관으로 건너는 길
    const s0 = k.y(169, -34.6); k.bridge([169.6, -33.4], [185.4, -6.9], 4.6, s0 + .02, s0 + .6, '#c8c4b8')
    // 다리 끝 유리 문간과 처마
    { const yaw = -Math.atan2(26.5, 15.8), y = s0 + .6, at = (m: number, o: number): Point => [185.8 + .512 * m - .859 * o, -6.2 + .859 * m + .512 * o]; const put = (m: number, o: number, w: number, h: number, d: number, up: number, tone: string) => { const [x, z] = at(m, o); k.b.box(w, h, d, x, y + up + h / 2, z, tone, yaw) }
      put(-1.2, 0, 3.4, .14, 5.2, 2.75, '#d8cfa8'); for (const o of [-2.4, 2.4]) { put(-1.1, o, 3, 2.7, .05, .05, '#9fb9b8'); for (const m of [-2.6, -1.1, .3]) put(m, o, .1, 2.75, .12, 0, '#d5dadb') } put(.35, 0, .1, 2.7, 4.6, 0, '#3a464b'); for (const o of [-1.6, -.5, .5, 1.6]) put(.28, o, .08, 2.7, .08, 0, '#cfd6d7') }
    for (const [x, z] of [[133, -11.4], [135.6, -9.6]]) k.box(x, z, 1.2, 2.2, .25, '#2b6ba8', .515, 0, true)
  },
}
