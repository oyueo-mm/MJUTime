import * as THREE from 'three'
import type { Point } from './campus'
import type { Sheets } from './library'
import { mix } from './masonry'
import { slab } from './works'
import type { Kit } from './yards'

/** 생활관 뒷골목 이웃집 셋. 자리와 높이는 지도 자료, 길 쪽 얼굴은 2026년 골목 거리뷰. 뒷면과 옆면 창은 어림.
 *  ring은 서북 모서리부터 시계 방향. 길은 북쪽 */
type Ring = [Point, Point, Point, Point]
const TILE: Ring = [[-282.9, 157.9], [-270.4, 155], [-266.9, 169.9], [-279.4, 172.8]]
const VILLA: Ring = [[-267.4, 153.7], [-256.1, 151], [-253, 164.4], [-264.2, 167]]
const STONE: Ring = [[-324.8, 169.5], [-316.5, 167.3], [-314.7, 174.2], [-323, 176.3]]
export const LANE_HOUSES: Point[][] = [TILE, VILLA, STONE]

const GLASS = '#4b6166', DARK = '#17191b', STRIPE = ['#e9e9e4', '#1c1d1f']

export function laneHouses(k: Kit, s: Sheets) {
  const { b } = k
  /** 벽 한 면의 자리: t는 왼쪽 끝에서 잰 길이, out은 벽 밖으로 */
  const side = (ring: Ring, i: number) => {
    const p = ring[i], q = ring[(i + 1) % 4], d = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], o: Point = [u[1], -u[0]], yaw = -Math.atan2(u[1], u[0])
    const at = (t: number, out: number): Point => [p[0] + u[0] * t + o[0] * out, p[1] + u[1] * t + o[1] * out]
    const put = (t: number, out: number, w: number, y0: number, y1: number, deep: number, tone: string) => { const [x, z] = at(t, out); b.box(w, y1 - y0, deep, x, (y0 + y1) / 2, z, tone, yaw) }
    const pane = (t: number, w: number, y0: number, y1: number, frame = '#d9dad6', split = 2) => { put(t, .03, w + .18, y0 - .09, y1 + .09, .08, frame); put(t, .06, w, y0, y1, .08, GLASS); for (let j = 1; j < split; j++) put(t - w / 2 + w * j / split, .09, .06, y0, y1, .06, frame) }
    return { d, yaw, at, put, pane }
  }
  const shell = (ring: Ring, low: number, high: number, look: Parameters<Sheets['band']>[3], core: string) => { b.volume(ring, low, high, core); s.band([...ring, ring[0]].map((p): Point => { const c = mix(mix(ring[0], ring[2], .5), mix(ring[1], ring[3], .5), .5), d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * .02, p[1] + (p[1] - c[1]) / d * .02] }).reverse(), low, high, look) }
  const lid = (ring: Ring, top: number, tone: string) => { b.volume(ring, top, top + .12, tone); for (let i = 0; i < 4; i++) { const { d, put } = side(ring, i); put(d / 2, -.08, d, top, top + .95, .16, tone) } const m = mix(ring[0], ring[2], .5); b.box(3.2, 2.4, 2.8, m[0], top + 1.2, m[1], tone, side(ring, 0).yaw) }
  /** 띠 두른 기둥 */
  const post = (x: number, z: number, y0: number, y1: number, w: number, yaw: number, tone: string) => { b.box(w, y1 - y0, w, x, (y0 + y1) / 2, z, tone, yaw); for (let i = 0; i < 5; i++) b.box(w + .03, .2, w + .03, x, y0 + .15 + i * .2, z, STRIPE[i % 2], yaw); k.solid(x, z, w, w, yaw, y1, y0 - 1) }

  // 흰 타일 다세대: 1층은 뚫린 주차장, 검은 화강석 띠, 납작한 창, 차단기
  { const g = k.y(...mix(TILE[0], TILE[1], .5)), low = g + 2.75, top = 50.3 - k.soil(-270, 166) + k.soil(-270, 166), n = side(TILE, 0), w = side(TILE, 3)
    const base = Math.min(...TILE.map(p => k.y(...p))), roof = Math.max(top, low + 9)
    shell(TILE, low + .85, roof, 'tile', '#dfe3e6'); shell(TILE, low, low + .85, 'speck', '#34373a'); lid(TILE, roof, '#dfe3e6')
    // 안쪽 벽과 뒤 반은 막혀 있다
    const back: Ring = [mix(TILE[0], TILE[3], .5), mix(TILE[1], TILE[2], .5), TILE[2], TILE[3]]; b.volume(back, base - 1, low, '#2b2d2f'); k.blocks.push({ ring: back, top: roof + 1, bottom: base - 2 }, { ring: TILE, top: roof + 1, bottom: low })
    for (const t of [.4, 4.4, 8.4, n.d - .4]) { const [x, z] = n.at(t, -.4); post(x, z, k.y(x, z) - .5, low, .42, n.yaw, '#8d9092') }
    n.put(n.d - 2.2, -2.6, 2, g, g + 2.4, .12, '#c65a86'); n.put(n.d - 2.2, -2.52, .9, g, g + 2.1, .08, GLASS)
    // 차단기와 콘크리트 턱
    { const [x, z] = n.at(.2, 1.1), y = k.y(x, z); b.box(.3, 1, .3, x, y + .5, z, '#5a5e61', n.yaw); k.solid(x, z, .3, .3, n.yaw, y + 1, y - 1); const p = n.at(.2, 1.1), q = n.at(4, 1.25); b.add(slab(p, q, .07, [y + .9, y + 1.05], [y + .98, y + 1.13]), '#eceeed') }
    for (const f of [0, 1, 2]) { const y = low + 1.2 + f * 2.75; if (y + 2 > roof) break; for (const [t, wide] of [[2, 1.5], [5.2, 1.9], [9.2, 1.5], [11.5, .9]]) n.pane(t, wide, y + .9, y + 1.55, '#3b3f42', 2); for (const [t, wide] of [[3, 1.6], [7.5, 1.1], [12, 1.6]]) { w.pane(t, wide, y + .75, y + 1.7, '#3b3f42', 2); side(TILE, 1).pane(t, wide, y + .75, y + 1.7, '#3b3f42', 2); if (t < 12) side(TILE, 2).pane(t, wide, y + .6, y + 1.8, '#3b3f42', 2) } } }

  // 붉은 벽돌 빌라: 가운데 돌계단과 금빛 난간, 둥글게 나온 창, 옆 차고 문
  { const g = k.y(...mix(VILLA[0], VILLA[1], .5)), base = Math.min(...VILLA.map(p => k.y(...p))), floor = g + 1.55, roof = floor + 3 * 4 + .5, n = side(VILLA, 0)
    shell(VILLA, base - 1, roof, 'redbrick', '#86503f'); lid(VILLA, roof, '#8a5648'); k.blocks.push({ ring: VILLA, top: roof + 1, bottom: base - 2 }); n.put(n.d / 2, .02, n.d + .06, base - 1, floor - .5, .1, '#e3e3de')
    const drum = (t: number, r: number, y0: number, y1: number, tone: string) => { const [x, z] = n.at(t, -r * .35); b.add(new THREE.CylinderGeometry(r, r, y1 - y0, 20).translate(x, (y0 + y1) / 2, z), tone) }
    for (let f = 1; f < 4; f++) { const y = floor + f * 3; for (const [t, r] of [[5.7, 1.25], [2.1, 1.5]]) { drum(t, r, y - .35, y + .75, '#b5afa2'); drum(t, r - .05, y + .75, y + 2.05, GLASS); drum(t, r + .04, y + 2.05, y + 2.35, '#c9c4b8'); for (const a of [-.62, 0, .62]) { const [x, z] = n.at(t + Math.sin(a) * r, -r * .35 + Math.cos(a) * r); b.box(.07, 1.3, .07, x, y + 1.4, z, '#e6e4dc', n.yaw) } } }
    for (let f = 0; f < 4; f++) { const y = floor + f * 3; n.pane(9.6, 1.9, y + .7, y + 2.1, '#e2dfd6', 2); if (f) n.put(9.6, .14, 2.3, y - .1, y + .62, .26, '#b5afa2'); n.pane(7.6, .55, y + 1.1, y + 1.7, '#5b4038', 1) }
    n.put(2, .05, 2.7, base, g + 2.2, .12, '#dedfdb'); for (let y = g + .3; y < g + 2.1; y += .3) n.put(2, .12, 2.6, y, y + .03, .02, '#b4b6b2')
    n.put(5.7, .06, 1.9, floor, floor + 2.5, .12, '#c0a15a'); n.put(5.7, .1, 1.7, floor + .06, floor + 2.4, .12, '#33474a'); n.put(5.7, .16, .05, floor, floor + 2.4, .1, '#c0a15a'); n.put(5.7, .7, 2.6, floor + 2.62, floor + 2.8, 1.5, '#b5afa2')
    { const c = 8, run = .3, far = .95 + c * run, y0 = k.y(...n.at(5.7, far)) - .02, h = (floor - y0) / c; for (let i = 0; i < c; i++) n.put(5.7, .95 + (c - 1 - i) * run + run / 2, 2, y0 - .8, y0 + h * (i + 1) - (i === c - 1 ? 0 : 0), run + .01, i % 2 ? '#aeb0ad' : '#b9bbb7'); n.put(5.7, .48, 2, y0 - .8, floor, .96, '#b4b6b2')
      const ring = [n.at(4.7, 0), n.at(6.7, 0), n.at(6.7, far), n.at(4.7, far)], [ox, oz] = n.at(0, 0), [ux, uz] = n.at(0, 1); k.deck(ring, (x, z) => { const out = (x - ox) * (ux - ox) + (z - oz) * (uz - oz); return out < .95 ? floor : floor - (floor - y0) * Math.min(1, (out - .95) / (far - .95)) })
      for (const t of [4.72, 6.68]) { for (const v of [.55, .95]) { b.add(slab(n.at(t, .1), n.at(t, .95), .06, [floor + v, floor + v], [floor + v + .06, floor + v + .06]), '#b9954a'); b.add(slab(n.at(t, .95), n.at(t, far), .06, [floor + v, y0 + v], [floor + v + .06, y0 + v + .06]), '#b9954a') } for (let i = 0; i <= 12; i++) { const out = .1 + (far - .1) * i / 12, y = out < .95 ? floor : floor - (floor - y0) * (out - .95) / (far - .95), [x, z] = n.at(t, out); b.box(.04, .95, .04, x, y + .47, z, '#b9954a', n.yaw) } const m = n.at(t, far / 2); k.solid(m[0], m[1], .1, far, n.yaw, floor + 1, y0 - 1) } }
    for (const i of [1, 2, 3]) { const e = side(VILLA, i); for (let f = 0; f < 4; f++) for (const t of [2.4, 6.2, e.d - 2.4]) e.pane(t, 1.5, floor + f * 3 + .8, floor + f * 3 + 2, '#e2dfd6', 2) } }

  // 분홍빛 회색 돌판 집: 길 쪽 차고 두 칸과 유리문, 위는 물러앉은 흰 타일 이층
  { const n = side(STONE, 0), g = k.y(...mix(STONE[0], STONE[1], .5)), base = Math.min(...STONE.map(p => k.y(...p))), low = g + 2.35, deck = low + 1.75, roof = Math.max(57.8, deck + 3.2), upper: Ring = [mix(STONE[0], STONE[3], .28), mix(STONE[1], STONE[2], .28), STONE[2], STONE[3]]
    const mid: Ring = [mix(STONE[0], STONE[3], .32), mix(STONE[1], STONE[2], .32), STONE[2], STONE[3]]; shell(mid, base - 1, low, 'panel', '#2a2a2a'); shell(STONE, low, deck, 'panel', '#b0a49b'); b.volume(STONE, deck, deck + .16, '#9c8f86'); shell(upper, deck + .16, roof, 'tile', '#dfe3e6'); lid(upper, roof, '#d5d8da')
    k.blocks.push({ ring: mid, top: roof + 1, bottom: base - 2 }, { ring: STONE, top: roof + 1, bottom: low }); n.put(n.d / 2, .1, n.d + .3, deck - .12, deck + .2, .34, '#a89b92')
    const inside = side(mid, 0); inside.put(inside.d / 2 + .8, .02, inside.d - 1.8, base - .5, low, .1, DARK); inside.put(1.3, .1, 1.7, g - .4, g + 2.2, .1, '#b99b57'); inside.put(1.3, .16, 1.5, g - .4, g + 2.1, .1, '#34474a')
    for (const t of [.2, 2.7, 5.4, n.d - .2]) { const [x, z] = n.at(t, -.3); post(x, z, k.y(x, z) - .5, low, .46, n.yaw, '#a89b92') }
    const up = side(upper, 0); for (const [t, w] of [[2, 2.2], [5.6, 1]]) { up.pane(t, w, deck + 1.1, deck + 2.2, '#b7a89c', 2); for (let i = 0; i < w * 7; i++) up.put(t - w / 2 + i / 7 + .05, .18, .025, deck + 1, deck + 2.3, .025, '#3c3f41') } for (const i of [1, 2, 3]) { const e = side(upper, i); for (const t of [e.d * .3, e.d * .7]) e.pane(t, 1.3, deck + 1.1, deck + 2.2, '#b7a89c', 2) } }

  // 옹벽 앞 전봇대: 노랑과 검정 띠, 분홍 헌옷 상자
  { const x = -297.6, z = 160.75, y = k.y(x, z); b.add(new THREE.CylinderGeometry(.13, .19, 9, 14).translate(x, y + 4.5, z), '#a5a39c'); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(.2, .2, .22, 14).translate(x, y + .3 + i * .22, z), i % 2 ? '#26272a' : '#e2b92c'); b.box(1.5, .09, .09, x, y + 8.3, z, '#7d8184', .2); k.solid(x, z, .35, .35, 0, y + 9, y - 1)
    const [hx, hz] = [-298.7, 160.9], hy = k.y(hx, hz); b.box(.75, 1.35, .6, hx, hy + .68, hz, '#ea6ea6', .24); k.solid(hx, hz, .75, .6, .24, hy + 1.35, hy - 1) }
}
