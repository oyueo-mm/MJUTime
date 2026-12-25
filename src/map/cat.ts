import * as THREE from 'three'

/** 띵냥이 한 마리의 모양. 놓는 자리와 움직임은 cats.ts.
 *  생김새는 명지공방(@mju.craft)이 2026년에 낸 그림: 넓적한 흰 머리, 이마의 하늘색 줄 셋, 귀 안과 꼬리 끝의 하늘색, 뺨의 번진 하늘색, 까만 점 눈과 코.
 *  옷도 그 그림에 나온 것: M 비니와 야구점퍼, 트렌치코트, 야구 유니폼, 책, 연구원 가운, 자연캠퍼스 단과대 열쇠고리 다섯.
 *  옆과 뒤는 그림이 없어 어림. 그림 파일은 쓰지 않는다.
 *  치수는 머리 반 너비를 1로 센 것이고 SIZE를 곱해 미터가 된다. 앞은 +z, 바닥은 y 0. */
export const SIZE = .205
export type Pose = 'stand' | 'sit' | 'walk' | 'sleep' | 'lie'
export type Dress = 'plain' | 'varsity' | 'trench' | 'baseball' | 'book' | 'research' | 'chip' | 'robot' | 'sport' | 'draft' | 'chem'
type Vec = [number, number, number]
type Tone = string | ((u: number, v: number) => string)
const WHITE = '#fbfaf7', BLUE = '#b9c9ec', INK = '#17181c', NAVY = '#17264a', STRIPE = '#f1f1ee', LINE = '#23252d'
const P = 2.5

