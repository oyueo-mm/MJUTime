import * as THREE from 'three'
import type { CampusId, Point } from './campus'
import { BASK, blend, CURL, FLOP, lick, LOAF, SIT, STAND, STRIDE, walking, type Pose, type Vec } from './cat'
import { COATS, type CoatId } from './coat'
import { dormFront } from './dorm'
import { furs, LAYERS, Moulds, Puppet } from './fur'

/** 캠퍼스에 사는 진짜 고양이들. 털빛은 coat.ts, 몸은 cat.ts와 fur.ts */
export type Rest = 'sit' | 'lick' | 'loaf' | 'bask' | 'flop' | 'curl'
/** 머무는 곳. yaw는 보는 쪽(도, 0 남쪽, 90 동쪽), up은 올라앉은 상자나 탁자의 바닥 위 높이, rest가 비면 지나가기만 한다 */
export interface Haunt { at: Point; yaw: number; rest: Rest[]; up?: number }
/** haunts는 이웃끼리 곧장 걸어갈 수 있는 차례. shy: 사람에게 다가와 멈추는 거리(m) */
export interface Resident { id: string; name: string; coat: CoatId; shy: number; haunts: Haunt[] }
export const RESIDENTS: Record<CampusId, Resident[]> = {
  human: [
    // 사진에 나온 곳: 편의점 앞 나무 마루, 마루 앞 돌바닥, 쌓아 둔 초록 상자 안, 난간 옆 탁자 위
    { id: 'dding', name: '띵냥이', coat: 'dding', shy: 1.35, haunts: [
      { at: dormFront(.75, 1.35), yaw: 70, rest: ['bask', 'lick', 'curl'] },
      { at: dormFront(2.75, 1.5), yaw: 120, rest: ['flop', 'sit'] },
      { at: dormFront(4.5, 1.5), yaw: 100, rest: [] },
      { at: dormFront(6.2, .62), yaw: 80, up: 1.2, rest: ['loaf', 'curl'] },
      { at: dormFront(5.6, 2.9), yaw: 100, rest: [] },
      { at: [-297.65, 232.2], yaw: 140, up: .76, rest: ['flop', 'loaf'] },
    ] },
  ],
  nature: [
    // 디자인조형센터 문 앞과 앞마당, 세워 둔 차 옆
    { id: 'hongcha', name: '홍차', coat: 'hongcha', shy: 1.6, haunts: [
      { at: [-88, 109.2], yaw: 60, rest: ['loaf', 'curl'] },
      { at: [-84.4, 107.2], yaw: 120, rest: ['bask', 'lick'] },
      { at: [-82, 112.5], yaw: 200, rest: ['sit', 'loaf'] },
    ] },
    // 어림: 디자인조형센터 남쪽 풀밭
    { id: 'godeung', name: '고등어', coat: 'godeung', shy: 1.8, haunts: [
      { at: [-95.5, 117], yaw: 100, rest: ['loaf', 'curl'] },
      { at: [-92.5, 115.5], yaw: 60, rest: ['sit', 'lick'] },
      { at: [-97, 121.5], yaw: 140, rest: ['bask', 'loaf'] },
    ] },
    // 건축관 앞 솔숲 가
    { id: 'hodong', name: '호동이', coat: 'hodong', shy: 1.3, haunts: [
      { at: [-136.5, 146.2], yaw: 210, rest: ['sit', 'lick'] },
      { at: [-135.4, 149.6], yaw: 250, rest: ['flop', 'loaf'] },
      { at: [-133.4, 152.6], yaw: 220, rest: ['bask', 'curl'] },
    ] },
    // 제4공학관 문 옆과 계단참 앞
    { id: 'tomok', name: '토목냥이', coat: 'tomok', shy: 1.1, haunts: [
      { at: [-263, 274], yaw: 60, rest: ['sit', 'flop'] },
      { at: [-260.5, 277], yaw: 100, rest: ['bask', 'lick'] },
      { at: [-259.2, 280.6], yaw: 80, rest: ['loaf', 'curl'] },
    ] },
    { id: 'tomok2', name: '토목냥이', coat: 'tomok2', shy: 1.5, haunts: [
      { at: [-257.5, 266], yaw: 80, rest: ['loaf', 'curl'] },
      { at: [-255.5, 270.5], yaw: 100, rest: ['sit', 'lick'] },
      { at: [-257, 274.5], yaw: 60, rest: ['bask', 'loaf'] },
    ] },
    // 명진당 앞 탁자 사이
    { id: 'cheese', name: '명진당 치즈', coat: 'cheese', shy: 1.3, haunts: [
      { at: [111.3, -46.2], yaw: 230, rest: ['curl', 'loaf'] },
      { at: [109.2, -42.4], yaw: 250, rest: ['bask', 'lick'] },
      { at: [108.4, -40.2], yaw: 200, rest: ['sit', 'flop'] },
    ] },
    // 제3생활관 복지동 문 앞
    { id: 'kkam', name: '깜냥이', coat: 'kkam', shy: 1.6, haunts: [
      { at: [-336.2, -235.6], yaw: 20, rest: ['sit', 'loaf'] },
      { at: [-331.5, -234.9], yaw: 330, rest: ['bask', 'lick'] },
      { at: [-329.5, -224], yaw: 10, rest: ['curl', 'loaf'] },
    ] },
  ],
}
const POSES: Record<Rest | 'stand', Pose> = { sit: SIT, lick: lick(0), loaf: LOAF, bask: BASK, flop: FLOP, curl: CURL, stand: STAND }
/** 보이는 거리, 움직이는 거리, 고개를 돌리는 거리, 다가오기 시작하는 거리, 만났다고 치는 거리(m) */
const SEEN = 110, ALIVE = 45, LOOK = 7, CALL = 5, MEET = 2.6
const PACE = .62, TWEEN = 5, STEPS = 10, LICKS = 6
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export interface Guest { x: number; z: number; level: number; speed?: number }
export interface Ground { floor: (x: number, z: number, from?: number) => number; blocked: (x: number, z: number, level?: number) => boolean }

