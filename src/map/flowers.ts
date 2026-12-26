import * as THREE from 'three'
import type { Point } from './campus'
import { inRing } from './geo'
import { SOFT } from './ink'
import type { Season } from './trees'

/**
 * 철마다 바뀌는 꽃밭과 풀 포기. 한 장의 그림판에 네 철을 네 줄로 그려 두고, 철이 바뀌면 읽는 줄만 옮긴다.
 * 봄의 팬지(보라, 노랑, 하양)와 데이지(빨강, 분홍)는 학생들이 MCC관 정원에 심은 꽃을 공개 사진에서 봤다. 여름과 가을 꽃은 어림.
 */
const ROW: Record<Season, number> = { spring: 0, summer: 1, autumn: 2, winter: 3 }, row = { value: 1 }
export const setBloom = (season: Season) => { row.value = ROW[season] }
/** 그림 칸. 앞 여섯은 꽃 여섯 빛깔, LOW는 낮은 풀, TALL은 키 큰 풀 */
export const LOW = 6, TALL = 7
const S = 128, CELLS = 8
type Bloom = [petal: string, core: string, face?: string]
/** 철마다 여섯 칸의 꽃잎, 속, 팬지 얼굴 */
const BLOOMS: Bloom[][] = [
  [['#6a3fa8', '#f2cf3c', '#2c1650'], ['#f3cf2e', '#e8a51e', '#5a2a18'], ['#f4f1ea', '#f0cd45', '#6b3f9e'], ['#c9283a', '#f1cf52'], ['#ec7fa8', '#f4d866'], ['#8a63c4', '#f4d23f', '#3a1c66']],
  [['#ee8a1f', '#a4480f'], ['#f5c426', '#a8650f'], ['#f7f6ef', '#edbd2f'], ['#e2571f', '#7d2410'], ['#e8719f', '#f0d25c'], ['#f2a52a', '#8a4210']],
  [['#eabb2c', '#b87a14'], ['#9c2b3a', '#d8a53a'], ['#f2ecdd', '#d9b545'], ['#d9742a', '#8a3a12'], ['#b9669c', '#e6c35a'], ['#efc94a', '#b5791c']],
  [],
]
const LEAF = [['#55803a', '#6d9a48', '#40682d'], ['#4d7a35', '#658f40', '#385f28'], ['#6b7a3a', '#857f45', '#4f5f2e'], ['#6f7048', '#8a8058', '#575a3c']]
const BLADE = [['#6f9a45', '#8fb558', '#a9c46c'], ['#5f8c3c', '#86a94e', '#a8b862'], ['#9a8745', '#bda05a', '#d8c07e'], ['#a3925f', '#bda878', '#d2c096']]
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

function sheet() {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!, random = dice(71); canvas.width = S * CELLS; canvas.height = S * 8
  const dot = (x: number, y: number, r: number, tone: string, flat = 1) => { c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, r, r * flat, 0, 0, 7); c.fill() }
  const leaf = (x: number, y: number, a: number, long: number, tone: string) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = tone; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * .5, -long * .3, long, 0); c.quadraticCurveTo(long * .5, long * .3, 0, 0); c.fill(); c.restore() }
  const flower = (x: number, y: number, r: number, [petal, core, face]: Bloom, flat = 1) => {
    const turn = random() * 6, n = face ? 5 : 9; for (let i = 0; i < n; i++) { const a = turn + i * 6.283 / n; dot(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55 * flat, r * (face ? .56 : .36), i % 2 ? petal : `color-mix(in srgb, ${petal} 86%, white)`, flat) }
    if (face) dot(x, y + r * .12, r * .46, face, flat * .9); dot(x, y, r * (face ? .17 : .3), core, flat)
  }
  for (let r = 0; r < 4; r++) for (let i = 0; i < CELLS; i++) {
    const x0 = i * S, y0 = r * S * 2, clip = (y: number) => { c.save(); c.beginPath(); c.rect(x0 + 1, y + 1, S - 2, S - 2); c.clip() }, bloom = BLOOMS[r][i]
    // 위에서 본 한 포기
    clip(y0); c.fillStyle = 'rgba(92,116,58,.01)'; c.fillRect(x0, y0, S, S)
    if (i < LOW) {
      for (let j = 0; j < (r === 3 ? 46 : 90); j++) { const a = random() * 6.283, d = Math.sqrt(random()) * 44; leaf(x0 + 64 + Math.cos(a) * d, y0 + 64 + Math.sin(a) * d, a + (random() - .5) * 1.4, 11 + random() * 9, LEAF[r][j % 3]) }
      if (r === 3) for (let j = 0; j < 12; j++) dot(x0 + 64 + (random() - .5) * 84, y0 + 64 + (random() - .5) * 84, 5 + random() * 8, '#f1f4f6', .7) // 잎에 앉은 눈
      if (bloom) for (let j = 0; j < 11; j++) { const a = j * 2.4 + random() * .5, d = Math.sqrt((j + .4) / 11) * 47; flower(x0 + 64 + Math.cos(a) * d, y0 + 64 + Math.sin(a) * d, bloom[2] ? 13 + random() * 3 : 11 + random() * 3, bloom) }
    }
    c.restore()
    // 옆에서 본 한 포기
    const g = y0 + S; clip(g); c.fillStyle = 'rgba(92,116,58,.01)'; c.fillRect(x0, g, S, S)
    if (i < LOW) {
      for (let j = 0; j < (r === 3 ? 40 : 80); j++) { const a = random() * 3.14, d = Math.sqrt(random()) * 50; leaf(x0 + 64 + Math.cos(a) * d * 1.05, g + S - 2 - Math.sin(a) * d * 1.1, -a + (random() - .5), 12 + random() * 9, LEAF[r][j % 3]) }
      if (bloom) for (let j = 0; j < 12; j++) { const a = .3 + 2.54 * ((j * .618) % 1), d = 44 + (j % 3) * 13; flower(x0 + 64 + Math.cos(a) * d * .86, g + S - 8 - Math.sin(a) * d * 1.18, 12 + random() * 3, bloom, .72) }
    } else for (let j = 0; j < (i === TALL ? 44 : 52); j++) {
      const x = x0 + 64 + (random() + random() - 1) * 46, tall = S * (i === TALL ? .45 + random() * .5 : .3 + random() * .5) * (r === 3 ? .8 : 1), tip = Math.max(x0 + 6, Math.min(x0 + S - 6, x + (random() - .5) * (i === TALL ? 40 : 66))), w = 1.6 + random() * 1.7, tone = c.createLinearGradient(0, g + S, 0, g + S - tall); BLADE[r].forEach((t, k) => tone.addColorStop(k / 2, t))
      c.fillStyle = tone; c.beginPath(); c.moveTo(x - w, g + S); c.quadraticCurveTo(x - w * .6, g + S - tall * .6, tip, g + S - tall); c.quadraticCurveTo(x + w, g + S - tall * .55, x + w, g + S); c.fill()
      if (i === TALL && r && j % 5 === 0) { c.strokeStyle = r === 1 ? '#cdb98a' : '#e6d6ae'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(tip, g + S - tall + 3); c.lineTo(tip + (tip - x) * .15, g + S - tall + 17); c.stroke() }
    }
    c.restore()
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const look = new THREE.MeshLambertMaterial({ map, alphaTest: .34, side: THREE.DoubleSide, vertexColors: true })
  look.onBeforeCompile = shader => {
    shader.uniforms.kBloom = row; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float kBloom;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.y-=kBloom*.25;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;') // 뒤에서 보아도 땅과 같은 빛을 받는다
  }
  return look
}

