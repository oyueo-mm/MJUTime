import * as THREE from 'three'
import type { Point } from '../campus'
import type { Builder } from '../builder'
import type { Kit, Yard } from '../yards'
import { inRing } from '../geo'
import { curb } from './curb'
import { line, WHITE, type Line } from './draw'
import { nearby } from './near'
import { bridge2 } from './portico'
import { side, type Side } from './side'
import { boxed } from './topiary'

/**
 * 건물 들머리와 그 둘레에 놓인 것. 2025년 거리뷰를 같은 자리에서 견줘 자리를 잡고, 큰 윤곽은 항공사진으로 맞췄다.
 * 제3공학관 앞, 학생회관과 복지관 사이 나무 마당, 산학협력관 앞, 제2공학관 울타리, 명현관 자전거 지붕, 학군단 옆 계단
 */
const near = (k: Kit, at: Point, up = 1) => nearby({ add: (o: THREE.Object3D) => { k.out.push(o) } } as unknown as THREE.Group, at, k.y(...at) + up, 220)

/** 바닥에 그린 휠체어 표시. up은 그림의 위쪽, 높이 h */
export function chair([x, z]: Point, up: Point, h = 1.5, tone = WHITE): Line[] {
  const p = (a: number, b: number): Point => [x + (-up[1] * a + up[0] * b) * h, z + (up[0] * a + up[1] * b) * h], w = h * .085
  return [line([p(-.1, .36), p(-.1, .37)], h * .19, tone), line([p(-.1, .24), p(-.08, -.06), p(.16, -.06), p(.26, -.36), p(.36, -.34)], w, tone), line([p(-.09, .12), p(.14, .12)], w, tone), line(Array.from({ length: 13 }, (_, i) => { const t = (100 + i * 20.5) * Math.PI / 180; return p(-.04 + Math.cos(t) * .26, -.2 + Math.sin(t) * .26) }), w, tone)]
}
/** 세로 살이 촘촘한 울타리. 살은 가까이서만 보인다 */
function pickets(k: Kit, path: Point[], h: number, tone: string, gap = .15) {
  const { fine, close } = near(k, path[path.length >> 1])
  for (let i = 1; i < path.length; i++) {
    const [a, c] = [path[i - 1], path[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), n = Math.max(1, Math.round(d / 2)), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
    for (let s = 0; s < n; s++) { const p = at(s / n), q = at((s + 1) / n), yp = k.y(...p), yq = k.y(...q), l = Math.hypot(d / n, yq - yp), m = at((s + .5) / n); k.b.box(.07, h, .07, p[0], yp + h / 2, p[1], tone, yaw); for (const o of [.14, h - .06]) k.b.add(new THREE.BoxGeometry(l, .05, .05).rotateZ(Math.atan2(yq - yp, d / n)).rotateY(yaw).translate(m[0], (yp + yq) / 2 + o, m[1]), tone); k.solid(m[0], m[1], d / n, .08, yaw, Math.max(yp, yq) + h, Math.min(yp, yq) - .5)
      for (let g = gap; g < d / n - .05; g += gap) { const f = g / (d / n), r = at((s + f) / n); fine.box(.025, h - .2, .025, r[0], yp + (yq - yp) * f + h / 2 + .04, r[1], tone, yaw) } }
  }
  close()
}
/** 흰 화분에 심은 뾰족한 상록수 */
function pot(k: Kit, b: Builder, [x, z]: Point, r = .24, tall = 1.1, tone = '#e9e8e2') { const y = k.y(x, z); b.add(new THREE.CylinderGeometry(r, r * .78, .5, 14).translate(x, y + .25, z), tone); b.add(new THREE.CylinderGeometry(r * .86, r * .86, .03, 14).translate(x, y + .5, z), '#5d4b3a'); b.add(new THREE.ConeGeometry(r * 1.05, tall, 9).translate(x, y + .52 + tall / 2, z), '#3f5f35'); b.add(new THREE.ConeGeometry(r * .8, tall * .8, 7).rotateY(.4).translate(x, y + .74 + tall / 2, z), '#4c6f3e'); k.solid(x, z, r * 2, r * 2, 0, y + 1.2, y - .5) }
/** 파란 주차 안내 기둥 */
const parkingSign = (k: Kit, [x, z]: Point, yaw: number) => { k.box(x, z, .06, 2, .06, '#9aa1a3', yaw, 0, true); k.box(x, z, .42, .8, .06, '#2457b8', yaw, 1.15); k.sign('P', x + Math.sin(yaw) * .04, z + Math.cos(yaw) * .04, 1.74, .3, yaw) }

/** 납작한 등이 둘 달린 기둥 */
function lamp(k: Kit, [x, z]: Point, yaw: number, h = 3.9) { const y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw); k.b.add(new THREE.CylinderGeometry(.06, .09, h, 8).translate(x, y + h / 2, z), '#5f666a'); k.b.box(1.5, .07, .07, x, y + h - .1, z, '#5f666a', yaw); for (const o of [-.62, .62]) { k.b.box(.62, .13, .34, x + c * o, y + h - .04, z - s * o, '#6d7478', yaw); k.lens(new THREE.BoxGeometry(.5, .03, .24), x + c * o, y + h - .115, z - s * o, yaw) } k.b.box(.22, .34, .24, x + .12, y + 3, z + .1, '#e4e6e5', .6); k.solid(x, z, .2, .2, 0, y + h, y - 1); k.lights.push([x, z]) }
/** 갈라진 돌을 맞춰 깐 바닥의 줄눈. 조각은 약 .6m */
function cracks(ring: Point[], size = .62): Line[] {
  const x0 = Math.min(...ring.map(p => p[0])), z0 = Math.min(...ring.map(p => p[1])), nx = Math.ceil((Math.max(...ring.map(p => p[0])) - x0) / size), nz = Math.ceil((Math.max(...ring.map(p => p[1])) - z0) / size), out: Line[] = [], jog = (i: number, j: number, s: number) => (Math.abs(Math.sin(i * 127.1 + j * 311.7 + s) * 43758.5) % 1 - .5) * size * .7
  const at = (i: number, j: number): Point => [x0 + (i + (j % 2) * .5) * size + jog(i, j, 0), z0 + j * size + jog(i, j, 9)], put = (a: Point, c: Point) => { if (inRing(...a, ring) && inRing(...c, ring)) out.push(line([a, c], .045, '#a3967c')) }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const p = at(i, j); if (Math.sin(i * 3.1 + j * 5.7) > -.6) put(p, at(i + 1, j)); put(p, at(i + ((i + j) % 2 && j % 2 ? 1 : 0), j + 1)) }
  return out
}
const FLAGS: Point[] = [[.8, -184.7], [-1, -181.2], [-2.6, -178], [-.9, -175.4], [3, -178.2], [21.4, -189.4], [25.8, -192.4], [19.6, -195.4], [16.6, -194.4], [9.6, -190.4]]

