import { SOFT } from './ink'
import * as THREE from 'three'
import type { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point } from './campus'
import { grained } from './grain'
import { inRing } from './geo'
import { CORNER_SHRUBS } from './mcc'
import { fresh } from './pictures'
import { face } from './shopfront'
import type { Kind } from './trees'
import { slab } from './works'
import type { Kit } from './yards'

/**
 * MCC관 옥상: 운동장과 농구장을 두른 풀밭, 모랫길, 파라솔 놓인 나무 바닥.
 * 풀밭과 길의 윤곽, 서쪽·남쪽 어린나무, 긴 의자 둘의 자리는 항공사진에서 쟀다(1m쯤).
 * 나무 단, 상자 의자, 디딤돌, 받침목, 높은 그물은 2023~2025년 산책 영상, 동쪽 풀밭은 2026년 학교 영상과 거리뷰.
 * 어림: 긴 의자 모양(항공사진에는 가는 흰 줄로만 보인다), 동쪽 가로등 둘 가운데 남쪽 것, 풀 키, 나무 단 높이.
 */
const WEST = (z: number) => -346.6 + (z - 322) * .0654, /** 서쪽 모랫길 너비 */ PATH = 1.7
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
/** 파라솔 바닥 동쪽 뜰. 디딤돌 길 둘이 셋으로 나눈다. 마지막은 농구장 남쪽까지 돈다 */
const BEDS: Point[][] = [
  [[-355.4, 322.8], [WEST(322.8) - PATH, 322.8], [WEST(337.2) - PATH, 337.2], [-355.4, 337.2]],
  [[-355.4, 341.8], [WEST(341.8) - PATH, 341.8], [WEST(367.2) - PATH, 367.2], [-355.4, 367.2]],
  [[-355.4, 372.6], [WEST(372.6) - PATH, 372.6], [-344.9, 376], [-344.9, 392.3], [-297.6, 392.3], [-297.6, 395.2], [-305, 402.4], [-307, 403.3], [-353.4, 403.9], [-353.4, 379.6], [-355.4, 379.2]],
]
/** 동쪽 골대 뒤에서 농구장 옆 모퉁이까지 한 장으로 이어지는 풀밭 */
const MEADOW: Point[] = [[-271.2, 302.6], [-269.4, 302.6], [-261.8, 313], [-260.1, 339.6], [-260, 361.2], face(-4.4, -2.6), face(12.5, -2.6), face(35, -2.6), [-292.8, 390.6], [-292.8, 374.6], [-270.4, 373.3], [-268.8, 371.6], [-268.6, 366], [-271.6, 318], [-271.2, 313.8]]
const LAWNS = [...BEDS, MEADOW]
const STONES: [number, number, number, number][] = [[-355.2, 337.5, WEST(339) - PATH, 341.5], [-355.2, 367.5, WEST(370) - .5, 372.3]]
/** 두 단짜리 나무 단: 낮은 앞 단의 서쪽 끝, 윗단 서쪽 끝, 동쪽 끝, 남북 끝, 위에 놓인 상자 의자의 z */
const STAGES: [number, number, number, number, number, number[]][] = [[-355.8, -355, -351.6, 324.8, 337.1, [326.2, 335.4]], [-355.8, -354.4, -350.8, 348, 366, [349.6, 357.4, 364.4]]]
/** 북쪽 끝 x, 남쪽 끝 x. 긴 나무 의자 둘 */
const SEATS: [number, number][] = [[-340, -326.4], [-316.6, -302.2]], SEAT_Z = 392.9

