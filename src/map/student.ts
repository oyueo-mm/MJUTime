import * as THREE from 'three'
import type { Point } from './campus'
import { leaves, mainCellar } from './entry'
import { northSide, PLAZA, slab, SUNKEN, SUNKEN_WALL, westSide as west } from './works'
import type { Kit, Yard } from './yards'

/** 학생회관 바닥. 앞마당(PLAZA)을 0으로 놓은 높이: 2층 바닥 6.53, 3층 바닥이자 서쪽 편의점 문 9.95 */
export const STUDENT_FLOOR = { second: 6.53, third: 9.95, lane: 7.95, yard: 7.5 }
/** 동쪽 벽 좌표: d는 벽에서 동쪽으로 */
const east = (m: number, d = 0): Point => [-255.5 + .0737 * m + .9973 * d, 254.3 + .9973 * m - .0737 * d]
const quad = (at: (m: number, d?: number) => Point, m0: number, m1: number, d0: number, d1: number): Point[] => [at(m0, d0), at(m1, d0), at(m1, d1), at(m0, d1)]
const YELLOW = '#d9a93c'

export const STUDENT_FLOORS: Yard['floors'] = [{ ring: [[-256, 246.4], [-285, 246.6], [-292.6, 246], [-296.6, 254], [-300, 258], [-300, 296], [-284, 296], [-284.6, 279], [-286.2, 256.4], [-256, 254]], look: 'asphalt' }]
export const STUDENT_LINES: NonNullable<Yard['lines']> = [
  { p: [[-291.8, 262], [-292, 270], [-291.6, 276.4]], w: .16, tone: YELLOW }, { p: [[-292.6, 280.2], [-293.2, 285], [-295.6, 289.4], [-300, 292]], w: .16, tone: YELLOW },
  { p: [[-298, 263], [-294.2, 263.4], [-294.2, 273.6], [-298, 273.6]], w: .14, tone: '#e8e8e2' }, ...[0, 1, 2, 3, 4].map(i => ({ p: [[-298, 265.6 + i * 1.7], [-294.4, 264.4 + i * 1.7]] as Point[], w: .12, tone: '#e8e8e2' })),
]

