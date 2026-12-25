import * as THREE from 'three'
import type { Builder } from '../builder'
import type { frame, Solid } from '../buildings'
import type { Place, Point, SkinId } from '../campus'
import { buildMore } from './more'
import { FLOOR_AT, TERRACE } from './myeongwon'

type Frame = ReturnType<typeof frame>
/** 건물 하나를 짓는 손발. buildings.ts가 넘겨준다 */
export interface Tools {
  place: Place; rings: Point[][]; b: Builder; group: THREE.Group; solids: Solid[]; F: number; y: number; f: Frame; frame: (ring: Point[]) => Frame
  foot: (p: Point) => number; wall: (parts: Point[][], from: number, to: number, name?: SkinId, o?: { only?: (i: number) => boolean; down?: boolean }) => void; lip: (ring: Point[], to: number, h: number, tone: string, out?: number) => void
  roof: (parts: Point[][], to: number, tone?: string, edge?: string, h?: number) => void; plant: (parts: Point[][], to: number, tone?: string) => void; no: (p: Point, at: number, dx: number, dz: number, tone?: string, size?: number, text?: string) => THREE.Mesh
}
export interface Built { base: number; top: number; roof?: number }

/** 벽 위 한 점. m은 a에서 c쪽으로 간 거리, out은 바깥으로 나온 거리 */
const face = (a: Point, c: Point) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]]; return { d, u, n, yaw: -Math.atan2(u[1], u[0]), at: (m: number, out = 0): Point => [a[0] + u[0] * m + n[0] * out, a[1] + u[1] * m + n[1] * out] } }
type Face = ReturnType<typeof face>
const stick = (b: Builder, f: Face, m: number, w: number, y0: number, y1: number, t: number, tone: string, out = 0) => { const [x, z] = f.at(m, out); b.box(w, y1 - y0, t, x, (y0 + y1) / 2, z, tone, f.yaw) }

