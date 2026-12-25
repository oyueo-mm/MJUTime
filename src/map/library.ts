import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder, toShape } from './builder'
import type { Deck, Solid } from './buildings'
import type { Point } from './campus'
import { inRing, type Ground } from './geo'
import { annexGlass, DOOR, DOOR_YAW, GROUND_LINE, libraryGlass, POST } from './glazing'
import { glassy } from './glass'
import { plate } from './plate'
import { adminLane } from './admin'
import { crackle } from './paint'
import { lamp } from './skin'
import { slab } from './works'
import type { Kit } from './yards'

/** 국제관·도서관·생활관 사이. 자리는 항공사진, 높이는 거리뷰 여섯 자리에서 같은 점을 재서 맞췄다(오차 30~80cm). 거리뷰가 없는 도서관 앞은 탐방 영상을 보고 어림 */
export const TERRACE: Point = [-250, 254]
export const terrace = (y: (x: number, z: number) => number) => y(...TERRACE) + .04

export type Look = 'cedar' | 'milk' | 'front' | 'granite' | 'pale' | 'channel' | 'curtain' | 'slats' | 'louvre' | 'rubble' | 'cobble' | 'ashlar' | 'field' | 'brick' | 'block' | 'mud' | 'redbrick' | 'split' | 'tile' | 'panel' | 'speck' | 'cement' | 'chisel' | 'diamond' | 'rose' | 'peach' | 'ivory' | 'brownbrick'
/** 벽지 한 장이 덮는 너비와 높이(m) */
const SIZE: Record<Look, [number, number]> = { front: [9.6, 5.9], granite: [6, 3], pale: [6, 3], channel: [2.4, 4.4], curtain: [2.6, 3.6], slats: [1.6, 3], louvre: [2, .9], chisel: [2.1, 2.1], diamond: [2.6, 2.6], rose: [3.2, 2.4], peach: [3.2, 2.4], ivory: [3.2, 2.4], brownbrick: [1.6, 1.12], rubble: [2.4, 2.4], cobble: [1.9, 1.9], ashlar: [3, 3], field: [5, 5], cedar: [1.6, 3], milk: [2.4, 5], brick: [1.2, 1.2], block: [1.4, 1.2], mud: [3, 1.5], redbrick: [1.6, 1.12], split: [1.8, 1.6], tile: [2.4, 2.4], panel: [2.8, 2.4], speck: [2.4, 1.6], cement: [2.4, 4] }
const papers = new Map<Look, THREE.MeshStandardMaterial>()
function paper(look: Look) {
  const known = papers.get(look); if (known) return known
  const c = document.createElement('canvas'), n = c.width = c.height = 256, p = c.getContext('2d')!; let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, box = (x: number, y: number, w: number, h: number, tone: string) => { p.fillStyle = tone; p.fillRect(x, y, w, h) }
  if (look === 'granite' || look === 'pale') { // 크기가 제각각인 큰 돌, 여섯 줄. pale은 풍화된 회갈색, 가는 줄눈. 2026년 거리뷰
    const pale = look === 'pale', J = pale ? 1.1 : 1.5
    c.width = c.height = 512; const N = 512, rows = [.52, .62, .44, .56, .48, .38], widths = [[1.3, .8, 1.5, 1, 1.4], [.9, 1.6, 1.1, 1.4, 1], [1.5, .7, 1.2, 1.7, .9], [1, 1.4, .8, 1.3, 1.5], [1.7, .9, 1.3, .7, 1.4], [1.1, 1.5, 1.2, 1.2, 1]]; box(0, 0, N, N, pale ? '#4d4943' : '#3b3835'); let y = 0
    rows.forEach((h, j) => { let x = (j * .37 % 1 - 1) * 1.2; const H = h / 3 * N; for (let i = 0; i < 5; i++) { const w = widths[j][i], q = r(), tone = pale ? q < .45 ? `hsl(${32 + r() * 8} ${10 + r() * 7}% ${50 + r() * 10}%)` : `hsl(${34 + r() * 20} ${3 + r() * 4}% ${44 + r() * 14}%)` : q < .2 ? `hsl(${20 + r() * 10} ${7 + r() * 4}% ${47 + r() * 9}%)` : q < .42 ? `hsl(${32 + r() * 8} ${9 + r() * 5}% ${58 + r() * 7}%)` : `hsl(${25 + r() * 25} ${2 + r() * 4}% ${46 + r() * 11}%)`
      for (const shift of [0, 6]) { const X = (x + shift) / 6 * N, W = w / 6 * N; box(X + J, y + J, W - J * 2, H - J * 2, tone); box(X + J, y + J, W - J * 2, 3, 'rgba(255,250,240,.2)'); box(X + J, y + H - J - 4, W - J * 2, 4, pale ? 'rgba(60,50,36,.1)' : 'rgba(0,0,0,.22)') } x += w } y += H })
    for (let i = 0; i < 2600; i++) box(r() * N, r() * N, 2 + r() * 9, 1 + r() * 2, r() > .5 ? 'rgba(255,250,240,.09)' : 'rgba(20,16,12,.12)') }
  else if (look === 'channel') { box(0, 0, n, n, '#b4ccc2'); for (let i = 0; i < 9; i++) { const x = i * n / 9, g = p.createLinearGradient(0, 0, 0, n), v = r() * 5, h = 152 + r() * 10; g.addColorStop(0, `hsl(${h} 17% ${68 + v}%)`); g.addColorStop(.55, `hsl(${h} 17% ${62 + v}%)`); g.addColorStop(1, `hsl(${h + 4} 16% ${55 + v}%)`); p.fillStyle = g; p.fillRect(x, 0, n / 9, n); box(x, 0, 3, n, '#6f8a80'); box(x + 5, 0, 3, n, '#b4c6bd') } box(0, 0, n, 7, '#dfe5e0'); box(0, 7, n, 3, '#7f958d') }
  else if (look === 'curtain') { const g = p.createLinearGradient(0, 0, 0, n); g.addColorStop(0, '#6d7c7c'); g.addColorStop(.6, '#4b5859'); g.addColorStop(1, '#374243'); p.fillStyle = g; p.fillRect(0, 0, n, n); box(n / 2, 0, n / 2, n, 'rgba(210,232,224,.12)'); for (const x of [0, n / 2]) box(x, 0, 7, n, '#d4dbd6'); for (const y of [0, n * .3]) box(0, y, n, 6, '#d4dbd6') }
  else if (look === 'front') { // 뿌연 판과 맑은 판이 섞인 두 단 유리벽. 문 높이에 가로대, 군데군데 작은 여닫이창
    c.width = c.height = 512; const N = 512, w = N / 8, rows = [0, .13, .56, 1], clear = [0, 0, 0, 1, 1, 0, 0, 0], vent = [0, 1, 0, 0, 0, 0, 1, 0]
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const y = rows[j] * N, h = (rows[j + 1] - rows[j]) * N, g = p.createLinearGradient(0, y, 0, y + h), v = r() * 6; if (clear[i]) { g.addColorStop(0, `hsl(190 8% ${30 + v}%)`); g.addColorStop(1, `hsl(190 8% ${22 + v}%)`) } else { g.addColorStop(0, `hsl(146 11% ${68 + v / 2}%)`); g.addColorStop(1, `hsl(148 10% ${62 + v / 2}%)`) } p.fillStyle = g; p.fillRect(i * w, y, w, h)
      if (clear[i] && j) { p.fillStyle = 'rgba(205,222,224,.13)'; p.beginPath(); p.moveTo(i * w, y + h * (.2 + i * .06)); p.lineTo(i * w + w, y + h * (.12 + i * .06)); p.lineTo(i * w + w, y + h * .5); p.lineTo(i * w, y + h * .62); p.fill() } if (vent[i] && j) { const t = j === 1 ? y + 4 : y + h - 34; box(i * w + 8, t, w - 14, 30, '#3a474a') } }
    for (let i = 0; i < 8; i++) { box(i * w - 2, 0, 5, N, '#3f4a49'); box(i * w + 3, 0, 2, N, '#9aa7a2') } for (const y of rows) { box(0, y * N - 3, N, 6, '#465150'); box(0, y * N + 3, N, 2, '#a5b0ab') } }
  else if (look === 'cedar') for (let i = 0; i < 16; i++) { box(i * 16, 0, 16, n, `hsl(${19 + r() * 7} ${28 + r() * 7}% ${53 + r() * 9}%)`); box(i * 16, 0, 2, n, '#7d5644') } // 햇빛에 바랜 나무 벽
  else if (look === 'milk') { box(0, 0, n, n, '#dbe2d9'); box(0, n * .5, n, n * .5, '#d0d9d1'); for (const x of [0, n / 2]) box(x, 0, 5, n, '#a9aea6'); for (const y of [0, n * .5]) box(0, y, n, 5, '#a9aea6') } // 뿌연 유리
  else if (look === 'slats') for (let i = 0; i < 16; i++) { box(i * 16, 0, 16, n, `hsl(${13 + r() * 8} ${34 + r() * 8}% ${25 + r() * 10}%)`); box(i * 16, 0, 5, n, '#2e1d17') }
  else if (look === 'louvre') for (let i = 0; i < 6; i++) { const h = n / 6; box(0, i * h, n, h, '#aea798'); box(0, i * h, n, h * .28, '#cdc6b8'); box(0, i * h + h * .74, n, h * .26, '#6a6357') }
  else if (look === 'field') { // 이끼 낀 검은 막돌
    c.width = c.height = 512; const N = 512, K = 17, spots = Array.from({ length: K * K }, (_, i) => [(i % K + .1 + r() * .8) * N / K, (Math.floor(i / K) + .1 + r() * .8) * N / K, r(), r()]), shot = p.createImageData(N, N)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 1e9, e = 1e9, near = spots[0]; const I = Math.floor(x / N * K), J = Math.floor(y / N * K)
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const q = spots[(J + dj + K) % K * K + (I + di + K) % K], dx = x - q[0] - Math.floor((I + di) / K) * N, dy = (y - q[1] - Math.floor((J + dj) / K) * N) * 1.25, d = Math.hypot(dx, dy); if (d < a) { e = a; a = d; near = q } else if (d < e) e = d }
      const gap = e - a, v = gap < 2.6 ? 62 : (96 + near[2] * 52) * (gap < 8 ? .8 : 1) * (.93 + r() * .14), moss = near[3] > .8 ? .95 : 1, i = (y * N + x) * 4; shot.data[i] = v * 1.02 * moss; shot.data[i + 1] = v; shot.data[i + 2] = v * .95 * moss; shot.data[i + 3] = 255 }
    p.putImageData(shot, 0, 0) }
  else if (look === 'redbrick') { box(0, 0, n, n, '#8f8378'); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) box(i * 32 + (j % 2) * 16 + 1, j * 16 + 1.5, 30, 13, `hsl(${11 + r() * 9} ${22 + r() * 15}% ${33 + r() * 13}%)`) } // 붉은 벽돌담
  else if (look === 'brownbrick') { box(0, 0, n, n, '#9a8f80'); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) box(i * 32 + (j % 2) * 16 + 1, j * 16 + 1.5, 30, 13, `hsl(${17 + r() * 10} ${20 + r() * 14}% ${34 + r() * 15}%)`) } // 밤색 벽돌
  else if (look === 'rose' || look === 'peach' || look === 'ivory') { const [h, c, l] = look === 'rose' ? [21, 24, 69] : look === 'peach' ? [28, 30, 76] : [40, 26, 80]; box(0, 0, n, n, look === 'rose' ? '#a18b7d' : '#b8aa94'); for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) box(i * 128 + (j % 2) * 64 + 1, j * 64 + 1, 126, 62, `hsl(${h + r() * 5} ${c}% ${l + r() * 5}%)`); for (let i = 0; i < 1500; i++) box(r() * n, r() * n, 2, 2, r() > .5 ? 'rgba(255,245,238,.13)' : 'rgba(70,45,35,.1)') } // 가로로 긴 돌판
  else if (look === 'diamond') { // 네모난 돌을 비스듬히 세워 쌓은 축대: 마름모 돌, 밝고 굵은 줄눈
    c.width = c.height = 512; const N = 512, K = 8, h = N / K / 2; box(0, 0, N, N, '#b3a996'); for (let j = -1; j <= K * 2; j++) for (let i = -1; i <= K; i++) { const x = i * h * 2 + (j & 1 ? h : 0), y = j * h, id = ((i + K) % K) * 31 + ((j + K * 2) % (K * 2)) * 17, q = (e: number) => ((Math.sin(id * 12.9 + e * 78.2) * 43758.5) % 1 + 1) % 1, a = h * (.8 + q(1) * .09); p.fillStyle = `hsl(${32 + q(2) * 12} ${8 + q(3) * 9}% ${43 + q(4) * 17}%)`; p.beginPath(); const c0 = a * .22; p.moveTo(x - c0, y - a + c0); p.lineTo(x + c0, y - a + c0); p.lineTo(x + a - c0 * .4, y - c0 * .5); p.lineTo(x + a - c0, y + c0); p.lineTo(x + c0, y + a - c0 * q(5)); p.lineTo(x - c0, y + a - c0); p.lineTo(x - a + c0 * q(6), y + c0 * .6); p.lineTo(x - a + c0, y - c0); p.closePath(); p.fill(); for (let m = 0; m < 5; m++) { p.fillStyle = q(7 + m) > .5 ? 'rgba(255,248,230,.14)' : 'rgba(40,32,22,.17)'; p.fillRect(x + (q(12 + m) - .5) * a, y + (q(18 + m) - .5) * a, 5 + q(24 + m) * 12, 3 + q(30 + m) * 6) } } }
  else if (look === 'split') { // 겉이 울퉁불퉁한 갈색 블록, 반 칸씩 어긋난 여덟 줄
    box(0, 0, n, n, '#5e5346'); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const x = (i + j % 2 / 2) * 64, y = j * 32, v = r() * 15, q = r() * 9; box(x + 1, y + 1, 62, 30, `hsl(${29 + q} ${13 + q}% ${49 + v}%)`); p.fillStyle = 'rgba(35,24,14,.34)'; p.beginPath(); p.moveTo(x + 1, y + 31); p.lineTo(x + 12, y + 20); p.lineTo(x + 52, y + 22); p.lineTo(x + 63, y + 31); p.fill(); p.fillStyle = 'rgba(35,24,14,.2)'; p.beginPath(); p.moveTo(x + 63, y + 1); p.lineTo(x + 52, y + 8); p.lineTo(x + 52, y + 22); p.lineTo(x + 63, y + 31); p.fill(); box(x + 6, y + 3, 46, 7, 'rgba(255,242,220,.22)'); for (let e = 0; e < 14; e++) box(x + 4 + r() * 50, y + 5 + r() * 19, 3 + r() * 9, 2 + r() * 4, r() > .5 ? 'rgba(255,240,215,.15)' : 'rgba(35,25,15,.2)') } }
  else if (look === 'tile') { box(0, 0, n, n, '#a9b0b5'); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) box(i * 128 + 1, j * 64 + 1, 126, 62, `hsl(210 12% ${87 + r() * 4}%)`) } // 흰 타일
  else if (look === 'panel') { box(0, 0, n, n, '#76695f'); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) box(i * 64 + 1, j * 128 + 1, 62, 126, `hsl(${20 + r() * 8} 9% ${65 + r() * 5}%)`); for (let i = 0; i < 900; i++) box(r() * n, r() * n, 2, 2, r() > .5 ? 'rgba(255,245,240,.13)' : 'rgba(50,35,30,.12)') } // 분홍빛 돌판
  else if (look === 'cement') { box(0, 0, n, n, '#857b6c'); for (let i = 0; i < 700; i++) box(r() * n, r() * n, 2 + r() * 5, 6 + r() * 40, r() > .5 ? 'rgba(235,222,200,.05)' : 'rgba(40,30,20,.06)'); for (const x of [0, n / 2]) box(x, 0, 3, n, '#5f574b') } // 얼룩진 콘크리트 판
  else if (look === 'speck') { box(0, 0, n, n, '#2c2f31'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) box(i * 64 + 1, j * 64 + 1, 62, 62, `hsl(200 4% ${31 + r() * 6}%)`); for (let i = 0; i < 2600; i++) box(r() * n, r() * n, 2, 2, r() > .45 ? 'rgba(225,230,232,.2)' : 'rgba(0,0,0,.25)') } // 점박이 검은 화강석
  else if (look === 'brick' || look === 'block') { // 흰 줄눈이 굵은 담: 납작한 검은 벽돌, 네모난 회색 돌
    const [rows, cols, gx, gy] = look === 'brick' ? [10, 4, 9, 8] : [5, 4, 10, 10]; box(0, 0, n, n, look === 'brick' ? '#cfc8ba' : '#d3cfc4')
    for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const w = n / cols, h = n / rows, x = (i + (j % 2) / 2) * w, v = r(), tone = look === 'brick' ? `hsl(18 9% ${26 + v * 9}%)` : `hsl(35 4% ${56 + v * 11}%)`; box(x + gx / 2, j * h + gy / 2, w - gx, h - gy, tone); if (look === 'block') for (let q = 0; q < 14; q++) box(x + gx / 2 + r() * (w - gx - 6), j * h + gy / 2 + r() * (h - gy - 4), 6, 3, r() > .5 ? 'rgba(255,255,250,.14)' : 'rgba(30,28,26,.16)') } }
  else if (look === 'mud') { // 황토 담, 아래쪽은 막돌
    box(0, 0, n, n, '#bf9459'); for (let i = 0; i < 500; i++) box(r() * n, r() * n, 4 + r() * 26, 2 + r() * 8, r() > .5 ? 'rgba(236,205,150,.12)' : 'rgba(110,76,40,.1)')
    p.drawImage(crackle(['#a39c89', '#8f8876', '#b0a894', '#99917d'], '#6d5a3e', 9, 5), 0, n * .62, n, n * .38) }
  else if (look === 'cobble') { // 둥글둥글한 막돌, 돌마다 위가 밝고 아래가 그늘진다
    c.width = c.height = 512; const N = 512, K = 6, spots = Array.from({ length: K * K }, (_, i) => [(i % K + (Math.floor(i / K) % 2 ? .5 : 0) + .16 + r() * .68) * N / K, (Math.floor(i / K) + .16 + r() * .68) * N / K, r(), r()]), shot = p.createImageData(N, N)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 1e9, e = 1e9, near = spots[0], up = 0; const I = Math.floor(x / N * K), J = Math.floor(y / N * K)
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const q = spots[(J + dj + K) % K * K + (I + di + K) % K], dx = (x - q[0] - Math.floor((I + di) / K) * N) * (.84 + q[2] * .3), dy = (y - q[1] - Math.floor((J + dj) / K) * N) * (1.24 - q[2] * .3), d = Math.hypot(dx, dy); if (d < a) { e = a; a = d; near = q; up = dy } else if (d < e) e = d }
      const gap = e - a, round = Math.min(1, gap / 22), v = gap < 4 ? 74 + gap * 5 : (118 + near[2] * 30) * (.72 + .28 * Math.sqrt(round)) * (1 - up / N * .9) * (.94 + r() * .12), i = (y * N + x) * 4; shot.data[i] = v * (1.06 + near[3] * .05); shot.data[i + 1] = v * .985; shot.data[i + 2] = v * (.8 + near[3] * .1); shot.data[i + 3] = 255 }
    p.putImageData(shot, 0, 0) }
  else if (look === 'chisel') { // 거칠게 쪼갠 옅은 누런 돌: 크기가 제각각인 네모, 어두운 가는 줄눈
    c.width = c.height = 512; box(0, 0, 512, 512, '#7f7766'); const cut = (x: number, y: number, w: number, h: number) => { if (w > h * 1.15 ? w > 62 + r() * 70 : h > 44 + r() * 52) { const f = .3 + r() * .4; if (w > h * 1.15) { cut(x, y, w * f, h); cut(x + w * f, y, w - w * f, h) } else { cut(x, y, w, h * f); cut(x, y + h * f, w, h - h * f) } return } const j = () => 1.5 + r() * 4; p.fillStyle = `hsl(${38 + r() * 8} ${15 + r() * 9}% ${63 + r() * 13}%)`; p.beginPath(); p.moveTo(x + j(), y + j()); p.lineTo(x + w - j(), y + j()); p.lineTo(x + w - j(), y + h - j()); p.lineTo(x + j(), y + h - j()); p.fill(); for (let i = 0; i < 9; i++) box(x + 6 + r() * Math.max(1, w - 24), y + 6 + r() * Math.max(1, h - 14), 5 + r() * 12, 2 + r() * 4, r() > .5 ? 'rgba(255,250,232,.16)' : 'rgba(70,58,36,.14)') }; cut(0, 0, 512, 512) }
  else if (look === 'rubble') p.drawImage(crackle(['#8f8676', '#82796a', '#9a9080', '#786f62', '#8b8275', '#948a78'], '#b9b1a0', 8, 5), 0, 0, n, n) // 모난 막돌, 밝은 줄눈
  else { box(0, 0, n, n, '#b9b2a2')
    for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const w = n / 5, h = n / 8, tall = (i + j) % 3 === 0; box(i * w + 2, j * h + 2, w - 4 - (tall ? w * .35 : 0), h - 4, `hsl(40 ${12 + r() * 6}% ${74 + r() * 9}%)`); if (tall) box(i * w + w * .67, j * h + 2, w * .3, h - 4, `hsl(38 12% ${70 + r() * 9}%)`) } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12
  const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: look === 'channel' ? .42 : look === 'curtain' || look === 'front' ? .22 : .95, metalness: 0 }); if (look === 'channel' || look === 'curtain' || look === 'front') glassy(m, lamp); papers.set(look, m); return m
}
type Rise = number | ((p: Point) => number)
/** 무늬 붙은 벽을 모아 종류마다 한 덩어리로 만든다 */
export class Sheets {
  private readonly parts = new Map<Look, THREE.BufferGeometry[]>()
  /** 선을 따라 세운 벽. 아랫면과 윗면 높이는 자리마다 다를 수 있다 */
  band(line: Point[], low: Rise, high: Rise, look: Look, from = 0) {
    const [W, H] = SIZE[look], v: number[] = [], uv: number[] = [], at = (r: Rise, p: Point) => typeof r === 'number' ? r : r(p), zero = at(low, line[0]); let s = 0
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = typeof low === 'number' && typeof high === 'number' ? 1 : Math.max(1, Math.round(d / 1.5))
      for (let k = 0; k < n; k++) {
        const p: Point = [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n], q: Point = [a[0] + (c[0] - a[0]) * (k + 1) / n, a[1] + (c[1] - a[1]) * (k + 1) / n], e = [[p, at(low, p), s], [q, at(low, q), s + d / n], [q, at(high, q), s + d / n], [p, at(high, p), s]] as const
        for (const j of [0, 1, 2, 0, 2, 3]) { const [o, y, t] = e[j]; v.push(o[0], y, o[1]); uv.push(t / W, (y - zero + from) / H) } s += d / n
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); this.parts.set(look, [...this.parts.get(look) ?? [], g])
  }
  finish() { return [...this.parts].map(([look, list]) => { const mesh = new THREE.Mesh(mergeGeometries(list), paper(look)); mesh.castShadow = mesh.receiveShadow = true; return mesh }) }
}

