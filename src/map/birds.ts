import * as THREE from 'three'
import { birdShape, plumage, type BirdKind } from './bird'
import type { CampusId, Point } from './campus'
import { low, type Stand } from './ways'

/** 캠퍼스의 까치와 비둘기. 땅에서 걷고 쪼다가 사람이 다가가면 날아올라 다른 자리나 나무 위로 옮긴다.
 *  어디에 몇 마리가 사는지는 자료가 없어 자리와 수는 어림. 생김새는 bird.ts */
export interface Flock { kind: BirdKind; count: number; /** 내려앉는 자리들과 그 반지름(m) */ yards: [number, number, number][] }
export const FLOCKS: Record<CampusId, Flock[]> = {
  human: [
    { kind: 'pigeon', count: 10, yards: [[-279, 297, 7], [-345, 317, 7], [-318, 316, 6]] },
    { kind: 'pigeon', count: 8, yards: [[-214, 262, 6], [-207, 276, 6], [-190, 276, 6]] },
    { kind: 'magpie', count: 4, yards: [[-300, 340, 12], [-262, 232, 7], [-332, 350, 10]] },
    { kind: 'magpie', count: 3, yards: [[-165, 264, 9], [-214, 240, 7], [-148, 264, 6]] },
  ],
  nature: [
    { kind: 'pigeon', count: 10, yards: [[62, -165, 7], [104, -20, 7], [76, -150, 7]] },
    { kind: 'pigeon', count: 8, yards: [[200, -120, 7], [251, -92, 7], [176, -122, 6]] },
    { kind: 'magpie', count: 5, yards: [[96, -138, 12], [84, -166, 9], [112, -110, 10]] },
    { kind: 'magpie', count: 4, yards: [[8, 180, 14], [-20, 225, 14], [28, 160, 9]] },
    { kind: 'magpie', count: 3, yards: [[340, -205, 18], [310, -230, 14]] },
    { kind: 'magpie', count: 3, yards: [[-110, 150, 8], [-60, 105, 9]] },
    { kind: 'magpie', count: 2, yards: [[-206, -278, 8], [-190, -243, 8]] },
    { kind: 'magpie', count: 3, yards: [[-198, 243, 8], [-206, 228, 7]] },
  ],
}
export interface Land { floor: (x: number, z: number, from?: number) => number; blocked: (x: number, z: number, level?: number) => boolean; roof: (x: number, z: number) => number | null; plants: readonly Stand[] }
export interface Guest { x: number; z: number; level: number; speed?: number }
type V = [number, number, number]
const gap = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, b - d), turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from)), mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (t: number) => t * t * (3 - 2 * t)
/** 걸음, 나는 빠르기(m/s), 날갯짓(번/s), 한 걸음에 도는 각/m, 사람을 피하는 거리 */
const WAYS = { magpie: { walk: .42, fly: 7.2, beat: 5.4, step: 48, wary: 5.2 }, pigeon: { walk: .3, fly: 8.4, beat: 6.4, step: 62, wary: 3.2 } }
/** 새 하나 */
export interface Bird {
  x: number; y: number; z: number; yaw: number; pitch: number; bank: number
  open: number; flap: number; peck: number; stride: number; look: number; nod: number; size: number; tone: number
  doing: 'feed' | 'walk' | 'fly' | 'perch'; left: number; goal: Point | null; path: Path | null; /** 놀라 날아오르기까지 */ wait: number; peckAt: number; beat: number
}
interface Path { from: V; mid: Point; to: V; high: number; t: number; time: number; tree: boolean; /** 건물에 안 걸리는지 */ clear: boolean }

