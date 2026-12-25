import { describe, expect, it } from 'vitest'
import { BASE, FLEET, flows, lightAt, LONG, NOSE, spot, THIN, Traffic, WIDE, type Bus, type Flow, type Track } from './busline'
import type { CampusId, Point } from './campus'
import { inRing, loadMap } from './geo'
import { readStreet } from './street'

const load = async (id: CampusId) => { const data = await loadMap(id); return { data, list: flows(id, data, readStreet(id, data).crossings) } }
const all = { human: await load('human'), nature: await load('nature') }, tracksOf = (list: Flow[]) => [...new Map(list.flatMap(f => f.list).map(t => [t.at, t])).values()], name = (t: Track) => `${t.route.line}${t.out ? '→' : '←'}`
const find = (id: CampusId, line: string, out: boolean) => all[id].list.flatMap(f => f.list).find(t => t.route.line === line && t.out === out)!
/** 차체의 네 모서리 */
const box = ({ track, s }: Pick<Bus, 'track' | 's'>, more = 0): Point[] => {
  const k = track.route.size, f = spot(track, s - NOSE * k), r = spot(track, s - (NOSE + BASE) * k), d = Math.hypot(f[0] - r[0], f[1] - r[1]), u = [(f[0] - r[0]) / d, (f[1] - r[1]) / d], w = WIDE * k / 2 + more
  return [[NOSE * k, w], [NOSE * k, -w], [(NOSE - LONG) * k, -w], [(NOSE - LONG) * k, w]].map(([a, b]) => [f[0] + u[0] * a - u[1] * b, f[1] + u[1] * a + u[0] * b])
}
const hit = (a: Point[], b: Point[]) => [a, b].every(ring => ring.every((p, i) => { const q = ring[(i + 1) % 4], n = [q[1] - p[1], p[0] - q[0]], span = (r: Point[]) => r.map(v => v[0] * n[0] + v[1] * n[1]), s = span(a), t = span(b); return Math.max(...s) > Math.min(...t) && Math.max(...t) > Math.min(...s) }))

