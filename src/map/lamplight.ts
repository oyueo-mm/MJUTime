import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** 광장과 길가 등의 등알과, 밤에 그 둘레로 번지는 빛. 등알은 한 덩이, 번지는 빛은 점 한 묶음이고 낮에는 그리지 않는다.
 *  켜고 끄는 것은 world.ts의 setLights가 `userData.lamp`로 부른다 */
export function lamplight(lenses: { shape: THREE.BufferGeometry; at: [number, number, number] }[]): THREE.Object3D[] {
  if (!lenses.length) return []
  const plain = lenses.map(({ shape }) => { const g = shape.index ? shape.toNonIndexed() : shape; g.deleteAttribute('uv'); g.deleteAttribute('normal'); if (g !== shape) shape.dispose(); return g })
  const lens = new THREE.Mesh(mergeGeometries(plain), new THREE.MeshBasicMaterial({ color: '#ddd7c4' })); plain.forEach(g => g.dispose())
  lens.userData.lamp = (level: number) => lens.material.color.set(level ? '#ffe9c0' : '#ddd7c4')
  const c = document.createElement('canvas'), p = c.getContext('2d')!; c.width = c.height = 64
  const g = p.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,226,173,.95)'); g.addColorStop(.14, 'rgba(255,214,150,.45)'); g.addColorStop(.5, 'rgba(255,200,130,.2)'); g.addColorStop(1, 'rgba(255,190,120,0)'); p.fillStyle = g; p.fillRect(0, 0, 64, 64)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  const at = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lenses.flatMap(l => l.at), 3))
  const halo = new THREE.Points(at, new THREE.PointsMaterial({ map, size: 3.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  halo.visible = false; halo.raycast = () => {}; halo.userData.lamp = (level: number) => { halo.visible = level > 0; halo.material.opacity = level * .8 }
  return [lens, halo]
}
