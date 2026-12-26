import * as THREE from 'three'
import type { Point } from '../campus'
import { clippedGlobes } from '../plants'
import { slab } from '../works'
import type { Kit, Yard } from '../yards'
import type { Built, Tools } from './buildings'
import { nearby } from './near'
import { side } from './side'
import { yews } from './topiary'

/**
 * 자연캠퍼스 체육관. 2025년 거리뷰 여덟 자리에서 쟀다(높이 30cm, 가로 50cm 안팎).
 * 어림: 지붕 기울기와 꼭대기 창 높이, 북쪽과 동쪽 벽(나무와 옆 건물에 가림), 경사로가 2층에 닿는 자리
 */
const C: Point = [284.6, -33], TILE = '#cdc6a6', JOINT = '#a39b7d', DARK = '#26292b'

export function gym({ b, group, rings, solids, foot, wall, no }: Tools): Built {
  const ring = rings[0], G = foot([240, -50]), h = (v: number) => G + v, at = (k: number) => ring.map(([x, z]): Point => [C[0] + (x - C[0]) * k, C[1] + (z - C[1]) * k]), y = Math.min(...ring.map(foot)) - 1, { fine, close } = nearby(group, C, h(8))
  /** 여덟 벽의 한 조각. 벽 i에서 f0~f1, 아래는 k0 크기의 높이 h0, 위는 k1 크기의 높이 h1 */
  const patch = (i: number, f0: number, f1: number, k0: number, h0: number, k1: number, h1: number) => {
    const j = (i + 1) % 8, p = (k: number, f: number, v: number) => { const x = ring[i][0] + (ring[j][0] - ring[i][0]) * f, z = ring[i][1] + (ring[j][1] - ring[i][1]) * f; return [C[0] + (x - C[0]) * k, h(v), C[1] + (z - C[1]) * k] }
    const [a, c, d, e] = [p(k0, f0, h0), p(k0, f1, h0), p(k1, f1, h1), p(k1, f0, h1)]; return [...a, ...c, ...d, ...a, ...d, ...e]
  }
  const skin = (list: number[][], tone: string) => { const v = list.flat(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const n = g.getAttribute('normal'); if (n.getX(0) * (v[0] - C[0]) + n.getZ(0) * (v[2] - C[1]) < 0) { const w: number[] = []; for (let i = 0; i < v.length; i += 9) w.push(...v.slice(i, i + 3), ...v.slice(i + 6, i + 9), ...v.slice(i + 3, i + 6)); g.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); g.computeVertexNormals() } fine.add(g, tone) }
  const all = [0, 1, 2, 3, 4, 5, 6, 7], long = (i: number) => Math.hypot(ring[(i + 1) % 8][0] - ring[i][0], ring[(i + 1) % 8][1] - ring[i][1])
  /** 기운 면에 긋는 줄눈: 가로는 rows 칸, 세로는 gap 미터마다 */
  const joints = (k0: number, h0: number, k1: number, h1: number, rows: number, gap: number, tone: string, wide = .022) => {
    const K = (v: number) => k0 + (k1 - k0) * (v - h0) / (h1 - h0) + .0007; const list: number[][] = []
    for (const i of all) { for (let r = 1; r < rows; r++) { const v = h0 + (h1 - h0) * r / rows; list.push(patch(i, 0, 1, K(v - wide / 2), v - wide / 2, K(v + wide / 2), v + wide / 2)) } const d = long(i), n = Math.round(d / gap); for (let j = 1; j < n; j++) list.push(patch(i, j / n - wide / 2 / d, j / n + wide / 2 / d, K(h0), h0, K(h1), h1)) }
    skin(list, tone)
  }
  // 북동쪽 아래: 체육문화관 옆 주차장까지 내려가는 타일 벽
  for (const [q, up] of [[[[262.6, -67.6], [264.2, -71.4], [272.4, -77.6], [279.4, -81.6], [288, -87.4], [294.5, -80], [290, -60]], foot([266, -80]) - G + .06], [[[289.4, -84], [294.5, -80], [299, -73.5], [308, -66], [318, -46], [300, -40], [286, -62]], 3.5]] as [Point[], number][]) { wall([q], G - 15, h(up), 'ivorytile', { down: true }); b.volume(q, h(up) - .2, h(up), '#b9b8ae'); solids.push({ ring: q, top: h(up) }) }
  { // 남쪽 모서리: 체육문화관 뒤 막다른 길 끝에 선 타일 벽과 그 위 마당. 항공사진 윤곽
    const q: Point[] = [[316, -33], [325, -32.9], [326.4, -32.3], [330.2, -24.4], [319.2, -17.4], [313, -19]]; wall([q], G - 15, h(3.5), 'ivorytile', { down: true }); b.volume(q, h(3.3), h(3.52), '#a8a48c'); solids.push({ ring: q, top: h(3.52) })
    for (const [i, j] of [[2, 3], [3, 4]]) { const p = q[i], e = q[j]; b.box(Math.hypot(e[0] - p[0], e[1] - p[1]) + .3, .75, .3, (p[0] + e[0]) / 2, h(3.75), (p[1] + e[1]) / 2, '#dcdbd0', -Math.atan2(e[1] - p[1], e[0] - p[0])) } }

  // 1층: 물러난 타일 벽에 낮고 어두운 창, 모서리와 세 칸마다 네모 기둥
  wall([at(.93)], y, h(-.6), 'ivorytile', { down: true }); wall([at(.93)], h(-.6), h(4.7), 'gymtile'); b.volume(at(1.02), h(4.52), h(4.62), '#8f8a76')
  all.forEach(i => { const s = side(at(.99)[i], at(.99)[(i + 1) % 8], C, G); for (let j = 0; j < 3; j++) { const m = Math.max(.5, j * s.long / 3); s.box(b, m - .45, m + .45, y - G, 4.55, 0, .9, TILE); s.box(fine, m - .03, m + .03, -.4, 4.5, -.02, .02, JOINT) } })
  // 2층 난간: 위로 갈수록 벌어지는 크림색 타일 띠
  b.loft(at(1.021), at(1.034), h(4.6), h(6.3), TILE); b.loft(at(1.034), at(1.006), h(6.3), h(6.32), '#dbd5b9'); joints(1.021, 4.6, 1.034, 6.3, 8, .5, JOINT)
  // 유리 띠, 가운데가 불룩하게 꺾인 금속판, 다시 유리 띠
  wall([at(1.014)], h(6.28), h(8.7), 'gymband')
  b.volume(at(1.024), h(8.2), h(8.26), '#7f8688'); b.loft(at(1.024), at(1.046), h(8.25), h(10), '#b9c2c8'); b.loft(at(1.046), at(1.013), h(10), h(12.35), '#c9d0d1'); b.volume(at(1.013), h(12.3), h(12.36), '#a9afae')
  joints(1.046, 10, 1.013, 12.35, 1, 4.9, '#8f9698', .05); joints(1.024, 8.25, 1.046, 10, 1, 4.9, '#8f9698', .05); skin(all.flatMap(i => [patch(i, 0, 1, 1.0467, 9.94, 1.0475, 10.02), patch(i, 0, 1, 1.0475, 10.02, 1.0455, 10.1)]), '#7e8688')
  { // 판을 타고 흐른 빗물 자국
    const run: number[][] = []; for (const i of all) for (let j = 0; j < 9; j++) { const f = ((j * .618 + i * .37) % 1) * .96 + .02, w = (.1 + j % 3 * .09) / long(i), len = .4 + (j * 7 % 5) * .4, up = j % 2 === 0, K = (v: number) => up ? 1.046 - (v - 10) / 2.35 * .033 + .0008 : 1.024 + (v - 8.25) / 1.75 * .022 + .0008, top = up ? 12.3 : 9.95, low = Math.max(up ? 10.12 : 8.3, top - len); run.push(patch(i, f, f + w, K(low), low, K(top), top)) } skin(run, '#aab0ae') }
  wall([at(1.001)], h(12.35), h(13.95), 'gymband2')
  // 처마: 크림색 타일, 살짝 뒤로 눕는다. 그 위로 물러난 검은 난간과 낮은 지붕
  b.volume(at(1.013), h(13.4), h(13.46), '#a59e84'); b.loft(at(1.013), at(.996), h(13.45), h(14.3), TILE); joints(1.013, 13.45, .996, 14.3, 4, .5, JOINT); b.volume(at(.996), h(14.2), h(14.32), '#d6d0b4')
  b.loft(at(.955), at(.95), h(14.3), h(15.3), '#2f3539'); b.volume(at(.957), h(15.3), h(15.5), '#87919a'); all.forEach(i => { const s = side(at(.956)[i], at(.956)[(i + 1) % 8], C, G); for (let j = 0; j < 4; j++) s.box(fine, j * s.long / 4, j * s.long / 4 + .12, 14.3, 15.35, -.05, .05, '#8f989d') })
  { const lo = at(.95), hi = at(.13), v: number[] = []; for (const i of all) { const j = (i + 1) % 8; v.push(lo[i][0], h(15.45), lo[i][1], hi[j][0], h(19), hi[j][1], lo[j][0], h(15.45), lo[j][1], lo[i][0], h(15.45), lo[i][1], hi[i][0], h(19), hi[i][1], hi[j][0], h(19), hi[j][1]) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); if (g.getAttribute('normal').getY(0) < 0) { for (let i = 0; i < v.length; i += 9) for (let q = 0; q < 3; q++) [v[i + 3 + q], v[i + 6 + q]] = [v[i + 6 + q], v[i + 3 + q]]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals() } b.add(g, '#84938a') }
  b.add(new THREE.CylinderGeometry(5, 5, 1.6, 8).translate(C[0], h(19.4), C[1]), '#55605c'); b.add(new THREE.CylinderGeometry(4.6, 5.3, .5, 8).translate(C[0], h(20.4), C[1]), '#84938a')

  // 북서쪽 현관: 기둥 사이를 막은 짙은 유리벽에 검은 틀의 유리 상자 셋이 붙어 나온다. 2025년 거리뷰 세 자리로 쟀다
  { const s = side(ring[0], ring[1], C, G), f0 = foot(s.at(12, -3)) - G, top = f0 + 3.05, out = -1.7, back = .72, eave = f0 + 3.35, dark = 'glass#46545a', frost = '#8d9d9a', mid = f0 + .9
    // 유리벽과 그 위 타일 띠
    s.box(b, .3, s.long - .3, f0 - 1, f0 + .1, back, back + .3, '#6b6a62'); s.box(b, .3, s.long - .3, f0 + .1, eave, back + .04, back + .24, dark); s.box(b, .3, s.long - .3, eave, 4.55, back - .05, back + .3, TILE); s.box(b, .3, s.long - .3, eave - .1, eave, back - .06, back + .28, DARK); s.box(b, .3, s.long - .3, f0 + 1.02, f0 + 1.1, back - .02, back + .06, DARK)
    for (let m = .5; m < s.long - .3; m += 1.24) s.box(b, m - .04, m + .04, f0, eave, back - .03, back + .06, DARK); solids.push({ ring: s.quad(.3, s.long - .3, back, back + 1.6), top: h(4.5) })
    for (const h1 of [.33, .66]) s.box(fine, .3, s.long - .3, eave + h1, eave + h1 + .02, back - .062, back - .05, JOINT)
    /** 유리 한 칸: 아래는 뿌연 유리. 틀, 유리, 붙임종이를 서로 다른 깊이에 둔다 */
    const pane = (m0: number, m1: number, leaf: boolean) => { const e = leaf ? .07 : .04, lo = f0 + .16, hi = top - .55; s.box(b, m0 + e, m1 - e, mid + .05, hi - e, out + .08, out + .11, dark); s.box(b, m0 + e, m1 - e, lo + e, mid - .05, out + .08, out + .11, frost); s.box(b, m0, m1, mid - .05, mid + .05, out + .02, out + .13, DARK); s.box(b, m0, m1, lo - .02, lo + e, out + .02, out + .13, DARK); s.box(b, m0, m1, hi - e, hi, out + .02, out + .13, DARK); for (const [a, c] of [[m0, m0 + e], [m1 - e, m1]]) s.box(b, a, c, lo, hi, out + .02, out + .13, DARK) }
    const grip = (m: number) => { s.box(fine, m - .02, m + .02, f0 + .55, f0 + 1.75, out - .07, out - .03, '#d9dcda'); for (const v of [.7, 1.6]) s.box(fine, m - .015, m + .015, f0 + v, f0 + v + .03, out - .04, out + .04, '#d9dcda') }
    const paper = (m: number, v: number, w: number, t: number, tone = '#eef0ec') => { s.box(fine, m - w / 2, m + w / 2, f0 + v, f0 + v + t, out + .05, out + .062, tone); if (tone !== '#eef0ec') s.box(fine, m - w * .34, m + w * .34, f0 + v + t * .3, f0 + v + t * .72, out + .042, out + .05, '#e8eeea') }
    // 칸 너비의 몫: 1은 붙박이, 0은 문짝, -1은 안으로 열린 문
    for (const [m0, m1, cells] of [[1.9, 8.9, [1.3, 0, 0, 1, 0, 0, 1.3]], [11.5, 18.2, [1.25, 0, 0, 0, 0, 1.25]], [20.5, 26.9, [1.25, 0, 0, -1, 0, 1.3]]] as [number, number, number[]][]) {
      s.box(b, m0 - .06, m1 + .06, top - .55, top, out - .12, back + .1, DARK); s.box(b, m0 - .06, m1 + .06, top - .3, top - .28, out - .13, out - .11, '#3c4144'); s.box(b, m0, m1, f0 - .5, f0 + .05, out, back + .1, '#6f706c'); for (const m of [m0, m1]) { s.box(b, m - .14, m + .14, f0 - .3, top - .5, out - .08, out + .2, DARK); const e = m === m0 ? 1 : -1; s.box(b, m - .02 + e * .02, m + .02 + e * .02, mid, top - .55, out + .2, back, dark); s.box(b, m - .02 + e * .02, m + .02 + e * .02, f0 + .1, mid, out + .2, back, frost); s.box(b, m - .05, m + .05, mid - .05, mid + .05, out + .2, back, DARK); s.box(b, m - .05, m + .05, f0 - .1, f0 + .16, out + .2, back, DARK); s.box(b, m - .05, m + .05, f0, top - .5, (out + back) / 2, (out + back) / 2 + .09, DARK) }
      s.box(b, m0 + .1, m1 - .1, f0 - .1, f0 + .15, out + .01, out + .14, DARK); const unit = (m1 - m0 - .28) / cells.reduce((n, c) => n + (c > 0 ? c : 1), 0); let m = m0 + .14, pair = 0
      for (const c of cells) { const w = unit * (c > 0 ? c : 1)
        if (c < 0) { s.box(b, m, m + w, f0 + .1, top - .55, .2, .3, '#1a1f21'); s.box(b, m, m + .05, f0 + .1, top - .55, out + .1, .2, '#2a3032'); s.box(b, m + .02, m + .07, f0 + .16, top - .62, out - .82, out + .02, dark); for (const [a, d, r, t] of [[f0 + .14, f0 + .24, -.86, .04], [top - .68, top - .58, -.86, .04], [mid - .05, mid + .05, -.86, .04], [f0 + .14, top - .58, -.86, -.78], [f0 + .14, top - .58, -.04, .04]]) s.box(b, m, m + .09, a, d, out + r, out + t, DARK); solids.push({ ring: s.quad(m, m + .1, out - .86, out), top: h(top) }) }
        else { pane(m, m + w, c === 0); if (c === 0) { grip(pair % 2 ? m + .16 : m + w - .16); pair++ } }
        const x = m + w / 2; if (m0 > 20) { if (c === 1.25) { paper(x - .3, 1.3, .34, .46, '#3c8f62'); paper(x + .24, 1.34, .22, .31) } else if (c === 1.3) { paper(x - .24, 1.45, .3, .42, '#2f62a8'); paper(x + .28, 1.25, .34, .5, '#3c8f62') } else if (c === 0) { paper(x, 1.32, .22, .3); if (m < m0 + 3) paper(x, 1.08, .34, .2) } } else if (m0 < 5 && c === 1.3) { paper(x - .2, 1.3, .3, .42); paper(x + .25, 1.34, .22, .31) }
        m += w }
      solids.push({ ring: s.quad(m0 - .1, m1 + .1, out, back), top: h(top) })
    }
    // 오른쪽 상자 앞에 놓인 종이 상자
    s.box(fine, 25.7, 26.05, f0 - .05, f0 + .62, out - .62, out - .3, '#b08d62') }
  { const p = at(1.031)[1], q = at(1.031)[2], f = .085, m: Point = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], n = side(p, q, C).n; no(m, h(11.25), -n[0], -n[1], '#24468f', 2.3) }
  close(); solids.push({ ring: at(1.04), top: h(14.3), bottom: h(4.5) }, { ring: at(.94), top: h(4.7) }); return { base: y, top: h(20.6), roof: h(14.3) }
}