/** 거리뷰를 보고 새로 만든 자연캠퍼스 건물. 여기 없으면 null */
export function buildNature(t: Tools): Built | null {
  const { place, rings, b, solids, foot, wall, lip, roof, plant, no } = t
  switch (place.id) {
    case 'n-student': { // 베이지 5층에, 앞은 콘크리트 2층 덩어리가 아래층 가게 위로 나와 있다
      const back: Point[] = [[-9.8, -202.6], [25.6, -225.6], [34.4, -212], [-.4, -188.4]], front: Point[] = [[31, -226.2], [37.6, -230.4], [40, -229.4], [52.4, -209.2], [28.6, -193.8], [22, -203.2], [34.4, -212], [31, -217.2]], G = foot([24, -197]), H = 3.4, top = G + 5 * H + .4, base = G - H
      wall([back], base, G, 'greycon', { down: true }); wall([back], G, G + H, 'shopfront'); wall([back], G + H, top, 'beige'); roof([back], top, '#8f938c', '#c9b896', .8); lip(back, G + H - .1, .35, '#d8c9a8', .35)
      const deck: Point[] = [[4, -211], [14.4, -217.6], [18.2, -211.8], [7.8, -205.2]]; wall([deck], top, top + 3.2, 'cream2'); roof([deck], top + 3.2, '#b9b5aa', '#d8c9a8', .4); plant([[[18, -213.6], [28, -220], [31, -215], [21, -208.6]]], top)
      const inner = front.map(([x, z]): Point => [37.4 + (x - 37.4) * .955, -212 + (z + 212) * .955]); wall([inner], base, G + H, 'shopfront', { down: true }); b.volume(front, G + H - .15, G + H, '#a39f94'); wall([front], G + H, G + 8.1, 'greycon'); roof([front], G + 8.1, '#eceeea', '#b9b5a9', .5)
      const s = face([28.6, -193.8], [52.4, -209.2]), on = (m: number, w: number, y0: number, y1: number, d: number, tone: string, out = 0) => stick(b, s, m, w, G + y0, G + y1, d, tone, out)
      on(4.4, 5, 4.4, 6.9, .4, '#1d2023', .3); on(4.4, 4.5, 4.7, 6.6, .42, '#2b3a44', .33); { const p = s.at(4.4, .52); no(p, G + 5.7, s.n[0], s.n[1], '#dfe9ee', .5, '명지대 학생회관') } on(12.6, 5, 3.7, 8.3, .08, '#ece9f3', .22); { const p = s.at(12.6, .2); no(p, G + 7.1, s.n[0], s.n[1], '#8a7bb0', .75, '학생회관') }
      // 햄버거 가게 나무 앞면
      on(4.6, 6.6, -.4, 3.1, .5, '#6e4c33', 0); for (let i = 0; i < 15; i++) on(1.6 + i * .43, .3, 2.3, 3.2 + i % 3 * .12, .12, i % 2 ? '#8a623f' : '#75512f', .3); on(2.2, 1.5, -.2, 2.9, .14, '#1d1b1a', .34); on(4.3, 1.9, .9, 2.1, .1, '#e6dcc4', .3); on(4.3, 2.2, .1, .9, .16, '#8a623f', .34); on(4.3, 2.3, 2.15, 2.75, .12, '#23211f', .34); on(6.7, 2.2, .2, 2.75, .12, '#2b2624', .34); on(6.7, 1.7, .5, 1.6, .06, '#7d4030', .42); { const p = s.at(2.2, .44); no(p, G + 1.4, s.n[0], s.n[1], '#f2efe6', .5, 'Cafe') } { const p = s.at(4.3, .44); no(p, G + 2.45, s.n[0], s.n[1], '#d9b84a', .34, 'burger 307') } { const p = s.at(6.7, .46); no(p, G + 2.15, s.n[0], s.n[1], '#e23a30', .6, 'Burger') }
      // 안마당 쪽 넓은 유리문
      const e = face([-.4, -188.4], [22, -203.2]); for (const m of [20.4, 24.8]) { stick(b, e, m, 3.4, G, G + 2.7, .3, '#2c3a3d', -.05); for (const o of [-1.6, -.8, 0, .8, 1.6]) stick(b, e, m + o, .07, G, G + 2.7, .1, '#a8adab', .13); stick(b, e, m, 3.4, G + 2.1, G + 2.18, .1, '#a8adab', .13); stick(b, e, m, 3.2, G + 2.24, G + 2.62, .06, m > 22 ? '#c9493c' : '#3f7fb5', .14); stick(b, e, m - 1.2, .6, G + .7, G + 1.8, .04, '#eceae2', .14); }
      // 두 문을 덮은 콘크리트 차양, 우편취급국 이름, 위층 주황 창틀
      stick(b, e, 22.2, 9, G + 2.7, G + 3.25, 2.4, '#d9d6cc', 1.2); no(e.at(24.8, .2), G + 2.43, e.n[0], e.n[1], '#ffffff', .3, '우편취급국')
      for (const m of [20.4, 24.8]) { for (const [o, wide, y0, y1] of [[0, 3.5, 4.35, 4.6], [0, 3.5, 6.35, 6.6], [-1.65, .22, 4.35, 6.6], [1.65, .22, 4.35, 6.6]]) stick(b, e, m + o, wide, G + y0, G + y1, .12, '#dc9a78', .05); stick(b, e, m, 3.1, G + 4.6, G + 6.35, .06, '#6fb0ae', .03); for (let i = 0; i <= 8; i++) stick(b, e, m - 1.45 + i * .3625, .04, G + 4.6, G + 6.35, .05, '#e4e6e2', .1) }
      solids.push({ ring: back, top }, { ring: front, top: G + 8.1 }); return { base, top: top + 3.2, roof: top }
    }
    case 'n-welfare': { // 옅은 돌판 벽에 크기가 다른 창. 창마다 거친 돌 테
      const ring = rings[0], y = foot([-6, -190]) - 2, top = y + 2 + 11.4; wall([ring], y, top, 'welfare', { down: true }); roof([ring], top, '#c9ccc4', '#e3e2dc', .7); plant([ring], top, '#dcdad2')
      const n = face(ring[0], ring[3]), rows: [number, number, number, number][] = [[2.6, 1.4, 5.2, 1.7], [6.4, 5, 3.4, 3.4], [6.4, 1.3, 1.8, 2.4], [11, 5, 1.6, 2.2], [14.4, 1.2, 1.5, 2.3], [14.4, 5, 1.6, 2.2], [18.4, 5, 1.6, 2.2], [22, 1.2, 1.5, 2.2], [22.6, 5, 1.6, 2.2], [27, 5, 2.4, 3], [32, 5, 1.6, 2.2], [36.6, 5, 2.4, 3], [6.4, 9, 1.8, 1.6], [14.4, 9, 1.6, 1.6], [22.6, 9, 1.6, 1.6], [32, 9, 1.8, 1.6]]
      for (const [m, h, w, tall] of rows) { stick(b, n, m, w + .7, y + 2 + h - .45, y + 2 + h, .22, '#a89f8f', -.06); stick(b, n, m, w + .4, y + 2 + h + tall, y + 2 + h + tall + .4, .22, '#a89f8f', -.06); stick(b, n, m, w, y + 2 + h, y + 2 + h + tall, .16, '#5f868c', -.02) }
      const s = face(ring[3], ring[2]); stick(b, s, 5, 5.4, foot([-1, -161]) - .2, foot([-1, -161]) + 2.8, .3, '#3d6167', -.05); stick(b, s, 5, 6.4, foot([-1, -161]) + 2.9, foot([-1, -161]) + 3.2, 2.4, '#cfd3d1', -1); no(s.at(2.2, -.05), top - 1.6, -s.n[0], -s.n[1], '#4a4f86', 1.9); no(n.at(40, -.05), top - 1.6, -n.n[0], -n.n[1], '#4a4f86', 1.9)
      return { base: y, top, roof: top }
    }
    case 'n-create': { // 옆에서 본 모양을 그대로 밀어낸 덩어리. 지붕은 서쪽이 한 층 높고 서쪽 끝은 유리 틀로 내밀었다
      const a: Point = [211.8, -113.2], s = face(a, [277.8, -157]), W = 36.5, G = foot([221, -80]), top = G + 22.4
      const prism = (side: Point[], from: number, to: number, tone: string) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(side.map(([m, h]) => new THREE.Vector2(m, h))), { depth: to - from, bevelEnabled: false }).translate(0, 0, from); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(s.u[0], 0, s.u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s.n[0], 0, s.n[1])).setPosition(a[0], G, a[1])); b.add(g, tone) }
      const white = '#dfe1df', roofline: Point[] = [[80.6, 20.6], [31, 18.9], [16, 22], [-2.8, 22.6]], inner = roofline.map(([m, h]): Point => [m, h - 1.1])
      prism([[1.2, 7.4], [9, 7.4], [20, 3.4], [78.2, 3.4], ...inner.slice(0, 3), [1.2, 20.9]], -W, 0, white); for (const [from, to] of [[-.9, 0], [-W, -W + .9]]) prism([...inner, ...[...roofline].reverse()], from, to, white)
      // 서쪽 끝 유리와 틀
      for (const [from, to] of [[-1, .02], [-W - .02, -W + 1]]) prism([[0, 7.4], [2, 7.4], [2, 22], [-2.8, 22.6]], from, to, '#e9ebe9'); prism([[-2.6, 21.4], [1.3, 21.4], [1.3, 22.3], [-2.8, 22.6]], -W, 0, '#e9ebe9'); prism([[0, 7.4], [1.3, 7.4], [1.3, 8.6], [-.24, 8.6]], -W, 0, '#e9ebe9')
      { const n = 26; for (let i = 0; i < n; i++) { const d = -1.4 - i * (W - 2.8) / (n - 1), p = s.at(1.1, d); b.box(.28, 12.8, .09, p[0], G + 15, p[1], i % 5 ? '#5d6c76' : '#c3cbce', s.yaw) } const p = s.at(1.05, -W / 2); b.box(.14, 12.8, W - 2, p[0], G + 15, p[1], '#8fb4c4', s.yaw); for (const h of [11.6, 14.8, 18]) { const q = s.at(.95, -W / 2); b.box(.1, .16, W - 2, q[0], G + h, q[1], '#9fabb0', s.yaw) } }
      // 운동장 쪽 끝: 위로 갈수록 내민 흰 틀 안에 짙은 유리와 세로 살
      { const e = (h: number) => 78.2 + (h - 3.4) * .1395, skin = (h0: number, h1: number, t0: number, t1: number): Point[] => [[e(h0) + t0, h0], [e(h0) + t1, h0], [e(h1) + t1, h1], [e(h1) + t0, h1]]
        prism(skin(4.4, 19.6, 0, .08), -W + 1, -1, '#8fb4c4'); prism(skin(3.4, 4.4, 0, 1), -W, 0, white); prism(skin(19.6, 20.6, 0, 1), -W, 0, white); for (const [from, to] of [[-W, -W + 1], [-1, 0]]) prism(skin(4.4, 19.6, 0, 1), from, to, white)
        for (let i = 1; i < 40; i++) { const d = -1 - i * (W - 2) / 40; prism(skin(4.4, 19.6, .05, .3), d - .05, d + .05, i % 2 ? '#5a6a75' : '#aab6bc') } for (const h of [8.2, 12, 15.8]) prism(skin(h, h + .14, .05, .24), -W + 1, -1, '#6d797f') }
      // 창: 앞뒤로 네 줄, 서쪽 꼭대기는 작은 네모 창
      const slot = (m: number, h: number, w: number, tall: number, side: number, tone = ['#6d8494', '#7f96a4', '#5f7686', '#8ea2ad'][Math.round(m * 3 + h) % 4]) => { const p = s.at(m, side ? -W - .02 : .02); b.box(w + .16, tall + .16, .06, p[0], G + h + tall / 2, p[1], '#c3c7c7', s.yaw); b.box(w, tall, .1, p[0], G + h + tall / 2, p[1], tone, s.yaw) }
      for (const side of [0, 1]) for (let k = 0; k < 4; k++) { const h = 7.5 + k * 2.95; for (let i = 0; i < 38; i++) { const m = 6.4 + i * 1.88 + (i * 7 + k * 5) % 4 * .12; if (m < 11 && k === 0 || m > 66 && m < 70.4 || h + 2 > 18.2 && m > 26 && m < 36 && false) continue; if (i % 9 !== 7) slot(m, h, i % 5 === 3 ? .6 : .86, 2, side) } if (!side || k) { slot(67, h - .1, 1.5, 2.1, side, '#20272b'); slot(69, h - .1, 1.5, 2.1, side, '#20272b'); for (const m of [67, 69]) { const p = s.at(m, side ? -W - .1 : .1); b.box(1.5, .8, .06, p[0], G + h + .3, p[1], '#cfd3d2', s.yaw) } } }
      for (const side of [0, 1]) for (let i = 0; i < 8; i++) slot(6 + i * 1.7, 19.5, 1.1, 1.1, side, i % 3 ? '#6d8494' : '#8ea2ad')
      for (const side of [0, 1]) for (const h of [10.1, 13, 16, 19]) { const p = s.at(40, side ? -W : 0); b.box(side ? 76 : 76, .05, .03, p[0], G + h, p[1], '#c9cccb', s.yaw) }
      // 아래: 서쪽은 물러난 유리와 흰 기둥, 북쪽은 회색 돌벽
      const low: Point[] = [s.at(20, -2.4), s.at(77.4, -2.4), s.at(77.4, -W + .2), s.at(20, -W + .2)], glass: Point[] = [s.at(8, -3.4), s.at(77, -3.4), s.at(77, -W + 6), s.at(8, -W + 6)], y = Math.min(...low.map(foot)) - 1
      wall([glass], G - .4, G + 7.4, 'darkglass', { only: i => i !== 1 }); wall([glass], G - .4, G + 7.4, 'paleglass', { only: i => i === 1 }); wall([low], y, G + 3.5, 'greyslit', { down: true, only: i => i > 1 }); wall([low], y, G + 3.5, 'greyslit', { down: true, only: i => !i }); wall([low], y, G + 3.5, 'paleglass', { down: true, only: i => i === 1 }); { const q = [s.at(44, -1.6), s.at(77.6, -1.6), s.at(77.6, -3), s.at(44, -3)], g = foot(s.at(60, 4)); wall([q], g - 1, g + 3.7, 'darkglass'); b.volume([s.at(43, 1.6), s.at(77.8, 1.6), s.at(77.8, -3), s.at(43, -3)], g + 3.7, g + 4, '#d3d5d1') } for (const m of [4, 12, 20, 28, 36, 44, 52, 60, 68, 76]) { const p = s.at(m, -1), g = foot(p); b.box(.75, G + 7.5 - g + 1, .75, p[0], (G + 7.5 + g - 1) / 2, p[1], '#d9dbd8', s.yaw) } for (const d of [-10, -19, -28]) { const p = s.at(4, d), g = foot(p); b.box(.8, G + 7.5 - g + 1, .8, p[0], (G + 7.5 + g - 1) / 2, p[1], '#d9dbd8', s.yaw) }
      // 서쪽 현관: 나무 천장 아래 불 켜진 유리문, 양옆 회색 돌기둥, 위에 이름
      { const c = -W / 2 + 1, at = (m: number, d: number, w: number, h: number, t: number, y: number, tone: string) => { const p = s.at(m, d); b.box(w, h, t, p[0], G + y, p[1], tone, s.yaw) }
        at(6, c, 4.4, .3, 13, 6.2, '#9a6a45'); at(7.85, c, .12, 1.1, 13, 6.9, '#5b5a57'); at(7.8, c, .14, 3.6, 11, 1.8, '#8c7a5e'); for (let i = 0; i <= 8; i++) at(7.7, c - 5.5 + i * 11 / 8, .12, 3.6, i % 2 ? .06 : .14, 1.8, '#2b2f31'); at(7.7, c, .12, .14, 11, 2.5, '#2b2f31')
        for (let i = 0; i < 14; i++) at(6.6, c - 2.6 + i * .4, 1.6, .9, .08, 5.5, '#4a3324'); for (const d of [c - 6.6, c + 6.6]) at(6.4, d, 1.1, 7.4, 1.1, 3.7, '#a5a5a0'); no(s.at(-.3, c + .4), G + 8, -s.u[0], -s.u[1], '#2f4a86', .8, '창조관') }
      // 북쪽 길가: 앞으로 나온 돌벽 덩어리, 그 위 유리 띠, 살창, 주차장 들머리와 위쪽 테라스
      { const q = (m0: number, m1: number, d0: number, d1: number): Point[] => [s.at(m0, d0), s.at(m1, d0), s.at(m1, d1), s.at(m0, d1)], N = -W - 1.8; wall([q(20.4, 77.4, -W + 3, N)], y, G + .9, 'greyslit', { down: true }); b.volume(q(20.4, 77.4, -W + 3, N), G + .8, G + .95, '#c4c7c5'); wall([q(20.2, 77.5, -W + 3, -W + .05)], G + .95, G + 3.4, 'darkglass')
        b.volume(q(3, 20.6, -W + 9, N), G - 1.1, G, '#c9cbc7'); const g = foot(s.at(12, N - 1)); b.volume(q(4.4, 20.4, -W + 3, -W + 2.6), g - 1, G - 1, '#23282b'); for (const m of [4, 12, 20]) { const p = s.at(m, N + .5); b.box(.7, G - g, .7, p[0], (G - 1 + g) / 2, p[1], '#a9acaa', s.yaw) } for (const h of [.5, .8, 1.1]) { const p = s.at(11.8, N + .1); b.box(17.4, .06, .06, p[0], G + h, p[1], '#8d9599', s.yaw) }
        prism([[11, 0], [20.6, 0], [20.6, 3.3], [11, 6.6]], -W + 5.6, -W + 6, '#b09a80'); const v = s.at(29, N - .03), gy = foot(s.at(29, N - 1)); b.box(13, G - .6 - gy, .2, v[0], (G - .6 + gy) / 2, v[1], '#4a4f52', s.yaw); for (let h = gy + .3; h < G - .7; h += .32) b.box(13, .1, .3, v[0], h, v[1], '#6b7175', s.yaw)
        solids.push({ ring: q(20.4, 77.4, -W + 3, N), top: G + 3 }) }
      // 옥상: 앞쪽은 구멍 뚫린 흰 틀, 뒤는 마른 풀밭과 돌길 가운데 긴 유리 지붕
      prism([[-2.8, 21.4], [14.6, 20.9], [14.6, 22.1], [-2.8, 22.6]], -W, 0, '#e9ebe9'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const p = s.at(2 + j * 4.6, -5 - i * 8.8); b.box(2.5, .5, 6.4, p[0], G + 22.2 - j * .13, p[1], '#4b5357', s.yaw); b.box(1.5, .54, 3, p[0], G + 22.2 - j * .13, p[1], '#8a8f8f', s.yaw) }
      const deck = (m0: number, m1: number, d0: number, d1: number, up: number, tone: string) => { const h = (m: number) => m > 31 ? 17.8 + (m - 31) * 1.7 / 49.6 : 17.8 + (31 - m) * 3.1 / 15; prism([[m0, h(m0)], [m1, h(m1)], [m1, h(m1) + up], [m0, h(m0) + up]], d0, d1, tone) }
      deck(31, 79.4, -W + .9, -.9, .08, '#8b7e68'); deck(17, 31, -W + .9, -.9, .08, '#7f7668'); deck(17, 31, -27, -7.6, .14, '#a59c92'); deck(31, 68, -27, -7.6, .14, '#a59c92'); deck(70, 79, -20, -6, .14, '#a8a69c'); for (const [m, d] of [[40, -4.6], [54, -31], [73, -30]]) deck(m, m + 8, d - 1, d, .16, '#b7a986')
      prism([[18, 18.6], [64, 18.8], [64, 20.7], [18, 21.5]], -25, -9.4, '#e9ebe9'); prism([[18.8, 21.4], [63.2, 20.7], [63.2, 20.85], [18.8, 21.6]], -24.2, -10.2, '#7fb2b4'); for (let i = 0; i <= 12; i++) { const m = 18.8 + i * 3.7, h = 21.6 - (m - 18.8) * .0169; prism([[m - .08, h], [m + .08, h], [m + .08, h + .1], [m - .08, h + .1]], -24.2, -10.2, '#dfe5e4'); if (i < 12) for (let j = 0; j < 3; j++) if ((i * 2 + j) % 3) prism([[m + .4, h - .1], [m + 3.3, h - .14], [m + 3.3, h + .04], [m + .4, h + .06]], -14.6 - j * 4.6, -10.8 - j * 4.6, '#56707f') }
      for (const [m, d, w, h] of [[21, -31, 6, 2.2], [26.6, -31.6, 2.4, 1.6], [21.4, -28, 3, 1.4]]) { const p = s.at(m, d); b.box(w, h, 1.8, p[0], G + 19.6 + h / 2, p[1], '#c9cdcb', s.yaw) }
      const ring = rings[0]; solids.push({ ring, top: G + 20, bottom: G + 7 }, { ring: glass, top: G + 7.4 }, { ring: low, top: G + 3.6 }); no(s.at(3.2, .1), G + 20.6, s.n[0], s.n[1], '#3a4757', 2.6); no(s.at(9.6, .1), G + 20.5, s.n[0], s.n[1], '#3a4757', 1.3, '창조예술관'); no(s.at(7, -W - .05), G + 20.5, -s.n[0], -s.n[1], '#3a4757', 1.5, '명지대학교')
      return { base: y, top: top + .4, roof: top }
    }
    case 'n-bangmok': { // 잎사귀 모양 회색 금속 덩어리가 돌벽과 기둥 위에 걸쳐 있다. 길에서는 두 층, 정원에서는 네 층으로 보인다
      const D = rings[0], hall = foot([53.5, 28.7]) + 2, axis = ([x, z]: Point) => Math.max(0, Math.min(1, ((x - 28.5) * 26.9 + (z - 66) * -9) / 804.6)), up = (p: Point) => { const t = axis(p); return hall + 9.3 + 5.4 * t * (1 - t) }, c: Point = [41, 60.4], inset = (p: Point, k: number): Point => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k], low = (p: Point) => axis(p) > .56 ? hall + 3.9 : hall + 2.4, slate = '#8a8c8e', y = foot([33, 74]) - 1.5
      const mesh = (v: number[], tone: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, tone) }, P = (p: Point, h: number) => [p[0], h, p[1]]
      // 위로 갈수록 벌어지는 벽, 가운데가 볼록한 지붕
      const walls: number[] = [], top: number[] = [], under: number[] = [], C = P(c, hall + 10.8); D.forEach((p, i) => { const q = D[(i + 1) % D.length], a = inset(p, .92), e = inset(q, .92), h = low([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); walls.push(...P(p, up(p)), ...P(q, up(q)), ...P(a, h), ...P(q, up(q)), ...P(e, h), ...P(a, h)); top.push(...C, ...P(p, up(p) + .05), ...P(q, up(q) + .05)); under.push(...P(c, h), ...P(e, h), ...P(a, h)) }); mesh(walls, slate); for (const [v, tone] of [[top, '#8f8d8c'], [under, '#7d7f82']] as [number[], string][]) { const flip: number[] = []; for (let i = 0; i < v.length; i += 9) { const s = (v[i + 3] - v[i]) * (v[i + 8] - v[i + 2]) - (v[i + 5] - v[i + 2]) * (v[i + 6] - v[i]) < 0 === (v === top); flip.push(...v.slice(i, i + 3), ...(s ? v.slice(i + 3, i + 9) : [...v.slice(i + 6, i + 9), ...v.slice(i + 3, i + 6)])) } mesh(flip, tone) }
      // 창: 정원 쪽 띠와 서쪽 끝 큰 창
      const pane = (p: Point, q: Point, f0: number, f1: number, h0: number, h1: number, bars: number) => { const s = face(p, q), k = (h: number) => (1 - (h - 2.4) / 7.4) * .9, w = (f1 - f0) * s.d, m = (f0 + f1) / 2 * s.d, o = -k((h0 + h1) / 2) + .12; stick(b, s, m, w + .3, hall + h0 - .15, hall + h1 + .15, .5, '#8b9196', o - .12); stick(b, s, m, w, hall + h0, hall + h1, .54, '#2a383e', o - .08); for (let i = 1; i < bars; i++) stick(b, s, (f0 + (f1 - f0) * i / bars) * s.d, .1, hall + h0, hall + h1, .6, '#c9cfd0', o - .08) }
      pane(D[0], D[11], .48, .94, 3.6, 6.4, 4); pane(D[11], D[10], .42, .86, 4.6, 7.4, 2); pane(D[10], D[9], .02, .36, 4.7, 7.2, 2); pane(D[10], D[9], .52, .98, 4.8, 7.1, 4); pane(D[9], D[8], .5, .56, 5.2, 8, 1); pane(D[8], D[7], .1, .95, 6, 7.4, 5)
      for (const [i, f0, f1, bars] of [[6, .06, .97, 5], [5, .03, .97, 5], [4, .03, .97, 4], [3, .03, .9, 4]]) pane(D[i + 1], D[i], f0, f1, 5.6, 7.3, bars) // 현관 위 띠 창
      // 금속판 이음매
      D.forEach((p, i) => { const s = face(D[(i + 1) % D.length], p), d = s.d; if (d > 2) for (const v of [4.2, 5, 7.9, 8.6]) { const o = -(1 - (v - 2.4) / 7.4) * .9; stick(b, s, d / 2, d - .1, hall + v, hall + v + .05, .1, '#6b6f74', o + .1) } })
      // 길 쪽 큰 돌벽, 아래는 노란 돌판
      const west: Point[] = [[39, 48], [22.5, 59], [24.6, 62.2], [41, 51.2]], r = face(west[1], west[0]); wall([west], y, hall + 8.2, 'pinktile', { down: true }); roof([west], hall + 8.2, '#c9bdb2', '#d9c9bd', .3); { const g = foot([28, 52]); stick(b, r, 6, 12, g - 1.5, g + 2.4, .12, '#d8cba9', .04); stick(b, r, 6, 12, g + 1, g + 1.05, .14, '#b3a78a', .04); stick(b, r, 18.4, 2.2, hall + .3, hall + 1.1, .2, '#5d7078', .02) }
      // 정원 쪽: 기둥과 유리 세 층, 서쪽 끝 돌벽 덩어리와 테라스
      const glassy: Point[] = [[27.4, 60.4], [42.4, 53.4], [46.6, 64.2], [39, 67.8], [31.6, 70.4]], block: Point[] = [[27.6, 66.4], [31.8, 75], [40.8, 71.2], [37, 63.4]], shelf: Point[] = [[24.8, 60], [29.6, 69], [33, 67], [28.6, 58]]
      wall([glassy], hall - 10.8, hall + 3, 'columns'); wall([glassy], y, hall - 10.8, 'creampanel', { down: true }); wall([shelf], y, hall - .4, 'creampanel', { down: true }); roof([shelf], hall - .4, '#cfc8b8', '#d9d0ba', .3); wall([block], y, hall - 3.3, 'creampanel', { down: true }); roof([block], hall - 3.4, '#c9c5b8', '#d9d0ba', .5)
      { const s = face(block[2], block[1]); stick(b, s, 4.2, 2.7, hall - 6.9, hall - 4.5, .3, '#4a4a46', -.08); stick(b, s, 4.2, 3.1, hall - 7.2, hall - 6.9, 1, '#d9d0ba', .4); stick(b, s, 4.2, 2.9, hall - 6.1, hall - 6, .06, '#7f8689', .8) }
      // 큰 기둥 아래 현관
      for (const [x, z] of [[51.6, 53.6], [52.4, 57.6]]) b.add(new THREE.CylinderGeometry(.5, .5, 4.4, 18).translate(x, hall + 2.1, z), '#a79f95'); const gate = -Math.atan2(10.8, 4.2); b.box(9, 2.7, .3, 44.7, hall + 1.35, 58.4, '#3b3230', gate); b.box(9.4, .5, .4, 44.7, hall + 2.9, 58.4, '#6d5f58', gate); for (let i = 0; i <= 8; i++) b.box(.08, 2.7, .36, 43.1 + i * .4, hall + 1.35, 54.2 + i * 1.05, '#8b8580', gate)
      solids.push({ ring: west, top: hall + 8.2 }, { ring: glassy, top: hall + 3 }, { ring: block, top: hall - 3.3 }, { ring: shelf, top: hall - .4 }, { ring: D, top: hall + 9.6, bottom: hall + 2.6 }); no([36.4, 49.7], hall + 6.6, -11, -16.5, '#3f5488', 2.2); return { base: y, top: hall + 10.8, roof: hall + 9.8 }
    }
    case 'n-myeongjin': { // 아래 두 층은 돌벽에 납작한 기둥, 가운데 세 층은 흰 격자, 맨 위는 짙은 처마 밑으로 물러난 창. 모서리는 돌판
      const ring = rings[0], low = foot(FLOOR_AT) + .15, y = foot([150, -60]) - 2.4, G = low + 7.6, T = G + 11.1, top = T + 3, dark = '#33383c', pale = '#eceeea', m = ring.reduce((o, p): Point => [o[0] + p[0] / ring.length, o[1] + p[1] / ring.length], [0, 0]), at = (k: number) => ring.map(([x, z]): Point => [m[0] + (x - m[0]) * k, m[1] + (z - m[1]) * k])
      wall([at(.985)], y, low, 'stucco', { down: true }); wall([at(.985)], low, G, 'mjstone'); wall([ring], G, T, 'mjgrid'); wall([at(.975)], T, top, 'mjgrid'); b.volume(ring, G - .35, G, pale); lip(ring, T - .1, .5, '#f3f4f1', .3); roof([ring], top + .1, '#dadcd8', dark, 1.5); lip(ring, top, 1.1, dark, 1.5)
      const sides = ring.map((p, i) => face(ring[(i + 1) % 4], p)); for (const s of sides) { const n = Math.round(s.d / 6.2); for (let i = 0; i <= n; i++) { const q = Math.max(.7, Math.min(s.d - .7, i * s.d / n)); stick(b, s, q, 1, low - .3, G - 1.3, .5, '#c3c5c0', .05); stick(b, s, q, 1.5, G - 1.3, G - .3, .7, '#cbcdc8', .1) } }
      // 모서리 돌판
      for (const s of sides) for (const q of [2.4, s.d - 2.4]) { stick(b, s, q, 4.8, G, T - .05, .3, '#b9bbb7', .12); for (let h = 1.2; h < 11; h += 1.2) stick(b, s, q, 4.8, G + h, G + h + .04, .04, '#969995', .28) }
      // 테라스를 받친 벽돌담, 공원 쪽 돌담
      const brick = face(TERRACE[1], TERRACE[0]), out = (p: Point, q: Point): Point[] => { const s = face(p, q); return [p, q, s.at(s.d, -.5), s.at(0, -.5)] }, a = brick.at(0, .12), c = brick.at(brick.d, .12); wall([out(a, c)], y - 3, low, 'redwall', { down: true })
      { const e = face(TERRACE[0], TERRACE[11]); wall([out(e.at(-.1, .1), e.at(e.d, .1))], y - 3, low, 'slateblank', { down: true }) }
      stick(b, brick, brick.d - 5.4, 4.6, foot(brick.at(brick.d - 5.4, 1)), foot(brick.at(brick.d - 5.4, 1)) + 2.7, .3, '#1f2224', .06); for (let i = 0; i < 12; i++) stick(b, brick, brick.d - 7.5 + i * .38, .06, foot(brick.at(brick.d - 5.4, 1)), foot(brick.at(brick.d - 5.4, 1)) + 2.6, .1, '#4b5054', .24)
      no(face([165.6, -72], [159.9, -80.9]).at(5.4, .4), low - .9, .851, -.525, '#ece9e2', .6, 'LIBRARY')
      // 회색 계단탑: 찻길 쪽과 마당 쪽
      const e = face(ring[3], ring[0]), slots = (s: Face, mid: number, wide: number, base: number) => { for (let i = 0; i < 6; i++) for (const [o, w, up] of [[-.4, .1, 1.3], [-.14, .06, .6], [-.02, .06, .6], [.2, .06, 1.6], [.31, .06, 1.6], [.42, .09, 2.3]]) if ((i * 3 + Math.round(o * 50)) % 7) stick(b, s, mid + o * wide, w * wide, base + 1.4 + i * 3.4 + up * .5, base + 2.4 + i * 3.4 + up * .5, .1, '#39464d', .46) }
      stick(b, e, 29, 12.6, low - .4, top + 1.5, 3, '#a5a7a5', -1.1); slots(e, 29, 12.6, low)
      const w = face(ring[1], ring[2]); stick(b, w, w.d - 27.5, 14.4, y, top + 1.5, 3, '#a9a8a2', -1.1); slots(w, w.d - 27.5, 14.4, low)
      // 도서관 세로 간판: 남색 골판에 흰 글자
      { const g = foot(w.at(w.d - 6.2, 1.5)), out = 1.1; stick(b, w, w.d - 6.2, 1.9, g - .3, G - .5, .3, '#1f3a72', out); for (let i = 0; i < 6; i++) stick(b, w, w.d - 7 + i * .32, .08, g - .3, G - .5, .1, '#2f539a', out + .18)
        no(w.at(w.d - 6.2, out + .22), (g + G) / 2, w.n[0], w.n[1], '#f3f5f7', 1.25, 'LIBRARY').rotation.set(0, Math.atan2(w.n[0], w.n[1]), -Math.PI / 2, 'YXZ') }
      stick(b, w, w.d - 12.4, 5, low - .4, low + 2.8, .4, '#5f7178', .25); for (let i = 0; i <= 4; i++) stick(b, w, w.d - 14.9 + i * 1.25, .1, low - .4, low + 2.8, .1, '#2b3135', .48); stick(b, w, w.d - 12.4, 5, low + 2.1, low + 2.2, .1, '#2b3135', .48); stick(b, w, w.d - 12.4, 7, low + 2.9, low + 3.2, 2.6, '#8f887c', 1.6)
      // 옥상: 가운데 유리 지붕을 두른 설비, 계단탑 머리, 흰 물탱크
      const put = (x: number, z: number, wide: number, h: number, deep: number, tone: string, up = 0) => b.box(wide, h, deep, x, top + up + h / 2, z, tone, -1.0)
      b.volume([[125.4, -75], [137.4, -83], [146.6, -69], [133.6, -60.4]], top, top + .8, '#cfd2cf'); b.volume([[127, -74.6], [137, -81.2], [145, -69], [134, -61.8]], top + .7, top + 1, '#8cc0c4')
      put(121, -61.6, 16, 1.7, 9, '#dfe1dd'); put(147.6, -83, 9, 3.6, 7.4, '#a9aba7'); put(151.6, -76.4, 5, 2.4, 6, '#b7b9b5'); for (let i = 0; i < 5; i++) { put(125.6 + i * 2.5, -77.6 - i * 1.6, 1.3, 1.3, 1.3, '#c9cdca'); if (i < 4) put(137 + i * 2.6, -60.4 - i * 1.8, 1.2, 1.2, 1.2, '#c2c6c3') }
      for (const [x, z, h] of [[146, -84, 8.4], [149, -82, 7], [147.4, -80.4, 6]]) b.add(new THREE.CylinderGeometry(.05, .08, h, 6).translate(x, top + h / 2, z), '#8b9092'); b.add(new THREE.CylinderGeometry(1.9, 1.7, 1.3, 14).translate(158, top + 1.7, -68.4), '#eef0ee'); b.add(new THREE.ConeGeometry(1.9, .7, 14).translate(158, top + 2.7, -68.4), '#e4e7e5')
      solids.push({ ring, top }); no(sides[3].at(3.4, .32), T - 1.4, sides[3].n[0], sides[3].n[1], '#3f4a63', 2); return { base: y, top: top + 5.4, roof: top }
    }
    case 'n-gym': { // 팔각. 층마다 벽이 안팎으로 기운다: 크림색 타일 처마, 유리 띠, 뒤로 누운 흰 판, 다시 유리 띠
      const ring = rings[0], c: Point = [284.6, -33], G = foot([240, -50]), at = (k: number) => ring.map(([x, z]): Point => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]), h = (v: number) => G + v, y = Math.min(...ring.map(foot)) - 1
      // 북동쪽 아래: 체육문화관 옆 주차장까지 내려가는 타일 벽
      for (const [q, up] of [[[[266, -71.4], [267.4, -75.4], [278.4, -87.6], [288, -87.4], [294.5, -80], [290, -60]], foot([266, -80]) - G + .06], [[[289.4, -84], [294.5, -80], [299, -73.5], [308, -66], [318, -46], [300, -40], [286, -62]], 3.5]] as [Point[], number][]) { wall([q], G - 15, h(up), 'ivorytile', { down: true }); b.volume(q, h(up) - .2, h(up), '#b9b8ae'); solids.push({ ring: q, top: h(up) }) }
      wall([at(.93)], y, h(3.4), 'gymtile', { down: true }); b.loft(at(.95), at(1.045), h(2.6), h(3.5), '#bfb596'); wall([at(1.045)], h(3.5), h(4), 'gymcream'); b.loft(at(1.045), at(1.005), h(3.9), h(6.1), '#d9cfb1'); for (const v of [4.5, 5, 5.5]) lip(at(1.045 - (v - 3.9) / 2.2 * .04), h(v), .04, '#b9ae8d', -.12)
      wall([at(.995)], h(6.1), h(8.4), 'gymband'); b.volume(at(1.012), h(6), h(6.14), '#c9c4b0'); b.loft(at(.99), at(1.022), h(8.36), h(8.4), '#b9bebb'); b.loft(at(1.022), at(1.003), h(8.4), h(11), '#cdd2cf'); b.loft(at(1.003), at(.986), h(11), h(13.4), '#d3d7d4'); lip(at(1.004), h(10.95), .1, '#9da3a1', -.1); wall([at(.975)], h(13.4), h(14.8), 'gymband2'); b.loft(at(1), at(.99), h(14.8), h(15.9), '#ddd4b9'); b.volume(at(.985), h(14.7), h(15.9), '#ddd4b9'); b.volume(at(.96), h(15.9), h(17), '#3b4048')
      ring.forEach((_, i) => { const p = at(1.0225)[i], q = at(1.0225)[(i + 1) % 8], n = 9; for (let j = 0; j <= n; j++) { const f = j / n, x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f, x1 = c[0] + (x - c[0]) * .9655, z1 = c[1] + (z - c[1]) * .9655, d = new THREE.Vector3(x1 - x, 5, z1 - z), g = new THREE.BoxGeometry(.045, d.length(), .045); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); b.add(g.translate((x + x1) / 2, h(10.9), (z + z1) / 2), '#aeb4b1') } })
      const roofRing = at(.955), up = (k: number, v: number) => at(k).map(([x, z]) => [x, v, z]), lo = up(.955, h(17)), hi = up(.125, h(21.6)), values: number[] = []; ring.forEach((_, i) => { const j = (i + 1) % 8; values.push(...lo[i], ...hi[j], ...lo[j], ...lo[i], ...hi[i], ...hi[j]) }); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); if (g.getAttribute('normal').getY(0) < 0) { g.scale(1, 1, 1); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), yy = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, yy, z) } g.computeVertexNormals() } b.add(g, '#8d877c') } void roofRing
      b.add(new THREE.CylinderGeometry(5, 5, 1.6, 8).translate(c[0], h(22), c[1]), '#6b6760'); b.add(new THREE.CylinderGeometry(4.6, 5.3, .5, 8).translate(c[0], h(23), c[1]), '#8d877c')
      // 북서쪽 현관: 짙은 유리 상자 셋
      const s = face(ring[0], ring[1]); for (const m of [6, 14.6, 23.2]) { stick(b, s, m, 6, h(-.2), h(3), 3, '#22282b', -.4); stick(b, s, m, 5.6, h(.05), h(2.55), 3.1, '#4a5558', -.34); for (const o of [-2.8, -1.4, 0, 1.4, 2.8]) stick(b, s, m + o, .1, h(0), h(2.6), 3.2, '#23292c', -.34); stick(b, s, m, 5.6, h(2.02), h(2.1), 3.2, '#23292c', -.34); stick(b, s, m, 6.3, h(2.6), h(3.05), 3.7, '#1d2225', -.34) }
      // 아래층 기둥과 흰 살 벽
      for (let i = 0; i < 8; i++) { const w = face(at(.99)[i], at(.99)[(i + 1) % 8]); for (let j = 0; j < 4; j++) stick(b, w, (j + .5) * w.d / 4, .8, y, h(3.2), .8, '#b9b096', .9) }
      { const p = at(1.03)[1], q = at(1.03)[2], m: Point = [p[0] * .9 + q[0] * .1, p[1] * .9 + q[1] * .1], n = [m[0] - c[0], m[1] - c[1]]; no(m, h(11.2), n[0], n[1] * .4, '#2f56a4', 2.8) }
      solids.push({ ring: at(1.04), top: h(17), bottom: h(3.2) }, { ring: at(.94), top: h(4) }); return { base: y, top: h(23.4), roof: h(17) }
    }
    case 'n-science': { // 마당 쪽은 짙은 돌 격자에 발코니, 긴 옆면은 옅은 유리 격자에 짙은 기둥
      const [A, B, C, D] = rings[0], G = foot([216, 52]), P = 6.5, H = 3.05, top = G + P + 5 * H, y = Math.min(...rings[0].map(foot)) - 1, dark = '#7f8285', deep = '#686b6e', stripe = '#cfd3d1', yard = face(B, C), back = face(D, A), sides = [face(A, B), face(C, D)]
      const ring: Point[] = [A, yard.at(0, -1.7), yard.at(yard.d, -1.7), D]; wall([ring], y, top, 'scigrid', { down: true }); roof([rings[0]], top, '#d5d9d8', deep, 1.3)
      // 마당 쪽: 여덟 칸. 아래 두 층은 키 큰 창, 위 다섯 층은 발코니
      const n = 8, w = yard.d / n; b.volume([yard.at(.2, -1.75), yard.at(.2, -1.6), yard.at(yard.d - .2, -1.6), yard.at(yard.d - .2, -1.75)], G - 1, top, '#30363b')
      for (let i = 0; i <= n; i++) { const m = Math.max(.6, Math.min(yard.d - .6, i * w)); stick(b, yard, m, 1.2, y, top, 1.8, i % 2 ? dark : '#777a7d', -.85); for (const h of [3.3, P - .1]) stick(b, yard, m, 1.22, G + h, G + h + .14, .05, stripe, .07) }
      for (let k = 0; k <= 5; k++) { const h = G + P + k * H; stick(b, yard, yard.d / 2, yard.d, h - .7, h, 1.7, dark, -.88); if (k < 5) for (let i = 0; i < n; i++) { const m = (i + .5) * w; stick(b, yard, m, w - 1.2, h, h + .95, .12, '#a39482', -.3); stick(b, yard, m, w - 1.2, h + .28, h + .32, .13, '#877a6a', -.29); stick(b, yard, m, w - 1.2, h + .62, h + .66, .13, '#877a6a', -.29); stick(b, yard, m, w - 1.2, h + 1.12, h + 1.18, .06, '#9ba1a3', -.3); stick(b, yard, m - .5, 1.2, h + .1, h + 2.1, .06, '#8fa9ac', -1.55); stick(b, yard, m + (i % 2 ? .9 : -.95), .1, h + .1, h + 2.5, .08, '#dfe4e3', -1.52) } }
      for (let i = 0; i < n; i++) { const m = (i + .5) * w, open = i === 3 || i === 4, low = open ? 2.9 : .25; stick(b, yard, m, w - 1.2, G + low, G + P - .85, .1, '#b7c9c4', -.75); for (let k = 0; k <= 6; k++) { const h = G + low + (P - .85 - low) * k / 6; stick(b, yard, m, w - 1.2, h - .04, h + .04, .16, '#e4e9e7', -.72) } for (const o of [-.62, .62]) stick(b, yard, m + o, .08, G + low, G + P - .85, .16, '#e4e9e7', -.72); if (open) { stick(b, yard, m, w - 1.2, G, G + 2.9, .1, '#23282c', -1.5); for (const o of [-.8, 0, .8]) stick(b, yard, m + o, .08, G, G + 2.5, .12, '#aab0b1', -1.4); stick(b, yard, m, w - 1.2, G + 2.7, G + 3, .3, deep, -.7) } else stick(b, yard, m, w - 1.2, G - .5, G + .25, .5, deep, -.6) }
      // 긴 옆면 기둥: 두 줄씩
      for (const s of sides) { for (let i = 0; i <= 7; i++) for (const o of [-.55, .55]) stick(b, s, Math.max(.35, Math.min(s.d - .35, i * s.d / 7 + o)), .42, y, top + .5, .8, dark, .2); for (const h of [P, P + 5 * H - .7]) stick(b, s, s.d / 2, s.d, G + h - .3, G + h + .1, .3, '#8d9599', .1) }
      // 북쪽: 짙은 판벽과 번호, 나머지는 옅은 격자
      stick(b, back, 5.4, 10.8, y, top + 1.6, 1.1, dark, -.2); for (let h = 2; h < top - G; h += 1.86) stick(b, back, 5.4, 10.9, G + h, G + h + .05, .05, '#4c5358', .37); for (const m of [.3, 5.4, 10.6]) stick(b, back, m, .5, y, top + 1.6, .3, deep, .42); no(back.at(4, .45), top - 2.2, back.n[0], back.n[1], '#dfe3e2', 2.2); for (let i = 0; i < 4; i++) stick(b, back, 13 + i * 4.2, .5, y, top + .4, .6, dark, .15)
      // 옥상 설비
      const f = sides[0], put = (m: number, d: number, wide: number, long: number, h: number, tone: string, up = 0) => { const p = f.at(m, -d); b.box(long, h, wide, p[0], top + up + h / 2, p[1], tone, f.yaw) }; put(12, 11, 8, 9, 3.4, '#e6e9e8'); put(21, 11, 8, 9, 2.2, '#8fb4b8'); put(33, 13, 12, 7, 2.6, '#dfe2e1'); put(47, 14, 7, 6, 3.2, '#a9b2b4'); for (const d of [4, 23]) put(38, d, 1.3, 30, 1.1, '#e0e4e3', .3); for (const [m, d] of [[41, 13], [43.4, 17.6]]) { const p = f.at(m, -d); b.add(new THREE.CylinderGeometry(1.5, 1.5, 2.8, 16).translate(p[0], top + 1.4, p[1]), '#eef0ef') }
      solids.push({ ring: rings[0], top }); return { base: y, top: top + 3.4, roof: top }
    }
  }
  return buildMore(t)
}