/** 학생회관 옆과 뒤. 거리뷰 여덟 자리에서 재고 층 높이(3.42m)로 크기를 맞췄다. 계단 칸수와 유리 통로 둥근 마디 수는 센 것, 벽 아래 지하 깊이는 어림 */
export function humanStudent(k: Kit) {
  const zero = k.y(...PLAZA) - .1, h = (v: number) => zero + v, { second, third, lane, yard } = STUDENT_FLOOR
  const steel = '#6b8592', grip = '#88a4b1', red = '#9a5140', white = '#eceeeb', dark = '#2b3134'
  const box = (at: typeof west, yaw: number, m: number, d: number, long: number, y0: number, y1: number, t: number, tone: string) => k.b.box(t, h(y1) - h(y0), long, at(m, d)[0], (h(y0) + h(y1)) / 2, at(m, d)[1], tone, yaw)
  const W = (m: number, d: number, long: number, y0: number, y1: number, t: number, tone: string) => box(west, .0737, m, d, long, y0, y1, t, tone), E = (m: number, d: number, long: number, y0: number, y1: number, t: number, tone: string) => box(east, .0737, m, d, long, y0, y1, t, tone)
  /** 난간: 기둥과 가로대. 양 끝 바닥 높이를 잇고, 지나가지 못하게 막는다 */
  const rail = (a: Point, c: Point, ya: number, yc: number, tone = steel, up = 1) => {
    const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 1.3)), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f], y = (f: number) => ya + (yc - ya) * f
    for (const v of up < .9 ? [.2, .42, up] : [.17, .35, .53, .71, up]) { const r = v === up ? .032 : .012; k.b.add(slab(a, c, r * 2, [ya + v - r, yc + v - r], [ya + v + r, yc + v + r]), v === up && tone === steel ? grip : tone) }
    for (let i = 0; i <= n; i++) { const p = at(i / n); k.b.box(.045, up, .045, p[0], y(i / n) + up / 2, p[1], tone, yaw) }
    for (let i = 0; i < n; i++) { const p = at((i + .5) / n), v = y((i + .5) / n); k.solid(p[0], p[1], d / n, .08, yaw, v + up, v - .25) }
  }

  // 동쪽: 하얀 1층, 큰 유리 두 칸, 처마와 검은 줄, 바닥 채광창과 난간
  for (const [at, m0, m1] of [[east, -.05, 23.1]] as const) { k.b.volume(quad(at, m0, m1, -.3, .1), h(-1.5), h(second - .1), white); k.b.volume(quad(at, m0 - .3, m1, -.3, .42), h(6.12), h(6.38), '#d3d5d0'); k.b.volume(quad(at, m0 - .1, m1, -.3, .14), h(6.42), h(second), '#2b2f31') }
  for (const m of [.3, 4.6, 9.4, 12.9, 16.6, 22.5]) E(m, .12, .6, -1, 6.12, .22, '#f3f4f1')
  for (const [m0, m1, n, low] of [[17.3, 21.8, 5, 2.7], [13.4, 15.9, 3, 2.7]]) {
    E((m0 + m1) / 2, .1, m1 - m0, low, 5.72, .1, '#24393a'); for (let i = 0; i <= n; i++) E(m0 + (m1 - m0) * i / n, .16, .08, low, 5.72, .12, '#8b8f8d'); for (const y of [low, 3.75, 4.75, 5.72]) E((m0 + m1) / 2, .16, m1 - m0, y - .04, y + .04, .12, '#8b8f8d')
  }
  for (const [m0, m1] of [[-.9, 5], [12.8, 21.4]]) {
    const n = Math.round((m1 - m0) / 1.7), g = (m: number) => k.y(...east(m, 1.3)); for (let i = 0; i < n; i++) { const a = m0 + (m1 - m0) * i / n, c = m0 + (m1 - m0) * (i + 1) / n, p = east(a, 1.05), q = east(c, 1.05), y0 = g(a) + .4, y1 = g(c) + .4; k.b.add(slab(p, q, .1, [y0 - 1.2, y1 - 1.2], [y0, y1]), '#a3a49e'); k.b.add(slab(east(a, 1.12), east(c, 1.12), .06, [y0 - .3, y1 - .3], [y0 - .08, y1 - .08]), '#54483c'); k.b.add(slab(east(a, .55), east(c, .55), .95, [y0 - .5, y1 - .5], [y0 + .03, y1 + .03]), '#2f6359') }
    rail(east(m0, 1.05), east(m1, 1.05), g(m0) + .4, g(m1) + .4, '#a9b1b3', .85); rail(east(m0, .15), east(m0, 1.05), g(m0) + .4, g(m0) + .4, '#a9b1b3', .85); rail(east(m1, .15), east(m1, 1.05), g(m1) + .4, g(m1) + .4, '#a9b1b3', .85)
  }

  // 북쪽: 땅에 묻힌 1층, 반지하 앞 굽은 담과 난간. 서쪽 모서리를 돌아 붉은 바닥까지 이어진다
  { const a: Point = [-286.1, 256.6], c: Point = [-255.5, 254.3]; k.b.add(slab(a, c, .5, [h(-1), h(-1)], [h(second), h(second)]), white); k.b.add(slab(a, c, .7, [h(6.3), h(6.3)], [h(second), h(second)]), '#d3d5d0') }
  { const pit = h(SUNKEN.up), line = SUNKEN_WALL, last = line.length - 1
    /** 담 바깥쪽 길 높이. 바깥은 이 선을 따라갈 때 오른쪽 */
    const out = (i: number) => { const p = line[Math.max(0, i - 1)], q = line[Math.min(last, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return k.y(line[i][0] - (q[1] - p[1]) / d * .5, line[i][1] + (q[0] - p[0]) / d * .5) + .42 }
    for (let i = 1; i <= last; i++) { const [p, q] = [line[i - 1], line[i]], yp = out(i - 1), yq = out(i), d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Point = [-(q[1] - p[1]) / d * .17, (q[0] - p[0]) / d * .17], on = ([x, z]: Point): Point => [x - n[0], z - n[1]]; k.lean(p, q, .3, yp, yq, '#8f9795', undefined, { from: pit - .4 }); k.b.add(slab(on(p), on(q), .02, [pit, pit], [pit + .5, pit + .45]), '#5f6662'); rail(p, q, yp, yq, steel, .64) }
    // 계단참부터는 난간 없이 땅 높이로 낮아져 경사로 밑을 지난다
    k.b.add(slab(west(5.2, 1.53), west(20.4, 1.6), .3, [pit - .4, pit - .4], [h(lane + .05), h(lane + .05)]), '#a9a595')
    // 난간에 묶은 현수막 둘. 2025년 거리뷰: 동쪽은 불조심, 서쪽은 풀빛에서 파랑으로 바뀌는 모집 안내
    { const up = (x: number) => k.y(x, 251.4) + 1.12, at = (m: number, d: number): [number, number, number] => { const [x, z] = northSide(m, d); return [x, up(x), z] }; k.hang('fire', at(9.5, 2.44), at(15.5, 2.35), .86, { back: .2 }); k.hang('career', at(20.7, 2.25), at(26.4, 2.06), .86, { back: .2 }) }
    // 꺼진 자리: 시멘트 바닥과 벽 밑 배수로, 서쪽 벽 아래 어두운 트임과 가로보
    for (const ring of SUNKEN.rings) { k.b.volume(ring, pit - .5, pit, '#aaa9a0'); k.blocks.push({ ring, top: pit + 1, bottom: pit - .5 }) } /* 나올 길이 없어 걸어 들어가지 못한다 */ k.b.volume([[-256, 253.6], [-285.8, 255.9], [-285.8, 255.6], [-256, 253.3]], pit, pit + .02, '#4d5152');
    W(1.6, .1, 2.2, 3.2, 5.9, .1, '#1d2123'); W(1.6, .18, 2.5, 4.9, 5.15, .16, '#c3c4be'); W(.4, .16, .2, SUNKEN.up, 6.5, .2, '#dcdcd6') }

  // 북쪽 벽에 붙은 굴뚝 기둥과 배기관
  { const n = northSide, put = (m: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => k.b.box(w, h(y1) - h(y0), t, n(m, d)[0], (h(y0) + h(y1)) / 2, n(m, d)[1], tone, .075); put(7.5, .3, .62, 5.6, 13.1, .6, '#e4e5e1')
    // 땅에서 올라온 쇠관 둘이 3층 창 옆에서 흰 네모 통풍관으로 바뀌고, 비스듬히 꺾여 옥상까지 간다
    for (const [m, r] of [[4.95, .13], [5.3, .1]]) k.b.add(new THREE.CylinderGeometry(r, r, 9.6, 10).translate(n(m, .3)[0], h(7.2), n(m, .3)[1]), '#a9adae'); const pale = '#c3c7c0', roof = k.y(-263, 283) + 35.6 - zero
    put(4.75, .5, 1.25, 11.4, 12.7, .8, pale); k.b.add(slab(n(5.1, .5), n(2.95, .5), .8, [h(12.1), h(14.2)], [h(13.4), h(15.5)]), pale); put(2.95, .5, .7, 14.6, roof + .5, .7, pale); for (let y = 16.5; y < roof; y += 2.4) put(2.95, .5, .76, y, y + .08, .76, '#b9bbb6') }

  // 북동 모서리: 벽을 따라 꺾이는 굵은 회색 관, 노란 가스 밸브, 파란 세움 표지. 2025년 거리뷰
  { const n = northSide, y = k.y(-257.4, 250), tone = '#9aa0a1', pipe = (m0: number, m1: number, d: number, up: number, r: number) => { const [x, z] = n((m0 + m1) / 2, d); k.b.add(new THREE.CylinderGeometry(r, r, m1 - m0, 12).rotateZ(Math.PI / 2).rotateY(.075).translate(x, y + up, z), tone) }, drop = (m: number, d: number, lo: number, hi: number, r: number, c = tone) => { const [x, z] = n(m, d); k.b.add(new THREE.CylinderGeometry(r, r, hi - lo, 12).translate(x, y + (lo + hi) / 2, z), c) }
    pipe(.5, 11, .55, .95, .15); pipe(1.5, 9.5, .55, .5, .12); drop(6.4, .6, -.6, 4.4, .13); drop(6.4, .6, .9, 2.1, .15, '#2f6fae'); drop(.5, .55, -.9, 1.05, .15); drop(1.5, .55, -.9, .58, .12); drop(3.4, .5, .95, 2.4, .1); for (const m of [2.2, 4.3]) { drop(m, .75, .62, .92, .09, '#d8ad2f'); drop(m, .55, -.6, .5, .05, '#6f7577') }
    k.b.box(.34, .95, .05, -257.7, y + 1.05, 251.93, '#2b57a5'); k.b.box(.24, .6, .06, -257.7, y + 1.1, 251.91, '#dfe6f2') }

  // 서쪽: 편의점 문, 붉은 경사로 두 번 꺾기, 남북 계단. 2025년 거리뷰 여섯 장의 카메라를 함께 풀어 잰 자리(10~20cm).
  // 아랫길은 계단참에서 남쪽으로 내려가 다리 기둥 앞에서 서쪽으로 나오고, 윗길은 벽을 따라 편의점 문까지 오른다
  const mid = lane + .95, HEAD = 5.75, L0 = 7.14, L1 = 18.6, OUT = 16.6, beam = .22, deck = (ring: Point[], y: number) => { k.b.volume(ring, h(y - .1), h(y), red); k.deck(ring, () => h(y)); k.blocks.push({ ring, top: h(y - .02), bottom: h(y - .3) }) }
  /** 두 점 사이를 잇는 옆판(ㄷ자 쇠). y는 바닥 높이 */
  const side = (a: Point, c: Point, ya: number, yc: number) => { k.b.add(slab(a, c, .05, [h(ya - beam), h(yc - beam)], [h(ya + .02), h(yc + .02)]), steel); for (const o of [.02, -beam]) k.b.add(slab(a, c, .13, [h(ya + o) - .02, h(yc + o) - .02], [h(ya + o), h(yc + o)]), steel) }
  const post = (m: number, d: number, y: number, t = .14, low = lane - .4) => W(m, d, t, low, y, t, steel)
  W(12.9, .06, 15, SUNKEN.up, mid - .3, .1, dark)
  /** 경사로 바닥 한 줄기: d0~d1 폭, 북쪽 끝 L0에서 y0, 남쪽 끝 L1에서 y1. at(m)은 그 자리 바닥 */
  const slope = (d0: number, d1: number, y0: number, y1: number) => { const at = (m: number) => y0 + (y1 - y0) * Math.max(0, Math.min(1, (m - L0) / (L1 - L0)))
    k.b.add(slab(west(L0, (d0 + d1) / 2), west(L1, (d0 + d1) / 2), d1 - d0, [h(y0) - .06, h(y1) - .06], [h(y0), h(y1)]), red); for (const d of [d0, d1]) side(west(L0, d), west(L1, d), y0, y1)
    k.deck(quad(west, L0 - .05, L1 + .05, d0, d1), (x, z) => h(at((x + 286.1) * .0737 + (z - 256.6) * .9973))); return at }
  { const up = slope(.12, 1.5, mid, third), down = slope(1.75, 2.9, mid, lane + .04)
    for (const d of [.12, 1.5]) rail(west(L0, d), west(L1, d), h(mid), h(third)); rail(west(5.23, .12), west(L0, .12), h(mid), h(mid))
    rail(west(L0, 1.75), west(L1, 1.75), h(mid), h(lane + .04)); rail(west(L0, 1.5), west(L0, 1.75), h(mid), h(mid)); rail(west(L0, 2.9), west(OUT, 2.9), h(mid), h(down(OUT)))
    for (const m of [9.2, 12.3, 15.4]) post(m, 1.5, up(m) - beam, .16, SUNKEN.up); for (const m of [8.9, 11.3]) post(m, 2.84, down(m) - beam, .12)
    // 남쪽 끝: 굵은 기둥 둘과 가로막은 난간. 나오는 곳 앞 바닥은 시멘트로 때웠다
    post(L1, 2.86, third - .1, .2); post(L1 - .05, 1.56, third + 1, .12); rail(west(L1, 1.75), west(L1, 2.76), h(lane + .04), h(lane + .04)); k.b.volume([west(OUT + .1, 2.92), west(L1 - .1, 2.92), west(L1 + .1, 3.5), west(OUT + .5, 3.75), west(OUT - .1, 3.6)], h(lane - .3), h(lane) + .035, '#b9b09c') }
  deck(quad(west, 5.23, L0, .12, 1.65), mid); deck(quad(west, HEAD, L0, 1.65, 2.9), mid); side(west(5.23, .12), west(5.23, 1.7), mid, mid); side(west(5.23, 1.7), west(HEAD, 1.73), mid, mid); side(west(HEAD, 2.9), west(L0, 2.9), mid, mid)
  rail(west(5.23, .12), west(5.23, 1.7), h(mid), h(mid)); rail(west(5.23, 1.7), west(HEAD, 1.73), h(mid), h(mid)); rail(west(HEAD, 2.9), west(L0, 2.9), h(mid), h(mid)); post(5.23, 1.7, mid - .05, .1); post(5.3, .2, mid - .05, .1, SUNKEN.up); post(L0, 1.62, mid - .1, .14, SUNKEN.up)
  { const n = 5, run = .27, foot = HEAD - n * run, yaw = Math.atan2(-.0737, -.9973); // 붉은 디딤판을 끼운 쇠 계단. 옆은 비스듬한 쇠판
    for (let i = 0; i < n; i++) { const [px, pz] = west(HEAD - (n - i - .5) * run, 2.315), y = h(lane + (mid - lane) * (i + 1) / n), low = h(lane - .3); k.b.box(1.12, .05, run + .02, px, y - .025, pz, red, yaw); const [fx, fz] = west(HEAD - (n - i) * run + .01, 2.315); k.b.box(1.12, .19, .02, fx, y - .1, fz, '#46636d', yaw); k.b.box(1.12, .05, .05, fx, y - .024, fz, steel, yaw); k.solid(px, pz, 1.24, run, yaw, y, low) }
    for (const d of [1.73, 2.9]) { k.b.add(slab(west(foot - .1, d), west(HEAD, d), .06, [h(lane - .12), h(mid - beam)], [h(lane + .1), h(mid + .02)]), steel); rail(west(foot, d), west(HEAD, d), h(lane), h(mid)) } }
  // 편의점 앞 판: 북쪽은 쇠 들보, 남쪽은 잿빛 띠를 두른 하얀 시멘트 방과 낮은 쇠문
  deck(quad(west, L1, 23, .05, 3), third); side(west(L1, 3), west(20.5, 3), third - .06, third - .06); side(west(L1, 1.5), west(L1, 3), third - .06, third - .06)
  W(21.75, 1.55, 2.5, SUNKEN.up, third - .1, 2.8, '#d5d8d4'); W(21.75, 2.99, 2.56, third - .5, third + .02, .12, '#8b8b84'); W(22.2, 2.96, 1.1, lane - .1, third - .52, .06, '#64808a'); W(21.75, 3, .05, lane + .62, lane + .67, .06, '#c9c7b8')
  rail(west(L1, 1.6), west(L1, 3), h(third), h(third)); rail(west(L1, 3), west(22.8, 3), h(third), h(third)); W(18.85, 1.95, .5, third, third + 1.65, .04, '#f1efe9'); W(18.85, 1.98, .4, third + 1, third + 1.55, .04, '#d2604a')
  { const n = 12, run = .29, yaw = Math.atan2(.0737, .9973), low = yard + .23, [x, z] = west(23 + n * run, 1.95); k.tiers(x, z, 1.9, n, run, (third - low) / n, yaw, '#bdbab0', .05, h(low)); for (const d of [.95, 2.95]) { rail(west(23, d), west(23 + n * run, d), h(third), h(low)); k.b.add(slab(west(23, d), west(23 + n * run, d), .2, [h(low - 1), h(low - 1)], [h(third + .04), h(low + .1)]), '#d3d4cf') } rail(west(23, .05), west(23, .95), h(third), h(third)) }
  W(21.6, .06, 2.3, third, third + 2.45, .16, '#2d3a3d'); for (const o of [-1.15, 0, 1.15]) W(21.6 + o, .12, .07, third, third + 2.45, .14, '#b9bfbf'); W(21.4, 1.1, 3.2, third + 2.75, third + 2.87, 1.9, '#8f9694'); W(21.6, .3, 2.7, third + 2.3, third + 2.75, .2, '#2a2523')
  { const [x, z] = west(21.95, .46); k.sign('emart24', x, z, 0, .4, -Math.PI / 2 + .0737, '#f0a12b', undefined, h(third + 2.52)) }

  // 종합관과 잇는 유리 통로: 둥근 마디 열셋, 아래 절반은 짙고 위는 밝다
  { const z = 275.95, y = h(13.5), x0 = -284.6, x1 = -298.9, r = 1.74, n = 13, side = 20, skin = ['#152227', '#1a2d33', '#223d45', '#2f5660', '#3d6b76', '#365f6a']
    for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; for (let s = 0; s < side; s++) { const p = (v: number): [number, number] => [y + Math.sin(v / side * Math.PI * 2) * r, z + Math.cos(v / side * Math.PI * 2) * r], [ya, za] = p(s), [yc, zc] = p(s + 1), up = ((ya + yc) / 2 - y) / r; k.face([[a, ya, za], [c, ya, za], [c, yc, zc], [a, yc, zc]], skin[Math.max(0, Math.min(5, Math.floor((up + 1) * 2.6 + (i * 5 + s * 3) % 4 * .16)))]) } }
    for (let i = 0; i <= n; i++) k.b.add(new THREE.TorusGeometry(r + .03, .06, 6, 28).rotateY(Math.PI / 2).translate(x0 + (x1 - x0) * i / n, y, z), '#6d6663'); for (const v of [.06, .3, .55, .8, 1.06, 1.45, 1.75]) k.b.add(new THREE.CylinderGeometry(.03, .03, x0 - x1, 5).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y + Math.sin(v * Math.PI) * (r + .02), z + Math.cos(v * Math.PI) * (r + .02)), '#6d6663')
    for (const i of [2, 5, 8, 11]) for (const s of [-1, 1]) { const x = x0 + (x1 - x0) * (i + .5) / n; k.b.box(.86, .62, .06, x, y + .72, z + s * (r - .14), '#6f9ea6'); for (const v of [.4, 1.04]) k.b.box(.92, .06, .1, x, y + v, z + s * (r - .11), '#4c4a49') }
    k.blocks.push({ ring: [[x1, z - r], [x0, z - r], [x0, z + r], [x1, z + r]], top: y + r, bottom: y - r })
    for (const x of [-288.12, -294.2]) { const g = k.y(x, z), at = x > -290 ? z + .3 : z; k.b.add(new THREE.CylinderGeometry(.5, .5, y - r - g + .5, 24).translate(x, (y - r + g + .3) / 2, at), '#c4c1b9'); k.solid(x, at, .9, .9, 0, y - r, g - 1) } }
  // 통로 아래 노란 줄 과속방지턱
  for (let i = 0; i < 9; i++) { const x = -289.4 - i * .56, a: Point = [x, 279.4], c: Point = [x - .7, 277.1], y = (p: Point) => k.y(...p); k.b.add(slab(a, c, .57, [y(a) - .3, y(c) - .3], [y(a) + .05, y(c) + .05]), i % 2 ? '#e4e4de' : '#d8a637') }

  // 종합관 동쪽 끝: 초록 둥근 지붕, 콘크리트 단, 지하로 내려가는 자리의 낮은 담
  { const x0 = -298.3, x1 = -295.2, z0 = 278.6, z1 = 286.6, low = 10.3, high = 12.9, n = 8, at = (i: number): [number, number] => { const a = i / n * Math.PI / 2; return [x0 + (x1 - x0) * Math.sin(a), h(low + (high - low) * Math.cos(a))] }
    for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const [xa, ya] = at(i), [xc, yc] = at(i + 1), za = z0 + (z1 - z0) * j / 7, zc = z0 + (z1 - z0) * (j + 1) / 7, tone = ['#4f9d93', '#5cac9f', '#68b8aa', '#57a497'][(i + j) % 4]; k.face([[xa, ya, za], [xa, ya, zc], [xc, yc, zc], [xc, yc, za]], tone); k.face([[xa, ya - .03, za], [xc, yc - .03, za], [xc, yc - .03, zc], [xa, ya - .03, zc]], '#5e9f95') }
    for (let j = 0; j <= 7; j++) for (let i = 0; i < n; i++) { const [xa, ya] = at(i), [xc, yc] = at(i + 1), z = z0 + (z1 - z0) * j / 7; k.b.add(slab([xa, z], [xc, z], .06, [ya - .05, yc - .05], [ya + .04, yc + .04]), '#c9d3d1') }
    k.b.box(.1, .12, z1 - z0, x1, h(low), (z0 + z1) / 2, '#aebbb9'); for (const z of [279.4, 283.4, 286.2]) k.b.box(.13, low - lane + .4, .13, x1, h((low + lane - .4) / 2), z, '#dfe6e6'); const pad: Point[] = [[x0 - .4, 283], [-294.9, 283], [-294.9, 287], [x0 - .4, 287]], step: Point[] = [[x0 - .4, 283], [-294.4, 283], [-294.4, 287.5], [x0 - .4, 287.5]]
    for (const [ring, y] of [[step, yard + .3], [pad, yard + .56]] as const) { k.b.volume(ring, h(yard - 1), h(y), '#b4b3a9'); k.blocks.push({ ring, top: h(y), bottom: h(yard - 1) }); k.deck(ring, () => h(y)) }
    mainCellar(k, h, lane, yard + .56) }

  // 종합관 동쪽 문: 흰 기둥 사이 유리문, 얇은 차양, 창살 창, 살구색 띠. 앞은 낮은 돌계단 세 단. 2025년 거리뷰, 높이는 문 크기로 어림
  { const F = yard + .65, face = (x: number) => 287.7 - .0458 * (x + 298.1), c = -301.2, put = (x: number, d: number, w: number, y0: number, y1: number, t: number, tone: string) => k.b.box(w, h(F + y1) - h(F + y0), t, x + d * .0458, h(F + (y0 + y1) / 2), face(x) + d, tone, .0458)
    put(c, -1.15, 5, -1.6, 7.5, .2, '#c3c3be'); put(c, -.4, 5, 3.8, 3.95, 1.5, '#8f928f'); put(c, -.35, 4.4, -1.6, 0, 1.7, '#b4b3a9'); for (const x of [-303.75, -298.6]) { put(x, -.15, .9, -1.6, 3.95, 2.1, '#dbdad6'); k.blocks.push({ ring: [[x - .4, face(x)], [x + .4, face(x)], [x + .4, face(x) + .95], [x - .4, face(x) + .95]], top: h(F + 3.9), bottom: h(F - 1.6) }) }
    put(c, -0.98, 2.9, 0, 2.45, .08, '#33454a'); put(c, -0.95, 2.9, .04, .72, .08, '#4a6167'); for (const m of [-1.45, -.8, 0, .8, 1.45]) put(c + m, -0.92, .07, 0, 2.45, .1, '#8f999b'); for (const y of [.04, .72, 1.95, 2.42]) put(c, -0.92, 2.9, y - .03, y + .03, .1, '#8f999b'); leaves(k.b, [c - .0408, face(c) - .89], h(F), .0458, { w: .8, h: 1.95, panel: '#4a6167' })
    put(c, .4, 6.4, 2.74, 2.96, 2, '#a9b6bf'); put(c, -0.97, 2.8, 3.1, 3.75, .08, '#3c484b'); for (let i = 0; i <= 14; i++) put(c - 1.4 + i * .2, -0.90, .03, 3.1, 3.75, .03, '#aeb4b2'); put(c, -0.90, 2.9, 3.06, 3.12, .06, '#aeb4b2'); put(c, .42, 6.2, 3.95, 5.35, 1.1, '#d9cfb3')
    for (let i = 0; i < 3; i++) { const o = (2 - i) * .34, y = h(F - (2 - i) * .15), ring: Point[] = [[-303.3 - o * .5, face(-303) + .2], [-297.4 + o, face(-297.4) - .1], [-297.4 + o, face(-297.4) + 1.6 + o], [-303.3 - o * .5, face(-303.3) + 1.6 + o]]; k.b.volume(ring, h(F - 2), y - .03, i % 2 ? '#b2b6b0' : '#a8aca6'); k.b.volume(ring, y - .03, y, i === 2 ? '#b7ab95' : '#c3c7c1'); k.blocks.push({ ring, top: y, bottom: h(F - 2) }); k.deck(ring, () => y) } }
}
