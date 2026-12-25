import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit } from '../yards'
import type { Tools } from './buildings'
import { nearby } from './near'
import { side, type Side } from './side'

/**
 * 지붕이 있는 현관. 모양은 2022년 학교 소개 영상, 자리는 항공사진과 2025년 거리뷰에서 잰 값
 * 제2공학관 동쪽 다리와 현관, 제4공학관 앞문, 생활관 탑과 복지동의 문
 */
const steel = '#8d9297', soffit = '#5c6165', pole = '#7e868b'

/** 여닫이 유리문 한 쌍: 틀, 가운데 손잡이, 아래 막대. k는 유리 앞면 */
export function leaves(t: Tools, s: Side, m: number, h: number, wide: number, tall: number, k: number, frame: string, glass = '#55686d') {
  const { b } = t; s.window(b, m, h, wide, tall, { split: [.5], frame, glass, edge: .06, k }); s.box(b, m - wide / 2, m + wide / 2, h, h + .16, k - .1, k, frame)
  for (const e of [-.14, .14]) s.box(b, m + e - .02, m + e + .02, h + .75, h + 1.45, k - .17, k - .12, '#d5d9da')
}

/* 제2공학관 동쪽 ---------------------------------------------- */
const E2 = side([9.7, 24.3], [-32.3, -41.3], [-18.8, -3.6]), PATH2 = E2.at(17.4, -26.4)
/** 다리 바닥. m은 동쪽 벽을 따라, k는 벽에서 바깥으로(음수) */
const DECK2: Point[] = [E2.at(14.3, -7.3), E2.at(18.2, -7.3), E2.at(18.2, -16.6), E2.at(20, -16.6), E2.at(20, -26), E2.at(14.3, -26)]
/** 유리 통로와 문, 기둥 둘이 받치는 긴 쇠 지붕. s는 건물의 동쪽 벽 */
export function east2(t: Tools, s: Side) {
  const { b, no, solids } = t, G = s.y0, F = t.foot(PATH2) + .05 - G, dark = '#3f464a'
  for (let m = 1.6; m < 13.4; m += 1.55) for (const h of [2.75, 6.15]) s.window(b, m, h, .72, 1.5, { split: [.5], frame: '#3f474c', glass: '#6b7c82', edge: .05, shade: true })
  s.box(b, 13.9, 18.2, F - 2, F + 3.3, -7.3, .1, '#8b9196'); s.box(b, 13.75, 18.2, F + 3.3, F + 3.55, -7.4, .1, soffit)
  s.window(b, 16.1, F + .03, 3.9, 3.1, { split: [.17, .5, .83], rows: [.76], frame: dark, glass: '#4d5d62', k: -7.36 })
  for (const m of [15.45, 16.75]) leaves(t, s, m, F + .03, 1.24, 2.28, -7.42, dark)
  s.box(b, 15.1, 17.1, F + 2.48, F + 2.86, -7.62, -7.54, '#d9dcdc'); no(s.at(16.1, -7.64), G + F + 2.67, -s.n[0], -s.n[1], '#3b4146', .27, '에코바이오관')
  s.box(b, 13.8, 18.15, F + 2.98, F + 3.66, -16.4, -7, steel); s.box(b, 14, 18, F + 2.93, F + 2.99, -16.2, -7.2, soffit); for (let k = -16; k < -7.4; k += .42) s.box(b, 14, 18, F + 2.9, F + 2.94, k, k + .05, '#7b8084')
  for (const k of [-15.4, -11]) { const [x, z] = s.at(14.15, k); b.add(new THREE.CylinderGeometry(.13, .13, 3, 14).translate(x, G + F + 1.47, z), pole); solids.push({ ring: s.quad(14, 14.3, k - .15, k + .15), top: G + F + 3 }) }
  solids.push({ ring: s.quad(13.9, 18.2, -7.4, 0), top: G + F + 3.5 })
}
/** 산책로에서 현관까지 난간 달린 다리 */
export function bridge2(k: Kit) {
  const F = k.soil(...PATH2) + .05, floor = Math.min(...DECK2.map(p => k.soil(...p))), rails: Point[][] = [[E2.at(14.45, -10.9), E2.at(14.45, -25.8)], [E2.at(18.3, -14.3), E2.at(18.3, -16.75), E2.at(19.85, -16.75), E2.at(19.85, -25.8)]]
  k.platform(DECK2, F, 'slab', '#b4b3ab', F - floor + .8)
  { const s = E2, p = s.at(17.1, -16.6); k.b.box(5.6, .012, .07, p[0], F + .008, p[1], '#8b8a83', s.yaw) }
  const group = new THREE.Group(), c = E2.at(17, -18), { fine, close } = nearby(group, c, F + 1, 160), white = '#dfe2e2'
  for (const line of rails) for (let i = 1; i < line.length; i++) {
    const [a, q] = [line[i - 1], line[i]], d = Math.hypot(q[0] - a[0], q[1] - a[1]), yaw = -Math.atan2(q[1] - a[1], q[0] - a[0]), m: Point = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2], n = Math.max(1, Math.round(d / 2.4))
    for (const h of [.12, 1.12]) k.b.box(d, .055, .055, m[0], F + h, m[1], white, yaw); k.solid(...m, d, .1, yaw, F + 1.15, F - .5)
    for (let j = 0; j <= n; j++) k.b.box(.07, 1.15, .07, a[0] + (q[0] - a[0]) * j / n, F + .57, a[1] + (q[1] - a[1]) * j / n, white, yaw)
    for (let g = .14; g < d - .05; g += .14) fine.box(.03, 1, .03, a[0] + (q[0] - a[0]) * g / d, F + .62, a[1] + (q[1] - a[1]) * g / d, white, yaw)
  }
  close(); k.out.push(group)
}

