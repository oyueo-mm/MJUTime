import { SOFT } from './ink'
import * as THREE from 'three'
import { avenue } from './avenue'
import type { Builder } from './builder'
import type { Phase } from './busline'
import type { Point } from './campus'
import type { Crossing, Street } from './street'

/** 신호등: 기둥, 가로대, 등갓, 표지판, 불.
 *  정문 앞 여섯 기둥은 2026년 7월 거리뷰 네 자리에서 잰 것(±0.5m). 가좌로 삼거리는 모양만 맞추고 기둥 자리는 횡단보도에서 어림.
 *  불은 버스와 같은 시계(busline.ts의 phaseAt)로 켠다. */
type At = (x: number, z: number) => number
type Way = Point
/** 켜지는 때: 큰길 차, 정문에서 나오는 차, 보행 */
type Who = 'road' | 'gate' | 'walk'
type Cell = 'disc' | 'stand' | 'walk' | 'left' | 'tens' | 'ones'
export interface Lamp { x: number; y: number; z: number; yaw: number; size: number; who: Who; cell: Cell; tone: 'red' | 'amber' | 'green' }
type PlateName = 'left' | 'watch' | 'thirty' | 'nopark' | 'fifty' | 'west' | 'east'
interface Plate { name: PlateName; x: number; y: number; z: number; yaw: number; w: number; h: number; both: boolean }
interface Head { /** 가로대를 따라 기둥에서 떨어진 거리 */ at: number; face: Way; who: Who; arrow?: boolean }
interface Arm { way: Way; long: number; high: number; heads: Head[]; plates?: { name: PlateName; at: number; face: Way; w: number; h: number }[] }
interface Mast {
  foot: Point; high: number; r: number; arms: Arm[]
  /** 보행 신호가 보는 쪽 */ walk?: Way; /** 보행 신호를 기둥 옆으로 옮긴 거리 */ aside?: number
  /** 기둥에 매단 제어함이 있는 쪽 */ box?: Way
  /** 기둥에 바로 단 표지판 */ plates?: { name: PlateName; way: Way; out: number; high: number; face: Way; w: number; h: number }[]
}

const POLE = '#4b4f50', BAND = '#8d9394', SHELL = '#17191a', HOOD = '#101213', LENS = '#25282a'
const [EAST, SHOPS] = [[1, 0], [0, 1]].map(([s, o]): Way => { const a = avenue(0, 0), b = avenue(s, o); return [b[0] - a[0], b[1] - a[1]] }), back = ([x, z]: Way): Way => [-x, -z], WEST = back(EAST), SCHOOL = back(SHOPS)
const yawOf = ([x, z]: Way) => Math.atan2(x, z)

/** 정문 앞. 차례대로 공차 앞, 학생회관 계단 앞, 정문 서쪽 모퉁이, 정문 동쪽 모퉁이, 행정동 앞, 레드버튼 앞 */
const FRONT: Mast[] = [
  { foot: avenue(157.2, 4.3), high: 7.9, r: .15, walk: SCHOOL, aside: .34, box: EAST,
    arms: [
      { way: SCHOOL, long: 8.7, high: 5.95, heads: [{ at: 5, face: WEST, who: 'road' }, { at: 7.95, face: EAST, who: 'road' }], plates: [{ name: 'watch', at: 3.4, face: WEST, w: 1.5, h: .95 }, { name: 'left', at: 6.25, face: WEST, w: .9, h: 1.25 }] },
      // 정문에서 나오는 차가 마주 보는 신호
      { way: EAST, long: 4.75, high: 6.2, heads: [{ at: 4, face: SCHOOL, who: 'gate' }] },
    ],
    plates: [{ name: 'east', way: WEST, out: .85, high: 3.85, face: SCHOOL, w: 1.15, h: .4 }] },
  { foot: avenue(148.4, -7.6), high: 7.8, r: .12, walk: SHOPS, arms: [] },
  { foot: avenue(154.7, -9.8), high: 5.6, r: .085, walk: EAST, arms: [] },
  { foot: avenue(170.2, -8), high: 5.7, r: .1, walk: WEST, box: undefined, arms: [] },
  { foot: avenue(186.7, -5.8), high: 8.2, r: .15, walk: SHOPS, arms: [{ way: SHOPS, long: 8, high: 6.4, heads: [{ at: 4.3, face: EAST, who: 'road' }, { at: 7.4, face: WEST, who: 'road' }], plates: [{ name: 'left', at: 3, face: WEST, w: .9, h: 1.25 }] }],
    plates: [{ name: 'west', way: WEST, out: .85, high: 4.35, face: SHOPS, w: 1.15, h: .4 }, { name: 'thirty', way: SCHOOL, out: .5, high: 3.35, face: EAST, w: .6, h: .6 }, { name: 'nopark', way: SCHOOL, out: .5, high: 2.65, face: EAST, w: .6, h: .6 }] },
  { foot: avenue(176.6, 4.4), high: 8.1, r: .12, walk: SCHOOL, arms: [] },
]
/** 기둥 꼭대기 사이에 늘어진 전선 */
const WIRES: [number, number][] = [[0, 1], [1, 2], [4, 5]]

