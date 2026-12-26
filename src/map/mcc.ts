import * as THREE from 'three'
import type { Builder } from './builder'
import { leaves } from './entry'
import type { Deck, Solid } from './buildings'
import type { Point } from './campus'
import { tiled } from './floor'
import { plate } from './plate'
import { slab } from './works'

/**
 * MCC관 겉벽과 코이노니아홀 남서쪽 모퉁이.
 * 벽은 짙은 벽돌 기둥과 바닥에서 처마까지 오는 좁은 창이 번갈아 서고, 창 양옆에 잿빛 철판이 앞으로 나온다.
 * 2025년 산책 영상(393~526초), 겨울 영상(13초, 17초), 2026년 거리뷰를 보고 그렸다. 기둥과 창의 차례와 너비는 어림.
 */
interface Style { brick: number[]; win: number[]; fin?: number }
const STYLES = {
  /** 큰길 쪽 가게 */ shop: { brick: [1.3, .95, 1.2, .9, 1.05], win: [1.5, 1.05, 1.8, 1.15] },
  /** 윗단 가게와 옆벽: 좁은 창이 촘촘하다 */ slot: { brick: [1.05, .7, .85, .7], win: [.62, .5, .75] },
  /** 동쪽 앞면 */ side: { brick: [1.45, 1.1, 1.6, 1.2], win: [1.05, .85, 1.25] },
  /** 베리타스홀 */ hall: { brick: [1.25, .95, 1.5, .9], win: [1.15, .75, 1.3] },
} satisfies Record<string, Style>
export type Facade = keyof typeof STYLES
const FIN = '#85898a', GLASS = '#3d6167', FRAME = '#343b3f', LIME = '#b9b6ae'

/** 벽 한 면에 창과 철판을 단다. inside는 건물 안쪽의 한 점. skip은 p에서 잰 비울 자리 */
export function fins(b: Builder, p: Point, q: Point, y0: number, y1: number, look: Facade, inside: Point, o: { skip?: [number, number][]; cells?: [number, 'b' | 'w'][]; phase?: number; /** 바닥 아래로 더 내릴 길이 */ drop?: number } = {}) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 1 || y1 - y0 < 1) return
  const u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [-u[1], u[0]]; if ((inside[0] - p[0]) * n[0] + (inside[1] - p[1]) * n[1] > 0) { n[0] = -n[0]; n[1] = -n[1] }
  const yaw = -Math.atan2(u[1], u[0]), style: Style = STYLES[look], deep = style.fin ?? .22, tall = y1 - y0, foot = y0 - (o.drop ?? 0)
  const put = (s0: number, s1: number, out: number, thick: number, a: number, c: number, tone: string) => { const m = (s0 + s1) / 2; b.box(s1 - s0, c - a, thick, p[0] + u[0] * m + n[0] * out, (a + c) / 2, p[1] + u[1] * m + n[1] * out, tone, yaw) }
  const pane = (s0: number, s1: number) => { const g = new THREE.PlaneGeometry(s1 - s0, y1 - foot).rotateY(Math.atan2(n[0], n[1])).translate(p[0] + (u[0] * (s0 + s1)) / 2 + n[0] * .03, (foot + y1) / 2, p[1] + (u[1] * (s0 + s1)) / 2 + n[1] * .03); b.add(g, GLASS) }
  let cells = o.cells; const k = o.phase ?? 0
  if (!cells) { cells = []; let s = 0; for (let i = 0; s < d; i++) { const w = i % 2 ? style.win[((i >> 1) + k) % style.win.length] : style.brick[((i >> 1) * 3 + k) % style.brick.length]; cells.push([w, i % 2 ? 'w' : 'b']); s += w } if (cells.at(-1)![1] === 'w') cells.push([.6, 'b']) }
  const fit = d / cells.reduce((sum, [w]) => sum + w, 0); let s = 0
  for (const [w, kind] of cells) {
    const a = s, c = s + w * fit; s = c; if (kind === 'b' || o.skip?.some(([x, z]) => a < z && c > x)) continue
    pane(a, c); for (const e of [a, c]) put(e - .05, e + .05, deep / 2, deep, foot, y1, FIN)
    for (const f of tall > 3 ? [.36, .74] : [.36]) put(a, c, .05, .05, y0 + tall * f - .035, y0 + tall * f + .035, FRAME); if (c - a > 1.25) put((a + c) / 2 - .03, (a + c) / 2 + .03, .05, .05, y0, y1, FRAME)
  }
}
/** 둘레를 따라. only로 고른 변에만 */
export function around(b: Builder, ring: Point[], y0: number, y1: number, look: Facade, only: (i: number) => boolean) {
  const c: Point = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]
  ring.forEach((p, i) => { if (only(i)) fins(b, p, ring[(i + 1) % ring.length], y0, y1, look, c, { phase: i }) })
}