/** 한 떼의 움직임. 그림과 떼어 두어 시험할 수 있다 */
export class Swarm {
  readonly birds: Bird[] = []; /** 지금 머무는 마당 */ yard = 0
  private readonly spots: V[][]; private readonly trees: V[]; private restless: number
  constructor(readonly flock: Flock, private readonly land: Land, private readonly dice: () => number = Math.random) {
    const bushes = land.plants.filter(t => low(t.kind) && flock.yards.some(([x, z, r]) => gap(t.x, t.z, x, z) < r + 3))
    this.spots = flock.yards.map(([cx, cz, r]) => { const list: V[] = []; for (let i = 0; i < 260 && list.length < 44; i++) { const a = dice() * 6.283, d = Math.sqrt(dice()) * r, p = this.fit(cx + Math.cos(a) * d, cz + Math.sin(a) * d, bushes); if (p) list.push(p) } return list })
    for (let i = this.spots.length; i--;) if (this.spots[i].length < flock.count) this.spots.splice(i, 1)
    const near = (t: Stand) => flock.yards.some(([x, z]) => gap(t.x, t.z, x, z) < 45)
    this.trees = flock.kind === 'magpie' ? land.plants.filter(t => !low(t.kind) && t.s * t.h > .75 && near(t)).map((t): V => [t.x, t.y - .15 + t.s * t.h * 5.4, t.z]) : []
    this.restless = 20 + dice() * 30
    if (this.spots.length) { const at = this.pick(this.yard = Math.floor(dice() * this.spots.length), flock.count); for (let i = 0; i < flock.count; i++) this.birds.push({ x: at[i][0], y: at[i][1], z: at[i][2], yaw: dice() * 6.283, pitch: 0, bank: 0, open: 0, flap: 0, peck: 0, stride: 0, look: 0, nod: 0, size: 1.04 + dice() * .12, tone: dice(), doing: 'feed', left: dice() * 5, goal: null, path: null, wait: -1, peckAt: dice() * 3, beat: dice() * 6.28 }) }
  }
  /** 서 있을 만한 바닥인지: 막히지 않고, 평평하고, 떨기 속이 아님 */
  private fit(x: number, z: number, bushes: Stand[]): V | null {
    const { floor, blocked } = this.land, y = floor(x, z); if (blocked(x, z, y)) return null
    for (const [a, b] of [[.45, 0], [-.45, 0], [0, .45], [0, -.45]]) if (Math.abs(floor(x + a, z + b) - y) > .13 || blocked(x + a, z + b, y)) return null
    return bushes.some(t => gap(t.x, t.z, x, z) < t.s * 1.3 + .3) ? null : [x, y, z]
  }
/** 한데 모여 앉을 자리들 */
  private pick(yard: number, count: number) { const all = this.spots[yard], [cx, , cz] = all[Math.floor(this.dice() * all.length)], near = [...all].sort((a, b) => gap(a[0], a[2], cx, cz) - gap(b[0], b[2], cx, cz)).slice(0, Math.ceil(count * 1.6)); for (let i = near.length - 1; i > 0; i--) { const j = Math.floor(this.dice() * (i + 1)); [near[i], near[j]] = [near[j], near[i]] } return near.slice(0, count) }
  /** 건물을 넘어갈 만큼 솟는 길 */
  private route(b: Bird, to: V, tree: boolean): Path {
    const from: V = [b.x, b.y, b.z], long = gap(from[0], from[2], to[0], to[2]), side = (this.dice() - .5) * long * .5, dx = (to[0] - from[0]) / (long || 1), dz = (to[2] - from[2]) / (long || 1), mid: Point = [(from[0] + to[0]) / 2 - dz * side, (from[2] + to[2]) / 2 + dx * side], path: Path = { from, mid, to, high: 1.6 + Math.min(6, long * .13) + this.dice() * 1.5, t: 0, time: 0, tree, clear: false }
    let over = 1; for (let k = 0; k < 8 && over > 0; k++) { over = 0; for (let i = 1; i < 64; i++) { const p = Swarm.along(path, i / 64), top = this.land.roof(p[0], p[2]); if (top !== null) over = Math.max(over, top + .7 - p[1]) } if (over > 0) path.high += Math.max(1.5, over * 1.35) }
    path.clear = over <= 0 && path.high < 32
    path.time = Math.max(1.1, (long + path.high * 1.1) / WAYS[this.flock.kind].fly); return path
  }
  /** t 0~1에서의 자리. 앞쪽에서 빨리 솟고 길게 내려온다 */
  static along({ from, mid, to, high }: Path, t: number): V { const u = 1 - t, rise = t < .35 ? Math.sin(t / .35 * Math.PI / 2) : Math.cos((t - .35) / .65 * Math.PI / 2) ** 1.25; return [u * u * from[0] + 2 * u * t * mid[0] + t * t * to[0], mix(from[1], to[1], smooth(t)) + high * rise, u * u * from[2] + 2 * u * t * mid[1] + t * t * to[2]] }
  private leave(b: Bird, to: V, tree: boolean) {
    let path = this.route(b, to, tree); for (let k = 0; k < 3 && !path.clear; k++) { const all = this.spots[(this.yard + k) % this.spots.length]; path = this.route(b, all[Math.floor(this.dice() * all.length)], false) }
    if (!path.clear) { b.wait = -1; b.left = 3; return } // 갈 길이 없으면 그 자리에
    b.path = path; b.doing = 'fly'; b.goal = null; b.wait = -1
  }
  /** 떼가 자리를 옮긴다. 사람이 있으면 그 반대쪽 먼 마당으로 */
  private scatter(guest: Guest | null, scare: boolean) {
    const n = this.spots.length, far = (i: number) => { const p = this.spots[i][0], away = guest ? gap(p[0], p[2], guest.x, guest.z) : 50; const b = this.birds[0], ahead = guest ? (p[0] - b.x) * (b.x - guest.x) + (p[2] - b.z) * (b.z - guest.z) > 0 ? 16 : 0 : 0 /* 사람 머리 위로 넘어가기보다 앞쪽으로 */; return Math.min(40, away) + ahead + this.dice() * 14 - (i === this.yard && n > 1 ? 30 : 0) }
    this.yard = Array.from({ length: n }, (_, i) => [far(i), i]).sort((a, b) => b[0] - a[0])[0][1]; const at = this.pick(this.yard, this.birds.length)
    this.birds.forEach((b, i) => { if (b.doing === 'fly') return; b.goal = null; b.wait = scare && guest ? Math.min(.9, Math.max(0, gap(b.x, b.z, guest.x, guest.z) - 2) * .09) + this.dice() * .22 : this.dice() * 1.6; this.next.set(b, this.trees.length && this.dice() < (scare ? .6 : .3) ? { to: this.tree(b, guest), tree: true } : { to: at[i], tree: false }) })
    this.restless = 25 + this.dice() * 40
  }
  private readonly next = new Map<Bird, { to: V; tree: boolean }>()
  private tree(b: Bird, guest: Guest | null): V { let best = this.trees[0], score = -1e9; for (let i = 0; i < 12; i++) { const t = this.trees[Math.floor(this.dice() * this.trees.length)], d = gap(t[0], t[2], b.x, b.z), s = -Math.abs(d - 18) + (guest ? Math.min(12, gap(t[0], t[2], guest.x, guest.z)) : 0) - (this.birds.some(o => o !== b && gap(o.path?.to[0] ?? o.x, o.path?.to[2] ?? o.z, t[0], t[2]) < 1) ? 20 : 0); if (s > score) { score = s; best = t } } return best }
  step(dt: number, guest: Guest | null) {
    if (!this.birds.length) return
    const { walk, beat, step, wary } = WAYS[this.flock.kind], { land, dice } = this, scary = wary + Math.min(3, (guest?.speed ?? 0) * .45), afar = (b: Bird) => guest && Math.abs(guest.level - b.y) < 4 ? gap(b.x, b.z, guest.x, guest.z) : 1e9
    if (this.birds.some(b => (b.doing === 'feed' || b.doing === 'walk') && b.wait < 0 && afar(b) < scary)) this.scatter(guest, true)
    else if ((this.restless -= dt) < 0) this.scatter(guest, false)
    for (const b of this.birds) {
      if (b.wait >= 0) { b.wait -= dt; b.peck = Math.max(0, b.peck - dt * 6); if (b.wait < 0) { const go = this.next.get(b); if (go) this.leave(b, go.to, go.tree) } if (b.doing !== 'fly') continue }
      if (b.doing === 'fly') { this.soar(b, dt, beat); continue }
      b.open = Math.max(0, b.open - dt * 3.2); b.pitch *= 1 - Math.min(1, dt * 6); b.bank *= 1 - Math.min(1, dt * 8); b.flap *= 1 - Math.min(1, dt * 5)
      if (b.doing === 'perch') { if ((b.left -= dt) < 0) { const all = this.spots[this.yard], to = all[Math.floor(dice() * all.length)]; if (guest && gap(to[0], to[2], guest.x, guest.z) < wary + 4) b.left = 4 + dice() * 5; else this.leave(b, to, false) } else this.glance(b, dt); continue }
      if (b.goal) {
        const dx = b.goal[0] - b.x, dz = b.goal[1] - b.z, d = Math.hypot(dx, dz), off = turn(b.yaw, Math.atan2(dx, dz)); b.yaw += Math.max(-4 * dt, Math.min(4 * dt, off)); b.peck = Math.max(0, b.peck - dt * 5)
        if (Math.abs(off) < .7) { const go = Math.min(d, walk * dt * (guest && afar(b) < scary + 3 ? 1.7 : 1)), x = b.x + Math.sin(b.yaw) * go, z = b.z + Math.cos(b.yaw) * go, y = land.floor(x, z, b.y + .5); if (d < .06 || Math.abs(y - b.y) > .11 || land.blocked(x, z, y)) { b.goal = null; b.stride = 0; continue } b.x = x; b.z = z; b.y = y; b.stride = (b.stride + go * step) % 6.283 + .001; b.nod = (b.stride % 3.1416 < 1.2 ? b.stride % 3.1416 / 1.2 : 1 - (b.stride % 3.1416 - 1.2) / 1.94) * .024 - .008 }
        b.look *= 1 - Math.min(1, dt * 6); continue
      }
      b.doing = 'feed'; b.stride = 0; b.nod *= 1 - Math.min(1, dt * 5)
      if ((b.left -= dt) < 0) { b.left = 2 + dice() * 6; if (dice() < .7) { const a = b.yaw + (dice() - .5) * 3.4, r = .5 + dice() * 1.8, [cx, , cz] = this.spots[this.yard][Math.floor(dice() * this.spots[this.yard].length)], home = gap(b.x, b.z, cx, cz) > 9; b.goal = home ? [cx, cz] : [b.x + Math.sin(a) * r, b.z + Math.cos(a) * r]; b.doing = 'walk'; continue } }
      // 콕, 콕 쪼고 고개를 들어 둘러본다
      b.peckAt -= dt; const k = b.peckAt; if (k < -1.15) b.peckAt = 1 + dice() * (this.flock.kind === 'magpie' ? 5 : 2.6); b.peck = k < 0 && k > -1.1 ? clamp(Math.sin(-k / 1.1 * Math.PI) * 1.5) * (.86 + .14 * Math.cos(k * 21)) : Math.max(0, b.peck - dt * 5); if (b.peck < .05) this.glance(b, dt); else b.look *= 1 - Math.min(1, dt * 7)
    }
    // 서로 겹쳐 서지 않게
    for (const b of this.birds) if (b.doing === 'walk') for (const o of this.birds) if (o !== b && o.doing !== 'fly' && gap(b.x, b.z, o.x, o.z) < .24) { const ahead = Math.sin(b.yaw) * (o.x - b.x) + Math.cos(b.yaw) * (o.z - b.z); if (ahead > 0) { b.goal = null; b.stride = 0 } }
  }
  /** 고개를 툭툭 돌린다 */
  private glance(b: Bird, dt: number) { b.beat += dt; const want = Math.sin(Math.floor(b.beat * 1.1 + b.tone * 9) * 12.9 + b.tone * 40) * 1.15; b.look += (want - b.look) * Math.min(1, dt * 13) }
  private soar(b: Bird, dt: number, beat: number) {
    const p = b.path!; p.t = Math.min(1, p.t + dt / p.time); const e = p.t < .12 ? p.t * p.t / .24 : p.t - .06, u = Math.min(1, e / .94), at = Swarm.along(p, u), ahead = Swarm.along(p, Math.min(1, u + .02)), back = Swarm.along(p, Math.max(0, u - .02)), flat = gap(ahead[0], ahead[2], back[0], back[2]), climb = Math.atan2(ahead[1] - back[1], flat), yaw = flat > .02 ? Math.atan2(ahead[0] - back[0], ahead[2] - back[2]) : b.yaw, off = turn(b.yaw, yaw), late = p.time * (1 - p.t)
    b.yaw += off * Math.min(1, dt * 9); b.bank += (Math.max(-.7, Math.min(.7, off * 1.6)) - b.bank) * Math.min(1, dt * 6); [b.x, b.y, b.z] = at
    const flare = clamp(1 - late / .55), glide = clamp((-climb - .12) * 4) * (1 - flare); b.pitch += (Math.max(-.35, Math.min(.75, climb * .7)) * (1 - flare) + flare * .7 - b.pitch) * Math.min(1, dt * 8)
    b.open = Math.min(1, b.open + dt * 9) ; b.beat += dt * beat * 6.283 * (p.t < .3 ? 1.3 : 1); b.flap = mix(Math.sin(b.beat) * .78 + .1, .16 + Math.sin(b.beat * .3) * .05, glide); b.peck = b.stride = b.look = b.nod = 0
    if (p.t < 1) return
    b.path = null; [b.x, b.y, b.z] = p.to; b.doing = p.tree ? 'perch' : 'feed'; b.left = p.tree ? 7 + this.dice() * 14 : 1.5 + this.dice() * 4; b.peckAt = 1 + this.dice() * 2
  }
}