const MAPLES: [number, number, number][] = [[-349.8, 324.6, .8], [-348.9, 328.7, .72], [-349.1, 333.7, .84], [-350.3, 336.2, .66], [-349.1, 345.6, .78], [-352.2, 344.4, .7], [-349.9, 349.6, .7], [-348.2, 352.5, .86], [-349.6, 355.6, .68], [-347.7, 359.2, .8], [-349.6, 364.9, .72], [-347.3, 365.4, .8], [-351.2, 376.9, 1.02], [-346.6, 380.6, .7], [-350.4, 385, .74], [-345.9, 394.6, .62]]
const SAPLINGS: Point[] = [[-341.9, 398.8], [-338.8, 395.4], [-332.3, 395.2], [-329.4, 398.5], [-327.3, 402], [-320.6, 395], [-318.8, 398.1], [-314.6, 395.2], [-309.6, 394.8], [-306.3, 397.5], [-335.4, 401.4], [-313.2, 401.6]]
/** 옥상에 심는 것 */
export const ROOF_TREES: [number, number, Kind, number][] = [
  ...CORNER_SHRUBS, ...MAPLES.map(([x, z, s]): [number, number, Kind, number] => [x, z, 8, s]),
  ...SAPLINGS.map(([x, z], i): [number, number, Kind, number] => [x, z, i % 3 === 1 ? 2 : 8, i % 3 === 1 ? .4 : .46 + i * 7 % 4 * .05]),
  // 큰 단풍 밑에 수북한 떨기, 남쪽 풀밭의 낮은 떨기
  ...([[-353, 375.4, .62], [-352.6, 377.9, .7], [-350.2, 378.7, .66], [-349, 376.4, .6], [-350.6, 374.9, .58], [-353.8, 377, .5], [-340.2, 397, .42], [-334, 398.6, .5], [-324.4, 396.4, .44], [-324, 400.6, .5], [-311, 398.6, .46], [-303.4, 397.4, .5], [-300.4, 394.4, .44], [-331.2, 402.4, .4], [-317, 402.6, .42]] as const).map(([x, z, s]): [number, number, Kind, number] => [x, z, 4, s]),
  // 농구장 옆 모퉁이의 소나무 무리와 그 둘레 떨기, 난간을 따라 난 떨기
  [-287.4, 380.4, 3, .7], [-284.6, 377.9, 3, .78], [-289.4, 377.2, 3, .62], [-281, 376.6, 3, .6], [-278.4, 378.6, 6, .62],
  ...([[-290.8, 380.4, .6], [-286, 382.6, .66], [-282.6, 380.2, .56], [-279.8, 375.4, .5], [-290.6, 386.6, .7], [-289, 388.2, .62], [-291.4, 389, .66], [-275.6, 376, .46], [-274.6, 374, .4], [-265, 363.2, .5], [-261.4, 340.4, .95], [-262, 342, .7], [-261.8, 351.6, .5], [-265.4, 332.6, .42], [-263, 325.6, .5], [-267.4, 350.4, .4], [-266.6, 311, .56]] as const).map(([x, z, s]): [number, number, Kind, number] => [x, z, 4, s]),
  [-262.9, 330.6, 8, .74], [-263.4, 357, 8, .66], [-266.4, 318.6, 8, .6],
]

