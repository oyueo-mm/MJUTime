import * as THREE from 'three'

/** 보는 곳(x, z), 거리, 방향과 내려보는 각(라디안) */
export interface View { x: number; z: number; distance: number; heading: number; tilt: number }
export interface Site { box: number[]; at: (x: number, z: number) => number; /** 그 자리의 지붕 높이. 건물이 없으면 null */ roof: (x: number, z: number) => number | null }
export const NEAR = 14, FAR = 1500
const FLAT = Math.PI / 2 - .008, LOW = .09, SLOP = 5, THUMB = 10
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/**
 * 지도 조작. 누른 땅이 손끝을 따라오고, 놓으면 조금 미끄러지다 멈춘다.
 * 마우스: 끌기 이동, 오른쪽(또는 Shift·Ctrl) 끌기 회전, 휠은 가리킨 곳으로 확대.
 * 손가락: 하나 이동, 둘은 벌리면 확대·비틀면 회전·나란히 위아래로 밀면 기울기.
 */
export class Rig {
  enabled = true
  /** 왼쪽 끌기로 할 일 */
  drag: 'pan' | 'turn' = 'pan'
  readonly keys = new Set<string>()
  readonly now: View & { y: number } = { x: 0, z: 0, distance: 400, heading: 0, tilt: .7, y: 0 }
  readonly want: View = { x: 0, z: 0, distance: 400, heading: 0, tilt: .7 }
  private site: Site | null = null
  private lift = 6
  private raise = 0
  private flight: { from: View & { lift: number }; to: View & { lift: number }; at: number; time: number; arc: number } | null = null
  private slide = { x: 0, z: 0 }
  private readonly touches = new Map<number, { x: number; y: number }>()
  private grab: { point: THREE.Vector3 | null; x: number; y: number; moved: number; slop: number; turn: boolean; at: number } | null = null
  private pair: { x: number; y: number; gap: number; angle: number; mode: 'wait' | 'pinch' | 'tilt'; dy: number; dx: number; spread: number; twist: number } | null = null
  private readonly ray = new THREE.Raycaster()
  private readonly abort = new AbortController()

  constructor(private readonly camera: THREE.PerspectiveCamera, private readonly canvas: HTMLElement, private readonly calm: boolean, private readonly onStart: () => void) { this.listen() }
  get flying() { return Boolean(this.flight) }
  setSite(site: Site) { this.site = site }

