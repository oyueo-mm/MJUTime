import * as THREE from 'three'
import type { Point } from './campus'
import { adminLane } from './admin'
import { slab } from './works'
import type { Kit } from './yards'

/** 도서관과 행정동 사이 산책로와 '명지호수'. 자리는 항공사진, 나무 줄과 연못은 공개 사진 한 장의 각도로 어림(오차 1~2m) */
const AXIS = 264, SIDE = 2.75, HALF = 1.35
/** 나무 자리. 두 줄, 4.2m 간격 */
export const walkTrees: Point[] = Array.from({ length: 16 }, (_, i): Point => [-148.6 - (i >> 1) * 4.2, AXIS + (i % 2 ? SIDE : -SIDE)])
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

export function humanWalk(k: Kit) {
  const b = k.b, L = adminLane(k.y), G = L + .24, high = L + .64, curb = G + .1, water = G - .38, stone = '#b3aea3', west = -156, east = -141.6
  const far = [-151.6, -147.2], near = [-145.4, -142.2], z0 = AXIS - HALF, z1 = AXIS + HALF
  // 바닥 판. 연못 자리만 비운다
  for (const ring of [rect(west, 257.9, east, z0), rect(west, z1, east, 271.6), rect(west, z0, far[0], z1), rect(near[1], z0, east, z1)]) k.platform(ring, G, 'stone', '#aaa69b', 1.6)
  for (const [x0, x1] of [far, near]) {
    b.box(x1 - x0, .1, HALF * 2, (x0 + x1) / 2, water - .5, AXIS, '#3d4433')
    k.out.push(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, HALF * 2).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, water, AXIS), new THREE.MeshStandardMaterial({ color: '#4d6238', roughness: .08, metalness: .35, transparent: true, opacity: .86 })))
    for (const z of [z0, z1]) { const s = z < AXIS ? -1 : 1; b.box(x1 - x0 + .1, curb - water + .5, .42, (x0 + x1) / 2, (curb + water - .5) / 2, z + s * .12, stone); b.box(x1 - x0, .03, .012, (x0 + x1) / 2, water + .16, z - s * .1, '#7f7b70'); k.solid((x0 + x1) / 2, z + s * .12, x1 - x0, .42, 0, curb + .9, G - 1) }
    k.deck(rect(x0, z0, x1, z1), () => water - .3) // 뛰어들어도 무릎 깊이. 다시 뛰어 나온다
    for (let i = 0; i < 3; i++) { const x = x0 + .7 + i * (x1 - x0 - 1) / 3, z = AXIS + Math.sin(i * 2.4 + x) * .8; b.add(new THREE.SphereGeometry(.08, 8, 6).scale(1.7, .35, .55).rotateY(i * 1.3).translate(x, water + .01, z), i % 2 ? '#a9572c' : '#c0672f') }
  }
  b.box(.42, curb - water + .5, HALF * 2 + .7, far[0] - .1, (curb + water - .5) / 2, AXIS, stone); b.box(.42, curb - water + .5, HALF * 2 + .7, near[1] + .1, (curb + water - .5) / 2, AXIS, stone)
  k.solid(far[0] - .1, AXIS, .42, HALF * 2, 0, curb + .9, G - 1); k.solid(near[1] + .1, AXIS, .42, HALF * 2, 0, curb + .9, G - 1)
  // 두 연못 사이 화강석 다리
  { const x = (far[1] + near[0]) / 2, w = near[0] - far[1]; for (let i = 0; i < 4; i++) b.box(w, .3, 2.24, x, G + .02, AXIS - 3.39 + i * 2.26, i % 2 ? '#bdb8ac' : '#b7b2a6'); for (const z of [-.9, 0, .9]) b.box(w - .3, .7, .3, x, G - .48, AXIS + z, '#8c887d'); k.deck(rect(far[1], AXIS - 4.5, near[0], AXIS + 4.5), () => G + .17) }
  k.wall([[-152.4, 271.5], [east, 271.5]], .4, '#b3aea3', { cap: '#c2bdb1', thick: .3, top: high + .06 })
  // 가운데 낡은 나무 바닥
  { const h = Array.from({ length: 10 }, (_, i) => Math.max(G, k.y(-152 - i * 3, AXIS)) + .05), y = (x: number) => { const t = Math.max(0, Math.min(8.999, (-152 - x) / 3)), i = Math.floor(t); return h[i] + (h[i + 1] - h[i]) * (t - i) }; for (let i = 0; i < 9; i++) { const xa = -152 - i * 3, xb = xa - 3; for (let j = 0; j < 9; j++) { const z = AXIS - 1.2 + j * .3; b.add(slab([xa, z], [xb, z], .28, [y(xa) - .12, y(xb) - .12], [y(xa), y(xb)]), ['#a2988a', '#978d80', '#aca294'][(i * 2 + j) % 3]) } } k.deck(rect(-179, AXIS - 1.35, -152, AXIS + 1.35), x => y(x)) }
  // 나무 밑 다듬은 떨기나무와 그 사이 붉은 나무 탁자
  walkTrees.forEach(([x, z], i) => {
    const y = Math.max(k.y(x, z), G - (x > west ? 0 : 9)); b.box(2.2, .1, 1.3, x, y + .04, z, '#8a7350')
    if (i < 2) return
    if (i % 4 < 2 && i < 15) { const tx = x - 2.1, ty = Math.max(k.y(tx, z), tx > west ? G : -99); b.box(1.7, .07, .8, tx, ty + .74, z, '#6a2f29'); for (const d of [-.72, .72]) b.box(1.7, .06, .3, tx, ty + .44, z + d, '#74372f'); for (const e of [-.6, .6]) b.box(.08, .7, 1.5, tx + e, ty + .36, z, '#4c2420'); k.solid(tx, z, 1.7, 1.6, 0, ty + .75, ty - 1) }
  })
  // 쉼터 쪽으로 오르는 넓은 세 단. 서쪽은 오르막 바닥에 묻힌다
  ;[268.9, 269.75, 270.6].forEach((z, i) => { const y = high - (2 - i) * .135, ring = rect(-177, z, -152.4, 272.6); b.volume(ring, L - 1, y, i % 2 ? '#c2b8a4' : '#c9c0ad'); b.box(24.6, .135, .05, -164.7, y - .067, z - .01, '#a8946f'); k.deck(ring, () => y) })
}