const X0 = -357, Z0 = 300, WIDE = 100, DEEP = 106
let looks: { soil: THREE.MeshStandardMaterial; grass: THREE.Material } | null = null
fresh(() => { looks = null })
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** 풀밭 바닥 한 장: 푸른 풀과 마른 풀이 얼룩덜룩하고, 길가와 의자 밑은 자갈과 흙 */
function soil() {
  const k = 10, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!, random = dice(41); canvas.width = WIDE * k; canvas.height = DEEP * k
  c.setTransform(k, 0, 0, k, -X0 * k, -Z0 * k); c.fillStyle = '#868d4c'; c.fillRect(X0, Z0, WIDE, DEEP)
  const daub = (x: number, z: number, r: number, tone: string, alpha: number) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, tone); g.addColorStop(.55, tone); g.addColorStop(1, `${tone}00`); c.save(); c.translate(x, z); c.rotate(random() * 3); c.scale(r * (1 + random() * .8), r * .7); c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore() }
  for (const [count, r, tones, alpha] of [[260, 3.2, ['#75833f', '#9a9557', '#6d7b3a', '#a39a60'], .5], [1500, .9, ['#6b7a38', '#a89a5f', '#7f8e45', '#b0a26a', '#8f7f55'], .42], [5200, .26, ['#5f6e33', '#b3a86c', '#8a9a4c', '#9c8960'], .5]] as [number, number, string[], number][])
    for (let i = 0; i < count; i++) daub(X0 + random() * WIDE, Z0 + random() * DEEP, r * (.5 + random()), tones[i % tones.length], alpha)
  const band = (line: Point[], wide: number, tones: string[], n: number) => { for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let j = 0; j < d * n; j++) { const f = random(), o = (random() + random() - 1) * wide; daub(a[0] + (b[0] - a[0]) * f + (b[1] - a[1]) / d * o, a[1] + (b[1] - a[1]) * f - (b[0] - a[0]) / d * o, .1 + random() * .16, tones[j % tones.length], .75) } } }
  // 길가로 비어져 나온 흙
  band([[-271.2, 314], [-271.6, 318], [-268.6, 366], [-268.8, 371.6], [-270.4, 373.3], [-292.8, 374.6], [-292.8, 390.6]], .55, ['#b79c74', '#a98f68', '#c4ab8a'], 14)
  // 턱을 따라 깐 자갈, 긴 의자 밑
  const gravel = ['#a39c90', '#8d867b', '#b8b1a4', '#77716a']
  for (const bed of BEDS.slice(0, 2)) band([bed[1], bed[2]].map(([x, z]): Point => [x - .3, z]), .3, gravel, 26)
  band([[-345.2, 373], [-345.2, 392.4], [-342, 392.8]], .3, gravel, 26); band([[-355.1, 372.9], [-355.1, 379], [-353.2, 380]], .4, gravel, 26)
  for (const [a, b] of SEATS) band([[a - .4, SEAT_Z], [b + .4, SEAT_Z]], .55, gravel, 60)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 12
  return grained(new THREE.MeshStandardMaterial({ map, roughness: .95 }), 'grass')
}
/** 키 큰 풀 한 포기. 왼쪽 칸은 이삭 달린 풀, 오른쪽 칸은 노란 들꽃 */
function blades() {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!, random = dice(97), S = 128; canvas.width = S * 2; canvas.height = S
  c.fillStyle = 'rgba(150,152,88,0)'; c.fillRect(0, 0, S * 2, S)
  for (const cell of [0, 1]) for (let i = 0; i < 46; i++) {
    const x = cell * S + S / 2 + (random() + random() - 1) * (S / 2 - 10), tall = S * (.35 + random() * .58) * (1 - Math.abs(x - cell * S - S / 2) / S * 1.3), tip = Math.max(cell * S + 4, Math.min(cell * S + S - 4, x + (random() - .5) * 46)), shade = c.createLinearGradient(0, S, 0, S - tall)
    shade.addColorStop(0, '#76803f'); shade.addColorStop(.5, ['#8b9650', '#7c8b46', '#97964f'][i % 3]); shade.addColorStop(1, ['#aeab69', '#9aa559', '#beb279'][i % 3]); c.fillStyle = shade
    const w = 1.8 + random() * 1.6; c.beginPath(); c.moveTo(x - w, S); c.quadraticCurveTo(x - w * .6, S - tall * .6, tip, S - tall); c.quadraticCurveTo(x + w, S - tall * .55, x + w, S); c.fill()
    if (cell) { if (i % 2) for (let j = 0; j < 4; j++) { c.fillStyle = j % 2 ? '#d9b93c' : '#e6cb55'; c.beginPath(); c.arc(tip + (random() - .5) * 9, S - tall + random() * 9 + 3, 2.6, 0, 7); c.fill() } }
    else if (i % 4 === 0) { c.strokeStyle = '#cdbb88'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(tip, S - tall + 3); c.lineTo(tip + (tip - x) * .12, S - tall + 13); c.stroke() }
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const look = new THREE.MeshLambertMaterial({ map, alphaTest: .34, side: THREE.DoubleSide, vertexColors: true })
  look.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;') } // 뒤에서 보아도 땅과 같은 빛을 받는다
  return look
}

/** 풀 포기를 한 덩어리로 심는다. 큰 것만 두 장을 엇갈려 세우고(칠하는 점을 줄인다) 빛은 땅처럼 위에서 받는다 */
function sward(field: number, look: THREE.Material) {
  const at: number[] = [], uv: number[] = [], up: number[] = [], tone: number[] = [], random = dice(23), color = new THREE.Color()
  const tuft = (x: number, z: number, tall: number, flower: boolean) => {
    const turn = random() * 3, wide = .28 + tall * (.9 + random() * .5), u0 = flower ? .5 : 0, dry = random(); color.setHSL(.27 + (1 - dry) * .08, .26, .68 + random() * .16)
    for (const a of tall < .3 ? [turn] : [turn, turn + 1.57]) { const dx = Math.cos(a) * wide / 2, dz = Math.sin(a) * wide / 2, y = field + .03; for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { at.push(x + dx * s, y + tall * t, z + dz * s); uv.push(u0 + (s + 1) / 4, t); up.push(0, 1, 0); tone.push(color.r, color.g, color.b) } }
  }
  const taken = (x: number, z: number) => STAGES.some(([a, , b, c, d]) => x > a - .3 && x < b + .3 && z > c - .3 && z < d + .3) || SEATS.some(([a, b]) => x > a - .5 && x < b + .5 && Math.abs(z - SEAT_Z) < .8)
  for (const [i, ring] of LAWNS.entries()) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = (x1 - x0) * (z1 - z0) * (i < 2 ? 5 : 4.4)
    for (let j = 0; j < n; j++) { const x = x0 + random() * (x1 - x0), z = z0 + random() * (z1 - z0), clump = Math.sin(x * .9 + z * .31) + Math.sin(z * .77 - x * .4); if (clump < -1.5 || !inRing(x, z, ring) || taken(x, z)) continue; tuft(x, z, .17 + random() * .15 + Math.max(0, clump + .5) * .13, random() < .025) }
  }
  // 난간 밑 노란 들꽃 띠와 길가 담장 밑에 붙어 난 풀
  const strip = (a: Point, b: Point, gap: number, tall: number, flower: number, wide = .3) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < d; s += gap) { const f = (s + random() * gap) / d; tuft(a[0] + (b[0] - a[0]) * f + (random() - .5) * wide, a[1] + (b[1] - a[1]) * f + (random() - .5) * wide, tall * (.7 + random() * .6), random() < flower) } }
  strip([-261.2, 316], [-260.6, 339], .3, .5, .7, 1); strip([-260.6, 339], [-260.5, 360.6], .3, .5, .7, 1); strip([-263.2, 364.2], [-276, 376.4], .3, .5, .6, 1); strip([-307, 402.9], [-343, 403.4], .4, .5, .25, .6)
  strip([WEST(323) - .22, 323], [WEST(373) - .22, 373], .5, .24, 0, .12); strip([-274.3, 320], [-271.2, 369], .5, .24, 0, .12)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3))
  const mesh = new THREE.Mesh(g, look); mesh.receiveShadow = true; mesh.userData.net = true; return mesh
}

