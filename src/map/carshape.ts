import * as THREE from 'three'
import { MIRROR, PLACED } from './glass'

/** 세운 차의 모양. 상표 없는 세 가지(세단, SUV, 작은 차)이고 치수는 흔한 국산 차에 맞춘 어림이다.
 *  앞은 -z. 차체는 위에서 본 둘레(앞 가운데 → 옆 → 뒤 가운데)를 높이마다 쌓아 만들고, 칸마다 칠·유리·검정·등을 나눠 준다.
 *  fine은 가까이에서 볼 자세한 모양, 아니면 칸을 줄인 모양. 겉 윤곽은 같아서 바뀔 때 튀지 않는다 */
type V = [number, number, number]
type Tone = 'paint' | 'glass' | string
export interface Model {
  /** 길이의 반, 너비의 반, 바퀴 축의 앞뒤, 바퀴 반지름 */
  long: number; wide: number; axle: [number, number]; wheel: number
  /** 옆에서 본 어깨 높이: [z, y] */
  top: [number, number][]
  /** 유리 칸: 밑 높이, 지붕 높이, 밑 앞뒤, 지붕 앞뒤, 밑 너비의 반, 지붕 너비의 반 */
  cabin: { belt: number; roof: number; low: [number, number]; up: [number, number]; base: number; slim: number }
  /** 문 틈의 z, 가운데 기둥(옆 유리 길이에서의 몫) */
  doors: number[]; pillar: number; sill: number
  /** 뒤 등: 가로로 이은 띠인지, 모서리에 선 것인지 */
  bar: boolean; clad: boolean
}
export const MODELS: Model[] = [
  { long: 2.36, wide: .92, axle: [-1.42, 1.38], wheel: .335, top: [[-2.36, .7], [-2.1, .79], [-1.5, .88], [-.95, .95], [0, .96], [1.3, .99], [1.8, 1.02], [2.2, 1.01], [2.36, .97]], cabin: { belt: .93, roof: 1.42, low: [-1.12, 1.86], up: [-.2, .98], base: .81, slim: .61 }, doors: [-.86, .18, 1.12], pillar: .47, sill: .2, bar: true, clad: false },
  { long: 2.3, wide: .94, axle: [-1.36, 1.36], wheel: .365, top: [[-2.3, .86], [-2.08, .96], [-1.5, 1.04], [-1, 1.09], [0, 1.09], [1.4, 1.13], [2.1, 1.14], [2.3, 1.1]], cabin: { belt: 1.06, roof: 1.62, low: [-1.16, 2.24], up: [-.38, 1.72], base: .83, slim: .66 }, doors: [-.84, .2, 1.1], pillar: .42, sill: .27, bar: false, clad: true },
  { long: 1.86, wide: .81, axle: [-1.2, 1.2], wheel: .3, top: [[-1.86, .74], [-1.68, .84], [-1.2, .94], [-.9, .97], [0, .97], [1.2, 1.01], [1.7, 1.02], [1.86, .98]], cabin: { belt: .94, roof: 1.47, low: [-1.14, 1.8], up: [-.42, 1.36], base: .72, slim: .57 }, doors: [-.76, .22, .98], pillar: .46, sill: .19, bar: false, clad: false },
]
const BLACK = '#1b1c1e', SEAM = '#303335', LAMP = '#93a1a9', RED = '#8d1b18', ALLOY = '#a4aaad', PLATE = '#eceeed'
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const lineAt = (line: [number, number][], z: number) => { if (z <= line[0][0]) return line[0][1]; for (let i = 1; i < line.length; i++) if (z <= line[i][0]) { const [a, p] = line[i - 1], [b, q] = line[i], t = (z - a) / (b - a); return mix(p, q, t) } return line.at(-1)![1] }