/* 제3공학관 ------------------------------------------------ */
/** 앞채 벽을 따라 남쪽으로 m, 벽에서 주차장 쪽으로 o */
export const HALL3 = (() => { const a: Point = [-367.3, 232.1], u: Point = [-.4001, .9165], n: Point = [.9165, .4001]; return (m: number, o: number): Point => [a[0] + u[0] * m + n[0] * o, a[1] + u[1] * m + n[1] * o] })()
const rect = (m0: number, m1: number, o0: number, o1: number) => [HALL3(m0, o0), HALL3(m1, o0), HALL3(m1, o1), HALL3(m0, o1)], loop = (r: Point[]) => [...r, r[0]]
/** 문 앞을 가르는 화단 둘: 가운데로 차가 들어온다 */
const BEDS3 = [[18.5, 20.3], [24.1, 25.9]] as const
/** 현관의 세 칸(m). 가운데가 넓은 유리문 */
export const BAYS3 = [16.4, 19.2, 25, 28] as const
/** 현관 안쪽 유리와 기둥, 이름, 둘레 물건 */
export function door3(b: Builder, s: Side) {
  const deep = 2.2, [m0, m1, m2, m3] = BAYS3, white = '#d9dbd9', pane = '#50656c'
  s.box(b, m0, m3, 2.93, 3, 0, deep, '#eceeec'); for (const m of [m1, m2]) s.box(b, m - .22, m + .22, 0, 2.95, .02, .46, white)
  // 가운데: 움푹한 유리문 넷과 옆 유리
  s.window(b, (m1 + m2) / 2, .05, m2 - m1 - .3, 2.8, { split: [.16, .33, .5, .67, .84], rows: [.78], frame: '#8f999b', glass: pane, k: deep - .1 }); for (const m of [21.6, 22.6]) s.box(b, m - .02, m + .02, .9, 1.5, deep - .32, deep - .26, '#d6dadb')
  // 북쪽 칸: 옆 유리. 남쪽 칸: 카페 시트가 붙은 유리와 탁자
  s.window(b, (m0 + m1) / 2, .05, m1 - m0 - .4, 2.8, { split: [.5], rows: [.78], frame: '#8f999b', glass: pane, k: deep - .1 })
  s.window(b, (m2 + m3) / 2, .75, m3 - m2 - .5, 2.1, { split: [.5], frame: '#8f999b', glass: '#7d8e90', k: deep - .1 }); s.box(b, m2 + .5, m3 - .5, 1.5, 2.6, deep - .24, deep - .2, '#e8e7e0'); s.box(b, m2 + 1.1, m2 + 1.7, 1.85, 2.4, deep - .27, deep - .23, '#4f4038')
  for (const m of [25.9, 27.1]) { s.box(b, m - .4, m + .4, .7, .74, 1.0, 1.7, '#8a5a3e'); s.box(b, m - .03, m + .03, 0, .7, 1.32, 1.38, '#2e3133'); for (const o of [-.62, .62]) { s.box(b, m + o - .2, m + o + .2, .42, .46, 1.1, 1.55, '#7a3d30'); s.box(b, m + o - .02, m + o + .02, 0, .42, 1.3, 1.34, '#2e3133') } }
  for (let m = m2 + .4; m < m3 - .1; m += .42) s.box(b, m, m + .03, .1, .95, .1, .13, '#5b6366'); s.box(b, m2 + .3, m3 - .1, .95, .99, .09, .14, '#5b6366')
}
function yard3(k: Kit) {
  const f = side(HALL3(0, 0), HALL3(43, 0), HALL3(20, -5)), face = Math.atan2(-f.n[0], -f.n[1])
  for (const [m0, m1] of BEDS3) { curb(k, loop(rect(m0, m1, 3.5, 8.6)), []); const m = (m0 + m1) / 2; boxed(k, [{ line: [HALL3(m, 3.75), HALL3(m, 8.35)], w: 1.35, h: .9 }]) }
  lamp(k, HALL3(18.3, 5.6), f.yaw)
  for (const t of [0, Math.PI]) parkingSign(k, HALL3(18.2, 8.2), face + t); { const p = HALL3(15.7, .5); k.box(...p, .5, 1.5, .1, '#2f62b5', face, 0, true); k.sign('P', p[0] + Math.sin(face) * .06, p[1] + Math.cos(face) * .06, 1.2, .3, face) }
  for (const m of [31.4, 32.4]) { const [x, z] = HALL3(m, .5), y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.1, .12, .5, 10).translate(x, y + .25, z), '#7f8789'); k.b.add(new THREE.SphereGeometry(.14, 10, 7).translate(x, y + .56, z), '#8f9799') }
}