/** 모퉁이 들어간 자리: 벽 안쪽 윤곽. 코이노니아홀 벽의 남서쪽 끝을 이 점들로 바꾼다. 겨울 영상 13초에서 카메라를 맞춰 잰 자리(오차 1m쯤) */
export const NOOK: Point[] = [[-344.6, 404.3], [-345.4, 404.2], [-345.4, 396.2], [-354, 396.2]]
/** 처마 끝 */
const TIP: Point = [-354.9, 405.3], EAST: Point = [-300.6, 404.9], BACK: Point = [-354.9, 380]

/** 촘촘한 세로살 난간. 살 사이 13cm */
function rail(b: Builder, p: Point, q: Point, y: number, tone = '#cfd6d6') {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(d / .15), yaw = -Math.atan2(q[1] - p[1], q[0] - p[0]); for (const v of [.06, 1.05]) b.add(slab(p, q, .05, [y + v, y + v], [y + v + .045, y + v + .045]), tone)
  for (let i = 0; i <= n; i++) { const post = i % 10 === 0; b.box(post ? .055 : .04, 1.05, post ? .055 : .012, p[0] + (q[0] - p[0]) * i / n, y + .53, p[1] + (q[1] - p[1]) * i / n, tone, yaw) }
}
/** 큰 계단 위 동쪽 앞면: 잿빛 문간, 좁은 창, 통유리 모퉁이 편의점, 처마의 간판. 2025년 산책 영상 390~455초 */
export function buildEastFace(b: Builder, porch: number, field: number) {
  const out: THREE.Object3D[] = [], X = -260.8, under = field - .6, core: Point = [-275, 350], door = 345
  fins(b, [X, 339.8], [X, 358.4], porch, under, 'side', core, { skip: [[2.3, 8.2]], phase: 1, drop: .3 }); for (const [z0, z1] of [[339.8, 342.2], [347.8, 358.4]]) b.box(.42, .05, z1 - z0, X + .3, porch + .035, (z0 + z1) / 2, '#8b8780') // 벽 밑 자갈 띠
  b.volume([[X - .3, 339.8], [-259, 339.8], [-258.9, 361], [-261.2, 364.3], [-264.5, 361.3]], field - .6, field - .06, '#cfcabe'); for (const [x, z] of [[-259.8, 343], [-259.8, 350], [-259.8, 356.6]]) b.add(new THREE.CylinderGeometry(.13, .13, .03, 14).translate(x, field - .61, z), '#f0eee2')
  // 앞으로 나온 문간
  { const y1 = porch + 3.1, w = '#5f676b', x0 = X, x1 = X + 1.5; for (const z of [door - 2.6, door + 2.6]) b.box(x1 - x0, y1 - porch, .3, (x0 + x1) / 2, (porch + y1) / 2, z, w); b.box(x1 - x0, .4, 5.5, (x0 + x1) / 2, y1 - .2, door, w); b.box(.08, 2.7, 4.9, X + .3, porch + 1.35, door, '#5f868c'); for (let i = 0; i <= 4; i++) b.box(.12, 2.7, .08, X + .34, porch + 1.35, door - 2.45 + i * 1.225, '#b9c0c1'); b.box(.12, .07, 4.9, X + .34, porch + 2.15, door, '#b9c0c1'); leaves(b, [X + .41, door], porch, Math.PI / 2, { pairs: 2, w: 1.08, h: 2.12, gap: .28 }) }
  // 편의점
  { const p: Point = [X, 358.4], q: Point = [X, 361.3], r: Point = [-263.4, 363.8]; for (const [a, c, n] of [[p, q, 4], [q, r, 4]] as [Point, Point, number][]) { b.add(slab(a, c, .1, [porch, porch], [under, under]), '#3d6167'); for (let i = 0; i <= n; i++) b.box(.1, under - porch, .1, a[0] + (c[0] - a[0]) * i / n + .05, (porch + under) / 2, a[1] + (c[1] - a[1]) * i / n + .03, '#b4bbbd') }
    b.box(.18, .5, 2.7, X + .14, porch + 3.5, 359.85, '#30363a') }
  const E = Math.PI / 2 + .034, sign = (text: string, x: number, z: number, y: number, size: number, tone: string) => { for (const [d, c] of [[0, '#8d877b'], [.05, tone]] as const) { const m = plate(text, size, c); m.position.set(x + d, y + d * .6, z - d); m.rotation.y = E; out.push(m) } }
  sign('7-ELEVEN', X + .27, 359.9, porch + 3.5, .42, '#ffffff'); const mid = field - .02; sign('ASHLEY QUEENS', -258.86, 345.2, mid, .85, '#ffffff'); sign('FITNESS', -258.72, 357.9, mid, .62, '#f0eee8'); sign('헬스 골프 PT GX', -258.76, 353.8, mid, .5, '#d9662b')
  // 큰길 쪽 난간을 따라 우거진 풀 띠(442~446초)
  { const p: Point = [-262.2, 367.2], q: Point = [-296.6, 399.9], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = 330; b.add(slab(p, q, .8, [porch, porch], [porch + .06, porch + .06]), '#6f7d48'); for (let i = 0; i < n; i++) { const f = (i + .5) / n, o = (i * 37 % 11 / 11 - .5) * .7, tall = .3 + i * 53 % 9 * .06, t = i * 2.4; b.add(new THREE.ConeGeometry(.06, tall, 3, 1, true).rotateY(t).rotateZ(Math.cos(t) * .2).translate(p[0] + (q[0] - p[0]) * f + (q[1] - p[1]) / d * o, porch + tall / 2, p[1] + (q[1] - p[1]) * f - (q[0] - p[0]) / d * o), ['#6f8f4c', '#87a35d', '#5f8044', '#94965a'][i * 7 % 4]) } }
  return out
}