const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t))).getHexString()}`
/** 모서리가 둥근 상자에 가까운 공. 머리와 몸통, 그 위에 덧입히는 것의 바탕 */
class Ball {
  constructor(readonly at: Vec, readonly r: Vec, readonly p = P) {}
  grow(by: number) { return new Ball(this.at, [this.r[0] + by, this.r[1] + by, this.r[2] + by], this.p) }
  private rest(...parts: number[]) { return Math.max(0, 1 - parts.reduce((sum, v) => sum + Math.abs(v) ** this.p, 0)) ** (1 / this.p) }
  /** 앞에서 본 자리 */
  front(x: number, y: number): Vec { return [x, y, this.r[2] * this.rest(x / this.r[0], y / this.r[1])] }
  /** 세로 띠: 앞(0)에서 정수리(90)를 지나 뒤(180)로 */
  over(x: number, degrees: number): Vec {
    const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = this.rest(x / this.r[0]) / (Math.abs(s / this.r[1]) ** this.p + Math.abs(c / this.r[2]) ** this.p) ** (1 / this.p)
    return [x, s * k, c * k]
  }
  /** 가로 띠: 높이와 둘레 각(0 앞, 90 +x) */
  round(degrees: number, y: number): Vec {
    const a = degrees * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), k = this.rest(y / this.r[1]) / (Math.abs(s / this.r[0]) ** this.p + Math.abs(c / this.r[2]) ** this.p) ** (1 / this.p)
    return [s * k, y, c * k]
  }
  normal(q: Vec): Vec { const n = q.map((v, i) => Math.sign(v) * Math.abs(v / this.r[i]) ** (this.p - 1) / this.r[i]) as Vec, d = Math.hypot(...n) || 1; return [n[0] / d, n[1] / d, n[2] / d] }
}

/** 세모를 모아 색 입힌 덩어리와 그 테두리 선 두 벌로 만든다 */
export class Clay {
  private readonly at: number[] = []; private readonly normal: number[] = []; private readonly tone: number[] = []; private readonly edge: number[] = []; private readonly color = new THREE.Color()
  private tri(p: Vec[], n: Vec[], colors: string[], line: number) {
    p.forEach((q, i) => { this.at.push(...q); this.normal.push(...n[i]); this.color.set(colors[i]); this.tone.push(this.color.r, this.color.g, this.color.b) })
    if (line) for (const i of [0, 2, 1]) this.edge.push(...p[i].map((v, k) => v + n[i][k] * line))
  }
  /** 두 값으로 훑는 면. 위로 가며 v, 옆으로 u */
  sheet(point: (u: number, v: number) => Vec, normal: (q: Vec, u: number, v: number) => Vec, across: number, up: number, tone: Tone, line = 0) {
    const row = (v: number) => Array.from({ length: across + 1 }, (_, i) => { const u = i / across, q = point(u, v); return { q, n: normal(q, u, v), c: typeof tone === 'string' ? tone : tone(u, v) } })
    let low = row(0)
    for (let j = 1; j <= up; j++) {
      const high = row(j / up)
      for (let i = 0; i < across; i++) for (const t of [[low[i], low[i + 1], high[i + 1]], [low[i], high[i + 1], high[i]]]) {
        const [a, b, c] = t, u = b.q.map((v, k) => v - a.q[k]), w = c.q.map((v, k) => v - a.q[k]), face = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...face) < 1e-8) continue
        const flip = face[0] * (a.n[0] + b.n[0] + c.n[0]) + face[1] * (a.n[1] + b.n[1] + c.n[1]) + face[2] * (a.n[2] + b.n[2] + c.n[2]) < 0, s = flip ? [a, c, b] : t
        this.tri(s.map(k => k.q), s.map(k => k.n), s.map(k => k.c), line)
      }
      low = high
    }
  }
  /** 공 위에 놓는 면. lift만큼 띄운다 */
  private skin(ball: Ball, lift: number, spot: (u: number, v: number) => Vec, across: number, up: number, tone: Tone, line = 0) {
    this.sheet((u, v) => { const q = spot(u, v), n = ball.normal(q); return q.map((k, i) => k + n[i] * lift + ball.at[i]) as Vec }, q => ball.normal(q.map((k, i) => k - ball.at[i]) as Vec), across, up, tone, line)
  }
  ball(ball: Ball, tone: Tone, fine = 28, line = .028) { this.skin(ball, 0, (u, v) => ball.round(u * 360, -Math.cos(v * Math.PI) * ball.r[1]), fine, Math.round(fine * .6), tone, line) }
  /** 둘레를 감는 띠나 옷. low와 high는 각마다 다를 수 있다. from~to만 두르면 앞이 트인다 */
  wrap(ball: Ball, low: number | ((a: number) => number), high: number | ((a: number) => number), tone: Tone, { lift = 0, from = 0, to = 360, fine = 28, up = 6, line = 0 } = {}) {
    const f = (g: typeof low, a: number) => typeof g === 'number' ? g : g(a)
    this.skin(ball, lift, (u, v) => { const a = from + (to - from) * u; return ball.round(a, f(low, a) + (f(high, a) - f(low, a)) * v) }, fine, up, tone, line)
  }
  /** 이마에서 정수리로 넘어가는 줄. 양 끝이 둥글다 */
  band(ball: Ball, x: number, half: number, from: number, to: number, tone: string, lift = .006) {
    this.skin(ball, lift, (u, v) => { const e = Math.min(v, 1 - v) / .16, w = half * (e < 1 ? Math.sqrt(1 - (1 - e) ** 2) : 1); return ball.over(x + (u * 2 - 1) * w, from + (to - from) * v) }, 3, 16, tone)
  }
  /** 앞에서 본 동그라미. 가장자리로 갈수록 번질 수 있다 */
  dot(ball: Ball, x: number, y: number, rx: number, ry: number, tone: Tone, lift = .008, fine = 18) { this.skin(ball, lift, (u, v) => { const a = u * Math.PI * 2; return ball.front(x + Math.cos(a) * rx * v, y + Math.sin(a) * ry * v) }, fine, typeof tone === 'string' ? 1 : 5, tone) }
  /** 앞에서 본 자리에 획을 긋는다 */
  stroke(ball: Ball, line: [number, number][], half: number, tone: string, lift = .012) {
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), s = [-(b[1] - a[1]) / d * half, (b[0] - a[0]) / d * half], e = [(b[0] - a[0]) / d * half * .7, (b[1] - a[1]) / d * half * .7]; this.skin(ball, lift, (u, v) => { const k = v * 2 - 1; return ball.front(a[0] - e[0] + (b[0] - a[0] + 2 * e[0]) * u + s[0] * k, a[1] - e[1] + (b[1] - a[1] + 2 * e[1]) * u + s[1] * k) }, 3, 1, tone) }
  }
  /** 점들을 잇는 둥근 관: 팔, 다리, 꼬리, 귀. flat은 앞뒤 두께의 비 */
  tube(path: Vec[], radius: number | ((t: number) => number), tone: string | ((t: number) => string), { flat = 1, fine = 12, up = 10, line = .028, open = false } = {}) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))), long = curve.getLength(), r = (t: number) => typeof radius === 'number' ? radius : radius(t)
    const cap = (t: number) => { if (open) return 1; const d = Math.min(t, 1 - t) * long, k = r(t); return d < k ? Math.sqrt(Math.max(0, 1 - (1 - d / k) ** 2)) : 1 }
    const ease = (v: number) => (1 - Math.cos(v * Math.PI)) / 2, turn = new THREE.Vector3(), side = new THREE.Vector3(), out = new THREE.Vector3(), n = new THREE.Vector3()
    const frame = (t: number) => { curve.getTangentAt(t, turn); side.crossVectors(turn, Math.abs(turn.z) > .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1)).normalize(); out.crossVectors(side, turn).normalize() }
    this.sheet((u, v) => { const t = ease(v), k = r(t) * cap(t), a = u * Math.PI * 2, c = curve.getPointAt(t); frame(t); c.addScaledVector(side, Math.cos(a) * k).addScaledVector(out, Math.sin(a) * k * flat); return [c.x, c.y, c.z] },
      (_, u, v) => { const t = ease(v), a = u * Math.PI * 2, tip = open ? 0 : (1 - cap(t)) * (t < .5 ? -1 : 1); frame(t); n.set(0, 0, 0).addScaledVector(side, Math.cos(a) * flat).addScaledVector(out, Math.sin(a)).addScaledVector(turn, tip * 1.6).normalize(); return [n.x, n.y, n.z] }, fine, up, typeof tone === 'string' ? tone : (_, v) => tone(ease(v)), line)
  }
  /** 상자나 원통 같은 기본 도형 */
  add(shape: THREE.BufferGeometry, tone: string, at: Vec, turn: Vec = [0, 0, 0], line = 0) {
    const g = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1))), p = g.getAttribute('position'), n = g.getAttribute('normal')
    const v = (a: typeof p, i: number): Vec => [a.getX(i), a.getY(i), a.getZ(i)]; for (let i = 0; i < p.count; i += 3) this.tri([v(p, i), v(p, i + 1), v(p, i + 2)], [v(n, i), v(n, i + 1), v(n, i + 2)], [tone, tone, tone], line); g.dispose(); shape.dispose()
  }
  /** 색 덩어리(0번 재질)와 테두리(1번 재질)를 한 그물로 */
  build(shift: Vec = [0, 0, 0]) {
    const count = this.at.length / 3, more = this.edge.length / 3, g = new THREE.BufferGeometry(), all = new Float32Array((count + more) * 3), normal = new Float32Array(all.length), tone = new Float32Array(all.length).fill(1)
    all.set(this.at); all.set(this.edge, this.at.length); normal.set(this.normal); tone.set(this.tone); for (let i = 0; i < all.length; i++) all[i] = (all[i] + shift[i % 3]) * SIZE
    g.setAttribute('position', new THREE.BufferAttribute(all, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.addGroup(0, count, 0); if (more) g.addGroup(count, more, 1); return g
  }
}

const HEAD = new Ball([0, 0, 0], [1, .79, .8]), CAP = HEAD.grow(.05)
/** 자세마다: 머리 가운데의 바닥 위 높이, 몸통, 꼬리가 붙는 자리와 흐름 */
const FORM: Record<Pose, { high: number; body: Ball; tail: Vec[] }> = {
  stand: { high: 2.42, body: new Ball([0, -1.38, -.06], [.64, .86, .5], 2.3), tail: [[.2, -1.85, -.45], [.75, -1.9, -.75], [1.12, -1.5, -.8], [1.18, -1.02, -.72], [1.42, -.72, -.66]] },
  sit: { high: 2.05, body: new Ball([0, -1.26, -.1], [.68, .8, .56], 2.3), tail: [[.2, -1.75, -.5], [.8, -1.82, -.72], [1.2, -1.45, -.74], [1.24, -1, -.68], [1.46, -.7, -.62]] },
  walk: { high: 1.52, body: new Ball([0, -.62, -.95], [.62, .55, .98], 2.3), tail: [[0, -.45, -1.8], [.1, -.35, -2.2], [.22, .1, -2.42], [.3, .55, -2.4], [.45, .8, -2.34]] },
  sleep: { high: .78, body: new Ball([.72, -.12, -.5], [1.02, .68, .8], 2.2), tail: [[1.55, -.5, -.5], [1.75, -.58, .05], [1.35, -.58, .42], [.85, -.58, .56], [.5, -.56, .66]] },
  lie: { high: 1.02, body: new Ball([1.02, -.42, -.42], [1.12, .56, .6], 2.2), tail: [[1.95, -.7, -.5], [2.45, -.78, -.2], [2.35, -.8, .28], [1.95, -.82, .5], [1.6, -.82, .66]] },
}

const cloth = (dress: Dress) => ({ hat: ['varsity', 'research', 'draft'].includes(dress), glasses: ['research', 'chip'].includes(dress) })
/** 비니의 M, 점퍼의 M */
const letter = (c: Clay, ball: Ball, x: number, y: number, w: number, h: number, tone: string, half: number, lift: number) => c.stroke(ball, [[x - w, y - h], [x - w, y + h], [x, y - h * .35], [x + w, y + h], [x + w, y - h]], half, tone, lift)

function head(c: Clay, dress: Dress) {
  const { hat, glasses } = cloth(dress), ear = hat ? NAVY : WHITE
  c.ball(HEAD, WHITE, 40)
  for (const s of [-1, 1]) {
    c.tube([[s * .55, .46, -.04], [s * .68, .82, -.04], [s * .8, 1.12, -.04]], t => .37 * (1 - t) ** .62 + .05, ear, { flat: .5, fine: 14, up: 10 })
    if (!hat) c.tube([[s * .57, .52, .13], [s * .67, .8, .13], [s * .765, 1, .09]], t => .215 * (1 - t) ** .62 + .02, BLUE, { flat: .3, fine: 12, up: 8, line: 0 })
    c.dot(HEAD, s * .64, -.34, .2, .15, (_, v) => mix('#a9bff0', WHITE, v ** 1.5), .004, 20)
  }
  if (hat) { // 골이 진 비니와 흰 줄 둘이 든 접단
    const low = (a: number) => -.02 - .26 * (1 - Math.cos(a * Math.PI / 180)) / 2, high = (a: number) => low(a) + .46
    c.wrap(CAP, a => low(a) + .3, CAP.r[1] * .9995, u => u * 48 % 2 < 1 ? NAVY : '#1d2f5a', { fine: 96, up: 9, line: .026 })
    c.wrap(CAP, low, high, NAVY, { lift: .07, fine: 40, up: 3, line: .026 })
    for (const y of [.12, .24]) c.wrap(CAP, a => low(a) + y, a => low(a) + y + .055, STRIPE, { lift: .082, fine: 40, up: 1 })
    c.wrap(CAP, a => low(a) - .002, low, NAVY, { lift: .07, fine: 40, up: 1 }); c.sheet((u, v) => { const a = u * 360, q = CAP.round(a, high(a)), n = CAP.normal(q), k = .07 * (1 - v); return [q[0] + n[0] * k, q[1] + n[1] * k, q[2] + n[2] * k] }, () => [0, 1, 0], 40, 1, NAVY)
    if (dress !== 'draft') { c.stroke(CAP, [[-.2, .21], [.2, .21]], .17, NAVY, .09); letter(c, CAP, 0, .21, .125, .125, STRIPE, .036, .1) }
  } else for (const x of [-.24, 0, .24]) c.band(HEAD, x, .072, x ? 31 : 27, x ? 118 : 124, BLUE)
  if (glasses) { for (const s of [-1, 1]) { const [, , z] = HEAD.front(s * .41, -.24); c.add(new THREE.TorusGeometry(.26, .03, 8, 30).scale(1.14, .88, 1), INK, [s * .39, -.26, z + .07], [0, s * .3, 0]); c.tube([[s * .62, -.2, z - .02], [s * .92, -.16, .42], [s * 1.02, -.14, 0]], .026, INK, { fine: 6, up: 6, line: 0 }) } c.tube([[-.17, -.22, .86], [0, -.19, .89], [.17, -.22, .86]], .028, INK, { fine: 6, up: 4, line: 0 }) }
  if (dress === 'sport') { // 머리에 쓴 헤드폰
    c.tube(Array.from({ length: 9 }, (_, i): Vec => { const a = Math.PI * i / 8, q: Vec = [Math.cos(a) * 1.07, Math.sin(a) * .9 - .04, 0]; return q }), .062, NAVY, { fine: 8, up: 24, line: .02 })
    for (const s of [-1, 1]) { c.tube([[s * .96, -.14, 0], [s * 1.05, -.14, 0], [s * 1.2, -.14, 0]], .27, NAVY, { fine: 18, up: 8, line: .02 }); c.add(new THREE.CylinderGeometry(.13, .13, .02, 18), '#5d7fc4', [s * 1.21, -.14, 0], [0, 0, Math.PI / 2]) }
  }
}
function eyes(c: Clay, shut: boolean) {
  for (const s of [-1, 1]) if (shut) c.stroke(HEAD, Array.from({ length: 7 }, (_, i): [number, number] => { const t = i / 3 - 1; return [s * .41 + t * .15, -.27 + t * t * .055] }), .02, INK); else c.dot(HEAD, s * .41, -.24, .088, .108, INK, .012)
}
const nose = (c: Clay) => c.dot(HEAD, 0, -.33, .062, .04, INK, .012, 14)

/** 옷과 팔다리. 팔은 어깨에서 손까지, 소매는 그 앞쪽 몫 */
function body(c: Clay, pose: Pose, dress: Dress, floor: number) {
  const { body: b } = FORM[pose], arm = (path: Vec[], sleeve: string | null, cuff: string | null = null, r = .19) => {
    c.tube(path, r, WHITE); if (!sleeve) return
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))), part = (from: number, to: number, n = 4) => Array.from({ length: n }, (_, i): Vec => { const p = curve.getPointAt(from + (to - from) * i / (n - 1)); return [p.x, p.y, p.z] })
    c.tube(part(.02, .7), r + .045, sleeve, { up: 8, line: .024 }); if (cuff) for (const [f, t, tone] of [[.6, .67, cuff], [.67, .7, STRIPE], [.7, .77, cuff]] as const) c.tube(part(f, t, 2), r + .06, tone, { up: 1, open: true, line: tone === STRIPE ? 0 : .02 })
  }
  if (pose === 'walk') {
    c.ball(b, WHITE, 28); for (const [x, z] of [[-.34, -.36], [.34, -.36], [-.34, -1.55], [.34, -1.55]]) c.tube([[x, -.75, z], [x, -1.1, z + .02], [x, floor + .02, z + .07]], .2, WHITE, { up: 8 }); return
  }
  if (pose === 'sleep') { c.ball(b, WHITE, 32); c.tube([[1.3, -.35, .1], [1.05, -.5, .2], [.72, floor + .17, .34]], .24, WHITE); for (const s of [-1, 1]) c.tube([[s * .3 - .05, -.5, .3], [s * .3 - .05, floor + .16, .6], [s * .3 - .05, floor + .16, .84]], .165, WHITE); return }
  if (pose === 'lie') { // 옆으로 누운 몸. 점퍼는 몸통 앞쪽 절반
    c.ball(b, WHITE, 32); c.tube([[1.75, -.5, .05], [1.55, -.75, .4], [1.3, floor + .2, .75]], .27, WHITE)
    if (dress === 'varsity') { const cut = new Ball([.66, -.42, -.42], [.84, .61, .65], 2.2); c.ball(cut, NAVY, 28); c.add(new THREE.TorusGeometry(.4, .035, 6, 24), STRIPE, [1.42, -.42, -.42], [0, Math.PI / 2, 0]) }
    arm([[-.35, -.62, .1], [-.52, -.82, .5], [-.5, floor + .19, .98]], dress === 'varsity' ? '#eeece6' : null, NAVY); arm([[.5, -.6, .2], [.52, -.8, .6], [.5, floor + .19, 1.02]], dress === 'varsity' ? '#eeece6' : null, NAVY); return
  }
  const sit = pose === 'sit', down = floor; c.ball(b, WHITE, 28)
  for (const s of [-1, 1]) if (sit) c.tube([[s * .38, down + .3, .05], [s * .46, down + .26, .4], [s * .5, down + .25, .74]], .25, WHITE); else c.tube([[s * .33, -1.75, -.02], [s * .35, -2.05, .02], [s * .36, down + .02, .06]], .27, WHITE)
  const top = b.r[1] * .86, coat = (tone: string, low: number, gap: number, lift: number, flare = 0) => { // 앞이 트인 겉옷. 밑으로 갈수록 벌어진다
    const at = (u: number, v: number): Vec => { const a = gap + (360 - gap * 2) * u, y = low + (top - low) * v, k = Math.max(-b.r[1] * .55, Math.min(y, top)), q = b.round(a, k), n = b.normal(q), o = lift + flare * (1 - v) ** 1.5; return [b.at[0] + q[0] + n[0] * o + Math.sin(a * Math.PI / 180) * flare * (1 - v) * .4, b.at[1] + y, b.at[2] + q[2] + n[2] * o + Math.cos(a * Math.PI / 180) * flare * (1 - v) * .4] }
    c.sheet(at, q => b.normal(q.map((v, i) => i === 1 ? 0 : v - b.at[i]) as Vec), 30, 8, tone, .026)
    c.sheet((u, v) => { const q = at(u, v); return [q[0] * .97, q[1], b.at[2] + (q[2] - b.at[2]) * .97] }, q => b.normal(q.map((v, i) => i === 1 ? 0 : b.at[i] - v) as Vec), 30, 4, mix(tone, '#000000', .25))
  }
  const L = (y: number): Vec => [-.52, y, .12], R = (y: number): Vec => [.52, y, .12], hold = (tone: string | null, cuff: string | null = null) => { arm([L(-.98), [-.72, -1.3, .34], [-.34, -1.34, .72]], tone, cuff); arm([R(-.98), [.72, -1.3, .34], [.34, -1.34, .72]], tone, cuff) }
  const buttons = (tone: string, x: number, ys: number[], ball = b.grow(.06)) => { for (const y of ys) c.dot(ball, x, y, .042, .042, tone, .03, 10) }
  if (dress === 'plain') { arm([L(-.98), [-.74, -1.3, .14], [-.76, -1.62, .22]], null); return }
  if (dress === 'varsity') { coat(NAVY, -.62, 7, .06); c.wrap(b, -.66, -.56, STRIPE, { lift: .075, up: 1 }); letter(c, b.grow(.06), .28, .2, .07, .075, STRIPE, .022, .02); buttons(STRIPE, -.12, [.3, .05, -.2, -.42]); arm([L(-.98), [-.76, -1.3, .14], [-.78, -1.62, .24]], '#eeece6', NAVY) }
  if (dress === 'trench') {
    const tan = '#c9a77c'; coat(tan, -1, 17, .09, .3); for (const s of [-1, 1]) { c.sheet((u, v) => { const q = b.grow(.13).front(s * (.1 + u * (.42 - v * .12)), .66 - v * .55 + u * .12); return [q[0], q[1] + b.at[1], q[2] + b.at[2]] }, () => [0, .2, 1], 4, 4, '#b8946a'); for (const [y, z] of [[-1.42, .66], [-1.76, .74]]) c.add(new THREE.SphereGeometry(.05, 10, 8).scale(1, 1, .5), '#6a4a33', [s * .3, y, z]) }
    arm([L(-.98), [-.8, -1.3, .1], [-.82, -1.68, .2]], tan, '#a98560'); arm([R(-.98), [.8, -1.3, .1], [.82, -1.68, .2]], tan, '#a98560')
  }
  if (dress === 'baseball') { // 줄무늬 유니폼과 방망이
    c.wrap(b, -.6, top, u => u * 60 % 5 < 1 ? '#8fa3cf' : '#f7f7f5', { lift: .05, fine: 120, up: 6, line: .026 }); c.stroke(b, [[-.3, .06], [.28, .17]], .045, '#2352b4', .07); c.stroke(b, [[-.24, -.04], [.2, .05]], .014, '#2352b4', .07)
    c.stroke(b, [[.14, -.18], [.14, -.36], [.24, -.36], [.24, -.18], [.14, -.18]], .02, '#2352b4', .07); c.stroke(b, [[.33, -.18], [.33, -.36]], .02, '#2352b4', .07)
    arm([R(-.98), [.32, -1.2, .56], [-.5, -1.08, .84]], '#2352b4'); arm([L(-.98), [-.72, -1.16, .4], [-.72, -.94, .78]], '#2352b4')
    c.tube([[-.62, -1.24, .84], [-.74, -.7, .92], [-1.02, .1, 1], [-1.34, .95, 1.02]], t => .06 + .13 * Math.min(1, Math.max(0, t - .3) / .45), t => t < .3 ? NAVY : '#d9b188', { fine: 14, up: 18, line: .022 }); return
  }
  if (dress === 'book') { hold(null); for (const s of [-1, 1]) { c.add(new THREE.BoxGeometry(.56, .72, .05), '#7a5136', [s * .27, -1.2, .98], [-.35, s * .35, 0], .02); c.add(new THREE.BoxGeometry(.5, .64, .07), '#f4ead2', [s * .26, -1.18, .94], [-.35, s * .35, 0]) } }
  if (dress === 'research' || dress === 'chem') {
    if (dress === 'research') { c.wrap(b, -.5, top, (u, v) => (u * 48 % 4 < 1) !== (v * 12 % 4 < 1) ? '#41557f' : NAVY, { lift: .03, fine: 96, up: 24 }); buttons('#d6c9a4', 0, [.4, .15, -.1, -.35], b.grow(.03)) } else c.wrap(b, -.6, top, NAVY, { lift: .03 })
    coat('#ffffff', -.78, 20, .1, .12); for (const s of [-1, 1]) c.sheet((u, v) => { const q = b.grow(.13).front(s * (.13 + u * (.24 - v * .14)), .62 - v * .5 + u * .08); return [q[0], q[1] + b.at[1], q[2] + b.at[2]] }, () => [0, .2, 1], 3, 3, '#e6e8ee')
    const water = dress === 'research' ? '#4f9a55' : '#79a9e4', side = dress === 'research' ? 1 : -1, x = .62 * side; arm([[.52 * side, -.98, .12], [.8 * side, -1.3, .3], [x, -1.22, .74]], '#fdfdfd', dress === 'research' ? NAVY : null)
    // 삼각 플라스크
    c.add(new THREE.ConeGeometry(.27, .5, 20), water, [x, -1.18, 1], [0, 0, 0], .02); c.add(new THREE.CylinderGeometry(.075, .13, .32, 14, 1, true), '#dfe9f0', [x, -.92, 1], [0, 0, 0], .02); c.add(new THREE.TorusGeometry(.085, .02, 6, 16), '#ffffff', [x, -.76, 1], [Math.PI / 2, 0, 0])
  }
  if (dress === 'chip') { // 회색 후드를 입고 기판 위에 앉음
    c.wrap(b, -.7, top, '#aeb3bb', { lift: .06, line: .026 }); c.wrap(b, .42, top, '#999fa9', { lift: .15, up: 2, line: .02 }); arm([L(-.98), [-.72, -1.35, .4], [-.5, down + .32, 1.05]], '#aeb3bb'); arm([R(-.98), [.72, -1.35, .4], [.5, down + .32, 1.05]], '#aeb3bb')
    const y = down + .06; c.add(new THREE.BoxGeometry(2.3, .13, 2.1), '#1d3a73', [0, y, .35], [0, 0, 0], .02); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { c.add(new THREE.BoxGeometry(.13, .06, .16), '#c9d0dc', [-.9 + i * .3, y - .02, .35 + s * 1.12]); c.add(new THREE.BoxGeometry(.16, .06, .13), '#c9d0dc', [s * 1.22, y - .02, -.5 + i * .29]) }
    c.add(new THREE.BoxGeometry(.5, .06, .4), '#0f1f42', [0, y + .09, 1.15]); for (const s of [-1, 1]) for (const z of [1.02, 1.28]) c.add(new THREE.BoxGeometry(.42, .012, .03), '#7fa4e8', [s * .52, y + .072, z])
  }
  if (dress === 'robot') { // 남색 작업복과 작은 로봇
    c.wrap(b, -.74, .1, NAVY, { lift: .05, line: .026 }); for (const s of [-1, 1]) c.stroke(b, [[s * .27, .02], [s * .25, .62]], .06, NAVY, .05); c.wrap(b, .1, .42, NAVY, { lift: .05, from: -30, to: 30, fine: 8, up: 3 }); hold(null)
    const y = down + .1, z = 1.2; c.add(new THREE.BoxGeometry(.62, .46, .42), '#e9edf4', [0, y + .32, z], [0, 0, 0], .022); c.add(new THREE.BoxGeometry(.54, .34, .36), '#e9edf4', [0, y + .8, z], [0, 0, 0], .022); c.add(new THREE.BoxGeometry(.42, .2, .02), NAVY, [0, y + .81, z + .19]); for (const s of [-1, 1]) { c.add(new THREE.SphereGeometry(.04, 8, 6), '#8fc3ff', [s * .11, y + .81, z + .2]); c.add(new THREE.CylinderGeometry(.16, .16, .14, 16), NAVY, [s * .38, y + .07, z], [0, 0, Math.PI / 2], .02) } c.add(new THREE.CylinderGeometry(.015, .015, .16, 6), INK, [0, y + 1.04, z]); c.add(new THREE.SphereGeometry(.045, 8, 6), '#5d7fc4', [0, y + 1.13, z])
  }
  if (dress === 'sport') { // 남색 반소매와 축구공
    c.wrap(b, -.62, top, NAVY, { lift: .05, line: .026 }); c.stroke(b, [[-.2, .66], [0, .42], [.2, .66]], .03, STRIPE, .07); arm([R(-.98), [.78, -1.28, .16], [.8, -1.6, .28]], NAVY); arm([L(-.98), [-.78, -1.3, .2], [-.84, -1.52, .44]], NAVY)
    const at = new THREE.Vector3(-.95, down + .36, .62), ico = new THREE.IcosahedronGeometry(1, 0).getAttribute('position'), seen = new Set<string>(); c.add(new THREE.SphereGeometry(.36, 22, 16), '#fdfdfd', [at.x, at.y, at.z], [0, 0, 0], .022)
    for (let i = 0; i < ico.count; i++) { const n = new THREE.Vector3().fromBufferAttribute(ico, i).normalize(), key = n.toArray().map(v => v.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key); const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); c.add(new THREE.CircleGeometry(.135, 5), NAVY, [at.x + n.x * .348, at.y + n.y * .348, at.z + n.z * .348], [q.x, q.y, q.z]) }
  }
  if (dress === 'draft') { // 점퍼 차림으로 제도판 앞에
    c.wrap(b, -.62, top, NAVY, { lift: .05, line: .026 }); c.wrap(b, -.5, -.42, STRIPE, { lift: .062, up: 1 }); hold(NAVY)
    const z = 1.22, y = -1.38, tilt: Vec = [-.42, 0, 0]; c.add(new THREE.BoxGeometry(1.5, 1.02, .06), '#e8ecf3', [0, y, z], tilt, .022)
    const on = (x: number, h: number, w: number, k: number, tone: string) => c.add(new THREE.BoxGeometry(w, k, .012), tone, [x, y + h * Math.cos(.42), z + (tone === '#33518f' ? .062 : .036) / Math.cos(.42) - h * Math.sin(.42)], tilt); on(0, 0, 1.36, .88, '#bcd0ef'); for (const [x, h, w, k] of [[-.3, .1, .5, .03], [-.3, -.25, .5, .03], [-.54, -.075, .03, .35], [-.06, -.075, .03, .35], [.34, .22, .4, .03], [.34, -.02, .4, .03], [.34, -.25, .4, .03], [.14, 0, .03, .5]]) on(x, h, w, k, '#33518f')
    { const x = 1.12, y0 = down + .2; c.add(new THREE.BoxGeometry(.5, .4, .4), '#f6f7f9', [x, y0, .75], [0, 0, 0], .022); c.add(new THREE.CylinderGeometry(.02, .4, .28, 4, 1).rotateY(Math.PI / 4), '#dfe4ec', [x, y0 + .34, .75], [0, 0, 0], .022); c.add(new THREE.BoxGeometry(.12, .2, .02), NAVY, [x, y0 - .1, .96]) } // 옆에 세운 집 모형
    for (const s of [-1, 1]) c.tube([[s * .6, y - .3, z + .05], [s * .72, down + .02, z + .3]], .035, '#8b6b4a', { fine: 6, up: 3, line: 0, open: true })
  }
}

export interface Shape { /** 몸, 머리, 눈, 꼬리, 손 흔드는 팔 */ body: THREE.BufferGeometry; head: THREE.BufferGeometry; eyes: THREE.BufferGeometry; tail: THREE.BufferGeometry; arm: THREE.BufferGeometry | null
  /** 머리와 꼬리와 팔이 도는 점(m) */ neck: Vec; rump: Vec; shoulder: Vec; /** 말풍선을 띄울 높이(m) */ top: number }
/** 손이 비어 있어 흔들 수 있는 차림 */
const FREE: Partial<Record<Dress, string | null>> = { plain: null, varsity: '#eeece6', research: '#fdfdfd', chem: '#fdfdfd' }

export function shape(pose: Pose, dress: Dress): Shape {
  const { high, tail } = FORM[pose], part = (paint: (c: Clay) => void, pivot: Vec) => { const c = new Clay(); paint(c); return c.build([-pivot[0], -pivot[1], -pivot[2]]) }, m = (p: Vec): Vec => [p[0] * SIZE, (p[1] + high) * SIZE, p[2] * SIZE]
  const root = tail[0], neck: Vec = [0, -.5, 0], upright = pose === 'stand' || pose === 'sit', left = dress !== 'research', shoulder: Vec = left ? [.52, -.98, .1] : [-.52, -.98, .1], s = left ? 1 : -1
  const wave = upright && dress in FREE ? part(c => { const path: Vec[] = [shoulder, [s * .92, -1.02, .22], [s * 1.12, -.72, .34]]; c.tube(path, .19, WHITE); const sleeve = FREE[dress]; if (sleeve) { c.tube([shoulder, [s * .78, -1.04, .17], [s * .98, -.92, .26]], .235, sleeve, { line: .024 }); if (dress !== 'chem') c.tube([[s * .96, -.94, .25], [s * 1.03, -.84, .29]], .25, NAVY, { open: true, up: 1, line: .02 }) } }, shoulder) : null
  return {
    body: part(c => body(c, pose, dress, -high), [0, -high, 0]), head: part(c => { head(c, dress); nose(c) }, neck), eyes: part(c => eyes(c, pose === 'sleep'), [0, -.24, 0]),
    tail: part(c => c.tube(tail, t => .15 + t * .045, t => t > .69 ? BLUE : WHITE, { fine: 14, up: 26 }), root), arm: wave,
    neck: m(neck), rump: m(root), shoulder: m(shoulder), top: (high + 1.2) * SIZE,
  }
}
/** 색 입힌 겉과 테두리 선 */
export const clays = () => {
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .14 })
  skin.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=diffuseColor.rgb;') } // 그늘에서도 흰빛이 죽지 않게 제 색을 조금 더한다
  return [skin, new THREE.MeshBasicMaterial({ color: LINE })]
}
