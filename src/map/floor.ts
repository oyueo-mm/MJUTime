import { SOFT } from './ink'
import * as THREE from 'three'
import { fresh, kept } from './pictures'
import type { Point } from './campus'
import { grained } from './grain'
import { laid, paving } from './paint'

const SPAN = 8.1
let sheet: THREE.MeshStandardMaterial | null = null
fresh(() => { sheet = null })
/** 잿빛 돌바닥에 짙은 돌이 드문드문 섞인 무늬 */
function tiles() {
  if (sheet) return sheet
  const one = paving('stone'), size = one.width, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!; canvas.width = canvas.height = size * 3
  for (let i = 0; i < 9; i++) c.drawImage(one, i % 3 * size, Math.floor(i / 3) * size)
  c.fillStyle = 'rgba(120,122,122,.34)'; c.fillRect(0, 0, size * 3, size * 3)
  const m = size * 3 / SPAN; for (let i = 0; i < 26; i++) { const x = Math.floor(i * 7.3 % 27) * .3, z = Math.floor(i * 11.9 % 54) * .15; c.fillStyle = i % 4 ? 'rgba(58,62,66,.62)' : 'rgba(236,236,232,.5)'; c.fillRect(x * m, z * m, .29 * m, .14 * m) }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12
  return sheet = grained(new THREE.MeshStandardMaterial({ map, roughness: .95 }), 'plain')
}
/** 옥상이나 마당 바닥에 까는 돌무늬 한 장 */
export function tiled(ring: Point[], y: number) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), p = g.getAttribute('position'), uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SPAN, p.getZ(i) / SPAN); const mesh = new THREE.Mesh(g, tiles()); mesh.receiveShadow = true; return mesh
}

/** 옥상 잔디와 운동장 둘레의 모랫빛 바닥. 여러 곳을 한 덩어리로 깐다 */
const papers = kept<string, THREE.MeshStandardMaterial>()
function speckled(name: 'lawn' | 'cement') {
  const have = papers.get(name); if (have) return have
  if (name === 'lawn') { const lawn = laid('grass', '#868f54'); papers.set(name, lawn); return lawn }
  const made = laid('sand', '#c4ab8a'); papers.set(name, made); return made
}
export function spread(name: 'lawn' | 'cement', parts: [Point[], number][]) {
  const span = name === 'lawn' ? 7 : 6, at: number[] = [], paint: number[] = []
  for (const [ring, y] of parts) { const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).toNonIndexed(), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { at.push(p.getX(i), y, p.getZ(i)); paint.push(p.getX(i) / span, p.getZ(i) / span) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(paint, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const mesh = new THREE.Mesh(g, speckled(name)); mesh.receiveShadow = true; return mesh
}
