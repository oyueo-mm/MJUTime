import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../campus'
import type { Kit } from '../yards'
import { clipped } from '../ivy'
import { clippedGlobes } from '../plants'

/** 깎은 산울타리 빛깔. 둘레 나무보다 조금 밝고 누렇다 */
const TONE = '#dbe2b4'
/** 옆모습을 돌려 만든 다듬은 나무. 겉은 살짝 울퉁불퉁하다 */
function turned(x: number, y: number, z: number, h: number, r: number, side: (t: number) => number, turns = 11, rows = 7) {
  const at: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= turns; i++) { const t = j / rows, a = i % turns / turns * Math.PI * 2, w = r * side(t) * (1 + .07 * Math.sin(a * 3 + t * 9 + x) + .05 * Math.sin(a * 7 - t * 13 + z)); at.push(x + Math.cos(a) * w, y + t * h, z + Math.sin(a) * w); uv.push(i / turns * Math.max(1, Math.round(r * 4)), t * h / 1.6) }
  for (let j = 0; j < rows; j++) for (let i = 0; i < turns; i++) { const p = j * (turns + 1) + i, q = p + turns + 1; index.push(p, q, p + 1, p + 1, q, q + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g
}
const put = (k: Kit, parts: THREE.BufferGeometry[], tone: string, bright: number) => { const mesh = new THREE.Mesh(mergeGeometries(parts), clipped(tone, bright)); mesh.castShadow = mesh.receiveShadow = true; k.out.push(mesh) }
/** 뾰족하게 다듬은 주목. [x, z, 높이, 밑 반지름] */
export function yews(k: Kit, spots: [number, number, number, number][]) {
  put(k, spots.map(([x, z, h, r]) => { const y = k.y(x, z); k.solid(x, z, r, r, 0, y + h * .7, y - 1); return turned(x, y - .05, z, h, r, t => t < .14 ? .8 + .2 * Math.sin(t / .14 * Math.PI / 2) : Math.pow(1 - (t - .14) / .86, .8) + .02) }), '#aebfa6', 1.3)
}
/** 둥글게 다듬은 떨기. [x, z, 반지름] */
export function globes(k: Kit, spots: [number, number, number][]) { k.out.push(clippedGlobes(spots.map(([x, z, r]) => [x, k.y(x, z) - r * .1, z, r]))) }
/** 돌 화분 안의 네모난 떨기. y는 밑면 높이 */
export function clipBox(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 1, 5), at = g.getAttribute('position'), uv = g.getAttribute('uv'), n = g.getAttribute('normal')
  for (let i = 0; i < at.count; i++) {
    const [px, py, pz] = [at.getX(i), at.getY(i), at.getZ(i)], e = Math.sin(px * 5 + pz * 2.3) * .04 + Math.sin(pz * 4.1 + x) * .035
    if (Math.abs(n.getY(i)) > .5) uv.setXY(i, px / 1.6, pz / 1.6); else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, pz / 1.6, py / 1.6); else uv.setXY(i, px / 1.6, py / 1.6)
    if (py > 0) at.setXYZ(i, px * .95, py + e, pz * .99)
  }
  g.computeVertexNormals(); put(k, [g.rotateY(yaw).translate(x, y + h / 2, z)], TONE, 1.3)
}
/** 네모나게 깎은 울타리. 가운데 줄을 따라 폭 w, 높이 h로 두르고 겉을 조금 울퉁불퉁하게 */
export function boxed(k: Kit, rows: { line: Point[]; w: number; h: number }[], tone = TONE, bright = 1.3) {
  const side: Point[] = [[-.5, -.15], [-.5, .84], [-.42, 1], [.42, 1], [.5, .84], [.5, -.15]], parts = rows.map(({ line, w, h }) => {
    const at: number[] = [], uv: number[] = [], index: number[] = [], spine: { p: Point; n: Point; m: number }[] = []; let run = 0
    line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n: Point = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]
      if (i) { const o = line[i - 1], d = Math.hypot(p[0] - o[0], p[1] - o[1]), steps = Math.max(1, Math.round(d / 1.1)), f: Point = [-(p[1] - o[1]) / d, (p[0] - o[0]) / d]; for (let j = 1; j < steps; j++) spine.push({ p: [o[0] + (p[0] - o[0]) * j / steps, o[1] + (p[1] - o[1]) * j / steps], n: f, m: run + d * j / steps }); run += d; k.solid((o[0] + p[0]) / 2, (o[1] + p[1]) / 2, d, w, -Math.atan2(p[1] - o[1], p[0] - o[0]), k.y(...p) + h, Math.min(k.y(...o), k.y(...p)) - 1) }
      spine.push({ p, n, m: run }) })
    const lump = (x: number, y: number, z: number) => Math.sin(x * 2.1 + y * 3) * .035 + Math.sin(z * 2.9 - y * 2 + x) * .03
    for (const { p, n, m } of spine) { let girth = 0; side.forEach(([s, t], i) => { const x = p[0] + n[0] * s * w, z = p[1] + n[1] * s * w, y = k.y(x, z), e = lump(x, t, z); at.push(x + n[0] * Math.sign(s) * e, y + t * h + (t > .5 ? e : 0), z + n[1] * Math.sign(s) * e); if (i) girth += Math.hypot((s - side[i - 1][0]) * w, (t - side[i - 1][1]) * h); uv.push(m / 1.6, girth / 1.6) }) }
    const N = side.length; for (let i = 1; i < spine.length; i++) for (let j = 1; j < N; j++) { const a = (i - 1) * N + j - 1, c = i * N + j - 1; index.push(a, a + 1, c, c, a + 1, c + 1) }
    for (const [e, flip] of [[0, true], [spine.length - 1, false]] as const) { const o = at.length / 3; for (let j = 0; j < N; j++) { const a = (e * N + j) * 3; at.push(at[a], at[a + 1], at[a + 2]); uv.push(side[j][0] * w / 1.6, side[j][1] * h / 1.6) } for (let j = 2; j < N; j++) index.push(...(flip ? [o, o + j, o + j - 1] : [o, o + j - 1, o + j])) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g })
  put(k, parts, tone, bright)
}