/** 거리뷰로 재지 않은 신호 횡단보도: 차가 보는 오른쪽 기둥에서 네 알짜리 둘 */
function plain(c: Crossing): Mast[] {
  const v: Point = [-c.u[1], c.u[0]]
  return [-1, 1].map((s): Mast => { const go: Way = [c.u[0] * s, c.u[1] * s], right: Way = [v[0] * s, v[1] * s], d = c.w / 2 + 1.2, long = c.w * .46
    return { foot: [c.x + right[0] * d + go[0] * (c.depth / 2 + 1), c.z + right[1] * d + go[1] * (c.depth / 2 + 1)], high: 7.8, r: .15, walk: back(right), aside: .3,
      arms: [{ way: back(right), long, high: 6.05, heads: [long - .9, long * .5].map(at => ({ at, face: back(go), who: 'road', arrow: true })), plates: [{ name: 'fifty', at: long * .5 - 1.5, face: back(go), w: .75, h: .75 }] }] } })
}
export const masts = (street: Street): Mast[] => [...street.crossings.some(c => c.signal && c.drawn) ? FRONT : [], ...street.crossings.filter(c => c.signal && !c.drawn).flatMap(plain)]

const STEP = .37, FLAT = .125
/** 가로대 밑에 달린 차 신호: 빨강이 차에서 볼 때 왼쪽 */
const RED_FIRST = (n: number, i: number) => (i - (n - 1) / 2) * STEP
/** 켜질 자리들. 등알 앞면에서 2cm 띄운다 */
export function lampsOf(street: Street, at: At): Lamp[] {
  const out: Lamp[] = []
  for (const m of masts(street)) {
    const base = at(...m.foot)
    for (const arm of m.arms) for (const h of arm.heads) {
      const yaw = yawOf(h.face), x = m.foot[0] + arm.way[0] * h.at, z = m.foot[1] + arm.way[1] * h.at, y = base + arm.high - .42, list = h.arrow ? ['red', 'amber', 'left', 'green'] as const : ['red', 'amber', 'green'] as const
      list.forEach((tone, i) => { const o = RED_FIRST(list.length, i); out.push({ x: x + Math.cos(yaw) * o + h.face[0] * (FLAT + .02), y, z: z - Math.sin(yaw) * o + h.face[1] * (FLAT + .02), yaw, size: .3, who: h.who, cell: tone === 'left' ? 'left' : 'disc', tone: tone === 'left' ? 'green' : tone }) })
    }
    if (m.walk) { const { x, z, yaw } = post(m, m.walk), f = FLAT + .02, put = (cell: Cell, tone: Lamp['tone'], row: number, side = 0, size = .27) => out.push({ x: x + m.walk![0] * f + Math.cos(yaw) * side, y: base + WALK_Y - row * STEP, z: z + m.walk![1] * f - Math.sin(yaw) * side, yaw, size, who: 'walk', cell, tone })
      put('stand', 'red', -1); put('walk', 'green', 0); put('tens', 'green', 1, -.062, .22); put('ones', 'green', 1, .062, .22) }
  }
  return out
}
const WALK_Y = 2.95
const post = (m: Mast, face: Way) => { const yaw = yawOf(face), out = m.r + .24, a = m.aside ?? 0; return { yaw, x: m.foot[0] + (a ? 0 : face[0] * out) + Math.cos(yaw) * a, z: m.foot[1] + (a ? 0 : face[1] * out) - Math.sin(yaw) * a } }