/* 제4공학관 앞문 ------------------------------------------------ */
const S4 = side([-260.5, 281], [-301, 312], [-286, 289]), AT4 = 20.8
/** 주차장 쪽 긴 벽의 빨간 홈통 셋 가운데 옆에 있는 현관. s는 그 벽 */
export function front4(t: Tools, s: Side) {
  const { b, solids } = t, G = s.y0, F = t.foot(s.at(AT4, -5)) + .45 - G, m0 = 17.75, m1 = 23.85, frame = '#8c8672'
  s.box(b, 18.3, 23.3, F, F + 3.2, -.08, .1, '#e3e6e5'); s.box(b, 18.6, 23, F, F + 2.75, -.12, .02, '#39433f')
  s.window(b, 20.8, F + .05, 4.3, 2.65, { split: [.24, .5, .76], rows: [.8], frame, glass: '#5c6e6a', k: -.14 }); leaves(t, s, 20.8, F + .05, 2.2, 2.08, -.2, frame, '#4a5b57')
  s.box(b, 21.9, 22.75, F + 1.1, F + 2, -.23, -.2, '#e9ebe6'); s.box(b, 19, 19.7, F + 1.2, F + 1.85, -.23, -.2, '#e9ebe6')
  s.box(b, m0, m1, F + 3.15, F + 3.85, -3, 0, '#a9b3b7'); s.box(b, m0 - .05, m1 + .05, F + 3.72, F + 3.9, -3.05, 0, '#c3cacc'); s.box(b, m0 + .2, m1 - .2, F + 3.1, F + 3.16, -2.8, -.1, '#7f888b')
  for (const m of [m0 + .3, m1 - .3]) { s.box(b, m - .13, m + .13, F - .1, F + 3.15, -2.8, -2.54, '#aab4b9'); solids.push({ ring: s.quad(m - .13, m + .13, -2.8, -2.54), top: G + F + 3.1 }) }
  { const [x, z] = s.at(18.7, -1.6); b.add(new THREE.CylinderGeometry(.03, .03, .5, 6).translate(x, G + F + 4.1, z), pole); b.add(new THREE.SphereGeometry(.42, 14, 6, 0, Math.PI * 2, 0, .9).rotateX(.9).rotateY(s.yaw + .6).translate(x, G + F + 4.3, z), '#cfd2d0') }
}
/** 넓은 계단 셋, 왼쪽 비탈길과 난간, 오른쪽 안내판 */
export function porch4(k: Kit) {
  const s = S4, base = k.soil(...s.at(AT4, -5)), F = base + .45, out: Point = [-s.n[0], -s.n[1]], yaw = Math.atan2(out[0], out[1]), pale = '#bdbbb2'
  k.platform([s.at(17.5, .3), s.at(24, .3), s.at(24, -3.1), s.at(17.5, -3.1)], F, 'slab', pale, 1.4); k.tiers(...s.at(20.75, -4.15), 6.5, 3, .35, .15, yaw, pale, .02, base)
  const ramp = (x: number, z: number) => { const m = (x + 260.5) * s.u[0] + (z - 281) * s.u[1], f = Math.max(0, Math.min(1, (m - 24) / 6)); return F + (k.soil(...s.at(30, -2.2)) + .02 - F) * f }, R = s.quad(24, 30, -3, -1.5), low = k.soil(...s.at(30, -2.2)) + .02
  k.way(R, ramp); { const top = (p: Point): number[] => [p[0], ramp(...p), p[1]], foot = (p: Point): number[] => [p[0], base - .6, p[1]], face = (...q: number[][]) => [0, 1, 2, 0, 2, 3].flatMap(i => q[i]), pos: number[] = []; const [a, c, d, e] = R; pos.push(...face(top(a), top(c), top(d), top(e)), ...face(foot(a), foot(c), top(c), top(a)), ...face(foot(d), foot(e), top(e), top(d))); const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.out.push(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: pale, side: THREE.DoubleSide }))) }
  for (const o of [-3, -1.5]) for (let i = 0; i < 4; i++) { const p = s.at(24.1 + i * 1.5, o), q = s.at(25.6 + i * 1.5, o), yp = F + (low - F) * i / 4, yq = F + (low - F) * (i + 1) / 4, m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; for (const h of [.5, .95]) k.b.add(new THREE.BoxGeometry(1.5, .05, .05).rotateZ(Math.atan2(yq - yp, 1.5)).rotateY(s.yaw).translate(m[0], (yp + yq) / 2 + h, m[1]), '#a4adb1'); k.b.box(.05, .95, .05, p[0], yp + .47, p[1], '#a4adb1', s.yaw); if (i === 3) k.b.box(.05, .95, .05, q[0], yq + .47, q[1], '#a4adb1', s.yaw); k.solid(...m, 1.5, .08, s.yaw, Math.max(yp, yq) + 1, Math.min(yp, yq) - .5) }
  { const [x, z] = s.at(15.8, -1.7), y = k.y(x, z); k.b.box(.72, 2, .18, x, y + 1, z, '#e9edef', s.yaw); k.b.box(.6, 1.35, .2, x, y + .78, z, '#4aa3dc', s.yaw); k.solid(x, z, .72, .2, s.yaw, y + 2, y - 1) }
}
/** 마당에 깔 바닥 */
export const PAVE4: Point[] = [S4.at(14.5, -2.9), S4.at(31.5, -2.9), S4.at(31.5, -6.2), S4.at(14.5, -6.2)]

