import type { Point } from '../campus'
import type { Kit, Yard } from '../yards'
import { Sheets } from '../library'
import { masonry } from '../masonry'
import { roster } from '../plate'
import { grove, row, type Tree } from './draw'
import { balustrade } from './myeongjin'

/** 세거리 안내판 두 장의 줄. 실제 글은 읽지 못해 이 길에서 갈라지는 건물의 번호와 이름으로 채웠다(지음) */
const NEAR_HERE: [string, string][] = [['1', '학생회관'], ['2', '창조예술관'], ['3', '명진당'], ['4', '제1공학관'], ['5', '제5공학관'], ['7', '체육관'], ['21', '학생복지관'], ['22', '60주년채플관']]
const FARTHER: [string, string][] = [['6', '체육문화관'], ['8', '제2공학관'], ['9', '함박관'], ['12', '디자인조형센터'], ['13', '제4공학관'], ['16', '방목기념관'], ['17', '산학협력관'], ['18', '공동실험동'], ['19', '제3공학관'], ['23', '차세대과학관'], ['30', '명현관']]

/** 명진당 앞 공원 명원과, 명진당을 두른 테라스 */
/** 꺾인 점을 부드럽게 이은 가운데 줄 */
export const curve = (p: Point[]): Point[] => p.flatMap((b, i) => { if (!i) return [b]; const a = p[i - 1], z = p[i - 2] ?? a, c = p[i + 1] ?? b, n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)), on = (k: 0 | 1, t: number) => .5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t * t * t); return Array.from({ length: n }, (_, j): Point => [on(0, (j + 1) / n), on(1, (j + 1) / n)]) })
/** 가운데 줄을 따라 이어진 폭 w짜리 띠 하나 */
export const ribbon = (p: Point[], w: number): Point[] => { const side = (d: number) => p.map((q, i): Point => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [q[0] - (c[1] - a[1]) / l * d, q[1] + (c[0] - a[0]) / l * d] }); return [...side(w / 2), ...side(-w / 2).reverse()] }
/** 명원의 길. 줄과 이음새는 항공사진에서 땄다. 끝은 모두 보도나 다른 길에 닿는다.
 * slab 잔돌 위에 판돌을 가로로 깐 길, step 잔디에 놓은 디딤돌(바탕은 잔디 그대로), dirt 밟혀 다져진 흙길, bark 소나무 사이 흙길 */