export function buildNook(b: Builder, h: { l1: number; field: number }, decks: Deck[], solids: Solid[]): THREE.Object3D[] {
  const { l1, field } = h, low = field - .85, high = field + .42, tone = '#dcd6ca', out: THREE.Object3D[] = []
  // 처마: 얇은 콘크리트 판, 그 위 세로살 난간
  b.volume([[-354.9, 393.4], TIP, EAST, [-301, 403.2], [-344.4, 403.7], [-344.4, 393.4]], low, field - .03, tone)
  for (const [p, q] of [[BACK, TIP], [TIP, EAST]] as [Point, Point][]) {
    b.add(slab(p, q, .28, [low, low], [high, high]), tone); b.add(slab(p, q, .34, [high, high], [high + .05, high + .05]), '#8f9698'); rail(b, p, q, high + .04)
    solids.push({ ring: [[Math.min(p[0], q[0]) - .2, Math.min(p[1], q[1]) - .2], [Math.max(p[0], q[0]) + .2, Math.min(p[1], q[1]) - .2], [Math.max(p[0], q[0]) + .2, Math.max(p[1], q[1]) + .2], [Math.min(p[0], q[0]) - .2, Math.max(p[1], q[1]) + .2]], top: high + 1.1, bottom: low })
  }
  b.box(.3, high - low + .05, .3, TIP[0], (high + low + .05) / 2, TIP[1], tone)
  { const n = 26; for (let i = 0; i <= n; i++) for (const y of [low + .3, high - .3]) b.box(.05, .05, .02, TIP[0] + 1 + (EAST[0] - TIP[0] - 2) * i / n, y, 405.45 - i / n * .4, '#aaa69c') } // 거푸집 구멍
  // 바닥은 처마 밑 안쪽까지 이어진다
  const floor: Point[] = [[-356.5, 393.4], [-354, 393.4], [-354, 396.4], [-345.2, 396.4], [-345.2, 404.6], [-343.5, 404.6], [-343.5, 406.4], [-356.5, 406.4]]
  b.volume(floor, l1 - .6, l1, '#b7b3aa'); out.push(tiled(floor, l1 + .02)); decks.push({ ring: floor, at: () => l1 })
  // 둥근 기둥
  { const x = -353.8, z = 402.2; b.add(new THREE.CylinderGeometry(.41, .41, low - l1 + .02, 28).translate(x, (low + l1) / 2, z), '#dad7d0'); solids.push({ ring: [[x - .38, z - .38], [x + .38, z - .38], [x + .38, z + .38], [x - .38, z + .38]], top: low, bottom: l1 - .1 }) }
  // 잿빛 판을 두른 문간
  { const x0 = -352.1, x1 = -347, z0 = 396.2, z1 = 398.8, top = l1 + 3.05, wall = '#697074', door0 = -351.55, door1 = -347.75
    b.box(x1 - x0, top - l1, z1 - z0 - .5, (x0 + x1) / 2, (top + l1) / 2, (z0 + z1 - .5) / 2, wall); b.box(x1 - x0, .42, .5, (x0 + x1) / 2, top - .21, z1 - .25, wall); b.box(door0 - x0, top - l1, .5, (x0 + door0) / 2, (top + l1) / 2, z1 - .25, '#73797d'); b.box(x1 - door1, top - l1, .5, (x1 + door1) / 2, (top + l1) / 2, z1 - .25, '#73797d')
    const y1 = top - .42, z = z1 - .47; b.box(door1 - door0, y1 - l1, .06, (door0 + door1) / 2, (y1 + l1) / 2, z, GLASS); for (let i = 0; i <= 4; i++) b.box(.07, y1 - l1, .08, door0 + (door1 - door0) * i / 4, (y1 + l1) / 2, z + .03, '#8d9598'); b.box(door1 - door0, .07, .08, (door0 + door1) / 2, l1 + 2.12, z + .03, '#8d9598')
    for (const [x, c] of [[-350.2, '#c4474b'], [-349.3, '#25282a']] as const) b.add(new THREE.CylinderGeometry(.13, .13, .02, 18).rotateX(Math.PI / 2).translate(x, l1 + 1.55, z + .06), c); for (const x of [-349.85, -349.45]) b.box(.04, .9, .06, x, l1 + 1.1, z + .1, '#c9cecf')
    solids.push({ ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top, bottom: l1 - .1 }) }
  // 안쪽 벽
  const core: Point = [-340, 392]
  fins(b, [-354, 396.2], [-352.1, 396.2], l1, low, 'slot', core, { cells: [[.55, 'b'], [.65, 'w'], [.7, 'b']] }); fins(b, [-347, 396.2], [-345.4, 396.2], l1, low, 'slot', core, { cells: [[.5, 'b'], [.6, 'w'], [.5, 'b']] })
  fins(b, [-345.4, 396.2], [-345.4, 404.2], l1, low, 'slot', core, { cells: [[1.5, 'b'], [.65, 'w'], [1.2, 'b'], [.8, 'w'], [.9, 'b'], [.75, 'w'], [2.2, 'b']] })
  fins(b, [-354, 396.2], [-354, 380.2], l1, low, 'slot', [-350, 390], { phase: 2 })
  // 처마 밑 등
  for (const [x, z] of [[-352.6, 400.6], [-349.6, 402.6], [-346.8, 404.5], [-349.4, 399.8], [-341, 404.6], [-335, 404.6], [-329, 404.6], [-323, 404.6], [-317, 404.6], [-311, 404.6]]) b.add(new THREE.CylinderGeometry(.13, .13, .03, 14).translate(x, low - .01, z), '#f0eee2')
  // 은빛 배기관: 벽에서 처마 밑으로 나와 앞면을 타고 옥상으로 넘어간다
  for (const x of [-343.9, -313.4, -306.6]) { const m = '#a4aaac', z = 405.72; b.box(.52, .34, 1.4, x, low - .19, 404.95, m); b.box(.52, high - low + .5, .3, x, (high + low) / 2 + .02, z - .1, m); b.add(new THREE.CylinderGeometry(.42, .42, .52, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, high + .3, z - .38), m); b.box(.52, .5, .5, x, high + .05, z - .55, m); for (const y of [low + .1, low + .6, high]) b.box(.58, .04, .36, x, y, z - .1, LIME) }
  b.box(4.6, .3, .34, -346.6, low - .16, 404.6, '#9aa0a2')
  // 간판. 가로 자리는 2026년 거리뷰
  for (const [text, size, x, t] of [['ASHLEY QUEENS', .92, -330.8, '#ffffff'], ['건땀', .8, -323.95, '#e0632a'], ['FITNESS', .74, -321.1, '#5b5753'], ['헬스 골프 PT GX', .56, -316.7, '#e0632a']] as const) for (const [d, c] of [[0, '#8d877b'], [.05, t]] as const) { const m = plate(text, size, c); m.position.set(x + d * .6, (low + high) / 2 + d * .6, TIP[1] + (EAST[1] - TIP[1]) * (x - TIP[0]) / (EAST[0] - TIP[0]) + .17 + d); m.rotation.y = .0074; out.push(m) }
  // 노란 제설함
  { const x = -363.6, z = 404.4; b.box(1.15, .5, .7, x, l1 + .27, z, '#e8b21f'); b.add(new THREE.CylinderGeometry(.36, .36, 1.15, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2 + Math.PI / 2).translate(x, l1 + .5, z), '#efbd2b'); solids.push({ ring: [[x - .55, z - .35], [x + .55, z - .35], [x + .55, z + .35], [x - .55, z + .35]], top: l1 + .85, bottom: l1 - .1 }) }
  return out
}
/** 옥상 모퉁이의 짙은 떨기. 난간 바로 뒤에 붙어 자란다(겨울 영상) */
export const CORNER_SHRUBS: [number, number, 4, number][] = Array.from({ length: 17 }, (_, i) => i < 9 ? [-352.9 + (i % 2) * .7, 403.6 - i * 1.25, 4, 1.05 + i * 7 % 5 * .09] : [-352.2 + (i - 9) * .95, 403.4 - (i % 2) * .7, 4, 1 + i * 7 % 5 * .1])

