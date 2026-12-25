import * as THREE from 'three'
import type { Point } from './campus'
import { STELE_YARD } from './monument'
import { inRing } from './geo'
import { brickWall, Sheets } from './library'
import { alleyHouses } from './alley'
import { laneHouses } from './lane'
import { masonry, mix } from './masonry'
import type { Kind } from './trees'
import { slab } from './works'
import { dormBack, dormCourt, dormLevel } from './dormyard'
import { dormSeats } from './dormseat'
import type { Floor, Kit } from './yards'

/** 생활관 뒤: 골목 옆 블록 옹벽과 숲, 후문과 벽돌 마당.
 *  자리는 항공사진과 거리뷰 여덟 방향에서 읽었다. 마당 안쪽 길은 나무에 가려 어림 */
const BLOCK: Point[] = [[-282.8, 166], [-282.8, 163.4], [-283.2, 161.6], [-284, 160.3], [-285.2, 159.5], [-286.7, 159.2], [-288.4, 159.3], [-297.3, 161.4], [-306.9, 164.2], [-313.6, 166]]
const BACK: Point[] = [[-284.6, 167], [-285.2, 163.4], [-286.4, 162.4], [-288, 162.6], [-296.6, 164.6], [-306, 167.4], [-312.6, 169.2]]
const GATE: [Point, Point] = [[-325.4, 199], [-325.4, 204.3]]
/** 뒤쪽 벽선과 바깥 방향 */
const REAR: [Point, Point] = [[-304.2, 205.4], [-312.6, 217.3]]

/** 뒷문 북쪽 네 층 집. 자리는 항공사진 */
const HOUSE: Point[] = [[-330, 185], [-320, 182], [-317.5, 191], [-328.5, 194]]