/** 땅에서 2층으로 오르는 크림색 타일 경사로 둘. 난간은 속이 찬 벽이고 갈 지 자로 한 번 꺾인다 */
function ramps(k: Kit) {
  const g = k.y(240, -50), { fine, close } = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, [246, -20], g + 3)
  const parapet = (a: Point, c: Point, ya: number, yc: number, drop = .85) => {
    const d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), n = Math.max(1, Math.round(d / 3)), p = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], v = (f: number) => ya + (yc - ya) * f
    k.b.add(slab(a, c, .3, [ya - drop, yc - drop], [ya + 1.05, yc + 1.05]), TILE); for (const o of [-.5, -.15, .2, .55, .9]) fine.add(slab(a, c, .32, [ya + o, yc + o], [ya + o + .025, yc + o + .025]), JOINT); k.b.add(slab(a, c, .36, [ya + 1.03, yc + 1.03], [ya + 1.1, yc + 1.1]), '#dbd5b9')
    for (let i = 0; i < n; i++) { const [x, z] = p((i + .5) / n), y = v((i + .5) / n); k.solid(x, z, d / n, .3, yaw, y + 1.05, y - .8) }
  }
  const run = (line: Point[], h0: number, h1: number, w = 2.5) => {
    const all = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0); let gone = 0
    for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], ya = g + h0 + (h1 - h0) * gone / all, yc = g + h0 + (h1 - h0) * (gone + d) / all, at = (m: number, o: number): Point => [a[0] + u[0] * m - u[1] * o, a[1] + u[1] * m + u[0] * o], y = (m: number) => ya + (yc - ya) * m / d
      k.b.add(slab(a, c, w, [ya - .4, yc - .4], [ya, yc]), '#b7b2a0'); for (const s of [-1, 1]) parapet(at(i > 1 ? -.1 : 0, s * w / 2), at(d + (i < line.length - 1 ? .1 : 0), s * w / 2), ya, yc)
      for (let m = 4; m < d - 1; m += 6) { const [x, z] = at(m, 0), low = k.soil(x, z); if (y(m) - low > 1.5) { k.b.box(.45, y(m) - low + .2, .45, x, (y(m) + low) / 2 - .5, z, TILE, -Math.atan2(u[1], u[0])); k.solid(x, z, .45, .45, 0, y(m) - .4, low - 1) } }
      k.way([at(-.2, -w / 2), at(d + .2, -w / 2), at(d + .2, w / 2), at(-.2, w / 2)], (x, z) => y(Math.max(0, Math.min(d, (x - a[0]) * u[0] + (z - a[1]) * u[1])))); gone += d }
  }
  const rest = (ring: Point[], y: number, edge: [number, number][]) => { k.platform(ring, y, 'stone', TILE, .5); for (const [i, j] of edge) parapet(ring[i], ring[j], y, y) }
  run([[243.6, -17.4], [238.6, -25.4], [242.8, -41.4]], k.y(243.6, -17.4) - g + .05, 3.2); rest([[241.4, -41], [241.9, -43.2], [244.2, -44.2], [246.6, -43.2], [247.1, -41]], g + 3.2, [[0, 1], [1, 2], [2, 3], [3, 4]]); run([[245.6, -41.4], [241.8, -26], [250.8, -11.6]], 3.2, 5.2)
  run([[251.6, -5.4], [257.4, 3.4], [272.6, 6.4]], k.y(251.6, -5.4) - g + .05, 2.6); rest([[272, 7.8], [274.6, 6.8], [275, 4.4], [273.4, 2]], g + 2.6, [[0, 1], [1, 2], [2, 3]]); run([[272.8, 3], [259, .2], [252.4, -9.6]], 2.6, 5.2); k.platform([[249.4, -12.6], [253.6, -8.6], [256.4, -10.6], [252, -16.6]], g + 5.2, 'stone', TILE, 1.2); parapet([249.6, -12.2], [251.2, -10.4], g + 5.2, g + 5.2)
  close()
}

