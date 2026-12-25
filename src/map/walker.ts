import type { Point } from './campus'

export const EYE = 1.68, BODY = .55
const FALL = 15, HOP = 5.6, AGAIN = 5 // 한 번 뛰면 1m쯤, 공중에서 한 번 더
/** 걷는 사람이 아는 세상: 발밑 높이와 벽 */
export interface Place3 { floor: (x: number, z: number, from?: number) => number; push: (x: number, z: number, r: number, level: number) => Point; roof: (x: number, z: number) => number | null }
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** 걷기. 천천히 속도가 붙고, 벽에 닿으면 벽을 따라 미끄러진다. */
export class Walker {
  x = 0; z = 0; level = 0; eye = EYE
  yaw = 0; pitch = 0
  private wantYaw = 0; private wantPitch = 0
  private vx = 0; private vz = 0; private stride = 0
  private vy = 0; private hops = 0; private dip = 0; private dipping = 0
  air = false
  /** 날기. 끄면 그 자리에서 내려온다. */
  flying = false
  constructor(private readonly calm: boolean) {}
  put([x, z]: Point, world: Place3, level?: number) { this.x = x; this.z = z; this.level = world.floor(x, z, level); this.eye = this.level + EYE; this.vx = this.vz = this.vy = this.dip = this.dipping = this.hops = 0; this.air = this.flying = false }
  /** 뛰어오르기. 공중에서 한 번 더 된다. */
  jump() { if (this.hops > 1 || this.air && !this.hops && this.vy < -4) return false; this.vy = this.hops ? AGAIN : HOP; this.hops++; this.air = true; return true }
  soar(on: boolean) { this.flying = on; this.air = true; this.vy = on ? 9 : 0; this.hops = 2; if (on && this.wantPitch > -.16) this.wantPitch = -.16 }
  /** 날아서 움직인다. 앞에 건물이나 언덕, 숲이 있으면 알아서 넘어간다. lift는 오르내리기 -1~1 */
  glide(dt: number, side: number, ahead: number, lift: number, speed: number, high: number, world: Place3) {
    const old = [this.x, this.z, this.eye, this.yaw, this.pitch], length = Math.hypot(side, ahead), k = (length > 1 ? 1 / length : 1) * speed, sin = Math.sin(this.wantYaw), cos = Math.cos(this.wantYaw), ease = 1 - Math.exp(-dt * 4)
    this.vx += ((side * cos - ahead * sin) * k - this.vx) * ease; this.vz += ((-side * sin - ahead * cos) * k - this.vz) * ease; if (!length && this.speed < .05) this.vx = this.vz = 0
    const parts = Math.max(1, Math.ceil(this.speed * dt / .4)); for (let i = 0; i < parts; i++) [this.x, this.z] = world.push(this.x + this.vx * dt / parts, this.z + this.vz * dt / parts, BODY, this.level)
    const top = (t: number) => { const x = this.x + this.vx * t, z = this.z + this.vz * t; return Math.max(world.floor(x, z) + (lift < 0 ? 3 : 18), (world.roof(x, z) ?? -1e9) + 3) }, under = world.floor(this.x, this.z, this.level)
    const need = this.speed > 1 ? Math.max(...[0, .25, .5, .8, 1.1].map(top)) : -1e9, rise = this.level < need ? Math.min(34, (need - this.level) * 4 + 4) : high > this.level && !lift ? Math.min(14, (high - this.level) * 2) : lift * 16
    this.vy += (rise - this.vy) * (1 - Math.exp(-dt * 7)); this.level = Math.min(Math.max(under, this.level + this.vy * dt), world.floor(this.x, this.z) + 160)
    const down = lift < 0 && this.level <= under + .05; if (down) { this.flying = false; this.land() }
    this.eye = this.level + EYE; this.turnHead(dt); return { down, moved: old[0] !== this.x || old[1] !== this.z || Math.abs(old[2] - this.eye) > .0005 || old[3] !== this.yaw || old[4] !== this.pitch }
  }
  /** 하던 동작을 멈추고 선다 */
  land() { if (this.air) { this.dipping = -Math.min(2.4, Math.max(0, -this.vy) * .16); this.air = false } this.vy = this.hops = 0 }
  face(yaw: number, pitch: number) { this.yaw = this.wantYaw = yaw; this.pitch = this.wantPitch = pitch }
  look(dYaw: number, dPitch: number) { this.wantYaw += dYaw; this.wantPitch = Math.max(-1.35, Math.min(1.35, this.wantPitch + dPitch)) }
  /** 갈 쪽으로 부드럽게 고개를 돌린다 */
  toward(x: number, z: number, dt: number) { this.wantYaw += turn(this.wantYaw, Math.atan2(-(x - this.x), -(z - this.z))) * Math.min(1, dt * 2.4); this.wantPitch += (.02 - this.wantPitch) * Math.min(1, dt * .8) }
  get speed() { return Math.hypot(this.vx, this.vz) }
  /** side·ahead는 -1~1, 바뀐 게 있으면 true */
  step(dt: number, side: number, ahead: number, speed: number, world: Place3) {
    const length = Math.hypot(side, ahead), k = length > 1 ? 1 / length : 1, sin = Math.sin(this.wantYaw), cos = Math.cos(this.wantYaw)
    return this.move(dt, (side * cos - ahead * sin) * k * speed, (-side * sin - ahead * cos) * k * speed, world)
  }
  /** 정한 속도로 민다. 길 따라가기에도 쓴다. */
  move(dt: number, tx: number, tz: number, world: Place3) {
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