/** 두 점을 잇는 둥근 막대 */
function bar(a: THREE.Vector3, b: THREE.Vector3, r: number, r2 = r, n = 8) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), n); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2) }
/** 등알 위를 덮는 둥근 차양: 앞으로 갈수록 아래가 짧다. +z가 앞 */
const hood = /* @__PURE__ */ (() => { let made: THREE.BufferGeometry | null = null; return () => made ??= shade(12, a => .165 * Math.cos(a), a => .165 * Math.sin(a), a => .1 + .17 * Math.max(0, Math.sin(a) * .75 + .25), -.35, Math.PI + .35) })()
/** 보행 신호의 네모난 차양 */
const lid = /* @__PURE__ */ (() => { let made: THREE.BufferGeometry | null = null; const p = [[.17, -.15, .02], [.17, .16, .24], [-.17, .16, .24], [-.17, -.15, .02]]; return () => made ??= strip(p) })()
/** 얇은 판을 안팎 두 겹으로 */
function strip(p: number[][]) {
  const v: number[] = []; for (let i = 1; i < p.length; i++) { const [ax, ay, ad] = p[i - 1], [bx, by, bd] = p[i], q = [[ax, ay, 0], [bx, by, 0], [bx, by, bd], [ax, ay, ad]]; for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) v.push(...q[k]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g
}
function shade(n: number, x: (a: number) => number, y: (a: number) => number, d: (a: number) => number, from: number, to: number) { return strip(Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [x(a), y(a), d(a)] })) }

