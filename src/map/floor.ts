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
