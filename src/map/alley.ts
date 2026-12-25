import * as THREE from 'three'
import type { Point } from './campus'
import type { Look, Sheets } from './library'
import { mix } from './masonry'
import { slab } from './works'
import type { Kit } from './yards'

/** 생활관 후문 앞 골목의 집 다섯과 기와 대문. 자리는 지도 자료, 길 쪽 얼굴은 2026년 7월 골목 거리뷰.
 *  길에서 안 보이는 뒷면 창과 집 높이(1m)는 어림. ring은 서북 모서리부터 시계 방향 */
type Ring = [Point, Point, Point, Point]
/** 후문 북쪽 네거리의 검은 화강석 집: 아래 두 층은 가게와 차고, 위는 분홍빛 돌 */
const CAFE: Ring = [[-332.1, 172.3], [-326.3, 170.9], [-324.1, 179.6], [-329.9, 181.1]]
/** 골목 서쪽 살굿빛 돌판 집: 길 쪽 파란 유리 계단실 */
const PEACH: Ring = [[-351.9, 189.9], [-339.7, 187.1], [-338.2, 193.9], [-350.3, 196.7]]
/** 밤색 벽돌집 둘. 동쪽 것은 기와 대문이 있는 이층집. 항공사진에는 지도 자료보다 한 채가 더 있다 */
const BROWN: Ring = [[-343.3, 205.8], [-334.4, 203.6], [-332.9, 209.9], [-341.5, 212.1]]
const OLD: Ring = [[-363, 210.8], [-354.4, 208.7], [-352.8, 215.4], [-361.3, 217.6]]
/** 올하우스. 두 자리에서 본 각도로 모서리를 풀었다 */
const HAUS: Ring = [[-352.8, 210.1], [-343.6, 207.8], [-341.9, 214.5], [-351.1, 216.8]]
export const ALLEY_HOUSES: Point[][] = [CAFE, PEACH, BROWN, OLD, HAUS]
const GLASS = '#5f868c', DARK = '#1d2022', IRON = '#26292b'