/* 학생회관과 복지관 사이 ----------------------------------- */
/** 앞길 쪽 비탈을 받친 돌담의 두 끝 */
export const BANK: [Point, Point] = [[9.2, -165], [31.1, -177.3]]
const FLOOR_AT: Point = [24, -186.6], DECK: Point[] = [[-.9, -175.6], [3, -178.2], [21.4, -189.4], [30, -180.4], [29.5, -179.8], [8.3, -167.8], [5.4, -166.4], [4.9, -166.9]], STAGE: Point[] = [[9.5, -165.4], [30.7, -177.3], [29.5, -179.8], [8.3, -167.8]]
/** 나무 마당의 높이 */
export const deckTop = (y: (x: number, z: number) => number) => y(...FLOOR_AT) + .24
/** 복지관 마당 쪽 벽: 북서쪽 끝에서 m, 마당 쪽으로 o */
const WELFARE = (m: number, o: number): Point => [-18.2 + .5526 * m + .8334 * o, -201.6 + .8334 * m - .5526 * o]
function between(k: Kit) {
  const top = deckTop(k.y); k.platform(DECK, top, 'timber', '#43352c', 1.4); k.platform(STAGE, top + .42, 'timber', '#5a3b30', 1.8)
  // 어두운 나무 턱
  const kerb = (a: Point, c: Point, h: number) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]); k.b.box(d + .1, .16, .16, (a[0] + c[0]) / 2, h - .05, (a[1] + c[1]) / 2, '#3b2f28', -Math.atan2(c[1] - a[1], c[0] - a[0])) }
  for (let i = 1; i < 4; i++) kerb(DECK[i - 1], DECK[i], top + .01); kerb([29.5, -179.8], [30.7, -177.3], top + .43); kerb([29.5, -179.8], [8.3, -167.8], top + .43)
  // 쇠그물 탁자와 의자 넷씩
  const { fine, close } = near(k, [16, -179]), iron = '#34383b'
  for (const [x, z, t] of [[27, -182.2, .3], [23.4, -184.6, .8], [22.4, -180.4, .5], [18.6, -183.4, .9], [16.8, -178, .7], [12.6, -181.4, .1], [8.2, -178.6, .6], [10.4, -174.4, .9], [2.6, -176.3, .3]]) {
    k.b.box(.82, .035, .82, x, top + .73, z, iron, t); fine.box(.07, .7, .07, x, top + .36, z, iron, t); fine.box(.62, .03, .62, x, top + .03, z, iron, t); k.solid(x, z, .8, .8, t, top + .75, top)
    for (let i = 0; i < 4; i++) { const a = t + i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), px = x + s * .86, pz = z + c * .86; fine.box(.44, .03, .42, px, top + .44, pz, '#3f4447', a); for (const h of [.58, .72, .86]) fine.box(.44, .06, .025, px + s * .22, top + h, pz + c * .22, '#4b5154', a); for (const e of [-.19, .19]) for (const q of [-.18, .2]) fine.box(.025, q > 0 ? .9 : .44, .025, px + c * e + s * q, top + (q > 0 ? .45 : .22), pz - s * e + c * q, iron, a) } }
  // 어귀의 쇠 휴지통, 돌길과 찻길 사이 말뚝
  { const [x, z] = [31.7, -180.9], y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.34, .3, .78, 16).translate(x, y + .42, z), '#555b5d'); k.b.add(new THREE.CylinderGeometry(.37, .37, .07, 16).translate(x, y + .84, z), '#3a3f41'); k.b.add(new THREE.CylinderGeometry(.27, .27, .02, 16).translate(x, y + .88, z), '#1c1f20'); k.solid(x, z, .7, .7, 0, y + .85, y - .5) }
  k.bollards([[-.4, -185.1], [-1.8, -183.7]], 1.9, '#7a6b5e'); k.bollards([[23.4, -189.9], [25, -191.6]], 1.7, '#a98f6f')
  // 복지관 문: 돌 단과 경사면, 왼쪽 앉는 돌, 유리 차양, 세운 배너
  { const w = side(WELFARE(0, 0), WELFARE(40, 0), WELFARE(10, -5), k.y(...WELFARE(26.4, 3.2))), face = Math.atan2(-w.n[0], -w.n[1]), light = '#c9c7c0'
    k.platform([WELFARE(24.4, -.1), WELFARE(29, -.1), WELFARE(29, 2.4), WELFARE(24.4, 2.4)], w.y0 + .26, 'granite', light, 1.2); k.lean(WELFARE(29, 1.75), WELFARE(31.1, 1.75), 1.3, w.y0 + .26, w.y0 + .04, '#d2cfc6')
    w.box(k.b, 29.1, 31.6, -.4, .5, -1.05, -.05, light); { const [x, z] = w.at(30.35, -.55); k.solid(x, z, 2.5, 1, w.yaw, w.y0 + .5, w.y0 - 1) }
    const { fine, close: shut } = near(k, WELFARE(26.6, 1), 2), steel = '#c5cbcb'; for (const m of [24.9, 25.9, 26.9, 27.9, 28.4]) { w.prism(fine, [[m, 3.12], [m + .05, 3.12], [m + .05, 3.2], [m, 3.2]], -1.75, 0, steel) } for (const q of [-1.7, -.9]) w.box(fine, 24.7, 28.6, 3.2, 3.26, q - .03, q + .03, steel); w.box(k.b, 24.6, 28.7, 3.27, 3.3, -1.85, -.02, 'glass#a9c4c1'); w.box(k.b, 24.6, 28.7, 3.16, 3.28, -1.88, -1.8, '#8f9794')
    for (const m of [25, 28.3]) { const [x, z] = w.at(m, -.8), up = .85, out = 1.5; fine.add(new THREE.CylinderGeometry(.022, .022, Math.hypot(up, out), 8).rotateX(-Math.atan2(out, up)).rotateY(Math.atan2(-w.n[0], -w.n[1])).translate(x, w.y0 + 3.3 + up / 2, z), steel) }
    { const [x, z] = w.at(24.9, -.75); k.banner('stand', x, z, .56, 1.72, 2.12, face - .5, { base: w.y0, to: false, bow: .025 }); k.b.box(.03, 1.75, .02, x - Math.sin(face - .5) * .05, w.y0 + 1.25, z - Math.cos(face - .5) * .05, '#8a9092', face - .5); k.b.box(.6, .08, .34, x, w.y0 + .36, z, '#2c2f31', face - .5) } w.box(k.b, 28.35, 28.5, .32, 1.6, -.5, -.35, '#2f9a8b'); shut() }
  close()
}

