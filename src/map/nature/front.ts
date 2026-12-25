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

/** 유리 승강장 한 칸. 검은 틀, 뒤와 옆은 유리, 납작한 지붕 */
function shelter(k: Kit, x: number, z: number, w: number, side: 1 | -1) {
  const y = k.y(x, z), dark = '#3a3d3e'
  k.b.box(w + .5, .12, 2.1, x, y + 2.55, z, dark); k.b.box(w + .3, .04, 1.9, x, y + 2.47, z, '#8b9294')
  for (const m of [-w / 2, 0, w / 2]) for (const d of [-.8, .75]) if (m || d * side < 0) k.b.box(.09, 2.5, .09, x + m, y + 1.25, z + d, dark)
  const behind = z - .8 * side; net(k, [[[x - w / 2, behind], [x + w / 2, behind]]], 2.2, '#6f8583', .45); for (const h of [.45, 2.2]) k.b.box(w, .06, .07, x, y + h, behind, dark); k.solid(x, behind, w, .16, 0, y + 2.5, y - .3)
  k.b.box(.05, 1.4, .9, x + w / 2, y + 1.2, z, '#dfe6e6'); k.b.box(w * .75, .07, .42, x, y + .47, z - .45 * side, '#8c6f55'); for (const m of [-w * .3, w * .3]) k.b.box(.07, .45, .36, x + m, y + .22, z - .45 * side, dark)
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
    for (const [m, w, tone] of [[7, 2.6, '#eceeee'], [11, 3, '#c9d24a'], [131, 2.6, '#e3dca8'], [138.6, 4, '#dce9f0']] as [number, number, string][]) { const p = along(RAIL, 1e4, m)[0], [x, z] = inside([p.at, [p.at[0] + Math.cos(p.yaw), p.at[1] - Math.sin(p.yaw)]], .1)[0]; k.b.box(w, .8, .03, x, k.y(x, z + .4) + .75, z, tone, p.yaw) }
    // 북쪽 승강장: 유리 정류장 다섯 칸이 이어진다
    for (const x of [128.6, 133.2, 137.8, 142.4, 147]) shelter(k, x, -312.3, 4, 1)
    shelter(k, 116.4, -296.7, 4.4, -1); shelter(k, 121.4, -296.7, 4.4, -1); k.sign('명지대', 116.4, -297.8, 2.2, .3, Math.PI, '#ffffff', '#3a4a52')
    // 테니스장 울타리의 바람막이
    net(k, [[[156.6, -296.7], [205.6, -282.5]]], 2.1, '#2c7a5b', .88)
    // 보도 위 갓 쓴 등
    for (const p of along(inside(RAIL, 1), 24, 6)) if (p.at[0] < 125 || p.at[0] > 150) k.lantern(...p.at)
  },
}
