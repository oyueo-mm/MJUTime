import type { Point } from './campus'
import { entryOf } from './doors'
import { edgeDistance, inRing } from './geo'
import type { Lane } from './street'
import type { World } from './world'

/**
 * 정문에서 걸어서 번져 나가며, 갈 수 없는 자리를 모두 찾는다. scripts/survey/reach.mjs에서만 부른다.
 * 걷는 사람(walker.ts)과 똑같이 벽에서 밀려나고 1.1m까지 오르며, 떨어질 수도 있다.
 */
export interface Report {
  /** 걸을 만한데 못 가는 섬. gap은 갈 수 있는 자리까지, wall은 그 사이를 막는 것 */
  islands: { at: Point; y: number; size: number; paved: number; deck: number; over: number; gap: number; near: Point; step: number; wall: string; /** 건물 윤곽 속이라 밖에서 안 보임 */ hidden: boolean }[]
  /** 들어가면 걸어서 못 나오는 자리. drop은 들어갈 때 떨어지는 높이 */
  traps: { at: Point; y: number; size: number; drop: number; from: Point }[]
  /** 길 줄이 끊기는 자리 */
  lanes: { kind: string; at: Point; to: Point; length: number; why: string }[]
  /** 문 앞 */
  doors: { id: string; why: string }[]
  /** 난간이나 벽이 가로지르는 바닥 */
  splits: { at: Point; y: number; parts: number[]; wall: string }[]
  /** 바닥 밑을 지나다 머리가 바닥에 묻히는(1.1m보다 낮으면 바닥 위로 튀어 오르는) 자리 */
  low: { at: Point; y: number; size: number; room: number }[]
  /** 머리가 닿아 못 들어가는 밑. 땅이 솟았거나 지붕이 낮다 */
  tight: { at: Point; y: number; size: number; room: number }[]
  /** 다리나 계단 끝에서 곧장 나갈 수 없는데 바로 앞에 갈 수 있는 바닥이 있는 자리 */
  ends: { at: Point; to: Point; y: number; step: number; wall: string }[]
  /** 계단이나 마당 사이에 좁고 깊게 꺼진 틈 */
  ditches: { at: Point; y: number; size: number; deep: number }[]
  /** 바닥이나 계단을 뚫고 솟은 땅 */
  buried: { at: Point; y: number; size: number; most: number }[]
  spots: number; seconds: number
}
const CELL = .5, BODY = .55, SLACK = .3, STEP = 1.1, HEAD = 1.75
interface Spot { i: number; j: number; x: number; z: number; y: number; from: number; next: number[]; back: number[]; group: number }

