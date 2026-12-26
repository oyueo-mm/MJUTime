import * as THREE from 'three'
import type { Point } from './campus'
import type { Sheets } from './library'
import { mix } from './masonry'
import { laid } from './paint'
import { slab } from './works'
import type { Floor, Kit } from './yards'

/** 생활관 뒤 정원의 산책로와, 뒤뜰 판 밑의 3층 들머리.
 *  산책로는 2023년 탐방 영상(유튜브 CkrnYH8wEFE 540~557초)에서 본 차례대로: 붉은 계단 끝의 배수로, 옅은 큰 돌판 길과 가운데 배수로,
 *  왼쪽은 흰 담과 통나무를 두른 화단과 자갈 띠, 오른쪽은 굽은 돌의자와 나무 의자, 끝은 굽은 돌의자와 짙은 돌바닥. 치수는 어림(1m).
 *  들머리 안쪽은 어림: 영상에는 짙은 그늘만 보인다. 정원이 건물 3층 높이라 3층으로 드는 유리문을 두었다 */
const long = (a: Point, c: Point) => Math.hypot(c[0] - a[0], c[1] - a[1])
const curve = (line: Point[], n: number) => new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getPoints(n).map((p): Point => [p.x, p.z])
/** 선에서 옆으로 v만큼 나란히 */
const beside = (c: Point[], v: number) => c.map((p, i): Point => { const a = c[Math.max(0, i - 1)], q = c[Math.min(c.length - 1, i + 1)], d = long(a, q); return [p[0] - (q[1] - a[1]) / d * v, p[1] + (q[0] - a[0]) / d * v] })

/** 흰 담: 건물과 1m 남짓 떨어져 나란히 간다. 그 사이는 나무를 심은 높은 흙 */
const PALE: Point[] = [[-299.2, 177.2], [-299.3, 191.2], [-301, 196.4], [-303.1, 202.4]], INNER: Point[] = [[-298.1, 177.2], [-298.2, 191.1], [-300, 196.6], [-302.1, 202.4]]
/** 통나무를 두른 화단 둘. 첫 점과 끝 점은 흰 담에 붙는다 */
const LOGS: [Point[], Point[]] = [[[-299.3, 178], [-300.1, 178.7], [-300.9, 181], [-301.3, 183.4], [-301.1, 185.8], [-300.3, 187.4], [-299.4, 187.9]], [[-300, 193], [-301.4, 193.6], [-302.7, 196.6], [-303.6, 199.4], [-303.9, 201.6], [-303.1, 202.3]]]
const WAY: Point[] = [[-299.8, 176.6], [-301.9, 179.6], [-303.1, 184.6], [-302.7, 189.6], [-303.9, 193], [-305.5, 195.2]]

