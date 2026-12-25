import type { Point } from '../campus'
import { slab } from '../works'
import type { Kit, Yard } from '../yards'
import { grove, kerb, line, row, WHITE, type Tree } from './draw'
import { band, beside } from './outer'
import { side } from './side'
import { BACK, EAST, MID, NORTH, SOUTH, WEST } from './village'

/* 31동 맞은편 큰길 북쪽: 벽돌 가게 건물 둘, 베이지 건물 넷, 주차장. 채플관 북쪽 솔숲 사이 찻길. 자리는 항공사진, 생김새와 층수는 거리뷰, 높이는 거리뷰에서 1m 안팎 어림 */
/** 정문 앞에서 31동 앞까지 큰길 한가운데 */
const ROAD: Point[] = [[43, -364], [37, -356], [31, -349], [25, -343], [18, -338], [10, -335], [2, -333], [-17, -331], [-28, -329], [-46, -325], [-59, -323], [-67, -322], [-92, -321], [-101, -321], [-108, -320], [-115, -318], [-121, -315], [-128, -311], [-145, -300], [-151, -297], [-157, -295], [-165, -293], [-171, -293], [-183, -293]]
const FAR: Point[] = [[-314, -282], [-323, -284], [-339, -289], [-367, -299], [-395, -309], [-422, -319], [-431, -321.4]]
/** 두 솔숲 사이 찻길. 서쪽 턱과 동쪽 턱 */
const LEFT: Point[] = [[20, -315.4], [27, -316], [31, -318.8], [34.4, -321.6], [37, -325], [41, -329.6], [45, -334], [48, -338], [55, -344.4], [59.6, -350]], RIGHT: Point[] = [[37.6, -309.6], [37.4, -316], [38.4, -320], [40.4, -325], [43.2, -329.4], [50, -334], [56.4, -339], [60.4, -343.4]]


/** 물결 철판 가드레일 */
function guard(k: Kit, path: Point[], tone = '#a9b0b1') {
  for (let i = 1; i < path.length; i++) { const [a, c] = [path[i - 1], path[i]], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 4)), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
    for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n), y0 = k.y(...p), y1 = k.y(...q), m = at((j + .5) / n); for (const [u, t] of [[.44, .05], [.53, .1], [.66, .1], [.75, .05]]) k.b.add(slab(p, q, t, [y0 + u, y1 + u], [y0 + u + .08, y1 + u + .08]), tone); k.b.box(.1, .8, .1, p[0], y0 + .4, p[1], '#7f888a', -Math.atan2(c[1] - a[1], c[0] - a[0])); k.solid(m[0], m[1], Math.hypot(q[0] - p[0], q[1] - p[1]), .16, -Math.atan2(c[1] - a[1], c[0] - a[0]), Math.max(y0, y1) + .85, Math.min(y0, y1) - .5) } }
}
const faces = (ring: Point[], y: number) => ring.map((a, i) => { const c = ring[(i + 1) % 4], o = ring[(i + 2) % 4]; return side(a, c, o, y) })
const inset = (ring: Point[], d: number): Point[] => { const c: Point = [(ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2]; return ring.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); return [c[0] + (x - c[0]) * (l - d) / l, c[1] + (z - c[1]) * (l - d) / l] }) }

