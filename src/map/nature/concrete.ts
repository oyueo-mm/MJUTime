import * as THREE from 'three'
import type { Builder } from '../builder'
import type { Side } from './side'

/** 노출 콘크리트: 거푸집 못 구멍과 윗보에서 흘러내린 빗물 자국. 틀은 m 0~wide, 기둥 두께는 thick, 깊이 deep */
export function concrete(f: Side, fine: Builder, head: number, thick: number, wide: number, deep: number, floor: number) {
  // 못 구멍은 바깥을 보는 납작한 원이다. 두께가 있으면 벽 속이나 비스듬한 데서 떠 있는 조각으로 보인다
  const hole = (m: number, d: number, h: number, nx: number, nz: number) => { const [x, z] = f.at(m, d); fine.add(new THREE.CircleGeometry(.021, 8).rotateY(Math.atan2(nx, nz)).translate(x, f.y0 + h, z), '#5a5850') }
  const [ux, uz] = f.u, [nx, nz] = f.n
  for (let h = floor + .45; h < head - .1; h += .62) {
    if (h < head - 1.1) for (let d = .35; d < deep; d += .78) for (const [m, e] of [[thick, 1], [wide - thick, -1], [0, -1], [wide, 1]]) hole(m + e * .006, d, h, ux * e, uz * e)
    for (let m = .28; m < wide; m += .56) if (h > head - 1.1 || m < thick || m > wide - thick) hole(m, h > head - 1.4 ? -.042 : -.01, h, -nx, -nz) }
  for (let i = 0; i < wide * 3.4; i++) { const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, q = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1, m = i / 3.4 + r * .2, w = .03 + q * .1, t = .2 + r * r * .75; f.box(fine, m, m + w, head - t, head, -.036, -.02, q > .5 ? '#a19d92' : '#928e84') }
}
