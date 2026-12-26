import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../campus'
import type { Shape } from '../works'
import type { Kit } from '../yards'
import type { Tools } from './buildings'
import { nearby } from './near'

/**
 * 창조예술관 내민 덩어리 밑의 현관. 학교 소개 영상 두 편(2022년 겨울, 여름)과 2025년 거리뷰로 쟀다.
 * m은 서쪽 끝에서 건물 안쪽으로, d는 남쪽 벽에서 바깥으로(안쪽은 음수), 높이는 옆 벽돌 마당에서 잰다.
 * 어림: 로비 안 모습과 깊이, 안쪽 둘째 문의 너비, 바닥이 북쪽 난간까지 이어지는 모양
 */
/** 현관 바닥 높이 */
export const FLOOR = -.34
const W = 36.5, DOORS: Point = [-22.4, -14], CAN: Point = [-28.6, -8.6]
/** 아래층 유리벽. 남쪽은 앞이 넓게 비고 안쪽에 둘째 문이 있다 */
export const INNER: Point[] = [[8, -10.2], [19.4, -10.2], [19.4, -3.4], [70, -3.4], [70, -32.4], [8, -32.4]]
const at = (m: number, d: number): Point => [211.8 + .8332 * m + .5529 * d, -113.2 - .5529 * m + .8332 * d]
const STONE = '#7b7f81', FRAME = '#b39a78', DARK = '#33373a'

/** 큰 돌계단 참 밑의 땅은 참 위로 솟지 않게 낮춘다. 높이는 광장 땅에서 잰다 */
const LEVEL: Point = [221, -71]
export const landingPad: Shape = { ring: [at(5.7, .1), at(10, .1), at(10, 12), at(5.7, 12)], from: LEVEL, soft: .3, shape: (x, z) => -.42 - Math.max(0, (x - 211.8) * .8332 - (z + 113.2) * .5529 - 7.6) * .7 }

/** 바닥판, 남쪽 살 난간 */
export function lobbyFloor(k: Kit) {
  const top = k.y(221, -80) + FLOOR, quad = (m0: number, m1: number, d0: number, d1: number): Point[] => [at(m0, d0), at(m1, d0), at(m1, d1), at(m0, d1)]
  k.platform([at(1.5, -.1), at(20.4, -.1), at(20.4, -W + 3), at(20.4, -W - 3.7), at(1.5, -W - 3.7)], top, 'granite', '#a3a6a4', 1); k.b.volume(quad(8.2, 20.4, -W + 6, -.12), top - 7, top - .9, '#8d9192')
  // 큰 돌계단 윗단 앞의 평평한 참
  { const y = k.y(...LEVEL) - .25; k.platform(quad(4.6, 8.02, -.1, 12.2), y, 'granite', '#b9bab6', 1.2) }
  const { fine, close } = nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, at(14, -1), top + 1, 150)
  for (const [m0, m1, d0, d1] of [[8, 20, -.4, -.4], [20, 20, -.4, -3.2]]) { const a = at(m0, d0), c = at(m1, d1), long = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), x = (a[0] + c[0]) / 2, z = (a[1] + c[1]) / 2, n = Math.round(long / .14)
    for (const h of [.1, 1.08]) k.b.box(long, .05, .05, x, top + h, z, '#6d7478', yaw); for (let i = 0; i <= n; i++) fine.box(.018, .98, .018, a[0] + (c[0] - a[0]) * i / n, top + .59, a[1] + (c[1] - a[1]) * i / n, '#6d7478', yaw); k.solid(x, z, long, .1, yaw, top + 1.1, top - 1) }
  // 문 양옆 흰 화분
  for (const [m, d] of [[6.9, -13.2], [6.9, -11.7], [6.9, -23.4]]) { const [x, z] = at(m, d); k.box(x, z, .42, .42, 1.15, '#e6e7e3', .586, 0, true, top); k.grow(x, top + .4, z, 4, .32) }
  close()
}

