import type { Point } from './campus'

export const EYE = 1.68, BODY = .55
/** 걷는 사람이 아는 세상: 발밑 높이와 벽 */
export interface Place3 { floor: (x: number, z: number, from?: number) => number; push: (x: number, z: number, r: number, level: number) => Point }
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** 걷기. 천천히 속도가 붙고, 벽에 닿으면 벽을 따라 미끄러진다. */
export class Walker {
  x = 0; z = 0; level = 0; eye = EYE
  yaw = 0; pitch = 0
  private wantYaw = 0; private wantPitch = 0
  private vx = 0; private vz = 0; private stride = 0
  constructor(private readonly calm: boolean) {}
  put([x, z]: Point, world: Place3) { this.x = x; this.z = z; this.level = world.floor(x, z); this.eye = this.level + EYE; this.vx = this.vz = 0 }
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
    const old = [this.x, this.z, this.eye, this.yaw, this.pitch], ease = 1 - Math.exp(-dt * (tx || tz ? 9 : 13)); this.vx += (tx - this.vx) * ease; this.vz += (tz - this.vz) * ease
    if (!tx && !tz && this.speed < .05) this.vx = this.vz = 0
    if (this.vx || this.vz) {
      const parts = Math.max(1, Math.ceil(this.speed * dt / .4)), x0 = this.x, z0 = this.z
      for (let i = 0; i < parts; i++) { const [x, z] = world.push(this.x + this.vx * dt / parts, this.z + this.vz * dt / parts, BODY, this.level), next = world.floor(x, z, this.level); if (next - this.level > 1.1) break; this.x = x; this.z = z; this.level = next }
      const gone = Math.hypot(this.x - x0, this.z - z0); this.stride += gone; if (gone < this.speed * dt * .15) { this.vx *= .5; this.vz *= .5 }
    }
    const bob = this.calm ? 0 : Math.sin(this.stride * 2.6) * .028 * Math.min(1, this.speed / 4), up = this.level + EYE + bob; this.eye += (up - this.eye) * (1 - Math.exp(-dt * 14)); if (Math.abs(up - this.eye) < .001) this.eye = up
    const look = this.calm ? 1 : 1 - Math.exp(-dt * 24); this.yaw += (this.wantYaw - this.yaw) * look; this.pitch += (this.wantPitch - this.pitch) * look
    if (Math.abs(this.wantYaw - this.yaw) < 1e-5) this.yaw = this.wantYaw; if (Math.abs(this.wantPitch - this.pitch) < 1e-5) this.pitch = this.wantPitch
    return old[0] !== this.x || old[1] !== this.z || old[2] !== this.eye || old[3] !== this.yaw || old[4] !== this.pitch
  }
}