export const DORM_FLOORS: { ring: Point[]; look: Floor }[] = [
  { ring: [...BLOCK, [-314.6, 176], [-300, 176], [-298.6, 173.4], [-283.4, 171]], look: 'grass' },
  { ring: [[-325, 169.6], [-316.4, 167.4], [-316.1, 165.7], [-325, 168]], look: 'brick' }, { ring: [[-283.4, 158.4], [-270, 155.3], [-269.7, 153.6], [-283.6, 156.4]], look: 'slab' },
  { ring: [[-283.2, 168.6], [-280, 168.4], [-278.8, 172.6], [-275.6, 173.4], [-275.2, 176], [-281.4, 176], [-282.6, 173.6]], look: 'brick' },
  { ring: [[-326, 198.6], [-322.6, 195], [-319.4, 178], [-303, 177], [-299.2, 179], [-299.2, 191], [-303, 199], [-312, 200]], look: 'asphalt' },
  { ring: [[-333.4, 180], [-319, 176.8], [-317.2, 191], [-317, 194.6], [-322.6, 196], [-326, 199.4], [-333, 199.4]], look: 'asphalt' },
  { ring: [[-318.8, 178.4], [-306, 177.4], [-305.4, 183], [-308, 186], [-311.6, 191.4], [-312.6, 197.4], [-316.8, 199.4], [-321.8, 198.4], [-316.8, 194.6], [-317, 190.6]], look: 'shade' },
  // 동쪽: 찻길이 끝난 뒤 건물을 따라가는 돌마당과 나무 밑
  { ring: [[-273.6, 217], [-270, 208], [-268, 198], [-267.4, 184], [-261.4, 172], [-272.4, 174.4], [-273.4, 186], [-273.6, 200], [-275, 211.4]], look: 'shade' },
  { ring: [[-282, 173.4], [-272.8, 174.4], [-273.6, 186], [-273.8, 200], [-275, 212], [-276.6, 219.4], [-281, 219.8], [-283.8, 215], [-285.8, 212.6], [-287, 209], [-284.6, 204.5], [-281.2, 195.2], [-280.3, 182.3]], look: 'slab' },
  { ring: [[-285.2, 213], [-280, 213], [-279, 219.6], [-282, 220.6], [-285.4, 216.4]], look: 'slab' },
  { ring: [[-283.4, 210.6], [-275, 212.6], [-275.1, 213.1], [-283.6, 211.1]], look: 'asphalt' }, { ring: [[-279.6, 205.4], [-278.9, 205.4], [-277.4, 219.6], [-278.1, 219.6]], look: 'asphalt' },
  // 아래 마당의 흰 빗금 자리
  ...[0, 1, 2, 3, 4].map((i): { ring: Point[]; look: Floor } => ({ ring: [[-282.2 - i * .33, 207.3 + i * 1.1], [-280.4 - i * .33, 207.8 + i * 1.1], [-280.5 - i * .33, 208.1 + i * 1.1], [-282.3 - i * .33, 207.6 + i * 1.1]], look: 'slab' })),
  { ring: [[-280.4, 175.4], [-274.6, 175.4], [-275, 192.4], [-280.2, 192.4]], look: 'slab' }, ...[178.8, 183, 187.6].map((z): { ring: Point[]; look: Floor } => ({ ring: [[-280.3, z], [-274.8, z], [-274.8, z + .5], [-280.3, z + .5]], look: 'brick' })),
  { ring: [[-325.4, 204.4], [-325.6, 215.6], [-321.8, 214.8], [-317, 209]], look: 'grass' },
  { ring: [[-338, 188], [-326, 190], [-326, 224], [-336, 224]], look: 'asphalt' },
  { ring: [[-329, 247], [-312, 240.6], [-300, 234], [-295.6, 236.4], [-294.2, 244], [-298, 253.6], [-329, 253.6]], look: 'shade' },
  { ring: STELE_YARD, look: 'soil' },
  { ring: [[-326, 199], [-326, 204.4], [-318, 208.4], [-313, 217.2], [-309, 206], [-314, 199]], look: 'brick' },
  { ring: [[-326, 201.4], [-320, 202], [-320, 202.6], [-326, 202]], look: 'grey' },
]
/** 나무 밑을 덮은 떨기 */
const under = (ring: Point[], gap: number, size: number): { line: Point[]; size: number }[] => { const out: { line: Point[]; size: number }[] = [], xs = ring.map(p => p[0]), zs = ring.map(p => p[1]); let i = 0
  for (let x = Math.min(...xs); x < Math.max(...xs); x += gap) for (let z = Math.min(...zs); z < Math.max(...zs); z += gap) { const a = ++i * 2.39996, r = gap * .42 * (i * .618 % 1), p: Point = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (inRing(...p, ring)) out.push({ line: [p, [p[0] + .3, p[1]]], size: size * (.8 + i * .37 % 1 * .5) }) } return out }
