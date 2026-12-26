import { SOFT } from './ink'
import * as THREE from 'three'
import { fresh } from './pictures'
import type { Builder } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point } from './campus'
import { laid } from './paint'
import { slab } from './works'

/** 운동장에서 정문 안쪽 길로 내려오는 붉은 비탈길. 자리는 항공사진, 돌벽·난간·화단은 2025년 산책 영상 */
const TOP = 313.6, FOOT = 300.6
const RAMP: Point[] = [[-276, FOOT], [-271.7, FOOT], [-271.6, TOP], [-280.3, TOP]]
/** 비탈길 서쪽 화단. 북쪽 모서리는 둥글다 */
const BED: Point[] = [[-280.6, 313.3], [-281.7, 301.5], [-277.3, 301.3], [-276.7, 301.5], [-276.4, 302]]
/** 단 아래 흙길 끝 */
const SAND: Point[] = [[-284.5, 301.3], [-281.7, 301.3], [-280.4, TOP + .1], [-283.9, TOP + .1]]
export const EXIT_TREES: [number, number, 0 | 8, number][] = [[-279.9, 303.4, 8, .8], [-279.4, 306.2, 8, .86], [-280.2, 308.8, 8, .74], [-267.4, 308.6, 0, .92]]

type Bars = (line: [number, number, number][], up?: number, tone?: string) => void
let looks: { floor: THREE.Material; stone: THREE.Material } | null = null
fresh(() => { looks = null })
const cloth = (canvas: HTMLCanvasElement) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12; return new THREE.MeshStandardMaterial({ map, roughness: .92 }) }