export function artsPorch({ b, group, solids }: Tools, s: { at: (m: number, d?: number) => Point; yaw: number }, G: number) {
  const y0 = G + FLOOR, { fine, close } = nearby(group, s.at(6, -18), y0 + 3, 170)
  const box = (to: typeof b, m0: number, m1: number, d0: number, d1: number, h0: number, h1: number, tone: string) => { const p = s.at((m0 + m1) / 2, (d0 + d1) / 2); to.box(m1 - m0, h1 - h0, d1 - d0, p[0], y0 + (h0 + h1) / 2, p[1], tone, s.yaw) }
  const TOP = 7.72, [c0, c1] = CAN, [e0, e1] = DOORS
  // 유리벽 틀 하나: 세로 살과 가로 살
  const frame = (m: number, d0: number, d1: number, h0: number, h1: number, step: number, rows: number[], tone: string, glass: string) => { if (glass) box(b, m + .06, m + .14, d0, d1, h0, h1, glass); const n = Math.max(1, Math.round((d1 - d0) / step)); for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; box(b, m - .06, m + .12, d - .035, d + .035, h0, h1, tone) } for (const h of rows) box(b, m - .05, m + .12, d0, d1, h - .035, h + .035, tone) }
  const door = (m: number, d: number, tone: string) => { box(b, m - .1, m + .06, d - .46, d - .4, 0, 2.25, tone); box(b, m - .1, m + .06, d + .4, d + .46, 0, 2.25, tone); box(b, m - .1, m + .06, d - .4, d + .4, 0, .1, tone); box(b, m - .1, m + .06, d - .4, d + .4, 2.17, 2.25, tone); box(fine, m - .17, m - .13, d + .27, d + .31, .75, 1.55, '#d9d4c8') }
  // 왼쪽 짙은 판벽, 양옆 짙은 유리
  box(b, 7.9, 8.1, -32.4, -27.2, 0, TOP, '#6a6c6c'); for (const d of [-30.7, -29]) box(fine, 7.87, 7.9, d - .012, d + .012, 0, TOP, '#55585a'); for (const h of [1.9, 3.8, 5.7]) box(fine, 7.87, 7.9, -32.4, -27.2, h - .012, h + .012, '#55585a')
  frame(8, -27.2, e0, 0, 5.2, 1.5, [.06, 2.5, 5.15], DARK, 'glass#5d7078'); frame(8, e1, -10.2, 0, 5.2, 1.3, [.06, 2.5, 5.15], DARK, 'glass#5d7078')
  // 처마 위 띠창
  frame(8, -27.2, -10.2, 5.2, TOP, 1.42, [6.2, TOP - .06], DARK, 'glass#6b8089')
  // 가운데 문: 맑은 유리 너머로 나무 벽과 불빛이 보이는 로비
  { const deep = 13.4, wood = ['#b98a57', '#c1935f', '#b08150']; box(b, 8.1, deep, e0, e1, -.06, .005, '#a5a29a'); box(b, 8.1, deep, e0, e1, 4.6, 4.7, '#e9e4d8'); for (const [d, o] of [[e0, -.1], [e1, .1]]) box(b, 8.1, deep, Math.min(d, d + o), Math.max(d, d + o), 0, 4.65, '#d6cdbd')
    const n = 14, w = (e1 - e0) / n; for (let i = 0; i < n; i++) box(b, deep, deep + .1, e0 + i * w, e0 + (i + 1) * w - .02, 0, 4.65, wood[i * 5 % 3]); for (const h of [1.1, 2.2, 3.3]) box(fine, deep - .03, deep, e0, e1, h, h + .04, '#7c5632'); box(b, deep - .06, deep, e0 + 2.6, e0 + 5.4, .9, 2.5, '#24282a'); box(fine, deep - .08, deep - .06, e0 + 2.75, e0 + 5.25, 1.02, 2.38, '#7fa3b8'); box(b, deep - 1.9, deep - 1.2, e1 - 2.6, e1 - .5, 0, 1.05, '#8a6238')
    const glow = new THREE.MeshBasicMaterial({ color: '#fff1d2' }), lamps: THREE.BufferGeometry[] = []; for (const m of [9.6, 11.8]) for (let i = 0; i < 3; i++) { const p = s.at(m, e0 + 1.4 + i * 2.8); lamps.push(new THREE.BoxGeometry(.16, .03, 1.8).rotateY(s.yaw).translate(p[0], y0 + 4.58, p[1])) } group.add(new THREE.Mesh(mergeGeometries(lamps), glow))
    frame(8, e0, e1, 0, 5.2, (e1 - e0) / 8, [2.3, 3.7, 5.15], FRAME, ''); for (let i = 0; i < 8; i++) if (i % 4) door(8, e0 + (e1 - e0) * (i + .5) / 8, FRAME)
    const p = s.at(8.02, (e0 + e1) / 2), pane = new THREE.Mesh(new THREE.BoxGeometry(.02, 5.2, e1 - e0).rotateY(s.yaw).translate(p[0], y0 + 2.6, p[1]), new THREE.MeshStandardMaterial({ color: '#b9ced2', transparent: true, opacity: .2, roughness: .08, depthWrite: false })); group.add(pane)
    box(b, 8, deep, e0, e1, 4.7, TOP, DARK) }
  // 남쪽 안쪽의 둘째 문: 내려온 천장 밑
  frame(19.3, -10.2, -3.4, 0, 3.75, 1.7, [2.35, 3.7], FRAME, 'glass#6f868a'); for (const d of [-8.4, -7.5, -6.4, -5.5]) door(19.26, d, FRAME)
  // 짙은 처마: 나무 천장과 그 밑 물결치는 살
  box(b, 1.9, 8, c0, c1, 5.72, 6.42, '#4b4a4b'); box(b, 2, 7.98, c0 + .08, c1 - .08, 5.66, 5.72, '#7d5443'); for (let m = 2.6; m < 7.9; m += .62) box(fine, m - .008, m + .008, c0 + .1, c1 - .1, 5.645, 5.67, '#5d3b2e')
  { const n = 26, d0 = e0 + .5, d1 = e1 + .7; for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n, drop = .42 + Math.sin(i * .55) * .2; box(b, 3.4, 7.8, d - .035, d + .035, 5.67 - drop, 5.68, i % 2 ? '#4d4543' : '#57504d') } }
  // 짙은 화강석 기둥 둘. 판 이음과 작은 벽등, 이름판
  for (const d of [-26.6, -10.7]) { box(b, 5.8, 7, d - .62, d + .62, -.3, TOP, STONE); for (let h = .9; h < 7.6; h += .95) box(fine, 5.79, 7.01, d - .63, d + .63, h - .01, h + .01, '#5f6365'); box(fine, 5.72, 5.8, d - .07, d + .07, 3, 3.35, '#c9cccb'); solids.push({ ring: [s.at(5.8, d - .62), s.at(7, d - .62), s.at(7, d + .62), s.at(5.8, d + .62)], top: y0 + TOP }) } box(fine, 5.76, 5.8, -10.95, -10.45, 1.5, 1.85, '#c9a548')
  // 내민 천장의 긴 이음줄과 매입등. 안쪽 남북은 비스듬히 내려온다
  for (let d = -W + 1.4; d < -1; d += 1.15) { box(fine, 1.5, 9, d - .012, d + .012, 7.655, 7.67, '#8f8571') } for (const m of [3.2, 5]) for (let i = 0; i < 9; i++) { const d = -W + 3.2 + i * 3.8; if (d < c0 - .5 || d > c1 + .5 || m < 1.9) box(fine, m - .12, m + .12, d - .12, d + .12, 7.63, 7.66, '#f1ead6') }
  { const a = 9, c = 19.9, h = 7.33, l = 3.36, mid = (a + c) / 2, long = Math.hypot(c - a, h - l), tilt = -Math.atan2(h - l, c - a); for (const [d0, d1] of [[-10.1, -.9], [-W + .9, -32.5]]) { const p = s.at(mid, (d0 + d1) / 2); b.add(new THREE.BoxGeometry(long, .06, d1 - d0).rotateZ(tilt).rotateY(s.yaw).translate(p[0], G + (h + l) / 2, p[1]), '#c2b69f'); for (let d = d0 + .8; d < d1; d += 1.15) { const q = s.at(mid, d); fine.add(new THREE.BoxGeometry(long, .02, .024).rotateZ(tilt).rotateY(s.yaw).translate(q[0], G + (h + l) / 2 - .035, q[1]), '#8f8571') } } }
  close()
}