export function reachAll(world: World, site: Point[], start: Point, lanes: Lane[], rim = 12): Report {
  const began = performance.now(), key = (i: number, j: number) => (i + 5000) * 10000 + j + 5000, at = new Map<number, number[]>(), spots: Spot[] = []
  const near = (x: number, z: number) => inRing(x, z, site) || edgeDistance(x, z, site) < rim, inside = new Map<number, boolean>(), within = (i: number, j: number) => { const k = key(i >> 2, j >> 2); let v = inside.get(k); if (v === undefined) inside.set(k, v = near(((i >> 2) * 4 + 2) * CELL, ((j >> 2) * 4 + 2) * CELL)); return v }
  const find = (i: number, j: number, y: number, tall = .55) => { for (const n of at.get(key(i, j)) ?? []) if (Math.abs(spots[n].y - y) < tall) return n; return -1 }
  const add = (i: number, j: number, x: number, z: number, y: number, from: number) => { const n = spots.push({ i, j, x, z, y, from, next: [], back: [], group: -1 }) - 1, k = key(i, j), list = at.get(k); if (list) list.push(n); else at.set(k, [n]); return n }
  /** 한 칸 옆으로 걸어 본다. 벽을 따라 미끄러지는 것까지 */
  const step = (a: Spot, i: number, j: number): [number, number, number] | null => {
    let { x, z, y } = a; const gx = i * CELL, gz = j * CELL
    for (let k = 3; k > 0; k--) { const [px, pz] = world.push(x + (gx - x) / k, z + (gz - z) / k, BODY, y), next = world.floor(px, pz, y); if (next - y > STEP) return null; x = px; z = pz; y = next }
    return Math.abs(x - gx) > SLACK || Math.abs(z - gz) > SLACK ? null : [x, z, y]
  }
  const flood = (seed: number, group: number, limit = Infinity) => {
    const line = [seed]; spots[seed].group = group
    for (let q = 0; q < line.length && line.length < limit; q++) { const n = line[q], a = spots[n]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = a.i + di, j = a.j + dj; if (!within(i, j)) continue; const to = step(a, i, j); if (!to) continue
      let m = find(i, j, to[2]); if (m < 0) { m = add(i, j, to[0], to[1], to[2], n); spots[m].group = group; line.push(m) } else if (spots[m].group !== group) { if (spots[m].group < 0) { spots[m].group = group; line.push(m) } }
      a.next.push(m); spots[m].back.push(n); 
    } }
    return line
  }
  const [sx, sz] = start, si = Math.round(sx / CELL), sj = Math.round(sz / CELL), main = flood(add(si, sj, si * CELL, sj * CELL, world.floor(si * CELL, sj * CELL), -1), 0)

  const plan = world.plan, ink = plan.getContext('2d')!.getImageData(0, 0, plan.width, plan.height).data, [bx, bz, ex] = world.box, dot = plan.width / (ex - bx), lin = (v: number) => (v / 255) ** 2.2
  const green = (x: number, z: number) => { const p = (Math.floor((z - bz) * dot) * plan.width + Math.floor((x - bx) * dot)) * 4, r = lin(ink[p]), g = lin(ink[p + 1]), b = lin(ink[p + 2]); return b < g * .8 && g > r * .82 || b < g * .62 }
  const round = (p: Point): Point => [+p[0].toFixed(1), +p[1].toFixed(1)], mid = (list: Spot[]): Point => { const x = list.reduce((s, a) => s + a.x, 0) / list.length, z = list.reduce((s, a) => s + a.z, 0) / list.length, best = list.reduce((a, c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(a.x - x, a.z - z) ? c : a); return round([best.x, best.z]) }
  /** 두 자리 사이에 선 벽 */
  const between = (a: Point, c: Point, y: number) => {
    const names = new Set<string>(), d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let s = 0; s <= d; s += .1) { const x = a[0] + (c[0] - a[0]) * s / (d || 1), z = a[1] + (c[1] - a[1]) * s / (d || 1); for (const b of world.blocks) if (b.top > y + .7 && b.bottom < y + 1.8 && x > b.box[0] - .1 && x < b.box[2] + .1 && z > b.box[1] - .1 && z < b.box[3] + .1 && (inRing(x, z, b.ring) || edgeDistance(x, z, b.ring) < .08)) names.add(`${b.model?.place.id ?? ''}벽 ${b.box.map(v => v.toFixed(1))} 위 ${(b.top - y).toFixed(1)}`) }
    return [...names].slice(0, 3).join(' / ')
  }
  const shelf = new Map<number, number[]>(); world.decks.forEach((d, n) => { for (let i = Math.floor(d.box[0] / 4); i <= d.box[2] / 4; i++) for (let j = Math.floor(d.box[1] / 4); j <= d.box[3] / 4; j++) { const k = key(i, j), list = shelf.get(k); if (list) list.push(n); else shelf.set(k, [n]) } })
  /** 바로 위에 놓인 바닥까지의 높이 */
  const roomOf = (a: { x: number; z: number; y: number }) => { let room = 9; for (const n of shelf.get(key(Math.floor(a.x / 4), Math.floor(a.z / 4))) ?? []) { const d = world.decks[n]; if (a.x > d.box[0] && a.x < d.box[2] && a.z > d.box[1] && a.z < d.box[3] && inRing(a.x, a.z, d.ring)) { const up = d.at(a.x, a.z) - a.y; if (up > .15) room = Math.min(room, up) } } return room }
  // 못 간 자리: 드러난 땅과 모든 바닥
  const xs = site.map(p => p[0]), zs = site.map(p => p[1]), seeds: number[] = [], stand = (i: number, j: number, y: number) => { if (find(i, j, y) >= 0) return; const x = i * CELL, z = j * CELL, [px, pz] = world.push(x, z, BODY, y); if (Math.hypot(px - x, pz - z) > .02) return; seeds.push(add(i, j, x, z, y, -1)) }
  const buriedAt: Spot[] = [], deckOf = new Map<number, number[]>()
  world.decks.forEach((d, n) => { for (let i = Math.ceil(d.box[0] / CELL); i * CELL <= d.box[2]; i++) for (let j = Math.ceil(d.box[1] / CELL); j * CELL <= d.box[3]; j++) {
    const x = i * CELL, z = j * CELL; if (!within(i, j) || !inRing(x, z, d.ring)) continue
    const y = d.at(x, z), top = world.floor(x, z, y); if (world.ground.at(x, z) > y + .12) { buriedAt.push({ i, j, x, z, y: world.ground.at(x, z), from: y, next: [], back: [], group: -1 }); continue }
    if (top > y + .05) continue; const k = key(i, j), list = deckOf.get(k); if (list) list.push(n); else deckOf.set(k, [n]); stand(i, j, y)
  } })
  for (let i = Math.floor((Math.min(...xs) - rim) / CELL); i * CELL < Math.max(...xs) + rim; i++) for (let j = Math.floor((Math.min(...zs) - rim) / CELL); j * CELL < Math.max(...zs) + rim; j++) if (within(i, j)) { const y = world.ground.at(i * CELL, j * CELL); if (world.floor(i * CELL, j * CELL, y - STEP + .02) <= y + .01 && roomOf({ x: i * CELL, z: j * CELL, y }) >= HEAD) stand(i, j, y) }
  const rings = [...world.models.values()].flatMap(m => m.rings), islands: Report['islands'] = []; let group = 1
  for (const s of seeds) if (spots[s].group < 0) { const all = flood(s, group++).map(n => spots[n]); if (all.length < 10) continue
    const paved = all.filter(a => !green(a.x, a.z) || a.y > world.ground.at(a.x, a.z) + .06), deck = all.filter(a => a.y > world.ground.at(a.x, a.z) + .06), heart = mid(paved.length > 4 ? paved : all)
    let gap = 99, from: Spot | null = null, to: Spot | null = null; for (let k = 0; k < all.length; k += Math.ceil(all.length / 1500)) { const a = all[k]; for (let di = -8; di <= 8; di++) for (let dj = -8; dj <= 8; dj++) for (const n of at.get(key(a.i + di, a.j + dj)) ?? []) { const c = spots[n]; if (c.group || Math.abs(c.y - a.y) > 4) continue; const d = Math.hypot(c.x - a.x, c.z - a.z) + Math.max(0, Math.abs(c.y - a.y) - .3) * .7; if (d < gap) { gap = d; from = a; to = c } } }
    const high = all.reduce((s, a) => s + a.y - world.ground.at(a.x, a.z), 0) / all.length
    islands.push({ at: heart, y: +all[0].y.toFixed(1), size: all.length * CELL * CELL, paved: paved.length * CELL * CELL, deck: deck.length * CELL * CELL, over: +high.toFixed(1), gap: +gap.toFixed(1), near: from ? round([from.x, from.z]) : heart, step: from && to ? +(from.y - to.y).toFixed(1) : 0, wall: from && to ? between([from.x, from.z], [to.x, to.z], Math.min(from.y, to.y)) : '', hidden: all.filter(a => rings.some(r => inRing(a.x, a.z, r))).length > all.length * .7 }) }
  // 돌아오지 못하는 자리
  const home = new Uint8Array(spots.length), line = [0]; home[0] = 1; for (let q = 0; q < line.length; q++) for (const n of spots[line[q]].back) if (!home[n]) { home[n] = 1; line.push(n) }
  const clump = (list: Spot[], far = 1, tall = 1) => { const grid = new Map<number, Spot[]>(), out: Spot[][] = [], seen = new Set<Spot>(); for (const a of list) { const k = key(a.i, a.j), c = grid.get(k); if (c) c.push(a); else grid.set(k, [a]) } for (const a of list) { if (seen.has(a)) continue; seen.add(a); const part = [a]; for (let q = 0; q < part.length; q++) for (let di = -far; di <= far; di++) for (let dj = -far; dj <= far; dj++) for (const c of grid.get(key(part[q].i + di, part[q].j + dj)) ?? []) if (!seen.has(c) && Math.abs(c.y - part[q].y) < tall) { seen.add(c); part.push(c) } out.push(part) } return out.sort((a, b) => b.length - a.length) }
  const traps = clump(main.filter(n => !home[n]).map(n => spots[n])).filter(p => p.length > 1).map(part => { let drop = 0, from: Point = [0, 0]; for (const a of part) for (const n of a.back) if (home[n] && spots[n].y - a.y > drop) { drop = spots[n].y - a.y; from = [spots[n].x, spots[n].z] } return { at: mid(part), y: +part[0].y.toFixed(1), size: part.length * CELL * CELL, drop: +drop.toFixed(1), from: round(from) } })
  // 길 줄
  const cuts: Report['lanes'] = []
  for (const l of lanes) { let last: { p: Point; n: number } | null = null, lost = 0, from: Point | null = null, why = ''
    const spot = (x: number, z: number) => { const y = world.ground.at(x, z); for (const [ox, oz] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = Math.round((x + ox) / CELL), j = Math.round((z + oz) / CELL); for (const n of at.get(key(i, j)) ?? []) if (!spots[n].group && home[n] && Math.abs(spots[n].y - y) < 2.4) return n } return -1 }
    /** 두 자리가 가까운 둘레에서 이어지는지 */
    const joined = (a: number, c: number) => { const seen = new Set([a]), list = [a], [p, q] = [spots[a], spots[c]], d = Math.hypot(p.x - q.x, p.z - q.z) + 5 + l.w / 2; for (let k = 0; k < list.length; k++) for (const n of [...spots[list[k]].next]) { if (n === c) return true; const s = spots[n]; if (!seen.has(n) && Math.hypot(s.x - (p.x + q.x) / 2, s.z - (p.z + q.z) / 2) < d) { seen.add(n); list.push(n) } } return false }
    for (let i = 1; i < l.p.length; i++) { const [a, c] = [l.p[i - 1], l.p[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let s = 0; s < d; s += 1) { const p: Point = [a[0] + (c[0] - a[0]) * s / d, a[1] + (c[1] - a[1]) * s / d]; if (!near(...p)) { last = null; from = null; lost = 0; continue }
      const n = spot(...p); if (n < 0) { from ??= p; lost++; why ||= world.blocked(p[0], p[1], world.floor(p[0], p[1], world.ground.at(...p))) ? '벽 속' : '못 감'; continue }
      if (lost > 1 && from) cuts.push({ kind: `${l.k} ${l.w}`, at: round(from), to: round(p), length: lost, why: `${why} ${between(from, from, world.ground.at(...from))}` }); else if (last && !(joined(last.n, n) && joined(n, last.n))) cuts.push({ kind: `${l.k} ${l.w}`, at: round(last.p), to: round(p), length: 0, why: `가로막힘 ${between([spots[last.n].x, spots[last.n].z], [spots[n].x, spots[n].z], spots[n].y)}` })
      last = { p, n }; lost = 0; from = null; why = '' } }
    if (lost > 1 && from) cuts.push({ kind: `${l.k} ${l.w}`, at: round(from), to: round(l.p.at(-1)!), length: lost, why: `끝까지 ${why}` }) }
  const doors: Report['doors'] = []
  for (const id of world.models.keys()) { const e = entryOf(id); if (!e) { doors.push({ id, why: '문이 적혀 있지 않음' }); continue } const [x, z] = e.front, y = world.floor(x, z, e.low === null ? undefined : world.ground.at(x, z) + e.low); let best = 9; for (let di = -8; di <= 8; di++) for (let dj = -8; dj <= 8; dj++) for (const n of at.get(key(Math.round(x / CELL) + di, Math.round(z / CELL) + dj)) ?? []) if (!spots[n].group && Math.abs(spots[n].y - y) < 1) best = Math.min(best, Math.hypot(spots[n].x - x, spots[n].z - z)); if (best > 1) doors.push({ id, why: `앞자리까지 ${best.toFixed(1)}m` }) }
  // 바닥 하나가 난간으로 갈라졌는지: 그 바닥에서 2m 안만 걸어 서로 닿아야 한다
  const splits: Report['splits'] = [], tops = new Map<number, Spot[]>(); for (const [k, list] of deckOf) for (const n of list) for (const m of at.get(k) ?? []) if (Math.abs(spots[m].y - world.decks[n].at(spots[m].x, spots[m].z)) < .3) { const all = tops.get(n); if (all) all.push(spots[m]); else tops.set(n, [spots[m]]) }
  const index = new Map(spots.map((s, n) => [s, n]))
  for (const [n, list] of tops) { if (list.length < 8 || !list.some(a => !a.group)) continue; const d = world.decks[n], mine = new Set(list), seen = new Set<Spot>(), parts: Spot[][] = []
    for (const a of list) { if (seen.has(a)) continue; seen.add(a); const walk = [a]; for (let q = 0; q < walk.length; q++) for (const m of [...spots[index.get(walk[q])!].next, ...spots[index.get(walk[q])!].back]) { const c = spots[m]; if (!seen.has(c) && c.x > d.box[0] - 2.5 && c.x < d.box[2] + 2.5 && c.z > d.box[1] - 2.5 && c.z < d.box[3] + 2.5) { seen.add(c); walk.push(c) } } const own = walk.filter(c => mine.has(c)); if (own.length > 5) parts.push(own) }
    if (parts.length < 2) continue; parts.sort((a, b) => b.length - a.length); let gap = 99, a = parts[0][0], c = parts[1][0]; for (const p of parts[0]) for (const q of parts[1]) { const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < gap) { gap = e; a = p; c = q } }
    splits.push({ at: round([(a.x + c.x) / 2, (a.z + c.z) / 2]), y: +a.y.toFixed(1), parts: parts.map(p => p.length * CELL * CELL), wall: between([a.x, a.z], [c.x, c.z], a.y) }) }
  // 바닥 밑
  const rooms = new Map<Spot, number>(); for (const n of main) { const r = roomOf(spots[n]); if (r < HEAD) rooms.set(spots[n], r) }
  const low = clump([...rooms.keys()]).filter(p => p.length > 2).map(p => ({ at: mid(p), y: +p[0].y.toFixed(1), size: p.length * CELL * CELL, room: +Math.min(...p.map(a => rooms.get(a)!)).toFixed(1) }))
  const under: Spot[] = [], roomy = new Map<Spot, number>(), seenAt = new Set<number>(); for (const b of world.blocks) if (b.bottom > -1e8) for (let i = Math.ceil(b.box[0] / CELL); i * CELL <= b.box[2]; i++) for (let j = Math.ceil(b.box[1] / CELL); j * CELL <= b.box[3]; j++) {
    const x = i * CELL, z = j * CELL, y = world.ground.at(x, z), room = b.bottom - y; if (room < .4 || room > 1.8 || seenAt.has(key(i, j)) || !within(i, j) || !inRing(x, z, b.ring) || roomOf({ x, z, y }) < 1.8 || world.floor(x, z, y) > y + .1 || world.blocked(x, z, y - 3) && world.blocks.some(o => o !== b && o.bottom < y + .4 && o.top > y + .7 && x > o.box[0] && x < o.box[2] && z > o.box[1] && z < o.box[3] && inRing(x, z, o.ring))) continue
    seenAt.add(key(i, j)); const s: Spot = { i, j, x, z, y, from: -1, next: [], back: [], group: -1 }; under.push(s); roomy.set(s, room) }
  const tight = clump(under).filter(p => p.length > 7 && p.some(a => [-3, 0, 3].some(di => [-3, 0, 3].some(dj => (at.get(key(a.i + di, a.j + dj)) ?? []).some(n => !spots[n].group && Math.abs(spots[n].y - a.y) < 1.2))))).map(p => ({ at: mid(p), y: +p[0].y.toFixed(1), size: p.length * CELL * CELL, room: +Math.min(...p.map(a => roomy.get(a)!)).toFixed(1) }))
  // 다리와 계단의 두 끝
  const ends: Report['ends'] = []; for (const { ring, at: high } of [...world.ways, ...world.decks]) {
    if (ring.length !== 4) continue; const len = (k: number) => Math.hypot(ring[(k + 1) % 4][0] - ring[k][0], ring[(k + 1) % 4][1] - ring[k][1]), short = len(0) + len(2) < len(1) + len(3) ? 0 : 1, w = Math.min(len(short), len(short + 2)), long = len(1 - short); if (w < 1.1 || w > 6 || long < 1.5) continue
    for (const k of [short, short + 2]) { const [a, c, o] = [ring[k], ring[(k + 1) % 4], ring[(k + 2) % 4]], m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], u: Point = [-(c[1] - a[1]) / len(k), (c[0] - a[0]) / len(k)], sign = (o[0] - m[0]) * u[0] + (o[1] - m[1]) * u[1] > 0 ? -1 : 1, x = m[0] - u[0] * sign * .6, z = m[1] - u[1] * sign * .6, y = high(x, z); if (!near(...m) || world.floor(x, z, y) > y + .1) continue
      const reached = (p: Point, y: number) => [-1, 0, 1].some(di => [-1, 0, 1].some(dj => (at.get(key(Math.round(p[0] / CELL) + di, Math.round(p[1] / CELL) + dj)) ?? []).some(n => !spots[n].group && Math.abs(spots[n].y - y) < .7)))
      // 세 줄로 나가 본다. 한 줄이라도 2m를 가면 열린 끝
      let shut = true; for (const side of [0, .35, -.35]) { let px = x + (c[0] - a[0]) * side * Math.max(0, 1 - 1.2 / w), pz = z + (c[1] - a[1]) * side * Math.max(0, 1 - 1.2 / w), py = y; const [qx, qz] = [px, pz]; for (let t = 0; t < 14; t++) { const [nx, nz] = world.push(px + u[0] * sign * .2, pz + u[1] * sign * .2, BODY, py), next = world.floor(nx, nz, py); if (next - py > STEP || py - next > 1.2) break; px = nx; pz = nz; py = next } if ((px - qx) * u[0] * sign + (pz - qz) * u[1] * sign > 1.7) shut = false }
      if (!shut) continue
      const slide = [1, -1].every(e => { let px = x, pz = z, py = y; for (let t = 0; t < 12; t++) { const [nx, nz] = world.push(px - u[1] * e * .2, pz + u[0] * e * .2, BODY, py), next = world.floor(nx, nz, py); if (Math.abs(next - py) > .5 || next < world.ground.at(nx, nz) + .06 && green(nx, nz)) break; px = nx; pz = nz; py = next } return Math.hypot(px - x, pz - z) > 1.7 }); if (slide) continue // 옆으로 이어지는 바닥의 한 토막. 끝이 아니라 옆구리다
      for (let t = 1; t <= 3; t += .5) { const p: Point = [m[0] + u[0] * sign * t, m[1] + u[1] * sign * t], y2 = world.floor(p[0], p[1], y); if (Math.abs(y2 - y) < 1.3 && reached(p, y2) && !ends.some(e => Math.hypot(e.at[0] - m[0], e.at[1] - m[1]) < 1)) { ends.push({ at: round(m), to: round(p), y: +y.toFixed(1), step: +(y2 - y).toFixed(1), wall: between([x, z], p, y) }); break } } }
  }
  const holes = new Map<Spot, number>(); for (const n of main) { const a = spots[n]; let deep = 0; for (const [ux, uz] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) {
    const side = (e: number) => { let y = -99; for (const r of [.4, .8, 1.2]) { const x = a.x + ux * r * e, z = a.z + uz * r * e, v = world.floor(x, z, a.y); if (v > y && v < a.y + STEP && !world.blocked(x, z, v) && (v > world.ground.at(x, z) + .06 || !green(x, z))) y = v } return y - a.y }
    deep = Math.max(deep, Math.min(side(1), side(-1))) } if (deep > .45) holes.set(a, deep) }
  const ditches = clump([...holes.keys()]).filter(p => p.length > 2).map(p => ({ at: mid(p), y: +p[0].y.toFixed(1), size: p.length * CELL * CELL, deep: +Math.max(...p.map(a => holes.get(a)!)).toFixed(1) }))
  const buried = clump(buriedAt).filter(p => p.length > 1).map(p => ({ at: mid(p), y: +p[0].y.toFixed(1), size: p.length * CELL * CELL, most: +Math.max(...p.map(a => a.y - a.from)).toFixed(1) }))
  return { islands: islands.sort((a, b) => b.paved - a.paved), traps, lanes: cuts, doors, splits, low, tight, ends, ditches, buried, spots: main.length, seconds: Math.round((performance.now() - began) / 1000) }
}