describe('버스', () => {
  it('노선마다 실제로 서는 정류장을 지난다', () => {
    const calls = (id: CampusId, line: string, out: boolean) => find(id, line, out).stops.map(s => s.name).join(' ')
    for (const line of ['7734', '7612', '7021', '7713', '7017', '7611', '7019', '8773', 'N75']) for (const out of [true, false]) expect(calls('human', line, out).split(' '), line).toContain('명지대')
    for (const line of ['7734', '7021', '7017', '7611', '7019', '8773', '7018', '8774']) expect(calls('human', line, true), line).toContain('명지전문대')
    for (const line of ['7612', '7713']) expect(calls('human', line, true), line).toContain('명지대입구')
    expect(calls('human', '7611', false)).toContain('명지대사거리'); expect(calls('human', '7738', true)).toContain('백련시장'); expect(calls('human', '272', true)).toContain('백련시장')
    for (const line of ['5700A', '5600', '5700B']) expect(calls('nature', line, true), line).toMatch(/명지대앞.*명지대 명지대.*명지대앞/)
    expect(calls('nature', '5001-1A', true)).toMatch(/명지대 명지대/); for (const line of ['5000', '5003A', '5003B', '21']) for (const out of [true, false]) expect(calls('nature', line, out), line).toContain('명지대앞')
    for (const out of [true, false]) expect(calls('nature', '13', out)).toMatch(/명지대정문/)
    expect(calls('nature', '셔틀버스', true)).toBe('정문 명진당 제3공학관 함박관 창조예술관 채플관')
  })
  it.each(['human', 'nature'] as const)('건물에 닿지 않고 길이 끊기거나 꺾이지 않는다: %s', id => {
    const wrong: string[] = [], { data, list } = all[id]
    for (const t of tracksOf(list)) { const near = data.buildings.filter(b => b.p.some(p => t.at.some((q, i) => i % 5 === 0 && (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 196))); for (let s = LONG + 1; s < t.at.length - 2; s += 2) {
      const a = spot(t, s - 1), b = spot(t, s), c = spot(t, s + 1), bend = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))); if (bend > .2) wrong.push(`굽이 ${name(t)} ${s} ${b.map(Math.round)}`)
      for (const p of box({ track: t, s }, .1)) for (const house of near) if (Math.abs(house.p[0][0] - p[0]) < 90 && inRing(...p, house.p)) wrong.push(`${name(t)} ${s} ${house.id} ${p.map(Math.round)}`)
    } }
    expect(wrong).toEqual([])
  })
  it.each([['human', 0], ['human', 1], ['nature', 0], ['nature', 1]] as const)('30분을 달려도 서로 닿지 않고 멈춰 서 있지 않는다: %s %i', { timeout: 60_000 }, (id, thin) => {
    const traffic = new Traffic(all[id].list, FLEET[id][thin], thin ? THIN : 1), still = new Map<Bus, number>(); let served = 0
    for (let i = 0; i < 30 * 60 * 10; i++) {
      traffic.night = i > 9000; const before = traffic.buses.map(b => b.rest > 0); traffic.step(.1); traffic.buses.forEach((b, k) => { if (b.rest > 0 && !before[k]) served++; still.set(b, b.v < .05 && !b.away ? (still.get(b) ?? 0) + .1 : 0); expect(still.get(b), `${i / 10}초 ${name(b.track)} ${b.s}`).toBeLessThan(75) })
      if (i % 5 === 0) { const on = traffic.buses.filter(b => !b.away), live = on.map(b => box(b)), say = (b: Bus) => `${name(b.track)}${b.s.toFixed(0)}/${b.v.toFixed(1)} ${spot(b.track, b.s).map(Math.round)}`; for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) if (Math.hypot(live[a][0][0] - live[b][0][0], live[a][0][1] - live[b][0][1]) < 30) expect(hit(live[a], live[b]), `${i / 10}초 ${say(on[a])} | ${say(on[b])}`).toBe(false) }
    }
    expect(served).toBeGreaterThan(thin ? 80 : 160)
  })
  it.each([[0, 25], [1, 50]] as const)('정문 앞에서 오래 기다리지 않는다(%i)', { timeout: 60_000 }, (thin, limit) => {
    const traffic = new Traffic(all.human.list, FLEET.human[thin], thin ? THIN : 1), gate: Point = [-250, 372], pass: number[] = []; traffic.warm(240)
    for (let i = 0; i < 18000; i++) { const old = traffic.buses.map(b => b.away ? 1e9 : Math.sign(b.s - 1)); const from = traffic.buses.map(b => spot(b.track, b.s)); traffic.step(.1); traffic.buses.forEach((b, k) => { if (old[k] > 2 || b.away) return; const p = spot(b.track, b.s), u = .76006, v = -.64985, side = (q: Point) => (q[0] - gate[0]) * u + (q[1] - gate[1]) * v; if (Math.hypot(p[0] - gate[0], p[1] - gate[1]) < 14 && side(from[k]) * side(p) < 0) pass.push(traffic.time) }) }
    const gaps = pass.slice(1).map((t, i) => t - pass[i]), sum = gaps.reduce((a, b) => a + b, 0), wait = gaps.reduce((a, b) => a + b * b, 0) / 2 / sum; if (process.env.SAY) console.log(`정문 앞 ${thin}: ${pass.length}대, 평균 ${(sum / gaps.length).toFixed(1)}초마다, 기다림 평균 ${wait.toFixed(1)}초, 가장 길 때 ${Math.max(...gaps).toFixed(0)}초`)
    expect(wait).toBeLessThan(limit)
  })
  it('빨간불에는 정지선을 넘지 않는다', () => {
    const traffic = new Traffic(all.human.list, FLEET.human[0]); let waited = 0
    for (let i = 0; i < 20 * 600; i++) { const old = traffic.buses.map(b => b.away ? 1e9 : b.s), red = lightAt(traffic.time) === 'red'; traffic.step(.05); traffic.buses.forEach((b, k) => { if (red && !b.away && b.s > old[k]) for (const line of b.track.lights) expect(old[k] < line && b.s >= line + .3, `${name(b.track)} ${line}`).toBe(false); if (red && !b.away && b.v === 0 && b.track.lights.some(l => Math.abs(l - b.s) < 1)) waited++ }) }
    expect(waited).toBeGreaterThan(0)
  })
  it('길에 선 사람 앞에서 서고, 비키면 다시 간다', () => {
    for (const id of ['human', 'nature'] as const) for (const track of tracksOf(all[id].list)) for (const ahead of [9, 14, 22, 40]) {
      const traffic = new Traffic([{ every: 1e9, list: [track] }], 1); traffic.time = .1; const at = Math.floor(track.at.length * .4), [bus] = traffic.buses, [x, z] = spot(track, at + ahead), person = { x, z }; traffic.enter(track, at); bus.v = track.cap[at]; bus.next = track.stops.length
      for (let i = 0; i < 400; i++) { traffic.step(.05, person); expect(inRing(x, z, box(bus, .2)), `${name(track)} ${ahead}m`).toBe(false) } expect(bus.v, name(track)).toBeLessThan(.1)
      const stood = bus.s; for (let i = 0; i < 200; i++) traffic.step(.05, null); expect(bus.s, name(track)).toBeGreaterThan(stood + 5)
    }
  })
})
