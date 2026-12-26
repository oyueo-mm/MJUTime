import { SOFT } from './ink'
import { snow, snowHead } from './weather'
import * as THREE from 'three'
import { kept } from './pictures'
import type { Point } from './campus'
import type { Kit } from './yards'

const TONES = ['#33502a', '#3f6030', '#4c7037', '#5b7f3f', '#2b4524', '#6c8f49']
const looks = kept<string, THREE.MeshStandardMaterial>()
/** 덩굴 잎 그림. sheet는 빈틈없이, drape는 아래로 갈수록 성기게 늘어진다 */
function leaves(name: 'sheet' | 'drape') {
  const have = looks.get(name); if (have) return have
  const N = 512, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!; canvas.width = canvas.height = N; let s = name === 'sheet' ? 91 : 57; const r = () => (s = s * 16807 % 2147483647) / 2147483647
  const leaf = (x: number, y: number, k: number, tone: string) => { const turn = r() * 6.3; c.fillStyle = tone; for (const dx of [-N, 0, N]) for (const dy of name === 'sheet' ? [-N, 0, N] : [0]) { const px = x + dx, py = y + dy; if (px < -k * 2 || px > N + k * 2 || py < -k * 2 || py > N + k * 2) continue; c.save(); c.translate(px, py); c.rotate(turn); c.beginPath(); c.moveTo(0, -k * 1.2); c.quadraticCurveTo(k, -k * .5, k * .75, k * .6); c.lineTo(0, k * .9); c.lineTo(-k * .75, k * .6); c.quadraticCurveTo(-k, -k * .5, 0, -k * 1.2); c.fill(); c.restore() } }
  if (name === 'sheet') { c.fillStyle = '#1c2b18'; c.fillRect(0, 0, N, N); for (let i = 0; i < 2600; i++) leaf(r() * N, r() * N, 6 + r() * 6, i < 900 ? TONES[4] : TONES[Math.floor(r() * 6)]) }
  else { // 줄기마다 길이가 다르다
    const strands = Array.from({ length: 46 }, (_, i) => [(i + r()) * N / 46, N * (.3 + r() * r() * .68)]); for (const [x, len] of strands) for (let y = 0; y < len; y += 7) leaf(x + (r() - .5) * 20 * (1 - y / N * .5), y, (6 + r() * 5) * (1 - .35 * y / len), TONES[Math.floor(r() * 6)]) }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.wrapT = name === 'sheet' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.anisotropy = 12
  const made = new THREE.MeshStandardMaterial({ map, roughness: .9, side: name === 'sheet' ? THREE.FrontSide : THREE.DoubleSide, alphaTest: name === 'sheet' ? 0 : .4 }); looks.set(name, made); return made
}
const mesh = (k: Kit, at: number[], uv: number[], name: 'sheet' | 'drape') => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, leaves(name)); m.castShadow = name === 'sheet'; m.receiveShadow = true; k.out.push(m) }