/** 그물 의자와 나무 살 탁자 한 벌 */
function dining(b: Builder, x: number, z: number, y: number, turn: number) {
  const dark = '#47443f', cloth = '#8b8478'
  for (let i = 0; i < 5; i++) b.box(.98, .03, .18, x, y + .73, z - .392 + i * .196, dark); b.box(.9, .06, .9, x, y + .69, z, '#3b3936'); for (const e of [-.42, .42]) for (const o of [-.42, .42]) b.box(.055, .7, .055, x + e, y + .35, z + o, dark)
  for (let i = 0; i < 4; i++) {
    const a = turn + i * Math.PI / 2 + (i * 5 % 3 - 1) * .12, s = Math.sin(a), c = Math.cos(a), at = (u: number, v: number): Point => [x + c * u + s * v, z - s * u + c * v], put = (w: number, h: number, d: number, u: number, up: number, v: number, tone: string) => { const [px, pz] = at(u, v); b.box(w, h, d, px, y + up, pz, tone, a) }, far = .92
    put(.48, .035, .46, 0, .43, far, cloth); { const [px, pz] = at(0, far + .29); b.add(new THREE.BoxGeometry(.48, .5, .03).rotateX(.2).rotateY(a).translate(px, y + .7, pz), cloth) }
    for (const u of [-.27, .27]) { put(.035, .62, .035, u, .31, far - .2, dark); put(.035, .46, .035, u, .23, far + .24, dark); put(.05, .03, .5, u, .63, far + .02, dark) }
  }
}
/** 옆에서 팔을 뻗은 파라솔 */
function parasol(b: Builder, x: number, z: number, y: number, r: number, tone: string, away: number) {
  const metal = '#3f4143', px = x + away, rise = [[0, 0], [.08, 1.2], [-.04, 2.1], [-.45, 2.72], [-away, 2.95]].map(([dx, h]) => new THREE.Vector3(px + dx, y + h, z))
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rise), 14, .042, 6), metal); b.box(.72, .07, .72, px, y + .06, z, '#5a5b5b')
  b.add(new THREE.CylinderGeometry(.02, .02, .6, 5).translate(x, y + 2.6, z), metal); b.add(new THREE.ConeGeometry(r, .5, 8, 1, true).translate(x, y + 2.6, z), tone); b.add(new THREE.ConeGeometry(r, .46, 8).translate(x, y + 2.57, z), tone); b.add(new THREE.CylinderGeometry(r, r * .99, .15, 8, 1, true).translate(x, y + 2.28, z), tone)
}

