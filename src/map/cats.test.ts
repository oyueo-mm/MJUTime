import { expect, test } from 'vitest'
import { bodyOf, FLOP, SIT, STAND, STRETCH, walking } from './cat'
import { Mind, RESIDENTS, type Resident } from './cats'

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const who: Resident = { id: 'a', name: '가', coat: 'dding', shy: 1.2, where: '', look: '', likes: 'ear', trick: 'weave', haunts: [{ at: [0, 0], yaw: 0, rest: ['loaf', 'curl'] }, { at: [4, 0], yaw: 90, rest: ['sit'] }, { at: [6, 0], yaw: 0, up: .8, rest: ['loaf'] }] }
const flat = { floor: () => 0, blocked: (x: number, z: number) => Math.hypot(x - 6, z) < .5 }

test('고양이는 자리를 옮겨 다니며 쉬고 상자에도 오르내린다', () => {
  const m = new Mind(who, flat, dice(5)), seen = new Set<number>(); let x = m.x, y = m.y, top = 0, dive = 0
  for (let i = 0; i < 30 * 600; i++) { m.advance(1 / 30, null); expect(Math.hypot(m.x - x)).toBeLessThan(.12); dive = Math.max(dive, Math.abs(m.y - y)); x = m.x; y = m.y; top = Math.max(top, y); if (m.now !== 'stand' && m.shift === 1) seen.add(Math.round(m.x)) }
  expect([...seen].sort()).toEqual([0, 4, 6]); expect(top).toBeGreaterThan(.75); expect(dive).toBeLessThan(.15)
})
test('가만히 선 사람에게 다가와 앉고, 떠나면 제자리로 간다', () => {
  const m = new Mind(who, flat, dice(3)), guest = { x: 0, z: 3.5, level: 0, speed: 0 }; for (let i = 0; i < 30 * 12; i++) m.advance(1 / 30, guest)
  expect(m.now).toBe('sit'); expect(Math.hypot(m.x, m.z - 3.5)).toBeLessThan(1.3); for (let i = 0; i < 30 * 10; i++) m.advance(1 / 30, null); expect(Math.hypot(m.x, m.z)).toBeLessThan(.2)
})
test('쓰다듬는 동안 바짝 다가앉고, 저마다의 장기를 마치면 돌아간다', () => {
  for (const trick of ['flop', 'blink', 'groom', 'bump', 'follow', 'stretch', 'nap', 'weave'] as const) {
    const m = new Mind({ ...who, trick }, flat, dice(4)), guest = { x: 0, z: 2.4, level: 0, speed: 0 }, run = (s: number, g: typeof guest | null) => { for (let i = 0; i < 30 * s; i++) m.advance(1 / 30, g) }
    m.hold(true, 2.4); run(8, guest); expect(m.now).toBe('sit'); expect(Math.hypot(m.x, m.z - 2.4)).toBeLessThan(1); m.perform(guest); expect(m.trick).toBe(trick); run(16, guest); expect(m.trick).toBe(null); expect(Math.hypot(m.x, m.z - 2.4)).toBeLessThan(1.3)
    m.hold(false); run(30, null); expect(Math.min(...who.haunts.map(h => Math.hypot(m.x - h.at[0], m.z - h.at[1])))).toBeLessThan(1.7)
  }
})
test('탁자 위에서 쓰다듬어도 떨어지거나 더 높이 뛰지 않는다', () => {
  const m = new Mind({ ...who, haunts: [who.haunts[2], who.haunts[1]] }, flat, dice(4)), guest = { x: 7, z: 0, level: 0, speed: 0 }; m.hold(true, 1); for (let i = 0; i < 300; i++) m.advance(1 / 30, guest); m.perform(guest); for (let i = 0; i < 300; i++) m.advance(1 / 30, guest); expect(m.y).toBeCloseTo(.8)
  m.hold(false); let top = 0; for (let i = 0; i < 30 * 90; i++) { m.advance(1 / 30, null); top = Math.max(top, m.y) } expect(top).toBeLessThan(1.1)
})
test('친구는 멀리서도 알아보고 온다', () => {
  const m = new Mind(who, flat, dice(3)), guest = { x: 0, z: 8, level: 0, speed: 0 }; m.friend = true; for (let i = 0; i < 30 * 12; i++) m.advance(1 / 30, guest); expect(Math.hypot(m.x, m.z - 8)).toBeLessThan(1.4)
})
test('자세가 바뀌어도 무늬는 몸의 같은 곳에 붙는다', () => {
  for (const pose of [STAND, SIT, FLOP, STRETCH, walking(.4)]) { const rest = bodyOf(pose, 1, .012).getAttribute('rest'); for (let i = 0; i < rest.count; i++) { expect(Math.abs(rest.getX(i))).toBeLessThan(.16); expect(rest.getY(i)).toBeGreaterThan(-.03); expect(rest.getY(i)).toBeLessThan(.4); expect(Math.abs(rest.getZ(i))).toBeLessThan(.32) } }
})
test('사는 고양이마다 이름이 다르고 쉴 곳이 있다', () => { for (const all of Object.values(RESIDENTS)) { expect(new Set(all.map(c => c.id)).size).toBe(all.length); for (const c of all) expect(c.haunts[0].rest.length).toBeGreaterThan(0) } })