/** 빈틈없는 잎 그림에 빛깔을 입힌 재질. 다듬은 나무에 쓴다 */
/** 깎은 산울타리의 윗면에 앉는 눈. 옆면은 위쪽 잎에만 성기게 */
const snowy = (shader: THREE.WebGLProgramParametersWithUniforms) => {
  shader.uniforms.kSnow = snow
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;vUp=normal.y;')
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;varying float vUp;float in1(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x);}float in2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(in1(i),in1(i+vec2(1,0)),f.x),mix(in1(i+vec2(0,1)),in1(i+vec2(1,1)),f.x),f.y);}\n${snowHead('in2')}`)
    .replace('#include <map_fragment>', '#include <map_fragment>\nif(kSnow>0.)diffuseColor.rgb=snowed(diffuseColor.rgb,vAt.xz+vec2(0.,vAt.y),mix(.3,1.,smoothstep(.2,.7,vUp)),length(fwidth(vAt.xz)));')
}
export function clipped(tone: string, bright = 1) { const key = 'clip' + tone + bright, have = looks.get(key); if (have) return have; const made = leaves('sheet').clone(); made.color.set(tone).multiplyScalar(bright); made.onBeforeCompile = snowy; looks.set(key, made); return made }

/** 가파른 비탈을 덮은 덩굴. 상자 안에서 기울기가 steep보다 큰 자리에만 깔고, 울퉁불퉁하게 부풀린다 */
export function ivySheet(k: Kit, [x0, z0, x1, z1]: number[], steep: number, keep: (x: number, z: number) => boolean = () => true) {
  const S = .8, W = Math.round((x1 - x0) / S), H = Math.round((z1 - z0) / S), id = new Map<number, number>(), at: number[] = [], uv: number[] = [], index: number[] = []
  const slope = (x: number, z: number) => [(k.soil(x + .7, z) - k.soil(x - .7, z)) / 1.4, (k.soil(x, z + .7) - k.soil(x, z - .7)) / 1.4]
  const vertex = (i: number, j: number) => { const key = j * (W + 1) + i, had = id.get(key); if (had !== undefined) return had
    const x = x0 + i * S, z = z0 + j * S, [a, b] = slope(x, z), g = Math.hypot(a, b), n = 1 / Math.hypot(1, g), lump = .5 + .28 * Math.sin(x * 1.7 + z * .9) + .22 * Math.sin(x * .8 - z * 2.3 + 1.4) + .2 * Math.sin(x * 3.1 + z * 2.7), up = Math.min(1, Math.max(0, (g - steep * .7) / (steep * .6))) * (.2 + .4 * Math.max(0, lump)) - .05, y = k.soil(x, z)
    at.push(x - a * n * up, y + n * up, z - b * n * up); uv.push((x + z * .35) / 2.6, (y * .9 - z * .6) / 2.6); id.set(key, at.length / 3 - 1); return at.length / 3 - 1 }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + (i + .5) * S, z = z0 + (j + .5) * S; if (!keep(x, z) || Math.hypot(...slope(x, z)) < steep) continue; const a = vertex(i, j), b = vertex(i + 1, j), c = vertex(i + 1, j + 1), d = vertex(i, j + 1); index.push(a, d, b, b, d, c) }
  if (!index.length) return
  // 가장자리는 땅속으로 넣어 톱니가 보이지 않게
  const used = new Uint8Array(at.length / 3); for (const v of index) used[v]++; used.forEach((n, v) => { if (n < 6) at[v * 3 + 1] = k.soil(at[v * 3], at[v * 3 + 2]) - .22 })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); const m = new THREE.Mesh(g, leaves('sheet')); m.castShadow = m.receiveShadow = true; k.out.push(m)
}

/** 담 위에서 늘어진 덩굴 한 폭. p, q는 담 앞면, out은 앞쪽 방향 */
export function drape(k: Kit, p: Point, q: Point, [yp, yq]: [number, number], out: Point, len: number) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / 1.2)), at: number[] = [], uv: number[] = [], shift = (p[0] * .37 + p[1] * .61) % 1
  for (let i = 0; i < n; i++) for (const [f0, f1, v0, v1, o0, o1] of [[i / n, (i + 1) / n, 1, .72, -.3, .24], [i / n, (i + 1) / n, .72, 0, .24, .07]]) {
    const point = (f: number, v: number, o: number) => { const b = o * (1 + .25 * Math.sin(f * d * 2.1)); at.push(p[0] + (q[0] - p[0]) * f + out[0] * b, yp + (yq - yp) * f + (v === 1 ? .16 : .1 - (1 - v) * len), p[1] + (q[1] - p[1]) * f + out[1] * b); uv.push(f * d / 3.2 + shift, v) }
    for (const [f, v, o] of [[f0, v0, o0], [f0, v1, o1], [f1, v1, o1], [f0, v0, o0], [f1, v1, o1], [f1, v0, o0]]) point(f, v, o) }
  mesh(k, at, uv, 'drape')
}

/** 잎이 빈틈없이 덮은 세운 면. out은 보이는 쪽 */
export function leafWall(k: Kit, p: Point, q: Point, [yp, yq]: [number, number], low: number, out: Point) {
  const [a, c, ya, yc] = (q[0] - p[0]) * out[1] - (q[1] - p[1]) * out[0] > 0 ? [p, q, yp, yq] : [q, p, yq, yp], d = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.6, at: number[] = [], uv: number[] = []
  for (const [e, y, u] of [[a, low, 0], [c, low, d], [c, yc, d], [a, low, 0], [c, yc, d], [a, ya, 0]] as const) { at.push(e[0], y, e[1]); uv.push(u, y / 2.6) }
  mesh(k, at, uv, 'sheet')
}

/** 마름모로 비스듬히 쌓은 축대 돌. 한 장이 3m */
export function diamonds() {
  const N = 512, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!; canvas.width = canvas.height = N; c.fillStyle = '#3d3830'; c.fillRect(0, 0, N, N); const n = 8, w = N / n, tones = ['#ab9c86', '#9b8d77', '#b8aa92', '#8c7f6b', '#a4977f']
  let s = 33; const r = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) { const x = (i + (j % 2) / 2) * w, y = j * w / 2, tone = tones[Math.floor(r() * 5)], h = w / 2 - 3, j4 = [0, 1, 2, 3].map(() => (r() - .5) * 7); for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const px = x + dx, py = y + dy; if (px < -w || px > N + w || py < -w || py > N + w) continue; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = c.fillStyle = tone; c.beginPath(); c.moveTo(px + j4[0], py - h + 6); c.lineTo(px + h - 6, py + j4[1]); c.lineTo(px + j4[2], py + h - 6); c.lineTo(px - h + 6, py + j4[3]); c.closePath(); c.fill(); c.stroke() } }
  for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(255,250,235,.10)' : 'rgba(40,34,26,.12)'; c.fillRect(r() * N, r() * N, 2, 2) }
  return canvas
}

/** 굽은 가지에서 늘어진 잎 한 가닥. points는 위에서 아래로 [바깥으로, 높이], 폭은 w */
export function fronds(k: Kit, list: { x: number; z: number; a: number; w: number; points: [number, number][] }[]) {
  const at: number[] = [], uv: number[] = []
  list.forEach(({ x, z, a, w, points }, i) => { const c = Math.cos(a), s = Math.sin(a), n = points.length - 1, shift = i * .37 % 1, run = points.map(() => 0); for (let j = 1; j <= n; j++) run[j] = run[j - 1] + Math.hypot(points[j][0] - points[j - 1][0], points[j][1] - points[j - 1][1])
    const put = (j: number, e: number) => { const [o, y] = points[j], half = w * e * (.45 + .55 * Math.min(1, j / 2)); at.push(x + c * o - s * half, y, z + s * o + c * half); uv.push(shift + e * w / 3.2, 1 - run[j] / run[n] * .97) }
    for (let j = 0; j < n; j++) for (const [p, e] of [[j, -.5], [j + 1, -.5], [j + 1, .5], [j, -.5], [j + 1, .5], [j, .5]]) put(p, e) })
  mesh(k, at, uv, 'drape')
}
