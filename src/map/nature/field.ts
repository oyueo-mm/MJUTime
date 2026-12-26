import { SOFT } from '../ink'
import type { Point } from '../campus'
import * as THREE from 'three'
import { slab, type Survey } from '../works'
import type { Kit, Yard } from '../yards'
import { bus } from './outer'
import { grove, line, row, type Tree } from './draw'
import { close, goals, tower } from './goals'
import { net } from './net'
import { LONG, SMALL, small } from './pitch'

/** 소운동장(2026년 9월 인조잔디 축구장)과 그 동쪽 흙 주차장. 경기장 자리와 크기는 준공식 영상에서 풀었고(`pitch.ts`), 울타리와 문은 2025년 거리뷰, 서쪽 계단과 초록 울타리는 준공식 사진. 높이는 거리뷰와 영상으로 어림 */
const WEST_SIDE = -38
/** 서쪽 찻길가 초록 철망: 북서쪽 계단 위에서 남서쪽 끝까지 */
const VERGE: Point[][] = [[small(-43.4, WEST_SIDE), small(-20, WEST_SIDE), small(6, WEST_SIDE - .6), small(24, WEST_SIDE), small(32, -35), small(44, -31.6)]]
/** 북쪽 찻길가 철망, 문 양쪽. 문은 동북동을 본다 */
const NORTH: Point[][] = [[small(-48.6, WEST_SIDE), [8.6, 134.6], [16, 136.2], [24, 139.6], [39, 149.2], [46.1, 154.1]], [[47.9, 158.3], [52, 164], small(-52.6, 31.2)]]
/** 동쪽 철망과 아래쪽 초록 바람막이 */
const EAST: Point[] = [small(-52.6, 31.2), small(50.4, 31.2)]
const YARD: Point[] = [[64.4, 174], [69, 184], [69, 193], [65.6, 202], [59.6, 209], [55, 210], [50.4, 207.6], [44, 214], [32, 224.4], [24.6, 227.6], [27, 221], [36.6, 211.6], [43, 200], [48.6, 192], [57, 181.4]]
/** 서쪽 비탈 계단: 배수로 옆에서 찻길가 문까지 */
const STEP = { foot: small(-46, -29.9), top: small(-46, -38.2), w: 4 }