/* 산학협력관 ----------------------------------------------- */
const BAY = (i: number, o = 0): Point => [80.6 + i * 2.05 + o * .747, 91.4 + i * 2.3 - o * .665]
function coopFront(k: Kit) {
  const tilt = -Math.atan2(2.3, 2.05), { fine, close } = near(k, BAY(3))
  // 칸마다 검고 흰 바퀴 막이 둘
  for (let i = 0; i < 6; i++) for (const o of [.27, .73]) { const [x, z] = BAY(i + o, -.55), y = k.y(x, z); for (let j = 0; j < 4; j++) fine.box(.15, .12, .16, x + (j - 1.5) * .15 * Math.cos(tilt), y + .06, z - (j - 1.5) * .15 * Math.sin(tilt), j % 2 ? '#e9e9e4' : '#2a2c2e', tilt) }
  // 전기차 충전기 셋: 흰 기둥, 회색 머리, 늘어진 줄
  for (const [i, tone] of [[3.35, '#9fb3c4'], [3.95, '#d9dcdc'], [5.1, '#6d757a']] as const) { const p = BAY(i, .7), [x, z] = p, y = k.y(x, z), c = Math.sin(tilt - .1), s = Math.cos(tilt - .1); k.box(x, z, .24, 1.15, .2, '#eceeed', tilt, 0, true); k.box(x, z, .4, .52, .28, tone, tilt, 1.05); fine.box(.26, .2, .02, x + c * .15, y + 1.38, z + s * .15, '#20313c', tilt); for (let j = 0; j < 7; j++) { const t = j / 6 * Math.PI; fine.box(.12, .05, .05, x + c * .2 + Math.cos(tilt) * Math.cos(t) * .28, y + .62 - Math.sin(t) * .45, z + s * .2 - Math.sin(tilt) * Math.cos(t) * .28, '#1f2224', tilt) } }
  { const [x, z] = BAY(1.1, .8); parkingSign(k, [x, z], tilt + Math.PI) } { const [x, z] = BAY(1.1, .78); parkingSign(k, [x, z], tilt) }
  // 문 양옆 화분과 긴 꽃 상자
  const s = side([81.3, 85.3], [88.2, 80.6], [84, 72]), p = side([90.4, 84.6], [97, 96.2], [101, 86]); for (const m of [.7, 3.1, 6, 7.6]) pot(k, fine, s.at(m, -.75), m > 5 ? .3 : .24, m > 5 ? 1.3 : 1); for (const m of [1.1, 3.5]) pot(k, fine, p.at(m, -.7))
  for (const [m0, m1] of [[7.4, 9.4], [9.7, 11.7]]) { const m = (m0 + m1) / 2, [x, z] = p.at(m, -.4); k.box(x, z, m1 - m0, .42, .42, '#c4c7c5', p.yaw, 0, true); for (let j = 0; j < 4; j++) { const [a, c] = p.at(m0 + .3 + j * .47, -.4); k.grow(a, k.y(x, z) + .36, c, 4, .32) } }
  { const [x, z] = p.at(5.2, -.55); k.box(x, z, 1.1, .85, .42, '#b9bdbb', p.yaw, 0, true); k.box(x, z, .9, .22, .02, '#e8c93c', p.yaw, .86) }
  close()
}

