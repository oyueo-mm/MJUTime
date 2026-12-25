import { expect, test } from 'vitest'
import { bodyOf, FLOP, SIT, STAND, walking } from './cat'
import { Mind, RESIDENTS, type Resident } from './cats'

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const who: Resident = { id: 'a', name: '가', coat: 'dding', shy: 1.2, haunts: [{ at: [0, 0], yaw: 0, rest: ['loaf', 'curl'] }, { at: [4, 0], yaw: 90, rest: ['sit'] }, { at: [6, 0], yaw: 0, up: .8, rest: ['loaf'] }] }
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
test('자세가 바뀌어도 무늬는 몸의 같은 곳에 붙는다', () => {
  for (const pose of [STAND, SIT, FLOP, walking(.4)]) { const rest = bodyOf(pose, 1, .012).getAttribute('rest'); for (let i = 0; i < rest.count; i++) { expect(Math.abs(rest.getX(i))).toBeLessThan(.16); expect(rest.getY(i)).toBeGreaterThan(-.03); expect(rest.getY(i)).toBeLessThan(.4); expect(Math.abs(rest.getZ(i))).toBeLessThan(.32) } }
})
test('사는 고양이마다 이름이 다르고 쉴 곳이 있다', () => { for (const all of Object.values(RESIDENTS)) { expect(new Set(all.map(c => c.id)).size).toBe(all.length); for (const c of all) expect(c.haunts[0].rest.length).toBeGreaterThan(0) } })
