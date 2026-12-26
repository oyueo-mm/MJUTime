import * as THREE from 'three'
import type { CampusId, Point } from './campus'
import { BASK, blend, CURL, FLOP, lick, LOAF, SIT, STAND, STRETCH, STRIDE, walking, type Pose, type Vec } from './cat'
import { COATS, type CoatId } from './coat'
import { dormFront } from './dorm'
import { furs, LAYERS, Moulds, Puppet } from './fur'

/** 캠퍼스에 사는 진짜 고양이들. 털빛은 coat.ts, 몸은 cat.ts와 fur.ts */
export type Rest = 'sit' | 'lick' | 'loaf' | 'bask' | 'flop' | 'curl'
/** 머무는 곳. yaw는 보는 쪽(도, 0 남쪽, 90 동쪽), up은 올라앉은 상자나 탁자의 바닥 위 높이, rest가 비면 지나가기만 한다 */
export interface Haunt { at: Point; yaw: number; rest: Rest[]; up?: number }
/** 친해지면 보여 주는 것. 고양이마다 하나씩 */
export type Trick = 'flop' | 'blink' | 'groom' | 'bump' | 'follow' | 'stretch' | 'nap' | 'weave'
/** 만지는 곳. 귀와 이마, 턱, 몸 */
export type Touch = 'ear' | 'chin' | 'body'
/** haunts는 이웃끼리 곧장 걸어갈 수 있는 차례. shy: 사람에게 다가와 멈추는 거리(m), where: 찾는 귀띔, look: 털, likes: 좋아하는 곳(성격과 장기는 지음) */
export interface Resident { id: string; name: string; coat: CoatId; shy: number; where: string; look: string; likes: Touch; trick: Trick; haunts: Haunt[]; /** 차양과 큰 나무 밑에 산다. 지도에서도 걸어갈 수 있는 쪽에서 낮게 본다 */ roofed?: boolean }
export const RESIDENTS: Record<CampusId, Resident[]> = {
  human: [
    // 사진에 나온 곳: 편의점 앞 나무 마루, 마루 앞 돌바닥, 배달 선반 위, 난간 옆 탁자 위
    { id: 'dding', name: '띵냥이', coat: 'dding', shy: 1.35, where: '인문 생활관 편의점 앞', look: '통통한 삼색이', likes: 'ear', trick: 'flop', roofed: true, haunts: [
      { at: dormFront(.1, 2.4), yaw: 70, rest: ['bask', 'lick', 'curl'] },
      { at: dormFront(2.75, 1.5), yaw: 120, rest: ['flop', 'sit'] },
      { at: dormFront(4.5, 1.5), yaw: 100, rest: [] },
      { at: dormFront(5.7, .44), yaw: 80, up: 1.03, rest: ['loaf', 'curl'] },
      { at: dormFront(5.6, 2.9), yaw: 100, rest: [] },
      { at: [-297.65, 232.2], yaw: 140, up: .76, rest: ['flop', 'loaf'] },
    ] },
  ],
  nature: [
    // 디자인조형센터 문 앞과 앞마당, 세워 둔 차 옆
    { id: 'hongcha', name: '홍차', coat: 'hongcha', shy: 1.6, where: '디자인조형센터 문 앞', look: '밀크티 빛', likes: 'chin', trick: 'blink', haunts: [
      { at: [-88, 109.2], yaw: 60, rest: ['loaf', 'curl'] },
      { at: [-84.4, 107.2], yaw: 120, rest: ['bask', 'lick'] },
      { at: [-82, 112.5], yaw: 200, rest: ['sit', 'loaf'] },
    ] },
    // 어림: 디자인조형센터 남쪽 풀밭
    { id: 'godeung', name: '고등어', coat: 'godeung', shy: 1.8, where: '디자인조형센터 풀밭', look: '까만 줄무늬', likes: 'ear', trick: 'groom', haunts: [
      { at: [-95.5, 117], yaw: 100, rest: ['loaf', 'curl'] },
      { at: [-92.5, 115.5], yaw: 60, rest: ['sit', 'lick'] },
      { at: [-97, 121.5], yaw: 140, rest: ['bask', 'loaf'] },
    ] },
    // 건축관 앞 솔숲 가
    { id: 'hodong', name: '호동이', coat: 'hodong', shy: 1.3, where: '건축관 앞 솔숲', look: '얼굴 큰 치즈', likes: 'body', trick: 'bump', haunts: [
      { at: [-136.5, 146.2], yaw: 210, rest: ['sit', 'lick'] },
      { at: [-135.4, 149.6], yaw: 250, rest: ['flop', 'loaf'] },
      { at: [-133.4, 152.6], yaw: 220, rest: ['bask', 'curl'] },
    ] },
    // 제4공학관 문 옆과 계단참 앞
    { id: 'tomok', name: '토목냥이', coat: 'tomok', shy: 1.1, where: '제4공학관 문 옆', look: '긴 노란 털', likes: 'chin', trick: 'follow', haunts: [
      { at: [-263, 274], yaw: 60, rest: ['sit', 'flop'] },
      { at: [-260.5, 277], yaw: 100, rest: ['bask', 'lick'] },
      { at: [-259.2, 280.6], yaw: 80, rest: ['loaf', 'curl'] },
    ] },
    { id: 'tomok2', name: '토목냥이', coat: 'tomok2', shy: 1.5, where: '제4공학관 앞길', look: '흰 털에 노란 얼룩', likes: 'body', trick: 'stretch', haunts: [
      { at: [-257.5, 266], yaw: 80, rest: ['loaf', 'curl'] },
      { at: [-255.5, 270.5], yaw: 100, rest: ['sit', 'lick'] },
      { at: [-257, 274.5], yaw: 60, rest: ['bask', 'loaf'] },
    ] },
    // 명진당 앞 탁자 사이
    { id: 'cheese', name: '명진당 치즈', coat: 'cheese', shy: 1.3, where: '명진당 앞 탁자 사이', look: '진한 줄무늬 치즈', likes: 'ear', trick: 'nap', haunts: [
      { at: [111.3, -46.2], yaw: 230, rest: ['curl', 'loaf'] },
      { at: [109.2, -42.4], yaw: 250, rest: ['bask', 'lick'] },
      { at: [108.4, -40.2], yaw: 200, rest: ['sit', 'flop'] },
    ] },
    // 제3생활관 복지동 문 앞
    { id: 'kkam', name: '깜냥이', coat: 'kkam', shy: 1.6, where: '복지동 문 앞', look: '가슴에 흰 반달', likes: 'chin', trick: 'weave', haunts: [
      { at: [-336.2, -235.6], yaw: 20, rest: ['sit', 'loaf'] },
      { at: [-331.5, -234.9], yaw: 330, rest: ['bask', 'lick'] },
      { at: [-329.5, -224], yaw: 10, rest: ['curl', 'loaf'] },
    ] },
  ],
}
export const ALL = [...RESIDENTS.human, ...RESIDENTS.nature]
type Look = Rest | 'stand' | 'stretch'
const POSES: Record<Look, Pose> = { stretch: STRETCH, sit: SIT, lick: lick(0), loaf: LOAF, bask: BASK, flop: FLOP, curl: CURL, stand: STAND }
/** 보이는 거리, 움직이는 거리, 고개를 돌리는 거리, 다가오기 시작하는 거리, 만났다고 치는 거리(m) */
const SEEN = 110, ALIVE = 45, LOOK = 7, CALL = 5, MEET = 2.6
/** 친구를 알아보고 달려오는 거리, 손이 닿는 거리, 쓰다듬을 때 다가앉는 거리, 아직 못 만난 고양이의 소리가 들리는 거리, 집에서 따라 나서는 거리(m) */
const GREET = 10, REACH = 2.9, CLOSE = .95, HEAR = 22, ROAM = 14
/** 볼일이 있을 때는 종종걸음 */
const TROT = 2.4
const PACE = .62, TWEEN = 5, STEPS = 10, LICKS = 6
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export interface Guest { x: number; z: number; level: number; speed?: number }
export interface Ground { floor: (x: number, z: number, from?: number) => number; blocked: (x: number, z: number, level?: number) => boolean }