  /** 화면 위 한 점이 닿는 땅 */
  cast(x: number, y: number) {
    if (!this.site) return null
    const { origin: o, direction: d } = this.aim(x, y), p = o.clone()
    for (let t = 0; t < 3000;) { const gap = p.y - this.site.at(p.x, p.z); if (gap < .15) return p; const step = Math.max(.12, gap * (d.y < -.2 ? .8 : .45)); t += step; p.copy(d).multiplyScalar(t).add(o) }
    return null
  }
  aim(x: number, y: number) {
    const rect = this.canvas.getBoundingClientRect(); this.camera.updateMatrixWorld()
    this.ray.setFromCamera(new THREE.Vector2((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2), this.camera); return this.ray.ray
  }
  /** arc를 주면 가운데에서 그만큼(m) 물러나 솟았다 내려온다. 낮은 자리끼리 옮길 때 건물을 넘는다 */
  fly(to: Partial<View> & { lift?: number }, time = 1100, arc = 0) {
    const goal = { ...this.want, lift: this.lift, ...to }; goal.distance = clamp(goal.distance, to.distance === undefined ? NEAR : Math.min(NEAR, Math.max(4, to.distance)) /* 고양이처럼 작은 것은 코앞까지 */, FAR); goal.tilt = clamp(goal.tilt, LOW, FLAT); this.slide = { x: 0, z: 0 }
    if (!time || this.calm) { this.flight = null; this.lift = goal.lift; Object.assign(this.want, { x: goal.x, z: goal.z, distance: goal.distance, heading: goal.heading, tilt: goal.tilt }); Object.assign(this.now, this.want); if (this.site) this.now.y = this.site.at(goal.x, goal.z) + this.lift; this.place(1); return }
    this.flight = { from: { ...this.now, lift: this.lift }, to: goal, at: 0, time: time / 1000, arc }
  }
  /** 화면 가운데 또는 가리킨 곳으로 확대 */
  zoom(factor: number, x?: number, y?: number, smooth = false) {
    const next = clamp(this.want.distance * factor, NEAR, FAR), k = next / this.want.distance, c = x === undefined ? null : this.cast(x, y!), at = { x: c ? c.x + (this.want.x - c.x) * k : this.want.x, z: c ? c.z + (this.want.z - c.z) * k : this.want.z }
    if (smooth) this.fly({ ...at, distance: next }, 380); else { this.stop(); Object.assign(this.want, at, { distance: next }); this.bound() }
  }
  /** 천천히 도는 화면에 쓴다 */
  /** 화면이 느려도 이 시간(ms) 안에는 다 가게 한다 */
  hurry(ms: number) { const flight = this.flight; setTimeout(() => { if (flight && this.flight === flight) flight.at = flight.time }, ms) }
  spin(by: number) { if (!this.flight) { this.want.heading += by; this.now.heading += by } }
  private stop() { if (this.flight) { this.flight = null; const { x, z, distance, heading, tilt } = this.now; Object.assign(this.want, { x, z, distance, heading, tilt }) } }
  private begin() { this.stop(); this.slide = { x: 0, z: 0 }; this.onStart() }
  private bound() { if (!this.site) return; const [x0, z0, x1, z1] = this.site.box; this.want.x = clamp(this.want.x, x0 + 40, x1 - 40); this.want.z = clamp(this.want.z, z0 + 40, z1 - 40) }

  private listen() {
    const { canvas } = this, signal = this.abort.signal, on = (name: string, run: (event: PointerEvent) => void) => canvas.addEventListener(name, run as EventListener, { signal })
    on('contextmenu', event => event.preventDefault())
    on('pointerdown', event => {
      if (!this.enabled) return
      this.touches.set(event.pointerId, { x: event.clientX, y: event.clientY }); canvas.setPointerCapture(event.pointerId); this.begin()
      if (this.touches.size === 2) { this.grab = null; const s = this.span(); this.pair = { ...s, mode: 'wait', dx: 0, dy: 0, spread: 1, twist: 0 } }
      else if (this.touches.size === 1) { const turning = event.button > 0 || event.shiftKey || event.ctrlKey || event.metaKey || this.drag === 'turn' && event.pointerType === 'mouse'; this.grab = { point: turning ? null : this.cast(event.clientX, event.clientY), x: event.clientX, y: event.clientY, moved: 0, slop: event.pointerType === 'touch' ? THUMB : SLOP, turn: turning, at: event.timeStamp }; canvas.style.cursor = turning ? 'move' : 'grabbing' }
      else this.pair = null
    })
    on('pointermove', event => {
      const old = this.touches.get(event.pointerId); if (!old || !this.enabled) return
      const dx = event.clientX - old.x, dy = event.clientY - old.y; old.x = event.clientX; old.y = event.clientY
      if (this.pair) { this.pinch(); return }
      const g = this.grab; if (!g) return
      const before = g.moved; g.moved += Math.abs(dx) + Math.abs(dy); if (g.moved < g.slop) return
      if (g.turn) { this.turnBy(before < g.slop ? 0 : dx, before < g.slop ? 0 : dy); return }
      const px = event.clientX - g.x, py = event.clientY - g.y, x = this.now.x, z = this.now.z; g.x = event.clientX; g.y = event.clientY; this.pan(g.point, px, py, event.clientX, event.clientY)
      const dt = Math.max(4, event.timeStamp - g.at) / 1000, k = Math.min(1, dt * 14); g.at = event.timeStamp; this.slide.x += ((this.now.x - x) / dt - this.slide.x) * k; this.slide.z += ((this.now.z - z) / dt - this.slide.z) * k
    })
    const up = (event: PointerEvent) => {
      if (!this.touches.delete(event.pointerId)) return
      const g = this.grab, still = g && !g.turn && g.moved < g.slop; if (!g || g.turn || still || event.timeStamp - g.at > 70 || this.calm) this.slide = { x: 0, z: 0 }
      if (event.pointerType === 'touch') { // 손가락으로 두 번 누르기. dblclick이 안 오는 휴대폰이 있어 직접 센다
        const was = this.tapped; this.tapped = still && event.type === 'pointerup' ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null
        if (was && this.tapped && this.tapped.at - was.at < 320 && Math.hypot(this.tapped.x - was.x, this.tapped.y - was.y) < 32) { this.tapped = null; this.doubled = event.timeStamp; const { clientX, clientY } = event; setTimeout(() => { if (this.enabled) this.zoom(.42, clientX, clientY, true) }) }
      }
      this.pair = null; this.grab = null; canvas.style.cursor = ''
      const [left] = this.touches.values(); if (left) this.grab = { point: this.cast(left.x, left.y), x: left.x, y: left.y, moved: THUMB, slop: SLOP, turn: false, at: event.timeStamp } // 한 손가락만 떼면 이어서 이동
    }
    on('pointerup', up); on('pointercancel', up)
    canvas.addEventListener('wheel', event => {
      if (!this.enabled) return; event.preventDefault(); this.onStart()
      const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? 400 : 1; this.zoom(Math.exp(clamp(event.deltaY * unit * (event.ctrlKey ? .011 : .0017), -.5, .5)), event.clientX, event.clientY)
    }, { signal, passive: false })
    canvas.addEventListener('dblclick', event => { if (this.enabled && event.timeStamp - this.doubled > 700) this.zoom(.42, event.clientX, event.clientY, true) }, { signal })
  }
  private tapped: { x: number; y: number; at: number } | null = null; private doubled = -1e9
  private turnBy(dx: number, dy: number) { this.want.heading -= dx * .0052; this.want.tilt = clamp(this.want.tilt + dy * .0042, LOW, FLAT) }
  /** 잡은 땅을 손끝에 붙인다. 멀리 지평선 쪽을 잡으면 화면 비율로 움직인다. */
  private pan(point: THREE.Vector3 | null, px: number, py: number, x: number, y: number) {
    const reach = this.now.distance; let mx = 0, mz = 0
    const ray = this.aim(x, y), t = point ? (point.y - ray.origin.y) / ray.direction.y : -1
    if (point && t > 0 && t < reach * 2.6 && point.distanceTo(ray.origin) < reach * 2.6) { mx = point.x - (ray.origin.x + ray.direction.x * t); mz = point.z - (ray.origin.z + ray.direction.z * t) }
    else { const unit = 2 * Math.tan(this.camera.fov * Math.PI / 360) * reach / this.canvas.clientHeight, side = -px * unit, ahead = py * unit / Math.max(.4, Math.sin(this.now.tilt)), s = Math.sin(this.now.heading), c = Math.cos(this.now.heading); mx = side * c - ahead * s; mz = -side * s - ahead * c }
    this.want.x = this.now.x + mx; this.want.z = this.now.z + mz; this.bound(); this.now.x = this.want.x; this.now.z = this.want.z; this.place(1); this.pulled = true
  }
  /** 손으로 끌어 바로 옮긴 뒤 아직 안 그렸다. 없으면 끄는 동안 화면이 멈춰 보인다 */
  private pulled = false
  private span() { const [a, b] = [...this.touches.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(b.x - a.x, b.y - a.y) || 1, angle: Math.atan2(b.y - a.y, b.x - a.x) } }
  private pinch() {
    const p = this.pair!, s = this.span(), dx = s.x - p.x, dy = s.y - p.y, k = s.gap / p.gap, twist = turn(p.angle, s.angle)
    p.dx += dx; p.dy += dy; p.spread *= k; p.twist += twist
    if (p.mode === 'wait') {
      const open = Math.abs(Math.log(p.spread)) * 160, around = Math.abs(p.twist) * 90
      if (Math.abs(p.dy) > 12 && Math.abs(p.dy) > Math.abs(p.dx) * 1.6 && open < 10 && around < 10) p.mode = 'tilt'
      else if (open > 10 || around > 9 || Math.abs(p.dx) > 14 || Math.abs(p.dy) > 26) p.mode = 'pinch'
    }
    if (p.mode === 'tilt') this.want.tilt = clamp(this.want.tilt - dy * .0062, LOW, FLAT)
    if (p.mode === 'pinch') {
      const c = this.cast(s.x, s.y); this.pan(this.cast(p.x, p.y), dx, dy, s.x, s.y)
      const next = clamp(this.now.distance / k, NEAR, FAR), r = next / this.now.distance, cos = Math.cos(twist), sin = Math.sin(twist)
      if (c) { const vx = (this.now.x - c.x) * r, vz = (this.now.z - c.z) * r; this.want.x = c.x + vx * cos + vz * sin; this.want.z = c.z - vx * sin + vz * cos; this.bound() }
      this.want.distance = next; this.want.heading = this.now.heading + twist; this.want.tilt = this.now.tilt; Object.assign(this.now, this.want); this.place(1)
    }
    Object.assign(p, s)
  }

  /** 한 화면만큼 움직인다. 바뀐 게 있으면 true */
  update(dt: number) {
    const { now, want, keys } = this, old = { ...now }, has = (...codes: string[]) => codes.some(code => keys.has(code)) ? 1 : 0
    if (this.enabled && keys.size) {
      const side = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'), ahead = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), spin = has('KeyE') - has('KeyQ'), zoom = has('Minus', 'NumpadSubtract', 'KeyF') - has('Equal', 'NumpadAdd', 'KeyR'), tilt = has('PageUp') - has('PageDown')
      if (side || ahead || spin || zoom || tilt) {
        this.stop(); const step = want.distance * (has('ShiftLeft', 'ShiftRight') ? 1.6 : .75) * dt / Math.max(1, Math.hypot(side, ahead)), s = Math.sin(want.heading), c = Math.cos(want.heading)
        want.x += (side * c - ahead * s) * step; want.z += (-side * s - ahead * c) * step; want.heading += spin * dt * 1.5; want.tilt = clamp(want.tilt + tilt * dt, LOW, FLAT); want.distance = clamp(want.distance * Math.exp(zoom * dt * 1.5), NEAR, FAR); this.bound()
      }
    }
    if (this.flight) {
      const { from, to, time, arc } = this.flight, t = Math.min(1, (this.flight.at += dt) / time), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
      want.x = from.x + (to.x - from.x) * e; want.z = from.z + (to.z - from.z) * e; want.heading = from.heading + turn(from.heading, to.heading) * e; want.tilt = from.tilt + (to.tilt - from.tilt) * e; this.lift = from.lift + (to.lift - from.lift) * e
      want.distance = from.distance * (to.distance / from.distance) ** e
      if (arc) { const s = Math.sin(Math.PI * t) ** 1.2; want.distance += arc * s; want.tilt += (Math.max(want.tilt, .85) - want.tilt) * s }
      Object.assign(now, want); if (t === 1) this.flight = null
    } else {
      if (!this.touches.size && Math.hypot(this.slide.x, this.slide.z) > want.distance * .004) { want.x += this.slide.x * dt; want.z += this.slide.z * dt; const d = Math.exp(-dt * 4.5); this.slide.x *= d; this.slide.z *= d; this.bound() }
      const k = this.calm ? 1 : 1 - Math.exp(-dt * 15); for (const key of ['x', 'z', 'distance', 'heading', 'tilt'] as const) { now[key] += (want[key] - now[key]) * k; if (Math.abs(want[key] - now[key]) < (key === 'heading' || key === 'tilt' ? 1e-5 : 1e-3)) now[key] = want[key] }
    }
    const raised = this.raise, { pulled } = this; this.pulled = false; this.place(this.calm ? 1 : 1 - Math.exp(-dt * 9))
    return pulled || raised !== this.raise || (Object.keys(old) as (keyof typeof old)[]).some(key => old[key] !== now[key])
  }
  /** 카메라를 놓는다. 땅과 지붕 속으로 들어가지 않게 들어 올린다. */
  private place(k: number) {
    const { now, camera, site } = this; if (!site) return
    const level = site.at(now.x, now.z) + this.lift; now.y += (level - now.y) * k; if (Math.abs(level - now.y) < .002) now.y = level
    const c = Math.cos(now.tilt) * now.distance, x = now.x + Math.sin(now.heading) * c, z = now.z + Math.cos(now.heading) * c, y = now.y + Math.sin(now.tilt) * now.distance
    const roof = site.roof(x, z), need = Math.max(0, Math.max(site.at(x, z) + 2.2, roof === null ? -1e9 : roof + 3) - y); this.raise += (need - this.raise) * k; if (Math.abs(need - this.raise) < .002) this.raise = need
    camera.position.set(x, y + this.raise, z); camera.rotation.set(-Math.atan2(y + this.raise - now.y, Math.max(.001, c)), now.heading, 0, 'YXZ')
  }
  dispose() { this.abort.abort() }
}