export const DORM_HEDGES: { line: Point[]; size: number; gap?: number }[] = [
  ...under([[-277, 241], [-277, 232], [-272.4, 219], [-272.2, 209], [-271.4, 190], [-270, 178], [-253, 180], [-252.6, 230.6], [-261, 232.4], [-270, 238.4]], 3.8, 1).flatMap(one => { const [x, z] = one.line[0]; return inRing(x, z, STELE_YARD) ? [] : [x < -270 && z > 226 && z < 237 ? { ...one, size: .5 } : one] }), // 비석 뒤 비탈은 낮은 풀떨기
  // 블록 옹벽 위 숲 바닥
  ...under([[-307, 167.4], [-297, 164.6], [-286.6, 162.8], [-285.4, 167.6], [-297, 170.6], [-303.6, 171.8]], 1.9, 1.1),
  // 붉은 다리 아래와 은행나무 비탈
  ...under([[-245.8, 256.8], [-234.6, 256.8], [-234.6, 261], [-245.8, 260.6]], 1.3, .62), ...under([[-236.8, 275], [-240.2, 284], [-245, 284], [-245, 277.6], [-240.2, 277.8], [-239, 275]], 1.45, .74), ...under([[-246, 265.6], [-244, 265.6], [-244.4, 270], [-243.8, 277], [-246, 277]], 1.2, .74), ...under([[-244.8, 284], [-241, 284], [-240, 296], [-243.8, 298]], 1.3, .8),
  { line: [[-234, 257], [-234, 260]], size: .55, gap: .7 }, { line: [[-236.2, 275.6], [-238.4, 281.6]], size: .6, gap: .75 },
  { line: [[-273.6, 208], [-273, 200], [-272.8, 190], [-273.2, 179]], size: 1.15, gap: .95 }, { line: [[-285, 161], [-287.4, 160.6], [-297.2, 162.9], [-306.8, 165.7], [-312.8, 167.3]], size: 1.25, gap: 1 }, { line: [[-288, 163.4], [-297, 165.4], [-306, 168]], size: 1.35, gap: 1.7 }, { line: [[-324.2, 205.8], [-324.2, 214]], size: 1.15, gap: .9 },
  { line: [[-296, 239], [-297.2, 245], [-300, 251.6], [-312, 252.6], [-326, 252.6]], size: 1.2, gap: 1.6 }, { line: [[-299.6, 238.6], [-303, 247.4], [-314, 248], [-326, 248.6]], size: 1.3, gap: 2.4 },
]
const woods = (list: [number, number][], kinds: Kind[], s: number): [number, number, Kind, number][] => list.map(([x, z], i) => [x, z, kinds[i % kinds.length], s * (.88 + i * 7 % 5 * .06)])
export const DORM_TREES: [number, number, Kind, number, number?][] = [
  ...woods([[-287.4, 164.4], [-291, 164], [-294.6, 166.6], [-298.6, 165.4], [-302, 168.8], [-305.4, 167.2], [-309.2, 170], [-311.8, 169], [-289.4, 168.4], [-293.6, 169.8], [-299, 170.6], [-304.4, 172.8], [-309.6, 173.8]], [0, 9, 0, 3, 0], 1.12),
  ...woods([[-323.4, 206.2], [-323, 209.8], [-321.6, 213.4], [-320, 209.6], [-323.8, 214.2], [-318.4, 198.4], [-314.6, 199.6]], [3], 1.08),
  // 뒷마당을 덮은 키 큰 소나무와 넓은잎나무. 자리는 항공사진의 우듬지로 어림
  ...([[-317.2, 180.6], [-313.6, 179.6], [-315.4, 184.6], [-314.4, 182.2], [-315, 189], [-313.4, 193.6], [-316.6, 196.8], [-310.6, 179.4], [-319.6, 196.8]] as Point[]).map(([x, z], i): [number, number, Kind, number, number] => [x, z, i % 4 === 3 ? 0 : 3, 1.12 + i * 7 % 5 * .05, i % 4 === 3 ? 1.1 : 1.32]),
  // 동쪽 마당에 그늘을 드리우는 나무
  ...woods([[-272.6, 177.6], [-271.8, 183.6], [-272.8, 189.4], [-271.8, 195], [-271.6, 200.4], [-275.9, 204.6], [-275.9, 209.5]], [0, 0, 9], 1.1),
  // 앞 비탈 숲
  ...woods([[-326, 245.4], [-321.4, 242.2], [-317, 246.6], [-312.4, 240.6], [-308.6, 244.8], [-307, 238.2], [-304.6, 252.6], [-302.4, 243.4], [-299.4, 246], [-297.2, 241.4], [-296, 238.6], [-313, 251.6], [-320, 251.4], [-327.6, 251.8], [-308.4, 249.8], [-301, 234.6]], [3, 0, 6, 0], 1.02),
  // 국제관과 생활관 사이 숲
  ...woods([[-255.4, 184], [-261.6, 183], [-266, 191.6], [-259, 190.4], [-263.4, 199.4], [-256, 210], [-270.4, 208.6], [-262, 208.4], [-275.7, 216.2], [-266.6, 217.6], [-258.8, 219.8], [-267, 224.4], [-268.2, 236.8], [-263, 225.6], [-254.6, 220]], [0, 3, 0], 1.14),
  // 국제관 서쪽 벽 앞 바늘잎나무 줄. 거리뷰 두 자리에서 맞춘 자리
  ...([[-250.6, 229], [-250.2, 231.4], [-250.4, 233.8], [-249.7, 236.2], [-250, 238.6], [-249.4, 241], [-248.6, 243]] as Point[]).map(([x, z], i): [number, number, Kind, number, number] => [x, z, 14, 1.75 + i * 7 % 4 * .09, 1.5]), [-243.2, 259.6, 9, .75], 
  // 도서관 앞 비탈의 자작나무 줄과 그 남쪽 바늘잎나무. 2023년 영상, 간격은 어림
  [-234.7, 266.8, 18, .92], [-235, 269.4, 18, 1.02], [-235.3, 271.8, 18, .96], [-236.1, 274.6, 18, .9], [-238, 277.2, 5, 1.05], [-238.8, 280.6, 5, 1.4],
]