/** 고양이의 마음: 쉬고, 핥고, 자리를 옮기고, 가만히 선 사람에게 다가온다. 그림과 무관해 따로 시험한다 */
export class Mind {
  x: number; z: number; y: number; yaw: number
  /** 지금 자세와 바로 앞 자세, 바뀌는 중이면 0~1 */ now: Look; was: Look; shift = 1
  /** 걸음의 위상 */ phase = 0; walking = false
  private at = 0; private step = 1; private turnAt = 0; private left: number; private goal: Point | null = null; private leap: { from: Vec; to: Vec; t: number } | null = null; private calm = 0; private visit: 'none' | 'come' | 'stay' = 'none'; private bored = 0; private stuck = 0; private lost = 0
  /** 친구. 멀리서도 알아보고 달려온다 */ friend = false
  /** 쓰다듬는 사람 곁에 머무는 중 */ held = false
  /** 하고 있는 장기 */ trick: Trick | null = null
  private script: ({ pose: Look; time: number } | { to: Point })[] = []; private following = 0
  constructor(readonly who: Resident, private readonly ground: Ground, private readonly dice: () => number = Math.random) {
    const h = who.haunts[0]; [this.x, this.z] = h.at; this.y = ground.floor(this.x, this.z) + (h.up ?? 0); this.yaw = h.yaw * Math.PI / 180; this.now = this.was = h.rest[0]; this.left = 12 + dice() * 14
  }
  get haunt() { return this.who.haunts[this.at] }
  get asleep() { return this.now === 'curl' && this.shift === 1 }
  private take(pose: Look) { if (pose === this.now) return; this.was = this.now; this.now = pose; this.shift = 0 }
  /** 눌리거나 불렸을 때: 자던 것은 깬다 */
  rouse() { if (this.asleep) { this.take('loaf'); this.left = 10 } else if (!this.walking && !this.leap && this.now === 'sit') { this.take('flop'); this.left = 6 } }
  /** 상자나 탁자 위에 있는지 */
  private get perched() { return !this.goal && this.visit === 'none' && Boolean(this.haunt.up) }
  /** 부르면 온다 */
  summon() { if (this.asleep) { this.rouse(); return } if (this.leap || this.perched || this.visit !== 'none') return; this.bored = 0; this.goal = null; this.visit = 'come'; if (this.now !== 'stand') this.take('stand') }
  /** 쓰다듬기 시작과 끝. 가까이 누워 있으면 그대로, 아니면 다가앉는다 */
  hold(on: boolean, away = 0) {
    if (on === this.held) return; this.held = on; this.script = []; this.trick = null; this.left = 8; this.following = 0; if (!on) return
    if (this.asleep) this.take('loaf'); if (this.leap || this.perched) return
    this.goal = null; this.visit = away < 1.6 && this.now !== 'stand' && this.now !== 'stretch' ? 'stay' : 'come'; if (this.visit === 'come' && this.now !== 'stand') this.take('stand')
  }
  /** 다 친해졌을 때 저마다의 장기 */
  perform(guest: Guest) {
    const { trick } = this.who, d = Math.hypot(this.x - guest.x, this.z - guest.z) || 1, ux = (this.x - guest.x) / d, uz = (this.z - guest.z) / d, at = (out: number, side: number) => ({ to: [guest.x + ux * out - uz * side, guest.z + uz * out + ux * side] as Point }), hold = (pose: Look, time: number) => ({ pose, time })
    const all = { flop: [hold('flop', 5)], blink: [hold('sit', 4.5)], groom: [hold('lick', 4.5)], bump: [at(.58, 0), hold('stand', 2.4), at(.85, 0), hold('sit', .5)], follow: [hold('stand', 1), hold('sit', 1)], stretch: [hold('stretch', 2.4), hold('sit', 1)], nap: [hold('curl', 6)], weave: [at(.75, .6), at(.7, -.6), at(.85, .5), at(.9, 0), hold('sit', 1)] }[trick]
    this.trick = trick; this.script = this.perched || this.leap ? all.filter(step => 'pose' in step) : all; if (trick === 'follow') this.following = 45
  }
  private act(dt: number) {
    const step = this.script[0]; if (this.shift < 1) return
    if ('to' in step) { if (this.now !== 'stand') this.take('stand'); else if (Math.hypot(step.to[0] - this.x, step.to[1] - this.z) < .07 || !this.pad(step.to, dt)) this.script.shift() }
    else if (this.now !== step.pose) this.take(step.pose); else if ((step.time -= dt) < 0) this.script.shift()
    if (!this.script.length) this.trick = null
  }
  private face(to: number, dt: number, rate = 3.4) { const d = turn(this.yaw, to); this.yaw += Math.max(-rate * dt, Math.min(rate * dt, d)); return Math.abs(d) }
  /** 한 걸음. 막히면 false */
  private pad(to: Point, dt: number, haste = 1) {
    const dx = to[0] - this.x, dz = to[1] - this.z, d = Math.hypot(dx, dz), off = this.face(Math.atan2(dx, dz), dt), go = Math.min(d, PACE * haste * dt * (off > 1 ? .25 : 1)), x = this.x + dx / (d || 1) * go, z = this.z + dz / (d || 1) * go, y = this.ground.floor(x, z, this.y)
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
    const away = guest && Math.abs(guest.level - this.y) < 2 ? Math.hypot(guest.x - this.x, guest.z - this.z) : Infinity, up = this.perched ? this.haunt.up! : 0
    this.calm = away < CALL && (guest!.speed ?? 0) < .3 ? this.calm + dt : 0; this.bored = Math.max(0, this.bored - dt)
    if (this.script.length && guest) { this.act(dt); return }
    if (this.held && up) return // 탁자 위에서는 앉은 자리에서
    if (this.visit !== 'none') {
      const { at } = this.haunt, near = this.held ? CLOSE : this.who.shy, far = this.following > 0 ? 12 : this.friend ? GREET + 1 : CALL + 2; this.following = Math.max(0, this.following - dt)
      if (!this.held && (away > far || Math.hypot(at[0] - this.x, at[1] - this.z) > ROAM || this.visit === 'stay' && !this.following && (this.left -= dt) < 0)) { this.following = 0; this.visit = 'none'; this.bored = 25; this.take('stand'); this.goal = this.haunt.at; this.stuck = 0; this.lost = 0; return }
      if (this.visit === 'come') { if (this.shift < 1) return; if (away < near || !this.pad([guest!.x, guest!.z], dt, this.following || away > 3 ? TROT : 1)) { this.visit = 'stay'; this.left = 14 + this.dice() * 10; this.take('sit') } return }
      if (this.now === 'sit') this.face(Math.atan2(guest!.x - this.x, guest!.z - this.z), dt, 2); if (away > near + 1.4) { this.visit = 'come'; this.take('stand') } return
    }
    if (this.goal) {
      if (this.shift < 1) return
      const { up: high = 0, at } = this.haunt, d = Math.hypot(at[0] - this.x, at[1] - this.z)
      const spring = () => { this.goal = null; this.jump([at[0], this.y + high, at[1]]); this.left = 0 }
      if (high && d < .8) { spring(); return }
      if (d < .05) { this.goal = null; if (!this.haunt.rest.length) this.next(); else this.left = 0; return }
      if (this.pad(at, dt)) return; if (high && d < 1.5) { spring(); return } if ((this.stuck += dt) > 1.5) { if (++this.lost > 3 && away > 12) { [this.x, this.z] = this.who.haunts[0].at; this.y = this.ground.floor(this.x, this.z) + (this.who.haunts[0].up ?? 0); this.at = 0; this.lost = 0; this.goal = null; this.left = 0; return } /* 따라다니다 길을 잃으면 안 보는 사이 집에 가 있는다 */ this.goal = null; this.step = -this.step; this.next() } return
    }
    if (this.shift < 1) return
    if (this.now === 'stand') { if (this.face(this.haunt.yaw * Math.PI / 180, dt) < .03) { this.take(this.haunt.rest[0]); this.left = 14 + this.dice() * 18; this.turnAt = 1 } return }
    if ((this.calm > 1.4 || this.friend && away < GREET && away > this.who.shy + 1) && !up && !this.bored && !this.asleep) { this.visit = 'come'; this.take('stand'); return }
    if (this.asleep && away < 1.8) { this.rouse(); return }
    if ((this.left -= dt) > 0) return
    const { rest } = this.haunt; if (this.turnAt < rest.length) { this.take(rest[this.turnAt++]); this.left = 14 + this.dice() * 18; return }
    if (up) { const a = this.who.haunts[this.at + this.step] ? this.step : -this.step, to = this.who.haunts[this.at + a].at, d = Math.hypot(to[0] - this.x, to[1] - this.z), clear = (r: number): Point => [this.x + (to[0] - this.x) * Math.min(1, r / d), this.z + (to[1] - this.z) * Math.min(1, r / d)], r = [.8, 1, 1.2, 1.4, 1.6].find(r => !this.ground.blocked(...clear(r), this.y - up)) ?? d, [x, z] = clear(r); this.next(); this.jump([x, this.ground.floor(x, z, this.y - up), z]); return }
    this.next(); this.take('stand')
  }
}

