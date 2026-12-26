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
/** 줄무늬 0~1. 등줄기 한 줄과 옆구리로 흘러내리는 줄, 다리의 고리. wide가 크면 굵게 소용돌이친다 */
function stripes(q: Vec, wide = 1, seed = 0) {
  const [x, y, z] = q, warp = blot(q, .06 * wide, seed) * 3.2 * wide + blot(q, .025, seed + 1) * 1.1
  if (y < .125) return edge(Math.sin(y * 190 + warp * .6) - .25 + blot(q, .02, seed + 2) * .5, .7) * .75
  const side = edge(Math.sin(z * 165 / wide + (y - .2) * 14 + warp) - .15 + blot([x, y * .6, z], .02, seed + 3) * 1.1, .8), spine = edge(1 - Math.abs(x) / .017 + blot(q, .02, seed + 4) * .4, .5) * edge((y - .24) * 30, 1)
  return Math.max(side * edge((y - .16) * 14, 1.2), spine)
}
/** 얼굴 줄무늬: 이마의 M, 눈꼬리에서 뺨으로 가는 줄 */
function mask([x, y, z]: Vec, seed = 0) {
  const a = Math.abs(x), wave = blot([x, y, z], .012, seed) * .3, brow = y > .016 ? edge(Math.cos(a * 330 - .3) - .15 + wave, .6) * edge((y - .016) * 60, 1) : 0
  return Math.max(brow, a > .03 && z < .045 ? edge(Math.sin((y + a * .25) * 330 + 1.2) - .35 + wave, .5) * .8 : 0)
}
/** 꼬리 고리 */
const rings = (t: number, q: Vec, n = 7) => edge(Math.sin(t * n * Math.PI * 2) + .1 + blot(q, .015, 41) * .5, .8)
/** 흰 주둥이와 턱, blaze는 콧등을 타고 오르는 흰 줄의 폭 */
const muzzle = (q: Vec, wide = 1, blaze = 0, seed = 50) => edge(Math.max(patch(q, [0, -.021, .05], [.027 * wide, .0175 * wide, .03], .16, seed), patch(q, [0, -.045, .015], [.045, .021, .05], .2, seed + 1), blaze ? patch(q, [0, .012, .05], [blaze, .036, .03], .2, seed + 2) : -1), .22)
/** 흰 가슴받이와 배. sock은 앞발과 뒷발 흰 양말의 높이 */
function bib(q: Vec, wide = 1, sock: [number, number] = [.05, .07], seed = 60) {
  const under = Math.max(patch(q, [0, .195, .215], [.046 * wide, .085, .06], .25, seed), patch(q, [0, .255, .235], [.034 * wide, .045, .05], .2, seed + 1), patch(q, [0, .122, -.01], [.058 * wide, .05, .18], .25, seed))
  return Math.max(edge(under, .35), edge(((q[2] > 0 ? sock[0] : sock[1]) + blot(q, .02, seed + 2) * .012 - q[1]) * 60, .8))
}
const ORANGE = ink('#c98548'), AMBER = ink('#9c5526'), SAND = ink('#dcae7a'), PINK = ink('#c9968a')

