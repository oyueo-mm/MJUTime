import type { Point } from './campus'

export const EYE = 1.68, BODY = .55
const FALL = 15, HOP = 5.6, AGAIN = 5 // 한 번 뛰면 1m쯤, 공중에서 한 번 더
/** 걷는 사람이 아는 세상: 발밑 높이와 벽 */
export interface Place3 { floor: (x: number, z: number, from?: number) => number; push: (x: number, z: number, r: number, level: number) => Point; roof: (x: number, z: number) => number | null }
const HIGH = 18, LEAST = 2 // 높이 날 때 땅에서 떨어지는 만큼, 내려다보며 갈 때 멈추는 높이
/** 땅에서 up만큼 떠 있을 때의 빠르기 배율 */
export const flyPace = (up: number) => .4 + .6 * Math.min(1, Math.max(0, up) / 25) + .5 * Math.min(1, Math.max(0, up - 40) / 100)
/** 내려앉는 데 걸리는 시간. 낮으면 0.5초, 아무리 높아도 1.1초 */
export const landTime = (drop: number) => .45 + .65 * (1 - Math.exp(-Math.max(0, drop) / 25))
/** 빠르기 v로 가다 time초에 b에 멎는 길의 t(0~1) 자리. 끝에서 덜컥하지 않는다 */
export const swoop = (a: number, b: number, v: number, t: number, time: number) => a + (b - a) * t ** 3 * (10 - 15 * t + 6 * t * t) + v * time * (t - 6 * t ** 3 + 8 * t ** 4 - 3 * t ** 5)
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** 걷기. 천천히 속도가 붙고, 벽에 닿으면 벽을 따라 미끄러진다. */
export class Walker {
  x = 0; z = 0; level = 0; eye = EYE
  yaw = 0; pitch = 0
  private wantYaw = 0; private wantPitch = 0
  private vx = 0; private vz = 0; private stride = 0
  private vy = 0; private hops = 0; private dip = 0; private dipping = 0
  air = false
  flying = false
  /** 내려앉는 중 */
  landing: { from: number[]; to: number[]; push: number[]; at: number; time: number } | null = null
  /** 날 때 땅에서 떨어져 있을 높이 */
  private keep = HIGH
  constructor(private readonly calm: boolean) {}
  put([x, z]: Point, world: Place3, level?: number) { this.x = x; this.z = z; this.level = world.floor(x, z, level); this.eye = this.level + EYE; this.vx = this.vz = this.vy = this.dip = this.dipping = this.hops = 0; this.air = this.flying = false; this.landing = null }
  /** 뛰어오르기. 공중에서 한 번 더 된다. */
  jump() { if (this.landing || this.hops > 1 || this.air && !this.hops && this.vy < -4) return false; this.vy = this.hops ? AGAIN : HOP; this.hops++; this.air = true; return true }
  /** 날아오른다 */
  soar() { this.flying = this.air = true; this.landing = null; this.vy = 9; this.hops = 2; this.keep = HIGH; if (this.wantPitch > -.16) this.wantPitch = -.16 }
  /** 날기를 끄고 1초 안팎에 at으로 내려앉는다. 가던 빠르기에서 이어져 부드럽게 멎는다 */
  settle(at: Point, level: number) {
    this.flying = false; this.air = true; this.hops = 2
    this.landing = { from: [this.x, this.level, this.z], to: [at[0], level, at[1]], push: [this.vx, this.vy, this.vz], at: 0, time: this.calm ? 0 : landTime(this.level - level) }
  }
  /** 내려앉을 때 가던 쪽으로 미끄러질 자리 */
  get coast(): Point { return [this.x + this.vx * .3, this.z + this.vz * .3] }
  private touchDown(dt: number) {
    const l = this.landing!, t = l.time ? Math.min(1, (l.at += dt) / l.time) : 1, [x, y, z] = [0, 1, 2].map(i => swoop(l.from[i], l.to[i], l.push[i], t, l.time)); this.x = x; this.z = z; this.level = y
    if (t === 1) { this.landing = null; this.vx = this.vz = this.vy = this.dip = this.dipping = this.hops = 0; this.air = false }
    this.eye = this.level + EYE; this.turnHead(dt); return true
  }
  /**
   * 날아서 움직인다. lift는 오르내리기 -1~1. 앞으로 갈 때 많이 올려다보거나 내려다보면 그쪽으로도 간다.
   * 낮을수록 천천히, 높을수록 빠르게. 높이 날 때만 앞의 건물과 언덕을 알아서 넘고, 스스로 낮게 내려왔으면 그 높이를 지킨다.
   */
  glide(dt: number, side: number, ahead: number, lift: number, speed: number, high: number, world: Place3) {
    const old = [this.x, this.z, this.eye, this.yaw, this.pitch], length = Math.hypot(side, ahead), pace = flyPace(this.level - world.floor(this.x, this.z, this.level)), k = (length > 1 ? 1 / length : 1) * speed * pace, sin = Math.sin(this.wantYaw), cos = Math.cos(this.wantYaw), ease = 1 - Math.exp(-dt * 6)
    this.vx += ((side * cos - ahead * sin) * k - this.vx) * ease; this.vz += ((-side * sin - ahead * cos) * k - this.vz) * ease; if (!length && this.speed < .05) this.vx = this.vz = 0
    const parts = Math.max(1, Math.ceil(this.speed * dt / .4)); for (let i = 0; i < parts; i++) [this.x, this.z] = world.push(this.x + this.vx * dt / parts, this.z + this.vz * dt / parts, BODY, this.level)
    const under = world.floor(this.x, this.z, this.level), up = this.level - under, tilt = lift ? 0 : ahead * k * (Math.max(0, Math.sin(this.wantPitch) - .2) + Math.min(0, Math.sin(this.wantPitch) + .42))
    const climb = (7 + Math.min(1, up / 60) * 17) * (speed > 40 ? 1.5 : 1)
    let rise = lift > 0 ? lift * climb : lift < 0 ? Math.max(lift * climb, -up * 3 - 1.2) : tilt < 0 ? Math.max(tilt, Math.min(0, (LEAST - up) * 2)) : tilt || (high > this.level ? Math.min(30, (high - this.level) * 3) : 0)
    if (lift || tilt) this.keep = Math.max(LEAST, Math.min(HIGH, up))
    if (lift >= 0 && this.speed > 1) {
      const top = (t: number) => { const x = this.x + this.vx * t, z = this.z + this.vz * t; return Math.max(world.floor(x, z, this.level + 6) + this.keep, this.keep > 10 ? (world.roof(x, z) ?? -1e9) + 3 : -1e9) }, need = Math.max(...[0, .25, .5, .8, 1.1].map(top))
      if (this.level < need) rise = Math.max(rise, Math.min(34, (need - this.level) * 5))
    }
    this.vy += (rise - this.vy) * (1 - Math.exp(-dt * (rise ? 10 : 15))); if (!rise && Math.abs(this.vy) < .03) this.vy = 0
    this.level = Math.min(Math.max(under, this.level + this.vy * dt), world.floor(this.x, this.z) + 160)
    const down = lift < 0 && this.level <= under + .05; if (down) { this.flying = false; this.level = under; this.land() }
    this.eye = this.level + EYE; this.turnHead(dt); return { down, moved: old[0] !== this.x || old[1] !== this.z || Math.abs(old[2] - this.eye) > .0005 || old[3] !== this.yaw || old[4] !== this.pitch }
  }
  /** 하던 동작을 멈추고 선다 */
  land() { if (this.air) { this.dipping = -Math.min(2.4, Math.max(0, -this.vy) * .16); this.air = false } this.vy = this.hops = 0 }
  face(yaw: number, pitch: number) { this.yaw = this.wantYaw = yaw; this.pitch = this.wantPitch = pitch }
  look(dYaw: number, dPitch: number) { this.wantYaw += dYaw; this.wantPitch = Math.max(-1.35, Math.min(1.35, this.wantPitch + dPitch)) }
  /** 갈 쪽으로 부드럽게 고개를 돌린다 */
  toward(x: number, z: number, dt: number) { this.wantYaw += turn(this.wantYaw, Math.atan2(-(x - this.x), -(z - this.z))) * Math.min(1, dt * 2.4); this.wantPitch += (.02 - this.wantPitch) * Math.min(1, dt * .8) }
  halt() { this.vx = this.vz = 0 }
  get motion() { return [this.vx, this.vy, this.vz] }
  get speed() { return Math.hypot(this.vx, this.vz) }
  /** side·ahead는 -1~1, 바뀐 게 있으면 true */
  step(dt: number, side: number, ahead: number, speed: number, world: Place3) {
    const length = Math.hypot(side, ahead), k = length > 1 ? 1 / length : 1, sin = Math.sin(this.wantYaw), cos = Math.cos(this.wantYaw)
    return this.move(dt, (side * cos - ahead * sin) * k * speed, (-side * sin - ahead * cos) * k * speed, world)
  }
  /** 정한 속도로 민다. 길 따라가기에도 쓴다. */
  move(dt: number, tx: number, tz: number, world: Place3) {
    if (this.landing) return this.touchDown(dt)
    const old = [this.x, this.z, this.eye, this.yaw, this.pitch], ease = 1 - Math.exp(-dt * (this.air ? 3 : tx || tz ? 9 : 13)); this.vx += (tx - this.vx) * ease; this.vz += (tz - this.vz) * ease
    if (!tx && !tz && this.speed < .05) this.vx = this.vz = 0
    if (this.vx || this.vz) {
      const parts = Math.max(1, Math.ceil(this.speed * dt / .4)), x0 = this.x, z0 = this.z
      for (let i = 0; i < parts; i++) { const [x, z] = world.push(this.x + this.vx * dt / parts, this.z + this.vz * dt / parts, BODY, this.level), next = world.floor(x, z, this.level); if (next - this.level > 1.1) break; this.x = x; this.z = z; if (this.air && next > this.level) { this.level = next; if (this.vy <= 0) this.land() } if (this.level - next > .75) this.air = true; if (!this.air) this.level = next }
      const gone = Math.hypot(this.x - x0, this.z - z0); this.stride += gone; if (gone < this.speed * dt * .15) { this.vx *= .5; this.vz *= .5 }
    }
    if (this.air) {
      const under = world.floor(this.x, this.z, this.level - .69); this.vy = Math.max(-40, this.vy - FALL * dt); this.level += this.vy * dt // 떨어지기 전 높이에서 본 바닥. 얇은 단도 지나치지 않는다
      if (this.vy <= 0 && this.level <= under) { this.level = under; this.land() }
    }
    if (this.dip || this.dipping) { this.dipping += (-this.dip * 190 - this.dipping * 19) * dt; this.dip += this.dipping * dt; if (Math.abs(this.dip) < .002 && Math.abs(this.dipping) < .02) this.dip = this.dipping = 0 }
    const run = Math.min(1, this.speed / 9), bob = this.calm || this.air ? 0 : Math.sin(this.stride * (2.6 - run * .9)) * (.026 + run * .034) * Math.min(1, this.speed / 4), up = this.level + EYE + bob + (this.calm ? 0 : this.dip); this.eye += (up - this.eye) * (1 - Math.exp(-dt * (this.air ? 60 : 16))); if (Math.abs(up - this.eye) < .001) this.eye = up
    this.turnHead(dt)
    return old[0] !== this.x || old[1] !== this.z || old[2] !== this.eye || old[3] !== this.yaw || old[4] !== this.pitch
  }
  private turnHead(dt: number) {
    const look = this.calm ? 1 : 1 - Math.exp(-dt * 24); this.yaw += (this.wantYaw - this.yaw) * look; this.pitch += (this.wantPitch - this.pitch) * look
    if (Math.abs(this.wantYaw - this.yaw) < 1e-5) this.yaw = this.wantYaw; if (Math.abs(this.wantPitch - this.pitch) < 1e-5) this.pitch = this.wantPitch
  }
}
