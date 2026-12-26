import { expect, test } from 'vitest'
import { Swarm, type Flock, type Land } from './birds'
import type { Stand } from './ways'

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const plants: Stand[] = [[12, 12], [-9, 14], [30, 5]].map(([x, z]) => ({ x, z, y: .15, s: 1, h: 1, kind: 0 }))
/** 가운데에 높이 9m 건물이 선 평평한 땅 */
const inside = (x: number, z: number) => x > 12 && x < 18 && z > -30 && z < 8
const land: Land = { floor: () => 0, blocked: (x, z) => inside(x, z), roof: (x, z) => inside(x, z) ? 9 : null, plants }
const flock = (kind: Flock['kind']): Flock => ({ kind, count: 6, yards: [[0, 0, 7], [32, -4, 7]] })

test('사람이 다가가면 모두 날아올라 멀어지고, 건물을 뚫지 않는다', () => {
  for (const kind of ['pigeon', 'magpie'] as const) {
    const s = new Swarm(flock(kind), land, dice(5)), b = s.birds[0], guest = { x: b.x + .5, z: b.z, level: 0, speed: 1.4 }; const flew = new Set<number>()
    for (let i = 0; i < 30 * 12; i++) { s.step(1 / 30, guest); s.birds.forEach((q, k) => { if (q.doing === 'fly') flew.add(k); expect(inside(q.x, q.z) && q.y < 9).toBe(false) }) }
    expect(flew.size).toBe(6); s.birds.forEach(q => { if (q.doing !== 'fly' && q.y < 1) expect(Math.hypot(q.x - guest.x, q.z - guest.z)).toBeGreaterThan(3) })
  }
})
test('아무도 없으면 땅에서 걷고 쪼며, 자리를 벗어나지 않는다', () => {
  const s = new Swarm(flock('pigeon'), land, dice(9)); let pecks = 0, walked = 0
  for (let i = 0; i < 30 * 120; i++) { s.step(1 / 30, null); for (const b of s.birds) { if (b.peck > .7) pecks++; if (b.doing === 'walk') walked++; expect(Number.isFinite(b.x + b.y + b.z + b.yaw)).toBe(true); if (b.doing !== 'fly') expect(Math.min(Math.hypot(b.x, b.z), Math.hypot(b.x - 32, b.z + 4))).toBeLessThan(18) } }
  expect(pecks).toBeGreaterThan(200); expect(walked).toBeGreaterThan(200)
})