/** 차 신호 하나. 뒤는 뚜껑 이음과 경첩이 보인다 */
function carHead(b: Builder, x: number, y: number, z: number, yaw: number, n: number, top: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), w = n * STEP + .06, put = (a: number, u: number, d: number): [number, number, number] => [x + c * a + s * d, y + u, z - s * a + c * d], box = (bw: number, h: number, d: number, a: number, u: number, f: number, tone: string) => { const p = put(a, u, f); b.box(bw, h, d, ...p, tone, yaw) }
  box(w, .4, .15, 0, 0, .04, SHELL); box(w - .08, .33, .07, 0, 0, -.07, '#1f2224')
  for (let i = 0; i < n; i++) {
    const o = RED_FIRST(n, i); b.add(new THREE.CylinderGeometry(.15, .15, .02, 20).rotateX(Math.PI / 2).rotateY(yaw).translate(...put(o, 0, FLAT - .005)), LENS)
    b.add(hood().clone().rotateY(yaw).translate(...put(o, 0, FLAT - .01)), HOOD)
    box(STEP - .07, .25, .025, o, 0, -.115, '#2a2d2f'); for (const e of [-1, 1]) box(.045, .05, .04, o + e * .1, -.17, -.09, '#3a3e40') // 등알마다 뒤 뚜껑
  }
  // 가로대에 거는 ㄱ자 고리 둘
  for (const e of [-1, 1]) { const a = e * (w / 2 + .05), p = (q: number, u: number) => new THREE.Vector3(...put(q, u, 0)); b.add(bar(p(e * w / 2 - e * .02, -.02), p(a, -.02), .02, .02, 6), POLE); b.add(bar(p(a, -.04), p(a, top - y), .02, .02, 6), POLE); box(.07, .17, .17, a, top - y, 0, BAND) }
}
/** 보행 신호: 빨간 사람, 푸른 사람, 남은 시간 */
function walkHead(b: Builder, m: Mast, base: number) {
  const { x, z, yaw } = post(m, m.walk!), c = Math.cos(yaw), s = Math.sin(yaw), y = base + WALK_Y, put = (a: number, u: number, d: number): [number, number, number] => [x + c * a + s * d, y + u, z - s * a + c * d]
  for (const row of [-1, 0, 1]) { const u = -row * STEP; b.box(.36, .35, .2, ...put(0, u, .01), SHELL, yaw); b.box(.3, .3, .01, ...put(0, u, FLAT - .008), LENS, yaw); b.add(lid().clone().rotateY(yaw).translate(...put(0, u, FLAT - .015)), HOOD); b.box(.27, .27, .03, ...put(0, u, -.1), '#262a2b', yaw) }
  for (const u of [-.6, .6]) { const p = new THREE.Vector3(...put(0, u, 0)), foot = new THREE.Vector3(m.foot[0], y + u, m.foot[1]); b.add(bar(foot, p, .025, .025, 6), POLE); b.add(bar(p, new THREE.Vector3(...put(0, u * .88, 0)), .025, .025, 6), POLE); b.add(new THREE.CylinderGeometry(m.r + .02, m.r + .02, .1, 12).translate(m.foot[0], y + u, m.foot[1]), BAND) }
  // 시각장애인용 음향신호기
  { const g = m.walk!, o = m.aside ? m.r + .05 : 0, k = Math.sign(m.aside ?? 1); b.box(.17, .27, .1, m.foot[0] + (o ? g[0] * o : c * k * (m.r + .06)), base + 2.3, m.foot[1] + (o ? g[1] * o : -s * k * (m.r + .06)), '#3c4142', yaw) }
}

