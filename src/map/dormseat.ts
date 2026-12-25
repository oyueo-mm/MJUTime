import * as THREE from 'three'
import type { Point } from './campus'
import { dormFront } from './dorm'
import { rail } from './dormyard'
import { mix } from './masonry'
import { LINK } from './woods'
import { slab } from './works'
import type { Kit } from './yards'

/** 생활관 앞의 의자와 작은 시설, 아래 마당 동쪽 가장자리.
 *  모습과 차례는 유튜브 C7dYqJmS_8A 42~69초(2022년 무렵). 어림: 놓인 자리(1m쯤), 크기, 편의점 벽 그림, 짙은 의자의 생김새 */
const WOOD = '#a5805f', DARKWOOD = '#523d38', IRON = '#2b2a2b', CANE = '#c8a563', TUBE = '#b9bfc0', WICKET = '#4d5a66'
const turn = (a: Point, c: Point) => -Math.atan2(c[1] - a[1], c[0] - a[0])
/** 앞마당 바깥 난간의 긴 변 */
const SIDE: [Point, Point] = [[-296.9, 233.9], [-291.1, 227.9]]

export function dormSeats(k: Kit, T: number) {
  const b = k.b, tube = (x: number, y: number, z: number, r: number, h: number, tone: string) => b.add(new THREE.CylinderGeometry(r, r, h, 10).translate(x, y + h / 2, z), tone)
  const place = (o: Point, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (a: number, d: number): Point => [o[0] + a * c + d * s, o[1] - a * s + d * c] }
  const put = (at: (a: number, d: number) => Point, yaw: number, a: number, d: number, w: number, deep: number, y0: number, y1: number, tone: string) => { const [x, z] = at(a, d); b.box(w, y1 - y0, deep, x, (y0 + y1) / 2, z, tone, yaw) }
  /** 나무 살 의자: 굽은 무쇠 옆판 */
  const iron = (o: Point, yaw: number, y: number) => { const at = place(o, yaw); for (let i = 0; i < 6; i++) put(at, yaw, 0, -.2 + i * .08, 1.9, .06, y + .41, y + .45, i % 2 ? WOOD : '#96704f'); for (const a of [-.92, .92]) { for (const d of [-.2, .2]) put(at, yaw, a, d, .06, .07, y, y + .6, IRON); put(at, yaw, a, 0, .06, .46, y + .34, y + .42, IRON); put(at, yaw, a, 0, .07, .54, y + .6, y + .66, IRON); for (const d of [-.08, .08]) put(at, yaw, a, d, .04, .04, y + .1, y + .36, IRON); put(at, yaw, a, 0, .05, .4, y + .1, y + .14, IRON) } k.solid(...o, 1.95, .5, yaw, y + .45, y - .5) }
  /** 의자가 붙은 나무 탁자 */
  const picnic = (o: Point, yaw: number, y: number) => { const at = place(o, yaw); for (let i = 0; i < 5; i++) put(at, yaw, 0, -.3 + i * .15, 1.75, .14, y + .7, y + .75, i % 2 ? '#b38d74' : '#a98169'); for (const d of [-.68, .68]) for (const e of [-.07, .07]) put(at, yaw, 0, d + e, 1.75, .13, y + .4, y + .45, '#a98169'); for (const a of [-.62, .62]) { put(at, yaw, a, 0, .06, 1.5, y + .32, y + .4, '#8d6853'); put(at, yaw, a, 0, .06, .7, y + .63, y + .7, '#8d6853'); for (const s of [-1, 1]) { const p = at(a, s * .62), q = at(a, s * .22); b.add(slab(p, q, .08, [y, y + .62], [y + .1, y + .72]), '#8d6853') } } k.solid(...o, 1.75, 1.5, yaw, y + .75, y - .5) }
  /** 등나무 의자. 앉은 사람이 보는 쪽이 yaw */
  const cane = (o: Point, yaw: number, y: number, tone = CANE) => { const at = place(o, yaw); for (const a of [-.2, .2]) for (const d of [-.18, .18]) tube(...([at(a, d)[0], y, at(a, d)[1]] as const), .013, d < 0 ? .8 : .62, TUBE); put(at, yaw, 0, 0, .44, .42, y + .42, y + .46, tone); put(at, yaw, 0, -.2, .46, .04, y + .52, y + .82, tone); for (const a of [-.22, .22]) put(at, yaw, a, 0, .04, .4, y + .6, y + .64, tone) }
  const cafe = (o: Point, yaw: number, y: number, top: string, tone = CANE) => { b.add(new THREE.CylinderGeometry(.33, .33, .04, 20).translate(o[0], y + .73, o[1]), top); tube(o[0], y, o[1], .04, .72, IRON); b.add(new THREE.CylinderGeometry(.2, .22, .04, 16).translate(o[0], y + .03, o[1]), IRON); const at = place(o, yaw); cane(at(-.72, 0), yaw + Math.PI / 2, y, tone); cane(at(.72, 0), yaw - Math.PI / 2, y, tone); k.solid(...o, 1.7, .44, yaw, y + .75, y - .5) }
  const along = (s: number) => turn(dormFront(s - 1), dormFront(s + 1))

  // 편의점 앞 나무 마루: 한 단 오르고, 바깥쪽 끝은 비스듬한 판
  { const s0 = -7.3, s1 = 1.3, up = T + .3, ring = [dormFront(s0, .08), dormFront(s0, 2.92), ...[-6, -4, -2, 0].map(s => dormFront(s, 2.92)), dormFront(s1, 2.92), dormFront(s1, .08), ...[0, -2, -4, -6].map(s => dormFront(s, .08))]
    b.volume(ring, T - .1, up, DARKWOOD); k.deck(ring, () => up); k.blocks.push({ ring, top: up - .03, bottom: T - 1 })
    for (let i = 0; i < 20; i++) { const o = .16 + i * .14; for (const [p, q] of [[s0, -3], [-3, s1]] as const) b.add(slab(dormFront(p, o), dormFront(q, o), .115, [up, up], [up + .012, up + .012]), i % 3 ? '#5c4741' : '#67524a') }
    const step = [dormFront(s1, .2), dormFront(s1, 2), dormFront(s1 + .36, 2), dormFront(s1 + .36, .2)]; b.volume(step, T - .1, T + .15, '#5c4741'); k.deck(step, () => T + .15)
    const slope = [dormFront(s1, 2.02), dormFront(s1, 2.92), dormFront(s1 + 1.3, 2.92), dormFront(s1 + 1.3, 2.02)], from = dormFront(s1, 2.5), to = dormFront(s1 + 1.3, 2.5), long = Math.hypot(to[0] - from[0], to[1] - from[1]); k.deck(slope, (x, z) => up - .29 * Math.max(0, Math.min(1, Math.hypot(x - from[0], z - from[1]) / long)))
    b.add(slab(from, to, .9, [T - .1, T - .1], [up, T + .01]), '#5c4741')
    // 바깥쪽 난간: 짙은 풀빛 격자. 가운데 큰 창문은 비어 있다
    for (const [p, q] of [[s0, -3], [-3, s1]] as const) { const a = dormFront(p, 3.02), c = dormFront(q, 3.02), n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / .16); for (const h of [.02, .98]) b.add(slab(a, c, .07, [up + h, up + h], [up + h + .07, up + h + .07]), WICKET); for (let i = 0; i < n; i++) for (const d of [0, 1]) b.add(slab(mix(a, c, i / n), mix(a, c, (i + 1) / n), .02, d ? [up + .05, up + .9] : [up + .9, up + .05], d ? [up + .11, up + .96] : [up + .96, up + .11]), '#2c4a49'); for (let i = 1; i < 6; i++) b.add(slab(mix(a, c, 0), mix(a, c, 1), .015, [up + i * .16, up + i * .16], [up + i * .16 + .03, up + i * .16 + .03]), '#2c4a49'); k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.hypot(c[0] - a[0], c[1] - a[1]), .1, turn(a, c), up + 1.05, T - 1) }
    // 붉은 차양 두 장
    for (const [p, q] of [[-6.6, -3], [-2.4, 1.1]] as const) { const hi = 2.95, lo = 2.52, o0 = .3, o1 = 2.75, A = dormFront(p, o0), B = dormFront(q, o0), C = dormFront(q, o1), D = dormFront(p, o1); k.face([[A[0], T + hi, A[1]], [B[0], T + hi, B[1]], [C[0], T + lo, C[1]], [D[0], T + lo, D[1]]], '#c23a2c'); b.add(slab(D, C, .02, [T + lo - .16, T + lo - .16], [T + lo + .02, T + lo + .02]), '#b33226'); for (let i = 0; i <= 3; i++) { const s = p + (q - p) * i / 3; b.add(slab(dormFront(s, o0), dormFront(s, o1), .04, [T + hi - .07, T + lo - .07], [T + hi - .03, T + lo - .03]), '#d8d3ca') } }
    // 편의점 벽: 흰 그림판과 붙인 종이, 유리문, 갓등
    { const wall = (p: number, q: number, y0: number, y1: number, tone: string, o = .12) => b.add(slab(dormFront(p, o), dormFront(q, o), .05, [up + y0, up + y0], [up + y1, up + y1]), tone); wall(-5.2, -2.45, .05, 2.2, '#dfe5e4'); wall(-2.35, .7, .05, 2.2, '#dfe5e4'); wall(-1.6, -.5, 1.05, 1.95, '#e2b23a', .15); wall(-.4, .1, 1.35, 1.95, '#c9443a', .15); wall(-1.5, -.6, 1.1, 1.45, '#f1efe8', .17); wall(-.4, .1, .95, 1.25, '#4aa27c', .15) }
    for (const s of [-4.6, -1.6, 1.3]) { const [x, z] = dormFront(s, 2.72); b.box(.03, .04, .26, x, T + 2.32, z, IRON, along(s)); b.add(new THREE.CylinderGeometry(.09, .06, .22, 6).translate(x, T + 2.14, z), '#e9e2c8'); b.add(new THREE.ConeGeometry(.13, .12, 6).translate(x, T + 2.31, z), IRON) }
    cafe(dormFront(-.6, 2.05), along(-.6), up, '#d9d8d0'); cafe(dormFront(-3.2, 2.05), along(-3.2), up, '#4a4c4e', '#6a6c6c'); cafe(dormFront(-5.4, 1.4), along(-5.4), up, '#4a4c4e', '#6a6c6c'); cafe(dormFront(-2, .85), along(-2), up, '#4a4c4e', '#6a6c6c')
  }
  // 창가의 등나무 의자와 둥근 탁자, 난간 쪽 나무 탁자 둘
  cafe(dormFront(4.4, .46), along(4.6), T, '#c79a63')
  { const near = turn(dormFront(3, 3.6), SIDE[0]); picnic(dormFront(4.1, 2.78), along(4.1), T); picnic(dormFront(5.8, 4.5), near, T) }

  // 난간 안쪽 무쇠 다리 의자, 자갈 화분, 난간에 건 현수막
  { const [a, c] = SIDE, yaw = turn(a, c), d = Math.hypot(c[0] - a[0], c[1] - a[1]), at = (f: number, d0: number): Point => { const p = mix(a, c, f); return [p[0] + (c[1] - a[1]) / d * d0, p[1] - (c[0] - a[0]) / d * d0] }
    iron(at(.45, .62), yaw, T); iron(at(.18, .62), yaw, T)
    for (const f of [.62, .74, .86]) { const [x, z] = at(f, .55); b.add(new THREE.CylinderGeometry(.24, .18, .34, 14).translate(x, T + .17, z), IRON); b.add(new THREE.CylinderGeometry(.21, .21, .03, 14).translate(x, T + .345, z), '#e9e8e2'); tube(x, T + .34, z, .02, .5, '#a8935f'); for (let i = 0; i < 9; i++) { const g = i * 2.4, r = .16 + i % 3 * .05; b.box(.34, .015, .07, x + Math.cos(g) * r, T + .78 + i % 4 * .07, z - Math.sin(g) * r, i % 2 ? '#6fa23e' : '#86b34a', g) } k.solid(x, z, .5, .5, 0, T + .9, T - .5) }
    const p = at(.02, -.1), q = at(.36, -.1); b.add(slab(p, q, .02, [T + .3, T + .3], [T + 1.12, T + 1.12]), '#3f63b0'); const m = at(.16, -.13); k.sign('명지대 인문생활관', m[0], m[1], .8, .27, yaw, '#ffffff', undefined, T); const e = mix(p, q, .86); b.box(.42, .5, .012, e[0], T + .75, e[1], '#e9f1ea', yaw); const g = at(.31, -.12); k.sign('7', g[0], g[1], .76, .4, yaw, '#e06a33', undefined, T) }
  // 현관 옆 빈 우유 상자와 안내판
  { const yaw = along(6.8), [x, z] = dormFront(6.2, .6); for (let i = 0; i < 5; i++) b.box(.5, .22, .36, x, T + .13 + i * .24, z, i % 2 ? '#2f7f55' : '#2a7049', yaw); const [u, v] = dormFront(5.6, .6); for (let i = 0; i < 2; i++) b.box(.46, .2, .34, u, T + .12 + i * .22, v, '#2f62b5', yaw); k.solid((x + u) / 2, (z + v) / 2, 1.1, .4, yaw, T + 1.2, T - .5); const [r, w] = dormFront(6.9, 1.2); tube(r, T, w, .02, 1.1, TUBE); b.box(.5, .36, .03, r, T + 1.2, w, '#eef0ee', yaw) }

  // 아래 마당 동쪽 가장자리: 시멘트 턱 위 난간. 국제관에서 건너오는 통로 앞만 트여 있다
  { const y = (p: Point) => k.y(...p), line: Point[] = [[-274.4, 218.8], [-274.9, 214], [-275, 209.4], [-274.8, 205.6], [LINK.x, LINK.z1]]; for (let i = 1; i < line.length; i++) k.lean(line[i - 1], line[i], .24, y(line[i - 1]) + .22, y(line[i]) + .22, '#b3aea2'); rail(k, line, i => y(line[i]) + .2)
    // 화강석 의자 셋과 나무 밑 짙은 긴 의자
    for (const z of [208.2, 207, 205.9]) k.box(-275.7, z, .5, .46, .62, '#b9b6ad', .06, 0, true)
    { const o: Point = [-275.5, 203.5], h = y(o), yaw = -Math.PI / 2, at = place(o, yaw); for (let i = 0; i < 4; i++) put(at, yaw, 0, -.12 + i * .11, 1.5, .1, h + .4, h + .45, '#4a3a33'); for (let i = 0; i < 4; i++) put(at, yaw, 0, -.22, 1.5, .05, h + .52 + i * .12, h + .62 + i * .12, '#54433a'); for (const a of [-.66, .66]) { put(at, yaw, a, 0, .07, .46, h, h + .4, '#3b2f2a'); put(at, yaw, a, -.25, .07, .07, h, h + 1, '#3b2f2a') } k.solid(...o, 1.5, .5, yaw, h + 1, h - .5) } }
}