/** 서쪽 윗마당을 받치는 벽돌벽 자리. 콘크리트 처마보다 0.8~1.2m 안으로 들어가 있다 */
export const COURT = { x: -375, z: 340.8, east: -368.4, south: 361.3 }
/**
 * 줄무늬 길 옆 서쪽 마당에서 베리타스홀 3층으로 드는 유리 입구와 그 둘레 벽.
 * 2023년 9월 산책 영상(CkrnYH8wEFE 294초, 300초, 303.8초)의 카메라를 풀어 문과 창 자리를 쟀다(오차 0.5m쯤).
 * 어림: 문짝 수와 너비, 모서리 철문의 쓰임, 난간과 파라솔에 가린 창 하나, 북쪽 날개의 동쪽 벽 창 간격
 */
export function buildCourt(b: Builder, h: { field: number; deck: number; roof: number }) {
  const { x: X, z: Z, east: E, south: S } = COURT, y0 = h.field, y1 = h.deck - 1.6, tall = y1 - y0, w = '#5f676b'
  const row = Array.from({ length: 9 }, (): [number, 'b' | 'w'][] => [[.9, 'b'], [.55, 'w']]).flat()
  fins(b, [X, Z], [X, S], y0, y1, 'slot', [X - 5, 350], { cells: [[3.4, 'b'], [.7, 'w'], [2.45, 'b'], ...row, [.9, 'b']] })
  fins(b, [X, Z], [E, Z], y0, y1, 'slot', [-371, Z - 5], { cells: [[.35, 'b'], [.65, 'w'], [.95, 'b'], [.6, 'w'], [1.05, 'b'], [.6, 'w'], [.9, 'b'], [.65, 'w'], [.85, 'b']] })
  fins(b, [E, Z], [E, 317.6], y0, y1, 'slot', [E - 5, 330])
  // 유리 입구: 위에 고정창 네 칸, 아래 두 짝 문과 안내 종이
  { const z = Z + 5.5, wide = 2.1, head = 2.22; b.box(.06, tall, wide, X + .05, (y0 + y1) / 2, z, GLASS); for (let i = 0; i <= 4; i++) b.box(.12, tall - head, .06, X + .1, y0 + (head + tall) / 2, z - wide / 2 + wide * i / 4, '#8d9598'); b.box(.14, .08, wide, X + .1, y0 + head, z, '#8d9598')
    for (const e of [-1, 1]) b.box(.26, tall, .1, X + .13, (y0 + y1) / 2, z + e * (wide / 2 + .03), FIN); leaves(b, [X + .09, z], y0, Math.PI / 2, { w: .96, h: 2.12 }) }
  // 모서리 철문
  { const z = Z + 1.45; b.box(.1, tall, 1.1, X + .03, (y0 + y1) / 2, z, w); b.box(.06, 2.1, .9, X + .1, y0 + 1.06, z, '#474e52'); b.box(.08, .05, .14, X + .16, y0 + 1.05, z + .33, '#c9cecf') }
  for (const z of [343.5, 347.5, 351.5, 355.5]) b.add(new THREE.CylinderGeometry(.1, .1, .03, 12).translate(X + .6, y1 - .005, z), '#f0eee2')
  // 윗마당 뒤 4층 벽: 접힌 잿빛 철판 사이로 좁은 창
  folds(b, [-378.4, 310.8], [-377, 361.6], h.deck, h.roof - 1.7, 1.35, .94, [7.5, 11.3])
  // 그 벽 가운데, 가로지르는 길 맞은편의 유리 입구: 두 짝 문과 옆 유리, 위 고정창. 2025년 거리뷰에서 잰 자리
  glassDoors(b, [-378.15, 318.4], [-378.05, 322], [0, 3.6], h.deck, h.roof - 1.7, 1, 1.08)
}
/** 벽 한 면의 유리 문간. p에서 q로 갈 때 바깥은 [uz, -ux] 쪽. [s0, s1]은 p에서 잰 자리, pairs는 두 짝 문의 수, at은 문 가운데(없으면 문간 가운데).
 *  위는 고정창, 문 사이는 붙박이 유리. 유리 색과 은빛 틀, 붙은 종이는 거리뷰. 짝 수는 어림 */