/** 홍차: 밀크티 빛과 하양. 등과 머리 위와 꼬리만 옅은 갈색, 옅은 줄 */
const MILK = ink('#d2b18a'), TEA = ink('#ae8259')
const HONGCHA: Coat = {
  body: q => mix(mix(MILK, TEA, stripes(q, 1.1, 71) * .45), WHITE, Math.max(bib(q, 1.25, [.13, .1]), edge((.17 - q[1]) * 22 + blot(q, .04, 72) * .8, .5))),
  head: q => ear(q, mix(mix(MILK, TEA, mask(q, 73) * .5), WHITE, muzzle(q, 1.25, .009)), PINK),
  tail: (t, q) => mix(MILK, TEA, rings(t, q) * .55),
  eye: '#b99a4e', nose: '#d3958a', plump: 1.04, cheek: 1, brush: 1, size: 1,
}
/** 고등어: 홍차와 남매. 어림: 사진을 못 찾아 이름대로 잿빛 바탕에 검은 줄, 흰 턱 */
const ASH = ink('#8d8170'), COAL = ink('#332c27'), DUST = ink('#b9ab95')
const GODEUNG: Coat = {
  body: q => mix(mix(mix(ASH, DUST, edge((.17 - q[1]) * 12 + blot(q, .05, 81) * .5, 1)), COAL, stripes(q, .8, 82) * .88), DUST, bib(q, .75, [.018, .018]) * .75),
  head: q => ear(q, mix(mix(ASH, COAL, mask(q, 83) * .85), WHITE, muzzle(q, .85) * .9)),
  tail: (t, q) => mix(ASH, COAL, t > .88 ? .95 : rings(t, q, 6) * .9),
  eye: '#a9a556', nose: '#a8665a', plump: 1.04, cheek: 1, brush: 1, size: 1,
}
/** 호동이: 얼굴 큰 치즈. 가슴받이와 주둥이가 하얗다 */
const HODONG: Coat = {
  body: q => mix(mix(mix(ORANGE, SAND, edge(blot(q, .05, 91), 1) * .5), AMBER, stripes(q, 1, 92) * .6), WHITE, bib(q, .95, [.05, .04])),
  head: q => ear(q, mix(mix(ORANGE, AMBER, mask(q, 93) * .6), WHITE, muzzle(q, 1.05)), PINK),
  tail: (t, q) => mix(ORANGE, AMBER, rings(t, q) * .65),
  eye: '#b98f3c', nose: '#cf8a7c', plump: 1.16, cheek: 1.2, brush: 1.05, size: 1.1,
}
/** 토목냥이, 노란 쪽: 크고 털이 길다. 콧등 흰 줄, 흰 가슴과 다리, 끝이 말린 꼬리 */
const TOMOK: Coat = {
  body: q => mix(mix(mix(ORANGE, SAND, edge(blot(q, .06, 101) + .1, 1) * .7), AMBER, stripes(q, 1.3, 102) * .45), WHITE, bib(q, 1.25, [.12, .09])),
  head: q => ear(q, mix(mix(ORANGE, AMBER, mask(q, 103) * .5), WHITE, muzzle(q, 1.15, .0085)), PINK),
  tail: (t, q) => mix(mix(ORANGE, SAND, .3), AMBER, rings(t, q, 5) * .45),
  eye: '#b59a45', nose: '#d18f82', plump: 1.16, cheek: 1.12, brush: 1.45, size: 1.12,
}
/** 토목냥이, 흰 쪽: 흰 바탕에 노란 얼룩, 고리 진 노란 꼬리 */
const TOMOK2: Coat = {
  body(q) { const spot = Math.max(patch(q, [.045, .25, -.13], [.06, .07, .07], .4, 111), patch(q, [-.05, .26, -.02], [.05, .055, .06], .45, 112), patch(q, [.04, .28, .1], [.035, .035, .04], .5, 113)); return mix(WHITE, mix(ORANGE, AMBER, stripes(q, 1, 114) * .5), edge(spot, .25)) },
  head(q) { const cap = Math.max(patch(q, [.034, .034, 0], [.033, .035, .055], .25, 115), patch(q, [-.036, .036, -.004], [.029, .032, .05], .25, 116)); return ear(q, mix(WHITE, mix(ORANGE, AMBER, mask(q, 117) * .5), edge(cap, .22)), PINK) },
  tail: (t, q) => mix(ORANGE, AMBER, rings(t, q, 6) * .75),
  eye: '#a9a154', nose: '#d59a90', plump: 1.04, cheek: 1, brush: 1, size: 1,
}
/** 명진당 치즈: 굵게 소용돌이치는 줄, 주둥이와 가슴과 배가 하얗다 */
const CHEESE: Coat = {
  body: q => mix(mix(mix(ORANGE, SAND, .35), AMBER, stripes(q, 1.7, 121) * .8), WHITE, bib(q, 1.1, [.06, .06])),
  head: q => ear(q, mix(mix(mix(ORANGE, SAND, .2), AMBER, mask(q, 123) * .75), WHITE, muzzle(q, 1.15)), PINK),
  tail: (t, q) => mix(mix(ORANGE, SAND, .2), AMBER, rings(t, q, 6) * .8),
  eye: '#b3953f', nose: '#cf8a7c', plump: 1.04, cheek: 1.04, brush: 1, size: 1.02,
}
/** 복지동 깜냥이: 온몸이 검고 가슴에 흰 반달 */
const JET = ink('#1b1818'), RUST = ink('#3a2c25')
const KKAM: Coat = {
  body(q) { const [x, y, z] = q, bow = Math.hypot(x / .036, (y - .232) / .03); return mix(mix(JET, RUST, edge(blot(q, .05, 131) - .3, .8) * .5), WHITE, z > .14 && y < .236 ? edge(1 - Math.abs(bow - .85) / .24 + blot(q, .012, 132) * .25, .4) : 0) },
  head: q => ear(q, mix(JET, RUST, edge(blot(q, .03, 133) - .3, .8) * .35), ink('#5a4640')),
  tail: () => JET,
  eye: '#b9bb4e', nose: '#2b2423', plump: 1.04, cheek: 1.04, brush: 1, size: 1,
}
/** 귓속 살빛 */
function ear([x, y, z]: Vec, c: Tone, skin = SKIN) { return y > .034 && z > -.003 && Math.hypot((Math.abs(x) - .0405) / .0115, (y - .05) / .0185) < 1 ? mix(c, skin, .8) : c }
export const COATS = { dding: DDING, hongcha: HONGCHA, godeung: GODEUNG, hodong: HODONG, tomok: TOMOK, tomok2: TOMOK2, cheese: CHEESE, kkam: KKAM }
export type CoatId = keyof typeof COATS
