import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { row } from './draw'

/** 가는 철제 다리: 돌판 바닥, 옆 보, 네 줄 난간 */
const steel = (k: Kit, a: Point, c: Point, w: number, h: number) => {
  const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], t = -Math.atan2(u[1], u[0]), at = (s: number, v: number): Point => [a[0] + u[0] * s + n[0] * v, a[1] + u[1] * s + n[1] * v], bar = (v: number, up: number, tall: number, wide: number, tone: string) => { const [x, z] = at(d / 2, v); k.b.box(d, tall, wide, x, h + up, z, tone, t) }
  bar(0, -.09, .18, w, '#b9bbb8'); for (const s of [-1, 1]) { const v = s * w / 2; bar(v, -.28, .6, .16, '#6f767c'); for (const up of [.25, .47, .69]) bar(v, up, .035, .035, '#7d858a'); bar(v, 1.05, .07, .08, '#626a70'); for (let m = 0; m <= d + .1; m += 1.5) { const [x, z] = at(Math.min(m, d), v); k.b.box(.06, 1.05, .1, x, h + .52, z, '#6f767c', t) } const [x, z] = at(d / 2, v); k.solid(x, z, d, .2, t, h + 1.1, h - .6) }
  for (let m = 2; m < d; m += 3) { const [x, z] = at(m, 0); k.b.box(.14, .3, w, x, h - .35, z, '#6f767c', t) }
  for (const s of [-1, 1]) { const p = at(d * .55, s * 1.2), g = k.y(...p); k.b.box(.4, h - .5 - g, .4, p[0], (h - .5 + g) / 2, p[1], '#7b8287', t) }
  k.deck([at(-.4, -w / 2), at(d + .3, -w / 2), at(d + .3, w / 2), at(-.4, w / 2)], () => h)
}