/** 도서관 지붕 바깥선. 항공사진에서 읽은 점 */
const EDGE: Point[] = [[-213, 194.2], [-208, 192], [-194, 190], [-187.5, 192], [-171, 191.5], [-161, 190], [-154.5, 190.6], [-151.8, 194], [-148, 204.5], [-150.4, 211], [-152.2, 217], [-152, 225], [-148.6, 232], [-146, 239], [-147.8, 247], [-150.8, 255], [-155.4, 257.8], [-162, 259.4], [-172, 257.7], [-191, 258], [-195.4, 255.6], [-198.4, 251], [-198.9, 240], [-199.2, 234.4], [-200.8, 230.6], [-204, 228], [-208.6, 226.4], [-211, 224.4], [-213.2, 219], [-216.4, 211], [-215.4, 203]]
const curve = (points: Point[], n: number, closed = true): Point[] => { const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal'); return c.getPoints(n).slice(0, closed ? -1 : undefined).map(p => [p.x, p.z]) }
const inset = (ring: Point[], d: number): Point[] => ring.map((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n: Point = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l], q: Point = [p[0] + n[0] * d, p[1] + n[1] * d]; return inRing(...q, ring) ? q : [p[0] - n[0] * d, p[1] - n[1] * d] })
/** 선을 두께만큼 양쪽으로 벌린 띠. 꺾이는 데마다 물려서 틈이 없다 */
const strap = (line: Point[], t: number): Point[] => { const side = (o: number) => line.map((p, i): Point => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] - (c[1] - a[1]) / l * o, p[1] + (c[0] - a[0]) / l * o] }); return [...side(t / 2), ...side(-t / 2).reverse()] }
const rect = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** 북쪽 1층 물러난 벽. 깊이는 2025년 산책 영상에서 어림 */
const BACK: Point[] = [[-203.4, 196.4], [-194, 194.6], [-187.5, 196.4], [-171, 196.2], [-161, 195], [-157.4, 196.8], [-153.6, 202], [-153, 208], [-154.6, 213.6], [-151.4, 215.4]]
/** 방목학술정보관: 연두색 유리 띠를 두른 몸통, 풀 심은 지붕, 가운데 큰 천창 */
export function buildLibrary(_: Point[], ground: Ground) {
  const ring = curve(EDGE, 150), D = terrace((x, z) => ground.at(x, z)), R = D + 10.4, low = Math.min(...EDGE.map(p => ground.at(...p))), L = adminLane((x, z) => ground.at(x, z)) + .63, b = new Builder(), s = new Sheets(), core = inset(ring, 1.1)
  const inner = (p: Point) => p[0] < -194.8 && p[1] > 223.6 && p[1] < 256.6, north = (p: Point) => !inner(p) && (p[1] < 200 || p[0] < -205), west = (p: Point) => north(p) && p[0] < -205 && p[1] > 205, open = (p: Point) => north(p) && !west(p), deck = (p: Point) => p[0] > -160 && p[1] >= 200 && p[1] < 215.8, wood = (p: Point) => p[0] > -160 && p[1] >= 215.8 && p[1] < 223.4 // 동쪽: 층층이 트인 베란다, 바랜 나무 벽, 유리 몸통 차례
  const run = (keep: (p: Point) => boolean, from = ring) => { const out: Point[][] = []; let line: Point[] = []; const start = Math.max(0, from.findIndex((p, i) => !keep(p) && keep(from[(i + 1) % from.length]))); for (let i = 1; i <= from.length; i++) { const p = from[(start + i) % from.length]; if (keep(p)) line.push(p); else { if (line.length) out.push([...line, p]); line = [] } } if (line.length) out.push(line); return out }
  // 몸통. 유리 뒤에 어두운 속을 둔다
  const posts: Solid[] = [], annex: THREE.Object3D[] = []
  // 1층 남서쪽은 마당과 다리 밑까지 나와 있다. 물결 윤곽 대신 그 벽을 따라간다
  const hollow = (p: Point) => p[0] < -181.2 && p[1] > 223.6, swap = (line: Point[]) => { let done = false; return line.flatMap(p => hollow(p) ? done ? [] : (done = true, GROUND_LINE) : [p]) }
  // 북쪽 1층은 벽이 다섯 걸음쯤 물러나 있다
  const under = (p: Point) => p[0] > -181 && p[1] < (p[0] > -160 ? 214.4 : 203) || p[0] > -187.8 && p[1] < 194
  const deep = (p: Point): Point => { let best: Point = BACK[0], far = 1e9; for (let i = 1; i < BACK.length; i++) { const a = BACK[i - 1], c = BACK[i], u = [c[0] - a[0], c[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1]))), q: Point = [a[0] + u[0] * t, a[1] + u[1] * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < far) { far = d; best = q } } return best }
  const skirt = inset(ring, .7), belly = inset(swap(ring.map((p, i): Point => { if (under(p)) return deep(p); return hollow(p) ? p : skirt[i] })), .3)
  b.volume(belly, low - 1, D - 1.04, '#3d494a'); b.volume(core, D - 1.1, R - .2, '#3d494a'); b.volume(inset(ring, .35), D - 1.12, D - 1, '#4b484a'); for (let x = -194; x < -181; x += 1.3) b.box(.04, .04, 2.5, x, D - 1.14, 255.7, '#8f8a86'); for (const z of [254.7, 255.7, 256.7]) b.box(11.6, .04, .04, -187.2, D - 1.14, z, '#8f8a86')
  b.volume([[-197.3, 254.7], [-196.2, 256.62], [-194.7, 256.7], [-195.4, 254.3]], D - 1.2, D - .9, '#aaa595')
  { const [x, z] = [-190.6, 256.8], y = ground.at(x, z) - .6; b.add(new THREE.CylinderGeometry(.33, .33, D - 1.1 - y, 22).translate(x, (D - 1.1 + y) / 2, z), '#cfcabd'); posts.push({ ring: rect(x - .33, z - .33, x + .33, z + .33), top: D - 1.1, bottom: y }) }
  // 유리 몸통의 아랫단. 큰길 쪽에서는 비스듬히 들려 붉은 나무 벽이 높이 드러난다. 2026년 거리뷰 두 자리에서 지붕 높이로 맞춤(1m 안팎)
  const HEM: Point[] = [[223, 1], [231, 1.2], [243, 2], [250, 1.6], [254.6, .8], [257.4, -1.04]], hem = (p: Point) => { if (p[0] < -157 || p[1] > 257.4) return D - 1.04; for (let i = 1; i < HEM.length; i++) if (p[1] <= HEM[i][0]) { const [a, u] = HEM[i - 1], [c, v] = HEM[i]; return D + u + (v - u) * Math.max(0, (p[1] - a) / (c - a)) } return D - 1.04 }
  for (const line of run(p => !inner(p) && !north(p) && !deck(p) && !wood(p))) { s.band(line, hem, D + 11, 'channel'); for (const [y, low] of [[0, true], [D + 2.8, false], [D + 7.2, false]] as const) line.forEach((p, i) => { if (!i) return; const q = line[i - 1], [u, v] = low ? [hem(q), hem(p)] : [y, y]; if (low ? hem(p) > D - 1 || hem(q) > D - 1 : y > hem(p) + .2) b.add(slab(q, p, .3, [u - .09, v - .09], [u + .09, v + .09]), '#dfe8e2') }); const flat = line.filter(p => hem(p) <= D - 1); if (flat.length > 1) b.volume(strap(flat, .44), D - 1.16, D - .84, '#b5b09f') } // 광장 쪽 밑단은 굵은 베이지 테
  const street = (p: Point) => p[0] > -156 && p[1] >= 223.4 && p[1] < 252 // 큰길 쪽 아래층은 나무 살 벽
  for (const line of run(p => !inner(p) && !north(p) && !street(p) && !under(p) && !wood(p) && !hollow(p), inset(ring, .7))) { s.band(line, low - 1, L + .02, 'curtain'); s.band(line, L, D - 1.04, 'front') }
  for (const line of run(street, inset(ring, .7))) s.band(line, low - 1, D - 1.04, 'slats'); for (const line of run(p => p[0] > -157 && p[1] >= 223.4 && p[1] < 257.6, inset(ring, .7))) s.band(line, D - 1.04, D + 3.2, 'slats')
  { // 큰길 쪽 북쪽 절반. 높이는 큰길 거리뷰 한 자리에서 잼(1m 안팎)
    const strip = (line: Point[], y: number) => line.forEach((p, i) => { if (i) b.add(slab(line[i - 1], p, .34, [y - .08, y - .08], [y + .08, y + .08]), '#dfe8e2') })
    for (const line of run(deck)) { s.band(line, D + 2.2, D + 11, 'channel'); s.band(line, D - 3, D - .2, 'channel'); for (const y of [D + 2.2, D - .2, D - 3]) strip(line, y) }
    for (const line of run(deck, inset(ring, 2.4))) s.band(line, D - .2, D + 2.2, 'slats')
    for (const line of run(wood)) { s.band(line, D + 3.1, D + 11, 'channel'); strip(line, D + 3.1) }
    for (const line of run(wood, inset(ring, .5))) { s.band(line, low - 1, D + 3.1, 'cedar'); const a = line[0], c = line[line.length - 1], d = Math.hypot(c[0] - a[0], c[1] - a[1]), yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), n: Point = [-(c[1] - a[1]) / d, (c[0] - a[0]) / d], out = n[0] > 0 ? 1 : -1
      const hole = (f: number, y: number, w: number, h: number, tone: string, o = .12) => b.box(w, h, .12, a[0] + (c[0] - a[0]) * f + n[0] * out * o, y, a[1] + (c[1] - a[1]) * f + n[1] * out * o, tone, yaw)
      for (const f of [.42, .58, .74]) { hole(f, D + .5, .5, 3.3, '#c9d3d0'); hole(f, D + 5, .62, 2.5, '#8a5f49', .66) } hole(.82, D - 3.2, .5, 2.9, '#c9d3d0'); hole(.62, D - 7, 1.9, 2.4, '#4b5c5c') }
  }
  s.band(GROUND_LINE, low - 1, L + .02, 'curtain'); b.box(.3, D - 1.02 - L, .3, POST[0], (D - 1.02 + L) / 2, POST[1], '#bcc2b6', DOOR_YAW); b.box(.2, D - 1.1 - L, .2, -181.2, (D - 1.1 + L) / 2, 257.4, '#bcc2b6')
  for (const line of run(open)) { for (const [y0, y1] of [[D + 5.9, D + 11], [D + 1.4, D + 4], [D - 3, D - .2]]) s.band(line, y0, y1, 'channel'); for (const y of [D + 5.9, D + 4, D + 1.4, D - .2, D - 3]) line.forEach((p, i) => { if (i) b.add(slab(line[i - 1], p, .34, [y - .08, y - .08], [y + .08, y + .08]), '#dfe8e2') }) }
  for (const line of run(open, inset(ring, .8))) { for (const [y0, y1] of [[D + 4, D + 5.9], [D - .2, D + 1.4]]) { s.band(line, y0, y1, 'slats'); line.forEach((c, i) => { if (i) b.add(slab(line[i - 1], c, .16, [y1 - .55, y1 - .55], [y1, y1]), '#2b211d') }); for (let i = 4; i < line.length - 3; i += 9) b.add(slab(line[i], line[i + 1], .24, [y0 + .4, y0 + .4], [y1 - .5, y1 - .5]), '#4d6466') } const shut = line.filter(p => !under(p)); if (shut.length > 1) { s.band(shut, low - 1, L + .02, 'curtain'); s.band(shut, L, D - 3, 'front') } }
  // 서쪽 길가: 위는 이어진 유리, 1층은 들어간 붉은 나무 벽. 2023년 영상 424초
  for (const line of run(west)) { s.band(line, D - 3, D + 11, 'channel'); for (const y of [D + 8.4, D + 4.6, D + .8, D - 3]) line.forEach((p, i) => { if (i) b.add(slab(line[i - 1], p, .24, [y - .05, y - .05], [y + .05, y + .05]), '#dfe8e2') }); b.volume([...line, ...inset(ring, 1.4).filter(west).reverse()], D - 3.04, D - 2.9, '#35312f') }
  for (const line of run(west, inset(ring, .85))) s.band(line, low - 1, D - 2.9, 'slats')
  // 북쪽 가운데: 2층까지 이어진 통유리와 그 옆 회색 살판. 길 건너 거리뷰 두 자리
  const part = (x0: number, x1: number) => run(p => p[1] < 200 && p[0] > x0 && p[0] < x1, inset(ring, -.07))
  for (const line of part(-199, -188)) s.band(line, D - .2, D + 5.9, 'channel'); for (const line of part(-184.4, -175)) s.band(line, D - 3, D - .2, 'louvre')
  { // 기둥 뒤 갈색 벽과 좁은 창 두 짝씩, 격자 천장, 네모 돌기둥
    s.band(BACK, low - 1, D - 3, 'slats'); const lip = run(under, inset(ring, .3)).flat(); b.volume([...lip, ...[...BACK].reverse()], D - 3.06, D - 1, '#35312f')
    const pace = (line: Point[], every: number, from: number, act: (p: Point, yaw: number) => void) => { let past = 0, next = from; for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]); for (; d > .01 && next <= past + d; next += every) { const t = (next - past) / d; act([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], -Math.atan2(c[1] - a[1], c[0] - a[0])) } past += d } }
    pace(BACK, 5.4, 2.6, (p, yaw) => { for (const e of [-.75, .75]) { const x = p[0] + Math.cos(yaw) * e, z = p[1] - Math.sin(yaw) * e, y = ground.at(...p); b.box(.62, 2.9, .16, x, y + 2, z, '#b9bdb9', yaw); for (const [m, h] of [[1.05, .75], [2.35, 1.5]]) b.box(.46, h, .2, x, y + m, z, '#33464a', yaw) } })
    for (let x = -187; x < -155; x += 1.5) b.box(.07, .05, 3.8, x, D - 3.08, 193.2, '#8b8783'); for (const z of [192.2, 193.7]) b.box(32, .05, .07, -171, D - 3.08, z, '#8b8783')
    pace(lip, 5.8, 1.2, (p, yaw) => { const q = deep(p), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = p[0] + (q[0] - p[0]) / l * .7, z = p[1] + (q[1] - p[1]) / l * .7, y = ground.at(x, z) - .6; b.box(.68, D - 3 - y, .68, x, (D - 3 + y) / 2, z, '#c9beb2', yaw); posts.push({ ring: rect(x - .34, z - .34, x + .34, z + .34), top: D - 3, bottom: y }) })
    // 지하주차장 들머리 옆 돌벽과 흡기창
    const side = lip.filter(p => p[0] < -174).map((p): Point => [p[0], p[1] - .1])
    for (let i = 1; i < side.length; i++) { const a = side[i - 1], c = side[i], g = [ground.at(...a), ground.at(...c)], top = D - 3.95, foot = Math.min(...g) - .5; b.add(slab(a, c, .3, [foot, foot], [top, top]), '#c6c1b6'); b.add(slab(a, c, .4, [top, top], [top + .1, top + .1]), '#dedad0'); posts.push({ ring: [a, c, [c[0], c[1] + .4], [a[0], a[1] + .4]], top, bottom: foot }); const y = Math.max(...g) + .4; if (i % 5 && c[0] < -175.5 && top - .35 - y > .5) { b.add(slab(a, c, .34, [y, y], [top - .35, top - .35]), '#6d6b66'); for (let h = y + .06; h < top - .4; h += .13) b.add(slab(a, c, .42, [h, h], [h + .06, h + .06]), '#cfcbc2') } }
  }
  for (const line of run(inner)) { s.band(line, D - .9, D + 2.8, 'curtain', .4); s.band(line, D + 2.8, D + 11, 'channel'); for (const y of [D + 2.8, D + 7.2]) line.forEach((p, i) => { if (i) b.add(slab(line[i - 1], p, .2, [y - .07, y - .07], [y + .07, y + .07]), '#dfe5e0') }) }
  { // 물결 유리에 난 좁고 긴 창. 위아래 층이 어긋난다. 개수와 간격은 어림
    let past = 0; const face = ring.filter(p => p[1] > 233 && p[0] > -190).sort((p, q) => Math.atan2(p[1] - 235, p[0] + 172) - Math.atan2(q[1] - 235, q[0] + 172)); let next = 5
    for (let i = 1; i < face.length; i++) { const a = face[i - 1], c = face[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]); if (d > 6) continue; while (next < past + d) { const t = (next - past) / d, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, yaw = -Math.atan2(c[1] - a[1], c[0] - a[0]), low = Math.round(next / 2.1) % 2 ? D + 3.5 : D + 7.9; b.box(.66, 2.5, .2, x, low + 1.25, z, '#d3e2da', yaw); b.box(.5, 1.95, .24, x, low + 1, z, '#b3cfc5', yaw); b.box(.5, .32, .24, x, low + 2.2, z, '#9dbab1', yaw); next += 2.1 } past += d } }
  // 동쪽 찻길 쪽 유리 온실과 갈색 벽
  { const y = D - 5; // 지하에서 올라오는 계단집: 유리 격자 지붕, 얇은 베이지 테, 북쪽은 콘크리트 판. 남쪽은 낮은 담을 두른 계단. 자리는 항공사진, 높이는 2026년 거리뷰 두 자리(30cm 안팎), 남쪽 담 높이는 어림
    annex.push(annexGlass([[-136.8, 247.3], [-136.8, 239]], y - 4.4, y)); s.band([[-141.5, 247.3], [-136.8, 247.3]], y - 4.4, y, 'milk'); s.band([[-136.8, 239], [-141.5, 239]], y - 5, y, 'cement'); s.band([[-141.5, 239], [-141.5, 247.3]], y - 5, y, 'slats'); b.volume(rect(-141.4, 239.1, -136.9, 247.2), y - 5, y - 4.4, '#8d887c')
    for (const [w, d, x, z] of [[.16, 8.6, -136.74, 243.15], [.16, 8.6, -141.56, 243.15], [4.9, .16, -139.15, 238.94], [4.9, .16, -139.15, 247.36]]) b.box(w, .26, d, x, y + .1, z, '#c8b18f'); for (const z of [239, 247.3]) b.box(.16, 4.4, .16, -136.76, y - 2.2, z, '#cbc5b4')
    b.volume(rect(-141.5, 239, -136.8, 247.3), y + .02, y + .1, '#c2cdc4'); for (let z = 240; z < 247; z += 1.04) b.box(4.7, .05, .06, -139.15, y + .12, z, '#8e978f'); for (let x = -140.6; x < -137; x += .94) b.box(.06, .05, 8.3, x, y + .12, 243.15, '#8e978f')
    b.box(.1, 2.3, 1.7, -141.56, y - 2.1, 246.3, '#33434a'); for (const z of [245.45, 246.3, 247.15]) b.box(.06, 2.3, .07, -141.62, y - 2.1, z, '#c3cbcb')
    const line: Point[] = [[-141.4, 247.4], [-141.4, 256.6], [-138.9, 256.6], [-138.9, 247.4]]; for (let i = 1; i < 4; i++) { const p = line[i - 1], q = line[i], g = [ground.at(...p), ground.at(...q)]; b.add(slab(p, q, .16, [g[0] - 1, g[1] - 1], [g[0] + .95, g[1] + .95]), '#d3cfc3'); b.add(slab(p, q, .22, [g[0] + .95, g[1] + .95], [g[0] + 1.02, g[1] + 1.02]), '#e4e1d7'); posts.push({ ring: rect(Math.min(p[0], q[0]) - .1, Math.min(p[1], q[1]) - .1, Math.max(p[0], q[0]) + .1, Math.max(p[1], q[1]) + .1), top: Math.max(...g) + 1, bottom: Math.min(...g) - 1 }) } }
  // 지붕: 풀밭, 가운데 나무 마당과 가림살, 돌 띠, 방 두 개, 천창
  b.volume(inset(ring, .3), R - .3, R, '#7e8a5a'); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; b.add(slab(p, q, .2, [R, R], [D + 11.04, D + 11.04]), '#dfe6e1') })
  const lay = (x0: number, z0: number, x1: number, z1: number, tone: string, up = .08) => b.box(x1 - x0, up, z1 - z0, (x0 + x1) / 2, R + up / 2, (z0 + z1) / 2, tone)
  lay(-214.4, 200, -167, 206, '#8d8272'); lay(-214.6, 206.2, -167, 208.6, '#a39c8c', .12); for (let x = -214; x < -167; x += 1.6) b.box(.12, .12, 2.6, x, R + 2.4, 207.4, '#8c8676'); for (const z of [206.3, 208.5]) { b.box(47, .14, .14, -190.6, R + 2.35, z, '#8c8676'); for (let x = -213; x < -167; x += 7.6) b.box(.14, 2.3, .14, x, R + 1.15, z, '#8c8676') }
  lay(-210.6, 216.4, -153, 221, '#a7a08f'); for (const [x0, z0, x1, z1] of [[-206, 194, -196.6, 200], [-212.6, 196, -209, 200], [-199, 209.6, -190, 216.4], [-204, 214.8, -194, 209.6], [-179, 209, -170.6, 213.4]]) b.add(slab([x0, z0], [x1, z1], .9, [R, R], [R + .07, R + .07]), '#c6bfac')
  for (const [x0, z0, x1, z1] of [[-214, 209, -205.4, 217.8], [-166.4, 206.8, -157.4, 216.6]]) { b.volume(rect(x0, z0, x1, z1), R, R + 3.4, '#cfc9ba'); b.volume(rect(x0 + .4, z0 + .4, x1 - .4, z1 - .4), R + 3.4, R + 3.45, '#a89f8f') }
  { // 북동쪽 붉은 나무 바닥 위 냉각기: 동서로 세 줄, 남북으로 다섯 줄(항공사진)
    b.volume([[-174, 191.4], [-155, 191.2], [-152.6, 194], [-151.8, 199.4], [-152.4, 215.4], [-157.2, 215.4], [-157.2, 206.6], [-161.6, 206.6], [-161.6, 197.4], [-174, 197.8]], R, R + .08, '#6f4a40')
    const unit = (x: number, z: number, w: number, d: number) => { b.box(w, 1.25, d, x, R + .75, z, '#d7dad8'); b.box(w * .72, .05, d * .72, x, R + 1.4, z, '#8b9294') }
    for (const z of [192.4, 194.6, 196.8]) { b.box(17, .12, .9, -164.6, R + .14, z, '#a9a39a'); for (let x = z < 193 ? -165.6 : -172.6; x < -154.6; x += 1.62) unit(x, z, 1.45, .95) }
    for (const x of [-159.8, -158.1, -156.4, -154.7, -153]) for (let z = 199; z < (x > -157 ? 214.6 : 206); z += 1.62) unit(x, z, .95, 1.45) }
  const sky: Point[] = [[-192.6, 221.4], [-190.6, 220.4], [-175, 220.4], [-172.4, 224], [-173.2, 228.4], [-172, 231.4], [-173.6, 237.6], [-190.4, 238], [-193, 228]]; b.volume(sky, R, R + 1, '#dedbd0'); b.volume(inset(sky, .6), R + 1, R + 1.5, '#8fb8b8'); for (let x = -190; x < -174; x += 2.1) b.box(.1, .1, 16, x, R + 1.55, 229.2, '#d9e3e0'); for (let z = 222; z < 238; z += 2.1) b.box(18, .1, .1, -182.4, R + 1.55, z, '#d9e3e0')
  const solid = curve(EDGE, 60), solids: Solid[] = [...posts, { ring: swap(solid.map(p => under(p) ? deep(p) : p)), top: D - 1.1 }, { ring: solid, top: R + .6, bottom: D - 1.1 }, { ring: rect(-141.6, 238.9, -136.7, 247.4), top: D - 4.8 }]
  return { meshes: [...b.finish(), ...s.finish(), ...annex, ...libraryGlass(L, D - 1.02, D - 1.1)] as THREE.Object3D[], base: ground.at(-198, 256), top: D + 13, roof: R, decks: [] as Deck[], solids, ring: solid }
}