/** 기둥과 등갓을 짓고, 글자 있는 표지판은 따로 돌려준다 */
export function buildSignals(b: Builder, street: Street, at: At): THREE.Mesh | null {
  const list = masts(street), plates: Plate[] = []; if (!list.length) return null
  for (const m of list) {
    const [fx, fz] = m.foot, base = at(fx, fz), V = (way: Way, d: number, h: number) => new THREE.Vector3(fx + way[0] * d, base + h, fz + way[1] * d)
    b.add(new THREE.CylinderGeometry(m.r * .72, m.r, m.high + .3, 12).translate(fx, base + m.high / 2 - .15, fz), POLE); b.add(new THREE.CylinderGeometry(m.r * .8, m.r * .8, .06, 12).translate(fx, base + m.high + .02, fz), '#3a3d3e')
    b.box(m.r * 3.6, .05, m.r * 3.6, fx, base + .03, fz, '#6b7071', yawOf(m.walk ?? EAST)); b.box(m.r * 1.1, .34, .05, fx + (m.walk ?? EAST)[0] * m.r * .95, base + .75, fz + (m.walk ?? EAST)[1] * m.r * .95, '#5b6061', yawOf(m.walk ?? EAST)) // 밑판과 점검구
    for (const arm of m.arms) {
      b.add(bar(V(arm.way, 0, arm.high), V(arm.way, arm.long, arm.high), .085, .045, 10), POLE); for (const e of [-.14, .14]) b.add(new THREE.CylinderGeometry(m.r + .02, m.r + .02, .08, 12).translate(fx, base + arm.high + e, fz), BAND); b.add(bar(V(arm.way, m.r, arm.high), V(arm.way, m.r + .28, arm.high), .13, .1, 10), POLE)
      for (const h of arm.heads) carHead(b, fx + arm.way[0] * h.at, base + arm.high - .42, fz + arm.way[1] * h.at, yawOf(h.face), h.arrow ? 4 : 3, base + arm.high)
      for (const p of arm.plates ?? []) plates.push({ ...p, x: fx + arm.way[0] * p.at + p.face[0] * .12, y: base + arm.high + (p.name === 'left' ? .02 : 0), z: fz + arm.way[1] * p.at + p.face[1] * .12, yaw: yawOf(p.face), both: false })
    }
    for (const p of m.plates ?? []) { const round = p.w === p.h; b.add(bar(V(p.way, 0, p.high + (round ? 0 : p.h / 2 + .06)), V(p.way, round ? p.out : p.out + p.w / 2, p.high + (round ? 0 : p.h / 2 + .06)), .025, .025, 6), BAND); plates.push({ ...p, x: fx + p.way[0] * p.out + (round ? p.face[0] * .04 : 0), y: base + p.high, z: fz + p.way[1] * p.out + (round ? p.face[1] * .04 : 0), yaw: yawOf(p.face), both: !round }) }
    if (m.walk) walkHead(b, m, base)
    if (m.box) { const d = m.r + .2, yaw = yawOf(m.box), x = fx + m.box[0] * d, z = fz + m.box[1] * d; b.box(.5, 1.3, .36, x, base + 1.35, z, '#43484a', yaw); b.box(.54, .05, .4, x, base + 2.02, z, '#363a3c', yaw); b.box(.4, 1.1, .02, x + m.box[0] * .185, base + 1.33, z + m.box[1] * .185, '#4d5355', yaw); b.box(.03, .16, .03, x + m.box[0] * .2 + m.box[1] * .15, base + 1.35, z + m.box[1] * .2 - m.box[0] * .15, '#9aa0a1', yaw) }
  }
  if (list[0] === FRONT[0]) for (const [i, j] of WIRES) { const p = FRONT[i], q = FRONT[j], a = new THREE.Vector3(p.foot[0], at(...p.foot) + p.high - .1, p.foot[1]), c = new THREE.Vector3(q.foot[0], at(...q.foot) + q.high - .1, q.foot[1]), n = 8, sag = a.distanceTo(c) * .045, on = (k: number) => a.clone().lerp(c, k / n).setY(a.y + (c.y - a.y) * k / n - sag * 4 * (k / n) * (1 - k / n)); for (let k = 0; k < n; k++) b.add(bar(on(k), on(k + 1), .013, .013, 4), '#1c1e1f') }
  for (const p of plates) if (!p.both) { if (p.w === p.h) b.add(new THREE.CylinderGeometry(p.w / 2, p.w / 2, .02, 24).rotateX(Math.PI / 2).rotateY(p.yaw).translate(p.x, p.y, p.z), '#a4a9ab'); else { b.box(p.w, p.h, .03, p.x, p.y, p.z, '#a4a9ab', p.yaw); for (const e of [-1, 0, 1]) b.box(.05, p.h - .08, .03, p.x + Math.cos(p.yaw) * e * p.w * .32 - Math.sin(p.yaw) * .03, p.y, p.z - Math.sin(p.yaw) * e * p.w * .32 - Math.cos(p.yaw) * .03, '#8b9092', p.yaw) } } // 뒤에는 세로 뼈대
  return signs(plates)
}

