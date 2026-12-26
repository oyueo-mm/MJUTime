import * as THREE from 'three'
import type { Point } from '../campus'
import type { Shape } from '../works'
import type { Kit, Yard } from '../yards'
import { HALL, span } from './bridge15'
import { nearby } from './near'
import { side } from './side'
import { area, at, SIX } from './steps'

/**
 * 제1·제5공학관 사이 안마당. 두 건물, 정문 콘크리트 틀의 뒷벽, 열린 복도가 사방을 막아 하늘만 트인 마당이다.
 * 항공사진 그늘을 밝혀 보면 복도와 틀 사이는 옅은 포장이고, 두 건물 벽 밑은 턱을 두른 짙은 화단 띠다.
 * 어림: 마당 높이(정문 안 바닥과 같게), 복도 밑 1층 벽과 문, 화단의 떨기
 */
const FLOOR = SIX * 3 - .12, BACK = -9, EDGE = -13.4, L = -3.2, R = 16.6
/** 복도 밑: 정문 쪽 낮은 땅과 서쪽 마당의 높은 땅이 만나는 자리. 벽이 그 턱을 받친다 */
const WEST: Point = [24, -84]
export const courtPads: Shape[] = [
  { ring: area(-21, -15.2, L - .4, 17.2), from: WEST, soft: .2, shape: () => 0 },
  { ring: area(-15.2, BACK + .2, L - .4, 17.2), from: at(18, 6), soft: .2, shape: () => FLOOR - .35 },
  // 틀 뒤 좁은 길: 1공학관 벽 앞에서 유리 복도까지 고르게 오른다
  { ring: [span(-4, -9), span(6.5, -9), span(6.5, .3), span(-4, .3)], from: WEST, soft: 1.5, shape: (x, z) => -.07 * Math.max(0, -(((x - 22.7) * .8387) - (z + 100.1) * .5446)) },
]

function build(k: Kit) {
  const { b } = k, base = k.y(...at(18, 6)), floor = base + FLOOR, west = k.y(...WEST), f = side(HALL[0], HALL[1], HALL[2], floor), rise = west - floor, top = rise + 3.1
  const group = new THREE.Group(), { fine, close } = nearby(group, at(-11, 6), floor + 2, 140), stone = '#8b8f90', pale = '#c9c8c1', dark = '#3b4347'
  k.platform(area(EDGE - .8, BACK + .02, L, R), floor, 'granite', stone, 1.2)
  // 벽 밑 화단 두 줄: 낮은 돌 턱 안에 떨기
  for (const [m0, m1] of [[L, -.7], [14.5, R]] as const) {
    const ring = area(EDGE + .5, BACK - .05, m0, m1); b.volume(ring, floor - .2, floor + .22, '#b9bab6'); const inner = area(EDGE + .68, BACK - .23, m0 + .18, m1 - .18); b.volume(inner, floor, floor + .25, '#5a4a39'); k.blocks.push({ ring, top: floor + .25, bottom: floor - 1 })
    for (let i = 0; i < 5; i++) for (const e of [.3, .7]) k.grow(...((p: Point): [number, number, number] => [p[0], floor + .2, p[1]])(at(EDGE + 1 + i * .72, m0 + (m1 - m0) * e)), 4, .44 + (i * 3 + e * 10) % 4 * .04)
  }
  // 복도 밑 1층: 서쪽 마당 높이까지 돌벽이 받치고, 그 위로 유리 복도가 두 건물을 잇는다
  b.volume(HALL, floor - 1.5, west + .02, stone); b.volume(HALL, west + 2.85, west + 3.1, pale)
  const glazed = (s: ReturnType<typeof side>, low: number) => { const n = Math.max(2, Math.round(s.long / 1.6)); s.box(b, .1, s.long - .1, low, low + 2.85, .12, .22, 'glass#6b8087'); for (let i = 0; i <= n; i++) { const m = .08 + (s.long - .16) * i / n; s.box(b, m - .05, m + .05, low, low + 2.85, .02, .2, '#aeb6b8') } for (const h of [.06, .9, 2.8]) s.box(fine, 0, s.long, low + h - .04, low + h + .04, .03, .18, '#aeb6b8') }
  glazed(f, rise); glazed(side(HALL[2], HALL[3], HALL[0], west), 0); f.box(b, -.05, f.long + .05, top - .28, top + .06, -.12, .1, pale); f.box(b, 0, f.long, rise - .12, rise + .04, -.08, .1, pale)
  for (let m = 1.6; m < f.long - .5; m += 1.6) f.box(fine, m - .012, m + .012, 0, rise - .12, -.012, .02, '#6f7375'); f.box(fine, 0, f.long, rise / 2 - .012, rise / 2 + .012, -.012, .02, '#6f7375')
  // 마당으로 나오는 문
  { const m = f.long * .52; f.box(b, m - 1.05, m + 1.05, 0, 2.2, -.05, .1, dark); for (const e of [-.5, .5]) f.box(b, m + e - .44, m + e + .44, .08, 2.08, -.09, .05, 'glass#5f7278'); for (const e of [-.1, .1]) f.box(fine, m + e - .02, m + e + .02, .85, 1.35, -.14, -.09, '#d7dbdb') }
  k.blocks.push({ ring: HALL, top: west + 3.1, bottom: floor - 1 })
  // 틀의 뒷벽: 거푸집 줄눈과 옆으로 긴 창
  { const w = side(at(BACK, 0), at(BACK, 12.3), at(0, 6), floor); for (const m of [2.46, 4.92, 7.38, 9.84]) w.box(fine, m - .015, m + .015, 0, 6.4, -.02, .01, '#77766f'); for (const h of [2.4, 4.7]) w.box(fine, 0, 12.3, h - .015, h + .015, -.02, .01, '#77766f'); w.box(b, 0, 12.3, 0, 6.4, -.012, .02, '#bebbb1'); for (const m of [3.7, 8.6]) { w.window(b, m, .06, 1.9, 2.15, { split: [.5], frame: '#5b6366', glass: '#5f7278' }); w.window(b, m, 3.3, 3.6, 1.2, { split: [.33, .66], frame: '#5b6366', glass: '#5f7278' }) } }
  // 틀과 두 건물 사이 틈을 막는 낮은 담
  k.wall([at(BACK + .1, 12.3), at(BACK + .1, R)], 0, '#b4b3ac', { top: base + 3.3, cap: '#c9c8c1' }); k.wall([at(BACK + .1, 0), at(BACK + .1, L)], 0, '#b4b3ac', { top: floor + .45, cap: '#c9c8c1' })
  close(); k.out.push(group)
}
export const court15: Partial<Yard> = { floors: [{ ring: area(-21, BACK, L - .4, 17), look: 'granite' }], build }
