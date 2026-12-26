import type { Builder } from './builder'
import type { Point } from './campus'
import { slab, STAIRWELL } from './works'
import type { Floor, Kit } from './yards'

const FRAME = '#b9c0c1', PULL = '#e6eae9', PANE = '#394649', LIGHT = '#455356'
/** 유리벽에서 문인 줄 알아볼 수 있게 여닫는 문짝을 붙인다. 두 짝이 한 쌍이고 가운데에 긴 손잡이가 마주 선다.
 *  at은 유리 앞면의 문 가운데, yaw 쪽이 바깥. note는 문에 붙은 안내 종이. 짝 너비와 손잡이 길이는 거리뷰에서 본 크기 */
export function leaves(b: Builder, at: Point, y: number, yaw: number, o: { pairs?: number; w?: number; h?: number; gap?: number; frame?: string; panel?: string; pane?: string; note?: boolean; mat?: boolean } = {}) {
  const { pairs = 1, w = .92, h = 2.1, gap = .3, frame = FRAME, pane = PANE } = o, c = Math.cos(yaw), s = Math.sin(yaw)
  const put = (a: number, d: number, long: number, y0: number, y1: number, thick: number, tone: string) => b.box(long, y1 - y0, thick, at[0] + c * a + s * d, y + (y0 + y1) / 2, at[1] - s * a + c * d, tone, yaw, 30)
  for (let i = 0; i < pairs; i++) {
    const m = (i - (pairs - 1) / 2) * (w * 2 + gap)
    put(m, .06, w * 2 + .14, h, h + .09, .12, frame); if (o.mat !== false) put(m, .5, w * 2, 0, .015, .8, '#55595c')
    for (const e of [-1, 1]) {
      const mid = m + e * w / 2; put(mid, .035, w - .04, .02, h, .03, (i + (e > 0 ? 1 : 0)) % 2 ? LIGHT : pane); if (o.panel) put(mid, .055, w - .06, .08, .72, .03, o.panel)
      for (const u of [m + e * .035, m + e * (w - .02)]) put(u, .07, .06, 0, h, .06, frame); for (const v of [.04, h - .04]) put(mid, .07, w, v - .04, v + .04, .06, frame); if (o.panel) put(mid, .08, w, .7, .77, .05, frame)
      put(m + e * .13, .15, .035, .8, 1.5, .035, PULL); for (const v of [.86, 1.44]) put(m + e * .13, .11, .03, v - .015, v + .015, .08, PULL)
    }
    if (o.note !== false) { put(m - w * .55, .075, .22, 1.35, 1.66, .02, '#f2f3ee'); put(m + w * .6, .075, .3, 1.25, 1.62, .02, '#eef1f0'); put(m + w * .6, .087, .24, 1.52, 1.58, .01, '#4f79b8') }
  }
}

/** 종합관 동쪽 초록 지붕 아래: 단에서 지하로 내려가는 계단과 철문. 북쪽 절반은 콘크리트 판이 덮는다.
 *  지붕·단·판·사다리는 2025년 거리뷰 세 자리. 안쪽은 가려 있어 계단 칸수(20), 깊이(3.4m), 문은 어림 */