export function alleyHouses(k: Kit, s: Sheets) {
  const { b } = k
  const face = (ring: Point[], i: number) => {
    const p = ring[i], q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], o: Point = [u[1], -u[0]], yaw = -Math.atan2(u[1], u[0])
    const at = (t: number, out: number): Point => [p[0] + u[0] * t + o[0] * out, p[1] + u[1] * t + o[1] * out]
    /** 벽에 붙이는 상자. out은 벽에서 바깥 면까지 */
    const put = (t: number, w: number, y0: number, y1: number, out: number, tone: string, deep = .1) => { const [x, z] = at(t, out - deep / 2); b.box(w, y1 - y0, deep, x, (y0 + y1) / 2, z, tone, yaw) }
    const pane = (t: number, w: number, y0: number, y1: number, frame = '#d9d2c4', split = 2, glass = GLASS) => { put(t, w + .3, y0 - .15, y1 + .15, .08, frame); put(t, w, y0, y1, .11, glass); for (let j = 1; j < split; j++) put(t - w / 2 + w * j / split, .06, y0, y1, .14, frame) }
    const sign = (text: string, t: number, y: number, size: number, tone: string, out = .2) => { const [x, z] = at(t, out); k.sign(text, x, z, 0, size, yaw + Math.PI, tone, undefined, y) }
    return { d, yaw, at, put, pane, sign }
  }
  const grow = (ring: Point[], by: number) => { const c = mix(mix(ring[0], ring[2], .5), mix(ring[1], ring[3], .5), .5); return ring.map((p): Point => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * by, p[1] + (p[1] - c[1]) / d * by] }) }
  const shell = (ring: Point[], low: number, high: number, look: Look, core: string) => { b.volume(ring, low, high, core); const g = grow(ring, .02); s.band([...g, g[0]].reverse(), low, high, look) }
  const parapet = (ring: Point[], y: number, h: number, tone: string, roof: string) => { b.volume(ring, y, y + .1, roof); for (let i = 0; i < 4; i++) { const f = face(ring, i); f.put(f.d / 2, f.d, y - .1, y + h, .04, tone, .2) } }
  const ground = (ring: Point[]) => ring.map(p => k.y(...p)), hard = (ring: Point[], top: number, low: number) => k.blocks.push({ ring, top, bottom: low })

  { const low = Math.min(...ground(CAFE)), n = face(CAFE, 0), e = face(CAFE, 1), so = face(CAFE, 2), w = face(CAFE, 3), g = k.y(...n.at(n.d / 2, 1)), y1 = g + 6, top = y1 + 6.4
    shell(CAFE, low - 1, y1, 'speck', '#3b3f40'); b.volume(grow(CAFE, .12), y1, y1 + .22, '#4a4e4f'); shell(CAFE, y1 + .22, top, 'rose', '#b59c92'); b.volume(grow(CAFE, .55), top, top + .4, '#2e3335'); b.volume(grow(CAFE, .1), top + .4, top + .5, '#5b6062'); hard(CAFE, top + .5, low - 2)
    // 북쪽 길: 차고, 카페, 파란 유리창 둘. n의 t는 서쪽에서
    n.put(n.d - 1.45, 2.6, g - .5, g + 2.75, .03, DARK); n.put(1.75, 3.1, g, g + 2.3, .05, '#191b1c'); for (const t of [.75, 1.75, 2.75]) { n.put(t, .88, g + .1, g + 2.15, .09, '#53686c'); n.put(t, .88, g + .95, g + 1, .11, IRON) } n.put(1.75, 3.2, g + 2.95, g + 3.75, .16, '#f1e9e7', .14); n.sign('Q S C', 1.75, g + 3.35, .62, '#b3282f')
    { const p = n.at(.1, .1), q = n.at(3.4, .1), r = n.at(3.4, 1.35), t = n.at(.1, 1.35); k.face([[p[0], g + 2.95, p[1]], [q[0], g + 2.95, q[1]], [r[0], g + 2.45, r[1]], [t[0], g + 2.45, t[1]]], '#e0243f'); b.add(slab(t, r, .05, [g + 2.2, g + 2.2], [g + 2.47, g + 2.47]), '#e0243f') }
    for (const t of [1.6, n.d - 1.5]) n.pane(t, 2.35, g + 4.05, g + 5.45, IRON, 3, '#4f7fa8')
    for (const f of [0, 1]) for (const [t, wide] of [[1.5, 1.2], [4, .7]] as const) n.pane(t, wide, y1 + 1.1 + f * 3, y1 + 2.3 + f * 3, '#a98f85', 2)
    // 서쪽 길: 낮은 파란 창, 검은 문, 쇠 발코니
    { const y = k.y(...w.at(w.d * .4, 1)); w.pane(w.d - 2.4, 3, Math.max(y + .1, g + .9), y + 1.6, IRON, 1, '#4f7fa8'); w.put(1.5, 1.3, y - .4, y + 2.35, .08, '#15181a'); w.put(1.5, 1.05, y, y + 2.2, .11, '#2d3a40'); w.put(2.6, .34, y + 1.3, y + 1.85, .06, '#2d5fae') }
    for (const f of [0, 1]) for (const t of [2.4, 5.6]) { const y = y1 + 1 + f * 3; w.pane(t, 1.3, y, y + 1.35, '#a98f85', 2); w.put(t, 1.8, y - .18, y - .12, .62, IRON, .56); w.put(t, 1.8, y + .5, y + .55, .64, IRON, .05); for (let i = 0; i <= 9; i++) w.put(t - .88 + i * .195, .03, y - .15, y + .52, .64, IRON, .03) }
    w.put(w.d - .75, .95, y1 + .3, top - .2, .06, '#33566f') ; for (const f of [0, 1]) { e.pane(4.4, 1.2, y1 + 1.1 + f * 3, y1 + 2.3 + f * 3, '#a98f85', 2); so.pane(3, 1, y1 + 1.1 + f * 3, y1 + 2.2 + f * 3, '#a98f85', 2) } }

  { const low = Math.min(...ground(PEACH)), n = face(PEACH, 0), e = face(PEACH, 1), so = face(PEACH, 2), w = face(PEACH, 3), g = k.y(...e.at(e.d / 2, 1)), top = g + 11.8
    shell(PEACH, low - 1, top, 'peach', '#d3bca5'); parapet(PEACH, top, .9, '#d8c4ae', '#8f8d86'); hard(PEACH, top + 1, low - 2)
    // 길 쪽: 북쪽에 파란 유리 계단실, 짙은 차양과 문, 돌계단
    e.put(1.7, 2.1, g + 3.3, top - .5, .12, '#3f6f92', .16); for (let y = g + 4.4; y < top - .6; y += 1.2) e.put(1.7, 2.1, y, y + .06, .15, '#2a4457'); for (const t of [.62, 1.7, 2.78]) e.put(t, .07, g + 3.3, top - .5, .16, '#2a4457')
    e.put(1.7, 2.9, g + 2.5, g + 3.3, 1.1, '#5c5e60', 1.1); e.put(1.7, 2.2, g, g + 2.5, .05, DARK); e.put(1.7, 1.5, g + .3, g + 2.35, .1, '#3a4a4f'); for (let i = 0; i < 3; i++) e.put(1.7, 2.6, g - .6, g + .34 - i * .14, .5 + i * .32, '#b9ab9d', .5 + i * .32)
    for (const f of [0, 1, 2]) { const y = g + 3.7 + f * 2.8; e.pane(3.9, .7, y, y + .8, '#eadccb', 1); e.pane(5.8, 1.3, y - .2, y + 1.05, '#eadccb', 2); for (const t of [2.4, 6.2, 10]) { so.pane(t, 1.5, y - .3, y + 1, '#eadccb', 2); n.pane(t, 1.3, y - .3, y + 1, '#eadccb', 2) } w.pane(3.4, 1.4, y - .3, y + 1, '#eadccb', 2) }
    { const [x, z] = e.at(5.6, .5); b.box(.45, .75, .95, x, g + 1.7, z, '#e9e9e5', e.yaw + Math.PI / 2) }
    // 흰 화분에 심은 둥근 떨기
    { const [x, z] = e.at(e.d + .4, 1.1), y = k.y(x, z); b.add(new THREE.CylinderGeometry(.62, .42, .5, 16).translate(x, y + .25, z), '#dcdcd6'); k.grow(x, y + .4, z, 4, .75); k.solid(x, z, 1, 1, 0, y + 1.4, y - 1) } }

  const brown = (BROWN: Ring, floors: number) => {
    const low = Math.min(...ground(BROWN)), n = face(BROWN, 0), e = face(BROWN, 1), so = face(BROWN, 2), w = face(BROWN, 3), g = Math.max(...ground(BROWN)), top = g + floors * 3 + .4
    shell(BROWN, low - 1, top, 'brownbrick', '#7d5a45'); b.volume(grow(BROWN, .12), top - .25, top + .1, '#d5cdbd'); b.volume(BROWN, top + .1, top + .16, '#9aa29a'); hard(BROWN, top + 1, low - 2)
    for (const f of [so, e, n, w]) { for (let i = 0; i < f.d; i += 1.1) f.put(i, .04, top, top + 1, -.1, '#e3e4e0', .04); for (const y of [.5, .98]) f.put(f.d / 2, f.d, top + y, top + y + .04, -.1, '#e3e4e0', .04) }
    // 옅은 돌틀을 두른 넓은 창
    for (let f = 0; f < floors; f++) { const y = g + .95 + f * 3; for (const [q, list] of [[so, [2.4, 6.5]], [e, [3.2]], [n, [2.4, 6.5]], [w, [3.2]]] as const) for (const t of list) { q.put(t, 3.2, y - .24, y - .06, .34, '#ddd2bd', .4); q.put(t, 3.2, y + 1.42, y + 1.62, .34, '#ddd2bd', .4); q.pane(t, 2.8, y, y + 1.36, '#8a5b3f', 4, '#6d8a88') } }
  }
  brown(OLD, 3); brown(BROWN, 2)
  { const so = face(BROWN, 2)
    // 길가 낮은 시멘트 담
    const wall: Point[] = [so.at(8.8, 2), so.at(2.6, 2)]; for (let i = 1; i < wall.length; i++) k.lean(wall[i - 1], wall[i], .22, k.y(...wall[i - 1]) + 1.5, k.y(...wall[i]) + 1.5, '#cbbfa9', undefined, { cap: '#d8cfbe' })
    // 검은 기와를 얹은 대문과 담. 골목 모퉁이
    const a: Point = [-335.9, 213.2], c: Point = [-331, 212], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], o: Point = [-u[1], u[0]], yaw = -Math.atan2(u[1], u[0]), y0 = Math.max(k.y(...a), k.y(...c)), ridge = y0 + 3.25, eave = y0 + 2.65, spot = (t: number, v: number): Point => [a[0] + u[0] * t + o[0] * v, a[1] + u[1] * t + o[1] * v], put = (t: number, v: number, wide: number, lo: number, hi: number, deep: number, tone: string) => { const [x, z] = spot(t, v); b.box(wide, hi - lo, deep, x, (lo + hi) / 2, z, tone, yaw) }
    for (const t of [.35, 3.4, d - .3]) { put(t, 0, .6, y0 - 1, eave, .6, '#8f918d'); for (let i = 0; i < 5; i++) put(t, 0, .62, y0 + .25 + i * .5, y0 + .28 + i * .5, .62, '#6d706d') } put(1.9, 0, 2.5, y0 + .05, y0 + 2.3, .1, '#1c1f22'); for (let i = 0; i < 7; i++) for (const v of [-.06, .06]) put(1.9, v, 2.3, y0 + .35 + i * .27, y0 + .4 + i * .27, .02, '#43484b'); put(4.4, 0, 1.6, y0 - 1, y0 + 2.2, .3, '#c9bda9')
    put(d / 2, 0, d + .3, eave - .22, eave, .95, '#b9b7b0')
    for (const v of [-1, 1]) { const p = spot(-.42, v * .92), q = spot(d + .42, v * .92), r = spot(d + .35, 0), t = spot(-.35, 0); const quad: [number, number, number][] = [[p[0], eave, p[1]], [q[0], eave, q[1]], [r[0], ridge, r[1]], [t[0], ridge, t[1]]]; k.face(v > 0 ? quad : [...quad].reverse(), '#4b5250'); k.face(v > 0 ? [...quad].reverse() : quad, '#3b403f'); const n = Math.round((d + .7) / .27); for (let i = 0; i <= n; i++) { const e0 = spot(-.35 + i * (d + .7) / n, v * .9), e1 = spot(-.35 + i * (d + .7) / n, 0); b.add(slab(e0, e1, .17, [eave - .02, ridge - .02], [eave + .1, ridge + .1]), i % 2 ? '#59615e' : '#515856') } }
    { const p = spot(-.4, 0), q = spot(d + .4, 0); b.add(slab(p, q, .26, [ridge, ridge], [ridge + .24, ridge + .24]), '#3e4443') } { const m = spot(d / 2, 0); k.solid(m[0], m[1], d, .6, yaw, ridge, y0 - 1) } }

  { const low = Math.min(...ground(HAUS)), n = face(HAUS, 0), e = face(HAUS, 1), so = face(HAUS, 2), w = face(HAUS, 3), g = k.y(...so.at(so.d / 2, 1)), top = g + 12, open = 6.4
    // 남쪽 길 쪽 동쪽 3분의 2는 한 층 반 높이로 물러나 있다
    const back = (t: number) => so.at(t, -2.4), inner: Point[] = [HAUS[0], HAUS[1], back(0), back(open), so.at(open, 0), HAUS[3]], lift = g + 4.4
    b.volume(inner, low - 1, lift, '#cdb3a0'); s.band([HAUS[0], HAUS[1], back(0), back(open), so.at(open, 0), HAUS[3], HAUS[0]].reverse(), low - 1, lift, 'rose'); shell(HAUS, lift, top, 'rose', '#cdb3a0'); b.volume(HAUS, lift - .12, lift, '#26282a'); parapet(HAUS, top, .8, '#c5ab99', '#8f8d86'); k.blocks.push({ ring: inner, top: top + 1, bottom: low - 2 }, { ring: HAUS, top: top + 1, bottom: lift })
    // 벽마다 엇갈린 짙은 돌판
    const slate = '#5d656b', T = so.d; for (const [t, wide, y0, y1] of [[open + 1.55, 3, 2.1, 4.3], [open - .9, 4.4, 5.3, 7.4], [2.4, 3.6, 7.7, 9.9], [open + 1.6, 2.6, 8, 10]] as const) so.put(t, wide, g + y0, g + y1, .05, slate); w.put(w.d / 2, w.d, g - 1, top, .03, '#8f7970', .04)
    so.pane(open + 1.5, 1.2, g + 2.45, g + 3.6, '#c9bda5', 2); so.sign('올하우스', open + 1.5, g + 4, .5, '#e0a91f'); so.put(open + 1.5, 1.7, g + .25, g + 1.15, .06, '#b99c55'); for (const [t, wide] of [[1.6, 1.5], [4.4, 1.1]]) { so.put(t, wide + .3, g + 2.6, g + 3.75, -2.34, '#c9bda5'); so.put(t, wide, g + 2.75, g + 3.6, -2.31, '#4b6166'); so.put(t, wide, g + .25, g + 1.1, -2.34, '#b99c55') }
    for (const f of [0, 1]) { const y = g + 5.7 + f * 2.8; for (const t of [1.8, 4.6, T - 1.6]) so.pane(t, 1.25, y, y + 1.2, '#c9bda5', 2); for (const t of [3, 8]) n.pane(t, 1.3, y, y + 1.2, '#c9bda5', 2); for (const q of [e, w]) q.pane(3.5, 1.2, y, y + 1.2, '#c9bda5', 2) } }
}
