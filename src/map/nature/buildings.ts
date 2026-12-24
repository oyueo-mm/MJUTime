import * as THREE from 'three'
import type { Builder } from '../builder'
import type { frame, Solid } from '../buildings'
import type { Place, Point, SkinId } from '../campus'
import { buildMore } from './more'

type Frame = ReturnType<typeof frame>
/** 건물 하나를 짓는 손발. buildings.ts가 넘겨준다 */
export interface Tools {
  place: Place; rings: Point[][]; b: Builder; group: THREE.Group; solids: Solid[]; F: number; y: number; f: Frame; frame: (ring: Point[]) => Frame
  foot: (p: Point) => number; wall: (parts: Point[][], from: number, to: number, name?: SkinId, o?: { only?: (i: number) => boolean; down?: boolean }) => void; lip: (ring: Point[], to: number, h: number, tone: string, out?: number) => void
  roof: (parts: Point[][], to: number, tone?: string, edge?: string, h?: number) => void; plant: (parts: Point[][], to: number, tone?: string) => void; no: (p: Point, at: number, dx: number, dz: number, tone?: string, size?: number, text?: string) => void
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
      on(4.6, 6.6, -.4, 3.1, .5, '#6e4c33', 0); for (let i = 0; i < 15; i++) on(1.6 + i * .43, .3, 2.3, 3.2 + i % 3 * .12, .12, i % 2 ? '#8a623f' : '#75512f', .3); on(3.6, 2.2, .3, 2.1, .1, '#d9cdb3', .28); on(6.4, 2.4, .3, 2.2, .1, '#39352f', .28); { const p = s.at(6.1, .36); no(p, G + 2.4, s.n[0], s.n[1], '#d9352b', .55, 'Burger 307') }
      // 안마당 쪽 넓은 유리문
      const e = face([22, -203.2], [-.4, -188.4]); for (const m of [2, 6.4]) { stick(b, e, m, 3.4, G, G + 2.7, .3, '#3d6167', -.05); stick(b, e, m, 3.6, G + 2.7, G + 3, 1.6, '#e9e6dc', -.7) }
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
      const white = '#dfe1df', roofline: Point[] = [[80.6, 20.6], [31, 18.9], [16, 22], [-2.8, 22.6]]
      prism([[1.2, 7.4], [9, 7.4], [20, 3.4], [78.2, 3.4], ...roofline.slice(0, 3), [1.2, 22]], -W, 0, white)
      // 서쪽 끝 유리와 틀
      for (const [from, to] of [[-1, .02], [-W - .02, -W + 1]]) prism([[0, 7.4], [2, 7.4], [2, 22], [-2.8, 22.6]], from, to, '#e9ebe9'); prism([[-2.6, 21.4], [1.3, 21.4], [1.3, 22.3], [-2.8, 22.6]], -W, 0, '#e9ebe9'); prism([[0, 7.4], [1.3, 7.4], [1.3, 8.6], [-.24, 8.6]], -W, 0, '#e9ebe9')
      { const n = 26; for (let i = 0; i < n; i++) { const d = -1.4 - i * (W - 2.8) / (n - 1), p = s.at(1.1, d); b.box(.28, 12.8, .09, p[0], G + 15, p[1], i % 5 ? '#27323b' : '#aab4b8', s.yaw) } const p = s.at(1.05, -W / 2); b.box(.14, 12.8, W - 2, p[0], G + 15, p[1], '#5f868c', s.yaw); for (const h of [11.6, 14.8, 18]) { const q = s.at(.95, -W / 2); b.box(.1, .16, W - 2, q[0], G + h, q[1], '#9fabb0', s.yaw) } }
      // 운동장 쪽 끝: 위로 갈수록 내민 흰 틀 안에 짙은 유리와 세로 살
      { const e = (h: number) => 78.2 + (h - 3.4) * .1395, skin = (h0: number, h1: number, t0: number, t1: number): Point[] => [[e(h0) + t0, h0], [e(h0) + t1, h0], [e(h1) + t1, h1], [e(h1) + t0, h1]]
        prism(skin(4.4, 19.6, 0, .08), -W + 1, -1, '#35424a'); prism(skin(3.4, 4.4, 0, 1), -W, 0, white); prism(skin(19.6, 20.6, 0, 1), -W, 0, white); for (const [from, to] of [[-W, -W + 1], [-1, 0]]) prism(skin(4.4, 19.6, 0, 1), from, to, white)
        for (let i = 1; i < 26; i++) { const d = -1 - i * (W - 2) / 26; prism(skin(4.4, 19.6, .05, .3), d - .05, d + .05, i % 3 ? '#1f292f' : '#8d989d') } for (const h of [8.2, 12, 15.8]) prism(skin(h, h + .14, .05, .24), -W + 1, -1, '#6d797f') }
      // 창: 앞뒤로 네 줄, 서쪽 꼭대기는 작은 네모 창
      const slot = (m: number, h: number, w: number, tall: number, side: number, tone = '#4e606c') => { const p = s.at(m, side ? -W - .02 : .02); b.box(w + .16, tall + .16, .06, p[0], G + h + tall / 2, p[1], '#c3c7c7', s.yaw); b.box(w, tall, .1, p[0], G + h + tall / 2, p[1], tone, s.yaw) }
      for (const side of [0, 1]) for (let k = 0; k < 4; k++) { const h = 7.5 + k * 2.95; for (let i = 0; i < 38; i++) { const m = 6.4 + i * 1.88 + (i * 7 + k * 5) % 4 * .12; if (m < 11 && k === 0 || m > 66 && m < 70.4 || h + 2 > 18.2 && m > 26 && m < 36 && false) continue; slot(m, h, i % 5 === 3 ? .6 : 1.02, 1.9, side) } if (!side || k) { slot(67, h - .1, 1.5, 2.1, side, '#20272b'); slot(69, h - .1, 1.5, 2.1, side, '#20272b'); for (const m of [67, 69]) { const p = s.at(m, side ? -W - .1 : .1); b.box(1.5, .8, .06, p[0], G + h + .3, p[1], '#cfd3d2', s.yaw) } } }
      for (const side of [0, 1]) for (let i = 0; i < 8; i++) slot(6 + i * 1.7, 19.5, 1.1, 1.1, side, i % 3 ? '#4e606c' : '#6a7a84')
      for (const side of [0, 1]) for (const h of [10.1, 13, 16, 19]) { const p = s.at(40, side ? -W : 0); b.box(side ? 76 : 76, .05, .03, p[0], G + h, p[1], '#c9cccb', s.yaw) }
      // 아래: 서쪽은 물러난 유리와 흰 기둥, 북쪽은 회색 돌벽
      const low: Point[] = [s.at(20, -2.4), s.at(77.4, -2.4), s.at(77.4, -W + .2), s.at(20, -W + .2)], glass: Point[] = [s.at(8, -3.4), s.at(77, -3.4), s.at(77, -W + 6), s.at(8, -W + 6)], y = Math.min(...low.map(foot)) - 1
      wall([glass], y, G + 7.4, 'glass'); wall([low], y, G + 3.5, 'greyslit', { down: true, only: i => i > 1 }); wall([low], y, G + 3.5, 'glass', { only: i => i < 2 }); for (const m of [4, 12, 20, 28, 36, 44, 52, 60, 68, 76]) { const p = s.at(m, -1), g = foot(p); b.box(.75, G + 7.5 - g + 1, .75, p[0], (G + 7.5 + g - 1) / 2, p[1], '#d9dbd8', s.yaw) } for (const d of [-10, -19, -28]) { const p = s.at(4, d), g = foot(p); b.box(.8, G + 7.5 - g + 1, .8, p[0], (G + 7.5 + g - 1) / 2, p[1], '#d9dbd8', s.yaw) }
      // 옥상 온실 지붕
      prism([[24, 19], [66, 19.8], [66, 21.4], [24, 21.4]], -29.6, -11.6, '#e9ebe9'); { const p = s.at(45, -20.6); b.box(40, .3, 16, p[0], G + 21.5, p[1], '#7fb2b4', s.yaw) } for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const p = s.at(3.4 + j * 5, -4.6 - i * 9); b.box(2, .12, 6, p[0], G + 22.35, p[1], '#59676c', s.yaw) }
      const ring = rings[0]; solids.push({ ring, top: G + 20, bottom: G + 7 }, { ring: glass, top: G + 7.4 }, { ring: low, top: G + 3.6 }); no(s.at(3.2, .1), G + 20.6, s.n[0], s.n[1], '#3a4757', 2.6); { const p = s.at(1, -W - .05); no(p, G + 20.6, -s.n[0], -s.n[1], '#3a4757', 2.6) }
      return { base: y, top: top + .4, roof: top }
    }
    case 'n-myeongjin': { // 붉은 벽돌 아래층, 흰 격자 다섯 층, 짙은 처마
      const ring = rings[0], y = foot([150, -96]) - .6, H = 3.7, low = foot([118, -56]) + .15, top = low + 5 * H, road = (i: number) => i === 3
      wall([ring], y, low, 'redblank', { down: true, only: road }); wall([ring], y, low, 'greyslit', { down: true, only: i => !road(i) }); wall([ring], low, top, 'mjgrid'); lip(ring, low, .4, '#e6e8e4', .3); lip(ring, low + H, .3, '#f3f4f1', .55); roof([ring], top, '#dadcd8', '#3d4247', 1.9); lip(ring, top + .5, .9, '#33383c', 1.5)
      const m = ring.reduce((o, p): Point => [o[0] + p[0] / ring.length, o[1] + p[1] / ring.length], [0, 0]); b.volume(ring.map(([x, z]): Point => [135 + (x - m[0]) * .32, -72 + (z - m[1]) * .32]), top, top + 1, '#e3e5e2'); b.volume(ring.map(([x, z]): Point => [135 + (x - m[0]) * .26, -72 + (z - m[1]) * .26]), top + 1, top + 1.4, '#8cc0c4')
      // 회색 계단탑: 찻길 쪽과 마당 쪽
      const e = face(ring[0], ring[3]); for (const [d, w, h] of [[27, 6.4, 5.4], [33.6, 5, 3.6]]) stick(b, e, d, w, y, top + h, 5, h > 5 ? '#a5a7a5' : '#b4b6b3', 1); for (let i = 0; i < 6; i++) stick(b, e, 27, 1.2, y + 4.8 + i * H, y + 6.6 + i * H, .2, '#3d6167', -1.55)
      const w = face(ring[1], ring[2]); stick(b, w, 25, 14, y, top + 2.4, 3, '#a9a8a2', -1); for (let i = 0; i < 6; i++) for (const o of [-4.6, -3.4, 1.2, 2.4, 4.6]) if ((i + o * 5) % 3 !== 1) stick(b, w, 25 + o, .8, low + 1 + i * H, low + 2.1 + i * H, .1, '#39464d', .52)
      stick(b, w, 41, 7, low - .4, low + 3, .4, '#3d6167', .1); stick(b, w, 41, 8.4, low + 3.1, low + 3.5, 4, '#f1f2ee', 2)
      solids.push({ ring, top }); no(e.at(4, -.1), top - 1.9, -e.n[0], -e.n[1]); return { base: y, top: top + 5.4, roof: top }
    }
    case 'n-gym': { // 팔각. 층마다 벽이 안팎으로 기운다: 크림색 타일 처마, 유리 띠, 뒤로 누운 흰 판, 다시 유리 띠
      const ring = rings[0], c: Point = [284.6, -33], G = foot([240, -50]), at = (k: number) => ring.map(([x, z]): Point => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]), h = (v: number) => G + v, y = Math.min(...ring.map(foot)) - 1
      // 북동쪽 아래: 체육문화관 옆 주차장까지 내려가는 타일 벽
      for (const [q, up] of [[[[266, -71.4], [267.4, -75.4], [278.4, -87.6], [288, -87.4], [294.5, -80], [290, -60]], foot([266, -80]) - G + .06], [[[289.4, -84], [294.5, -80], [299, -73.5], [308, -66], [318, -46], [300, -40], [286, -62]], 3.5]] as [Point[], number][]) { wall([q], G - 15, h(up), 'ivorytile', { down: true }); b.volume(q, h(up) - .2, h(up), '#b9b8ae'); solids.push({ ring: q, top: h(up) }) }
      wall([at(.93)], y, h(3.4), 'gymtile', { down: true }); b.loft(at(.95), at(1.045), h(2.6), h(3.5), '#bfb596'); wall([at(1.045)], h(3.5), h(4), 'gymcream'); b.loft(at(1.045), at(1.005), h(3.9), h(6.1), '#d9cfb1'); for (const v of [4.5, 5, 5.5]) lip(at(1.045 - (v - 3.9) / 2.2 * .04), h(v), .04, '#b9ae8d', -.12)
      wall([at(.995)], h(6.1), h(8.4), 'gymband'); b.volume(at(1.012), h(6), h(6.14), '#c9c4b0'); b.loft(at(1.035), at(1), h(8.4), h(11), '#cdd2cf'); b.loft(at(1), at(.982), h(11), h(13.4), '#d3d7d4'); lip(at(1.001), h(10.95), .1, '#9da3a1', -.1); wall([at(.975)], h(13.4), h(14.8), 'gymband2'); b.loft(at(1), at(.99), h(14.8), h(15.9), '#ddd4b9'); b.volume(at(.985), h(14.7), h(15.9), '#ddd4b9'); b.volume(at(.96), h(15.9), h(17), '#3b4048')
      ring.forEach((_, i) => { const p = at(1.036)[i], q = at(1.036)[(i + 1) % 8], n = 9; for (let j = 0; j <= n; j++) { const f = j / n, x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f, x1 = c[0] + (x - c[0]) * .952, z1 = c[1] + (z - c[1]) * .952, d = new THREE.Vector3(x1 - x, 5, z1 - z), g = new THREE.BoxGeometry(.09, d.length(), .09); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); b.add(g.translate((x + x1) / 2, h(10.9), (z + z1) / 2), '#aeb4b1') } })
      const roofRing = at(.955), up = (k: number, v: number) => at(k).map(([x, z]) => [x, v, z]), lo = up(.955, h(17)), hi = up(.125, h(21.6)), values: number[] = []; ring.forEach((_, i) => { const j = (i + 1) % 8; values.push(...lo[i], ...hi[j], ...lo[j], ...lo[i], ...hi[i], ...hi[j]) }); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); if (g.getAttribute('normal').getY(0) < 0) { g.scale(1, 1, 1); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), yy = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, yy, z) } g.computeVertexNormals() } b.add(g, '#8f9a90') } void roofRing
      b.add(new THREE.CylinderGeometry(5, 5, 1.6, 8).translate(c[0], h(22), c[1]), '#5f6b66'); b.add(new THREE.CylinderGeometry(4.6, 5.3, .5, 8).translate(c[0], h(23), c[1]), '#8b968c')
      // 북서쪽 현관: 짙은 유리 상자 셋
      const s = face(ring[0], ring[1]); for (const m of [6, 14.6, 23.2]) { stick(b, s, m, 6, h(-.2), h(3), 3, '#22282b', -.4); stick(b, s, m, 5.6, h(.1), h(2.8), 3.1, '#3d6167', -.5); for (const o of [-2.8, -1.4, 0, 1.4, 2.8]) stick(b, s, m + o, .1, h(0), h(3), 3.2, '#2b3135', -.52) }
      // 아래층 기둥과 흰 살 벽
      for (let i = 0; i < 8; i++) { const w = face(at(.99)[i], at(.99)[(i + 1) % 8]); for (let j = 0; j < 4; j++) stick(b, w, (j + .5) * w.d / 4, .8, y, h(3.2), .8, '#b9b096', .9) }
      { const p = at(1.03)[1], q = at(1.03)[2], m: Point = [p[0] * .9 + q[0] * .1, p[1] * .9 + q[1] * .1], n = [m[0] - c[0], m[1] - c[1]]; no(m, h(11.2), n[0], n[1] * .4, '#2f56a4', 2.8) }
      solids.push({ ring: at(1.04), top: h(17), bottom: h(3.2) }, { ring: at(.94), top: h(4) }); return { base: y, top: h(23.4), roof: h(17) }
    }
    case 'n-science': { // 마당 쪽은 짙은 돌 격자에 발코니, 긴 옆면은 옅은 유리 격자에 짙은 기둥
      const [A, B, C, D] = rings[0], G = foot([216, 52]), P = 6.5, H = 3.05, top = G + P + 5 * H, y = Math.min(...rings[0].map(foot)) - 1, dark = '#666d73', deep = '#555c62', stripe = '#cfd3d1', yard = face(B, C), back = face(D, A), sides = [face(A, B), face(C, D)]
      const ring: Point[] = [A, yard.at(0, -1.7), yard.at(yard.d, -1.7), D]; wall([ring], y, top, 'scigrid', { down: true }); roof([rings[0]], top, '#d5d9d8', deep, 1.3)
      // 마당 쪽: 여덟 칸. 아래 두 층은 키 큰 창, 위 다섯 층은 발코니
      const n = 8, w = yard.d / n; b.volume([yard.at(.2, -1.75), yard.at(.2, -1.6), yard.at(yard.d - .2, -1.6), yard.at(yard.d - .2, -1.75)], G - 1, top, '#30363b')
      for (let i = 0; i <= n; i++) { const m = Math.max(.6, Math.min(yard.d - .6, i * w)); stick(b, yard, m, 1.2, y, top, 1.8, i % 2 ? dark : '#6b7278', -.85); for (const h of [3.3, P - .1]) stick(b, yard, m, 1.22, G + h, G + h + .14, .05, stripe, .07) }
      for (let k = 0; k <= 5; k++) { const h = G + P + k * H; stick(b, yard, yard.d / 2, yard.d, h - .7, h, 1.7, dark, -.88); if (k < 5) for (let i = 0; i < n; i++) { const m = (i + .5) * w; stick(b, yard, m, w - 1.2, h, h + .95, .12, '#a39482', -.3); stick(b, yard, m, w - 1.2, h + .28, h + .32, .13, '#877a6a', -.29); stick(b, yard, m, w - 1.2, h + .62, h + .66, .13, '#877a6a', -.29); stick(b, yard, m, w - 1.2, h + 1.12, h + 1.18, .06, '#9ba1a3', -.3); stick(b, yard, m - .5, 1.2, h + .1, h + 2.1, .06, '#8fa9ac', -1.55); stick(b, yard, m + (i % 2 ? .9 : -.95), .1, h + .1, h + 2.5, .08, '#dfe4e3', -1.52) } }
      for (let i = 0; i < n; i++) { const m = (i + .5) * w, open = i === 3 || i === 4, low = open ? 2.9 : .25; stick(b, yard, m, w - 1.2, G + low, G + P - .85, .1, '#9fb8b9', -.75); for (let k = 0; k <= 6; k++) { const h = G + low + (P - .85 - low) * k / 6; stick(b, yard, m, w - 1.2, h - .04, h + .04, .16, '#e4e9e7', -.72) } for (const o of [-.62, .62]) stick(b, yard, m + o, .08, G + low, G + P - .85, .16, '#e4e9e7', -.72); if (open) { stick(b, yard, m, w - 1.2, G, G + 2.9, .1, '#23282c', -1.5); for (const o of [-.8, 0, .8]) stick(b, yard, m + o, .08, G, G + 2.5, .12, '#aab0b1', -1.4); stick(b, yard, m, w - 1.2, G + 2.7, G + 3, .3, deep, -.7) } else stick(b, yard, m, w - 1.2, G - .5, G + .25, .5, deep, -.6) }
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