/** 도서관 세움 간판 얼굴: 남색 바탕, 가는 흰 세로줄, 세로로 누운 글자 */
let face: THREE.MeshStandardMaterial | undefined
function pylon() {
  if (face) return face
  const c = document.createElement('canvas'), p = c.getContext('2d')!; c.width = 296; c.height = 1024; p.fillStyle = '#1f2450'; p.fillRect(0, 0, 296, 1024); p.fillStyle = '#c9cfe4'; for (const x of [14, 26, 38, 160, 172, 270, 282]) p.fillRect(x, 0, 2.5, 1024)
  p.fillStyle = '#ffffff'; p.textBaseline = 'middle'; for (const [text, x, from, size, room] of [['LIBRARY', 98, 300, 128, 690], ['MYONGJI UNIVERSITY', 200, 24, 46, 520], ['BANGMOK LIBRARY', 200, 560, 46, 430], ['MYONGJI UNIVERSITY BANGMOK LIBRARY', 244, 24, 38, 970]] as const) { p.save(); p.translate(x, from); p.rotate(Math.PI / 2); p.font = `800 ${size}px Arial,"Malgun Gothic",sans-serif`; p.fillText(text, 0, 0, room); p.restore() }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return face = new THREE.MeshStandardMaterial({ map, roughness: .6 })
}
const STEEL = '#aeb7b8', LOUVRE = '#aea798', RUST = '#613a32'
export function humanMiddle(k: Kit) {
  const D = terrace(k.y), s = new Sheets(), g = (p: Point) => k.y(...p)
  /** 난간: 기둥과 가로줄 */
  const rail = (line: Point[], y: Rise, up = 1.1, tone = STEEL, gap = 1.8) => { const at = (p: Point) => typeof y === 'number' ? y : y(p); for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / gap)); for (let j = 0; j < n; j++) { const p: Point = [a[0] + (c[0] - a[0]) * j / n, a[1] + (c[1] - a[1]) * j / n], q: Point = [a[0] + (c[0] - a[0]) * (j + 1) / n, a[1] + (c[1] - a[1]) * (j + 1) / n]; k.b.box(.055, up, .055, p[0], at(p) + up / 2, p[1], tone); if (i === line.length - 1 && j === n - 1) k.b.box(.055, up, .055, q[0], at(q) + up / 2, q[1], tone); for (const u of [.3, .58, .84, 1]) k.b.add(slab(p, q, u === 1 ? .06 : .03, [at(p) + up * u, at(q) + up * u], [at(p) + up * u + .045, at(q) + up * u + .045]), tone) } } }
  const thin = (line: Point[], top: number, bottom: number, t = .2) => { for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n: Point = [-(c[1] - a[1]) / d * t / 2, (c[0] - a[0]) / d * t / 2]; k.blocks.push({ ring: [[a[0] - n[0], a[1] - n[1]], [c[0] - n[0], c[1] - n[1]], [c[0] + n[0], c[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], top, bottom }) } }
  const column = (x: number, z: number, top: number, r = .45, low = k.soil(x, z) - .5) => { k.b.add(new THREE.CylinderGeometry(r, r, top - low, 20).translate(x, (top + low) / 2, z), '#cfcabd'); k.blocks.push({ ring: rect(x - r, z - r, x + r, z + r), top, bottom: low }) }

  // 국제관 앞 붉은 다리와 도서관 파라솔 마당
  const S = 256.5, wall = curve(EDGE, 150).filter(([x, z]) => x < -195 && x > -211.6 && z > 224 && z < 256), side: Point[] = wall[0][1] > wall[wall.length - 1][1] ? wall : [...wall].reverse()
  // 다리 북쪽 턱은 안으로 둥글게 말려 들어와 서쪽 벽 위로 이어진다. 항공사진과 2023년 영상 두 장면에서 맞춤(0.5m 안팎)
  const brow = curve([[-212.6, 251.35], [-210.6, 251.1], [-209.75, 250.3], [-209.7, 248.7], [-210.5, 247.2], [-212.1, 246.2], [-213.2, 244.8], [-213.35, 243], [-212.9, 236], [-212.4, 229], [-212, 223.6]], 34, false)
  const yard: Point[] = [[-248.7, 251.5], ...brow, ...[...side].reverse(), [-195.6, S], [-216, S], [-248.4, S]]
  k.platform(yard, D, 'brick', '#8d8778', .85); k.platform([[-248.6, 251.6], [-216.2, 251.4], [-216.2, 256.3], [-248.3, 256.3]], D + .04, 'brick', '#a5614c', .05); { const u = new THREE.ShapeGeometry(toShape(yard)).rotateX(-Math.PI / 2).translate(0, D - 1, 0), low = new THREE.Mesh(u, new THREE.MeshStandardMaterial({ color: '#4b484a', emissive: '#1d1c1e', roughness: .8, side: THREE.DoubleSide })); k.out.push(low) }
  const bridge: Point[] = [[-248.4, S], [-238.4, S]], rust: Point[] = Array.from({ length: 7 }, (_, i): Point => [-238.4 + i * 18.1 / 6, S]), front: Point[] = [[-220.3, S], [-196, S]], back: Point[] = [[-248.6, 251.4], ...brow], hang = ([x]: Point) => D - 1.45 - Math.max(0, (-220.3 - x) * .1), rise = ([x]: Point) => D + .85 + Math.max(0, (-220.3 - x) * .045)
  for (const line of [bridge, front, back.slice(0, 2)]) { s.band(line.map(([x, z]): Point => [x, z + (line[0][1] < 252 ? -.12 : .12)]), D - 1.05, D + .62, 'louvre'); for (let i = 1; i < line.length; i++) k.b.add(slab(line[i - 1], line[i], .22, [D - 1, D - 1], [D + .6, D + .6]), LOUVRE) }
  // 둥근 턱: 꺾이는 데마다 물려 한 덩어리로 만든다
  const roll = (t: number, y0: number, y1: number, tone: string) => k.b.volume(strap(brow, t), y0, y1, tone)
  roll(.34, D - .46, D + .16, '#c3bdae'); roll(.14, D - .56, D - .46, '#5d5a53'); roll(.28, D - 1.06, D - .56, '#b7b1a2')
  for (let i = 1; i < rust.length; i++) k.b.add(slab(rust[i - 1], rust[i], .2, [hang(rust[i - 1]), hang(rust[i])], [rise(rust[i - 1]) - .04, rise(rust[i]) - .04]), RUST)
  s.band(rust.map(([x, z]): Point => [x, z + .13]), hang, rise, 'slats'); s.band(rust.map(([x, z]): Point => [x, z - .13]), D, rise, 'slats')
  // 붉은 벽 끝이 난간 안쪽으로 휘어 들어가 천장 밑에 걸린다
  { const tail: Point[] = [[-220.3, S], [-218.6, 256.3], [-217.2, 255.95], [-215.9, 255.7], [-214.1, 255.6]]; for (let i = 1; i < tail.length; i++) k.b.add(slab(tail[i - 1], tail[i], .1, [D - 1.5, D - 1.5], [D - 1, D - 1]), '#6b433c'); k.b.volume([...tail, [-214.1, S], [-220.3, S]], D - 1.12, D - 1.02, '#d9d5c9') }
  rail([[-248.4, S], [-238.6, S]], D + .6, .75); rail(front, D + .6, .6); rail(back, D + .14, 1.05); thin([[-248.4, S], [-196, S]], D + 1.4, D - 1); thin(back, D + 1.4, D - 1)
  for (const [x0, x1] of [[-238.2, -233.4], [-220.6, -214.3]]) { k.b.box(x1 - x0, .75, 1.3, (x0 + x1) / 2, D + .37, S - .85, RUST); k.b.box(x1 - x0 - .2, .1, 1.1, (x0 + x1) / 2, D + .74, S - .85, '#59482f'); for (let x = x0 + .6; x < x1 - .3; x += .8) k.grow(x, D + .74, S - .85, 4, .5); k.blocks.push({ ring: rect(x0, S - 1.5, x1, S - .2), top: D + 1.4, bottom: D - 1 }) }
  for (const x of [-228.6, -226]) { k.b.box(2, .08, .55, x, D + .45, 254.6, '#7a4a35'); for (const u of [-.8, .8]) k.b.box(.08, .45, .5, x + u, D + .22, 254.6, '#3a3d40') } for (const x of [-213.4, -210.6, -207.8, -205]) { k.b.box(2.1, .08, .55, x, D + .45, 255.6, '#5d3a30'); k.b.box(2.1, .5, .06, x, D + .75, 255.95, '#5d3a30') }
  for (const [x, z] of [[-230.4, 255.2], [-219.4, 255.5], [-208.9, 253.7]]) column(x, z, D - .95, .33); for (const [x, z] of [[-220.8, 256], [-218.1, 255.3], [-218.8, 257]]) { const y = k.soil(x, z); k.b.add(new THREE.CylinderGeometry(.27, .27, .47, 18).translate(x, y + .23, z), '#c9c5b9'); k.blocks.push({ ring: rect(x - .25, z - .25, x + .25, z + .25), top: y + .47, bottom: y - .5 }) } // 다리 밑이라 k.y는 윗판 높이다. 맨땅은 k.soil
  // 다리 밑: 기둥을 두른 노란 동그라미, 돌 말뚝의 띠, 비탈의 맨흙, 세워 둔 배달 오토바이. 2020·2023년 탐방 영상, 오토바이 자리는 어림
  { const O: Point = [-219.4, 255.5], ring: Point[] = Array.from({ length: 41 }, (_, i): Point => [O[0] + Math.cos(i * Math.PI / 20) * 2.15, O[1] + Math.sin(i * Math.PI / 20) * 2.15]); for (let i = 1; i < ring.length; i++) { const [p, q] = [ring[i - 1], ring[i]], [yp, yq] = [k.soil(...p), k.soil(...q)]; k.b.add(slab(p, q, .17, [yp - .02, yq - .02], [yp + .035, yq + .035]), '#d9a53a') }
    for (const [x, z] of [[-220.8, 256], [-218.1, 255.3], [-218.8, 257]]) { const y = k.soil(x, z); k.b.add(new THREE.CylinderGeometry(.275, .275, .05, 18).translate(x, y + .35, z), '#8f8b80'); for (let i = 0; i < 3; i++) k.b.box(.07, .05, .02, x + (i - 1) * .1, y + .35, z + .27 - Math.abs(i - 1) * .02, i % 2 ? '#26282a' : '#d9a53a') }
    const X = -228.2, Z = 252.9, y = k.soil(X, Z); for (const u of [-.62, .62]) { k.b.add(new THREE.TorusGeometry(.24, .07, 8, 20).translate(X + u, y + .31, Z), '#1f2123'); k.b.add(new THREE.CylinderGeometry(.09, .09, .1, 12).rotateX(Math.PI / 2).translate(X + u, y + .31, Z), '#8d9396') }
    k.b.box(.75, .3, .26, X - .02, y + .5, Z, '#a3261f'); k.b.box(.62, .1, .3, X - .2, y + .74, Z, '#1f2123'); k.b.box(.12, .62, .2, X + .46, y + .68, Z, '#a3261f'); k.b.box(.06, .05, .62, X + .42, y + 1.02, Z, '#26282a'); k.b.box(.46, .4, .44, X - .62, y + 1, Z, '#2b2d2f'); k.solid(X, Z, 1.6, .5, 0, y + 1.1, y - .5) }
  // 앞길 가장자리 검은 돌, 유리벽 밑 빨간 소화기 상자. 2025년 탐방 영상
  for (const [x, z] of [[-212.2, 253.4], [-212, 254.9], [-211.9, 256.4], [-211.8, 257.7], [-211.7, 258.9], [-211.9, 262.6], [-212.6, 263.9], [-213.9, 264.7], [-215.2, 265.3]]) { const y = k.soil(x, z); k.b.box(.34, .36, .34, x, y + .16, z, '#232527'); k.blocks.push({ ring: rect(x - .23, z - .23, x + .23, z + .23), top: y + .34, bottom: y - .5 }) }
  { const x = -207.4, z = 250, y = k.soil(x, z); k.b.box(.42, .4, .3, x, y + .22, z, '#b3271f'); k.b.box(.12, .1, .12, x, y + .47, z, '#26282a') }
  // 다리와 마당 밑면: 짙은 판에 네모 살
  { const y = D - 1.03, tone = '#85807c', cell = 1.3; for (let x = -247.4; x < -196; x += cell) k.b.box(.04, .04, 4.7, x, y, 254, tone); for (let z = 252.2; z < S; z += cell) k.b.box(51.6, .04, .04, -222.2, y, z, tone)
    for (const [x, z] of [[-243, 254], [-233, 254], [-221, 254], [-214.6, 253.6], [-208, 253.4], [-201.6, 255]]) k.b.add(new THREE.CylinderGeometry(.13, .13, .05, 12).translate(x, y - .02, z), '#e9e6dc') }
  // 마당 위를 지나는 유리 띠
  const ribbon = curve([[-212.2, 221.4], [-213.2, 232], [-213.6, 241.4], [-211.6, 244.6], [-203.4, 250.6], [-195, 256.8]], 40, false), off = (d: number): Point[] => ribbon.map((p, i) => { const a = ribbon[Math.max(0, i - 1)], c = ribbon[Math.min(ribbon.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] - (c[1] - a[1]) / l * d, p[1] + (c[0] - a[0]) / l * d] })
  for (const d of [-.95, .95]) s.band(off(d), D + 8, D + 11, 'channel'); const lane = [...off(.95), ...off(-.95).reverse()]; k.b.volume(lane, D + 8, D + 8.12, '#c9d4cc'); k.b.volume(lane, D + 10.8, D + 11, '#d3d1c5'); for (const [x, z] of [[-213.5, 242.4], [-213, 230], [-203.8, 250.2]]) column(x, z, D + 8, .42, D - .5)
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, .08, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4f86c6', roughness: .5 })), nine = plate('9', 1.35, '#ffffff'), x = -214.5, z = 239.5; disc.position.set(x, D + 9.5, z); disc.rotation.y = -Math.PI / 2; nine.position.set(x - .07, D + 9.5, z); nine.rotation.y = -Math.PI / 2; k.out.push(disc, nine) }
  for (const [x, z, r] of [[-195, 224, 1], [-195.4, 230, .85], [-194.6, 236, 1.1], [-170, 226, .95], [-170.2, 234, .85]]) k.grow(x, D + 10.4, z, 4, r) // 옥상 떨기
  { const bed: Point[] = [[-207, 231], [-205.4, 231], [-204.9, 241.4], [-208, 239.8]]; k.b.volume(bed, D, D + .5, '#e3e0d6'); k.b.volume(inset(bed, .3), D + .5, D + .56, '#6d5a43'); for (let i = 0; i < 7; i++) k.grow(-206.2 - i * .06, D + .54, 232 + i * 1.25, 4, .62); k.blocks.push({ ring: bed, top: D + .6, bottom: D - 1 }) }
  for (const [x, z] of [[-209.8, 232.4], [-210.1, 236.2], [-201.6, 232.8], [-201.4, 238.6], [-201.4, 242.6], [-201.6, 247.6]]) {
    k.b.add(new THREE.ConeGeometry(1.45, .55, 8).translate(x, D + 2.75, z), '#efece2'); k.b.add(new THREE.CylinderGeometry(.03, .03, 2.6, 8).translate(x, D + 1.3, z), '#8c8f90'); k.b.add(new THREE.CylinderGeometry(.5, .5, .04, 16).translate(x, D + .72, z), '#e6e3da'); k.b.add(new THREE.CylinderGeometry(.28, .3, .06, 12).translate(x, D + .03, z), '#77797a'); k.blocks.push({ ring: rect(x - .4, z - .4, x + .4, z + .4), top: D + .8, bottom: D - 1 })
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5, cx = x + Math.cos(a) * .95, cz = z + Math.sin(a) * .95; k.b.box(.44, .05, .44, cx, D + .44, cz, '#4b4340', -a); k.b.box(.05, .5, .44, cx + Math.cos(a) * .2, D + .7, cz + Math.sin(a) * .2, '#4b4340', -a); k.b.box(.34, .42, .34, cx, D + .21, cz, '#3a3533', -a) }
  }

  // 학생회관 쪽 계단 머리: 넓은 콘크리트 참과 길을 따라 비스듬한 물받이. 2025년 거리뷰
  { const at = (x: number, z: number): [number, number, number] => [x, k.y(x, z) + .035, z], n = 6, A: [Point, Point] = [[-248.9, 261.2], [-248.3, 265.3]], C: [Point, Point] = [[-246.5, 261.7], [-246.4, 264.8]], on = ([p, q]: [Point, Point], f: number): Point => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const p = (a: number, c: number) => { const u = on(A, a), v = on(C, a); return at(u[0] + (v[0] - u[0]) * c, u[1] + (v[1] - u[1]) * c) }; k.face([p(i / n, j / 3), p((i + 1) / n, j / 3), p((i + 1) / n, (j + 1) / 3), p(i / n, (j + 1) / 3)], (i + j) % 2 ? '#c3b8a3' : '#bdb29d') }
    for (let i = 0; i < 15; i++) { const [x, z] = on(A, (i + .5) / 15); k.b.box(.24, .02, .1, x + .18, k.y(x + .18, z) + .05, z, '#3b3833', .14) } }

  // 도서관 정문: 다리 아래 둥근 유리벽, 세움 간판, 검은 돌
  { const [x, z] = DOOR, yaw = DOOR_YAW, gy = adminLane(k.y) + .64, n: Point = [Math.sin(yaw), Math.cos(yaw)], u: Point = [Math.cos(yaw), -Math.sin(yaw)], at = (a: number, d: number): Point => [x + u[0] * a + n[0] * d, z + u[1] * a + n[1] * d], put = (a: number, y: number, w: number, h: number, t: number, d: number, tone: string) => { const [px, pz] = at(a, d); k.b.box(w, h, t, px, gy + y, pz, tone, yaw) }
    // 유리문 두 짝씩 둘, 위 가로대, 왼쪽 안내판 둘, 입구 앞 낮은 단
    const FRAME = '#a9aea4', LEAF = '#2f383b'
    put(0, 1.3, 4.2, 2.6, .12, .06, '#4a5557'); for (const a of [-2.1, -.4, .45, 2.1]) put(a, 1.3, .12, 2.62, .24, .12, FRAME); put(0, 2.6, 4.32, .1, .24, .12, FRAME)
    for (const [a, w] of [[-1.25, 1.58], [1.275, 1.53]]) { put(a, 1.02, w, 2.04, .04, .14, LEAF); put(a, 2.09, w, .12, .2, .16, '#b4b8b0'); for (const y of [2.26, 2.4]) put(a, y, w, .02, .05, .15, '#59615f'); for (const e of [-w / 2 + .03, -.03, .03, w / 2 - .03]) put(a + e, 1.02, .035, 2, .05, .17, '#99a09c'); put(a, 1.02, w, .035, .06, .19, '#c4c8c2'); put(a, .06, w, .1, .05, .17, '#99a09c'); put(a - .3, 1.42, .2, .28, .02, .17, '#e8ece9') } put(1.45, .75, .36, .56, .02, .18, '#bfe0ea'); put(-.1, 1.5, .3, .34, .02, .14, '#e8ece9'); put(.2, 1.3, .36, .26, .02, .14, '#3f6fae')
    for (const [a, w, tone] of [[-4.15, 1.12, '#dcdedb'], [-2.85, .68, '#e4e6e3']] as const) { put(a, 1.2, w, 2, .1, .7, tone); if (w > 1) { put(a + .02, 1.62, .78, .2, .02, .76, '#b8332f'); for (let i = 0; i < 6; i++) put(a - .05, 1.3 - i * .1, .62, .02, .02, .76, '#a7abaa') } else put(a, 1.5, .4, .02, .02, .76, '#a7abaa'); put(a, .12, w, .24, .12, .7, '#2c3350'); const [px, pz] = at(a, .7); k.solid(px, pz, w, .2, yaw, gy + 2.3, gy - 1) } put(-3.42, 1.1, .2, 2.1, .06, .55, '#4c332f')
    // 무인 반납 기계, 빨간 배너, 파란 발판과 노란 점자 띠, 둘째 문과 안내판
    put(.1, .62, .46, 1.24, .36, .62, '#c9cbc6'); put(.1, 1.02, .3, .26, .06, .8, '#3a4a55'); put(-.6, .95, .26, 1.3, .2, .02, '#8f2a27'); put(.1, .012, 6.4, .024, 1.1, 1.05, '#666b75'); put(.1, .014, 6.4, .028, .16, 1.68, '#a05a54'); put(.1, .013, 7.4, .026, .34, 2.1, '#cfb15a')
    for (const [a, w] of [[-4.15, 1.12], [-2.85, .68]] as const) put(a + w / 2 + .05, 1.15, .1, 2.1, .18, .7, '#232a52')
    { const X = -184.2, Z = 254.52; k.b.box(2.3, 2.75, .14, X, gy + 1.38, Z, '#33414a'); for (const u of [-1.15, 0, 1.15]) k.b.box(.09, 2.8, .2, X + u, gy + 1.4, Z + .03, '#aab2ae'); k.b.box(2.4, .12, .2, X, gy + 2.4, Z + .03, '#aab2ae'); for (const u of [-.16, .16]) k.b.box(.04, 1, .08, X + u, gy + 1.2, Z + .16, '#dfe3e1')
      for (const [x, w] of [[-188.3, .95], [-187.4, .6]] as const) { k.b.box(w, 2.1, .12, x, gy + 1.1, 255.3, '#dcdedb'); k.b.box(.1, 2.1, .18, x + w / 2, gy + 1.1, 255.3, '#232a52'); if (w > .8) k.b.box(.6, .24, .03, x, gy + 1.65, 255.38, '#b8332f'); k.solid(x, 255.3, w, .2, 0, gy + 2.1, gy - 1) } }
    // 서쪽 유리벽 앞 떨기 화단
    { const bed: Point[] = [[-214.7, 223], [-215.1, 236], [-215.3, 243.6], [-214.5, 245.6], [-213.2, 246.5], [-212.5, 246], [-213, 245.4], [-213.2, 243.2], [-212.8, 236.6], [-212.2, 223]], y = gy + .15; k.b.volume(bed, y - 1.2, y, '#c4bfb3'); k.b.volume(inset([...bed].reverse(), .16), y, y + .03, '#5b4c37'); for (let i = 1; i < 5; i++) { const [p, q] = [bed[i - 1], bed[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let u = .3; u < d; u += .62) for (const o of [.55, 1.35]) k.grow(p[0] + (q[0] - p[0]) * u / d + (q[1] - p[1]) / d * o, y - .05, p[1] + (q[1] - p[1]) * u / d - (q[0] - p[0]) / d * o, 4, .52 + u * 7 % 1 * .12) } }
    k.sign('MYONGJI UNIVERSITY', ...at(0, .08), 3.12, .17, yaw, '#e4e8e5', undefined, gy); k.sign('BANGMOK LIBRARY', ...at(0, .08), 2.88, .2, yaw, '#e4e8e5', undefined, gy)
    const [mx, mz]: Point = [-210.55, 260.9], turn = -1, my = k.y(mx, mz); k.b.box(1.06, 3.8, .36, mx, my + 2.1, mz, '#1f2450', turn); k.b.box(1.08, .24, .38, mx, my + .1, mz, '#8d8f8e', turn); for (const d of [.19, -.19]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 3.8), pylon()); m.position.set(mx + Math.sin(turn) * d, my + 2.1, mz + Math.cos(turn) * d); m.rotation.y = turn + (d < 0 ? Math.PI : 0); k.out.push(m) } k.blocks.push({ ring: rect(mx - .5, mz - .5, mx + .5, mz + .5), top: my + 4, bottom: my - 1 })
  }

  // 국제관 서쪽 현관: 계단, 하얀 벽으로 감싼 경사로, 짙은 차양
  { const T = D + 1.2, x0 = -245.9, white = '#f0f1ee'; k.b.box(.12, 2.75, 3.1, x0 - .02, T + 1.38, 247.85, '#33464a'); for (const z of [246.3, 247.3, 248.4, 249.4]) k.b.box(.14, 2.75, .1, x0 - .06, T + 1.38, z, '#a9b3b4'); k.b.box(.14, .1, 3.1, x0 - .06, T + 2.1, 247.85, '#a9b3b4')
    k.b.box(1.35, .3, 4.6, x0 - .62, T + 2.98, 247.2, '#565d62'); k.b.box(1.45, .08, 4.8, x0 - .62, T + 3.17, 247.2, '#7a8286'); for (const [o, u, w, t] of [[-1.2, 2.55, .07, .6], [-.62, 2.28, 1.2, .07]] as const) k.b.box(w, t, .07, x0 + o, T + u, 245, '#4b5256'); k.platform([[x0 + .1, 246], [x0 + .1, 249.4], [-246.8, 249.4], [-246.8, 247.8], [-248.3, 247.6], [-249.3, 246], [-248, 245]], T, 'stone', '#c9c5ba', 2.4)
    for (let i = 0; i < 6; i++) { const y = T - .17 * (i + 1), x = -246.8 - .3 * (i + .5); k.b.box(.31, y - D + 1.6, 1.6, x, (y + D - 1.6) / 2, 248.6, i % 2 ? '#c4bfb2' : '#cfcabd'); k.deck(rect(x - .16, 247.8, x + .16, 249.4), () => y) }
    { const a: Point = [-248.7, 245.6], c: Point = [-253.4, 241], lay: Point[] = [[-248, 245], [-249.3, 246.4], [-253.6, 242.4], [-252.5, 240.6]], yc = k.y(-253.4, 241.4) + .03, h = (x: number, z: number) => { const f = Math.max(0, Math.min(1, ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / ((c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2))); return T + (yc - T) * f }; k.b.add(slab(a, c, 1.7, [yc - 1.5, yc - 1.5], [T, yc]), '#bdb9ae'); k.deck(lay, h); k.blocks.push({ ring: lay, top: yc + .3, bottom: yc - 2 }) }
    const lean = (p: Point, q: Point, yp: number, yq: number) => k.lean(p, q, .22, yp, yq, white, undefined, { cap: '#fafaf8' }), y0 = k.y(-254, 242.6); lean([-254, 242.6], [-250.7, 247.7], y0 + .95, D + 2.25); lean([-250.7, 247.7], [-246.9, 247.7], D + 2.25, D + 2.1); lean([-252.4, 240.4], [-247.6, 244.8], y0 + 1.2, D + 2.2); lean([-249, 249.6], [-246, 249.6], D + .5, D + 2.1)
    rail([[-248.7, 249.5], [-246.1, 249.5]], ([x]) => D + .5 + (x + 248.7) * .5, .55, '#6f93a0'); k.lean([-249.6, 249.4], [-248.8, 251.4], .25, D + .42, D + .42, white); rail([[-249.6, 249.4], [-248.8, 251.4]], D + .42, .7, '#6f93a0', 1)
    k.b.add(new THREE.CylinderGeometry(.03, .03, 1.6, 8).translate(-251.2, D + 2.3, 247.4), '#8d9396'); k.b.add(new THREE.CylinderGeometry(.42, .42, .06, 24).rotateX(Math.PI / 2).rotateY(-.9).translate(-251.35, D + 2.4, 247.55), '#a9b7bd')
    k.b.add(new THREE.CylinderGeometry(.42, .42, 1.1, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(-247.4, D + .85, 255.4), '#b9bec0'); k.b.box(1.1, .85, .84, -247.4, D + .43, 255.4, '#a4abad'); k.b.box(.9, .5, .86, -247.4, D + .7, 255.4, '#34393b'); k.blocks.push({ ring: rect(-248, 255, -246.8, 255.8), top: D + 1.2, bottom: D - 1 }) }
  // 숲을 두른 돌담. 모퉁이에서 오르막을 따라 돈다
  const nose = curve([[-260.6, 234.2], [-261.4, 235.2], [-262.4, 236.2], [-265.4, 239], [-269.4, 241.4], [-272.4, 243.1], [-276.2, 244.6], [-278.6, 244.7], [-279.8, 243.4], [-280.3, 240.6], [-280.2, 236.6], [-279.2, 231.6], [-277.2, 226], [-274, 219]], 44, false)
  for (let i = 1; i < nose.length; i++) { const [a, c] = [nose[i - 1], nose[i]], h = c[0] < -270 && c[1] < 226 ? .7 : .95; k.lean(a, c, .4, g(a) + h, g(c) + h, '#a89c86', undefined, { cap: '#aaa595' }) }
  s.band(nose.map((p, i): Point => { const a = nose[Math.max(0, i - 1)], c = nose[Math.min(nose.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] + (c[1] - a[1]) / d * .23, p[1] - (c[0] - a[0]) / d * .23] }), p => g(p) - .4, p => g(p) + .93, 'rubble')
  // 오르막 서쪽 높은 돌담
  const high: Point[] = [[-298, 255.4], [-295.4, 250], [-293.6, 245.4], [-292.4, 239.6], [-291.2, 234.4], [-289.1, 229.5]], top = k.y(-289.4, 243) + 2.7
  for (let i = 1; i < high.length; i++) k.lean(high[i - 1], high[i], .5, top, top, '#a89c86', undefined, { cap: '#b9ae9a' }); s.band(high.map(([x, z]): Point => [x + .28, z + .06]), p => g(p) - .6, top, 'diamond')
  // 현수막 셋. 글은 2025년 6월 거리뷰에서 읽히는 큰 글씨만
  for (const [x, z, w, up, tone, yaw, text, ink, size] of [[-293.1, 244, 6, 2, '#f1f1ee', 1.36, '안전 수칙을 지키는 당신이 진정한 명지인입니다.', '#c8354a', .36], [-292.6, 240.8, 4.6, 1.05, '#e6f0ee', 1.4, '교양 마이크로디그리 이수 안내', '#1f8f8c', .34], [-292.2, 238.4, 3.6, .3, '#f3d3dc', 1.4, '천원의 아침밥', '#d8527f', .42]] as const) { k.b.box(w, .72, .04, x + .42, top - 2.6 + up, z, tone, yaw); k.sign(text, x + .47, z + .03, up, size, yaw, ink, undefined, top - 2.6) }
  for (const [x, z] of [[-292.75, 247.3], [-291.35, 236.4]]) { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.05, .06, top - y + 1.7, 8).translate(x, (y + top + 1.7) / 2, z), '#b9bcba') }

  // 유리 쉼터와 자판기, 네모 화분
  { const y = k.y(-257, 237.4), up = y + .28, x = -257.7, z = 231.8; k.platform([[-260.4, 230.4], [-252.2, 230.6], [-252.2, 236.4], [-253.8, 237], [-256, 235], [-260.4, 233.8]], up, 'wood', '#4a3b33', 1.2); k.b.box(5, 2.35, 2.6, x, up + 1.18, z, '#2f4a48'); k.b.box(5.4, .4, 3, x, up + 2.5, z, '#2b2f31'); for (let i = 0; i <= 5; i++) k.b.box(.07, 2.35, .07, x - 2.5 + i, up + 1.18, z + 1.33, '#1f2224'); k.b.box(4.2, .9, .03, x, up + 1.4, z + 1.32, '#7fa09c'); k.sign('CLEAN ZONE', x - .2, z + 1.53, 2.5, .26, 0, '#e9eeee', undefined, up); k.b.box(.95, 1.9, .8, -254.3, up + .95, 233.6, '#1f7a5a'); k.b.box(.8, 1, .04, -254.3, up + 1.25, 234.02, '#cfe6dc'); k.blocks.push({ ring: rect(-260.2, 230.5, -255.2, 233.1), top: up + 2.6, bottom: y - 1 }, { ring: rect(-254.8, 233.2, -253.8, 234), top: up + 1.9, bottom: y - 1 })
    for (const [px, pz] of [[-259.9, 235.4], [-257.4, 236], [-255.8, 236.6]]) { k.box(px, pz, 1.5, .5, .7, '#26282a', -.25, 0, true); for (const u of [-.38, .38]) k.grow(px + u, k.y(px, pz) + .48, pz + u * .25, 4, .4) } }
  // 아랫길로 내려가는 계단 참
  rail([[-247.7, 256.6], [-247.7, 261.2], [-246.4, 262]], g); rail([[-247.7, 266], [-246.4, 264.4]], g)
  // 국제관 서쪽 벽 앞 낮은 쇠 난간과 떨기 화단
  rail([[-248, 214], [-248, 240.6]], g, .95, '#8f979a'); for (let i = 0; i < 9; i++) k.grow(-251.4 + i % 2 * .7, k.y(-251.4, 228.6 + i * 1.35), 228.6 + i * 1.35, 4, .62 + i * .37 % 1 * .3)
  // 갓 쓴 등 하나, 주황 고깔
  for (const [x, z] of [[-279, 241.4], [-250.6, 241.1]]) { const y = k.y(x, z); k.b.add(new THREE.CylinderGeometry(.045, .07, 6.2, 10).translate(x, y + 3.1, z), '#84898a'); for (const w of [-1, 1]) { k.b.box(1.2, .05, .05, x + w * .6, y + 6, z, '#a9afb0'); k.ball(x + w * 1.2, y + 5.8, z, .32, 1.2, .8, 1.2, 0, '#e9ebe6') } }
  for (const [x, z] of [[-273, 248.8], [-269.4, 249.2], [-266, 249.3]]) { const y = k.y(x, z); k.b.add(new THREE.ConeGeometry(.17, .7, 12).translate(x, y + .38, z), '#e2542b'); k.b.box(.4, .05, .4, x, y + .03, z, '#c9452a'); k.b.add(new THREE.CylinderGeometry(.09, .11, .12, 12).translate(x, y + .45, z), '#f1f1ee') }
  k.out.push(...s.finish())
}
/** 벽돌담: 줄눈 보이는 벽돌 앞뒤에 돌 뚜껑 */
export function brickWall(k: Kit, s: Sheets, line: Point[], h: number, thick = .3, cap = '#c2beb2', look: Look = 'redbrick') {
  k.wall(line, h, '#80584a', { cap, thick }); const up = (p: Point) => k.y(...p) + h - .02, low = (p: Point) => k.y(...p) - .35
  for (const side of [line, [...line].reverse()]) s.band(side.map((p, i): Point => { const a = side[Math.max(0, i - 1)], c = side[Math.min(side.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, o = thick / 2 + .015; return [p[0] - (c[1] - a[1]) / d * o, p[1] + (c[0] - a[0]) / d * o] }), low, up, look)
}
