import * as THREE from 'three'
import type { Vec } from './cat'

/** 고양이마다의 털빛. 자리는 서 있을 때의 몸(rest)으로 잰다: 앞 +z, 왼쪽 +x, 등 높이 .3, 배 높이 .13.
 *  머리는 머리 가운데가 원점이고 정수리가 .05, 턱이 -.035 */
export interface Coat { body: (q: Vec) => Tone; head: (q: Vec) => Tone; tail: (t: number, q: Vec) => Tone; eye: string; nose: string; /** 살집, 볼살, 꼬리털 */ plump: number; cheek: number; brush: number; size: number }

const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const smooth = (t: number) => t * t * (3 - 2 * t)
function noise(x: number, y: number, z: number) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k), l = (a: number, b: number, t: number) => a + (b - a) * t; return l(l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) }
/** 가운데가 0인 얼룩. size는 얼룩의 크기(m) */
const blot = ([x, y, z]: Vec, size: number, seed = 0) => (noise(x / size + seed, y / size, z / size) * .65 + noise(x / size * 2.1 + seed, y / size * 2.1, z / size * 2.1) * .35 - .5) * 2
/** 공 모양 무늬 안이면 양수. 가장자리는 얼룩으로 흔든다 */
const patch = (q: Vec, at: Vec, r: Vec, rough = .3, seed = 0) => 1 - Math.hypot((q[0] - at[0]) / r[0], (q[1] - at[1]) / r[1], (q[2] - at[2]) / r[2]) + blot(q, .022, seed) * rough
/** 빛의 세기로 바꾼 색 */
export type Tone = readonly [number, number, number]
const ink = (hex: string): Tone => { const c = new THREE.Color(hex); return [c.r, c.g, c.b] }
const mix = (a: Tone, b: Tone, t: number): Tone => t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const edge = (v: number, soft = .16) => Math.max(0, Math.min(1, v / soft + .5))

const WHITE = ink('#f3eee4'), GINGER = ink('#b9783f'), PALE = ink('#cd9b66'), INK = ink('#2a211d'), BROWN = ink('#5a4332'), SKIN = ink('#b98a7c')
/** 띵냥이: 삼색. 사진 여덟 장(2023~2026년)에서 본 것.
 *  얼굴 가운데와 오른뺨은 주황, 정수리와 왼눈 둘레는 검정, 주둥이와 턱과 가슴과 배와 발은 하양. 왼앞다리는 주황에 손목 검은 점, 오른앞다리는 검정. 등은 주황과 검정이 섞이고 꼬리는 짙은 갈색.
 *  어림: 오른쪽 옆구리의 무늬 자리 */
const DDING: Coat = {
  body(q) {
    const [x, y, z] = q, mottle = blot(q, .03, 3), fleck = blot([x, y, z * .45], .009, 9)
    let c = mix(GINGER, PALE, edge(blot(q, .05, 5) + (.2 - y) * 4, .8)); c = mix(c, BROWN, edge(fleck * .9 + mottle * .7 + (y - .25) * 7 - .02, .5) * .9)
    const black = Math.max(patch(q, [.07, .215, -.03], [.055, .075, .05], .5, 1), patch(q, [.065, .19, -.135], [.045, .035, .035], .5, 2), patch(q, [-.07, .22, -.07], [.05, .07, .05], .5, 4), patch(q, [0, .3, .05], [.05, .03, .06], .6, 6), patch(q, [-.055, .215, .15], [.06, .085, .06], .35, 7), patch(q, [-.02, .29, .19], [.055, .05, .05], .4, 8), patch(q, [.02, .275, -.17], [.05, .035, .04], .6, 11))
    c = mix(c, mix(INK, BROWN, edge(fleck - .5, .5) * .8), edge(black + fleck * .22, .3))
    if (z > .04 && y < .17) c = x < 0 ? mix(INK, BROWN, edge(fleck - .2, .5) * .5) : mix(GINGER, PALE, .25)
    if (x > 0 && z > .06) c = mix(c, INK, edge(patch(q, [.055, .066, .11], [.018, .013, .02], .2, 3), .3))
    const under = Math.max(patch(q, [0, .195, .215], [.046, .085, .055], .25, 13), patch(q, [0, .262, .23], [.036, .05, .06], .2, 14), patch(q, [0, .125, -.01], [.055, .05, .17], .25, 13))
    c = mix(c, WHITE, edge(under, .35)); const sock = z > 0 ? .046 : .088
    return mix(c, WHITE, edge((sock + blot(q, .02, 15) * .012 - y) * 60, .8))
  },
  head(q) {
    const [, y, z] = q, n = blot(q, .012, 21)
    let c = mix(INK, BROWN, edge(blot(q, .008, 22) - .25, .4) * .7)
    const blaze = Math.max(patch(q, [-.016, .013, .045], [.0185, .034, .03], .28, 23), patch(q, [-.04, -.012, .02], [.03, .026, .035], .3, 24), patch(q, [.036, -.012, .026], [.022, .017, .028], .5, 25))
    c = mix(c, mix(GINGER, PALE, edge(n + .1, .6)), edge(blaze, .25)); if (z < -.01 && y > 0) c = mix(c, GINGER, edge(blot(q, .02, 26) - .35, .4) * .7)
    c = mix(c, WHITE, edge(Math.max(patch(q, [0, -.021, .05], [.0245, .0155, .026], .16, 27), patch(q, [0, -.045, .015], [.045, .02, .05], .2, 28), patch(q, [-.002, -.006, .055], [.006, .012, .012], .2)), .22))
    return ear(q, c, ink('#7d5a4e'))
  },
  tail: (t, q) => mix(mix(INK, BROWN, edge(blot(q, .014, 31) + .1, .7)), GINGER, edge(blot(q, .02, 33) - .45 - t * .3, .3) * .7),
  eye: '#b7a548', nose: '#c67f77', plump: 1.16, cheek: 1.08, brush: 1.05, size: 1.06,
}
/** 귓속 살빛 */
function ear([x, y, z]: Vec, c: Tone, skin = SKIN) { return y > .034 && z > -.003 && Math.hypot((Math.abs(x) - .0405) / .0115, (y - .05) / .0185) < 1 ? mix(c, skin, .8) : c }
export const COATS = { dding: DDING }
export type CoatId = keyof typeof COATS