export const gymYard: Partial<Yard> = {
  floors: [{ ring: [[251.4, -62], [247.6, -58.6], [242, -55], [240, -45], [238.4, -34], [243, -36], [247, -47], [252.6, -57.4]], look: 'shade' }, { ring: [[239.4, -43], [243, -47], [250, -40], [254, -28], [253, -15], [247, -14.4], [242.4, -20], [240, -25.4], [242.6, -37]], look: 'shade' }],
  build: k => {
    ramps(k)
    // 이름판 옆 다듬은 나무: 큰 반달, 뾰족한 것 둘, 우산처럼 깎은 것 하나, 턱을 따라 둥근 떨기 두 줄
    yews(k, [[247.6, -51.2, 3.7, 1.05], [246.2, -45.8, 3.6, 1]])
    const ball = (x: number, z: number, r: number, up = 0): [number, number, number, number] => [x, k.soil(x, z) + up - r * .1, z, r], [ux, uz] = [246.6, -48.4]
    k.b.add(new THREE.CylinderGeometry(.13, .2, 2.4, 7).translate(ux, k.soil(ux, uz) + 1.1, uz), '#5b4a3b'); k.solid(ux, uz, .5, .5, 0, k.soil(ux, uz) + 2, k.soil(ux, uz) - 1)
    k.out.push(clippedGlobes([ball(248.6, -55.4, 2.1), ball(249.4, -54.6, 1.8, .1), ...[[250.4, -62.2], [248.8, -60.5], [251, -60.4], [249.4, -58.6], [251.8, -58.6], [247.2, -58.4]].map(([x, z], i) => ball(x, z, .72 + i * 5 % 4 * .05)), ball(ux, uz, 2, 2.9), ball(ux - .5, uz + .6, 1.7, 2.3), ball(ux + .4, uz - .5, 1.8, 2.2), ball(ux, uz, 1.1, 4.1),
      ...[[243.4, -57], [242.7, -55.4], [242.2, -53.6], [241.8, -51.8], [241.5, -50], [241.2, -48.2], [240.9, -46.4], [240.6, -44.6]].map(([x, z], i) => ball(x + .5, z, .55 + i * 5 % 4 * .05)), ...[[245.2, -58.2], [244.6, -56.2], [243.9, -52.8], [243.7, -50.4], [243.2, -47.6]].map(([x, z], i) => ball(x, z, .66 + i * 3 % 4 * .06)), ...[[240.2, -42.2], [239.7, -40], [239.2, -37.8], [238.8, -35.8], [238.1, -33.8], [237.4, -31.8], [236.8, -29.8], [236.4, -27.8], [236.2, -25.8], [236.8, -23.8], [237.8, -22]].map(([x, z]) => ball(x, z, .5))]))
    // 앞마당 끝 낮은 돌담
    k.wall([[251, -64.6], [252.9, -61.6]], .85, '#bab8b0', { cap: '#c9c7bf', thick: .3 })
  },
}
