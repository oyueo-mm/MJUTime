import * as THREE from 'three'
import { Builder } from '../builder'
import type { Point } from '../campus'

/** 멀리서는 안 보이는 잔손질(창살, 유리 칸, 난간)을 담는 조립기. close를 부르면 그 자리에서 reach 안에 들 때만 그려진다 */
export function nearby(group: THREE.Group, [x, z]: Point, y: number, reach = 330) {
  const fine = new Builder()
  const close = () => {
    const lod = new THREE.LOD(), parts = new THREE.Group()
    for (const mesh of fine.finish()) { mesh.castShadow = false; mesh.receiveShadow = true; mesh.position.set(-x, -y, -z); parts.add(mesh) }
    lod.position.set(x, y, z); lod.addLevel(parts, 0); lod.addLevel(new THREE.Object3D(), reach, .05); group.add(lod)
  }
  return { fine, close }
}