/** 표지판 그림 한 장: [왼쪽, 위, 너비, 높이] */
const SHEET: Record<PlateName, [number, number, number, number]> = { watch: [0, 0, 480, 304], left: [488, 0, 288, 400], thirty: [784, 0, 232, 232], nopark: [784, 240, 232, 232], fifty: [0, 312, 200, 200], west: [208, 408, 460, 104], east: [0, 520, 460, 104] }
function signs(plates: Plate[]) {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 640; const c = canvas.getContext('2d', SOFT)!, FONT = '"Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif'
  const draw = (name: PlateName, paint: (w: number, h: number) => void) => { const [x, y, w, h] = SHEET[name]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(w, h); c.restore() }, words = (t: string, x: number, y: number, size: number, tone: string, wide = 1e3, weight = 800) => { c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = tone; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, wide) }
  const panel = (w: number, h: number, edge: string, tone: string) => { c.fillStyle = edge; c.fillRect(0, 0, w, h); c.fillStyle = tone; c.fillRect(9, 9, w - 18, h - 18) }
  draw('watch', (w, h) => { panel(w, h, '#1d1c18', '#f2b01e'); words('신호·과속·안전모', w / 2, h * .33, 68, '#1d1c18', w - 44); words('후면 단속중', w / 2, h * .7, 74, '#1d1c18', w - 60) })
  draw('left', (w, h) => { panel(w, h, '#f4f6f6', '#1756b4'); c.strokeStyle = '#ffffff'; c.lineWidth = 42; c.lineJoin = 'round'; c.beginPath(); c.moveTo(196, 262); c.lineTo(196, 150); c.quadraticCurveTo(196, 106, 150, 106); c.lineTo(118, 106); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(48, 106); c.lineTo(126, 48); c.lineTo(126, 164); c.fill(); words('비보호', w / 2, 330, 84, '#ffffff', w - 44) })
  const ring = (w: number, n: string) => { c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fillStyle = '#c9252b'; c.fill(); c.beginPath(); c.arc(w / 2, w / 2, w * .37, 0, 7); c.fillStyle = '#f7f7f4'; c.fill(); words(n, w / 2, w * .53, w * .46, '#17191a') }
  draw('thirty', w => ring(w, '30')); draw('fifty', w => ring(w, '50'))
  draw('nopark', w => { c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fillStyle = '#c9252b'; c.fill(); c.beginPath(); c.arc(w / 2, w / 2, w * .4, 0, 7); c.fillStyle = '#2257a8'; c.fill(); c.save(); c.clip(); c.strokeStyle = '#c9252b'; c.lineWidth = w * .1; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, w); c.stroke(); c.restore(); words('주차금지', w / 2, w * .53, w * .19, '#ffffff', w * .74) })
  const street = (name: 'west' | 'east', a: string, z: string) => draw(name, (w, h) => { const shape = (d: number) => { c.beginPath(); c.moveTo(d * 1.5, h / 2); c.lineTo(38 + d * .4, d); c.lineTo(w - 38 - d * .4, d); c.lineTo(w - d * 1.5, h / 2); c.lineTo(w - 38 - d * .4, h - d); c.lineTo(38 + d * .4, h - d); c.fill() }; c.fillStyle = '#f4f6f6'; shape(0); c.fillStyle = '#1756b4'; shape(6); words('거북골로', w / 2, h * .36, 44, '#ffffff'); words('Geobukgol-ro', w / 2, h * .75, 25, '#ffffff', 300, 600); words(a, 62, h / 2, 30, '#ffffff'); words(z, w - 62, h / 2, 30, '#ffffff') })
  street('west', '34', '30'); street('east', '31', '35')
  const at: number[] = [], out: number[] = [], uv: number[] = []
  for (const p of plates) for (const side of p.both ? [1, -1] : [1]) { const [u, v, w, h] = SHEET[p.name], cs = Math.cos(p.yaw) * side, sn = Math.sin(p.yaw) * side, d = .02; for (const [a, e] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) { at.push(p.x + cs * a * p.w + sn * d, p.y + e * p.h, p.z - sn * a * p.w + cs * d); out.push(sn, 0, cs); uv.push((u + (a + .5) * w) / 1024, 1 - (v + (.5 - e) * h) / 640) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .5 })); mesh.name = 'signs'; mesh.receiveShadow = true; return mesh
}

