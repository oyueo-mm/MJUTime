import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Kit } from '../yards'
import { clipped } from '../ivy'

/** 옆모습을 돌려 만든 다듬은 나무. 겉은 살짝 울퉁불퉁하다 */
function turned(x: number, y: number, z: number, h: number, r: number, side: (t: number) => number, turns = 11, rows = 7) {
  const at: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= turns; i++) { const t = j / rows, a = i % turns / turns * Math.PI * 2, w = r * side(t) * (1 + .07 * Math.sin(a * 3 + t * 9 + x) + .05 * Math.sin(a * 7 - t * 13 + z)); at.push(x + Math.cos(a) * w, y + t * h, z + Math.sin(a) * w); uv.push(i / turns * Math.max(1, Math.round(r * 4)), t * h / 1.6) }
  for (let j = 0; j < rows; j++) for (let i = 0; i < turns; i++) { const p = j * (turns + 1) + i, q = p + turns + 1; index.push(p, q, p + 1, p + 1, q, q + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g
}
const put = (k: Kit, parts: THREE.BufferGeometry[], tone: string, bright: number) => { const mesh = new THREE.Mesh(mergeGeometries(parts), clipped(tone, bright)); mesh.castShadow = mesh.receiveShadow = true; k.out.push(mesh) }
/** 뾰족하게 다듬은 주목. [x, z, 높이, 밑 반지름] */
export function yews(k: Kit, spots: [number, number, number, number][]) {
  put(k, spots.map(([x, z, h, r]) => { const y = k.y(x, z); k.solid(x, z, r, r, 0, y + h * .7, y - 1); return turned(x, y - .05, z, h, r, t => t < .14 ? .8 + .2 * Math.sin(t / .14 * Math.PI / 2) : Math.pow(1 - (t - .14) / .86, .8) + .02) }), '#aebfa6', 1.3)
}
/** 둥글게 다듬은 떨기. [x, z, 반지름] */
export function globes(k: Kit, spots: [number, number, number][], tone = '#c9cf9a') {
  put(k, spots.map(([x, z, r]) => turned(x, k.y(x, z) - r * .15, z, r * 1.75, r, t => Math.sqrt(Math.max(0, 1 - (t * 1.85 - .85) ** 2)) + .01, 8, 5)), tone, 2.6)
}