export function glassDoors(b: Builder, p: Point, q: Point, [s0, s1]: [number, number], y0: number, y1: number, pairs: number, at = (s0 + s1) / 2) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n: Point = [u[1], -u[0]], yaw = Math.atan2(n[0], n[1]), head = 2.24, w = .94, gap = pairs > 1 ? Math.min(.85, (s1 - s0 - pairs * w * 2) / pairs) : 0, tone = '#aeb5b6'
  const put = (a: number, c: number, out: number, thick: number, v0: number, v1: number, color: string) => { const m = (a + c) / 2; b.box(Math.abs(c - a), v1 - v0, thick, p[0] + u[0] * m + n[0] * out, (v0 + v1) / 2, p[1] + u[1] * m + n[1] * out, color, yaw) }
  put(s0, s1, .04, .1, y0 - .1, y1, '#33454a'); for (const v of [y0 + head, y1 - .05]) put(s0, s1, .13, .12, v, v + .08, tone); put(s0, s1, .13, .12, y0, y0 + .1, tone)
  const posts = [s0 + .04, s1 - .04]; for (let i = 0; i < pairs; i++) { const m = at + (i - (pairs - 1) / 2) * (w * 2 + gap); posts.push(m - w - .05, m + w + .05); put(m, m + .06, .13, .1, y0 + head, y1, tone) }
  for (const s of posts) put(s - .04, s + .04, .14, .14, y0, y1, tone)
  leaves(b, [p[0] + u[0] * at + n[0] * .1, p[1] + u[1] * at + n[1] * .1], y0, yaw, { pairs, w, h: 2.14, gap })
}
/** 4층 벽: 잿빛 판 사이로 바닥부터 처마까지 선 유리. p에서 q로 갈 때 왼쪽이 바깥. pitch 간격, plate 판 너비 */
function folds(b: Builder, p: Point, q: Point, y0: number, y1: number, pitch: number, plate: number, /** 비울 자리 */ hole?: [number, number]) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], yaw = -Math.atan2(u[1], u[0]), n = Math.round(d / pitch), step = d / n
  const put = (s: number, out: number, long: number, thick: number, tone: string) => b.box(long, y1 - y0, thick, p[0] + u[0] * s + u[1] * out, (y0 + y1) / 2, p[1] + u[1] * s - u[0] * out, tone, yaw)
  put(d / 2, .04, d, .06, GLASS)
  for (let i = 0; i < n; i++) { const s = i * step; if (hole && s + plate > hole[0] && s < hole[1]) continue; put(s + plate / 2, .12, plate, .16, '#8b9296'); for (const e of [.04, plate - .04]) put(s + e, .24, .08, .2, '#a0a6a8') }
}
/** 4층의 주차장 쪽 벽과 북쪽 벽. 2025년 거리뷰. 돌벽 사이 유리문 한 곳(위 고정창, 아래 두 짝), 좁은 창 둘, 남쪽으로 촘촘한 세로 판 */
export function buildUpper(b: Builder, y: number, top: number) {
  const X = (z: number) => -411.2 + (z - 312.6) * .028, foot = y - .7, tall = top - foot, mid = (foot + top) / 2, head = 2.3
  const post = (z: number, w: number, out: number, tone: string) => b.box(out, tall, w, X(z) - out / 2, mid, z, tone)
  for (const [z0, z1] of [[312.4, 315], [323, 329.2]]) post((z0 + z1) / 2, z1 - z0, .32, '#858a89')
  post(319, 8, .1, '#858a89'); for (const [z, w] of [[315.55, .9], [317.5, .5]]) { post(z, w, .14, GLASS); b.box(.18, .07, w, X(z) - .09, y + head, z, '#5b686b') }
  for (const z of [316.15, 317.1, 317.9, 318.95, 321.35, 322.1, 322.8]) post(z, .16, .5, '#969a98')
  post(320.15, 2.1, .14, GLASS); for (const z of [319.15, 319.8, 320.5, 321.15]) b.box(.1, top - y - head, .06, X(z) - .17, (y + head + top) / 2, z, '#aeb4b4'); b.box(.12, .1, 2.1, X(320) - .18, y + head, 320.15, '#aeb4b4')
  leaves(b, [X(320) - .19, 320.15], y, -Math.PI / 2, { w: .94, h: 2.2 })
  folds(b, [X(361.8), 361.8], [X(329.2), 329.2], y - .3, top, 1.1, .75); folds(b, [-407.6, 312.42], [-378.6, 310.8], y - .3, top, 2.3, 1)
}