/** 벽돌 건물: 아래 두 층은 회색 돌과 큰 유리, 위 세 층은 벽돌, 한쪽 모서리는 짙은 골판 씌움. cap은 벽마다 씌움이 덮는 구간 */
function brick(k: Kit, ring: Point[], cap: ([number, number] | null)[], shop: number) {
  const b = k.b, G = Math.min(...ring.map(p => k.y(...p))), H = 17, BRICK = '#80635a', STONE = '#77787a', METAL = '#474c51', GREEN = '#4f8580'
  b.volume(ring, G - 1, G + 7.3, STONE); b.volume(ring, G + 7.3, G + H, BRICK); b.volume(inset(ring, .4), G + H, G + H + .02, '#a7a9a7')
  faces(ring, G).forEach((s, i) => {
    const n = Math.round(s.long / 3.7), w = s.long / n, open = i === shop, c = cap[i]
    for (let y = 7.9; y < H - .2; y += .62) s.box(b, .02, s.long - .02, y, y + .05, -.012, .1, '#8f7168') // 벽돌 줄눈
    s.box(b, -.05, s.long + .05, 7.1, 7.4, -.08, .1, '#8b8c8d'); s.box(b, -.08, s.long + .08, H - .1, H + .35, -.08, .25, METAL)
    for (let j = 0; j < n; j++) {
      const m = (j + .5) * w; s.window(b, m, 4.1, w - .9, 2.7, { split: [.33, .67], rows: [.62], frame: '#3b4145', glass: '#5f868c' })
      if (open) { s.window(b, m, .15, w - .5, 2.75, { split: [.5], frame: '#2f3437', glass: '#2d3335' }) }
      for (const y of [8.5, 11.2, 13.8]) if ((i * 3 + j * 5 + Math.round(y)) % 7) s.window(b, m, y, 1.25, 1.35, { split: [.5], frame: '#3b4145', glass: GREEN })
    }
    if (open) { s.box(b, -.3, s.long + .1, 3.15, 3.65, -1.3, .1, '#858482'); for (let j = 0; j <= n; j++) s.box(b, Math.max(0, j * w - .25), Math.min(s.long, j * w + .25), 0, 3.2, -.14, .1, '#6d6e70') }
    if (c) { s.box(b, c[0], c[1], 12.9, H + .4, -.22, .1, METAL); for (let m = c[0] + .3; m < c[1]; m += .42) s.box(b, m, m + .06, 12.9, H + .4, -.27, -.2, '#5b6167'); for (let m = c[0] + 1; m < c[1] - .6; m += 2) s.window(b, m, 14, 1, 1.1, { frame: '#2f3437', glass: '#2d3335', k: -.22 }) }
  })
  return G
}
/** 베이지 타일 건물. wall은 벽마다 창 칸: [자리(0~1), 폭], tall은 1층 위 넓은 유리가 있는 벽, tower는 옥상 계단실 자리 */
function cream(k: Kit, ring: Point[], h: number, floors: number, wall: [number, number][][], o: { glass?: number[]; tower?: [number, number, number, number]; gate?: number } = {}) {
  const b = k.b, G = Math.min(...ring.map(p => k.y(...p))), CREAM = '#cfc0a4', lift = (h - 1.2) / floors, f = faces(ring, G)
  b.volume(ring, G - 1, G + h, CREAM); b.volume(inset(ring, .4), G + h, G + h + .02, '#d3d4cf')
  if (o.tower) { const [m0, m1, k0, k1] = o.tower; b.volume(f[0].quad(m0, m1, k0, k1), G + h, G + h + 2.6, CREAM); b.volume(f[0].quad(m0 + .3, m1 - .3, k0 + .3, k1 - .3), G + h + 2.6, G + h + 2.62, '#d3d4cf') }
  f.forEach((s, i) => {
    for (let y = .9; y < h; y += .9) s.box(b, .02, s.long - .02, y, y + .035, -.01, .1, '#b8a98d') // 타일 줄눈
    s.box(b, -.05, s.long + .05, h - .12, h + .12, -.06, .3, '#dfd4bd')
    for (const [at, w] of wall[i]) for (let n = 0; n < floors; n++) { if (n === 1 && o.glass?.includes(i)) continue; if (n === 0 && o.gate === i && at < .5) continue; s.window(b, at * s.long, n * lift + 1, w, w < .6 ? 1.7 : 1.5, { split: w > 1.1 ? [.5] : [], frame: '#4a4f52', glass: '#3d6167', edge: .06 }) }
    if (o.glass?.includes(i)) for (const at of [.2, .5, .8]) s.window(b, at * s.long, lift + .35, s.long * .25, lift - .7, { split: [.5], rows: [.7], frame: '#33393c', glass: '#2d3335' })
    if (o.gate === i) { s.box(b, .8, 5.2, 0, 2.5, -.03, .1, '#24292c'); s.box(b, .6, 5.4, 2.5, 2.75, -.2, .1, '#dfd4bd') }
  })
}