/* 생활관 ---------------------------------------------------- */
/** 4·5동 앞: 흰 기둥 뒤로 물러난 유리벽과 두 짝 문 둘. 5동은 거리뷰에 보이는 대로, 4동은 같은 탑이라 같게 */
export function lobby(t: Tools, s: Side) {
  const { b } = t, w = s.long - 9.2, c = s.long / 2, n = Math.round(w / 1.45), frame = '#5f5a52'
  s.window(b, c, .14, w, 3.1, { split: Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), rows: [.74], frame, glass: '#51636a', k: 2.3 }); for (const e of [-1.45, 1.45]) leaves(t, s, c + e, .14, 2, 2.25, 2.22, '#9a9c98', '#6a7d82')
  s.box(b, c - 3.4, c + 3.4, .1, .14, 1, 2.2, '#8d8a84')
}
/** 복지동 마당 쪽 문. 사진을 찾지 못해 앞벽 가운데쯤에 어림으로 둔다 */
export function hall35(t: Tools, s: Side, m: number) {
  const { b } = t, F = Math.max(.04, t.foot(s.at(m, -1)) - s.y0 + .03), frame = '#4a5355'
  s.box(b, m - 1.75, m + 1.75, F - .3, F + 2.95, -.1, .1, '#c9a990'); s.window(b, m, F, 3, 2.75, { split: [.17, .83], rows: [.82], frame, glass: '#5b7a80', k: -.12 }); leaves(t, s, m, F, 1.96, 2.2, -.18, frame, '#6b868a')
  s.box(b, m - 2, m + 2, F + 3, F + 3.18, -1.5, 0, '#dcd3c4'); s.box(b, m - 1.8, m + 1.8, F - .3, F + .01, -1.6, -.1, '#b3a596')
}