/* 명현관 앞 자전거 지붕 ------------------------------------- */
/** 앞으로 숙인 청록 지붕 둘과 가로대, 자전거 몇 대 */
function racks(k: Kit) {
  const f = side([-451.4, -208.8], [-446.6, -194.2], [-460, -200]), { fine, close } = near(k, [-449, -201.5]), steel = '#b9b4a4'
  for (const [m0, m1] of [[0, 7.4], [7.9, 15.3]]) {
    for (let m = m0 + .2, i = 0; i < 3; i++, m += (m1 - m0 - .4) / 2) { const [x, z] = f.at(m, .9), y = k.y(x, z); k.b.box(.13, 2.35, .13, x, y + 1.17, z, steel, f.yaw); k.solid(x, z, .2, .2, 0, y + 2.4, y - 1) }
    const y = k.y(...f.at((m0 + m1) / 2, 0)), w = side(f.at(0), f.at(f.long), [-460, -200], y), P = (j: number): [number, number] => { const t = j / 6; return [1.35 - 2.5 * t, 2.42 + Math.sin(t * Math.PI * .8) * .34 - t * .12] }
    for (let j = 0; j < 6; j++) { const [k0, h0] = P(j), [k1, h1] = P(j + 1), [x, z] = w.at((m0 + m1) / 2, (k0 + k1) / 2), way = Math.sin(w.yaw) * w.n[0] + Math.cos(w.yaw) * w.n[1]; k.b.add(new THREE.BoxGeometry(m1 - m0, .04, Math.hypot(k1 - k0, h1 - h0) + .02).rotateX(Math.atan2(h0 - h1, way * (k1 - k0))).rotateY(w.yaw).translate(x, y + (h0 + h1) / 2, z), '#5fa79f') }
    for (let m = m0; m <= m1 + .01; m += (m1 - m0) / 6) for (let j = 0; j < 6; j++) { const [k0, h0] = P(j), [k1, h1] = P(j + 1); w.prism(fine, [[m - .03, 0], [m + .03, 0], [m + .03, .05], [m - .03, .05]].map(([a, b]): Point => [a, (h0 + h1) / 2 + b]), Math.min(k0, k1), Math.max(k0, k1), '#dfe3df') }
    w.box(k.b, m0, m1, 2.5, 2.6, .85, .95, steel); for (const h of [.5, .85]) w.box(fine, m0 + .2, m1 - .2, h, h + .05, .2, .25, '#33393a'); for (let m = m0 + .2; m < m1; m += 1.4) w.box(fine, m - .03, m + .03, 0, .9, .2, .26, '#33393a')
  }
  for (const [m, tone] of [[1.6, '#2b3a55'], [2.5, '#8a2f2c'], [5.2, '#2a2c2e'], [9.4, '#4a5a4f'], [11, '#2458a8'], [13.6, '#2a2c2e']] as const) { const [x, z] = f.at(m, -.15), y = k.y(x, z), t = f.yaw + Math.PI / 2 + Math.sin(m * 5) * .16, c = Math.cos(t), s = Math.sin(t)
    for (const e of [-.52, .52]) { fine.add(new THREE.TorusGeometry(.31, .022, 5, 18).rotateY(t).translate(x + c * e, y + .33, z - s * e), '#1f2123') } fine.box(.62, .045, .045, x, y + .72, z, tone, t); fine.add(new THREE.BoxGeometry(.62, .045, .045).rotateZ(.75).rotateY(t).translate(x + c * .12, y + .5, z - s * .12), tone); fine.add(new THREE.BoxGeometry(.5, .04, .04).rotateZ(-.9).rotateY(t).translate(x - c * .32, y + .52, z + s * .32), tone); fine.box(.24, .05, .12, x - c * .22, y + .94, z + s * .22, '#222527', t); fine.box(.04, .04, .5, x + c * .4, y + .98, z - s * .4, '#8d9598', t) }
  // 마당 어귀의 네모난 환기 상자와 노란 관, 고깔
  { const [x, z] = [-440.6, -207], y = k.y(x, z); k.box(x, z, 1.7, .12, 1.5, '#b9bcb8', .36); k.box(x, z, 1.15, .75, 1, '#c3c8c9', .36, .1, true); for (let i = 0; i < 5; i++) fine.box(1.2, .03, 1.05, x, y + .2 + i * .13, z, '#8d9496', .36) }
  close()
}