/** 고양이의 마음: 쉬고, 핥고, 자리를 옮기고, 가만히 선 사람에게 다가온다. 그림과 무관해 따로 시험한다 */
export class Mind {
  x: number; z: number; y: number; yaw: number
  /** 지금 자세와 바로 앞 자세, 바뀌는 중이면 0~1 */ now: Rest | 'stand'; was: Rest | 'stand'; shift = 1
  /** 걸음의 위상 */ phase = 0; walking = false
  private at = 0; private step = 1; private turnAt = 0; private left: number; private goal: Point | null = null; private leap: { from: Vec; to: Vec; t: number } | null = null; private calm = 0; private visit: 'none' | 'come' | 'stay' = 'none'; private bored = 0; private stuck = 0
  constructor(readonly who: Resident, private readonly ground: Ground, private readonly dice: () => number = Math.random) {
    const h = who.haunts[0]; [this.x, this.z] = h.at; this.y = ground.floor(this.x, this.z) + (h.up ?? 0); this.yaw = h.yaw * Math.PI / 180; this.now = this.was = h.rest[0]; this.left = 12 + dice() * 14
  }
  get haunt() { return this.who.haunts[this.at] }
  get asleep() { return this.now === 'curl' && this.shift === 1 }
  private take(pose: Rest | 'stand') { if (pose === this.now) return; this.was = this.now; this.now = pose; this.shift = 0 }
  /** 눌리거나 불렸을 때: 자던 것은 깬다 */
  rouse() { if (this.asleep) { this.take('loaf'); this.left = 10 } else if (!this.walking && !this.leap && this.now === 'sit') { this.take('flop'); this.left = 6 } }
  private face(to: number, dt: number, rate = 3.4) { const d = turn(this.yaw, to); this.yaw += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(d) }
  /** 한 걸음. 막히면 false */
  private pad(to: Point, dt: number) {
    const dx = to[0] - this.x, dz = to[1] - this.z, d = Math.hypot(dx, dz), off = this.face(Math.atan2(dx, dz), dt), go = Math.min(d, PACE * dt * (off > 1 ? .25 : 1)), x = this.x + dx / (d || 1) * go, z = this.z + dz / (d || 1) * go, y = this.ground.floor(x, z, this.y)
    if (this.ground.blocked(x, z, y) || Math.abs(y - this.y) > .45) return false
    this.x = x; this.z = z; this.y = y; this.phase = (this.phase + go / STRIDE) % 1; this.walking = true; return true
  }
  private next() {
    const n = this.who.haunts.length; if (n < 2) { this.left = 20; return }
    if (this.at + this.step >= n || this.at + this.step < 0) this.step = -this.step; this.at += this.step; this.goal = this.haunt.at; this.turnAt = 0; this.stuck = 0
  }
  private jump(to: Vec) { this.leap = { from: [this.x, this.y, this.z], to, t: 0 }; this.take('stand') }
  advance(dt: number, guest: Guest | null) {
    this.walking = false; this.shift = Math.min(1, this.shift + dt / .55)
    if (this.leap) { const l = this.leap; if (this.shift < 1) return; l.t = Math.min(1, l.t + dt / .5); const t = l.t, arc = Math.sin(t * Math.PI) * .22; this.x = l.from[0] + (l.to[0] - l.from[0]) * t; this.z = l.from[2] + (l.to[2] - l.from[2]) * t; this.y = l.from[1] + (l.to[1] - l.from[1]) * (l.to[1] > l.from[1] ? Math.sin(t * Math.PI / 2) : 1 - Math.cos(t * Math.PI / 2)) + arc; this.face(Math.atan2(l.to[0] - l.from[0], l.to[2] - l.from[2]), dt, 9); if (t === 1) this.leap = null; return }
    const away = guest && Math.abs(guest.level - this.y) < 2 ? Math.hypot(guest.x - this.x, guest.z - this.z) : Infinity, up = !this.goal && this.visit === 'none' ? this.haunt.up ?? 0 : 0
    this.calm = away < CALL && (guest!.speed ?? 0) < .3 ? this.calm + dt : 0; this.bored = Math.max(0, this.bored - dt)
    if (this.visit !== 'none') {
      if (away > CALL + 2 || this.visit === 'stay' && (this.left -= dt) < 0) { this.visit = 'none'; this.bored = 25; this.take('stand'); this.goal = this.haunt.at; this.stuck = 0; return }
      if (this.visit === 'come') { if (this.shift < 1) return; if (away < this.who.shy || !this.pad([guest!.x, guest!.z], dt)) { this.visit = 'stay'; this.left = 14 + this.dice() * 10; this.take('sit') } return }
      this.face(Math.atan2(guest!.x - this.x, guest!.z - this.z), dt, 2); if (away > this.who.shy + 1.4) { this.visit = 'come'; this.take('stand') } return
    }
    if (this.goal) {
      if (this.shift < 1) return
      const { up: high = 0, at } = this.haunt, d = Math.hypot(at[0] - this.x, at[1] - this.z)
      const spring = () => { this.goal = null; this.jump([at[0], this.y + high, at[1]]); this.left = 0 }
      if (high && d < .8) { spring(); return }
      if (d < .05) { this.goal = null; if (!this.haunt.rest.length) this.next(); else this.left = 0; return }
      if (this.pad(at, dt)) return; if (high && d < 1.5) { spring(); return } if ((this.stuck += dt) > 1.5) { this.goal = null; this.step = -this.step; this.next() } return
    }
    if (this.shift < 1) return
    if (this.now === 'stand') { if (this.face(this.haunt.yaw * Math.PI / 180, dt) < .03) { this.take(this.haunt.rest[0]); this.left = 14 + this.dice() * 18; this.turnAt = 1 } return }
    if (this.calm > 1.4 && !up && !this.bored && !this.asleep) { this.visit = 'come'; this.take('stand'); return }
    if (this.asleep && away < 1.8) { this.rouse(); return }
    if ((this.left -= dt) > 0) return
    const { rest } = this.haunt; if (this.turnAt < rest.length) { this.take(rest[this.turnAt++]); this.left = 14 + this.dice() * 18; return }
    if (up) { const a = this.who.haunts[this.at + this.step] ? this.step : -this.step, to = this.who.haunts[this.at + a].at, d = Math.hypot(to[0] - this.x, to[1] - this.z), clear = (r: number): Point => [this.x + (to[0] - this.x) * Math.min(1, r / d), this.z + (to[1] - this.z) * Math.min(1, r / d)], r = [.8, 1, 1.2, 1.4, 1.6].find(r => !this.ground.blocked(...clear(r), this.y - up)) ?? d, [x, z] = clear(r); this.next(); this.jump([x, this.ground.floor(x, z, this.y - up), z]); return }
    this.next(); this.take('stand')
  }
}

