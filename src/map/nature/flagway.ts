import * as THREE from 'three'
import type { Point } from '../campus'
import { crackle } from '../paint'
import type { Kit } from '../yards'

/**
 * 정문에서 올라가는 길 동쪽, 보도의 산울타리 너머로 나란히 난 돌길. 제각각인 판돌 사이로 풀이 자란다.
 * 큰길 모퉁이에서 z -262까지는 항공사진과 2025년 거리뷰로 쟀고, 벚나무에 가린 그 남쪽은 어림
 */
export const FLAGWAY: Point[] = [[99.4, -297.6], [100, -294], [100.2, -290], [100.6, -285], [101.5, -280], [102.7, -275], [103.8, -270], [104.6, -265], [105.2, -260], [105.9, -254], [106.3, -247], [106.4, -238], [106.7, -231], [107.2, -225.4], [106.8, -221.6], [105.6, -219.6], [104.2, -219]]
/** 돌길과 보도 사이의 두툼한 떨기 울타리 */
export const FLAGWAY_HEDGES: { line: Point[]; w: number; h: number }[] = [
  { line: [[96, -295], [98, -295.4], [98.2, -293.9]], w: .7, h: .6 }, { line: [[95.6, -292.5], [98.2, -292.6]], w: .8, h: .6 }, { line: [[95.7, -290.1], [98.5, -290.2]], w: 1.1, h: .66 }, { line: [[96, -287.6], [98.6, -287.6]], w: 1.4, h: .72 },
  { line: [[97.5, -284.6], [98.1, -281]], w: 2, h: .8 }, { line: [[98.8, -278], [99.7, -273.6]], w: 2.1, h: .82 }, { line: [[100.4, -271], [101.4, -266.6]], w: 2, h: .8 }, { line: [[102.2, -263], [102.8, -259.4]], w: 1.7, h: .75 }, { line: [[106.4, -217], [107.3, -208.4]], w: .8, h: .62 },
]
const wide = (i: number) => i === 0 ? 1.5 : i === 1 ? 1.15 : .9

export function flagway(k: Kit) {
  // 0.8m마다 끊고 가장자리를 들쭉날쭉하게
  const spine: { p: Point; w: number }[] = []; FLAGWAY.forEach((p, i) => { if (!i) return; const o = FLAGWAY[i - 1], n = Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) / .8); for (let j = i > 1 ? 1 : 0; j <= n; j++) spine.push({ p: [o[0] + (p[0] - o[0]) * j / n, o[1] + (p[1] - o[1]) * j / n], w: wide(i - 1) + (wide(i) - wide(i - 1)) * j / n }) })
  const pos: number[] = [], uv: number[] = [], index: number[] = [], left: Point[] = [], right: Point[] = [], M = 4
  spine.forEach(({ p, w }, i) => {
    const a = spine[Math.max(0, i - 1)].p, c = spine[Math.min(spine.length - 1, i + 1)].p, d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [-(c[1] - a[1]) / d, (c[0] - a[0]) / d]
    for (let j = 0; j <= M; j++) { const e = (j / M * 2 - 1) * (w + (j % M ? 0 : Math.sin(i * 2.7 + j * 1.9) * .13)), x = p[0] + n[0] * e, z = p[1] + n[1] * e; pos.push(x, k.soil(x, z) + .035, z); uv.push(x / 4, z / 4); if (j === 0) left.push([x, z]); if (j === M) right.push([x, z]); if (i && j) { const o = i * (M + 1) + j, q = o - M - 1; index.push(q - 1, o - 1, q, q, o - 1, o) } }
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals()
  const map = new THREE.CanvasTexture(crackle(['#a3a5a1', '#b4b5af', '#93968f', '#a9a89f'], '#5f7440', 7, 3)); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .95, side: THREE.DoubleSide })); mesh.receiveShadow = true; k.out.push(mesh); k.ways.push({ ring: [...left, ...right.reverse()], at: k.soil })
}
