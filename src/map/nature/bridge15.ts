import type { Point } from '../campus'
import type { Tools } from './buildings'
import { nearby } from './near'
import { side } from './side'

/**
 * 제1·제5공학관을 잇는 열린 복도 세 층과 그 옆 유리 승강기 탑.
 * 거리뷰 두 해와 드론 영상: 맨 위는 난간 없는 납작한 흰 지붕이고, 그 밑 세 층은 짙은 회색 판 난간에 가는 손잡이가 떠 있다.
 * 탑은 유리에 쇠살, 모서리는 옅은 콘크리트, 서쪽 가운데에 불투명한 승강로가 위까지 이어진다.
 * 어림: 승강기 문과 층 번호, 복도 양 끝의 유리문. 사진에는 난간에 가려 안 보인다
 */
/** s는 1공학관 벽에서 5공학관 쪽으로, o는 복도 서쪽 난간에서 동쪽으로 */
export const span = (s: number, o: number): Point => [22.7 + s * .5446 + o * .8387, -100.1 + s * .8387 - o * .5446]
export const LONG = 18.8, WIDE = 4.3
const strip = (s0: number, s1: number, o0: number, o1: number): Point[] => [span(s0, o0), span(s1, o0), span(s1, o1), span(s0, o1)]
/** 복도 밑 1층 네모. 두 건물 벽 속까지 조금 들어간다 */
export const HALL: Point[] = [span(-.8, WIDE), span(LONG + .5, WIDE), span(LONG + .5, 0), span(-.8, 0)]
/** 층 바닥 셋과 지붕 */
const DECKS = [6.4, 9.3, 12.3], ROOF = 15.4, /** 탑: 복도와 살짝 떨어져 있다 */ T0 = 8.35, T1 = 16.3, GAP = -.55, DEEP = -6.65, /** 승강기 앞 */ L0 = 10.7, L1 = 13.9

