import * as THREE from 'three'

/** 고양이 한 마리의 몸. 자세는 뼈마디의 자리이고, 마디를 둥근 뿔로 이어 매끈하게 녹인 겉을 그물로 뜬다.
 *  겉의 점마다 '서 있을 때의 자리'(rest)를 함께 적어, 어떤 자세로 바꿔도 무늬가 몸의 같은 곳에 붙어 있다. 무늬는 coat.ts, 하는 일은 cats.ts.
 *  단위는 미터. 앞은 +z, 왼쪽은 +x, 바닥은 y 0 */
export type Vec = [number, number, number]
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: Vec, b: Vec): Vec => add(a, b, -1), dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: Vec): Vec => { const d = Math.hypot(...a) || 1; return [a[0] / d, a[1] / d, a[2] / d] }
export const mixVec = (a: Vec, b: Vec, t: number): Vec => add(a, sub(b, a), t)

/** 다리 하나: 붙는 곳, 팔꿈치나 무릎, 손목이나 뒤꿈치, 발 */
type Leg = [Vec, Vec, Vec, Vec]
export interface Pose {
  /** 골반, 배, 가슴, 머리 가운데 */ hip: Vec; belly: Vec; chest: Vec; head: Vec
  /** 등이 향하는 쪽 */ up: Vec
  /** 왼앞, 오른앞, 왼뒤, 오른뒤 */ legs: [Leg, Leg, Leg, Leg]
  /** 꼬리가 지나는 자리 다섯. 첫 점이 뿌리 */ tail: Vec[]
  /** 머리의 돌림(좌우, 위아래, 갸웃) */ face: Vec
}
const pair = (leg: Leg, dx = 0): [Leg, Leg] => [leg, leg.map(([x, y, z]): Vec => [-x + dx, y, z]) as Leg]
const [FL, FR] = pair([[.046, .2, .135], [.05, .13, .1], [.044, .055, .125], [.044, .02, .15]]), [BL, BR] = pair([[.046, .2, -.165], [.064, .125, -.115], [.05, .07, -.215], [.05, .02, -.165]])
export const STAND: Pose = { hip: [0, .222, -.165], belly: [0, .2, -.02], chest: [0, .218, .125], head: [0, .325, .262], up: [0, 1, 0], legs: [FL, FR, BL, BR], tail: [[0, .25, -.225], [0, .27, -.3], [0, .245, -.375], [0, .215, -.44], [0, .235, -.505]], face: [0, 0, 0] }
/** 걸음. phase는 0~1, 한 바퀴에 STRIDE만큼 나간다 */
export const STRIDE = .42
export function walking(phase: number): Pose {
  const bob = Math.sin(phase * Math.PI * 4) * .004, leg = ([a, b, c, d]: Leg, at: number, hind: boolean): Leg => {
    const t = (phase + at) % 1, down = .62, u = t < down ? 1 - t / down * 2 : -1 + (t - down) / (1 - down) * 2, lift = t < down ? 0 : Math.sin((t - down) / (1 - down) * Math.PI), reach = STRIDE * down / 2 * u
    return [add(a, [0, bob, reach * .12]), add(b, [0, bob + lift * .02, reach * .4 + lift * (hind ? .02 : -.012)]), add(c, [0, lift * (hind ? .03 : .035), reach * .85 - lift * (hind ? 0 : .02)]), add(d, [0, lift * .035, reach])]
  }
  return { ...STAND, hip: add(STAND.hip, [0, bob, 0]), chest: add(STAND.chest, [0, -bob, 0]), head: add(STAND.head, [0, -bob * 1.4 - .012, .012]), legs: [leg(FL, .25, false), leg(FR, .75, false), leg(BL, 0, true), leg(BR, .5, true)], tail: [[0, .25, -.225], [0, .315, -.28], [0, .39, -.315], [0, .45, -.355], [0, .49, -.41]] }
}
const [SFL, SFR] = pair([[.044, .225, .055], [.048, .15, .06], [.036, .06, .098], [.036, .02, .12]]), [SBL, SBR] = pair([[.056, .1, -.095], [.092, .1, .02], [.078, .028, -.05], [.074, .02, .055]])
/** 앉기 */
export const SIT: Pose = { hip: [0, .088, -.1], belly: [0, .148, -.045], chest: [0, .238, .035], head: [0, .375, .105], up: unit([0, .55, -.83]), legs: [SFL, SFR, SBL, SBR], tail: [[0, .045, -.17], [.1, .022, -.17], [.165, .02, -.07], [.15, .02, .045], [.085, .02, .12]], face: [0, 0, 0] }
/** 앞발 핥기 */
export const lick = (t: number): Pose => { const w = Math.sin(t * Math.PI * 2) * .5 + .5; return { ...SIT, chest: [.004, .232, .035], head: [.012, .335 + w * .012, .135], legs: [[[.046, .215, .06], [.075, .16, .12], [.052, .225, .185], [.03, .272 + w * .02, .196]], SFR, SBL, SBR], face: [.12, .55 - w * .34, .16] } }
/** 식빵 */
export const LOAF: Pose = { hip: [0, .085, -.125], belly: [0, .088, -.02], chest: [0, .098, .085], head: [0, .19, .165], up: [0, 1, 0], legs: [...pair([[.05, .08, .085], [.066, .038, .05], [.052, .022, .12], [.03, .02, .115]]), ...pair([[.056, .085, -.115], [.088, .07, -.04], [.08, .024, -.105], [.076, .02, -.02]])] as Pose['legs'], tail: [[0, .06, -.195], [.09, .022, -.2], [.15, .02, -.11], [.155, .02, 0], [.12, .02, .09]], face: [0, .05, 0] }
/** 앞발을 뻗고 엎드려 볕 쬐기 */
export const BASK: Pose = { ...LOAF, hip: [.02, .082, -.14], chest: [0, .108, .085], head: [0, .212, .155], legs: [[[.05, .085, .1], [.062, .034, .09], [.05, .02, .2], [.046, .02, .25]], [[-.05, .085, .1], [-.062, .034, .08], [-.038, .02, .19], [-.012, .02, .235]], [[.06, .085, -.13], [.1, .075, -.055], [.095, .024, -.12], [.1, .02, -.03]], [[-.045, .08, -.13], [-.085, .058, -.06], [-.09, .024, -.13], [-.1, .02, -.05]]], tail: [[.02, .055, -.21], [-.05, .022, -.265], [-.14, .02, -.25], [-.2, .02, -.18], [-.215, .02, -.1]], face: [0, 0, 0] }
/** 기지개. 앞을 낮추고 엉덩이를 든다 */
export const STRETCH: Pose = { hip: [0, .236, -.15], belly: [0, .175, -.01], chest: [0, .118, .13], head: [0, .165, .268], up: unit([0, .95, .3]), legs: [...pair([[.046, .1, .14], [.056, .045, .15], [.046, .022, .25], [.044, .02, .3]]), ...pair([[.046, .21, -.15], [.062, .13, -.115], [.05, .07, -.21], [.05, .02, -.165]])] as Pose['legs'], tail: [[0, .265, -.21], [0, .33, -.255], [0, .4, -.275], [0, .455, -.31], [0, .48, -.37]], face: [0, -.12, 0] }
/** 모로 누워 뻗기. 왼쪽 옆구리가 하늘을 본다 */
export const FLOP: Pose = { hip: [-.02, .076, -.165], belly: [-.045, .08, -.02], chest: [-.03, .072, .12], head: [-.015, .062, .248], up: unit([.97, .2, 0]), legs: [[[-.09, .085, .13], [-.15, .075, .135], [-.205, .05, .19], [-.225, .035, .215]], [[-.09, .045, .12], [-.15, .03, .085], [-.215, .022, .11], [-.245, .02, .125]], [[-.07, .1, -.16], [-.15, .1, -.115], [-.2, .055, -.2], [-.265, .04, -.185]], [[-.07, .05, -.17], [-.15, .034, -.14], [-.195, .024, -.23], [-.26, .02, -.225]]], tail: [[.005, .05, -.23], [.045, .022, -.3], [.02, .02, -.375], [-.06, .02, -.41], [-.13, .02, -.39]], face: [-.35, .1, -1.35] }
/** 몸을 말고 잠 */
export const CURL: Pose = { hip: [.075, .08, -.075], belly: [.1, .082, .02], chest: [.035, .08, .105], head: [-.075, .066, .098], up: unit([.72, .42, .3]), legs: [[[.02, .07, .1], [-.02, .034, .06], [-.05, .022, .03], [-.075, .02, .045]], [[0, .05, .12], [-.03, .026, .085], [-.02, .02, .02], [-.05, .02, -.005]], [[.03, .085, -.085], [-.03, .075, -.05], [.005, .03, -.1], [-.055, .022, -.075]], [[.03, .05, -.09], [-.03, .03, -.07], [.01, .022, -.03], [-.045, .02, -.025]]], tail: [[.05, .05, -.135], [-.035, .024, -.15], [-.115, .022, -.105], [-.15, .024, -.02], [-.14, .03, .055]], face: [-1.95, .42, -.3] }