export function humanDormside(k: Kit) {
  const s = new Sheets(), { stone, soil } = masonry(k, s), walk = k.y, b = k.b
  // 블록 옹벽: 동쪽 끝은 낮고 서쪽으로 갈수록 높다
  const top = (p: Point) => k.soil(...p) + (p[0] > -285 ? 1.1 : 1.35 + Math.min(1, (-285 - p[0]) / 18) * .85)
  stone(BLOCK, top, p => walk(...p) - 1, .6, 'split'); laneHouses(k, s); alleyHouses(k, s); soil(BLOCK, BACK, p => top(p) - .03, p => k.soil(...p) + .03, 16, '#3f4a2e')
  { const [a, c] = [BLOCK[9], BACK[6]], y = top(a) - .03, foot = k.soil(...c); for (const [p, q] of [[a, c], [c, a]]) k.face([[p[0], p === a ? y : foot, p[1]], [p[0], foot - 1.5, p[1]], [q[0], foot - 1.5, q[1]], [q[0], q === a ? y : foot, q[1]]], '#3f4a2e') } // 서쪽 끝 옆면

  // 후문: 돌기둥, 쇠문, 벽돌담
  const y = walk(...mix(...GATE, .5)), IRON = '#a08a70'
  for (const z of [GATE[0][1] - .5, GATE[1][1] + .5]) { k.box(-325.4, z, .76, 1.95, .76, '#8f8c82', 0, 0, true); k.box(-325.4, z, .88, .1, .88, '#a9a79e', 0, 1.95); const r = .395; s.band([[-325.4 - r, z - r], [-325.4 + r, z - r], [-325.4 + r, z + r], [-325.4 - r, z + r], [-325.4 - r, z - r]], y - 1, y + 1.95, 'cement') }
  // 문살에 붙은 안내판, 문 앞 노란 점자 띠
  { const x = -324.95; b.box(.9, .55, .03, x + .2, y + 1, 198.97, '#f1f1ec') } for (const [z, w, h, up] of [[202.3, .5, .36, .9], [203.1, .5, .36, .75]]) b.box(.03, h, w, -325.47, y + up, z, '#f1f1ec'); for (let z = 199.4; z < 204; z += 1.5) b.box(.14, .02, 1, -326.5, walk(-326.5, z) + .02, z + .3, '#cfa94c')
  // 담 바깥에 건 금연 현수막 둘과 소나무 사이 한 장. 2026년 거리뷰에서 읽히는 큰 글씨만
  for (const [z, up, w, x] of [[207.3, .85, 3.2, -325.72], [211.6, .85, 3, -325.8], [208.4, 2.1, 3.6, -324.3]] as const) { const g = walk(-326.4, z) + up; b.box(.03, .72, w, x, g, z, '#ecd94a'); b.box(.035, .72, w * .26, x - .003, g, z - w * .37, '#5b93c9'); k.sign('금연구역', x - .03, z + w * .1, 0, .42, -Math.PI / 2, '#c93b34', undefined, g) }
  // 벽돌담 기둥
  for (const line of [[[-325.4, 205.2], [-325.6, 209.6], [-325.6, 214], [-326, 216.4]], [[-325.4, 198.2], [-323.4, 195.6], [-320.3, 194.7], [-317.2, 193.8]]] as Point[][]) for (const p of line.slice(1)) { k.box(...p, .5, 1.6, .5, '#6f4f3f', 0, 0, true); k.box(...p, .58, .1, .58, '#aaa598', 0, 1.6) }
  // 두 짝 가운데 북쪽 짝은 마당 안쪽으로 열어 둔다. 2026년 거리뷰에서는 닫혀 있으나 걸어 들어갈 수 있게
  { const half = 2.6, z1 = 201.65, zh = 199.05; for (const u of [.18, 1.3]) { b.box(.06, .07, half, -325.4, y + u, z1 + half / 2, IRON); b.box(half, .07, .06, -325.4 + half / 2, y + u, zh, IRON) }
    for (let d = .1; d < half; d += .16) { b.box(.03, 1.12, .03, -325.4, y + .76, z1 + d, IRON); b.box(.03, 1.12, .03, -325.4 + d, y + .76, zh, IRON) } for (const [x, z] of [[-325.4, zh], [-325.4 + half, zh], [-325.4, z1], [-325.4, z1 + half]]) b.box(.09, 1.4, .09, x, y + .7, z, IRON)
    k.solid(-325.4, z1 + half / 2, .2, half, 0, y + 1.5, y - 1); k.solid(-325.4 + half / 2, zh, half, .2, 0, y + 1.5, y - 1) }
  brickWall(k, s, [[-325.4, 205.2], [-325.6, 214], [-326, 216.4]], 1.4, .3, '#7a5a48', 'brownbrick'); brickWall(k, s, [[-325.4, 198.2], [-323.4, 195.6], [-317.2, 193.8], [-317.2, 191.4]], 1.4, .3, '#7a5a48', 'brownbrick')

  // 앞마당과 뒤뜰. 뒤쪽 현관은 4층: 두꺼운 은회색 차양, 둥근 돌기둥 둘, 낮은 단, 유리문
  const T = dormLevel(k); dormCourt(k, T); dormSeats(k, T); const base = dormBack(k, T)
  const [a, c] = REAR, d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], n: Point = [-u[1], u[0]], yaw = -Math.atan2(u[1], u[0]), at = (s: number, out: number): Point => [a[0] + u[0] * s + n[0] * out, a[1] + u[1] * s + n[1] * out]
  const put = (s: number, out: number, w: number, y0: number, y1: number, t: number, tone: string) => { const [x, z] = at(s, out); b.box(w, y1 - y0, t, x, base + (y0 + y1) / 2, z, tone, yaw) }
  for (const [out, up] of [[3, .16], [2.6, .32], [2.2, .48]]) { const ring = [at(3.3, -.2), at(11, -.2), at(11, out), at(3.3, out)]; b.volume(ring, base - .1, base + up, up > .3 ? '#bab5a9' : '#aeaa9f'); k.deck(ring, () => base + up) }
  put(7.2, .3, 7.6, .48, 3.1, .5, '#33393a'); for (let i = 0; i < 6; i++) { const s = 4 + i * 1.28, w = 1.16; put(s, .58, w, .56, 1.5, .06, '#8fb4c4'); put(s, .58, w, 1.58, 2.5, .06, '#5f868c'); put(s, .58, w, 2.58, 3.02, .06, '#3d6167') } for (let i = 0; i <= 6; i++) put(3.36 + i * 1.28, .62, .08, .48, 3.1, .1, '#b9c0c0'); for (const s of [5.92, 6.56, 7.2, 7.84, 8.48]) put(s, .63, .07, .48, 2.5, .1, '#c9cfcf'); for (const s of [7.08, 7.32]) put(s, .72, .04, .95, 1.95, .05, '#eef1f0'); for (const y of [1.5, 2.5, 3.04]) put(7.2, .62, 7.6, y, y + .07, .1, '#b9c0c0')
  put(2.9, 1.1, .7, 0, 3.2, 2.2, '#cfccc4'); put(11.6, 1.1, .7, 0, 3.2, 2.2, '#cfccc4'); for (const s of [2.9, 11.6]) k.solid(...at(s, 1.1), .7, 2.2, yaw, base + 3, base - 1)
  // 차양: 북쪽 모서리가 뾰족하게 나온 두꺼운 판
  { const ring = [at(1.4, .1), at(12.6, .1), at(12.6, 4.4), at(.2, 4.4)]; b.volume(ring, base + 3.2, base + 4.25, '#b4b8b8'); b.volume(ring.map((p, i): Point => { const [x, z] = at(6.8, 2.2), l = Math.hypot(p[0] - x, p[1] - z); return i > 1 ? [p[0] + (p[0] - x) / l * .08, p[1] + (p[1] - z) / l * .08] : p }), base + 4.18, base + 4.3, '#d0d3d2') }
  for (const v of [2.7, 11.4]) { const [px, pz] = at(v, 3.5); b.add(new THREE.CylinderGeometry(.4, .4, 3.3, 20).translate(px, base + 1.6, pz), '#cdc8bd'); for (const h of [.9, 1.9, 2.8]) b.add(new THREE.CylinderGeometry(.405, .405, .025, 20).translate(px, base + h, pz), '#a5a095'); k.solid(px, pz, .7, .7, yaw, base + 3, base - 1) }
  for (const [s, out, w, t] of [[7.2, 3.3, 2.4, .3], [7.2, 1.6, 1.2, .3]]) { const [x, z] = at(s, out); b.box(w, .02, t, x, base + (out > 3 ? .02 : .49), z, '#d2a63c', yaw) }
  for (const y of [1.25, 1.95, 2.65]) { const [x, z] = at(2.9, 2.24); b.box(.5, .55, .05, x, base + y, z, '#7fb2b4', yaw) }
  // 뒷문 앞 전봇대
  { const x = -326.8, z = 196.6, g = walk(x, z); b.add(new THREE.CylinderGeometry(.13, .19, 9, 10).translate(x, g + 4.5, z), '#a5a198'); b.box(1.5, .1, .1, x, g + 8.2, z, '#8b8f90', .5); k.solid(x, z, .36, .36, 0, g + 9, g - 1) }
  // 키 큰 은빛 등 둘
  for (const [x, z] of [[-313.4, 200.4], [-319.6, 211.8]]) { b.add(new THREE.CylinderGeometry(.08, .08, 2.6, 12).translate(x, base + 1.3, z), '#9da3a4'); for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(.12, .12, .06, 12).translate(x, base + 2.3 + i * .14, z), '#dfe2e0'); k.solid(x, z, .24, .24, 0, base + 3, base - 1) }
  // 뒷문 북쪽 집: 1층 검은 화강석, 위는 베이지 돌판, 하얀 난간벽
  { const y0 = Math.min(...HOUSE.map(p => walk(...p))), y1 = Math.max(...HOUSE.map(p => walk(...p))) + 3.1, top = y1 + 6.3, [nw, ne, se, sw] = HOUSE, edge = (p: Point, q: Point, lo: number, hi: number, t: number, tone: string) => b.add(slab(p, q, t, [lo, lo], [hi, hi]), tone)
    b.volume(HOUSE, y0 - 1, y1, '#55585a'); s.band([se, ne, nw, sw, se].map((p): Point => { const c = mix(nw, se, .5), d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * .03, p[1] + (p[1] - c[1]) / d * .03] }), y0 - 1, y1, 'speck'); b.volume(HOUSE, y1, top, '#d6ccb8'); s.band([se, ne, nw, sw, se].map((p): Point => { const c = mix(nw, se, .5), d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / d * .03, p[1] + (p[1] - c[1]) / d * .03] }), y1, top, 'ivory'); b.volume(HOUSE, top - .3, top, '#84888b'); k.blocks.push({ ring: HOUSE, top: top + .9, bottom: y0 - 1 })
    for (const [p, q] of [[nw, ne], [ne, se], [se, sw], [sw, nw]]) { edge(p, q, top - .1, top + .35, .3, '#ddd5c4'); edge(p, q, y1 - .12, y1 + .06, .36, '#3f4344') }
    // 위 두 층 창은 짙은 돌틀. 서쪽 가운데는 옥탑까지 솟은 계단실과 세로 유리, 그 남쪽은 짙은 금속 지붕벽
    const face2 = (p: Point, q: Point, f: number, w: number, lo: number, hi: number, tone: string, out: number, deep = .1) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), v: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], m = mix(p, q, f); b.box(w, hi - lo, deep, m[0] + v[1] * (out - deep / 2), (lo + hi) / 2, m[1] - v[0] * (out - deep / 2), tone, -Math.atan2(v[1], v[0])) }
    for (let i = 0; i < 2; i++) { const y = y1 + i * 3.05, hole = (p: Point, q: Point, f: number, w: number, lo: number, hi: number) => { face2(p, q, f, w + .44, y + lo - .22, y + hi + .22, '#4a4b48', .08); face2(p, q, f, w, y + lo, y + hi, '#5f868c', .11); face2(p, q, f, .06, y + lo, y + hi, '#33383a', .13) }; hole(se, sw, .16, 1.1, .95, 2.25); hole(se, sw, .5, .9, .95, 2.2); hole(sw, nw, .14, 1.35, .75, 2.4); hole(sw, nw, .8, 1.2, 1, 2.1); hole(nw, ne, .3, 1.2, .9, 2.2); hole(nw, ne, .7, 1.2, .9, 2.2); hole(ne, se, .5, 1.3, .9, 2.2) }
    { const f = .5, half = .17, deep = .3, P = mix(sw, nw, f - half), Q = mix(sw, nw, f + half), house = [Q, mix(Q, mix(se, ne, f + half), deep), mix(P, mix(se, ne, f - half), deep), P]; b.volume(house, top - .2, top + 3.1, '#d9cfba'); b.volume(house, top + 3.1, top + 3.2, '#e9e5da'); face2(sw, nw, .47, 1.7, y1 - .1, top + 1.5, '#26292a', .1); for (let i = 0; i < 6; i++) for (const o of [-.095, 0, .095]) face2(sw, nw, .47 + o * .62, .46, y1 + .1 + i * 1.28, y1 + 1.2 + i * 1.28, i % 3 === 1 ? '#6f979b' : '#4d6b70', .13)
      const M = [mix(sw, nw, .02), mix(sw, nw, .32), mix(se, ne, .32), mix(se, ne, .02)]; b.volume(M, top, top + 1.75, '#3b4147'); for (let i = 0; i < 4; i++) { const p = M[i], q = M[(i + 1) % 4], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .55); for (let j = 0; j <= n; j++) { const [x, z] = mix(p, q, j / n); b.box(.07, 1.8, .07, x, top + .9, z, '#4c5359') } } b.volume(M, top + 1.75, top + 1.9, '#2e3338')
      face2(se, sw, .76, .95, y1 + 1.1, y1 + 1.75, '#dcddd9', .43, .4); face2(se, sw, .5, 1.7, y1 + 3.05 + .55, y1 + 3.05 + .62, '#b9bcb8', .75, .7); for (let j = 0; j <= 8; j++) face2(se, sw, .5 + (j - 4) * .019, .03, y1 + 3.6, y1 + 4.5, '#b9bcb8', .76, .03); face2(se, sw, .5, 1.7, y1 + 4.48, y1 + 4.54, '#b9bcb8', .77, .05) }
    // 길 쪽(남·서) 유리문과 창, 주차 자리
    const face = (p: Point, q: Point, f: number, w: number, lo: number, hi: number, tone: string, out = .06) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), v: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], m = mix(p, q, f); b.box(w, hi - lo, .1, m[0] - v[1] * -out, (lo + hi) / 2, m[1] - v[0] * out, tone, -Math.atan2(v[1], v[0])) }
    const south = [se, sw] as const, g = walk(...mix(se, sw, .5)); face(...south, .28, 1.8, g, g + 2.35, '#5b6163', .05); face(...south, .28, 1.6, g + .08, g + 2.25, '#5f868c', .09); for (const f of [.58, .82]) { face(...south, f, 1.2, g + 1.3, g + 2.1, '#33383a', .05); face(...south, f, 1.06, g + 1.37, g + 2.03, '#5f868c', .09) }
    { const f = mix(se, sw, .28); b.box(2.8, .16, 1.3, f[0] + .15, g + 2.75, f[1] + .55, '#d7d4ca', -Math.atan2(sw[1] - se[1], sw[0] - se[0])) } }
  // 동쪽: 찻길 끝 말뚝
  k.bollards([[-280.6, 220.2], [-276.4, 220]], 1.4)
  k.out.push(...s.finish())
}
