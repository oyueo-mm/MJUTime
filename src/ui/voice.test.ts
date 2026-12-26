import { describe, expect, it } from 'vitest'
import { ALL } from '../map/cats'
import { purrLoop, RATE, VOICES } from './voice'

describe('골골송', () => {
  it('고양이마다 목소리가 있고 저마다 다르다', () => { for (const cat of ALL) expect(VOICES[cat.id], cat.id).toBeDefined(); expect(new Set(Object.values(VOICES).map(one => one.beat)).size).toBe(ALL.length) })
  it('찢어지지 않고, 이어지는 자리에서 튀지 않는다', () => {
    for (const [id, voice] of Object.entries(VOICES)) {
      const loop = purrLoop(voice); let peak = 0, step = 0; for (let i = 1; i < loop.length; i++) { peak = Math.max(peak, Math.abs(loop[i])); step = Math.max(step, Math.abs(loop[i] - loop[i - 1])) }
      expect(peak, id).toBeLessThan(.95); expect(peak, id).toBeGreaterThan(.3); expect(Math.abs(loop[0] - loop[loop.length - 1]), id).toBeLessThan(step); expect(loop.length / RATE).toBeGreaterThan(5)
    }
  })
})
