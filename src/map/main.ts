import * as THREE from 'three'
import type { Point } from './campus'
import { slab } from './works'
import { leaves } from './entry'
import type { Kit } from './yards'

/** 종합관 남쪽 벽선. x에서의 z */
const face = (x: number) => 287.7 - .0458 * (x + 298.1)
const TURN = .0458, CREAM = '#e3d8bb', PILLAR = '#dcdddb', GRANITE = '#bdb2a6', PALE = '#e4e2db', IRON = '#9aa1a2'

/** 종합관 앞: 파란 곡면 처마, 둥근 계단, 양쪽 경사로, 안으로 물러난 1층.
 *  자리는 항공사진, 높이는 거리뷰 다섯 방향에서 읽었다. 경사로의 안쪽 폭은 어림 */
export function humanMain(k: Kit) {
  const e = Math.min(k.y(-354, 296.4), k.y(-347, 296.4), k.y(-338, 296.4)), hall = e + 1.26, soffit = hall + 2.2, lip = hall + 3.35
  const put = (x: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => k.b.box(w, y1 - y0, t, x + d * .0458, (y0 + y1) / 2, face(x) + d, tone, TURN)
  // 1층: 기둥 사이로 물러난 창, 아래는 빈 그늘
  const x0 = -390, x1 = -304.1, mid = (x0 + x1) / 2, long = x1 - x0
  put(mid, .06, long, e - 1.4, hall - .7, .1, '#1b1d1f'); put(mid, .22, long, hall - .72, hall - .12, .44, CREAM); put(mid, .05, long, hall - .12, soffit + .15, .1, '#54585b'); put(mid, .2, long, soffit + .1, lip - .1, .4, CREAM)
  for (let g = 0; g <= 16; g++) { // 기둥은 위층 파란 칸 바로 아래, 5.33m 간격
    const x = -389.71 + g * 5.324
    const door = g === 7 || g === 8; put(x, .34, .72, e - 1, soffit + .2, .68, PILLAR); k.blocks.push({ ring: [[x - .36, face(x)], [x + .36, face(x)], [x + .36, face(x) + .7], [x - .36, face(x) + .7]], top: lip, bottom: e - 1 })
    const c = x + 2.662; if (g === 16) continue
    if (door) { put(c, .14, 4.5, hall, soffit, .1, '#54777a'); for (let i = 0; i <= 4; i++) put(c - 2.25 + i * 1.125, .2, .06, hall, soffit, .08, '#c3c9ca'); for (const y of [.12, 1.05, 2.1]) put(c, .2, 4.5, hall + y - .03, hall + y + .03, .07, '#c3c9ca'); leaves(k.b, [c + .25 * TURN, face(c) + .25], hall, TURN, { pairs: 2, w: .96, h: 2.03, gap: .3, note: g === 7 }) }
    else { put(c, .12, 3.8, hall + .55, hall + 1.9, .08, '#32454a'); for (const s of [-1.9, -.63, .63, 1.9]) put(c + s, .17, .05, hall + .55, hall + 1.9, .05, '#aeb5b6'); for (const y of [.55, 1.9]) put(c, .17, 3.8, hall + y - .03, hall + y + .03, .05, '#aeb5b6'); if (g % 3 === 0) for (let i = 1; i < 15; i++) put(c - 1.9 + i * .253, .2, .025, hall + .55, hall + 1.9, .03, '#8d9495') }
  }
  // 처마: 앞끝에서 벽 쪽으로 둥글게 말려 들어간다
  { const west = -357.75, east = -335, deep = 2.25, n = 9, at = (i: number, side: 0 | 1): [number, number, number] => { const a = i / n * Math.PI / 2, d = .1 + (deep - .1) * Math.cos(a), x = side ? east - .95 * Math.sin(a) : west + .95 * Math.sin(a); return [x + d * .0458, lip - .14 - (lip - .14 - soffit) * Math.sin(a), face(x) + d] }
    const tones = ['#466a86', '#436682', '#40627d', '#3d5e78', '#3a5972', '#37546c', '#344f65', '#314a5e', '#2e4658']
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)]; k.face([a, b, c, d], tones[i]); for (const s of [0, 1] as const) { const p = at(i, s), q = at(i + 1, s), up = (v: [number, number, number]): [number, number, number] => [v[0], lip - .14, v[2]]; k.face([p, q, up(q), up(p)], '#264f69') } }
    put((west + east) / 2, deep / 2 + .02, east - west, lip - .14, lip, deep + .1, '#a9bac3'); put((west + east) / 2, deep + .06, east - west + .06, lip - .17, lip + .02, .06, '#6b9dbd') }
  // 둥근 계단 일곱 단
  const rounded = (o: number): Point[] => { const w = -354.7 + o, r = 2.5 - o * .55, s = 295.55 - o, t = 294.75 - o, q = -338.1 - o, ring: Point[] = [[w, 292]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; ring.push([w + r - r * Math.cos(a), s - r + r * Math.sin(a)]) } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; ring.push([q - r + r * Math.sin(a), t - r + r * Math.cos(a)]) } ring.push([q, 291.6]); return ring }
  for (let i = 0; i < 7; i++) { const ring = rounded(i * .33), y = e + (i + 1) * .18; k.b.volume(ring, e - 1, y - .035, i % 2 ? '#a69b8f' : '#a0958a'); k.b.volume(ring, y - .035, y, i % 2 ? GRANITE : '#c4b9ad'); k.blocks.push({ ring, top: y, bottom: e - 1 }); k.deck(ring, () => y) }
  { const pad: Point[] = [[-356.4, face(-356.4)], [-356.4, 293.4], [-352.9, 293.4], [-340.4, 292.7], [-338.3, 292.1], [-338.3, face(-338.3)]]; k.b.volume(pad, e - 1, hall + .012, '#77757c'); k.deck(pad, () => hall + .012); k.blocks.push({ ring: pad, top: hall + .012, bottom: e - 1 }); put(-346.8, 1.8, 16.2, hall + .012, hall + .02, 2.5, '#6d7482'); for (let i = 0; i <= 40; i++) put(-354.9 + i * .405, 1.8, i % 5 ? .045 : .09, hall + .02, hall + .026, 2.5, i % 5 ? '#868d9b' : '#8a6e74'); for (let i = 0; i <= 6; i++) put(-346.8, .55 + i * .416, 16.2, hall + .02, hall + .026, .045, '#868d9b') }
  // 서쪽 경사로: 바깥으로 갔다가 돌아서 오른다
  { const turnAt = e + .6, low: Point[] = [[-363.9, 294], [-356.4, 293.8], [-356.4, 295.2], [-363.9, 295.5]], up: Point[] = [[-363.9, face(-363.9) + .7], [-356.3, face(-356.3) + .7], [-356.3, 293.5], [-363.9, 293.8]], lift = (x: number) => e + .02 + .6 * Math.min(1, Math.max(0, (-356.4 - x) / 6)), rise = (x: number) => turnAt + .66 * Math.min(1, Math.max(0, (x + 362.4) / 6)), tone = '#b3afa6'
    for (const [ring, y] of [[low, lift], [up, rise]] as const) { const at = [-363.9, -362.4, -356.4]; for (let i = 1; i < 3; i++) { const a = at[i - 1], c = at[i], zs = (x: number, far: number) => { const f = (x + 363.9) / 7.5, [p, q] = far ? [ring[3], ring[2]] : [ring[0], ring[1]]; return p[1] + (q[1] - p[1]) * f }; k.face([[a, y(a), zs(a, 0)], [c, y(c), zs(c, 0)], [c, y(c), zs(c, 1)], [a, y(a), zs(a, 1)]], tone) } k.deck(ring, x => y(x)) }
    k.face([[-363.9, turnAt, 293.6], [-362.4, turnAt, 293.6], [-362.4, turnAt, 294.2], [-363.9, turnAt, 294.2]], tone); k.deck([[-363.9, 293.5], [-362.4, 293.5], [-362.4, 294.3], [-363.9, 294.3]], () => turnAt)
    k.lean([-364.05, 295.75], [-356.4, 295.4], .3, e + 1.35, e + 1.3, PALE, undefined, { from: e - 1 }); k.lean([-364.05, 291.2], [-364.05, 295.8], .3, e + 1.4, e + 1.35, PALE, undefined, { from: e - 1 }); k.lean([-362.3, 293.95], [-355.4, 293.64], .28, turnAt + .72, hall + .9, PALE, undefined, { from: e - 1 }); k.lean([-355.4, 293.64], [-353.6, 293.55], .28, hall + .9, hall + .92, PALE, undefined, { from: e - 1 }); // 벽에 붙은 손잡이: 안쪽 담 앞면은 서쪽으로, 건물 쪽 뒷담은 동쪽으로 오른다
    { const b0: Point = [-364, face(-364) + .46], b1: Point = [-356.3, face(-356.3) + .46]; k.lean(b0, b1, .22, turnAt + .95, hall + 1, PALE, undefined, { from: e - 1 })
      const grip = (p: Point, q: Point, y0: number, y1: number) => { k.b.add(slab(p, q, .045, [y0, y1], [y0 + .045, y1 + .045]), IRON); for (let i = 0; i <= 5; i++) { const f = (i + .3) / 5.6; k.b.box(.03, .1, .1, p[0] + (q[0] - p[0]) * f, y0 + (y1 - y0) * f - .04, p[1] + (q[1] - p[1]) * f - .05, IRON) } }
      grip([-362.2, 294.17], [-356.6, 293.92], e + 1.12, e + .82); grip([-363.8, face(-363.8) + .66], [-356.4, face(-356.4) + .66], turnAt + .82, hall + .86) }
    k.lean([-340.6, 292.75], [-338.25, 292.15], .24, hall + .14, hall + .12, PALE, undefined, { from: e - 1, rail: IRON }) }
  // 동쪽 경사로: 길 쪽으로 휘며 내려간다. 앞은 장애인 주차 한 칸
  { const near: Point[] = [[-338.3, 290.5], [-333.6, 289.95], [-330.2, 290.6], [-327.9, 292.5]], far: Point[] = [[-338.3, 292.1], [-333.6, 291.25], [-330.9, 292.1], [-329.2, 293.6]], ys = [hall, e + .72, e + .28, k.y(-328.6, 293.1) + .03]
    for (let i = 0; i < 3; i++) { const ring: Point[] = [near[i], near[i + 1], far[i + 1], far[i]], a = (near[i][0] + far[i][0]) / 2, c = (near[i + 1][0] + far[i + 1][0]) / 2; k.face([[...near[i], 0], [...near[i + 1], 0], [...far[i + 1], 0], [...far[i], 0]].map(([x, z], j): [number, number, number] => [x, j === 0 || j === 3 ? ys[i] : ys[i + 1], z]) as [number, number, number][], '#b3afa6'); k.deck(ring, x => ys[i] + (ys[i + 1] - ys[i]) * Math.max(0, Math.min(1, (x - a) / (c - a)))); k.lean(far[i], far[i + 1], .22, ys[i] + .12, ys[i + 1] + .12, PALE, undefined, { from: e - 1, rail: IRON }); k.lean(near[i], near[i + 1], .16, ys[i] + .1, ys[i + 1] + .1, PALE, undefined, { from: e - 1, rail: IRON }) } }
  { const box: Point[] = [[-337.6, 292.9], [-333.1, 291.9], [-333.1, 294.3], [-337.6, 294.9], [-337.6, 292.9]], white = '#eeeeea'; k.strip(box, .12, white); k.strip([[-337.6, 294], [-333.1, 293.3]], .12, white); for (let i = 0; i < 5; i++) k.strip([[-337.3 + i * .9, 294.05 - i * .14], [-336.7 + i * .9, 294.7 - i * .1]], .14, white)
    k.strip([[-336, 293.1], [-335.9, 293.6]], .13, white); k.strip([[-336, 293.35], [-335.3, 293.25], [-335, 293.6]], .11, white); k.strip([[-336.3, 293.4], [-336.2, 293.75], [-335.7, 293.8]], .1, white) }
  street(k)
}

