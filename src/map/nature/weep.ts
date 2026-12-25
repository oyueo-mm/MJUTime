import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Kit } from '../yards'
import { drape, fronds } from '../ivy'

/** 늘어진 가지: 나무갓 둘레에 드리운 잎 장막을 한 덩어리로 만든다. [x, z, 갓 반지름, 처마 높이, 늘어진 길이] */
export function weep(k: Kit, spots: [number, number, number, number, number][], n = 9) {
  const before = k.out.length
  for (const [x, z, w, top, drop] of spots) {
    const y = k.y(x, z)
    for (const [q, up, len] of [[1, top, drop], [.66, top + .9, drop - .2]]) for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n + q * 3, c = a + Math.PI * 2 / n, m = (a + c) / 2
      drape(k, [x + Math.cos(a) * w * q, z + Math.sin(a) * w * q], [x + Math.cos(c) * w * q, z + Math.sin(c) * w * q], [y + up + Math.sin(i * 2.3) * .35, y + up + Math.sin((i + 1) % n * 2.3) * .35], [Math.cos(m), Math.sin(m)], len)
    }
  }
  const parts = k.out.splice(before) as THREE.Mesh[], one = new THREE.Mesh(mergeGeometries(parts.map(p => p.geometry)), parts[0].material)
  one.castShadow = parts[0].castShadow; one.receiveShadow = parts[0].receiveShadow; k.out.push(one)
}

/** 가지가 우산처럼 휘어 길게 처지는 나무. 가닥마다 길이와 휨이 달라 가장자리가 들쭉날쭉하다. [x, z, 갓 반지름, 처마 높이, 늘어진 길이] */
export function willow(k: Kit, spots: [number, number, number, number, number][]) {
  fronds(k, spots.flatMap(([x, z, w, top, drop], t) => { const y = k.y(x, z), r = (i: number, s: number) => Math.abs(Math.sin(i * s + t * 2.7 + 1))
    return [[1, 11, 0], [.72, 8, .7], [.42, 5, 1.2]].flatMap(([q, n, up], ring) => Array.from({ length: n }, (_, i) => { const o = w * q * (.86 + r(i, 3.7) * .28), h = y + top + up + r(i, 5.1) * .5, len = drop * (.62 + r(i, 7.9) * .42) + up * .5
      return { x, z, a: (i + r(i, 2.3) * .5) * Math.PI * 2 / n + ring, w: 1.9 + r(i, 4.4) * .9, points: [[o * .2, h + .9], [o * .62, h + .75], [o * .92, h + .1], [o * 1.06, h - len * .45], [o * 1.02, h - len]] as [number, number][] } })) }))
}