export function dormGarden(k: Kit, s: Sheets, T: number, o: { apron: Point[]; foot: Point[]; nook: Point[]; ceiling: number }) {
  const b = k.b
  const floor = (ring: Point[], up: number, look: Exclude<Floor, 'grass' | 'asphalt' | 'lot'>, tone: string) => k.out.push(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, T + up, 0), laid(look, tone)))
  const ribbon = (c: Point[], w: number, up: number, look: Exclude<Floor, 'grass' | 'asphalt' | 'lot'>, tone: string) => floor([...beside(c, w), ...beside(c, -w).reverse()], up, look, tone)
  /** 배수로: 짙은 홈에 쇠살 */
  const drain = (c: Point[], w = .15) => { for (let i = 1; i < c.length; i++) { b.add(slab(c[i - 1], c[i], w * 2, [T, T], [T + .045, T + .045]), '#3a3d3d'); const d = long(c[i - 1], c[i]), n = Math.max(1, Math.round(d / .16)), yaw = -Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]); for (let j = 0; j < n; j++) { const [x, z] = mix(c[i - 1], c[i], (j + .5) / n); b.box(.05, .012, w * 1.8, x, T + .05, z, '#767b7a', yaw) } } }
  /** 굽은 돌의자 */
  const seat = (line: Point[], h = .46) => { const c = curve(line, 10), ring = [...beside(c, .24), ...beside(c, -.24).reverse()]; b.volume(ring, T, T + h, '#7f8486'); b.volume([...beside(c, .27), ...beside(c, -.27).reverse()], T + h - .02, T + h + .05, '#999d9d'); k.blocks.push({ ring, top: T + h + .05, bottom: T - .5 }) }

  // 길과 끝의 짙은 돌바닥, 계단 앞
  const path = curve(WAY, 30)
  floor(o.apron, .02, 'slab', '#a39d92'); floor(o.foot, .024, 'slab', '#b5afa3')
  floor([[-298.2, 176.7], [-303.6, 176.7], [-304.2, 178.6], [-302.6, 179.6], [-299.4, 178.4]], .026, 'slab', '#cbc5b9'); ribbon(path, 1.55, .032, 'slab', '#cbc5b9')
  drain([[-298.3, 176.75], [-303.4, 176.75]], .17); drain(path); drain([[-305.5, 195.2], [-305.7, 198], [-305.2, 204.3]])

  // 흰 담과 그 뒤 나무
  s.band(PALE, T - .5, T + 1.3, 'cement'); for (let i = 1; i < PALE.length; i++) k.lean(PALE[i - 1], PALE[i], .2, T + 1.32, T + 1.32, '#dedbd3', undefined, { cap: '#e8e6df', from: T - .5 })
  k.lean(PALE[3], INNER[3], .2, T + 1.32, T + 1.32, '#dedbd3', undefined, { cap: '#e8e6df', from: T - .5 }); k.lean(PALE[0], INNER[0], .2, T + 1.32, T + 1.32, '#dedbd3', undefined, { cap: '#e8e6df', from: T - .5 })
  for (const p of [PALE[0], PALE[3]]) { b.box(.26, 1.8, .26, p[0], T + .43, p[1], '#dedbd3'); b.box(.4, .13, .4, p[0], T + 1.37, p[1], '#e8e6df') }
  b.volume([...PALE, ...[...INNER].reverse()], T, T + 1.15, '#5f5140')
  for (const [f, z, kind, size] of [[.5, 178.6, 9, .62], [.5, 181.2, 0, .6], [.5, 184, 9, .7], [.5, 186.8, 0, .56], [.5, 189.4, 9, .6], [.45, 192.6, 0, .58], [.45, 195.4, 9, .62], [.4, 198.6, 0, .52], [.6, 179.8, 0, .55], [.6, 188.2, 0, .6], [.55, 194, 0, .55], [.5, 200.4, 9, .5]] as const) { const at = (l: Point[]) => { const i = Math.max(1, l.findIndex(p => p[1] > z)), a = l[i - 1], c = l[i]; return a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) }, x = at(PALE) + (at(INNER) - at(PALE)) * f; k.grow(x, T + 1.12, z, kind, size); k.grow(x, T + 1.1, z + .7, 4, .62) }

  // 통나무 화단과 둘레 자갈
  for (const line of LOGS) {
    const c = curve(line, 22), out = beside(c, .5), near = beside(c, -.5), d = (l: Point[]) => l.reduce((n, p) => n + p[0], 0); floor([...(d(out) < d(near) ? out : near), ...[...c].reverse()], .036, 'sand', '#8c8d89')
    b.volume(c, T, T + .4, '#5f5140'); k.blocks.push({ ring: c, top: T + .5, bottom: T - .5 }); let run = 0, j = 0
    for (let i = 1; i < c.length; i++) { const e = long(c[i - 1], c[i]); for (; run < e; run += .14) { const [x, z] = mix(c[i - 1], c[i], run / e); b.add(new THREE.CylinderGeometry(.068, .068, .5 + j % 3 * .025, 7).translate(x, T + .24, z), j++ % 2 ? '#8a7558' : '#75654c') } run -= e }
  }
  // 첫 화단: 수국 떨기 몇과 낮은 풀떨기. 둘째: 낮게 깎은 떨기
  for (const [x, z, size] of [[-300, 179.4, .42], [-300.4, 180.5, .46], [-300.7, 181.7, .46], [-300.9, 183, .46], [-300.8, 184.4, .48], [-300.6, 185.7, .46], [-300, 186.8, .42], [-299.9, 182.2, 1], [-299.9, 184.2, .95], [-299.8, 180.8, .7], [-299.8, 185.8, .7]] as const) k.grow(x, T + .32, z, 4, size)
  { const row = curve([[-300.7, 193.9], [-301.9, 196], [-302.7, 198.2], [-303.2, 200.2], [-303.4, 201.5]], 15); row.forEach(([x, z], i) => k.grow(x, T + .3, z, 4, .4 + i % 3 * .03)) }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .25 + i % 5 * .13; b.add(new THREE.IcosahedronGeometry(.085 + i % 3 * .02, 0).translate(-299.95 + Math.cos(a) * r * .8, T + 1.02 + i * 7 % 9 * .05, 183.4 + Math.sin(a) * r * 1.9), i % 3 ? '#b99a5c' : '#c9bb7e') }

  // 오른쪽: 굽은 돌의자, 돌턱 화단의 소나무와 풀, 자갈 위 나무 의자
  seat([[-303.75, 179.2], [-304.35, 180.5], [-304.8, 182], [-305, 183.4]])
  floor(Array.from({ length: 20 }, (_, i): Point => [-305.6 + Math.cos(i * Math.PI / 10) * 1.35, 186.3 + Math.sin(i * Math.PI / 10) * 1.7]), .028, 'sand', '#8c8d89')
  { const x = -306.1, z = 186.3; b.box(.95, .3, 2.1, x, T + .15, z, '#8d877b'); for (let i = 0; i < 6; i++) b.box(1.05, .07, .27, x, T + .36, z - .85 + i * .34, i % 2 ? '#c99b52' : '#d8ab60'); k.solid(x, z, 1.05, 2.1, 0, T + .4, T - .5) }
  for (const [x, z, kind, size] of [[-305.7, 181.8, 13, .85], [-305.9, 183.6, 4, .6], [-306.6, 182.6, 4, .6], [-307.2, 184.3, 0, .5], [-305.2, 180, 4, .5], [-306, 189.2, 4, .62], [-306.9, 190.4, 13, .7], [-306.2, 191.6, 4, .6], [-307.4, 188.6, 0, .48], [-307.3, 192.4, 4, .55]] as const) k.grow(x, T, z, kind, size)
  for (let i = 0; i < 26; i++) { const x = -305.5 - i * .37 % 1 * 1.2, z = i % 2 ? 180.6 + i * .61 % 1 * 3.4 : 188.6 + i * .61 % 1 * 3.4; for (let j = 0; j < 4; j++) b.add(new THREE.ConeGeometry(.035, .5, 3).rotateZ((j - 1.5) * .3).rotateY(i + j * 1.5).translate(x, T + .22, z), j % 2 ? '#4f6b38' : '#66813f') }

  // 끝의 굽은 돌의자
  seat([[-302.35, 194], [-303.45, 196.4], [-304.25, 199.1], [-304.5, 200.9]], .42); k.blocks.push({ ring: [[-301.4, 193.6], [-302.7, 196.6], [-303.6, 199.4], [-303.9, 201.6], [-304.5, 200.9], [-304.25, 199.1], [-303.45, 196.4], [-302.35, 194]], top: T + .45, bottom: T - .5 }) // 의자와 화단 사이 좁은 틈에 빠지지 않게

  // 뒤뜰 판 밑 3층 들머리: 옅은 벽, 천장 등, 건물 벽에 난 유리문, 안내 게시판, 쪽방 철문
  { const [a, c, d, e] = o.nook, C = o.ceiling, CEMENT = '#c4c0b5'
    for (const [p, q] of [[c, d], [d, e]] as const) k.lean(p, q, .16, C, C, CEMENT, undefined, { from: T - .5 }); k.lean(e, a, .16, C, C, CEMENT, undefined, { from: T - .5 });
    floor(o.nook, .03, 'slab', '#a39d92'); k.deck(o.nook, () => T)
    /** p에서 q로 가는 벽의 안쪽에 붙이는 판 */
    const mid: Point = [o.nook.reduce((n, p) => n + p[0], 0) / 4, o.nook.reduce((n, p) => n + p[1], 0) / 4]
    const on = (p: Point, q: Point, f0: number, f1: number, y0: number, y1: number, tone: string, out: number, t = .06) => { const l = long(p, q), n: Point = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], m = mix(p, q, (f0 + f1) / 2), sign = (mid[0] - m[0]) * n[0] + (mid[1] - m[1]) * n[1] > 0 ? 1 : -1; b.box((f1 - f0) * l, y1 - y0, t, m[0] + n[0] * sign * out, T + (y0 + y1) / 2, m[1] + n[1] * sign * out, tone, -Math.atan2(q[1] - p[1], q[0] - p[0])) }
    b.box(.36, C - T, .36, c[0] - .02, (C + T) / 2, c[1] + .1, '#c9c5b9', -.1) // 모서리 기둥
    // 유리문 두 짝과 위 유리
    on(a, e, .2, .82, 0, 2.32, '#b9c0c0', .1); for (const [f, g] of [[.225, .5], [.52, .795]]) { on(a, e, f, g, .1, 2, '#5f868c', .13); on(a, e, f, g, 2.07, 2.27, '#5f868c', .13) } for (const f of [.485, .535]) on(a, e, f - .006, f + .006, .8, 1.5, '#eef1f0', .18, .05)
    on(a, e, .2, .82, .02, .05, '#4b5052', .5, .7)
    // 안쪽 벽 게시판, 오른쪽 벽 철문
    on(d, e, .14, .86, 1, 1.9, '#8a8f90', .1); on(d, e, .18, .82, 1.05, 1.85, '#e9e6db', .12); for (const [f, g, y, tone] of [[.24, .44, 1.2, '#f7f7f3'], [.5, .74, 1.15, '#cfe0ea'], [.26, .42, 1.58, '#f3e3b0']] as const) on(d, e, f, g, y, y + .24, tone, .14)
    on(c, d, .3, .62, 0, 2.05, '#8f979a', .1); on(c, d, .57, .59, .95, 1.08, '#dfe2e2', .15)
    // 천장 등
    b.box(1.1, .05, .22, mid[0], C - .04, mid[1], '#fff6dc', .3)
  }
}