export const fieldPads: Survey[] = [
  { ring: SMALL, from: [67, 164], soft: 5.5, spots: [[-44, -26], [-44, 26], [0, -26], [0, 0], [0, 26], [44, -26], [44, 26]].map(([u, v]): [number, number, number] => [...small(u, v), 1.5]) },
  { ring: [[60, 172], ...YARD.slice(0, 1), [71.6, 184], [71.6, 193], [68, 203], [61, 211.6], [52, 211], [33, 226.6], [23, 229.4], [25.4, 220], [35.4, 210.6], [42, 199], [47.6, 191], [56, 180]], from: [67, 164], soft: 3, spots: [[62, 174, -.2], [66, 180, -.4], [64, 200, -.6], [55, 206, -.6], [48, 200, -.6], [35, 217, -.6], [26, 225, -.5], [54, 188, -.5]] },
]
/** 세로로 쓴 흰 간판 */
function upright(text: string, w: number, h: number, x: number, y: number, z: number, yaw: number) {
  const paper = document.createElement('canvas'), all = [...text.replace(' ', '')]; paper.width = Math.round(w * 200); paper.height = Math.round(h * 200); const c = paper.getContext('2d', SOFT)!; c.fillStyle = '#eff0ec'; c.fillRect(0, 0, paper.width, paper.height); c.fillStyle = '#26302c'; c.textAlign = 'center'; c.textBaseline = 'middle'
  const step = paper.height * .94 / all.length; c.font = `700 ${Math.min(step * .86, paper.width * .72)}px "Malgun Gothic",sans-serif`; all.forEach((char, i) => c.fillText(char, paper.width / 2, paper.height * .03 + step * (i + .5)))
  const map = new THREE.CanvasTexture(paper); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .9 })); mesh.position.set(x, y, z); mesh.rotation.y = yaw; return mesh
}
/** 테니스장 들머리의 단층 벽돌 건물. 길 쪽은 창과 붉은 벽돌 밑단, 위는 회색 칠이 벗겨진 벽돌 띠. 뒤쪽은 어림 */
function brick(k: Kit) {
  const { b } = k, N: Point = [-56.3, 190.5], U: Point = [-.574, .819], V: Point = [.819, .574], L = 18.7, W = 9.4, G = k.y(-59, 192), yaw = -Math.atan2(U[1], U[0]), at = (m: number, o: number): Point => [N[0] + U[0] * m + V[0] * o, N[1] + U[1] * m + V[1] * o]
  const part = (m0: number, m1: number, o0: number, o1: number, y0: number, y1: number, tone: string) => { const [x, z] = at((m0 + m1) / 2, (o0 + o1) / 2); b.box(m1 - m0, y1 - y0, Math.abs(o1 - o0), x, G + (y0 + y1) / 2, z, tone, yaw) }
  part(0, L, .5, W, -6, 2.7, '#cdb597'); part(-.02, L + .02, .44, W + .02, -.5, .95, '#a9604a'); part(-.3, .02, .1, W, 2.7, 4.5, '#b9babb'); part(-.3, L + .3, 0, W + .3, 2.7, 4.5, '#b9babb'); part(-.4, L + .4, -.1, W + .4, 2.55, 2.72, '#c9c5ba'); part(-.4, L + .4, -.1, W + .4, 4.5, 4.62, '#c6c8c4')
  for (let i = 0; i < 26; i++) { const m = (i * 7.31) % (L - 1), h = 2.85 + (i * .47) % 1.5; part(m, m + .5 + i % 3 * .3, -.03, .02, h, h + .09, '#a2563f') } for (let i = 0; i < 14; i++) { const o = .4 + (i * 3.7) % (W - 1.2), h = .6 + (i * .83) % 3.6, [x, z] = at(-.32, o); b.box(.05, .09, .6, x, G + h, z, '#a2563f', yaw) }
  part(1.4, 4.4, .38, .5, 1.5, 2.3, '#e8ebe9'); for (const m of [1.5, 2.95]) part(m, m + 1.35, .34, .5, 1.58, 2.22, '#4d666a')
  for (const m of [5.6, 8.2, 10.6]) { part(m, m + 1.9, .38, .5, 1, 2.45, '#e8ebe9'); for (const [i, j] of [[0, 0], [.95, 0], [0, .72], [.95, .72]]) part(m + .07 + i, m + .9 + i, .34, .5, 1.05 + j, 1.7 + j, '#4d666a') }
  // 남쪽 끝벽: 창 셋과 세로 간판 셋, 모서리의 흰 홈통
  for (const [o, w] of [[3, 1.7], [5.4, 1.2], [7.3, 1]]) { part(L - .02, L + .1, o, o + w, 1, 2.45, '#e8ebe9'); for (const i of [0, 1]) for (const j of [0, .72]) part(L, L + .14, o + .07 + i * w / 2, o + w / 2 - .05 + i * w / 2, 1.05 + j, 1.7 + j, '#4d666a') }
  for (const [o, w, text] of [[.85, .34, '용인시테니스협회'], [1.5, .3, '용정테니스클럽'], [2.1, .24, '용인시 이순테니스회']] as const) { part(L, L + .06, o, o + w, .95, 2.6, '#eff0ec'); const [x, z] = at(L + .075, o + w / 2); k.out.push(upright(text, w, 1.65, x, G + 1.775, z, yaw + Math.PI / 2)) }
  part(L + .02, L + .14, .1, .22, 0, 4.1, '#eceeec')
  part(13.6, 17.8, .36, .5, 0, 2.5, '#2f4a48'); for (const m of [13.6, 15, 16.4, 17.7]) part(m, m + .1, .3, .5, 0, 2.5, '#3f8f86'); k.blocks.push({ ring: [at(-.3, 0), at(L + .3, 0), at(L + .3, W + .3), at(-.3, W + .3)], top: G + 4.6, bottom: G - 6 })
}
export const field: Partial<Yard> = {
  floors: [
    // 벽돌 건물 앞 블록 길과 옆 주차 자리
    { ring: [[-60.5, 184.4], [-54.6, 186.6], [-57.4, 190.4], [-68.2, 206], [-60, 212], [-63.6, 217.6], [-72, 224], [-80, 226], [-83, 220], [-76, 209], [-70, 198]], look: 'brick' }, { ring: [[-54.6, 186.4], [-50, 183.4], [-45.6, 187], [-47.6, 189.4], [-51.6, 189], [-55.6, 190]], look: 'grass' }, { ring: [[-50, 183.4], [-44, 179.4], [-39.6, 184.6], [-47.6, 195.4], [-55.8, 190.2], [-51.6, 189], [-47.6, 189.4], [-45.6, 187]], look: 'asphalt' },
    { ring: SMALL, look: 'grass' }, { ring: [[50.6, 152.4], [54.4, 157], [47.9, 158.3], [39.6, 163.4], [36.6, 158.4], [46.1, 154.1]], look: 'lot' },
    { ring: [[62, 169], [69, 167.6], [73, 170], [68.6, 178], [62.6, 176]], look: 'lot' }, { ring: YARD, look: 'stone' },
  ],
  // 잔디 둘레의 콘크리트 배수로와 쇠 뚜껑
  lines: [...[[small(-45.4, -29.7), small(50, -29.7)], [small(-52, 30.9), small(50, 30.9)]].flatMap(p => [line(p, .72, '#cfccc3'), line(p, .42, '#8b9194')]), line([small(50.2, -29.6), small(50.2, 30.9)], .3, '#cfccc3')],
  clear: [[[-56, 182], [-40, 178], [-38, 190], [-56, 214], [-70, 222], [-78, 216], [-62, 188]], SMALL, [small(-50, -39.4), small(-50, -29), small(50, -29), small(44, -33), small(30, -38)], YARD, [[36, 158], [46, 150], [52, 152], [54, 158], [42, 166]], [small(-52, 30), small(-52, 34), small(50, 34), small(50, 30)], [[60, 168], [74, 166], [72, 180], [62, 180]]],
  trees: [[-49.4, 186.6, 5, 3], [-67.4, 197, 0, 1.4], [-72, 199, 3, 1.4], [-77, 200, 0, 1.4], [-73.6, 199, 4, 1.4], [-82, 210, 0, 1.4], [-82, 203.6, 0, 1.3], [-86, 203, 3, 1.4], ...row(small(-6, 34.8), small(48, 34.8), 7, 0, 1.55), [58.4, 168.4, 1, 1], [62.4, 167.6, 1, .8], ...grove([[74, 176], [80, 190], [74, 206], [64, 214], [70, 204], [73, 192], [71, 180]], 3, [4, 4, 0], 1.3)].filter(([x, z]) => Math.hypot(x - 33.9, z - 210.4) > 1) as Tree[], // 벽에 붙어 뿌리가 뜨는 한 그루는 뺀다
  build: k => {
    brick(k); k.box(-61.6, 185.4, .5, 1.9, .14, '#2d5fa8', 1.99, .2); k.box(-61.6, 185.4, .52, .4, .16, '#eef1f1', 1.99, 1.7)
    // 서쪽과 북쪽 찻길가 철망, 동쪽 철망
    for (const p of VERGE) k.fence(p, 2.6, '#3fa65c', 2.8); net(k, VERGE, 2.5, '#3f9f63', .26)
    for (const p of NORTH) k.fence(p, 3.5, '#8a9693', 3); net(k, NORTH, 3.4, '#7f9a8d', .2)
    k.fence(EAST, 3.7, '#6f8a7c', 3.4); net(k, [EAST], 3.6, '#5f8a74', .2)
    { const n = 20, at = (i: number): Point => [EAST[0][0] + (EAST[1][0] - EAST[0][0]) * i / n - .1, EAST[0][1] + (EAST[1][1] - EAST[0][1]) * i / n - .07]; for (let i = 0; i < n; i++) { const a = at(i), c = at(i + 1), ya = k.y(...a), yc = k.y(...c); k.b.add(slab(a, c, .03, [ya + .32, yc + .32], [ya + 1.3, yc + 1.3]), i % 2 ? '#1f7f51' : '#218556') } }
    // 철망은 걸어서 지나지 못한다
    for (const p of [...VERGE, ...NORTH, EAST]) for (let i = 1; i < p.length; i++) { const [a, c] = [p[i - 1], p[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.ceil(d / 6); for (let j = 0; j < n; j++) { const f = (j + .5) / n, x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, y = k.y(x, z); k.solid(x, z, d / n, .12, -Math.atan2(c[1] - a[1], c[0] - a[0]), y + 2.6, y - 1.5) } }
    // 북동쪽 두 짝 쇠문: 열어 둔다
    for (const [p, q] of [[[46.1, 154.1], [43.8, 153.6]], [[47.9, 158.3], [45.6, 159.4]]] as [Point, Point][]) { const y = k.y(...p); k.b.box(.2, 4, .2, p[0], y + 2, p[1], '#8f999b'); k.solid(p[0], p[1], .3, .3, 0, y + 3, y - 1); k.fence([p, q], 3.2, '#7d8788', 1.2); net(k, [[p, q]], 3.1, '#7f9a8d', .2) }
    // 서쪽 비탈의 넓은 콘크리트 계단
    { const { foot, top, w } = STEP, y0 = k.y(...foot), y1 = k.y(...top), d = Math.hypot(top[0] - foot[0], top[1] - foot[1]), n = Math.max(8, Math.round((y1 - y0) / .185)), yaw = Math.atan2(foot[0] - top[0], foot[1] - top[1]); k.way([small(-46 - w / 2, -29.9), small(-46 + w / 2, -29.9), small(-46 + w / 2, -38.2), small(-46 - w / 2, -38.2)], (x, z) => y0 + (y1 - y0) * Math.max(0, Math.min(1, ((x - foot[0]) * (top[0] - foot[0]) + (z - foot[1]) * (top[1] - foot[1])) / d / d))); k.tiers(...foot, w, n, d / n, (y1 - y0) / n, yaw, '#a9a79e', 1.1, y0) }
    // 골대 둘
    { const { fine, close: shut } = close(k, small(0, 0)); goals(k, fine, [-1, 1].map(s => { const [x, z] = small(s * LONG / 2, 0), [bx, bz] = small(s * (LONG / 2 + 1), 0); return { at: [x, z], back: [bx - x, bz - z], w: 7.32, h: 2.44, deep: 1.9 } })); shut() }
    // 조명탑. 서쪽 하나는 영상에서 자리를 풀었고 발치에 분전함 둘이 있다. 나머지는 항공사진
    for (const [x, z] of [small(-19, -30.6), small(26.5, -30.8), [42.4, 193.4], [13.6, 235.6]] as Point[]) tower(k, x, z, .95, 12.5, 3.4)
    for (const [x, z] of [[-65.4, 216.6], [-74.6, 229]] as Point[]) tower(k, x, z, .95, 11.5, 2.6)
    for (const [u, w] of [[-17.6, .8], [-20.4, .55]]) { const [x, z] = small(u, -30.9); k.box(x, z, w, 1.3, .5, '#b9b29c', .944, .12, true); k.box(x, z, w + .2, .14, .7, '#a7a49a', .944) }
    // 주차장의 흰 가건물 두 채와 버스
    { // 골판 벽 가건물: 주차장 쪽에 창 하나와 문 하나
      const [x, z, w, d] = [47.6, 198.8, 6.4, 4.4], put = (m: number, o: number, wide: number, tall: number, deep: number, tone: string, up: number) => k.box(x + Math.cos(.73) * m + Math.sin(.73) * o, z + Math.sin(.73) * m - Math.cos(.73) * o, wide, tall, deep, tone, -.73, up)
      k.box(x, z, w, 2.7, d, '#c9ccca', -.73, 0, true); k.box(x, z, w + .24, .2, d + .24, '#8e9496', -.73, 2.66); for (const e of [-1, 1]) for (let m = -w / 2 + .1; m < w / 2; m += .2) put(m, e * (d / 2 + .02), .08, 2.6, .05, '#b4b8b7', .04)
      const o = d / 2, hole = '#3d484c', white = '#eceeed'
      put(2.2, o + .03, 1, 2.12, .1, white, .04); put(2.2, o + .05, .84, .9, .1, hole, 1.14); put(2.2, o + .07, .05, .9, .1, white, 1.14)
      put(.5, o + .03, 1.7, 1, .1, white, 1.06); for (const m of [.1, .9]) put(m, o + .05, .7, .84, .1, hole, 1.14)
      put(-1.9, o + .03, 1, 2.05, .1, '#59605f', .04); put(-1.9, o + .05, .86, 1.95, .1, '#2c3335', .06); put(-.6, o + .35, 4.1, .06, .7, '#9fc0ba', 2.28)
    }  k.box(39.8, 206.4, 13, 2.6, 2.9, '#dfe5e1', .91, 0, true); k.box(39.8, 206.4, 13.2, .12, 3.1, '#c3cbc7', .91, 2.6)
    bus(k, 65, 188.6, -1.84, '#eceeee', '#3f6fa8')
  },
}