type Way = { way: Point[]; w: number; as: 'slab' | 'step' | 'dirt' | 'bark' }
export const WAYS: Way[] = ([
  // 서쪽 길가 보도에서 가운데를 지나 큰길 돌계단 위까지
  { way: [[51.8, -162], [55, -159.4], [59, -155.6], [65, -151.6], [70.4, -149.6], [75.6, -146.2], [80.4, -141.8], [86, -139.8], [90.4, -137.2], [94, -134.2], [98.6, -132.8], [103.4, -133.4], [108, -135.4], [112.6, -137.6]], w: 2, as: 'slab' },
  // 가운데에서 떨기 사이 곧은 길, 북쪽 마당, 돌담 앞까지
  { way: [[94.6, -134.4], [94.9, -138.6], [96.2, -143.6], [99, -146.4]], w: 1.5, as: 'slab' }, { way: [[99, -146.4], [97, -151], [94.8, -155.6], [92.8, -159], [92.4, -162.6]], w: 1.1, as: 'step' }, { way: [[96.2, -143.6], [92.6, -145.6], [88.6, -146.6]], w: 1.1, as: 'step' },
  // 세거리 모퉁이에서 벽돌 마당으로 밟힌 풀길. 2025년 거리뷰에서는 잔디에 묻혀 희미하다
  { way: [[92.4, -178.4], [96, -175], [97.6, -171], [96, -166.6], [92.4, -163.6], [90, -164.6]], w: 1.3, as: 'dirt' },
  // 남서쪽 찻길에서 들어와 가운데로, 둥근 언덕을 끼고 남쪽으로
  { way: [[75.4, -122.3], [77.4, -123.2], [80.6, -124.6], [82.6, -126.8], [86.6, -129.4], [90.6, -131.6], [94, -134.2]], w: 1.5, as: 'slab' }, { way: [[81.4, -125.2], [83.4, -121.8], [86.8, -118.8], [90.8, -117], [96, -115.4], [101, -113.4], [105.2, -112.2]], w: 1.1, as: 'step' },
  // 가운데에서 동쪽을 돌아 남쪽 찻길로
  { way: [[100.8, -133], [102.4, -128.8], [106, -126.6], [108, -122.6], [107, -117], [105.2, -112], [104.4, -107.4], [100, -103.8], [95, -102], [90, -102.8], [87.6, -103.7], [85.7, -104.4]], w: 1.5, as: 'step' },
  // 소나무 사이
  { way: [[106, -126.6], [111, -124.4], [115.6, -121], [117.4, -116], [116, -110.4], [110, -105.2], [104, -106.6]], w: 1.2, as: 'bark' }, { way: [[112.6, -137.6], [116, -134.6], [119.8, -130.2], [121, -126], [118.6, -122.4], [116, -120.4]], w: 1.2, as: 'bark' },
] as Way[]).map(l => ({ ...l, way: curve(l.way) }))
/** 큰길 보도에서 잔디 비탈을 오르는 돌판 계단 */
const CLIMB = curve([[128.4, -135.8], [123, -137.6], [118, -139.2], [112.6, -137.6]])
const off = (x: number, z: number) => Math.min(...[...WAYS.map(l => l.way), CLIMB].flatMap(l => l.map(p => Math.hypot(p[0] - x, p[1] - z))))
const disc = (x: number, z: number, r: number): Point[] => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * r, z + Math.sin(i * Math.PI / 6) * r])
/** 테라스 윤곽. 앞 두 점이 찻길 쪽 벽돌담, 마지막 변이 공원 쪽 돌담 */
export const TERRACE: Point[] = [[141.5, -117], [163.2, -83], [159.9, -80.9], [165.6, -71.9], [166.1, -72.2], [169.2, -74.2], [171, -71.4], [168, -66], [163.9, -61.1], [137, -103.6], [102.6, -82], [103, -93.6]]
/** 테라스와 명진당 바닥 높이를 재는 자리 */
export const FLOOR_AT: Point = [118, -56]
/** 테라스 바닥에서 마당 쪽 정문 단까지 */
export const PLINTH = .75

