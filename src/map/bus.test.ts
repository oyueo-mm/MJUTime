import { describe, expect, it } from 'vitest'
import { BASE, lightAt, LONG, NOSE, spot, Traffic, tracks, WIDE, type Bus } from './busline'
import type { Point } from './campus'
import { inRing, loadMap } from './geo'
import { readStreet } from './street'

const data = await loadMap('human'), street = readStreet('human', data), list = tracks(data, street.crossings)
/** 차체의 네 모서리 */
const box = ({ track, s }: Pick<Bus, 'track' | 's'>, more = 0): Point[] => {
  const f = spot(track, s - NOSE), r = spot(track, s - NOSE - BASE), d = Math.hypot(f[0] - r[0], f[1] - r[1]), u = [(f[0] - r[0]) / d, (f[1] - r[1]) / d], w = WIDE / 2 + more
  return [[NOSE, w], [NOSE, -w], [NOSE - LONG, -w], [NOSE - LONG, w]].map(([a, b]) => [f[0] + u[0] * a - u[1] * b, f[1] + u[1] * a + u[0] * b])
}
const hit = (a: Point[], b: Point[]) => [a, b].every(ring => ring.every((p, i) => { const q = ring[(i + 1) % 4], n = [q[1] - p[1], p[0] - q[0]], span = (r: Point[]) => r.map(v => v[0] * n[0] + v[1] * n[1]), s = span(a), t = span(b); return Math.max(...s) > Math.min(...t) && Math.max(...t) > Math.min(...s) }))

describe('버스', () => {
  it('두 노선이 두 방향으로 다니고 모두 정문 앞 명지대 정류장에 선다', () => {
    expect(list.map(t => `${t.line}${t.out ? '→' : '←'}`)).toEqual(['7734→', '7612→', '7734←', '7612←'])
    for (const t of list) { expect(t.at.length).toBeGreaterThan(1300); expect(t.stops.map(s => s.name)).toContain('명지대'); expect(t.lights.length).toBeGreaterThan(0) }
    // 삼거리 북쪽 정류장은 7734만, 동쪽은 7612만
    for (const t of list) { expect(t.stops.some(s => s.name.startsWith('명지전문대')), t.line).toBe(t.line === '7734'); expect(t.stops.some(s => s.name.startsWith('명지대입구')), t.line).toBe(t.line === '7612') }
  })
  it('건물에 닿지 않고 길이 끊기거나 꺾이지 않는다', () => {
    const wrong: string[] = []
    for (const t of list) { const near = data.buildings.filter(b => b.p.some(p => t.at.some((q, i) => i % 5 === 0 && Math.hypot(p[0] - q[0], p[1] - q[1]) < 14))); for (let s = LONG + 1; s < t.at.length - 2; s += 2) {
      const a = spot(t, s - 1), b = spot(t, s), c = spot(t, s + 1), bend = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))); if (bend > .2) wrong.push(`굽이 ${t.line} ${s}`)
      for (const p of box({ track: t, s }, .1)) for (const house of near) if (Math.abs(house.p[0][0] - p[0]) < 90 && inRing(...p, house.p)) wrong.push(`${t.line} ${s} ${house.id}`)
    } }
    expect(wrong).toEqual([])
  })
  it.each([1, 2])('%i대씩 20분을 달려도 서로 닿지 않고 멈춰 서 있지 않는다', each => {
    const traffic = new Traffic(list, each), still = new Map<Bus, number>(); let served = 0
    for (let i = 0; i < 20 * 60 * 10; i++) {
      const before = traffic.buses.map(b => b.rest > 0); traffic.step(.1); traffic.buses.forEach((b, k) => { if (b.rest > 0 && !before[k]) served++; still.set(b, b.v < .05 && b.away <= 0 ? (still.get(b) ?? 0) + .1 : 0); expect(still.get(b), `${b.track.line} ${b.track.out} ${b.s}`).toBeLessThan(100) })
      if (i % 5 === 0) { const on = traffic.buses.filter(b => b.away <= 0), live = on.map(b => box(b)), say = (b: Bus) => `${b.track.line}${b.track.out ? '→' : '←'}${b.s.toFixed(0)}/${b.v.toFixed(1)}`; for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) expect(hit(live[a], live[b]), `${i / 10}초 ${say(on[a])} ${say(on[b])} ${JSON.stringify(on[a].track.zones)}`).toBe(false) }
    }
    expect(served).toBeGreaterThan(each * 60)
  })
  it('빨간불에는 정지선을 넘지 않는다', () => {
    const traffic = new Traffic(list, 2); let waited = 0
    for (let i = 0; i < 20 * 600; i++) { const old = traffic.buses.map(b => b.s), red = lightAt(traffic.time) === 'red'; traffic.step(.05); traffic.buses.forEach((b, k) => { if (red && b.away <= 0 && b.s > old[k]) for (const line of b.track.lights) expect(old[k] < line && b.s >= line + .3, `${b.track.line} ${line}`).toBe(false); if (red && b.v === 0 && b.track.lights.some(l => Math.abs(l - b.s) < 1)) waited++ }) }
    expect(waited).toBeGreaterThan(0)
  })
  it('길에 선 사람 앞에서 서고, 비키면 다시 간다', () => {
    for (const track of list) for (const ahead of [9, 14, 22, 40]) {
      const traffic = new Traffic([track], 1), [bus] = traffic.buses, at = track.mark - 60, [x, z] = spot(track, at + ahead); bus.s = at; bus.v = track.cap[at] ; bus.next = track.stops.length; const person = { x, z }
      for (let i = 0; i < 400; i++) { traffic.step(.05, person); expect(inRing(x, z, box(bus, .2)), `${track.line} ${ahead}m`).toBe(false) } expect(bus.v).toBeLessThan(.1)
      const stood = bus.s; for (let i = 0; i < 1200; i++) traffic.step(.05, null); expect(bus.s).not.toBe(stood)
    }
  })
})