/** 네모를 모아 두었다가 이웃한 면끼리 부드럽게(접힌 각이 큰 곳은 날 서게) 이어 칠, 유리, 나머지로 나눈다 */
class Panels {
  private at: V[] = []; private tones: Tone[] = []
  quad(a: V, b: V, c: V, d: V, tone: Tone) { for (const t of [[a, b, c], [a, c, d]] as V[][]) { this.at.push(...t); this.tones.push(tone) } }
  /** 왼쪽에도 똑같이 */
  both(a: V, b: V, c: V, d: V, tone: Tone) { const m = ([x, y, z]: V): V => [-x, y, z]; this.quad(a, b, c, d, tone); this.quad(m(d), m(c), m(b), m(a), tone) }
  finish(crease = .72) {
    const near = new Map<string, THREE.Vector3[]>(), key = (p: V) => p.map(v => Math.round(v * 2000)).join(), faces: (THREE.Vector3 | null)[] = []
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
    this.tones.forEach((_, i) => { const p = this.at.slice(i * 3, i * 3 + 3); a.set(...p[0]); b.set(...p[1]).sub(a); c.set(...p[2]).sub(a); const n = b.clone().cross(c); if (n.length() < 1e-7) { faces.push(null); return } faces.push(n); for (const q of p) { const k = key(q), list = near.get(k); if (list) list.push(n); else near.set(k, [n]) } })
    const out = { paint: [[], [], []] as number[][], glass: [[], [], []] as number[][], trim: [[], [], []] as number[][] }, tint = new THREE.Color(), sum = new THREE.Vector3()
    faces.forEach((n, i) => { if (!n) return; const tone = this.tones[i], [at, normal, color] = tone === 'paint' ? out.paint : tone === 'glass' ? out.glass : out.trim, size = n.length()
      for (let k = 0; k < 3; k++) { const p = this.at[i * 3 + k]; sum.set(0, 0, 0); for (const m of near.get(key(p))!) if (m.dot(n) > crease * m.length() * size) sum.add(m); sum.normalize(); at.push(...p); normal.push(sum.x, sum.y, sum.z); if (tone !== 'paint' && tone !== 'glass') { tint.set(tone); color.push(tint.r, tint.g, tint.b) } } })
    const made = ([at, normal, color]: number[][]) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); if (color.length) g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g }
    return { paint: made(out.paint), glass: made(out.glass), trim: made(out.trim) }
  }
}
/** 앞뒤 끝의 둥근 모서리: [너비의 몫, 끝에서 들어온 거리] */
const NOSE: [number, number][] = [[0, 0], [.3, .008], [.52, .03], [.7, .075], [.85, .15], [.95, .27], [.99, .42]], BLUNT: [number, number][] = [[0, 0], [.52, .03], [.85, .15], [.99, .42]]