export const places: Partial<Yard> = {
  floors: [
    // 방목기념관 뒤 잔디 언덕의 오솔길과 뜰
    { ring: [[21, 73], [29, 75], [38, 77], [46, 80], [52, 85], [56, 91], [54.4, 92], [50.4, 86.4], [45, 81.8], [37.4, 78.8], [28.6, 76.8], [20.6, 75]], look: 'tan' }, { ring: [[54.4, 92], [57, 95.4], [62, 96.6], [69, 94.4], [77.4, 91.4], [78, 93], [69.6, 96.2], [62, 98.4], [56, 97], [52.6, 92.8]], look: 'tan' }, { ring: [[69.4, 66], [72, 66], [82.6, 88.6], [84, 92.6], [76, 93.4]], look: 'brick' },
    
    { ring: [[18, 52], [70, 23], [70, 29], [44, 43.4], [38.5, 47.6], [22, 58.6]], look: 'asphalt' },
    
    
  ],
  cross: [],
  clear: [[[4, 56], [24, 60], [46, 70], [70, 64], [84, 92], [60, 100], [4, 98]], [[18, 50], [46, 34], [72, 22], [80, 40], [76, 66], [52, 60], [20, 72]], [[86, 40], [160, -4], [172, 14], [100, 62]], [[119, -22], [136, -26], [140, -8], [152, 18], [134, 24]], [[160, -40], [176, -46], [192, -4], [180, -4]]],
  trees: [
    
    ...row([180, -34], [196, -12], 5, 3, .9), ...row([176.6, -40], [184, -28], 3, 7, 1),
      [66.4, 41.4, 5, 1.05], [71.6, 38.4, 3, .8], [75, 44, 3, .9], [68.8, 47.6, 6, .8], [20.4, 57, 5, .8], [64, 88.6, 5, .5], [62.2, 88, 4, 1.15], [65.8, 87.4, 4, 1.1], [64.6, 90.6, 4, 1.15], [62.4, 90.4, 4, 1.05], [66.4, 89.6, 4, 1.05], [64, 86.6, 4, 1.05], [60.6, 89.2, 4, .85], [67.6, 88.4, 4, .85], [72, 90, 3, 1.35], [59.4, 84.6, 1, .7], [59, 72.6, 4, 1], [62, 72, 4, .9], [57, 80.4, 4, .9], [9, 62, 3, 1.1], [14, 66, 3, 1.15], [17, 71, 0, 1], [7, 72, 3, 1.1], [12, 78, 3, 1.05], [18, 82, 3, .95], [6, 84, 0, 1.1], [10, 92, 3, 1], [50, 62, 0, .5], [56, 64.4, 4, 1.1], [133.4, -13.6, 0, .9], [137, -9.6, 0, .85],
  ],
  hedges: [{ line: [[132, -12.6], [138.6, -7]], size: .8, gap: 1.6 }, { line: [[167.2, -31.6], [174.4, -19.6]], size: .6 }, { line: [[172.6, -34.4], [179.6, -22.6]], size: .6 }],
  build: k => {
    // 체육관 옆 흰 경사로 둘: 땅에서 오르내려 2층 문에서 만난다
    { const g = k.y(240, -50), tone = '#d9d3bf', side = '#e4dfcd', run = (line: Point[], h0: number, h1: number) => { const all = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0); let gone = 0; for (let i = 1; i < line.length; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); k.bridge(line[i - 1], line[i], 2.5, g + h0 + (h1 - h0) * gone / all, g + h0 + (h1 - h0) * (gone + d) / all, tone, side); gone += d } }
      run([[243.6, -17.4], [238.6, -25.4], [242.8, -41.4]], k.y(243.6, -17.4) - g + .05, 2.5); k.platform([[241.4, -41], [241.8, -43.4], [244, -44.6], [246.6, -43.6], [247, -41]], g + 2.5, 'stone', side, 1.2); run([[245.6, -41.4], [241.8, -26], [250.8, -11.6]], 2.5, 4.4)
      run([[251.6, -5.4], [257.4, 3.4], [272.6, 6.4]], k.y(251.6, -5.4) - g + .05, 2.5); k.platform([[272, 7.8], [274.6, 6.8], [275, 4.4], [273.4, 2]], g + 2.5, 'stone', side, 1.2); run([[272.8, 3], [259, .2], [252.4, -9.6]], 2.5, 4.4); k.platform([[249.4, -12.6], [253.6, -8.6], [256.4, -10.6], [252, -16.6]], g + 4.4, 'stone', side, .9) }
    // 방목기념관 앞 넓은 계단과 마당, 깃대, 산학협력관으로 가는 길
    const road = k.y(53.5, 28.7), top = road + 2, u: Point = [.869, -.494], n = 12, W = 33.1; k.platform([[72, 31.7], [41.8, 48.9], [41.4, 52], [42.4, 55], [46.6, 65.4], [55, 57.2], [59.6, 50.6], [63.6, 47.4], [66, 45.6], [64, 43.6], [74, 38]], top, 'stone', '#d2c8b0', 14); k.wall([[46.8, 65.2], [55, 57], [59.4, 50.8]], 1, '#d2c8b0', { top: top + 1, cap: '#ddd4bf' })
    for (let i = -6; i < n; i++) { const back = i * .35 + .175, x = 54.09 + .494 * back, z = 37.04 + .869 * back, h = top - (n - 1 - i) * .167 - .005; k.b.box(W, h - road + 3, .36, x, (h + road - 3) / 2, z, i & 1 ? '#d6cbb9' : '#dfd5c4', .517); k.b.box(W, .03, .05, x - .494 * .17, h + .004, z - .869 * .17, '#978b7c', .517); const p = (a: number, e: number): Point => [x + u[0] * a + .494 * e, z + u[1] * a + .869 * e]; k.blocks.push({ ring: [p(-W / 2, -.18), p(W / 2, -.18), p(W / 2, .18), p(-W / 2, .18)], top: h, bottom: road - 3 }) }
    const rail = (line: Point[]) => { for (let i = 1; i < line.length; i++) { const [a, e] = [line[i - 1], line[i]], d = Math.hypot(e[0] - a[0], e[1] - a[1]), t = -Math.atan2(e[1] - a[1], e[0] - a[0]), q = Math.max(1, Math.round(d / 2)); for (const h of [.35, .6, .85, 1.1]) k.b.box(d, .05, .05, (a[0] + e[0]) / 2, top + h, (a[1] + e[1]) / 2, '#c3c9c8', t); for (let j = 0; j <= q; j++) k.b.box(.07, 1.1, .07, a[0] + (e[0] - a[0]) * j / q, top + .55, a[1] + (e[1] - a[1]) * j / q, '#c3c9c8'); const s = Math.sin(t) * .1, c = Math.cos(t) * .1; k.blocks.push({ ring: [[a[0] - s, a[1] - c], [e[0] - s, e[1] - c], [e[0] + s, e[1] + c], [a[0] + s, a[1] + c]], top: top + 1.1, bottom: top - 1 }) } }
    rail([[73.4, 37.6], [64.4, 43.2], [66, 45.6]]); for (const [x, z] of [[65.4, 38], [63.4, 39.2], [61.4, 40.4]]) { k.b.add(new THREE.CylinderGeometry(.05, .1, 13, 6).translate(x, top + 6.5, z), '#d3d7d7'); k.b.add(new THREE.SphereGeometry(.1, 8, 6).translate(x, top + 13, z), '#c9cdcd') }
    { const a: Point = [60.7, 47.5], c: Point = [72.2, 67.2], d = Math.hypot(c[0] - a[0], c[1] - a[1]), v: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], yaw = -Math.atan2(v[1], v[0]); steel(k, a, c, 4.6, top + .01)
      // 화강석 바닥, 문 앞 화분 둘
      for (let i = 0; i * .9 < d; i++) for (let j = 0; j < 4; j++) { const s = i * .9 + .45, o = -1.65 + j * 1.1; k.b.box(.87, .02, 1.07, a[0] + v[0] * s - v[1] * o, top + .02, a[1] + v[1] * s + v[0] * o, ['#d3cdc0', '#c9c3b6', '#d9d4c8', '#cdc6b7'][(i * 7 + j * 3) % 4], yaw) }
      for (const o of [-1.7, 1.7]) { const x = c[0] - v[0] * 1.2 - v[1] * o, z = c[1] - v[1] * 1.2 + v[0] * o; k.b.add(new THREE.CylinderGeometry(.24, .17, .42, 10).translate(x, top + .23, z), '#b5683f'); k.b.add(new THREE.ConeGeometry(.24, .75, 8).translate(x, top + .8, z), '#4d6b37') } }
     k.wall([[70.6, 29.4], [83, 22.6]], .8, '#d9d2c2', { cap: '#e3ddcf' }); k.box(20.4, 55.4, 4, .8, .5, '#d9d0bd', .588)
    // 차세대과학관으로 건너는 길
    const s0 = k.y(169, -34.6); k.bridge([169.6, -33.4], [185.4, -6.9], 4.6, s0 + .02, s0 + .6, '#c8c4b8')
    // 다리 끝 유리 문간과 처마
    { const yaw = -Math.atan2(26.5, 15.8), y = s0 + .6, at = (m: number, o: number): Point => [185.8 + .512 * m - .859 * o, -6.2 + .859 * m + .512 * o]; const put = (m: number, o: number, w: number, h: number, d: number, up: number, tone: string) => { const [x, z] = at(m, o); k.b.box(w, h, d, x, y + up + h / 2, z, tone, yaw) }
      put(-1.2, 0, 3.4, .14, 5.2, 2.75, '#d8cfa8'); for (const o of [-2.4, 2.4]) { put(-1.1, o, 3, 2.7, .05, .05, '#9fb9b8'); for (const m of [-2.6, -1.1, .3]) put(m, o, .1, 2.75, .12, 0, '#d5dadb') } put(.35, 0, .1, 2.7, 4.6, 0, '#3a464b'); for (const o of [-1.6, -.5, .5, 1.6]) put(.28, o, .08, 2.7, .08, 0, '#cfd6d7') }
    k.bollards([[123, -4.6], [128.8, -8.2]], 1.7, '#e0b43a'); for (const [x, z] of [[133, -11.4], [135.6, -9.6]]) k.box(x, z, 1.2, 2.2, .25, '#2b6ba8', .515, 0, true)
  },
}
