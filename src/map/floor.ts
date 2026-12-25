import * as THREE from 'three'
import type { Point } from './campus'
import { paving } from './paint'

const SPAN = 8.1
let sheet: THREE.MeshStandardMaterial | null = null
/** 잿빛 돌바닥에 짙은 돌이 드문드문 섞인 무늬 */
function tiles() {
  if (sheet) return sheet
  const one = paving('stone'), size = one.width, canvas = document.createElement('canvas'), c = canvas.getContext('2d')!; canvas.width = canvas.height = size * 3
  for (let i = 0; i < 9; i++) c.drawImage(one, i % 3 * size, Math.floor(i / 3) * size)
  c.fillStyle = 'rgba(120,122,122,.34)'; c.fillRect(0, 0, size * 3, size * 3)
  const m = size * 3 / SPAN; for (let i = 0; i < 26; i++) { const x = Math.floor(i * 7.3 % 27) * .3, z = Math.floor(i * 11.9 % 54) * .15; c.fillStyle = i % 4 ? 'rgba(58,62,66,.62)' : 'rgba(236,236,232,.5)'; c.fillRect(x * m, z * m, .29 * m, .14 * m) }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12
  return sheet = new THREE.MeshStandardMaterial({ map, roughness: .95 })
}
/** 옥상이나 마당 바닥에 까는 돌무늬 한 장 */
export function tiled(ring: Point[], y: number) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SPAN, p.getZ(i) / SPAN); const mesh = new THREE.Mesh(g, tiles()); mesh.receiveShadow = true; return mesh
}

/** 잔 얼룩이 있는 바닥. 여러 곳을 한 덩어리로 깐다 */
const papers = new Map<string, THREE.MeshStandardMaterial>()
function speckled(name: 'lawn' | 'cement') {
  const have = papers.get(name); if (have) return have
  const N = 512, canvas = document.createElement('canvas'), c = canvas.getContext('2d')!; canvas.width = canvas.height = N; let s = name.length * 41; const r = () => (s = s * 16807 % 2147483647) / 2147483647
  /** 가장자리를 넘는 얼룩은 반대쪽에도 찍어 이음새를 없앤다 */
  const blot = (x: number, y: number, a: number, b: number, tone: string) => { c.fillStyle = tone; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -a || x + dx > N + a || y + dy < -a || y + dy > N + a) continue; c.beginPath(); c.ellipse(x + dx, y + dy, a, b, r() * 3, 0, 7); c.fill() } }
  if (name === 'lawn') { c.fillStyle = '#7f9450'; c.fillRect(0, 0, N, N); for (let i = 0; i < 60; i++) blot(r() * N, r() * N, 20 + r() * 46, 14 + r() * 30, ['rgba(150,158,92,.16)', 'rgba(92,122,58,.18)', 'rgba(164,156,98,.12)'][i % 3]); for (let i = 0; i < 5200; i++) blot(r() * N, r() * N, 1.2 + r() * 2.6, .8 + r(), ['#8ba058aa', '#6d8443aa', '#98a566aa', '#5f7a3caa', '#a39f69aa'][i % 5]) }
  else { c.fillStyle = '#bfbab0'; c.fillRect(0, 0, N, N); for (let i = 0; i < 40; i++) blot(r() * N, r() * N, 24 + r() * 60, 16 + r() * 40, i % 2 ? 'rgba(255,252,244,.07)' : 'rgba(96,92,84,.06)'); for (let i = 0; i < 2400; i++) blot(r() * N, r() * N, .6 + r() * 1.2, .6 + r(), i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(70,66,60,.16)'); c.fillStyle = 'rgba(104,100,92,.5)'; for (const k of [0, N / 2]) { c.fillRect(k, 0, 1.6, N); c.fillRect(0, k, N, 1.6) } }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12
  const made = new THREE.MeshStandardMaterial({ map, roughness: 1 }); papers.set(name, made); return made
}
export function spread(name: 'lawn' | 'cement', parts: [Point[], number][]) {
  const span = name === 'lawn' ? 7 : 6, at: number[] = [], paint: number[] = []
  for (const [ring, y] of parts) { const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).toNonIndexed(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { at.push(p.getX(i), y, p.getZ(i)); paint.push(p.getX(i) / span, p.getZ(i) / span) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(paint, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const mesh = new THREE.Mesh(g, speckled(name)); mesh.receiveShadow = true; return mesh
}
