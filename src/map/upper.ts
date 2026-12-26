import * as THREE from 'three'
import { LOW, patch, plantBeds, TALL } from './flowers'
import { laid } from './paint'
import type { Kit } from './yards'

/**
 * MCC관 윗마당(종합관 쪽): 유리벽을 따라 난 돌길, 풀빛 떨기 띠, 검은 화분, 한 단 높은 나무 바닥과 화분, 길 쪽 키 큰 풀.
 * 2025년 거리뷰 여러 자리에서 본 차례와 높이. 화분 개수와 떨기 낱낱의 자리는 어림. 바닥과 난간은 landmarks.ts, 유리 입구는 mcc.ts
 */
export function humanUpper(k: Kit) {
  const T = k.y(-372, 330), b = k.b, /** 유리벽 앞면 */ wall = (z: number) => -378.1 + (z - 310.8) * .0276, POT = '#a7a8a4', DARK = '#4a3f39'
  // 유리벽을 따라 난 긴 돌길
  { const g = new THREE.ShapeGeometry(new THREE.Shape([[-378.1, 306.8], [-374.9, 306.8], [-374.9, 361], [-376.8, 361]].map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, T + .012, 0); k.out.push(new THREE.Mesh(g, laid('granite'))) }
  const pot = (x: number, z: number, y: number, s: number, plant: 5 | 13, size: number) => { b.box(s, s * .95, s, x, y + s * .475, z, POT); b.box(s - .1, .04, s - .1, x, y + s * .95, z, '#5b4a38'); k.solid(x, z, s, s, 0, y + s, y - .5); k.grow(x, y + s * .86, z, plant, size) }
  for (const z of [313.4, 316.2, 323.8, 326.8, 329.8, 332.8, 335.8, 338.8, 341.8, 344.8, 347.8, 350.8, 353.8, 356.8, 359.6]) pot(wall(z) + .5, z, T, .58, 13, .62)
  // 돌길 옆 떨기 띠. 유리 입구 앞은 비운다
  const strips: [number, number][] = [[312.9, 317.2], [321, 361]]; for (const [z0, z1] of strips) { b.volume(patch(-374.9, z0, -374.1, z1), T - .1, T + .05, '#5a4a36'); for (let z = z0 + .35, i = 0; z < z1 - .2; z += .5, i++) k.grow(-374.5 + (i % 2 - .5) * .22, T - .1, z, 4, .36 + i * 7 % 5 * .05) }
  // 검은 화분: 불그스름한 풀빛 떨기
  { const [x0, z0, x1, z1] = [-374.6, 308.4, -368.5, 312.6]; b.volume(patch(x0, z0, x1, z1), T, T + .8, '#2b2d2e'); b.volume(patch(x0 + .1, z0 + .1, x1 - .1, z1 - .1), T + .78, T + .82, '#5a4a36'); k.solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, T + .85, T - 1); for (let i = 0; i < 24; i++) k.grow(x0 + .6 + (i % 6) * .98, T + .62, z0 + .55 + Math.floor(i / 6) * 1.02 + (i % 2) * .15, 4, .46 + i * 7 % 5 * .06) }
  // 한 단 높은 나무 바닥 둘. 사이는 줄무늬 길에서 유리 입구로 가는 길
  for (const [z0, z1] of [[313, 317.2], [321, 341.2]]) {
    const x0 = -374, x1 = -369.2, y = T + .32, ring = patch(x0, z0, x1, z1); b.volume(ring, T, y, DARK); for (let x = x0 + .15; x < x1; x += .15) b.box(.018, .006, z1 - z0, x, y + .002, (z0 + z1) / 2, '#332b27'); k.deck(ring, () => y); k.blocks.push({ ring, top: y - .02, bottom: T - 1 })
    for (let z = z0 + 1.1, i = 0; z < z1 - .6; z += 3.1, i++) { pot(x0 + .8, z, y, .62, 13, .7 + i % 2 * .12); pot(x1 - .9, z + 1.2 > z1 - .5 ? z : z + 1.2, y, .74, 5, .42 + i % 3 * .05) }
  }
  // 난간 앞 키 큰 풀과 떨기
  for (const [z0, z1] of [[313, 317.2], [321, 341.2]]) { b.volume(patch(-369.1, z0, -367.9, z1), T - .1, T + .1, '#5a4a36'); for (let z = z0 + .4, i = 0; z < z1; z += .75, i++) k.grow(-368.5 + (i % 2 - .5) * .3, T - .02, z, 4, .5 + i * 5 % 4 * .09) }
  k.out.push(plantBeds([
    { ring: patch(-369.05, 313, -367.95, 317.2), per: 5, mix: [TALL], tall: 1.25, wide: .7, y: T + .08 }, { ring: patch(-369.05, 321, -367.95, 341.2), per: 5, mix: [TALL], tall: 1.25, wide: .7, y: T + .08 },
    ...strips.map(([z0, z1]) => ({ ring: patch(-374.88, z0, -374.12, z1), per: 7, mix: [LOW, LOW, 2], tall: .34, wide: .45, y: T + .04 })), { ring: patch(-374.4, 308.6, -368.7, 312.4), per: 5, mix: [3, LOW, 0, LOW], tall: .5, wide: .5, y: T + .8 },
  ], () => T))
}