/** 켜진 불 그림: 작은 전구가 촘촘히 박힌 모양. 칸 넷×넷 */
function bulbs() {
  const n = 128, canvas = document.createElement('canvas'); canvas.width = canvas.height = n * 4; const c = canvas.getContext('2d', SOFT)!, cell = (i: number, paint: () => void) => { c.save(); c.translate(i % 4 * n, (i >> 2) * n); paint(); c.restore() }; c.fillStyle = c.strokeStyle = '#ffffff'; c.lineCap = c.lineJoin = 'round'
  const line = (w: number, ...p: number[][]) => { c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke() }, dot = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
  cell(0, () => dot(64, 64, 61))
  cell(1, () => { dot(64, 22, 12); line(26, [64, 50], [64, 72]); line(10, [47, 46], [45, 76]); line(10, [81, 46], [83, 76]); line(13, [57, 76], [57, 114]); line(13, [71, 76], [71, 114]) })
  cell(2, () => { dot(68, 21, 12); line(20, [66, 46], [62, 70]); line(10, [62, 44], [42, 56], [36, 72]); line(10, [70, 44], [86, 60], [98, 62]); line(13, [62, 72], [50, 92], [32, 110]); line(13, [64, 72], [80, 90], [86, 114]) })
  cell(3, () => { line(17, [108, 64], [42, 64]); line(17, [58, 34], [26, 64], [58, 94]) })
  for (let d = 0; d < 10; d++) cell(4 + d, () => { c.font = '900 118px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(d), 64, 70) })
  // 전구 사이의 어두운 틈
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < n * 4; i += 8) { c.fillRect(i, 0, 2, n * 4); c.fillRect(0, i, n * 4, 2) }
  return new THREE.CanvasTexture(canvas)
}
const LIT = { red: '#ff4a34', amber: '#ffbf3a', green: '#2fe6a0' }, OFF = { red: '#2b1413', amber: '#2b2412', green: '#12261f' }, CELL: Record<Exclude<Cell, 'tens' | 'ones'>, number> = { disc: 0, stand: 1, walk: 2, left: 3 }
/** 신호등 불. 칸과 색만 갈아 끼운다 */
export class SignalLamps {
  readonly mesh: THREE.InstancedMesh; private readonly cells: THREE.InstancedBufferAttribute; private said = ''; private readonly tone = new THREE.Color()
  constructor(readonly lamps: Lamp[], keep: <T extends { dispose(): void }>(one: T) => T) {
    const g = keep(new THREE.PlaneGeometry(1, 1)); this.cells = new THREE.InstancedBufferAttribute(new Float32Array(lamps.length), 1); g.setAttribute('cell', this.cells)
    const material = keep(new THREE.MeshBasicMaterial({ map: keep(bulbs()), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(vec2(mod(cell,4.),3.-floor(cell/4.))+.02+uv*.96)/4.;') }; material.customProgramCacheKey = () => 'signal'
    this.mesh = new THREE.InstancedMesh(g, material, lamps.length); this.mesh.frustumCulled = false; this.mesh.visible = lamps.length > 0; const m = new THREE.Matrix4(), size = new THREE.Vector3()
    lamps.forEach(({ x, y, z, yaw, size: d, cell }, i) => { m.makeRotationY(yaw).scale(size.set(cell === 'tens' || cell === 'ones' ? d * .62 : d, d, 1)).setPosition(x, y, z); this.mesh.setMatrixAt(i, m); if (cell !== 'tens' && cell !== 'ones') this.cells.array[i] = CELL[cell] })
  }
  /** 달라진 것: 0 없음, 1 깜빡임과 숫자만, 2 불 색 */
  show(p: Phase): 0 | 1 | 2 {
    const big = `${p.road} ${p.gate} ${p.walk}`, now = `${big} ${p.dark} ${p.left}`; if (now === this.said) return 0; const same = this.said.startsWith(big + ' '); this.said = now
    this.lamps.forEach(({ who, cell, tone }, i) => {
      const digit = cell === 'tens' ? p.left >= 10 ? Math.floor(p.left / 10) : -1 : cell === 'ones' ? p.left > 0 ? p.left % 10 : -1 : -2; if (digit > -2) this.cells.array[i] = digit < 0 ? 15 : 4 + digit // 15는 빈칸
      const on = digit > -2 ? digit >= 0 : who === 'walk' ? cell === 'stand' ? !p.walk : p.walk && !p.dark : p[who] === tone && cell !== 'left'
      this.mesh.setColorAt(i, this.tone.set((on ? LIT : OFF)[tone]))
    })
    this.cells.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; return same ? 1 : 2
  }
}
