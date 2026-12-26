import { describe, expect, it } from 'vitest'
import type { Point } from './campus'
import type { Kind } from './trees'
import { clearWays, depth, ROOT, type Stand } from './ways'

const plant = (x: number, z: number, kind: Kind, s = 1.4, y = 0): Stand => ({ x, y: y + ROOT, z, s, h: 1, kind })
const bridge = (up: number): { ring: Point[]; at: () => number } => ({ ring: [[0, -1.6], [10, -1.6], [10, 1.6], [0, 1.6]], at: () => up }), tidy = (list: Stand[], up: number) => clearWays(list, [bridge(up)], () => 0, () => true)
const touches = (t: Stand, up: number) => { for (let x = .2; x < 10; x += .2) for (let z = -1.4; z < 1.5; z += .2) if (depth(t, [x, up, z]) > .2) return true; return false }
describe('다리와 계단에 든 나무와 떨기', () => {
  it('바닥을 뚫고 나온 떨기는 치우고 옆의 것은 남긴다', () => {
    const list = [plant(5, 0, 4), plant(3, 1.8, 4), plant(5, 6, 4), plant(7, -2.4, 4, .9)], out = tidy(list, 1); expect(out.length).toBeGreaterThanOrEqual(3); expect(out).toContain(list[2]); for (const t of out) expect(touches(t, 1)).toBe(false)
  })
  it('높은 다리 밑의 떨기는 그대로 두고, 다리를 뚫는 우듬지는 비킨다', () => {
    const under = plant(5, 0, 4), pine = plant(5, 2, 3, 1.1), out = tidy([under, pine], 5); expect(out).toContain(under); expect(out).not.toContain(pine); for (const t of out) expect(touches(t, 5)).toBe(false)
  })
  it('머리 위로 뻗은 가로수는 그대로 둔다', () => { const tree = plant(5, 2.6, 0); expect(tidy([tree], 0)).toEqual([tree]) })
})
