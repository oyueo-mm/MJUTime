import type { Point } from './campus'
import type { Kit } from './yards'

/** 종합관 남쪽 벽선. x에서의 z */
const face = (x: number) => 287.7 - .0458 * (x + 298.1)
const TURN = .0458, CREAM = '#e3d8bb', PILLAR = '#dcdddb', GRANITE = '#c6b8a9', PALE = '#e4e2db', IRON = '#9aa1a2'

/** 종합관 앞: 파란 곡면 처마, 둥근 계단, 양쪽 경사로, 안으로 물러난 1층.
 *  자리는 항공사진, 높이는 거리뷰 다섯 방향에서 읽었다. 경사로의 안쪽 폭은 어림 */
export function humanMain(k: Kit) {
  const e = Math.min(k.y(-354, 296.4), k.y(-347, 296.4), k.y(-338, 296.4)), hall = e + 1.26, soffit = hall + 2.2, lip = hall + 3.35
  const put = (x: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => k.b.box(w, y1 - y0, t, x + d * .0458, (y0 + y1) / 2, face(x) + d, tone, TURN)
  // 1층: 기둥 사이로 물러난 창, 아래는 빈 그늘
  const x0 = -388.6, x1 = -299.6, mid = (x0 + x1) / 2, long = x1 - x0
  put(mid, .06, long, e - 1.4, hall - .7, .1, '#1b1d1f'); put(mid, .22, long, hall - .72, hall - .12, .44, CREAM); put(mid, .05, long, hall - .12, soffit + .15, .1, '#54585b'); put(mid, .2, long, soffit + .1, lip - .1, .4, CREAM)
  for (let x = -335.7 - 3.65 * 14; x < x1; x += 3.65) {
    const door = x > -351 && x < -340; put(x, .34, .72, e - 1, soffit + .2, .68, PILLAR); k.blocks.push({ ring: [[x - .36, face(x)], [x + .36, face(x)], [x + .36, face(x) + .7], [x - .36, face(x) + .7]], top: lip, bottom: e - 1 })
    const c = x + 1.825; if (c > x1 - 1) continue
    if (door) { put(c, .14, 2.9, hall, soffit, .1, '#54777a'); for (let i = 0; i <= 3; i++) put(c - 1.45 + i * .967, .2, .06, hall, soffit, .08, '#c3c9ca'); for (const y of [.12, 1.05, 2.1]) put(c, .2, 2.9, hall + y - .03, hall + y + .03, .07, '#c3c9ca') }
    else { put(c, .12, 2.5, hall + .55, hall + 1.9, .08, '#32454a'); for (const s of [-1.25, 0, 1.25]) put(c + s, .17, .05, hall + .55, hall + 1.9, .05, '#aeb5b6'); for (const y of [.55, 1.9]) put(c, .17, 2.5, hall + y - .03, hall + y + .03, .05, '#aeb5b6'); if (Math.round(x) % 3 === 0) for (let i = 1; i < 10; i++) put(c - 1.25 + i * .25, .2, .025, hall + .55, hall + 1.9, .03, '#8d9495') }
  }
  // 처마: 앞끝에서 벽 쪽으로 둥글게 말려 들어간다
  { const west = -357.75, east = -335, deep = 2.25, n = 9, at = (i: number, side: 0 | 1): [number, number, number] => { const a = i / n * Math.PI / 2, d = .1 + (deep - .1) * Math.cos(a), x = side ? east - .95 * Math.sin(a) : west + .95 * Math.sin(a); return [x + d * .0458, lip - .14 - (lip - .14 - soffit) * Math.sin(a), face(x) + d] }
    const tones = ['#2d6484', '#2b6080', '#295b7a', '#265573', '#244f6b', '#214963', '#1e435b', '#1c3e54', '#1a394e']
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)]; k.face([a, b, c, d], tones[i]); for (const s of [0, 1] as const) { const p = at(i, s), q = at(i + 1, s), up = (v: [number, number, number]): [number, number, number] => [v[0], lip - .14, v[2]]; k.face([p, q, up(q), up(p)], '#264f69') } }
    put((west + east) / 2, deep / 2 + .02, east - west, lip - .14, lip, deep + .1, '#a9bac3'); put((west + east) / 2, deep + .06, east - west + .06, lip - .17, lip + .02, .06, '#5d98ba') }
  // 둥근 계단 일곱 단
  const rounded = (o: number): Point[] => { const w = -354.7 + o, r = 2.5 - o * .55, s = 295.55 - o, t = 294.75 - o, q = -338.1 - o, ring: Point[] = [[w, 292]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; ring.push([w + r - r * Math.cos(a), s - r + r * Math.sin(a)]) } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; ring.push([q - r + r * Math.sin(a), t - r + r * Math.cos(a)]) } ring.push([q, 291.6]); return ring }
  for (let i = 0; i < 7; i++) { const ring = rounded(i * .33), y = e + (i + 1) * .18; k.b.volume(ring, e - 1, y - .035, i % 2 ? '#b9ab9c' : '#b3a596'); k.b.volume(ring, y - .035, y, i % 2 ? GRANITE : '#cbbdae'); k.blocks.push({ ring, top: y, bottom: e - 1 }); k.deck(ring, () => y) }
  { const pad: Point[] = [[-356.4, face(-356.4)], [-356.4, 293.4], [-352.9, 293.4], [-340.4, 292.7], [-338.3, 292.1], [-338.3, face(-338.3)]]; k.b.volume(pad, e - 1, hall + .012, '#77757c'); k.deck(pad, () => hall + .012); k.blocks.push({ ring: pad, top: hall + .012, bottom: e - 1 }); for (let i = 0; i < 26; i++) put(-354.9 + i * .64, 1.75, .3, hall + .012, hall + .02, 2.6, i % 2 ? '#8d8184' : '#6c6d76') }
  // 서쪽 경사로: 바깥으로 갔다가 돌아서 오른다
  { const turnAt = e + .6, low: Point[] = [[-363.9, 294], [-356.4, 293.8], [-356.4, 295.2], [-363.9, 295.5]], up: Point[] = [[-363.9, face(-363.9) + .7], [-356.3, face(-356.3) + .7], [-356.3, 293.5], [-363.9, 293.8]], lift = (x: number) => e + .02 + .6 * Math.min(1, Math.max(0, (-356.4 - x) / 6)), rise = (x: number) => turnAt + .66 * Math.min(1, Math.max(0, (x + 362.4) / 6)), tone = '#b3afa6'
    for (const [ring, y] of [[low, lift], [up, rise]] as const) { const at = [-363.9, -362.4, -356.4]; for (let i = 1; i < 3; i++) { const a = at[i - 1], c = at[i], zs = (x: number, far: number) => { const f = (x + 363.9) / 7.5, [p, q] = far ? [ring[3], ring[2]] : [ring[0], ring[1]]; return p[1] + (q[1] - p[1]) * f }; k.face([[a, y(a), zs(a, 0)], [c, y(c), zs(c, 0)], [c, y(c), zs(c, 1)], [a, y(a), zs(a, 1)]], tone) } k.deck(ring, x => y(x)) }
    k.face([[-363.9, turnAt, 293.6], [-362.4, turnAt, 293.6], [-362.4, turnAt, 294.2], [-363.9, turnAt, 294.2]], tone); k.deck([[-363.9, 293.5], [-362.4, 293.5], [-362.4, 294.3], [-363.9, 294.3]], () => turnAt)
    k.lean([-364.05, 295.75], [-356.4, 295.4], .3, e + 1.35, e + 1.3, PALE, undefined, { from: e - 1 }); k.lean([-364.05, 291.2], [-364.05, 295.8], .3, e + 1.4, e + 1.35, PALE, undefined, { from: e - 1 }); k.lean([-362.3, 293.95], [-355.4, 293.64], .28, turnAt + .5, hall + .55, PALE, undefined, { from: e - 1, rail: IRON }); k.lean([-355.4, 293.64], [-352.7, 293.5], .28, hall + .55, hall + .5, PALE, undefined, { from: e - 1 }); k.lean([-340.6, 292.75], [-338.25, 292.15], .24, hall + .14, hall + .12, PALE, undefined, { from: e - 1, rail: IRON }) }
  // 동쪽 경사로: 길 쪽으로 휘며 내려간다. 앞은 장애인 주차 한 칸
  { const near: Point[] = [[-338.3, 290.5], [-333.6, 289.95], [-330.2, 290.6], [-327.9, 292.5]], far: Point[] = [[-338.3, 292.1], [-333.6, 291.25], [-330.9, 292.1], [-329.2, 293.6]], ys = [hall, e + .72, e + .28, k.y(-328.6, 293.1) + .03]
    for (let i = 0; i < 3; i++) { const ring: Point[] = [near[i], near[i + 1], far[i + 1], far[i]], a = (near[i][0] + far[i][0]) / 2, c = (near[i + 1][0] + far[i + 1][0]) / 2; k.face([[...near[i], 0], [...near[i + 1], 0], [...far[i + 1], 0], [...far[i], 0]].map(([x, z], j): [number, number, number] => [x, j === 0 || j === 3 ? ys[i] : ys[i + 1], z]) as [number, number, number][], '#b3afa6'); k.deck(ring, x => ys[i] + (ys[i + 1] - ys[i]) * Math.max(0, Math.min(1, (x - a) / (c - a)))); k.lean(far[i], far[i + 1], .22, ys[i] + .12, ys[i + 1] + .12, PALE, undefined, { from: e - 1, rail: IRON }); k.lean(near[i], near[i + 1], .16, ys[i] + .1, ys[i + 1] + .1, PALE, undefined, { from: e - 1, rail: IRON }) } }
  { const box: Point[] = [[-337.6, 292.9], [-333.1, 291.9], [-333.1, 294.3], [-337.6, 294.9], [-337.6, 292.9]], white = '#eeeeea'; k.strip(box, .12, white); k.strip([[-337.6, 294], [-333.1, 293.3]], .12, white); for (let i = 0; i < 5; i++) k.strip([[-337.3 + i * .9, 294.05 - i * .14], [-336.7 + i * .9, 294.7 - i * .1]], .14, white)
    k.strip([[-336, 293.1], [-335.9, 293.6]], .13, white); k.strip([[-336, 293.35], [-335.3, 293.25], [-335, 293.6]], .11, white); k.strip([[-336.3, 293.4], [-336.2, 293.75], [-335.7, 293.8]], .1, white) }
}