/** 땅의 새는 가까이에서만, 나는 새는 조금 더 멀리까지 보인다(m) */
const SEEN = 95, WAKE = 130
interface Group { swarm: Swarm | null; flock: Flock }
export class Birds {
  readonly group = new THREE.Group(); private readonly groups: Group[]; private readonly meshes: Record<BirdKind, { mesh: THREE.InstancedMesh; act: THREE.InstancedBufferAttribute; gaze: THREE.InstancedBufferAttribute }>; private readonly shade: THREE.InstancedMesh; private readonly dummy = new THREE.Object3D(); private readonly ball = new THREE.Sphere(); private shown = 0; private readonly tint = new THREE.Color(); /** 밤에는 자러 간다 */ private night = false
  constructor(campus: CampusId, private readonly land: Land, light = false) {
    const flocks = FLOCKS[campus].map(f => light ? { ...f, count: Math.ceil(f.count * .6) } : f); this.groups = flocks.map(flock => ({ flock, swarm: null })); this.dummy.rotation.order = 'YXZ'
    const make = (kind: BirdKind) => { const n = flocks.filter(f => f.kind === kind).reduce((sum, f) => sum + f.count, 0), g = birdShape(kind), act = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), gaze = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('act', act); g.setAttribute('gaze', gaze); const mesh = new THREE.InstancedMesh(g, plumage(kind), n); mesh.setColorAt(0, this.tint.set('#fff')); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; mesh.visible = false; this.group.add(mesh); return { mesh, act, gaze } }
    this.meshes = { magpie: make('magpie'), pigeon: make('pigeon') }
    // 발밑 그늘. 해 그림자는 드문드문 다시 만들어 움직이는 것에는 맞지 않는다
    const n = 14, at = [0, 0, 0], tone = [0, 0, 0, .4], index: number[] = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; at.push(Math.sin(a), 0, Math.cos(a)); tone.push(0, 0, 0, 0); if (i) index.push(0, i, i + 1) }
    const disc = new THREE.BufferGeometry(); disc.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); disc.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); disc.setIndex(index); this.shade = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), flocks.reduce((sum, f) => sum + f.count, 0)); this.shade.frustumCulled = false; this.shade.count = 0; this.group.add(this.shade)
  }
  setNight(on: boolean) { this.night = on }
  /** 보이는 새가 움직였으면 true */
  advance(dt: number, eye: THREE.Vector3, view: THREE.Frustum, guest: Guest | null, still: boolean) {
    const count = { magpie: 0, pigeon: 0 }; let shades = 0
    if (!this.night) for (const g of this.groups) {
      const y = g.swarm?.birds[0]?.y ?? eye.y, near = Math.min(...g.flock.yards.map(([x, z]) => Math.hypot(x - eye.x, z - eye.z, Math.max(0, eye.y - y)))); if (near > WAKE) continue
      if (!g.swarm) { g.swarm = new Swarm(g.flock, this.land); if (shades) break } // 처음 다가갈 때 자리를 고른다
      if (!still) g.swarm.step(dt, guest)
      const { mesh, act, gaze } = this.meshes[g.flock.kind]
      for (const b of g.swarm.birds) {
        this.ball.center.set(b.x, b.y + .2, b.z); this.ball.radius = .45; if (eye.distanceTo(this.ball.center) > (b.doing === 'fly' ? WAKE : SEEN) || !view.intersectsSphere(this.ball)) continue
        const i = count[g.flock.kind]++, d = this.dummy; d.position.set(b.x, b.y, b.z); d.rotation.set(-b.pitch, b.yaw, -b.bank); d.scale.setScalar(b.size); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); act.setXYZW(i, smooth(b.open), b.flap, b.peck, b.stride); gaze.setXY(i, b.look, b.nod)
        // 비둘기는 저마다 짙고 옅다
        const { tone } = b; mesh.setColorAt(i, g.flock.kind === 'magpie' ? this.tint.setRGB(1, 1, 1) : tone < .18 ? this.tint.setRGB(.42, .43, .47) : tone > .9 ? this.tint.setRGB(1.5, 1.45, 1.4) : this.tint.setRGB(.78 + tone * .3, .78 + tone * .3, .8 + tone * .29))
        if (b.doing !== 'fly' && b.doing !== 'perch') { d.position.y += .012; d.rotation.set(0, b.yaw, 0); d.scale.set(.075, 1, .13); d.updateMatrix(); this.shade.setMatrixAt(shades++, d.matrix) }
      }
    }
    const all = count.magpie + count.pigeon, was = this.shown; this.shown = all; if (!all && !was) return false
    for (const kind of ['magpie', 'pigeon'] as const) { const { mesh, act, gaze } = this.meshes[kind]; mesh.count = count[kind]; mesh.visible = count[kind] > 0; mesh.instanceMatrix.needsUpdate = act.needsUpdate = gaze.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
    this.shade.count = shades; this.shade.visible = shades > 0; this.shade.instanceMatrix.needsUpdate = true; return !still || all !== was
  }
  /** 살펴보기용 */
  where() { return this.groups.flatMap(({ swarm, flock }) => swarm?.birds.map(b => ({ kind: flock.kind, doing: b.doing, at: [b.x, b.y, b.z] as V })) ?? []) }
}