interface Cat { mind: Mind; puppet: Puppet | null; group: THREE.Group; clock: number; blink: number; face: Vec; seen: boolean; met: boolean; key: string }
/** 말을 거는 고양이 */
export interface Hello { id: string; say: string; at: THREE.Vector3 }
const SAYS = ['냐아', '냐옹', '애옹', '…', '먀']

export class Cats {
  readonly group = new THREE.Group()
  private readonly cats: Cat[]; private readonly moulds = new Moulds(); private readonly skin = furs(); private readonly wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }); private readonly shade: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private readonly ball = new THREE.Sphere(); private said = 0
  constructor(campus: CampusId, ground: Ground) {
    // 발밑 그늘. 해 그림자는 드문드문 다시 만들어 움직이는 것에는 맞지 않는다
    const n = 20, at = [0, 0, 0], tone = [0, 0, 0, .42], index: number[] = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; at.push(Math.sin(a), 0, Math.cos(a)); tone.push(0, 0, 0, 0); if (i) index.push(0, i, i + 1) }
    const disc = new THREE.BufferGeometry(); disc.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); disc.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); disc.setIndex(index); this.shade = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
    this.cats = RESIDENTS[campus].map((who, i) => { const group = new THREE.Group(), shade = this.shade.clone(); shade.position.y = .012; shade.scale.set(.2, 1, .33); group.add(shade); group.visible = false; this.group.add(group); return { mind: new Mind(who, ground), puppet: null, group, clock: i * 1.7, blink: 2 + i % 3, face: [0, 0, 0], seen: false, met: false, key: '' } })
  }
  /** 보이는 고양이가 움직였으면 moved. 새로 다가간 고양이가 있으면 hello */
  advance(dt: number, eye: THREE.Vector3, view: THREE.Frustum, guest: Guest | null, still: boolean): { moved: boolean; hello: Hello | null } {
    let moved = false, hello: Hello | null = null, baked = false
    for (const cat of this.cats) {
      const { group, mind: m } = cat, far = Math.hypot(eye.x - m.x, eye.y - m.y, eye.z - m.z); if (!still && far < SEEN * 1.5) m.advance(dt, guest)
      group.position.set(m.x, m.y, m.z); group.rotation.y = m.yaw; this.ball.center.set(m.x, m.y + .2, m.z); this.ball.radius = .55
      const was = cat.seen; cat.seen = group.visible = far < SEEN && view.intersectsSphere(this.ball); if (cat.seen !== was) moved = true
      const away = guest && Math.abs(guest.level - m.y) < 2 ? Math.hypot(guest.x - m.x, guest.z - m.z) : Infinity; if (away > LOOK + 2) cat.met = false
      if (!cat.seen) continue
      if (!cat.puppet) { if (baked) continue; baked = true; cat.puppet = new Puppet(this.moulds, COATS[m.who.coat], this.skin, this.wet, POSES[m.now], m.now); group.add(cat.puppet.group); cat.key = ''; moved = true }
      const layers = far < 5 ? LAYERS : far < 12 ? 6 : far < 25 ? 3 : 1; cat.puppet.detail(layers)
      if (away < MEET && !cat.met && !m.asleep) { cat.met = true; hello = this.call(cat) }
      if ((far > ALIVE || still) && cat.key) continue
      moved = true; cat.clock += dt; const t = cat.clock
      let key: string, pose: Pose
      if (m.walking) { const i = Math.floor(m.phase * STEPS) % STEPS; key = `walk${i}`; pose = walking(i / STEPS) }
      else if (m.shift < 1) { const i = Math.min(TWEEN - 1, Math.floor(m.shift * TWEEN)), k = (i + 1) / (TWEEN + 1); key = `${m.was}>${m.now}${i}`; pose = blend(POSES[m.was], POSES[m.now], k * k * (3 - 2 * k)) }
      else if (m.now === 'lick') { const i = Math.floor(t * 9) % LICKS; key = Math.sin(t * .8) > -.55 ? `lick${i}` : 'lick0'; pose = lick(key === 'lick0' ? 0 : i / LICKS) }
      else { key = m.now; pose = POSES[m.now] }
      if (!cat.puppet.has(key)) { if (baked) continue; baked = true } // 한 번에 한 마리만 빚는다
      const awake = !m.asleep, free = m.now !== 'flop' && m.now !== 'curl' && m.now !== 'lick', look = away < LOOK && free && !m.walking, ease = Math.min(1, dt * 6)
      const want: Vec = look ? [Math.max(-1.15, Math.min(1.15, turn(m.yaw, Math.atan2(guest!.x - m.x, guest!.z - m.z)))), -Math.min(.6, Math.max(0, (1.45 - (m.y - guest!.level)) / Math.max(1.6, away) * .75)), Math.sin(t * .9) * .05] : free && !m.walking ? [Math.sin(t * .31) * .5 + Math.sin(t * .83) * .15, pose.face[1] + Math.sin(t * .47) * .06, 0] : [...pose.face]
      cat.face = cat.face.map((v, i) => v + (want[i] - v) * ease) as Vec
      const lazy = awake ? 1 : .15; cat.puppet.pose(pose, cat.face, key, Math.sin(t * (m.walking ? 3 : 1.1)) * .035 * lazy + Math.max(0, Math.sin(t * .43)) ** 8 * Math.sin(t * 7) * .03, m.walking ? 0 : Math.max(0, Math.sin(t * .6)) ** 4 * .03 * lazy); cat.key = key
      cat.puppet.breathe(m.walking ? 1 : 1 + Math.sin(t * (awake ? 2.4 : 1.6)) * (awake ? .008 : .018))
      if ((cat.blink -= dt) < 0) cat.blink = 2.4 + (Math.sin(t * 91) + 1) * 2; cat.puppet.eyes(m.now !== 'curl' && !(m.now === 'flop' && Math.sin(t * .2) > .1) && cat.blink > .14)
    }
    return { moved, hello }
  }
  private call(cat: Cat): Hello { const { who, x, y, z } = cat.mind; return { id: who.id, say: SAYS[this.said++ % SAYS.length], at: new THREE.Vector3(x, y + .52, z) } }
  /** 눌러서 만나기. wall은 앞을 가린 것까지의 거리로, 고양이에 걸렸을 때만 잰다 */
  poke(ray: THREE.Raycaster, wall: () => number): Hello | null {
    let best: Cat | null = null, near = Infinity; const hit = new THREE.Vector3()
    for (const cat of this.cats) { if (!cat.seen) continue; const p = cat.group.position; this.ball.center.set(p.x, p.y + .18, p.z); this.ball.radius = .32; if (ray.ray.intersectSphere(this.ball, hit) && ray.ray.origin.distanceTo(hit) < near) { best = cat; near = ray.ray.origin.distanceTo(hit) } }
    if (!best || near > wall() + .5) return null; best.mind.rouse(); best.met = true; return this.call(best)
  }
  /** 화면에 든 고양이의 가운데 */
  where() { return this.cats.filter(c => c.seen).map(({ mind: m }) => ({ id: m.who.id, doing: m.walking ? 'walk' : m.now, at: new THREE.Vector3(m.x, m.y + .18, m.z) })) }
  dispose() { this.group.removeFromParent(); this.cats.forEach(c => c.puppet?.dispose()); this.skin.dispose(); this.wet.dispose(); this.shade.geometry.dispose(); this.shade.material.dispose() }
}