interface Cat { mind: Mind; puppet: Puppet | null; group: THREE.Group; clock: number; blink: number; face: Vec; seen: boolean; met: boolean; key: string; /** 사람을 만난 적이 있다 */ known: boolean }
/** 쓰다듬는 중의 일. love 0~1, joy는 좋아하는 곳을 만졌을 때 */
export interface Stroke { id: string; love: number; joy: boolean; done: boolean; at: THREE.Vector3 }
/** 말을 거는 고양이 */
export interface Hello { id: string; say: string; at: THREE.Vector3 }
const CRIES: Record<Trick, string> = { flop: '발라당', blink: '깜빡… 깜빡', groom: '할짝할짝', bump: '머리 콩!', follow: '졸졸졸', stretch: '쭈우욱', nap: '쿨쿨', weave: '스윽 스윽' }
const SAYS = ['냐아', '냐옹', '애옹', '…', '먀']

export class Cats {
  readonly group = new THREE.Group()
  private readonly cats: Cat[]; private readonly moulds = new Moulds(); private readonly skin = furs(); private readonly wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }); private readonly shade: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private readonly ball = new THREE.Sphere(); private said = 0; private pal: Cat | null = null; private love = 0; private rub = 0; private readonly hand = new THREE.Vector3(); private heard = 0
  constructor(campus: CampusId, ground: Ground) {
    // 발밑 그늘. 해 그림자는 드문드문 다시 만들어 움직이는 것에는 맞지 않는다
    const n = 20, at = [0, 0, 0], tone = [0, 0, 0, .42], index: number[] = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; at.push(Math.sin(a), 0, Math.cos(a)); tone.push(0, 0, 0, 0); if (i) index.push(0, i, i + 1) }
    const disc = new THREE.BufferGeometry(); disc.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); disc.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); disc.setIndex(index); this.shade = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
    this.cats = RESIDENTS[campus].map((who, i) => { const group = new THREE.Group(), shade = this.shade.clone(); shade.position.y = .012; shade.scale.set(.2, 1, .33); group.add(shade); group.visible = false; this.group.add(group); return { mind: new Mind(who, ground), puppet: null, group, clock: i * 1.7, blink: 2 + i % 3, face: [0, 0, 0], seen: false, met: false, key: '', known: false } })
  }
  /** 보이는 고양이가 움직였으면 moved. 새로 다가간 고양이가 있으면 hello */
  advance(dt: number, eye: THREE.Vector3, view: THREE.Frustum, guest: Guest | null, still: boolean): { moved: boolean; hello: Hello | null; /** 멀리서 들리는 소리 */ call: Hello | null; /** 손이 닿는 고양이 */ near: string | null } {
    let call: Hello | null = null, near: string | null = null, reach = REACH; this.rub = Math.max(0, this.rub - dt); this.heard -= dt; let moved = false, hello: Hello | null = null, baked = false
    for (const cat of this.cats) {
      const { group, mind: m } = cat, far = Math.hypot(eye.x - m.x, eye.y - m.y, eye.z - m.z); const mine = cat === this.pal, hush = still && !mine; if (!hush && far < SEEN * 1.5) m.advance(dt, guest)
      group.position.set(m.x, m.y, m.z); group.rotation.y = m.yaw; this.ball.center.set(m.x, m.y + .2, m.z); this.ball.radius = .55
      const was = cat.seen; cat.seen = group.visible = far < SEEN && view.intersectsSphere(this.ball); if (cat.seen !== was) moved = true
      const away = guest && Math.abs(guest.level - m.y) < 2 ? Math.hypot(guest.x - m.x, guest.z - m.z) : Infinity; if (away > LOOK + 2) cat.met = false; if (away < reach) { reach = away; near = m.who.id }
      if (away < HEAR && away > LOOK && !cat.known && this.heard < 0) { cat.known = true; this.heard = 8; call = this.call(cat) }
      if (!cat.seen) continue
      if (!cat.puppet) { if (baked) continue; baked = true; cat.puppet = new Puppet(this.moulds, COATS[m.who.coat], this.skin, this.wet, POSES[m.now], m.now); group.add(cat.puppet.group); cat.key = ''; moved = true }
      const layers = far < 5 ? LAYERS : far < 12 ? 6 : far < 25 ? 3 : 1; cat.puppet.detail(layers)
      if (away < MEET && !cat.met && !m.asleep) { cat.met = cat.known = true; hello = this.call(cat) }
      if ((far > ALIVE || hush) && cat.key) continue
      moved = true; cat.clock += dt; const t = cat.clock
      let key: string, pose: Pose
      if (m.walking) { const i = Math.floor(m.phase * STEPS) % STEPS; key = `walk${i}`; pose = walking(i / STEPS) }
      else if (m.shift < 1) { const i = Math.min(TWEEN - 1, Math.floor(m.shift * TWEEN)), k = (i + 1) / (TWEEN + 1); key = `${m.was}>${m.now}${i}`; pose = blend(POSES[m.was], POSES[m.now], k * k * (3 - 2 * k)) }
      else if (m.now === 'lick') { const i = Math.floor(t * 9) % LICKS; key = Math.sin(t * .8) > -.55 ? `lick${i}` : 'lick0'; pose = lick(key === 'lick0' ? 0 : i / LICKS) }
      else { key = m.now; pose = POSES[m.now] }
      if (!cat.puppet.has(key)) { if (baked) continue; baked = true } // 한 번에 한 마리만 빚는다
      const petted = mine && this.rub > 0, awake = !m.asleep, free = m.now !== 'flop' && m.now !== 'curl' && m.now !== 'lick', look = away < LOOK && free && !m.walking, ease = Math.min(1, dt * 6)
      const want: Vec = mine && m.trick === 'bump' && !m.walking && m.now === 'stand' ? [0, .5 + Math.sin(t * 5) * .16, Math.sin(t * 2.5) * .22] : petted && free ? [Math.max(-.7, Math.min(.7, turn(m.yaw, Math.atan2(eye.x - m.x, eye.z - m.z)) * .5 + this.hand.x * 3)), -.3 + Math.sin(t * 3.2) * .07, Math.max(-.32, Math.min(.32, -this.hand.x * 3.2)) + Math.sin(t * 2.6) * .06] : look ? [Math.max(-1.15, Math.min(1.15, turn(m.yaw, Math.atan2(guest!.x - m.x, guest!.z - m.z)))), -Math.min(.6, Math.max(0, mine ? Math.atan2(eye.y - m.y - .32, away) * .85 : (1.45 - (m.y - guest!.level)) / Math.max(1.6, away) * .75)), Math.sin(t * .9) * .05] : free && !m.walking ? [Math.sin(t * .31) * .5 + Math.sin(t * .83) * .15, pose.face[1] + Math.sin(t * .47) * .06, 0] : [...pose.face]
      cat.face = cat.face.map((v, i) => v + (want[i] - v) * ease) as Vec
      const lazy = awake ? petted ? 2 : 1 : .15; cat.puppet.pose(pose, cat.face, key, Math.sin(t * (m.walking ? 3 : 1.1)) * .035 * lazy + Math.max(0, Math.sin(t * .43)) ** 8 * Math.sin(t * 7) * .03, m.walking ? 0 : Math.max(0, Math.sin(t * .6)) ** 4 * .03 * lazy); cat.key = key
      cat.puppet.group.rotation.z += ((petted ? Math.max(-.07, Math.min(.07, -this.hand.x * .8)) : 0) - cat.puppet.group.rotation.z) * ease
      cat.puppet.breathe(m.walking ? 1 : 1 + Math.sin(t * (awake ? 2.4 : 1.6)) * (awake ? .008 : .018))
      if ((cat.blink -= dt) < 0) cat.blink = 2.4 + (Math.sin(t * 91) + 1) * 2; cat.puppet.eyes(m.now !== 'curl' && !(m.now === 'flop' && Math.sin(t * .2) > .1) && !(petted && (this.love > .25 || this.pal!.mind.friend)) && !(mine && (m.trick === 'bump' && !m.walking || m.trick === 'blink' && t % 1.9 > .95)) && cat.blink > .14)
    }
    return { moved, hello, call, near }
  }
  private call(cat: Cat): Hello { const { who, x, y, z } = cat.mind; return { id: who.id, say: SAYS[this.said++ % SAYS.length], at: new THREE.Vector3(x, y + .52, z) } }
  /** 눌러서 만나기. wall은 앞을 가린 것까지의 거리로, 고양이에 걸렸을 때만 잰다 */
  poke(ray: THREE.Raycaster, wall: () => number, guest: Guest | null): Hello & { near: boolean } | null {
    let best: Cat | null = null, first = Infinity; const hit = new THREE.Vector3()
    for (const cat of this.cats) { if (!cat.seen) continue; const p = cat.group.position; this.ball.center.set(p.x, p.y + .18, p.z); this.ball.radius = .32; if (ray.ray.intersectSphere(this.ball, hit) && ray.ray.origin.distanceTo(hit) < first) { best = cat; first = ray.ray.origin.distanceTo(hit) } }
    if (!best || first > wall() + .5) return null; best.met = best.known = true; const { mind: m } = best, near = guest !== null && Math.abs(guest.level - m.y) < 2 && Math.hypot(guest.x - m.x, guest.z - m.z) < REACH; if (guest && !near) m.summon(); else if (!near) m.rouse(); return { ...this.call(best), near }
  }
  /** 이미 만난 고양이와 친구들 */
  know(met: Set<string>, friends: Set<string>) { for (const cat of this.cats) { cat.known ||= met.has(cat.mind.who.id); cat.mind.friend = friends.has(cat.mind.who.id) } }
  /** 쓰다듬기 시작. 손이 안 닿으면 false */
  hold(id: string | null, guest?: Guest) {
    this.pal?.mind.hold(false); this.pal = null; this.love = this.rub = 0; const cat = id && guest ? this.cats.find(one => one.mind.who.id === id) : null; if (!cat) return false
    const { mind: m } = cat, away = Math.hypot(guest!.x - m.x, guest!.z - m.z); if (away > REACH + .3) return false; this.pal = cat; cat.met = cat.known = true; m.hold(true, away); return true
  }
  /** 쓰다듬는 고양이의 얼굴 높이 자리와 발밑 높이 */
  get face() { const m = this.pal?.mind; return m ? { at: new THREE.Vector3(m.x, m.y + (m.now === 'sit' || m.now === 'stand' || m.now === 'lick' ? .27 : .15), m.z), foot: m.y } : null }
  /** 손이 고양이를 스쳤다. ray가 없으면 이마를 쓰다듬는다. amount는 화면의 짧은 쪽으로 잰 손의 길이 */
  stroke(ray: THREE.Ray | null, amount: number, guest: Guest): Stroke | null {
    const cat = this.pal; if (!cat?.puppet) return null; const { mind: m, group } = cat, { neck } = cat.puppet, mid = this.ball.center.set(m.x, m.y + .17, m.z); let touch: Touch = 'ear'
    if (ray) {
      const head = neck.getWorldPosition(new THREE.Vector3()), on = ray.distanceToPoint(head) < .13; if (!on && ray.distanceToPoint(mid) > .34) return null
      ray.closestPointToPoint(on ? head : mid, this.hand); touch = !on ? 'body' : this.hand.y > head.y ? 'ear' : 'chin'; group.updateMatrixWorld(); group.worldToLocal(this.hand)
    } else this.hand.set(Math.sin(cat.clock * 5) * .05, .4, .1)
    this.rub = .45; const joy = touch === m.who.likes, at = new THREE.Vector3(m.x, m.y + .44, m.z); if (m.trick) return { id: m.who.id, love: 1, joy, done: false, at }
    this.love = Math.min(1, this.love + Math.min(.08, amount) * (joy ? .55 : .36)); const done = this.love === 1; if (done) { m.friend = true; m.perform(guest); this.love = 0 }
    return { id: m.who.id, love: done ? 1 : this.love, joy, done, at }
  }
  /** 친해진 고양이가 장기를 보이며 하는 말 */
  thank(): Hello | null { if (!this.pal) return null; const { who, x, y, z } = this.pal.mind; return { id: who.id, say: CRIES[who.trick], at: new THREE.Vector3(x, y + .52, z) } }
  get busy() { return Boolean(this.pal?.mind.trick) }
  /** 지도에서 찾아가 볼 자리 */
  find(id: string) { const m = this.cats.find(cat => cat.mind.who.id === id)?.mind; return m ? { x: m.x, y: m.y, z: m.z, yaw: m.yaw, roofed: m.who.roofed, up: m.who.haunts.find(h => h.up && Math.hypot(h.at[0] - m.x, h.at[1] - m.z) < .5)?.up ?? 0 } : null }
  /** 화면에 든 고양이의 가운데 */
  where() { return this.cats.filter(c => c.seen).map(({ mind: m }) => ({ id: m.who.id, doing: m.walking ? 'walk' : m.now, at: new THREE.Vector3(m.x, m.y + .18, m.z) })) }
  dispose() { this.group.removeFromParent(); this.cats.forEach(c => c.puppet?.dispose()); this.skin.dispose(); this.wet.dispose(); this.shade.geometry.dispose(); this.shade.material.dispose() }
}