export const blend = (a: Pose, b: Pose, t: number): Pose => ({ hip: mixVec(a.hip, b.hip, t), belly: mixVec(a.belly, b.belly, t), chest: mixVec(a.chest, b.chest, t), head: mixVec(a.head, b.head, t), up: unit(mixVec(a.up, b.up, t)), legs: a.legs.map((leg, i) => leg.map((p, k) => mixVec(p, b.legs[i][k], t))) as Pose['legs'], tail: a.tail.map((p, i) => mixVec(p, b.tail[i], t)), face: mixVec(a.face, b.face, t) })

/** 굵기가 변하는 막대와, 그 곁의 점을 서 있을 때의 자리로 옮기는 틀 */
interface Bone { a: Vec; d: Vec; r0: number; r1: number; long: number; soft: number; side: Vec; ref: Vec; dir: Vec }
/** plump: 살집 */
function bones(p: Pose, plump: number): Bone[] {
  const fwd = unit(sub(p.chest, p.hip)), up = unit(add(p.up, fwd, -dot(p.up, fwd))), out: Bone[] = []
  const bone = (a: Vec, b: Vec, r0: number, r1: number, soft: number, limb: boolean) => {
    const d = sub(b, a), long = Math.hypot(...d) || 1e-4, dir = unit(d); let ref = up
    if (limb) { const from: Vec = [-up[0], -up[1], -up[2]], axis = cross(from, dir), s = Math.hypot(...axis), c = dot(from, dir); if (s > 1e-5) { const k = unit(axis), kf = cross(k, fwd), kk = dot(k, fwd) * (1 - c); ref = add(add([fwd[0] * c, fwd[1] * c, fwd[2] * c], kf, s), k, kk) } else ref = fwd }
    ref = unit(add(ref, dir, -dot(ref, dir))); out.push({ a, d, r0, r1, long, soft, ref, dir, side: cross(ref, dir) })
  }
  const f = plump
  bone(p.hip, p.belly, .07 * f, .078 * f, .02, false); bone(p.belly, p.chest, .078 * f, .072 * Math.sqrt(f), .03, false); bone(p.chest, mixVec(p.chest, p.head, .86), .062, .036, .03, false)
  p.legs.forEach(([a, b, c, d], i) => { const hind = i > 1; bone(a, b, hind ? .058 * Math.sqrt(f) : .044, hind ? .036 : .028, .026, true); bone(b, c, hind ? .032 : .027, hind ? .0185 : .0195, .016, true); bone(c, d, hind ? .0185 : .0195, .0215, .012, true); const toe = unit([d[0] - c[0], 0, d[2] - c[2]]); bone(d, add(d, toe, .016), .0215, .0195, .01, true) })
  return out
}
const reach = (b: Bone, x: number, y: number, z: number) => { const { a, d } = b, px = x - a[0], py = y - a[1], pz = z - a[2], k = (px * d[0] + py * d[1] + pz * d[2]) / (b.long * b.long), t = k < 0 ? 0 : k > 1 ? 1 : k, u = px - d[0] * t, v = py - d[1] * t, w = pz - d[2] * t; return Math.sqrt(u * u + v * v + w * w) - b.r0 - (b.r1 - b.r0) * t }

