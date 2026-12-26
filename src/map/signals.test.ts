import { describe, expect, it } from 'vitest'
import { loadMap } from './geo'
import { FLEET, flows, LONG, phaseAt, spot, Traffic } from './busline'
import { lampsOf, masts } from './signals'
import { readStreet } from './street'

describe('신호등', async () => {
  const data = await loadMap('human'), street = readStreet('human', data), signed = street.crossings.filter(c => c.signal)
  it('건너는 불이 켜진 동안 차 신호는 빨강이고, 두 차 신호가 함께 초록이 되지 않는다', () => {
    let walked = 0, left = 0; for (let t = 0; t < 200; t += .1) { const p = phaseAt(t); if (p.walk) { walked++; expect([p.road, p.gate]).toEqual(['red', 'red']) } if (p.gate !== 'red') { left++; expect(p.road).toBe('red') } if (!p.walk) expect(p.left).toBe(0) }
    expect(walked).toBeGreaterThan(200); expect(left).toBeGreaterThan(50)
  })
  it('건너는 불이 켜진 횡단보도에 버스가 없다', () => {
    const traffic = new Traffic(flows('human', data, street.crossings), FLEET.human[0])
    for (let i = 0; i < 1800 * 5; i++) { traffic.step(.2); const { road, walk } = traffic.phase; if (road !== 'red') continue
      for (const b of traffic.buses) if (!b.away) for (const c of signed) { let on = false; for (let d = 0; d <= LONG * b.track.route.size; d += 1) { const [x, z] = spot(b.track, b.s - d), dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.u[0] + dz * c.u[1]) < c.depth / 2 && Math.abs(dz * c.u[0] - dx * c.u[1]) < c.w / 2) on = true }
        if (on) expect(walk, `${b.track.route.line} ${traffic.time.toFixed(1)}`).toBe(false) } }
  })
  it('정문에서 나오는 차가 마주 보는 신호가 있다', () => { const gate = lampsOf(street, () => 0).filter(l => l.who === 'gate'); expect(gate).toHaveLength(3); expect(masts(street).filter(m => m.walk)).toHaveLength(8) })
})