export const myeongwon: Partial<Yard> = {
  floors: [
    ...WAYS.filter(l => l.as !== 'step').map(({ way, w, as }) => ({ ring: ribbon(way, w), look: as === 'bark' ? 'tan' as const : as === 'dirt' ? 'turf' as const : 'sand' as const })), { ring: disc(87.6, -147, 2.9), look: 'sand' }, { ring: disc(94.4, -134.2, 1.9), look: 'sand' },
    { ring: [[86, -168], [91, -167.6], [92.6, -163.4], [87, -162.2]], look: 'brick' }, { ring: [[86, -160.4], [90, -160], [89.4, -155.6], [86, -156.2]], look: 'brick' },
  ],
  clear: [[[56, -160], [90, -188], [101, -187], [142, -118], [168, -66], [165, -62], [104, -82], [92, -93]]],
  trees: [
    // 언덕의 둥근 관목과 잎나무. 항공사진 자리 그대로
    ...([[60, -166, 1, 0.55], [62.5, -164, 0, .7], [65, -169, 0, .75], [67.5, -167, 1, 0.60], [56.6, -158, 0, .8], [64, -155.5, 4, .9], [75, -163.5, 0, .85], [79, -160.4, 1, 0.50], [82, -156, 0, .9], [78, -154.6, 1, 0.55], [86, -169.6, 0, .8], [84, -164, 4, 1.4], [94.6, -169, 0, .9], [89.6, -172, 1, 0.65], [79, -180, 1, 0.50], [73, -176, 1, .8], [88, -180, 4, .9], [84, -181, 0, .65], [87, -178, 0, .65], [98.8, -185.6, 8, 1.55], [95, -152, 0, .9], [77, -149, 1, 0.60], [70, -146, 8, .8], [94, -143, 1, 0.65], [97.4, -140, 4, 1.2], [105.6, -141, 1, 0.55], [69, -134, 0, .95], [82, -135, 0, .8], [84, -138, 1, 0.60], [91.6, -130.6, 4, 1.5], [95.6, -128, 0, .8], [76.4, -124.6, 1, 0.50], [77.6, -118.8, 1, 0.55], [94, -115, 1, .85], [92, -107, 0, .8], [91, -102.6, 4, 1.3], [108.6, -107.4, 0, .7], [112, -108, 0, .7], [106, -154.4, 1, 0.65], [108.4, -151, 0, .7], [100, -123, 1, .7], [87.6, -157.8, 0, .75], [72, -157, 1, .75], [84, -112, 1, .8]] as [number, number, 0 | 1 | 4 | 8, number][]),
    ...row([98.8, -164.5], [118.6, -138.4], 5, 8, 1.1), ...grove([[89.4, -185.6], [90.9, -185.6], [90.2, -181.4], [88.6, -181.4]], 1, [4], .5), ...grove([[93.6, -185.6], [96, -185.2], [95.2, -181.4], [93, -181.4]], 1, [4], .5), [97, -95, 3, 1.3],
    // 벽돌담 옆 비탈의 둥글게 다듬은 소나무와 향나무
    ...([[113, -142], [114.8, -139.8], [117, -138], [118.8, -135.8], [121, -134], [122.8, -131.6], [125, -129.4], [127.6, -127.4], [115.4, -133], [118, -130.4], [113.6, -128], [122.4, -126.8], [125.4, -124.6], [129, -124.4], [117.4, -125], [111.6, -121.6], [113, -117.8], [114, -113.4], [131.8, -121.6], [134.6, -118.6], [120, -120.6], [124.6, -118.4], [128.4, -114.6], [122, -112.6], [118, -117]] as Point[]).map(([x, z], i): [number, number, 5 | 6, number] => [x, z, i % 4 === 1 ? 5 : 6, .78 + i % 3 * .09]),
    // 길가 잔디의 띄엄띄엄 선 나무와 돌계단 옆 비탈의 낮은 떨기(2025년 거리뷰, 자리는 어림)
    [109.4, -159.6, 0, .95], [102.4, -169.4, 8, .95], [104, -160.4, 0, .85], [115.4, -148.6, 0, .9], [96.6, -174.6, 0, .85], ...grove([[132, -132.6], [130.6, -134.4], [122, -135], [116, -136.6], [113, -135], [116, -131], [124, -129], [130.4, -128.4]], 1.5, [4], .85), ...grove([[121, -141.6], [115, -142], [110, -140.4], [108, -145], [113, -147.4], [119, -145]], 2.4, [4], .55),
    // 돌담 위 덤불
    ...row([138.6, -119.6], [129.4, -134], 7, 4, .72), ...row([135.4, -117], [127.4, -129.4], 5, 4, .62), ...row([130.6, -117.6], [120, -132], 6, 4, .78), ...row([126, -116], [114, -130.6], 5, 4, .7), ...row([119.6, -114.4], [111, -125], 4, 4, .75),
  ].filter(([x, z, kind, size]) => off(x!, z!) > (kind === 4 ? .8 + size! * .55 : 1.15)) as Tree[],
  hedges: [{ line: disc(98.2, -161.6, 2.2).map(([x, z]): Point => [x, -161.6 + (z + 161.6) * .62]), size: .5 }, { line: [[84, -142], [88.6, -139.8]], size: .5 }, { line: [[93.4, -143.4], [92.4, -139.2]], size: 1 }, { line: [[98, -142.6], [96.8, -138.6]], size: 1 }, { line: [[101.6, -138.6], [102.6, -136]], size: .8 }, { line: [[84.4, -119.4], [87.6, -116.6], [91, -115]], size: .5 }, { line: [[113.6, -106.6], [119.4, -110.2]], size: .6 }, { line: [[81, -128.6], [76, -131.8]], size: .6 }, { line: [[80.4, -114.4], [85, -107.6]], size: .6 }],
  build: k => {
    // 세거리 모퉁이: 하늘색과 남색 안내판, 잔디의 돌
    for (const [x, w, h, tone] of [[97.95, .68, 1.75, '#2f9fd6'], [97.25, .64, 2.05, '#1f58a8']] as [number, number, number, string][]) { const z = -186.9, y = k.y(x, z); k.b.box(w, .14, .34, x, y + .07, z, '#8e8f8c'); k.b.box(w, h, .16, x, y + .14 + h / 2, z, tone); for (const s of [1, -1]) { const face = roster(w > .66 ? NEAR_HERE : FARTHER, w - .04, h - .04, tone); face.position.set(x, y + .14 + h / 2, z + s * .105); if (s < 0) face.rotation.y = Math.PI; k.out.push(face) } k.solid(x, z, w, .3, 0, y + h, y - 1) }
    // 모퉁이에서 떨기 사이로 오르는 낮은 돌계단. 칸수는 어림
    for (let i = 0; i < 11; i++) k.box(92.2 - i * .09, -186 + i * .78, 2.5, .13, .5, i % 2 ? '#a69a86' : '#b3a893', .03)
    k.rocks([[98.4, -177.4], [99.4, -176.9]], .62, '#a3a39c')
    const low = k.y(...FLOOR_AT) + .15, black = '#4a5357', stone = '#bfc1bd'
    // 테라스: 바닥, 검은 난간, 벽돌담 위 흰 이빨 무늬
    k.platform(TERRACE, low, 'granite', stone, 7)
    const edge = (a: Point, c: Point) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = -Math.atan2(c[1] - a[1], c[0] - a[0]), at = (m: number): Point => [a[0] + (c[0] - a[0]) * m / d, a[1] + (c[1] - a[1]) * m / d]; const [mx, mz] = at(d / 2)
      k.b.box(d, .13, .34, mx, low + .82, mz, black, t); k.b.box(d, .1, .38, mx, low + .05, mz, black, t)
      for (let m = .12; m < d; m += .5) { const p = at(m); k.b.box(.17, .7, .24, p[0], low + .42, p[1], black, t) } // 거리뷰: 0.5m마다 기둥, 높이 0.9m
      k.solid(mx, mz, d, .3, t, low + 1.2, low - 1) }
    // 남쪽 모퉁이는 가는 쇠 난간
    const rail = (a: Point, c: Point) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), t = -Math.atan2(c[1] - a[1], c[0] - a[0]), n = Math.max(1, Math.round(d / 1.2)), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; for (const h of [.35, .68, 1.02]) k.b.box(d, .05, .05, mx, low + h, mz, '#9aa09f', t); for (let i = 0; i <= n; i++) k.b.box(.05, 1.02, .05, a[0] + (c[0] - a[0]) * i / n, low + .51, a[1] + (c[1] - a[1]) * i / n, '#9aa09f', t); k.solid(mx, mz, d, .3, t, low + 1.1, low - 1) }
    // 길가 벽돌담: 붉은 벽돌 줄이 보이는 겉
    { const s = new Sheets(), skin = (a: Point, c: Point, o: number) => { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [-(c[1] - a[1]) / d * o, (c[0] - a[0]) / d * o]; s.band([[a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]]], low - 5, low - .02, 'redbrick') }
      skin(TERRACE[1], TERRACE[0], .135); skin(TERRACE[2], TERRACE[1], .115); k.out.push(...s.finish()) }
    edge(TERRACE[0], TERRACE[1]); edge(TERRACE[1], TERRACE[2]); balustrade(k, TERRACE[11], TERRACE[0], low, 4.2, [12.2, 14.8]); edge([159.9, -80.9], [165.6, -72]); rail([168.1, -73.5], [169.2, -74.2]); rail([169.2, -74.2], [171, -71.4]); rail([171, -71.4], [168.6, -67])
    // 도서관으로 오르는 벽돌 계단과 회색 옆벽
    { const v: Point = [.535, .845], a: Point = [163.2, -78.7], run = 7.1, y0 = k.y(164, -80.6), n = Math.max(8, Math.round((low - y0) / .165)); for (let i = 0; i < n; i++) { const m = (i + .5) * run / n, top = y0 + (low - y0) * (i + 1) / n; k.box(a[0] + v[0] * m, a[1] + v[1] * m, 3, top - y0 + 1.5, run / n + .01, i % 2 ? '#8a5445' : '#96604f', .564, -1.5, true, y0) }
      const s: Point = [164.7, -79.6], e: Point = [168.7, -73.2]; k.lean(s, e, .35, y0 + .5, low + .9, '#565c60', undefined, { cap: '#7b8084', from: y0 - 1.6 }) }
    // 비탈을 받친 거친 돌담 두 단
    { const s = new Sheets(), { stone } = masonry(k, s), out = (p: Point) => k.y(p[0] + 3, p[1] - 1.8)
      stone([[140.8, -118.8], [137, -125], [133.2, -131.4]], p => out(p) + 1.2, p => k.y(...p) - 1.4, .5, 'field'); stone([[134.4, -115.6], [138, -117.6], [133, -123.6], [131, -126.8]], p => out(p) + 2.5, p => k.y(...p) - 1.6, .5, 'field')
      const a = TERRACE[0], c = TERRACE[11], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n: Point = [-(c[1] - a[1]) / d * .2, (c[0] - a[0]) / d * .2]; s.band([[a[0] + n[0], a[1] + n[1]], [c[0] + n[0], c[1] + n[1]]], p => k.y(...p) - 1, low, 'field'); k.out.push(...s.finish()) }
    // 둥근 생울타리 안의 흰 글자
    k.box(98.2, -161.9, 1.5, .8, .3, '#eeeeea', .5, .25, true); k.sign('明園', 98.12, -162.06, 1.3, .95, Math.PI + .5, '#f1f1ea'); k.sign('明園', 98.28, -161.74, 1.3, .95, .5, '#f1f1ea')
    // 큰길 보도에서 오르는 돌판 계단. 잔디 비탈에 한 장씩 깔렸다
    // 디딤돌: 네 귀가 저마다 땅을 따라 누운 납작한 돌. 비탈에서도 쐐기처럼 서지 않는다
    const stones = (p: Point[], gap: number, deep: number, wide: number, tones: string[], loose = 0) => { let left = gap / 2, n = 0; for (let i = 1; i < p.length; i++) { const [a, c] = [p[i - 1], p[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; for (; left < d; left += gap, n++) { const w = Math.sin(n * 2.4) * loose, tone = tones[n % tones.length], q = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([e, f], j): Point => { const r = Math.sin(n * 5.7 + j * 2.1) * loose * .7, m = left + e * deep / 2 + r * .6, o = w + f * wide / 2 + r; return [a[0] + u[0] * m - u[1] * o, a[1] + u[1] * m + u[0] * o] }), at = (j: number, up: number): [number, number, number] => [q[j % 4][0], k.y(...q[j % 4]) + up, q[j % 4][1]]
      k.face([at(0, .055), at(1, .055), at(2, .055), at(3, .055)], tone); for (let j = 0; j < 4; j++) k.face([at(j, .055), at(j, -.08), at(j + 1, -.08), at(j + 1, .055)], '#8d897d') } left -= d } }
    // 아래는 잔디에 띄엄띄엄 놓인 판돌, 위 절반은 폭이 넓은 낮은 단
    const lie = (p: Point[], gap: number, deep: number, wide: number, tones: string[]) => { let left = gap / 2, n = 0; for (let i = 1; i < p.length; i++) { const [a, c] = [p[i - 1], p[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d]; for (; left < d; left += gap, n++) { const at = (m: number, o: number, up: number): [number, number, number] => { const x = a[0] + u[0] * (left + m) - u[1] * o, z = a[1] + u[1] * (left + m) + u[0] * o; return [x, k.y(x, z) + up, z] }, D = deep / 2, W = wide / 2; k.face([at(-D, -W, .1), at(-D, W, .1), at(D, W, .1), at(D, -W, .1)], tones[n % tones.length]); k.face([at(-D, -W, .1), at(-D, W, .1), at(-D, W, -.05), at(-D, -W, -.05)], '#6f6a5f') } left -= d } }
    const half = CLIMB.findIndex(p => p[0] < 121); lie(CLIMB.slice(0, half + 1), 1, .55, 1.9, ['#cfcabd', '#bdb8ab', '#d6d1c5']); lie(CLIMB.slice(half), .72, .46, 3, ['#bdb6a5', '#aea797', '#c6bfae'])
    for (const { way, w, as } of WAYS) if (as === 'slab') stones(way, .82, .6, w - .1, ['#c6c2b6', '#b8b4a8', '#cdc9be', '#bfbbae']); else if (as === 'step') stones(way, .72, .52, w * .72, ['#bfbbaf', '#aeaa9e', '#c8c4b9'], .1)
    // 둥근 자리에 둘러 놓은 돌 의자
    for (let i = 0; i < 14; i++) { const r = i < 9 ? 2.3 : 1.15, a = i < 9 ? i * .698 : i * 1.257, x = 87.6 + Math.cos(a) * r, z = -147 + Math.sin(a) * r; k.box(x, z, .42, .4, .42, i % 2 ? '#8b877c' : '#9c988c', a, 0, true) }
    for (const [x, z] of [[126.4, -139.6]]) k.box(x, z, .16, .7, .16, '#8f9391', .3, 0, true)
    k.wall([[86.4, -162], [90.6, -161.2]], .6, '#b9b5aa')
    // 돌 의자와 돌, 등
    for (const [x, z, t] of [[90.4, -139.6, .5], [97.6, -136, 0], [99.6, -146.4, -1], [97, -150, 1], [101, -121, 1.3]]) k.slab(x, z, t, 1.8)
    // 찻길 옆 벤치 둘은 턱 안 풀밭에서 길을 본다. 나무 그늘에는 널을 깐 평상 둘(항공사진)
    for (const [x, z, t] of [[85.6, -107.3, -1.02], [88.2, -101.7, -1.02]]) k.bench(x, z, t)
    for (const [x, z, t] of [[92.8, -105, .35], [96.6, -105.8, .2]] as const) { const y = Math.max(k.y(x - .9, z), k.y(x + .9, z), k.y(x, z - .7), k.y(x, z + .7)), c = Math.cos(t), s = Math.sin(t); for (let i = 0; i < 9; i++) { const d = -.72 + i * .18; k.b.box(2.3, .05, .165, x + s * d, y + .4, z + c * d, i % 2 ? '#a67b52' : '#b0865c', t) } for (const d of [-.7, .7]) k.b.box(2.2, .1, .06, x + s * d, y + .33, z + c * d, '#7f5c3c', t); for (const a of [-1, 1]) for (const d of [-.6, .6]) k.b.box(.09, .75, .09, x + c * a + s * d, y, z - s * a + c * d, '#6d4e33', t); k.solid(x, z, 2.3, 1.6, t, y + .43, y - .6) }
    for (const [x, z] of [[69, -152.4], [84.4, -142.6], [101.6, -136], [107.6, -122], [97, -144.6], [80, -127]]) { const y = k.y(x, z); k.b.box(.22, .9, .22, x, y + .45, z, '#4a4d50'); k.b.box(.24, .14, .24, x, y + .78, z, '#e9e3cf') }
  },
}
/** 유리 정류장: 짙은 틀, 뒤 유리에 지도와 벽보, 팔걸이 긴 의자, 옆 안내판. 명진당 앞길과 나란하다 */
export function busStop(k: Kit, x: number, z: number, long = 6.2, flip = false) {
  const yaw = -Math.atan2(.844, .536), c = Math.cos(yaw), s = Math.sin(yaw), y = k.y(x, z), dark = '#3a3d40', at = (m: number, o: number): Point => [x + c * m + s * o, z - s * m + c * o], put = (m: number, o: number, w: number, h: number, d: number, up: number, tone: string) => { const [px, pz] = at(m, o); k.b.box(w, h, d, px, y + up + h / 2, pz, tone, yaw) }
  // 뒤(-)가 건물 쪽인지 찻길 쪽인지 맞춘다
  const back = (at(0, 1)[0] < x ? 1 : -1) * (flip ? -1 : 1)
  put(0, 0, long + .3, .12, 1.8, 2.5, dark); for (const m of [-long / 2, long / 2]) for (const o of [-.7, .7]) { put(m, o, .12, 2.5, .12, 0, dark); const [px, pz] = at(m, o); k.solid(px, pz, .2, .2, yaw, y + 2.5, y - 1) }
  for (const h of [.55, 2.36]) put(0, .7 * back, long, .06, .05, h, dark); for (const m of [-1, 0, 1]) put(m * long / 4, .7 * back, .05, 1.85, .05, .55, dark); // 뒤판은 맑은 유리라 틀만 보인다
  put(.1, .66 * back, 1.5, .9, .05, 1.3, '#cfd8c6'); for (const m of [-2.2, 2.2]) put(m, .66 * back, .8, .7, .05, 1.2, '#c7d5e2')
  { const [px, pz] = at(0, .7 * back); k.solid(px, pz, long, .1, yaw, y + 2.4, y - 1) }
  put(0, .3 * back, long - 1.4, .07, .45, .42, '#5a5f62'); for (const m of [-2.3, -.8, .8, 2.3]) put(m, .3 * back, .06, .7, .45, 0, dark)
  put(-long / 2 - .9, .2 * back, .9, 2.1, .14, .1, dark); put(-long / 2 - .9, .2 * back, .7, 1.4, .18, .6, '#d5e0de')
}