export function bridge15({ b, group, solids, no }: Tools, y0: number) {
  const { fine, close } = nearby(group, span(9, 2), y0 + 9, 190), panel = '#8d9396', seam = '#747a7d', steel = '#c3c9ca', pale = '#d6d5ce', soffit = '#d9dad6', dark = '#3a4246'
  const west = side(span(0, 0), span(LONG, 0), span(9, 2), y0), east = side(span(0, WIDE), span(LONG, WIDE), span(9, 2), y0)
  // 지붕: 옅은 윗면, 회색 판 앞턱
  b.volume(strip(-.2, LONG + .2, .12, WIDE - .12), y0 + ROOF - .5, y0 + ROOF + .02, '#e4e6e3'); for (const e of [west, east]) { e.box(b, 0, LONG, ROOF - .62, ROOF + .1, -.12, .14, '#a9aeb0'); e.box(b, 0, LONG, ROOF + .1, ROOF + .15, -.16, .18, '#e9ebe8'); for (let m = 1.8; m < LONG - .5; m += 1.8) e.box(fine, m - .015, m + .015, ROOF - .62, ROOF + .1, -.13, 0, seam) }
  // 난간벽: 바닥 옆까지 내려 덮는 짙은 판, 세로 이음, 위에 뜬 손잡이
  const guard = (e: typeof west, m0: number, m1: number, f: number) => { e.box(b, m0, m1, f - .38, f + .68, -.12, .06, panel); e.box(b, m0, m1, f + .68, f + .73, -.15, .09, '#a7acae'); for (let m = Math.ceil(m0 / 1.2 + .1) * 1.2; m < m1 - .1; m += 1.2) { e.box(fine, m - .012, m + .012, f - .38, f + .68, -.13, 0, seam); e.box(fine, m - .02, m + .02, f + .7, f + 1.04, -.05, -.01, steel) } e.box(b, m0, m1, f + 1.04, f + 1.09, -.06, 0, steel) }
  for (const f of DECKS) {
    b.volume(strip(-.2, LONG + .2, .06, WIDE - .06), y0 + f - .32, y0 + f, soffit); b.volume(strip(.3, LONG - .3, .1, WIDE - .1), y0 + f, y0 + f + .02, '#a5a49d')
    guard(east, 0, LONG, f); guard(west, 0, L0, f); guard(west, L1, LONG, f)
    // 승강기 앞: 탑까지 건너는 짧은 바닥과 옆막이
    b.volume(strip(L0, L1, GAP - .02, .1), y0 + f - .3, y0 + f + .02, '#a5a49d'); for (const m of [L0, L1]) west.box(b, m - .05, m + .05, f - .3, f + 1.05, GAP, .02, panel)
    for (let s = 1.6; s < LONG; s += 3.1) { const [x, z] = span(s, WIDE / 2), up = (f === DECKS[2] ? ROOF - .5 : f + 2.62); fine.box(.62, .07, .3, x, y0 + up - .04, z, '#f4f2e6', west.yaw) }
  }
  // 기둥: 1공학관과 탑 사이, 그리고 5공학관 앞
  for (const s of [4.3, 17.7]) for (const o of [.36, WIDE - .36]) { const [x, z] = span(s, o); b.box(.46, ROOF + .4, .46, x, y0 + (ROOF - 1) / 2, z, '#c9c8c1', west.yaw) }
  // 두 건물로 들어가는 유리문
  for (const [w, tone] of [[side(span(0, 0), span(0, WIDE), span(-2, 2), y0), '#cdd3da'], [side(span(LONG, 0), span(LONG, WIDE), span(LONG + 2, 2), y0), '#d3d5d2']] as const) for (const f of DECKS) {
    const m = WIDE / 2, h = f + .02; w.box(b, .08, WIDE - .08, f - .02, f + 2.56, -.26, .1, tone)
    w.box(b, m - 1.42, m + 1.42, h, h + 2.46, -.31, 0, dark); for (const e of [-1, 1]) { w.box(b, m + e * .5 - .45, m + e * .5 + .45, h + .08, h + 2.02, -.34, 0, 'glass#6d8a92'); w.box(b, m + e * 1.21 - .15, m + e * 1.21 + .15, h + .08, h + 2.02, -.34, 0, 'glass#6d8a92'); w.box(fine, m + e * .1 - .02, m + e * .1 + .02, h + .8, h + 1.4, -.42, -.36, '#e2e4e2'); w.box(fine, m + e * .5 - .4, m + e * .5 + .4, h + 1.18, h + 1.24, -.35, -.3, '#cfd8d8') }
    w.box(b, m - 1.34, m + 1.34, h + 2.1, h + 2.4, -.34, 0, 'glass#7f9aa0'); w.box(fine, m - .3, m + .3, h + 2.14, h + 2.36, -.4, -.33, '#2f8f5b')
  }
  // 탑: 유리 몸, 옅은 모서리 기둥, 층마다 가로대, 위로 내민 콘크리트 머리
  const q = strip(T0, T1, DEEP, GAP), top = 17, c = span((T0 + T1) / 2, (DEEP + GAP) / 2), faces = [[span(T0, GAP), span(T1, GAP)], [span(T0, DEEP), span(T1, DEEP)], [span(T0, DEEP), span(T0, GAP)], [span(T1, DEEP), span(T1, GAP)]].map(([p, r]) => side(p, r, c, y0))
  b.volume(q, y0 - 1, y0 + top, 'glass#6f9fae'); b.volume(strip(T0 - .3, T1 + .3, DEEP - .3, GAP + .28), y0 + top - .1, y0 + 19.9, pale); b.volume(strip(T0 - .36, T1 + .36, DEEP - .36, GAP + .33), y0 + 19.75, y0 + 19.95, '#e3e2dc')
  for (const [i, s] of faces.entries()) {
    for (const m of [0, s.long - .42]) s.box(b, m, m + .42, -1, top, -.09, .2, pale); for (const h of [...DECKS, 3.4, ROOF]) s.box(b, .4, s.long - .4, h - .22, h + .12, -.07, .1, '#c9cfcf')
    const n = Math.round((s.long - .84) / 1.02); for (let j = 1; j < n; j++) { const m = .42 + (s.long - .84) * j / n; s.box(b, m - .03, m + .03, -.6, top, -.08, .05, '#aab4b6') } for (const h of [1.7, 4.9, 7.9, 10.8, 13.9]) s.box(fine, .4, s.long - .4, h - .025, h + .025, -.08, .05, '#aab4b6')
    // 서쪽 한가운데를 오르는 승강로 벽
    if (i === 1) { s.box(b, s.long / 2 - .62, s.long / 2 + .62, -1, top, -.12, .1, '#dcdbd4'); for (let h = 1.2; h < top; h += 1.45) s.box(fine, s.long / 2 - .62, s.long / 2 + .62, h - .01, h + .01, -.127, 0, '#b3b2aa') }
  }
  // 복도 쪽 승강기: 층마다 옅은 벽 안에 쇠문 두 짝, 부름 단추, 층 번호
  { const e = side(span(T0, GAP), span(T1, GAP), c, y0), m = (L0 + L1) / 2 - T0; for (const [i, f] of DECKS.entries()) { const h = f + .02; e.box(b, L0 - T0, L1 - T0, h - .02, h + 2.55, -.13, .1, '#dcdbd4'); e.box(b, m - .68, m + .68, h, h + 2.22, -.18, 0, '#8f979a'); for (const s of [-1, 1]) e.box(b, m + s * .28 - .265, m + s * .28 + .265, h + .02, h + 2.12, -.2, 0, '#c5cbcd'); e.box(fine, m - .006, m + .006, h, h + 2.12, -.205, 0, '#5b6265'); e.box(fine, m - .3, m + .3, h + 2.27, h + 2.42, -.17, 0, '#1f2527'); e.box(fine, m - .1, m + .1, h + 2.3, h + 2.39, -.18, 0, '#e0532f'); e.box(fine, m + .92, m + 1.06, h + 1, h + 1.32, -.16, 0, '#aeb5b7'); e.box(fine, m + .96, m + 1.02, h + 1.17, h + 1.23, -.18, 0, '#f3d37a'); fine.box(1.3, .012, .8, ...((p: Point): [number, number, number] => [p[0], y0 + f + .03, p[1]])(e.at(m, -.5)), '#5a5f60', e.yaw); no(e.at(m - 1.1, -.15), y0 + f + 1.55, -e.n[0], -e.n[1], '#3b5f86', .5, `${i + 3}`) } }
  // 땅에서 타는 문: 1공학관을 바라보는 쪽
  { const s = faces[2], m = s.long - 1.75; s.box(b, m - 1.1, m + 1.1, -.4, 2.5, -.14, .1, dark); for (const e of [-.5, .5]) { s.box(b, m + e - .44, m + e + .44, .06, 2.1, -.18, 0, 'glass#6d8a92'); s.box(fine, m + e * .2 - .02, m + e * .2 + .02, .8, 1.35, -.26, -.2, '#e2e4e2') } s.box(b, m - 1.5, m + 1.5, 2.55, 2.68, -1.3, 0, '#c9cdcc'); s.box(b, m - 1.5, m + 1.5, -.4, .04, -1.3, 0, '#a5a49d') }
  close()
  solids.push({ ring: q, top: y0 + 20 }, ...DECKS.map(f => ({ ring: strip(0, LONG, 0, WIDE), top: y0 + f + .7, bottom: y0 + f - .4 })), { ring: strip(0, LONG, 0, WIDE), top: y0 + ROOF + .1, bottom: y0 + ROOF - .6 })
}