/** 크림색 쪼갠 블록 벽: 가로 40cm, 세로 19cm. 2025년 거리뷰 */
function blocks() {
  const c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!, tones = ['#d8c6a2', '#d2be98', '#dccbaa', '#cdb890']; c.width = c.height = 512; p.fillStyle = '#ab9973'; p.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) { p.fillStyle = tones[(i * 7 + j * 5 + 14) % 4]; p.fillRect(i * 102.4 + j % 2 * 51.2 + 1.5, j * 51.2 + 1.5, 99.4, 48.2); for (let n = 0; n < 9; n++) { p.fillStyle = n % 2 ? 'rgba(255,248,226,.16)' : 'rgba(90,70,40,.12)'; p.fillRect(i * 102.4 + j % 2 * 51.2 + 4 + n * 37 % 88, j * 51.2 + 4 + n * 23 % 40, 8 + n % 3 * 5, 3) } }
  return c
}
export function buildExit(b: Builder, field: number, ground: (x: number, z: number) => number, bars: Bars, decks: Deck[], solids: Solid[]): THREE.Mesh[] {
  looks ??= { floor: laid('clay'), stone: cloth(blocks()) }
  const meshes: THREE.Mesh[] = [], foot = ground(-273.8, FOOT) + .04, at = (_: number, z: number) => foot + (field + .03 - foot) * Math.max(0, Math.min(1, (z - FOOT) / (TOP - FOOT))), base = foot - .6
  const sheet = (v: number[], uv: number[], look: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, look); mesh.receiveShadow = mesh.castShadow = true; meshes.push(mesh) }
  // 붉은 바닥
  { const p = RAMP.map(([x, z]) => [x, at(x, z), z]), order = [0, 2, 1, 0, 3, 2]; sheet(order.flatMap(i => p[i]), order.flatMap(i => [p[i][0] / 2.7, p[i][2] / 2.7]), looks.floor); decks.push({ ring: [[-276.5, FOOT], RAMP[1], RAMP[2], [-280.8, TOP]], at }) } // 디디는 바닥은 돌벽 밑까지
  b.box(8.9, .06, .5, -276, field + .035, TOP + .28, '#54595a'); for (let x = -280.3; x < -271.7; x += .16) b.box(.05, .02, .44, x, field + .07, TOP + .28, '#8a9092')
  // 흙길과 화단
  b.volume(SAND, field - 3, field + .02, '#c2b292'); decks.push({ ring: SAND, at: () => field }, { ring: [[-280.9, 312.7], [-279.5, 312.7], [-279.5, 314.2], [-280.9, 314.2]], at: () => field }); // 뒤 네모는 비탈길과 흙길 사이 틈을 메운 발판
  solids.push({ ring: SAND, top: field - .05, bottom: field - 3 })
  b.volume(BED, base, field + .12, '#7f9450'); solids.push({ ring: BED, top: field + 1.27, bottom: base }); decks.push({ ring: BED, at: () => field + .12 })
  // 돌 붙인 벽과 갓돌, 그 위 살 난간
  for (let i = 1, run = 0; i <= BED.length; i++) { const p = BED[i - 1], q = BED[i % BED.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / d * .06, nz = (q[0] - p[0]) / d * -.06, h = field + .12
    if (i > 1) { const ux = (q[0] - p[0]) / d * .06, uz = (q[1] - p[1]) / d * .06, a = [p[0] + nx - ux, p[1] + nz - uz], c = [q[0] + nx + ux, q[1] + nz + uz], v = [[...a, base], [...c, base], [...c, h], [...a, h]].map(([x, z, y]) => [x, y, z]), u = [run, run + d, run + d, run].map((s, k) => [s / 1.9, (k < 2 ? 0 : h - base) / 1.9]), order = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]; sheet(order.flatMap(k => v[k]), order.flatMap(k => u[k]), looks.stone); run += d }
    b.add(slab(p, q, .3, [h, h], [h + .1, h + .1]), '#a29d92') }
  // 화단 돌벽과 계단 옆벽 사이 틈을 메운 돌
  { const gap: Point[] = [[-281.8, 300.8], [-278.3, 300.8], [-277.7, 301.4], [-281.8, 301.6]]; b.volume(gap, base, field + .1, '#cdbb95'); solids.push({ ring: gap, top: field + 1.27, bottom: base }) }
  bars([...BED.slice(1), BED[0]].map(([x, z]): [number, number, number] => [x, z, field + .22]), 1.05, '#cbd0ce');
  for (let i = 0; i < 46; i++) { const f = i * 29 % 46 / 46, g = i * 17 % 46 / 46, z = 302.2 + f * 10.4, x0 = -281.4 + f * .9, x1 = -276.8 - f * 3.6; b.add(new THREE.IcosahedronGeometry(.3 + i % 4 * .05, 0).scale(1.2, .75, 1.1).rotateY(i).translate(x0 + (x1 - x0) * g, field + .25, z), ['#7f9a45', '#8fa850', '#6f8a3e'][i % 3]) }
  // 어린나무 버팀목
  for (const [x, z, kind] of EXIT_TREES) if (kind === 8) for (let i = 0; i < 3; i++) { const t = i * 2.1 + .4; b.add(new THREE.CylinderGeometry(.03, .03, 1.7, 6).rotateX(Math.sin(t) * -.5).rotateZ(Math.cos(t) * .5).translate(x + Math.cos(t) * .42, field + .85, z + Math.sin(t) * .42), '#8d7a62') }
  // 동쪽 시멘트벽
  { const p: Point = [-271.55, 300.2], q: Point = [-271.45, TOP]; b.add(slab(p, q, .26, [base, base], [field + .42, field + .42]), '#cfc4b3'); b.add(slab(p, q, .34, [field + .42, field + .42], [field + .5, field + .5]), '#a29d92'); bars([[q[0], q[1], field + .5], [-271.5, 301.9, field + .5]], 1.1, '#d3dad8'); solids.push({ ring: [[-271.7, 300.2], [-271.3, 300.2], [-271.3, TOP], [-271.7, TOP]], top: field + 1.6, bottom: base }) }
  return meshes
}