export function buildRoof(b: Builder, field: number, decks: Deck[], solids: Solid[]): THREE.Object3D[] {
  looks ??= { soil: soil(), grass: blades() }
  const random = dice(59), meshes: THREE.Object3D[] = [], CURB = '#c3beb2', deck = '#5a5049', line = '#463d37'
  // 풀밭
  for (const ring of LAWNS) {
    b.volume(ring, field - .06, field + .05, '#9a8d70'); const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, field + .06, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv')
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - X0) / WIDE, 1 - (p.getZ(i) - Z0) / DEEP); const mesh = new THREE.Mesh(g, looks.soil); mesh.receiveShadow = true; meshes.push(mesh)
  }
  meshes.push(sward(field, looks.grass))
  // 시멘트 턱: 뜰과 모랫길 사이, 농구장 남쪽 길과 풀밭 사이
  const curb = (points: Point[]) => { for (let i = 1; i < points.length; i++) b.add(slab(points[i - 1], points[i], .16, [field - .05, field - .05], [field + .12, field + .12]), CURB) }
  for (const bed of BEDS.slice(0, 2)) curb([bed[0], bed[1], bed[2], bed[3]]); curb(BEDS[2].slice(0, 6)); curb([[-355.4, 372.6], [-355.4, 379.2], [-353.4, 379.6]])
  // 디딤돌: 크기가 제각각인 넓적한 돌을 풀 사이에 띄엄띄엄
  for (const [x0, z0, x1, z1] of STONES) {
    const ground = rect(x0, z0, x1, z1); b.volume(ground, field - .05, field + .025, '#8f8d5e')
    for (let z = z0 + .1; z < z1 - .35;) { const deep = Math.min(z1 - z - .05, .5 + random() * .3); for (let x = x0 + random() * .3; x < x1 - .4;) { const wide = Math.min(x1 - x, .55 + random() * .75); if (random() > .1) b.box(wide - .09, .06, deep - .09, x + wide / 2, field + .035, z + deep / 2, ['#b3afa4', '#a5a298', '#bdb8ab', '#9c9a92'][Math.floor(random() * 4)], (random() - .5) * .05); x += wide } z += deep }
  }
  // 파라솔 놓인 나무 바닥
  b.volume(rect(-359.8, 322.8, -355.6, 378.6), field - .02, field + .03, deck); for (let z = 323; z < 378.6; z += .4) b.box(4.2, .006, .03, -357.7, field + .033, z, line)
  // 계단처럼 두 번 오르는 나무 단과 그 위 상자 의자
  for (const [a, mid, e, z0, z1, boxes] of STAGES) {
    for (const [x0, h] of [[a, .2], [mid, .4]]) { const r = rect(x0, z0, e, z1); b.volume(r, field, field + h, '#54483f'); decks.push({ ring: r, at: () => field + h }); for (let x = x0 + .15; x < (h < .3 ? mid : e); x += .15) b.box(.012, .006, z1 - z0, x, field + h + .003, (z0 + z1) / 2, '#3f352f'); b.box(.03, .035, z1 - z0, x0 + .015, field + h - .015, (z0 + z1) / 2, '#6b5d52') }
    for (const z of boxes) { const x = e - .5, y = field + .4; b.box(.72, .44, 2, x, y + .22, z, '#5f5349'); b.box(.78, .05, 2.06, x, y + .46, z, '#6e6156'); solids.push({ ring: rect(x - .39, z - 1.03, x + .39, z + 1.03), top: y + .48, bottom: y - .1 }) }
  }
  // 파라솔과 탁자
  for (const [i, z] of [328.8, 333.4, 338.8, 343.2, 346.9, 351.6, 356, 359.8, 369.9].entries()) { const x = -358.9 + (z - 328.8) * .035, r = i === 8 ? 1.85 : 1.45; parasol(b, x, z, field + .03, r, [0, 2, 3, 5, 6].includes(i) ? '#e3c9d2' : '#eceeee', i === 8 ? 1.75 : 1.5); dining(b, x - .1, z, field + .03, i * .13); solids.push({ ring: rect(x - .6, z - .5, x + .4, z + .5), top: field + .76, bottom: field - .1 }) }
  // 어린 단풍 받침목: 나무마다 세 가닥
  for (const [x, z, s] of MAPLES) { const n = s > .95 ? 4 : 3; for (let i = 0; i < n; i++) { const t = i * 6.283 / n + x, c = Math.cos(t), v = Math.sin(t); b.add(new THREE.CylinderGeometry(.026, .032, 1.65, 5).rotateX(-v * .42).rotateZ(c * .42).translate(x + c * .4, field + .76, z + v * .4), '#8a7a64') } b.add(new THREE.TorusGeometry(.12, .03, 4, 8).rotateX(Math.PI / 2).translate(x, field + 1.4, z), '#6d5f4e') }
  // 농구장을 보고 앉는 긴 나무 의자
  for (const [x0, x1] of SEATS) { const x = (x0 + x1) / 2, w = x1 - x0; for (let i = 0; i < 6; i++) b.box(w, .045, .062, x, field + .47, SEAT_Z - .2 + i * .08, i % 2 ? '#9a5a3c' : '#a56445'); for (let s = x0 + .5; s < x1; s += 1.65) { b.box(.1, .4, .4, s, field + .24, SEAT_Z, '#a9a498'); b.box(.06, .03, .44, s, field + .435, SEAT_Z, '#4a4c4d') } solids.push({ ring: rect(x0, SEAT_Z - .24, x1, SEAT_Z + .24), top: field + .49, bottom: field - .1 }) }
  return meshes
}

/** 옥상 가로등. 파라솔 쪽은 두 팔, 동쪽 풀밭은 한 팔 */
export function roofLamps(k: Kit) {
  k.twin(-354.9, 339.4, Math.PI / 2); k.twin(-354.9, 369.2, Math.PI / 2)
  for (const [x, z] of [[-262.4, 321.4], [-262, 347]]) { const y = k.y(x, z), tone = '#2f3335'; k.lights.push([x, z]); k.b.add(new THREE.CylinderGeometry(.05, .085, 4.8, 8).translate(x, y + 2.4, z), tone); k.b.box(.85, .05, .06, x - .35, y + 4.8, z, tone); k.b.box(.5, .09, .24, x - .75, y + 4.8, z, tone); k.b.box(.4, .02, .18, x - .75, y + 4.745, z, '#f3ecd6'); k.solid(x, z, .25, .25, 0, y + 4.8, y - 1) }
}