/** 벽을 따라 낮게 깎은 울타리 */
export const MAIN_HEDGES: { line: Point[]; size: number }[] = [{ line: [[-386, 292.9], [-366.6, 292]], size: .8 }, { line: [[-327, 290.2], [-303, 289.1]], size: .8 }]
/** 하얀 쇠 탁자와 의자 넷 */
function cafe(k: Kit, x: number, z: number, turn: number) {
  const y = k.y(x, z), add = (g: THREE.BufferGeometry, tone: string) => k.b.add(g, tone), white = '#eef0ee', wire = '#d3d8d7'
  add(new THREE.CylinderGeometry(.52, .52, .035, 18).translate(x, y + .73, z), white); add(new THREE.CylinderGeometry(.03, .03, .72, 6).translate(x, y + .36, z), wire); for (let i = 0; i < 3; i++) k.b.box(.55, .03, .05, x, y + .04, z, wire, i * 1.05)
  for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2 + (i % 2 ? .18 : -.12), far = .88 + (i * 7 % 3) * .07, ux = Math.sin(a), uz = Math.cos(a), cx = x + ux * far, cz = z + uz * far, cy = k.y(cx, cz), at = (s: number, f: number): Point => [cx + uz * s + ux * f, cz - ux * s + uz * f]
    k.b.box(.42, .025, .42, cx, cy + .44, cz, white, a); for (const s of [-.21, .21]) { for (const f of [-.18, .2]) { const [px, pz] = at(s, f); k.b.box(.025, f > 0 ? .84 : .64, .025, px, cy + (f > 0 ? .42 : .32), pz, wire, a) } const [px, pz] = at(s, .01); k.b.box(.035, .025, .42, px, cy + .64, pz, white, a) }
    for (const h of [.6, .72, .84]) { const [px, pz] = at(0, .21); k.b.box(.44, h > .8 ? .05 : .03, .025, px, cy + h, pz, white, a) } }
}
/** 가로수길: 구멍 뚫린 배수로와 풀 띠, 돌턱, 자갈 도랑, 탁자, 검은 돌 화분. 차례는 2025년 거리뷰, 탁자 자리는 어림 */
function street(k: Kit) {
  const south: Point[] = [[-402, 302.2], [-385, 301.3], [-366, 300.2], [-345, 299.4], [-320, 297.4], [-300, 296.2]], by = (d: number) => south.map(([x, z]): Point => [x, z + d])
  k.strip(by(-.1), .56, '#b9b8b1'); k.strip(by(.3), .24, '#6c7a4c'); k.strip(by(.56), .22, '#c8c4ba', .12); k.strip(by(.88), .38, '#77787a', .05); k.strip(by(-.1), .34, '#83847f', .026)
  for (let i = 1; i < south.length; i++) { const [a, c] = [south[i - 1], south[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(d / .5), turn = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f - .1, y = k.y(x, z) + .036; k.b.box(.03, .012, .34, x, y, z, '#4c4d4b', turn); for (const s of [-.09, 0, .09]) k.b.box(.4, .008, .025, x + Math.sin(turn) * s + .25 * Math.cos(turn), y, z + Math.cos(turn) * s - .25 * Math.sin(turn), '#5d5e5b', turn) } }
  for (const [i, x] of [-341.6, -335.4, -329.4, -327.4, -321.4, -319.2, -313.4, -311.4, -306, -299.4].entries()) cafe(k, x, 302.2 - (x + 341) * .034 + (i % 3 - 1) * .75, i * .7)
  for (const [x, z, w] of [[-353.2, 302.3, 3.3], [-338.6, 302.7, 2.2]]) { const y = k.y(x, z), h = w / 2; for (const [dx, dz, a, c] of [[0, -h, w, .26], [0, h, w, .26], [-h, 0, .26, w], [h, 0, .26, w]]) k.b.box(a + (a > c ? .26 : 0), .42, c, x + dx, y + .15, z + dz, '#4a4b4c'); k.b.box(w, .3, w, x, y + .1, z, '#8a7558'); k.solid(x, z, w + .26, w + .26, 0, y + .36, y - .5) }
  for (const [x, z] of [[-371.4, 301.7], [-311.2, 300.2]]) { const y = k.y(x, z); for (const s of [-.2, .2]) k.b.box(.05, .5, .3, x + s, y + .25, z, '#a3262a'); k.b.box(.5, .04, .4, x, y + .52, z, '#b52a2e'); k.b.box(.4, .3, .22, x, y + .3, z, '#7d1d20'); k.b.box(.44, .16, .03, x, y + .12, z - .17, '#e3c23c') } // 소화기 함
}