/* 학군단 옆 계단 --------------------------------------------- */
/** 큰길에서 학군단 주차장으로 오르는 계단. works.ts의 STAIRS가 놓는다 */
export const ROTC = { from: [376, -104.8] as Point, to: [381, -96.4] as Point, w: 2.6 }

const D = [-.822, .57] as Point
export const porch: Partial<Yard> = {
  floors: [
    { ring: [HALL3(13, -.4), HALL3(43, -.4), HALL3(43, 2.4), HALL3(30.5, 3.5), HALL3(13, 3.5)], look: 'blush' }, { ring: rect(16.2, 28.2, -2.4, .4), look: 'blush' }, { ring: rect(20.3, 24.1, 3.5, 9), look: 'asphalt' },
    { ring: FLAGS, look: 'flag' }, { ring: [[-358.6, -183], [-347.8, -182.4], [-347.4, -180.8], [-350.4, -180], [-358, -180.9]], look: 'brick' },
  ],
  lines: [
    ...cracks(FLAGS),
    // 제3공학관 앞 마름모 무늬, 푸른 장애인 칸
    ...[17.6, 20.8, 23.8, 26.9].map(m => line(loop([HALL3(m - .8, 1.9), HALL3(m, 1.1), HALL3(m + .8, 1.9), HALL3(m, 2.7)]), .22, '#a5664f')), line([HALL3(16.7, 4), HALL3(16.7, 8.4)], 2.7, '#4a8fc6'), ...[4.6, 5.6, 6.6, 7.6].map(o => line([HALL3(15.4, o + .5), HALL3(16.1, o)], .13)), line(loop(rect(15.3, 18, 3.9, 8.5)), .12), line([HALL3(16.2, 3.9), HALL3(16.2, 8.5)], .12), ...chair(HALL3(17.1, 6.3), [-.9165, -.4001], 1.5),
    // 산학협력관 앞 칸의 표시: 휠체어 둘, 빗금, EV
    ...[.5, 2.5].flatMap(i => chair(BAY(i, -2.5), D, 2.1)), ...[0, 1, 2, 3, 4].map(j => line([BAY(1.1, -.9 - j * .72), BAY(1.9, -1.4 - j * .72)], .16)),
  ],
  words: [3.5, 4.5].map((i): Yard['words'][number] => [...BAY(i, -3), -D[0], -D[1], 'EV', 1.15, WHITE, 1.5]),
  build: k => {
    yard3(k); bridge2(k); between(k); coopFront(k); racks(k)
    for (const path of [[[-35.6, -10], [-21.6, 13.4], [-19, 12]]] as Point[][]) pickets(k, path, 1.35, '#a9b0b3')
    // 2공학관 문 앞 길 어귀의 돌기둥과 등
    k.box(-23.7, 22.3, .5, .55, .5, '#a5a49c', .56, 0, true); lamp(k, [-25.2, 15], 1.0, 4.6); lamp(k, [-21.7, 20.9], 1.0, 4.6)
    // 제3생활관 3동 다리 어귀: 네모나게 깎은 울타리와 등, 쇠기둥 문
    for (const [p, q] of [[[-359, -183.7], [-348.2, -183.1]], [[-343, -184.6], [-335.6, -182.7]]] as [Point, Point][]) boxed(k, [{ line: [p, q], w: 1.2, h: 1.6 }])
    lamp(k, [-347.6, -182.4], .2); for (const [x, z] of [[-344, -182.4], [-347.2, -183.2]]) k.box(x, z, .1, 1.3, .1, '#8d9597', 0, 0, true); for (const h of [.35, .7, 1.05]) k.box(-342.9, -182.1, 1.5, .05, .05, '#aab1b2', .75, h)
    // 학군단 옆 계단 양옆 담: 동쪽은 블록, 서쪽은 얼룩진 콘크리트
    { const { from: a, to: c, w } = ROTC, d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [-(c[1] - a[1]) / d, (c[0] - a[0]) / d], top = k.y(382.4, -95) + .25; for (const s of [-1, 1]) { const o = s * (w / 2 + .3); k.wall([[a[0] + n[0] * o, a[1] + n[1] * o], [c[0] + n[0] * o, c[1] + n[1] * o]], 1, s > 0 ? '#a59b8c' : '#8d8473', { top: top + (s > 0 ? .5 : 0), thick: .4 }) } }
  },
}