/** 거리가 0인 겉을 그물로 뜬다(surface nets) */
function net(low: Vec, high: Vec, cell: number, fill: (field: Float32Array, size: Vec) => void) {
  const size = low.map((v, i) => Math.ceil((high[i] - v) / cell) + 1) as Vec, [nx, ny, nz] = size, field = new Float32Array(nx * ny * nz).fill(1), at: number[] = [], normal: number[] = [], index: number[] = [], id = new Int32Array(nx * ny * nz).fill(-1); fill(field, size)
  const X = 1, Y = nx, Z = nx * ny, corner = [0, X, Y, X + Y, Z, X + Z, Y + Z, X + Y + Z], edges = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], f = new Float64Array(8), l = (a: number, b: number, t: number) => a + (b - a) * t
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * Y + k * Z; if (field[o] === 1 && field[o + 1] === 1) continue; let mask = 0; for (let c = 0; c < 8; c++) if (field[o + corner[c]] < 0) mask |= 1 << c; if (!mask || mask === 255) continue
    for (let c = 0; c < 8; c++) f[c] = field[o + corner[c]]
    let x = 0, y = 0, z = 0, n = 0; for (let e = 0; e < 24; e += 2) { const a = edges[e], b = edges[e + 1]; if ((mask >> a & 1) === (mask >> b & 1)) continue; const t = f[a] / (f[a] - f[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++ }
    x /= n; y /= n; z /= n; id[o] = at.length / 3; at.push(low[0] + (i + x) * cell, low[1] + (j + y) * cell, low[2] + (k + z) * cell)
    const gx = l(l(f[1] - f[0], f[3] - f[2], y), l(f[5] - f[4], f[7] - f[6], y), z), gy = l(l(f[2] - f[0], f[3] - f[1], x), l(f[6] - f[4], f[7] - f[5], x), z), gz = l(l(f[4] - f[0], f[5] - f[1], x), l(f[6] - f[2], f[7] - f[3], x), y), d = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; normal.push(gx / d, gy / d, gz / d)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = i + j * Y + k * Z; if (field[o] === 1) continue; const s = field[o] < 0; for (let w = 0; w < 3; w++) { const e = w === 0 ? X : w === 1 ? Y : Z, u = w === 0 ? Y : w === 1 ? Z : X, v = w === 0 ? Z : w === 1 ? X : Y; if (field[o + e] < 0 === s) continue; const a = id[o], b = id[o - u], c = id[o - u - v], d = id[o - v]; if (s) index.push(a, b, c, a, c, d); else index.push(a, c, b, a, d, c) } }
  return { at, normal, index }
}
/** 막대들을 살살 녹여 붙여 격자에 채운다 */
const melt = (all: Bone[], low: Vec, cell: number) => (field: Float32Array, [nx, ny, nz]: Vec) => {
  for (const b of all) {
    const r = Math.max(b.r0, b.r1) + b.soft + cell * 2, e = add(b.a, b.d), lo = [0, 1, 2].map(i => Math.max(0, Math.floor((Math.min(b.a[i], e[i]) - r - low[i]) / cell))), hi = [nx, ny, nz].map((n, i) => Math.min(n - 1, Math.ceil((Math.max(b.a[i], e[i]) + r - low[i]) / cell)))
    for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) { const o = i + nx * (j + ny * k), d = reach(b, low[0] + i * cell, low[1] + j * cell, low[2] + k * cell), was = field[o], h = Math.max(b.soft - Math.abs(was - d), 0) / b.soft; field[o] = Math.min(was, d) - h * h * b.soft / 4 }
  }
}
const geometry = (at: number[], normal: number[], index: number[], rest: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(normal, v => v * 127), 3, true)); g.setAttribute('rest', new THREE.Float32BufferAttribute(rest, 3)); g.setIndex(index); return g }

