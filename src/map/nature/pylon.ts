import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'

/** 함박산을 넘는 송전선. 자리와 색은 항공사진(카카오맵, 2026-12-26에 봄): 큰 탑은 아래가 풀빛 쇠, 위가 주황과 흰색 띠. 높이는 항공사진에서 기운 길이로 어림(큰 탑 75m, 작은 탑 40m) */
type Spot3 = [number, number, number]
interface Tower { at: Point; /** 전선이 지나는 쪽 */ way: Point; tall: number; foot: number; /** 팔: 높이 비율과 뻗는 길이 */ arms: [number, number][]; tape?: boolean }
const STEEL = '#8fa39c', RED = '#c8643f', WHITE = '#e9e6df', WIRE = '#5a6264'
const BIG: Pick<Tower, 'tall' | 'foot' | 'arms' | 'tape'> = { tall: 75, foot: 15, arms: [[.6, 9.5], [.73, 8.5], [.86, 7.5]], tape: true }, SMALL: typeof BIG = { tall: 40, foot: 6.6, arms: [[.62, 4.6], [.74, 4], [.86, 3.5]] }
const LARGE: Tower[] = [{ at: [-617, 335], way: [.6, .8], ...BIG }, { at: [-372.5, 663], way: [.62, .785], ...BIG }]
const LITTLE: Tower[] = [{ at: [-356, 638], way: [.93, .36], ...SMALL }, { at: [-179, 704], way: [.93, .36], ...SMALL }]

const up = new THREE.Vector3(0, 1, 0)
/** 두 점을 잇는 세모난 쇠막대 */
function rod(k: Kit, a: Spot3, c: Spot3, r: number, tone: string) {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...c).sub(from), long = way.length(); if (long < .05) return
  k.b.add(new THREE.CylinderGeometry(r, r, long, 3, 1, true).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way.divideScalar(long))).translate(...a), tone)
}
/** 탑 하나를 세우고 전선 매다는 자리를 돌려준다: 팔마다 양 끝, 맨 끝은 꼭대기 */
function raise(k: Kit, t: Tower): Spot3[] {
  const [ux, uz] = t.way, side: Point = [-uz, ux], h = t.foot / 2, legs: Point[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]], base = k.soil(...t.at), thin = t.tape ? .17 : .1
  /** 허리(0.5)까지 빠르게, 그 위로는 천천히 좁아진다 */
  const half = (f: number) => f < .5 ? h * (1 - f * 1.5) : h * (.25 - (f - .5) * .32), at = (f: number, [p, q]: Point): Spot3 => { const w = half(f); return [t.at[0] + (ux * p + side[0] * q) * w, base + f * t.tall, t.at[1] + (uz * p + side[1] * q) * w] }
  const steps = [0, .14, .27, .39, .5, .6, .67, .73, .8, .86, .93, 1], paint = (i: number) => !t.tape || i < 4 ? STEEL : i % 2 ? WHITE : RED
  for (const leg of legs) { const foot = at(0, leg); rod(k, [foot[0], Math.min(foot[1], k.soil(foot[0], foot[2])) - 1, foot[2]], foot, thin * 1.7, STEEL) }
  for (let i = 0; i + 1 < steps.length; i++) legs.forEach((leg, n) => {
    const next = legs[(n + 1) % 4], a = at(steps[i], leg), b = at(steps[i], next), c = at(steps[i + 1], leg), d = at(steps[i + 1], next), tone = paint(i)
    rod(k, a, c, thin * (i < 4 ? 1.5 : 1.2), tone); rod(k, a, d, thin * .8, tone); if (i < 5) rod(k, b, c, thin * .8, tone); rod(k, c, d, thin * .8, tone)
  })
  const tips: Spot3[] = []
  t.arms.forEach(([f, reach], i) => { for (const s of [-1, 1]) {
    const y = base + f * t.tall, tip: Spot3 = [t.at[0] + side[0] * s * reach, y, t.at[1] + side[1] * s * reach], tone = t.tape ? i % 2 ? RED : WHITE : STEEL
    for (const p of [-1, 1]) { rod(k, at(f, [p, s]), tip, thin, tone); rod(k, at(Math.min(1, f + .055), [p, s]), tip, thin * .8, tone) }
    const drop = t.tall * .035; rod(k, tip, [tip[0], y - drop, tip[2]], thin * 1.1, '#b9c4c2'); tips.push([tip[0], y - drop, tip[2]])
  } })
  k.solid(...t.at, t.foot * .9, t.foot * .9, -Math.atan2(uz, ux), base + t.tall * .4, base - 3)
  return [...tips, [t.at[0], base + t.tall, t.at[1]]]
}
/** 두 탑 사이에 늘어진 전선 */
function span(k: Kit, a: Spot3[], c: Spot3[], r: number) {
  a.forEach((p, i) => { const q = c[i], long = Math.hypot(q[0] - p[0], q[2] - p[2]), sag = long * (i === a.length - 1 ? .02 : .03), n = 14, at = (f: number): Spot3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f - 4 * sag * f * (1 - f), p[2] + (q[2] - p[2]) * f]; for (let j = 0; j < n; j++) rod(k, at(j / n), at((j + 1) / n), r, WIRE) })
}
const around = ([x, z]: Point, r: number): Point[] => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
export const pylons: Partial<Yard> = {
  clear: [...LARGE.map(t => around(t.at, 11)), ...LITTLE.map(t => around(t.at, 5.5))],
  build: k => {
    const [w, m] = LARGE.map(t => raise(k, t)), [p, q] = LITTLE.map(t => raise(k, t)); span(k, w, m, .06); span(k, p, q, .04)
    // 다음 탑 (-241, 818)과 (-702, 480)은 지도 밖이다. 선이 허공에서 끊겨 보여 그리지 않는다
  },
}
