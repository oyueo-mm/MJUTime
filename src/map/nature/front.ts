import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { net } from './net'
import { bars, dashes, hump, kerb, line, WHITE, YELLOW } from './draw'

/** 정문 사거리에서 운동장 북서쪽 갈림길까지 북쪽 큰길. 자리는 항공사진, 생김새는 거리 사진 */
const RAIL: Point[] = [[97, -313.4], [160, -313.6], [170, -313.2], [180, -309.4], [195, -304], [210, -299.8], [220, -296], [230, -292.9], [240, -289.6], [248, -286.8]]
const NORTH: Point[] = [[97, -310.5], [168, -310.3], [175, -308.6], [180, -306.4], [190, -303], [200, -299.6], [210, -296.8], [220, -293], [230, -289.7], [240, -285.7], [247, -283.5]]
const SOUTH: Point[] = [[142.4, -299.8], [168, -299.7], [180, -296.8], [190, -293.8], [200, -290.6], [210, -287.2], [220, -282.8], [228, -278.4], [236, -271.2], [241, -264]]
/** 주차장 쪽 승강장과 그 서쪽 보도 */
const STAND: Point[] = [[111, -298.5], [132, -298.5], [131.6, -295.4], [111, -295.4]]
const back = (p: Point[]) => [...p].reverse()
/** 길을 따라 옆으로 d만큼 비킨 줄. +가 길 안쪽(남쪽) */
const inside = (p: Point[], d: number): Point[] => p.map((q, i) => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [q[0] - (c[1] - a[1]) / l * d, q[1] + (c[0] - a[0]) / l * d] })
const along = (p: Point[], gap: number, first = 0): { at: Point; yaw: number }[] => { const out: { at: Point; yaw: number }[] = []; let left = first; for (let i = 1; i < p.length; i++) { const [a, c] = [p[i - 1], p[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (; left < d; left += gap) out.push({ at: [a[0] + (c[0] - a[0]) * left / d, a[1] + (c[1] - a[1]) * left / d], yaw: -Math.atan2(c[1] - a[1], c[0] - a[0]) }); left -= d } return out }
const MID = inside(NORTH, 6.8).map((p, i) => i < 2 ? p : inside(NORTH, 6)[i]), LANE = inside(NORTH, 3.7), ROW = inside(SOUTH, 1.9)

/** 유리 승강장 한 동: 검은 틀에 납작한 지붕. 길에서 보아 왼쪽 끝에 노선판, 트인 칸 하나, 그 옆 유리 벽에 학교 이름과 캠퍼스 안내도, 긴 의자 둘. 자리와 크기는 2025년 여름 거리뷰 일곱 자리에서 잼.
 *  x는 길에서 본 왼쪽 끝, z는 유리 벽, turn은 길이 남쪽이면 1, 북쪽이면 -1, open은 트인 칸의 폭 */
function shelter(k: Kit, x: number, z: number, turn: 1 | -1, open = 2.9) {
  const LONG = open + 5.4, DEEP = 1.75, y = Math.max(k.y(x, z + turn), k.y(x + turn * LONG, z + turn)), dark = '#33373a', yaw = turn > 0 ? 0 : Math.PI, X = (m: number) => x + turn * m, Z = (d: number) => z + turn * d
  const put = (m0: number, m1: number, h0: number, h1: number, d0: number, d1: number, tone: string) => k.b.box(m1 - m0, h1 - h0, d1 - d0, X((m0 + m1) / 2), y + (h0 + h1) / 2, Z((d0 + d1) / 2), tone), post = (m: number, d: number) => { put(m - .05, m + .05, -.4, 2.52, d - .05, d + .05, dark); k.solid(X(m), Z(d), .12, .12, 0, y + 2.5, y - .5) }
  const card = (art: 'plan' | 'routes' | 'posters' | 'skyline', m: number, h: number, d: number, w: number, tall: number, face = 0) => k.hung.push({ art, shape: new THREE.PlaneGeometry(w, tall).toNonIndexed().rotateY(yaw + face).translate(X(m), y + h, Z(d)) })
  // 지붕과 형광등
  put(-.15, LONG + .15, 2.52, 2.64, -.12, DEEP + .3, dark); put(-.05, LONG + .05, 2.48, 2.52, -.02, DEEP + .2, '#8b9294'); for (const m of [open + .9, LONG - 1.1]) put(m - .65, m + .65, 2.42, 2.48, .5, .62, '#eceee9')
  for (const m of [open, LONG]) post(m, 0); for (const m of [0, LONG]) post(m, DEEP)
  // 유리 벽과 옆 벽
  net(k, [[[X(open), Z(0)], [X(LONG), Z(0)]], [[X(LONG), Z(0)], [X(LONG), Z(DEEP)]]], 2.4, '#6f8583', .34); for (const h of [.12, 1, 2.42]) { put(open, LONG, h - .03, h + .03, -.03, .03, dark); put(LONG - .03, LONG + .03, h - .03, h + .03, 0, DEEP, dark) } put(open + 1.98, open + 2, .12, 2.42, -.02, .02, '#9fb0ae')
  k.solid(X((open + LONG) / 2), Z(0), LONG - open, .14, 0, y + 2.5, y - .5); k.solid(X(LONG), Z(DEEP / 2), .14, DEEP, 0, y + 2.5, y - .5)
  // 노선판: 길과 직각으로 서고 양쪽에서 읽는다
  { const d = DEEP - .5; post(0, d - .5); put(-.05, .05, .22, .32, d - .5, DEEP, dark); put(-.05, .05, 2.2, 2.3, d - .5, DEEP, dark); put(-.03, .03, .32, 2.2, d - .45, DEEP - .05, '#e6e9ea'); for (const s of [1, -1]) card('routes', s * .036, 1.27, d, .8, 1.82, s * Math.PI / 2); k.solid(X(0), Z(d), .12, 1, 0, y + 2.4, y - .5) }
  // 안내도, 학교 이름, 벽보. 유리 뒤에서는 흰 등만 보인다
  put(open + 2.18, open + 3.54, 1.13, 2.07, .035, .05, '#e9ebea'); card('plan', open + 2.86, 1.6, .056, 1.34, .92)
  k.sign('명지대학교', X(open + 1.24), Z(.05), 1.6, .27, yaw, '#4c74c4', undefined, y); k.sign('MYONGJI UNIVERSITY', X(open + 1.24), Z(.05), 1.38, .085, yaw, '#4c74c4', undefined, y); { const c = X(open + .42); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.b.add(new THREE.CircleGeometry(.045, 8).scale(1.7, .8, 1).rotateZ(a).translate(Math.cos(a) * .15, Math.sin(a) * .15, 0).rotateY(yaw).translate(c, y + 1.54, Z(.05)), '#4c74c4') } k.b.add(new THREE.CircleGeometry(.07, 12).rotateY(yaw).translate(c, y + 1.54, Z(.05)), '#4c74c4') }
  put(open + 3.78, open + 3.96, 1.35, 1.62, .035, .05, '#eef1ec'); put(open + 3.81, open + 3.93, 1.38, 1.44, .05, .056, '#7fb04a'); put(open + 4.12, open + 4.78, 1.13, 1.59, .035, .05, '#c98343'); card('posters', open + 4.45, 1.36, .056, .64, .44)
  put(LONG - .06, LONG - .045, 1, 1.94, .5, 1.14, '#e9ebea'); card('skyline', LONG - .066, 1.47, .82, .62, .92, -Math.PI / 2)
  // 긴 의자 둘: 반달 모양 옆판
  for (const m of [open + 1, LONG - 1.05]) { put(m - .74, m + .74, .4, .45, .1, .52, '#b9ab93'); put(m - .74, m + .74, .82, .9, .05, .1, dark); const wing = new THREE.Shape([[0, .28], [.55, .28], [.55, .42], [.46, .66], [.28, .86], [0, .95]].map(([a, h]) => new THREE.Vector2(a, h))); for (const s of [-1, 1]) k.b.add(new THREE.ExtrudeGeometry(wing, { depth: .04, bevelEnabled: false }).rotateY(-Math.PI / 2).rotateY(yaw).translate(X(m + s * .76), y, Z(.03)), dark); k.solid(X(m), Z(.3), 1.5, .4, 0, y + .45, y - .5) }
}

export const front: Partial<Yard> = {
  floors: [
    { ring: [...RAIL.slice(0, 2), [160, -310.4], [97, -310.5]], look: 'stone' }, { ring: [...RAIL.slice(1), ...back(NORTH.slice(1)), [160, -310.4]], look: 'brick' },
    { ring: [...NORTH, [246, -270], [241, -264], ...back(SOUTH), [142, -296], [132, -296], [132, -298.5], [97, -298.7]], look: 'asphalt' },
    { ring: [[97, -298.7], [111, -298.5], [111, -296.4], [97, -296.5]], look: 'stone' }, { ring: STAND, look: 'stone' },
    { ring: [...SOUTH.slice(0, 7), ...back(inside(SOUTH, 6).slice(0, 7)), [142.6, -296.6]], look: 'grass' }, { ring: [...SOUTH.slice(0, 7), ...back(inside(SOUTH, 2.6).slice(0, 7))], look: 'soil' },
  ],
  lines: [
    kerb(...NORTH), kerb(...SOUTH), kerb([97, -298.7], [111, -298.5], ...STAND.slice(1), [111, -295.4]),
    line(inside(NORTH, .5), .13, YELLOW), line(inside(SOUTH, -.5), .13, YELLOW), line([[95, -303.8], [131, -303.6]], .14), line([[143.8, -303.5], ...MID.filter(p => p[0] > 150)], .14, YELLOW),
    ...dashes([97, -306.8], [122, -306.7], 3.4, 5.6), ...dashes([97, -301.4], [120, -301.2], 3, 6), ...LANE.slice(1).flatMap((c, i) => { const a: Point = i ? LANE[i] : [147, -306.6]; return i && Math.hypot(c[0] - a[0], c[1] - a[1]) < 8 ? [] : dashes(a, c, 3.2, i ? 7.6 : 6) }),
    ...bars([124.9, -309.9], [124.9, -298.9], [3.2, 0], 11, .5).map(b => ({ ...b, p: b.p.map(([x, z]): Point => [x - 1.6, z]) })),
    line([[95, -310], [95, -304.4]], .4), line([[120.3, -303.2], [120.3, -299]], .4), line([[129.4, -303.4], [129.4, -299]], .4), line([[143, -309.8], [143, -303.6]], .4, WHITE), line([[234.6, -278.8], [231.8, -275.4]], .4),
    ...hump([217.4, -293.2], [214.6, -285], [2.5, .9], 8, .5),
  ],
  clear: [[...inside(RAIL, -.8), [252, -276], ...back(inside(SOUTH, 6)), [142, -294], [111, -294], [97, -296]]],
  trees: along(ROW, 7.7, 2).filter(p => p.at[0] < 233).map((p, i) => [p.at[0], p.at[1], 7, 1.3 + (i * 7 % 5) * .06] as [number, number, 7, number]),
  hedges: [],
  build: k => {
    // 북쪽 난간: 갈색 쇠기둥에 가로대 넷
    const posts = along(RAIL, 2.2); posts.forEach(({ at: [x, z], yaw }, i) => { const y = k.y(...inside([[x, z], [x + Math.cos(yaw), z - Math.sin(yaw)]], .5)[0]); k.b.box(.1, 1.25, .1, x, y + .6, z, '#6d6059', yaw); const n = posts[i + 1]; if (!n) return
      const v = k.y(n.at[0], n.at[1] + .5), d = Math.hypot(n.at[0] - x, n.at[1] - z), mx = (x + n.at[0]) / 2, mz = (z + n.at[1]) / 2, t = -Math.atan2(n.at[1] - z, n.at[0] - x), m = (y + v) / 2; for (const h of [.3, .58, .86, 1.2]) k.b.box(d + .04, h > 1 ? .08 : .05, h > 1 ? .08 : .05, mx, m + h, mz, '#7a6c63', t); k.solid(mx, mz, d, .14, t, m + 1.3, m - .8) })
    // 난간에 건 현수막
    for (const [m, w, art] of [[7, 2.6, 'club'], [11, 3, 'lecture'], [124.8, 2.6, 'game'], [130.4, 4, 'concert']] as const) { const p = along(RAIL, 1e4, m)[0], [x, z] = inside([p.at, [p.at[0] + Math.cos(p.yaw), p.at[1] - Math.sin(p.yaw)]], .13)[0]; k.banner(art, x, z, w, .76, 1.18, p.yaw, { base: k.y(x, z + .4), back: .1 }) }
    // 북쪽 승강장: 같은 것 세 동이 이어진다. 가운데 동 앞에 쓰레기통, 동쪽 동에 소화기
    for (const x of [124.5, 133.4, 142.3]) shelter(k, x, -313, 1)
    k.bin(139.4, -312.55); { const [x, z] = [147.3, -312.7], y = k.y(x, z); k.b.box(.42, .3, .3, x, y + .15, z, '#e8c62f'); k.b.box(.5, .06, .36, x, y + .62, z, '#d23a2e'); for (const s of [-1, 1]) { k.b.box(.04, .34, .3, x + s * .2, y + .46, z, '#d23a2e'); k.b.add(new THREE.CylinderGeometry(.06, .06, .3, 8).translate(x + s * .09, y + .44, z), '#c8322a') } }
    // 주차장 쪽 승강장 한 동
    shelter(k, 124.4, -295.75, -1, 2); k.bin(126.2, -296.4)
    // 테니스장 울타리의 바람막이
    net(k, [[[156.6, -296.7], [205.6, -282.5]]], 2.1, '#4c9088', .9)
    // 보도 위 갓 쓴 등
    for (const p of along(inside(RAIL, 1), 24, 6)) if (p.at[0] < 125 || p.at[0] > 150) k.lantern(...p.at)
  },
}