export function carShape(m: Model, fine: boolean) {
  const s = new Panels(), H = m.long, W = m.wide, ends = fine ? NOSE : BLUNT, arch = m.wheel + .055, steps = fine ? 8 : 4
  // 둘레의 오른쪽 반
  const ring: { x: number; z: number; low: number; seam?: boolean }[] = [], bottom = (z: number) => Math.max(m.sill, ...m.axle.map(a => { const d = Math.abs(z - a); return d < arch ? m.wheel + Math.sqrt(arch * arch - d * d) : 0 }))
  for (const [x, d] of ends) ring.push({ x: x * W, z: -H + d, low: m.sill + .03 * (1 - x) })
  const side = new Map<number, boolean>(), put = (z: number, seam = false) => { if (![...side.keys()].some(k => Math.abs(k - z) < .008)) side.set(z, seam) }
  if (fine) for (const z of m.doors) { put(z - .006, true); put(z + .006) }
  for (const a of m.axle) for (let k = 0; k <= steps; k++) put(a - arch * Math.cos(Math.PI * k / steps)); put(0)
  for (const [z, seam] of [...side].sort((a, b) => a[0] - b[0])) ring.push({ x: W, z, low: bottom(z), seam })
  for (const [x, d] of [...ends].reverse()) ring.push({ x: x * W, z: H - d * .8, low: m.sill + .06 })
  const out = ring.map((_, i): [number, number] => { const a = ring[Math.max(0, i - 1)], b = ring[Math.min(ring.length - 1, i + 1)]; if (!i) return [0, -1]; if (i === ring.length - 1) return [0, 1]; const l = Math.hypot(b.x - a.x, b.z - a.z); return [(b.z - a.z) / l, -(b.x - a.x) / l] })
  const levels: [number, number][] = fine ? [[0, .045], [.16, .008], [.42, .012], [.66, 0], [.76, .003], [.86, .012], [.95, .035], [1, .075]] : [[0, .045], [.16, .008], [.66, 0], [.76, .003], [.86, .012], [1, .075]]
  const p = ring.map((r, i) => levels.map(([f, inset]): V => { const end = r.x < W * .98 ? .6 : 1; return [Math.max(0, r.x - out[i][0] * inset), mix(r.low, lineAt(m.top, r.z), f), r.z - out[i][1] * inset * end] }))
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1], x = (a.x + b.x) / 2 / W, z = (a.z + b.z) / 2, front = z < -H + .3 && b.x > a.x, rear = z > H - .3 && b.x < a.x
    for (let l = 0; l < levels.length - 1; l++) {
      const f = (levels[l][0] + levels[l + 1][0]) / 2; let tone: Tone = 'paint'
      if (f < .16) { if (m.clad || front && x < .8 || rear && x < .8) tone = BLACK }
      else if (front) { if (f > .66 && f < .86 && x > .5) tone = x > .68 ? LAMP : '#3a4146'; else if (x < .5 && f > (m.clad ? .42 : .4) && f < .86) tone = BLACK }
      else if (rear) { if (m.bar ? f > .76 && f < .86 : f > .42 && f < .86 && x > .88) tone = RED }
      if (a.seam && f > .16 && f < .95) tone = SEAM
      s.both(p[i][l], p[i][l + 1], p[i + 1][l + 1], p[i + 1][l], tone)
    }
    // 바퀴 집과 바닥 턱
    if (a.x > W * .9 && b.x > W * .9) { const q = (v: V): V => [v[0] - .16, v[1], v[2]]; s.both(q(p[i][0]), p[i][0], p[i + 1][0], q(p[i + 1][0]), BLACK) }
  }
  // 윗면: 앞 덮개와 뒤 짐칸
  const lid = (edge: V[], rise: number, n: number, tone: (z: number) => Tone | null) => { const row = (e: V): V[] => Array.from({ length: n + 1 }, (_, k) => { const t = k / n * 2 - 1; return [e[0] * t, e[1] + rise * (1 - t * t) * Math.min(1, e[0] / .5), e[2]] }); for (let i = 0; i < edge.length - 1; i++) { const c = tone((edge[i][2] + edge[i + 1][2]) / 2); if (!c) continue; const a = row(edge[i]), b = row(edge[i + 1]); for (let k = 0; k < n; k++) s.quad(a[k], b[k], b[k + 1], a[k + 1], c) } }
  const { belt, roof, low, up, base, slim } = m.cabin
  lid(p.map(v => v.at(-1)!), .035, fine ? 6 : 4, () => 'paint')
  // 유리 칸: 앞 유리, 앞 기둥, 옆 유리 둘과 가운데 기둥, 뒤 기둥, 뒤 유리
  const bow = .2, back = .12, posts: { x: number; t: number; tone: Tone }[] = [{ x: 0, t: -1, tone: 'glass' }, ...(fine ? [{ x: .5, t: -1, tone: 'glass' }] : []), { x: .91, t: -1, tone: 'paint' }, { x: 1, t: .03, tone: 'glass' }, { x: 1, t: m.pillar - .015, tone: BLACK }, { x: 1, t: m.pillar + .02, tone: 'glass' }, { x: 1, t: m.clad ? .74 : .84, tone: m.clad ? BLACK : 'paint' }, ...(m.clad ? [{ x: 1, t: .77, tone: 'glass' }, { x: 1, t: .93, tone: 'paint' }] : []), { x: .9, t: 2, tone: 'glass' }, ...(fine ? [{ x: .5, t: 2, tone: 'glass' }] : []), { x: 0, t: 2, tone: 'glass' }]
  const bands = fine ? [-.08, .07, .5, .9, 1] : [-.08, .07, .9, 1]
  const q = posts.map(({ x, t }) => bands.map((f): V => { const g = Math.max(0, f), w = mix(base, slim, g) + .012 * Math.sin(Math.PI * g), a = mix(low[0], up[0], g), b = mix(low[1], up[1], g), y = mix(belt, roof, f); return t < 0 ? [w * x, y, a + bow * x * x] : t > 1 ? [w * x, y, b - back * x * x] : [w, y, mix(a + bow, b - back, t)] }))
  for (let i = 0; i < posts.length - 1; i++) for (let l = 0; l < bands.length - 1; l++) { const f = (bands[l] + bands[l + 1]) / 2, screen = posts[i].t < 0 && posts[i].x < .9 || posts[i + 1].t > 1 && posts[i].t > 1; s.both(q[i][l], q[i][l + 1], q[i + 1][l + 1], q[i + 1][l], f > .9 ? 'paint' : f < .07 && !screen ? 'paint' : posts[i].tone) }
  lid(q.map(v => v.at(-1)!), .06, fine ? 6 : 4, () => 'paint')
  // 밑, 번호판, 거울, 손잡이, 바퀴
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, tone: Tone) => { const [a, b, c] = [w / 2, h / 2, d / 2], v = (i: number, j: number, k: number): V => [x + i * a, y + j * b, z + k * c]; s.quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), tone); s.quad(v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1), tone); s.quad(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), tone); s.quad(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), tone); s.quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), tone) }
  box(W * 1.45, .4, H * 1.8, 0, .5, 0, BLACK)
  const nose = lineAt(m.top, -H), tail = lineAt(m.top, H); for (const [y, z] of [[mix(m.sill, nose, .3), -H], [mix(m.sill, tail, m.bar ? .36 : .56), H]]) { const o = Math.sign(z); box(.62, .17, .03, 0, y, z, '#2a2c2e'); box(.52, .11, .03, 0, y, z + o * .008, PLATE) }
  for (const x of [-1, 1]) {
    const y = belt + .1, z = low[0] + .5, g = new THREE.SphereGeometry(1, fine ? 8 : 5, fine ? 6 : 4).scale(.12, .075, .075).translate(x * (W + .07), y, z).toNonIndexed().getAttribute('position'); const v = (i: number): V => [g.getX(i), g.getY(i), g.getZ(i)]; for (let i = 0; i < g.count; i += 3) s.quad(v(i), v(i + 1), v(i + 2), v(i + 2), 'paint')
    if (fine) { box(.16, .03, .05, x * (W - .03), belt + .06, z, BLACK); for (const d of [m.doors[1] - .16, m.doors[2] - .16]) box(.03, .028, .17, x * (W - .002), mix(m.sill, lineAt(m.top, d), .8), d, 'paint') }
    for (const a of m.axle) wheel(s, x, W - .02, m.wheel, a, fine)
  }
  return s.finish()
}
function wheel(s: Panels, x: number, face: number, r: number, z: number, fine: boolean) {
  const n = fine ? 18 : 10, at = (u: number, radius: number, a: number): V => [x * u, r + Math.cos(a) * radius, z + Math.sin(a) * radius], turn = (list: [number, number, Tone][]) => { for (let i = 0; i < list.length - 1; i++) for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, [u, p, tone] = list[i], [v, q] = list[i + 1], f = [at(u, p, a), at(v, q, a), at(v, q, b), at(u, p, b)]; if (x > 0) f.reverse(); s.quad(f[0], f[1], f[2], f[3], tone) } }
  if (!fine) { turn([[face - .2, r, BLACK], [face - .02, r, BLACK], [face, r * .68, ALLOY], [face - .03, 0, ALLOY]]); return }
  turn([[face - .2, r * .98, BLACK], [face - .16, r, BLACK], [face - .03, r, BLACK], [face, r * .93, BLACK], [face, r * .72, ALLOY], [face - .012, r * .66, '#2b2d2f'], [face - .05, r * .6, '#2b2d2f'], [face - .06, 0, '#2b2d2f']])
  // 살 다섯
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, spot = (radius: number, w: number, u: number): V => [x * u, r + Math.cos(a) * radius - Math.sin(a) * w, z + Math.sin(a) * radius + Math.cos(a) * w], o = face - .012, i = face - .022, f = [spot(r * .7, -.045, o), spot(r * .7, .045, o), spot(.02, .035, i), spot(.02, -.035, i)]; if (x < 0) f.reverse(); s.quad(f[0], f[1], f[2], f[3], ALLOY) }
}

/** 반들거리는 칠: 비스듬히 볼수록 하늘과 둘레가 옅게 비친다 */
export function lacquer(lamp: { value: number }) {
  const material = new THREE.MeshStandardMaterial({ roughness: .34, metalness: .08 })
  material.onBeforeCompile = s => {
    s.uniforms.kLamp = lamp
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPane;varying vec3 vFace;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACED}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPane;varying vec3 vFace;uniform float kLamp;${MIRROR}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 v=normalize(vPane-cameraPosition),n=normalize(vFace);if(dot(n,v)>0.)n=-n;float f=.05+.6*pow(1.-max(dot(-v,n),0.),4.);diffuseColor.rgb*=1.-f*.6;totalEmissiveRadiance+=kMirror(v,n)*f*(1.-kLamp*.92);}`)
  }
  material.customProgramCacheKey = () => 'lacquer'; return material
}