/** 자세 하나의 몸통과 다리. cell은 그물코(m) */
export function bodyOf(pose: Pose, plump = 1, cell = .0085) {
  const now = bones(pose, plump), then = bones(STAND, plump), ends = now.flatMap(b => [b.a, add(b.a, b.d)]), low = [0, 1, 2].map(i => Math.min(...ends.map(e => e[i])) - .11) as Vec, high = [0, 1, 2].map(i => Math.max(...ends.map(e => e[i])) + .11) as Vec, { at, normal, index } = net(low, high, cell, melt(now, low, cell)), rest: number[] = []
  for (let i = 0; i < at.length; i += 3) {
    let w = 0, sx = 0, sy = 0, sz = 0; const x = at[i], y = at[i + 1], z = at[i + 2]
    for (let k = 0; k < now.length; k++) {
      const b = now[k], far = reach(b, x, y, z) + .004; if (far > .028) continue; const g = Math.exp(-Math.max(0, far) / .006), c = then[k], px = x - b.a[0], py = y - b.a[1], pz = z - b.a[2]
      const u = (px * b.dir[0] + py * b.dir[1] + pz * b.dir[2]) / b.long, m = u < 0 ? u * b.long : u > 1 ? c.long + (u - 1) * b.long : u * c.long, p = px * b.side[0] + py * b.side[1] + pz * b.side[2], q = px * b.ref[0] + py * b.ref[1] + pz * b.ref[2]
      w += g; sx += g * (c.a[0] + c.dir[0] * m + c.side[0] * p + c.ref[0] * q); sy += g * (c.a[1] + c.dir[1] * m + c.side[1] * p + c.ref[1] * q); sz += g * (c.a[2] + c.dir[2] * m + c.side[2] * p + c.ref[2] * q)
    }
    w ||= 1; rest.push(sx / w, sy / w, sz / w)
    if (at[i + 1] < .002) at[i + 1] = .002 // 바닥에 눌린 살
  }
  return geometry(at, normal, index, rest)
}

