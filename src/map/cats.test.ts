import { expect, test } from 'vitest'
import { shape } from './cat'
import { NOOKS } from './cats'
import { School, type Pool } from './koi'

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pool: Pool = { x0: 0, x1: 4.4, z0: 0, z1: 2.7, y: 0 }

test('잉어는 연못을 벗어나지 않고 돌아다닌다', () => {
  const school = new School(pool, 10, dice(7)), from = school.fish.map(f => [f.x, f.z]), gone = from.map(() => 0)
  for (let i = 0; i < 60 * 30; i++) { school.step(1 / 30, null); school.fish.forEach((f, k) => { expect(f.x > 0 && f.x < 4.4 && f.z > 0 && f.z < 2.7).toBe(true); gone[k] = Math.max(gone[k], Math.hypot(f.x - from[k][0], f.z - from[k][1])) }) }
  expect(Math.min(...gone)).toBeGreaterThan(.6)
})
test('물가에 사람이 서면 모여들고, 멀면 오지 않는다', () => {
  const mean = (guest: { x: number; z: number }) => { const school = new School(pool, 10, dice(3)); for (let i = 0; i < 30 * 30; i++) school.step(1 / 30, guest); return school.fish.reduce((sum, f) => sum + f.x, 0) / 10 }
  expect(mean({ x: 4.4, z: 3.2 })).toBeGreaterThan(2.9); expect(mean({ x: 0, z: 3.2 })).toBeLessThan(1.5); expect(mean({ x: 40, z: 1 })).toBeLessThan(2.9)
})
test('띵냥이 이름은 겹치지 않고, 모든 차림이 빈 데 없이 빚어진다', () => {
  const all = [...NOOKS.human, ...NOOKS.nature]; expect(new Set(all.map(n => n.id)).size).toBe(all.length)
  for (const { pose, dress, say } of all) { expect(say.length).toBeGreaterThan(0); const s = shape(pose, dress); for (const g of [s.body, s.head, s.eyes, s.tail, ...s.arm ? [s.arm] : []]) { expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true); expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true); g.dispose() } }
})
