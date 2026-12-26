import type { Point } from './campus'
import { edgeDistance, inRing } from './geo'
import type { Kind } from './trees'

/** 서 있는 나무 하나. y는 뿌리 높이보다 ROOT만큼 위, s는 크기, h는 위아래로 늘인 비율 */
export interface Stand { x: number; y: number; z: number; s: number; h: number; kind: Kind }
/** 사람이 지나는 바닥 한 점 */
export type Step = [number, number, number]
/** 비워 둘 다리, 계단, 문 앞 */
export interface Way { ring: Point[]; at: (x: number, z: number) => number }
export const ROOT = .15
const BIN = .5, BODY: [number, number] = [.2, 1.8], TRUNK = .17
/**
 * 키 0.5m 칸마다 잎이 퍼진 반지름. 그리는 모양이 바뀌어도 흔들리지 않게 따로 적는다.
 * 순서는 trees.ts의 종류와 같다: 잎나무, 벚나무, 은행나무, 소나무, 떨기, 향나무 …
 */
const LEAF = [0, 0, 0, 0, 2.2, 2.7, 3.2, 3.4, 3.4, 3.5, 3.4, 3.3, 3.1, 2.9, 2.7, 2.3], CHERRY = [0, 0, 0, 0, 0, 0, 4.1, 4.3, 4.2, 3.9, 3.6, 3.2, 2.5]
const WIDE: number[][] = [LEAF, CHERRY, [0, 0, 0, 2.2, 2.5, 2.8, 2.9, 2.8, 2.6, 2.4, 2.4, 2.5, 2.2, 1.8, 1.5, 1.2], [0, 0, 0, 0, 0, 0, 0, 3, 3.2, 3.2, 2.8, 2.6, 2.2, 2.1, 1.9, 1.9, 1.6], [1.1, 1.1, 1, .7], [.9, 1, .9, .9, .8, .8, .6, .5, .4, .3], [0, 0, 0, 1.9, 3.4, 3.4, 3.4, 3.2, 2, 1.8], [0, 0, 0, 0, 0, 1.5, 1.8, 2, 2, 2, 2, 1.9, 1.8, 1.6, 1.4, 1.3, 1.1, 1, .8], [0, 0, 0, 0, 0, 1.5, 1.8, 1.8, 1.9, 1.9, 1.7, 1.7, 1.2, 1], [0, 0, 0, 1.4, 1.9, 2, 2, 2.1, 2, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.1, 1, .9], LEAF, CHERRY, [0, 0, 0, 1.4, 1.7, 1.7, 1.7, 1.6, 1.5, 1.3, 1.2, .9, .6], [.5, .5, .5, .5, .4, .4, .3], [0, 0, 1.2, 1.4, 1.4, 1.5, 1.4, 1.1, 1.1], CHERRY, [...Array(13).fill(0), 1.8, 2.1, 2.3, 2.4, 2.2, 2.1, 1.8, 1.7, 1.9, 1.7, 1.5, 1.5, 1.4, 1], [.6, .6, .6], [0, 0, 0, 0, 0, 0, 1.4, 1.5, 1.5, 1.5, 1.5, 1.4, 1.4, 1.3, 1.2, 1, .9, .7, .5]]
export const low = (kind: Kind) => kind === 4 || kind === 5 || kind === 13 || kind === 17
/**
 * 그 점에 선 사람 몸에 잎이나 줄기가 얼마나 깊이 드는지(m). 닿지 않으면 0 이하. crown을 끄면 우듬지는 보지 않는다.
 * 키 큰 나무는 줄기만 보고, 뿌리가 2m 넘게 아래인 높은 다리에서는 우듬지도 본다
 */
export function depth(t: Stand, [x, y, z]: Step, crown = true) {
  const d = Math.hypot(t.x - x, t.z - z), wide = WIDE[t.kind], leaves = low(t.kind) || crown && y > t.y + 2; let most = -1
  for (let up = BODY[0]; up <= BODY[1]; up += .2) {
    const own = (y + up - t.y + ROOT) / (t.s * t.h); if (own < 0) continue
    if (leaves) most = Math.max(most, (wide[Math.floor(own / BIN)] ?? 0) * t.s - d)
    if (!low(t.kind) && own < 5) most = Math.max(most, .5 + TRUNK * t.s - d) // 줄기는 어깨가 닿는 데까지
  }
  return most
}

/** 그 점이 우듬지 속에 얼마나 깊이 드는지(m). 밖이면 음수 */
export const within = (t: Stand, x: number, y: number, z: number) => (WIDE[t.kind][Math.floor((y - t.y + ROOT) / (t.s * t.h) / BIN)] ?? -9) * t.s - Math.hypot(t.x - x, t.z - z)

/** 다리, 계단, 문 앞에 든 떨기와 가지를 치운다. 조금 비켜 심거나 줄여서 되면 그렇게 하고, 안 되면 뺀다 */
export function clearWays<T extends Stand>(list: T[], ways: Way[], level: (x: number, z: number) => number, free: (x: number, z: number) => boolean): T[] {
  const spots = ways.map(({ ring, at }) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], steps: Step[] = []
    for (let x = box[0] + .15; x < box[2]; x += .4) for (let z = box[1] + .15; z < box[3]; z += .4) if (inRing(x, z, ring) && edgeDistance(x, z, ring) > .1) steps.push([x, at(x, z), z])
    return { ring, box, steps }
  })
  const near = (x: number, z: number, m: number) => spots.filter(({ box }) => x > box[0] - m && x < box[2] + m && z > box[1] - m && z < box[3] + m), hit = (t: Stand, all = near(t.x, t.z, 7)) => all.some(({ steps }) => steps.some(step => depth(t, step) > .15))
  return list.flatMap(t => {
    const close = near(t.x, t.z, 7); if (!close.length || !hit(t, close)) return [t]
    const inside = (x: number, z: number) => close.some(({ ring }) => inRing(x, z, ring)), most = low(t.kind) ? 1.4 : 3
    for (const small of [1, .75]) for (let r = small < 1 ? 0 : .3; r <= most; r += .3) for (let i = 0; i < 12; i++) {
      const x = t.x + Math.cos(i * .5236) * r, z = t.z + Math.sin(i * .5236) * r; if (inside(x, z) || r && !free(x, z)) continue
      const next = { ...t, x, z, s: t.s * small, y: r ? level(x, z) + ROOT : t.y }; if (Math.abs(next.y - t.y) < 1.5 && !hit(next)) return [next]
    }
    return []
  })
}