export function mainCellar(k: Kit, h: (v: number) => number, lane: number, top: number) {
  const pit = h(STAIRWELL.up), [x0, x1] = [-298.68, -295.36], z0 = 275.4, z1 = 283, mid = (x0 + x1) / 2, wide = x1 - x0, lid = h(lane) + .98, CON = '#b4b3a9', OLD = '#a5a599', b = k.b
  b.box(wide + .4, .3, z1 - z0 + .3, mid, pit - .15, (z0 + z1) / 2, '#8f8f88')
  k.tiers(mid, z1 - 20 * .3, wide, 20, .3, (h(top) - pit) / 20, Math.PI, CON, .04, pit)
  // 흙을 막는 벽. 동쪽 것은 길 위로 1m쯤 올라온 담이다
  k.lean([x0 - .12, z1], [x0 - .12, z0], .24, h(lane) + 1.2, h(lane) + 1.2, '#b9c1ba', undefined, { from: pit - .4 })
  k.lean([-295.2, z1], [-295.2, 273.4], .32, h(lane) + .95, lid + .2, '#c9c6b8', undefined, { from: pit - .4 }); k.lean([x0, z0 - .12], [x1, z0 - .12], .24, lid, lid, OLD, undefined, { from: pit - .4 })
  // 북쪽 절반을 덮은 판과 그 위로 오르는 쇠 사다리
  b.box(wide + .3, .22, 278.7 - 273.4, mid, lid + .1, (278.7 + 273.4) / 2, CON); b.box(wide, lid - h(lane) + .5, 2, mid, (lid + h(lane) - .5) / 2, 274.36, OLD)
  k.blocks.push({ ring: [[x0, 273.4], [-295.05, 273.4], [-295.05, 278.7], [x0, 278.7]], top: lid + .21, bottom: lid - .02 }, { ring: [[x0, 273.4], [-295.05, 273.4], [-295.05, z0], [x0, z0]], top: lid + .2, bottom: h(lane) - 1 })
  for (const x of [-296.3, -295.5]) b.box(.05, 1.5, .05, x, lid + .95, 278.5, '#8f979a'); for (let i = 0; i < 4; i++) b.box(.8, .04, .04, -295.9, lid + .5 + i * .38, 278.5, '#8f979a')
  // 벽을 따라 내려가는 손잡이, 아래 철문과 등
  const rise = (h(top) - pit) / 6; b.add(slab([x0 + .1, z1 - .1], [x0 + .1, z1 - 6], .05, [h(top) + .85, pit + .85], [h(top) + .9, pit + .9]), '#8d9698'); for (let i = 0; i < 5; i++) { const z = z1 - .4 - i * 1.25; b.box(.12, .04, .04, x0 + .06, h(top) + .84 - (z1 - z) * rise, z, '#8d9698') }
  leaves(b, [mid, z0 + .02], pit, 0, { w: .9, h: 2.1, note: false }); b.box(.7, .1, .16, mid, pit + 2.42, z0 + .1, '#f4efd9')
}

/** 종합관 서쪽 현관 앞 두 단. 길보다 두 단 높고 현관 양옆 기둥 밖까지 이어진다. 2025년 거리뷰 두 자리, 높이는 디딤 단 크기로 어림 */
export function mainWestStep(k: Kit, q: (s: number, d: number) => Point) {
  const road = Math.max(k.soil(...q(3.2, 4.4)), k.soil(...q(6.4, 4.2))), top = road + .34, ring = (s0: number, s1: number, d0: number, d1: number) => [q(s0, d0), q(s1, d0), q(s1, d1), q(s0, d1)]
  for (const [r, y, tone] of [[ring(-.35, 8.1, .35, 3.35), road + .17, '#b5b1a5'], [ring(0, 7.7, .35, 2.75), top, '#beb8a9'], [ring(.92, 5.32, -1.1, .4), top, '#beb8a9']] as [Point[], number, string][]) { k.b.volume(r, road - 1.2, y, tone); k.blocks.push({ ring: r, top: y, bottom: road - 1.2 }); k.deck(r, () => y) }
  return top
}

/** 미래관 서쪽 문 앞 벽돌 마당과 건물을 따라 정문 쪽으로 가는 길. 문과 마당은 2026년 거리뷰, 담 안쪽 길의 폭과 줄기는 가려 있어 어림 */
export const WEST_DOOR_FLOORS: { ring: Point[]; look: Floor }[] = [{ ring: [[-456.4, 303.4], [-450.4, 302.9], [-434.6, 301.6], [-434.6, 303.7], [-448.6, 304.9], [-449.6, 306], [-456, 306.4]], look: 'brick' }]