export const northside: Partial<Yard> = {
  floors: [
    // 벽돌 건물 뒤 주차장, 앞마당, 길 건너 자갈밭
    { ring: [[-486, -383], [-470, -379.6], [-462.4, -374], [-446, -369.4], [-446, -331], [-470, -329], [-472, -327.6], [-486, -326.4]], look: 'asphalt' }, { ring: [[-438.6, -363], [-429, -362], [-428.6, -339], [-438.6, -338]], look: 'sand' },
    // 큰길 양쪽: 보도가 없고 턱 밖은 바로 풀
    { ring: band(ROAD, 5, 8), look: 'grass' }, { ring: band(FAR, 5, 8), look: 'grass' }, { ring: band(ROAD.slice(0, 9), -5, -6.6), look: 'soil' },
    { ring: [[2, -329], [14, -331.6], [24, -336.4], [32, -344], [40, -351.6], [48, -338], [41, -329.6], [37, -325], [31, -318.8], [27, -316], [20, -315.4], [8, -318], [2, -320]], look: 'grass' },
    { ring: [...LEFT, ...[...RIGHT].reverse()], look: 'asphalt' },
  ],
  lines: [
    ...Array.from({ length: 16 }, (_, i) => line([[-481, -376 + i * 2.6], [-476, -376 + i * 2.6]], .12, WHITE)), line([[-476, -376], [-476, -337]], .12, WHITE), ...Array.from({ length: 6 }, (_, i) => line([[-468.8, -364 + i * 2.6], [-463.8, -364 + i * 2.6]], .12, WHITE)),
    kerb(...beside(ROAD, 4.7)), kerb(...beside(ROAD, -4.7)), kerb(...beside(FAR, 4.7)), kerb(...LEFT), kerb(...RIGHT),
  ],
  clear: [[...LEFT, ...[...RIGHT].reverse()], [[4, -334], [30, -346], [47, -342], [47, -330], [33, -314], [10, -314]], [[-488, -386], [-428, -386], [-426, -330], [-488, -329]], band(ROAD, 5, 6.6), band(FAR, 5, 6.6)],
  trees: [
    // 찻길 서쪽 솔숲과 앞쪽의 깎은 철쭉
    ...grove([[6, -328], [16, -330.4], [27, -336], [36, -345], [44, -337.6], [38, -330], [33, -323.4], [28, -319.4], [18, -319.6], [8, -321]], 4.6, [6, 3, 6], 1.05), ...([[24, -318], [27.4, -318.6], [30.6, -321.4], [34, -325], [44.4, -319], [42, -313.4]] as Point[]).map(([x, z], i): Tree => [x, z, 4, .8 + i % 3 * .15]),
    // 가드레일 밖 우거진 떨기와 나무
    ...beside(ROAD, 7.2).slice(1, 16).flatMap((p, i, all) => i ? row(all[i - 1], p, Math.max(2, Math.round(Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) / 3.4)), 4, .95).slice(1) : []),
    ...[7, 9.6].flatMap((d, j) => { const p = beside(FAR, d).slice(2); return p.slice(1).flatMap((c, i) => row(p[i], c, j ? 5 : 9, j ? 0 : 4, j ? 1.05 : 1.2).slice(1)) }),
  ],
  build: k => {
    // 큰길 쪽 건물에는 편의점, 옥외 탁자와 천막
    const G = brick(k, SOUTH, [null, [8.4, 13], [0, 4.6], null], 1); brick(k, NORTH, [null, [0, 4.4], null, null], 1); const shop = side(SOUTH[1], SOUTH[2], SOUTH[0], G)
    shop.box(k.b, 3.6, 8.4, 2.95, 3.7, -1.42, -1.3, '#2f6f9c'); { const [x, z] = shop.at(6, -1.44); k.sign('GS25', x, z, 3.32, .5, Math.PI / 2, '#ffffff', undefined, G) }
    for (const [x, z] of [[-446.6, -346.6], [-446.6, -350.4]]) { k.box(x, z, 1.9, .08, .8, '#4a3a30', 0, .72); for (const o of [-.7, .7]) k.box(x, z + o, 1.9, .07, .3, '#4a3a30', 0, .42); for (const o of [-.7, .7]) k.box(x + o, z, .08, .72, 1.5, '#3b3430') ; k.solid(x, z, 1.9, 1.7, 0, k.y(x, z) + .75, k.y(x, z) - .5) }
    { const x = -447.4, z = -342.6, y = k.y(x, z); for (const a of [-1.2, 1.2]) for (const c of [-1.2, 1.2]) k.b.box(.06, 2.1, .06, x + a, y + 1.05, z + c, '#d5d8d6'); for (let i = 0; i < 6; i++) k.b.box(.44, .1, 2.8, x - 1.1 + i * .44, y + 2.2 + Math.min(i, 5 - i) * .16, z, i % 2 ? '#e9e6e0' : ['#d98f8f', '#8fb7cf'][i >> 1 & 1]) }
    { const x = -446.2, z = -330.6; k.box(x, z, .9, 2.3, .9, '#5a4a86', .4, 0, true); k.box(x, z, .94, .35, .94, '#f1f0f4', .4, 2.3) }
    // 큰길 쪽 나무 마루와 난간. 서쪽은 땅과 맞닿는다
    { const top = Math.max(k.y(-469.5, -331.4) + .4, G + 3.1), ring: Point[] = [[-469.6, -332.7], [-450.6, -332.7], [-450.6, -330.2], [-469.6, -330.2]]; k.platform(ring, top, 'wood', '#5b3a2d', 5)
      for (let x = -469.4; x < -450.5; x += .5) k.b.box(.04, 3, .04, x, top - 1.55, -330.18, '#462c22'); const rail: Point[] = [[-469.5, -330.3], [-450.7, -330.3], [-450.7, -332.6]]; for (let i = 1; i < 3; i++) { const [a, c] = [rail[i - 1], rail[i]]; for (const u of [.4, .7, 1]) k.b.add(slab(a, c, .05, [top + u, top + u], [top + u + .05, top + u + .05]), '#2b2f31'); const n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2.1); for (let j = 0; j <= n; j++) k.b.box(.14, 1.15, .14, a[0] + (c[0] - a[0]) * j / n, top + .57, a[1] + (c[1] - a[1]) * j / n, '#1f2325'); k.solid((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.hypot(c[0] - a[0], c[1] - a[1]), .16, -Math.atan2(c[1] - a[1], c[0] - a[0]), top + 1.1, top - 3) } }
    // 녹슨 철판 담, 컨테이너 둘, 전봇대
    k.wall([[-452, -369.6], [-463, -371.6], [-470, -375.4]], 1.5, '#6f4232', { thick: .12, cap: '#5a3427' }); k.box(-447.8, -367.4, 2.4, 2.5, 5, '#dfdcc0', 0, 0, true); k.box(-446.58, -367.4, .05, .8, 2.6, '#6d8084', 0, 1.1); k.box(-433.6, -341.4, 6, 2.5, 2.4, '#8f9a9e', .06, 0, true); for (const o of [-1.2, 1.4]) k.box(-433.6 + o, -342.64, 1, .8, .04, '#4d5a5e', .06, 1.1)
    for (const [x, z] of [[-445.2, -331], [-445.6, -369.8], [-272.6, -364.4]]) { const y = k.y(x, z); k.b.box(.28, 10.5, .28, x, y + 5.25, z, '#b7b5ad'); k.b.box(.1, .1, 2, x, y + 9.6, z, '#8b9092'); for (const o of [-.45, .45]) k.b.box(.5, .9, .5, x + .1, y + 8.6, z + o, '#9aa2a4'); k.solid(x, z, .3, .3, 0, y + 6, y - 1) }
    // 베이지 건물 넷
    cream(k, BACK, 14.8, 5, [[[.3, 1.6], [.58, 1.6], [.86, 1.1]], [[.14, .5], [.86, .9]], [[.2, 1.6], [.5, 1.6], [.8, 1.6]], [[.3, 1.1], [.7, 1.1]]], { gate: 1 })
    cream(k, WEST, 17, 5, [[[.25, 1.4], [.5, 1.4], [.75, 1.4]], [[.3, 1.1], [.7, 1.1]], [[.14, 1.5], [.38, 1.5], [.62, 1.5]], [[.5, .5]]], { tower: [10.6, 14.4, .1, 4.6], glass: [2] })
    cream(k, MID, 18.4, 5, [[[.25, 1.4], [.7, 1.4]], [[.2, .5], [.5, 1.2], [.8, .5]], [[.15, 1], [.45, 1.5], [.6, .35], [.68, .35], [.85, 1.6]], [[.3, 1], [.7, 1]]], { tower: [6, 9.8, 2, 6], glass: [2] })
    cream(k, EAST, 17.6, 5, [[[.2, 1.4], [.5, 1.4], [.8, 1.4]], [[.3, 1.2], [.7, 1.2]], [[.1, 1], [.3, 1.5], [.42, .35], [.58, .35], [.72, 1.5], [.9, 1]], [[.3, 1.2], [.7, 1.2]]], { tower: [9, 13, 1, 5], glass: [2] })
    // 건물 주차장 끝의 구멍 뚫린 타일 담
    for (const path of [[[-342, -325.4], [-330.6, -312.6], [-315, -300.2]], [[-295.4, -299.4], [-289, -296.6]]] as Point[][]) { k.wall(path, 1.05, '#cfc0a4', { thick: .22, cap: '#dfd4bd' }); for (let i = 1; i < path.length; i++) { const [a, c] = [path[i - 1], path[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]); for (let m = .5; m < d; m += .55) for (const u of [.35, .65]) k.box(a[0] + (c[0] - a[0]) * m / d, a[1] + (c[1] - a[1]) * m / d, .2, .16, .25, '#6f675a', yaw, u) } }
    // 큰길 북쪽 가드레일, 남쪽 쇠 난간과 나무판 담, 정문 쪽 막돌 담
    guard(k, beside(ROAD, 5.4)); guard(k, beside(FAR, 5.4)); k.fence(beside(ROAD, -5.3).slice(1, 9), 1, '#c5caca', 2.2)
    const low = beside(ROAD, -6.8).slice(2, 7); for (let i = 1; i < low.length; i++) { const [a, c] = [low[i - 1], low[i]], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2), at = (f: number): Point => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]; for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n), y0 = k.y(...p), y1 = k.y(...q); k.lean(p, q, .08, y0 + 1.25, y1 + 1.25, '#8f7f5e'); for (let u = .15; u < 1.2; u += .2) k.b.add(slab(p, q, .13, [y0 + u, y1 + u], [y0 + u + .15, y1 + u + .15]), u * 5 % 2 > 1 ? '#a08f6b' : '#978663') } }
    const rough = beside(ROAD, -6.8).slice(0, 3); for (let i = 1; i < 3; i++) { const [a, c] = [rough[i - 1], rough[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]); k.wall([a, c], 1.15, '#5f625f', { thick: .5 }); for (let j = 0; j < d * 3; j++) { const f = (j % (d * 1.5) + .5) / (d * 1.5), up = j < d * 1.5 ? .3 : .8; k.box(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, .56, .4, .6, ['#767a77', '#696d6b', '#83837d'][j % 3], -Math.atan2(c[1] - a[1], c[0] - a[0]) + Math.sin(j * 3) * .06, up - .2) } }
    { const [a, c] = [rough[0], rough[1]], m: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [(c[1] - a[1]) / d, -(c[0] - a[0]) / d], up: Point = n[0] * (43 - m[0]) + n[1] * (-364 - m[1]) > 0 ? n : [-n[0], -n[1]]; k.sign('Elfenheim', m[0] + up[0] * .34, m[1] + up[1] * .34, .8, .8, Math.atan2(up[0], up[1]), '#c99a45') }
  },
}