/** 한 자리에 심을 것: 테두리, 1㎡에 몇 포기, 고를 칸, 키와 폭(m). bare는 비울 자리 */
export interface Bed { ring: Point[]; per: number; mix: number[]; tall: number; wide: number; bare?: (x: number, z: number) => boolean; /** 바닥 높이. 없으면 땅 */ y?: number }
/** 심은 것을 한 덩어리로. 꽃은 누운 한 장과 엇갈려 선 두 장, 풀은 선 두 장 */
export function plantBeds(beds: Bed[], ground: (x: number, z: number) => number) {
  const at: number[] = [], uv: number[] = [], up: number[] = [], tone: number[] = [], random = dice(33)
  for (const { ring, per, mix, tall, wide, bare, y } of beds) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), gap = 1 / Math.sqrt(per)
    for (let a = x0; a < x1; a += gap) for (let c = z0; c < z1; c += gap) {
      const x = a + random() * gap, z = c + random() * gap; if (!inRing(x, z, ring) || bare?.(x, z)) continue
      // 같은 빛깔끼리 얼룩지게 모은다
      const cell = mix[Math.floor(Math.abs(Math.sin(x * .83 + z * .37) + Math.sin(z * .91 - x * .29) + random() * .7) * mix.length * .5) % mix.length], base = (y ?? ground(x, z)) + .01, size = .82 + random() * .36, h = tall * size, w = wide * size / 2, turn = random() * 3, l = .86 + random() * .24
      const quad = (corners: number[][], v0: number, v1: number) => { for (const k of [0, 1, 2, 0, 2, 3]) { at.push(...corners[k]); uv.push((cell + (k === 1 || k === 2 ? .99 : .01)) / CELLS, k > 1 ? v1 : v0); up.push(0, 1, 0); tone.push(l, l, l) } }
      for (const t of [turn, turn + 1.57]) { const dx = Math.cos(t) * w, dz = Math.sin(t) * w; quad([[x - dx, base, z - dz], [x + dx, base, z + dz], [x + dx, base + h, z + dz], [x - dx, base + h, z - dz]], .751, .874) }
      if (cell < LOW) { const p = Math.cos(turn) * w, q = Math.sin(turn) * w, lean = (random() - .5) * .06, high = base + h * .72; quad([[x - p + q, high - lean, z - q - p], [x + p + q, high + lean, z + q - p], [x + p - q, high + lean, z + q + p], [x - p - q, high - lean, z - q + p]], .876, .999) }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3))
  const mesh = new THREE.Mesh(g, sheet()); mesh.receiveShadow = true; mesh.userData.net = true; return mesh
}
export const round = (x: number, z: number, r: number): Point[] => Array.from({ length: 12 }, (_, i): Point => [x + Math.cos(i * .5236) * r, z + Math.sin(i * .5236) * r])
export const patch = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
