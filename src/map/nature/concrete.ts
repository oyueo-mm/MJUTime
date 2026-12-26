import type { Builder } from '../builder'
import type { Side } from './side'

/** 노출 콘크리트: 거푸집 못 구멍과 윗보에서 흘러내린 빗물 자국. 틀은 m 0~wide, 기둥 두께는 thick, 깊이 deep */
export function concrete(f: Side, fine: Builder, head: number, thick: number, wide: number, deep: number, floor: number) {
  const hole = '#5a5850'; for (let h = floor + .45; h < head - .1; h += .62) {
    if (h < head - 1.1) for (let d = .35; d < deep; d += .78) for (const [m, e] of [[thick, 1], [wide - thick, -1], [0, -1], [wide, 1]]) f.box(fine, Math.min(m, m + e * .008), Math.max(m, m + e * .008), h, h + .04, d, d + .04, hole)
    for (let m = .28; m < wide; m += .56) if (h > head - 1.1 || m < thick || m > wide - thick) f.box(fine, m - .02, m + .02, h, h + .04, h > head - 1.4 ? -.042 : -.01, 0, hole) }
  for (let i = 0; i < wide * 3.4; i++) { const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, q = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1, m = i / 3.4 + r * .2, w = .03 + q * .1, t = .2 + r * r * .75; f.box(fine, m, m + w, head - t, head, -.036, -.02, q > .5 ? '#a19d92' : '#928e84') }
}
