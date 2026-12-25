import { describe, expect, it } from 'vitest'
import type { Point } from './campus'
import { EYE, landTime, Walker, type Place3 } from './walker'

const world = (floor: (x: number, z: number) => number): Place3 => ({ floor, roof: () => null, push: (x, z): Point => [x, z] })
const run = (walker: Walker, place: Place3, seconds: number, ahead = 0, speed = 0) => { let top = walker.level; for (let t = 0; t < seconds; t += 1 / 60) { walker.step(1 / 60, 0, ahead, speed, place); top = Math.max(top, walker.level) } return top }
describe('뛰기', () => {
  it('1m쯤 뛰고 제자리에 내려온다', () => {
    const flat = world(() => 10), w = new Walker(false); w.put([0, 0], flat); w.jump(); const top = run(w, flat, 2)
    expect(top).toBeGreaterThan(10.9); expect(top).toBeLessThan(11.3); expect(w.air).toBe(false); expect(w.level).toBe(10); expect(w.eye).toBeCloseTo(10 + EYE, 1)
  })
  it('공중에서 한 번만 더 뛴다', () => {
    const flat = world(() => 0), w = new Walker(true); w.put([0, 0], flat); w.jump(); run(w, flat, .3); expect(w.jump()).toBe(true); expect(w.jump()).toBe(false)
    const top = run(w, flat, 3); expect(top).toBeGreaterThan(1.5); expect(top).toBeLessThan(2.4); expect(w.jump()).toBe(true)
  })
  it('1.6m 담은 걸어서 못 오르고, 두 번 뛰면 오른다. 내려올 때는 떨어진다', () => {
    const ledge = world((_, z) => z < -3 ? 1.6 : 0), w = new Walker(true); w.put([0, 0], ledge); run(w, ledge, 2, 1, 4); expect(w.level).toBe(0); expect(w.z).toBeGreaterThan(-3.1)
    w.jump(); run(w, ledge, .32, 1, 4); w.jump(); run(w, ledge, 1.5, 1, 4); expect(w.level).toBe(1.6); expect(w.z).toBeLessThan(-3)
    w.face(Math.PI, 0); let air = false; for (let i = 0; i < 400; i++) { w.step(1 / 60, 0, 1, 4, ledge); air ||= w.air } expect(air).toBe(true); expect(w.level).toBe(0)
  })
  it('계단을 뛰면서 올라도 단 위에 내린다', () => { // 단은 속이 찬 덩어리라 발보다 .7 넘게 높으면 바닥으로 치지 않는다
    const high = (z: number) => Math.max(0, Math.min(20, Math.floor((-z - 2) / .35) + 1)) * .16, place: Place3 = { ...world(() => 0), floor: (_, z, from = Infinity) => high(z) <= from + .7 ? high(z) : 0 }
    for (const speed of [4.6, 11]) { const w = new Walker(true); w.put([0, 0], place); w.level = 0; for (let t = 0; t < 4; t += 1 / 60) { if (!w.air) w.jump(); w.step(1 / 60, 0, 1, speed, place) } run(w, place, 2); expect(w.level).toBeCloseTo(3.2, 5) }
  })
})
describe('날기', () => {
  it('앞에 건물이 있으면 넘어가고, 끄면 땅에 내린다', () => {
    const tall = { ...world(() => 0), roof: (_: number, z: number) => z < -60 && z > -90 ? 40 : null }, w = new Walker(false); w.put([0, 0], tall); w.soar(); let over = Infinity
    for (let t = 0; t < 5; t += 1 / 60) { w.glide(1 / 60, 0, 1, 0, 30, 20, tall); if (w.z < -60 && w.z > -90) over = Math.min(over, w.level) }
    expect(w.z).toBeLessThan(-90); expect(over).toBeGreaterThan(40); w.settle(w.coast, 0); run(w, tall, 1.15); expect(w.level).toBe(0); expect(w.air).toBe(false)
  })
  const flat = world(() => 0), up = (level: number) => { const w = new Walker(false); w.put([0, 0], flat); w.soar(); w.level = level; return w }, fly = (w: Walker, seconds: number, ahead: number, lift: number) => { for (let t = 0; t < seconds - 1e-6; t += 1 / 60) w.glide(1 / 60, 0, ahead, lift, 30, -1e9, flat) }
  it('어떤 높이에서도 1초 남짓에 덜컥거리지 않고 내려앉는다', () => {
    for (const from of [2, 10, 26, 60, 160]) for (const dt of [1 / 60, 1 / 20]) {
      const w = up(from); fly(w, 1, 1, 0); const h = w.level; w.settle(w.coast, 0); let time = 0, last = w.level, speed = 0; while (w.air && time < 3) { w.step(dt, 0, 1, 4.6, flat); time += dt; speed = (last - w.level) / dt; expect(w.level).toBeGreaterThan(-.01); last = w.level }
      expect(time).toBeLessThan(landTime(h) + .06); expect(time).toBeLessThan(1.2); expect(w.level).toBe(0); expect(speed).toBeLessThan(dt < .02 ? 1 : 8); expect(w.jump()).toBe(true)
    }
  })
  it('위아래는 누르면 바로 움직이고 놓으면 바로 선다. 땅 가까이에서는 천천히', () => {
    const w = up(26); fly(w, .25, 0, 0); let at = w.level; fly(w, .25, 0, 1); expect(w.level - at).toBeGreaterThan(1.2); fly(w, .5, 0, 1); at = w.level; fly(w, 1, 0, 0); expect(w.level - at).toBeLessThan(1.6)
    const low = up(3); fly(low, .3, 0, 0); low.level = 3; fly(low, .3, 0, 0); at = low.level; fly(low, .5, 0, -1); expect(at - low.level).toBeGreaterThan(1); expect(low.level).toBeGreaterThan(0); fly(low, 1.6, 0, -1); expect(low.flying).toBe(false); expect(low.level).toBe(0)
  })
  it('낮게 내려와 날면 다시 떠오르지 않고, 내려다보며 가면 땅 위에서 멈춘다', () => {
    const w = up(26); fly(w, 1.5, 0, -1); const at = w.level; expect(at).toBeLessThan(12); fly(w, 3, 1, 0); expect(Math.abs(w.level - at)).toBeLessThan(1.6)
    const dive = up(30); dive.face(0, -1); fly(dive, 12, 1, 0); expect(dive.flying).toBe(true); expect(dive.level).toBeGreaterThan(1); expect(dive.level).toBeLessThan(4)
    const flatly = up(30); flatly.face(0, -.35); fly(flatly, .5, 0, 0); const level = flatly.level; fly(flatly, 3, 1, 0); expect(Math.abs(flatly.level - level)).toBeLessThan(.5)
  })
})