/** 머리. 가운데가 원점 */
export function headOf(cheek = 1, cell = .0034) {
  const knob = (a: Vec, b: Vec, r0: number, r1: number, soft: number): Bone => { const d = sub(b, a), long = Math.hypot(...d) || 1e-4; return { a, d, r0, r1, long, soft, side: [1, 0, 0], ref: [0, 1, 0], dir: [0, 0, 1] } }
  const parts = [knob([-.013, .004, -.006], [.013, .004, -.006], .046, .046, .02), knob([-.012, .012, .008], [.012, .012, .008], .036, .036, .02), knob([0, -.012, .03], [0, -.013, .043], .021, .0125, .018), knob([0, .003, .034], [0, -.005, .049], .0125, .0065, .012), knob([0, -.026, .024], [0, -.025, .036], .014, .0095, .01)]
  for (const s of [-1, 1]) { parts.push(knob([s * .0085, -.0165, .041], [s * .0105, -.0175, .043], .0115, .0115, .006), knob([s * .034, -.016, .004], [s * .037, -.018, .002], .022 * cheek, .02 * cheek, .02)); for (const [a, b, r, q] of [[[s * .035, .034, -.006], [s * .047, .073, -.004], .015, .0018], [[s * .0205, .038, -.004], [s * .046, .0725, -.004], .009, .0018], [[s * .052, .02, -.008], [s * .048, .0725, -.005], .009, .0018]] as [Vec, Vec, number, number][]) parts.push(knob(a, b, r, q, .009)) }
  const low: Vec = [-.085, -.075, -.075], { at, normal, index } = net(low, [.085, .092, .078], cell, (field, size) => {
    melt(parts, low, cell)(field, size)
    for (let k = 0; k < size[2]; k++) for (let j = 0; j < size[1]; j++) for (let i = 0; i < size[0]; i++) { const x = low[0] + i * cell, y = low[1] + j * cell, z = low[2] + k * cell, o = i + size[0] * (j + size[1] * k); for (const s of [-1, 1]) { const e = Math.hypot((x - s * .0405) / .0125, (y - .05) / .0205, (z - .0085) / .0115) - 1, hole = -e * .0115; if (hole > field[o]) field[o] = hole } } // 귓속
  })
  return geometry(at, normal, index, at.slice())
}
/** 눈의 자리와 기울기 */
export const EYE = { x: .0212, y: .0072, z: .0375, r: .0125 }

const SPINE = 22, ROUND = 9
/** 꼬리 그물. 점 자리는 swing이 채운다 */
export function tailOf() { const at: number[] = [], index: number[] = [], rest: number[] = []; for (let i = 0; i <= SPINE; i++) for (let j = 0; j < ROUND; j++) { const a = j / ROUND * Math.PI * 2; at.push(0, 0, 0); rest.push(Math.cos(a) * .02, .25 + Math.sin(a) * .02, -.225 - i / SPINE * .29); if (i < SPINE) { const p = i * ROUND + j, q = i * ROUND + (j + 1) % ROUND; index.push(p, p + ROUND, q, q, p + ROUND, q + ROUND) } } return geometry(at, at.slice(), index, rest) }
const spine = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, () => new THREE.Vector3())), P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), O = new THREE.Vector3()
/** 꼬리를 점들에 맞춰 휜다 */
export function swing(g: THREE.BufferGeometry, tail: Vec[], thick = 1) {
  tail.forEach((p, i) => spine.points[i].set(...p)); const at = g.getAttribute('position') as THREE.BufferAttribute, normal = g.getAttribute('normal') as THREE.BufferAttribute; O.set(0, 1, .01)
  for (let i = 0; i <= SPINE; i++) { const t = i / SPINE; spine.getPoint(t, P); spine.getTangent(t, T); S.crossVectors(T, O).normalize(); O.crossVectors(S, T).normalize(); const r = thick * (.0185 - t * .003) * (t < .88 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - .88) / .12) ** 2)))
    for (let j = 0; j < ROUND; j++) { const a = j / ROUND * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = i * ROUND + j, x = S.x * c + O.x * s, y = S.y * c + O.y * s, z = S.z * c + O.z * s; at.setXYZ(k, P.x + x * r, Math.max(.003, P.y + y * r), P.z + z * r); normal.setXYZ(k, x, y, z) } }
  at.needsUpdate = normal.needsUpdate = true
}
