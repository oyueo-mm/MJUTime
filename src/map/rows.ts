import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'
import { board, dot, fill, Fronts, glass, lines, poster, write, type Glass, type Lettering, type Paint } from './fronts'
import { middle } from './geo'
import { side } from './nature/side'

/** 도서관 동북쪽 삼거리, 명지대1길, 큰길 동쪽 가게들. 간판 이름과 색, 층수, 벽은 2026년 7월 거리뷰에서 읽었다. 못 읽은 간판은 줄로만.
 *  벽과 창은 world.ts의 town이 다른 집과 함께 그리고, 여기서는 1층 앞면과 위층 간판만 덧댄다 */
interface Shop { /** 너비 비율 */ w: number; back: string; text?: string; ink?: string; font?: Lettering['font']; /** 작은 둘째 줄 */ sub?: string; size?: number; g?: Glass; /** 차양 색 */ awn?: string; /** 길로 튀어나온 세로 간판: 색, 글자, 글자색 */ fin?: [string, string, string]; /** 간판 없이 유리나 벽만 */ bare?: boolean; art?: Paint }
/** 위층에 덧댄 판: 자리(0~1), 높이(m), 그림 */
type Panel = [m0: number, m1: number, h0: number, h1: number, paint: Paint]
/** 길에서 마주 보아 왼쪽 끝과 오른쪽 끝. 자료의 가장 가까운 모서리로 옮겨 붙는다 */
interface Face { l: Point; r: Point; shops?: Shop[]; up?: Panel[]; post?: string }
interface House { h: number; wall: string; roof: string; p?: Point[]; faces: Face[] }

const curtain = (pane: string, bar: string, wide = 1.3, tall = 1.6): Paint => (c, w, h) => {
  const n = Math.max(1, Math.round(w / wide)), m = Math.max(1, Math.round(h / tall)); fill(c, 0, 0, w, h, bar)
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = w * i / n + .04, y = h * j / m + .04, a = w / n - .08, d = h / m - .08, g = c.createLinearGradient(0, y, a, y + d); fill(c, x, y, a, d, pane); g.addColorStop(0, `rgba(225,240,245,${.1 + (i * 3 + j * 5) % 4 * .07})`); g.addColorStop(1, 'rgba(15,35,42,.3)'); c.fillStyle = g; c.fillRect(x, y, a, d) }
}
/** 모퉁이 유리벽에 단 글자: 글, 위에서 내려온 거리(m), 크기, 색. 노란 바탕 글은 창에 붙인 띠 */
const corner = (bar: string, words: [string, number, number, string][]): Paint => (c, w, h) => { curtain('#3f9a98', bar)(c, w, h); for (const [t, y, size, ink] of words) { if (ink === '#a9743a') { c.globalAlpha = .86; fill(c, 0, y - .42, w, .84, '#ecd9ae'); c.globalAlpha = 1 } write(c, t, w / 2, y, size, ink, { max: w * .88, edge: ink === '#a9743a' ? undefined : '#26302f' }) } }
const banner = (back: string, head: string, ink: string, sub = ''): Paint => (c, w, h) => { fill(c, 0, 0, w, h, back); write(c, head, w / 2, h * .4, h * .3, ink, { max: w * .84 }); if (sub) write(c, sub, w / 2, h * .74, h * .17, ink, { max: w * .7, font: 'thin' }); else lines(c, w * .2, h * .66, w * .6, h * .18, ink, 2) }
const notes = (...tones: string[]): Paint => (c, w) => tones.forEach((t, i) => poster(c, .16 + i * (w - .5) / tones.length, .75 + i % 2 * .2, .4, .58, t))
const cafe = (cut = 'w1.4 d1', frame = '#2a2725'): Glass => ({ cut, frame, room: 'cafe' }), food = (cut = 'w1 d1 w1', frame = '#33302d'): Glass => ({ cut, frame, room: 'food' }), office = (cut = 'w1.3 d1', frame = '#c9ccc9', art?: Paint): Glass => ({ cut, frame, room: 'office', art }), dark = (cut = 'w1 d1', frame = '#7e8383'): Glass => ({ cut, frame, room: 'dark' })
const MART: Glass = { cut: 'w1.2 d1.1 w1.2', frame: '#d4d7d4', room: 'shelf' }
const SEVEN: Paint = (c, w, h) => { for (const [i, t] of ['#e3702a', '#2f8a56', '#c23a30'].entries()) for (const x of [0, w * .74]) fill(c, x, h * (.3 + i * .15), w * .26, h * .1, t) }

export const ROW_HOUSES: Record<string, House> = {
  // 삼거리
  1144440091: { h: 14, wall: '#845953', roof: '#8f9290', faces: [
    { l: [-147, 139], r: [-140, 152], post: '#75706a', shops: [{ w: 1, bare: true, back: '#c9ccca', g: dark('w1 d1', '#54585a') }, { w: 2.4, back: '#2b2d2e', text: '7-ELEVEN', ink: '#f4f4f0', art: SEVEN, g: { ...MART, art: notes('#2f5fa8', '#e9ebe8') } }], up: [[.3, .92, 4.05, 4.75, board('#efeee9', [['스시하나', .56, .52, .62, '#26282a', { font: 'script' }]], (c, w, h) => dot(c, w * .16, h * .5, h * .3, '#c23a5a'))]] },
    { l: [-140, 152], r: [-137, 151], shops: [{ w: 1, back: '#2b2d2e', art: SEVEN, g: { cut: 'w1', frame: '#d4d7d4', room: 'shelf' } }] },
    { l: [-136, 149], r: [-133, 138], post: '#75706a', shops: [{ w: 1.6, back: '#2b2d2e', text: '7-ELEVEN', ink: '#f4f4f0', art: SEVEN, g: { cut: 'w1 w1 w1', frame: '#d4d7d4', room: 'shelf', art: notes('#e3702a', '#e9ebe8', '#2f8a56') } }, { w: 1, bare: true, back: '#75706a', g: { cut: 'x1 d1.2 x1', wall: '#8a4a40', room: 'stair' } }] }] },
  1151277811: { h: 11, wall: '#d9d2c4', roof: '#4f8f80', p: [[-164, 156], [-161, 154], [-151, 153], [-149, 154.6], [-147.4, 157.4], [-147, 160.4], [-148.4, 163.2], [-151, 164.4], [-163, 166]], faces: [
    // 둥근 모퉁이: 파란 띠 간판, 남쪽은 붉은 벽, 북쪽은 지하 피시방 들머리. 유리에 2층과 3층 간판
    { l: [-151, 164.4], r: [-148.4, 163.2], shops: [{ w: 1, back: '#3f5c92', g: { cut: 'x1', wall: '#c8402f', art: (c, w, h) => write(c, '최가을 헤어드레서', w * .52, h * .42, .42, '#f3f1ee', { max: w * .9 }) } }], up: [[0, 1, 4.1, 10.2, corner('#4f7f74', [['RICO', 5.2, .42, '#d9688a'], ['STAR', 5.7, .42, '#d9688a'], ['프리', 2.1, .6, '#a9743a']])]] },
    { l: [-148.4, 163.2], r: [-147, 160.4], shops: [{ w: 1, back: '#3f5c92', text: '최가을', ink: '#ffffff', size: .66, g: { cut: 'x.5 w.5', frame: '#5a5d60', wall: '#c8402f', room: 'salon' } }], up: [[0, 1, 4.1, 10.2, corner('#4f7f74', [['코인', 5.45, .8, '#3f9a62'], ['미엄', 2.1, .6, '#a9743a']])]] },
    { l: [-147, 160.4], r: [-147.4, 157.4], shops: [{ w: 1, back: '#3f5c92', text: '헤어드레서', ink: '#ffffff', size: .66, g: { cut: 'd1 x.2 d.8', frame: '#4a4d50', wall: '#eceae6', room: 'stair', art: (c, w, h) => write(c, '에이플PC', w * .55, h * .5, .22, '#d23a5a', { down: true }) } }], up: [[0, 1, 4.1, 10.2, corner('#d9b63a', [['노래 2F', 5.45, .8, '#e0506a'], ['만화', 2.1, .6, '#a9743a']])]] },
    { l: [-147.4, 157.4], r: [-149, 154.6], shops: [{ w: 1, back: '#6d6a62', g: { cut: 'x1', wall: '#eceae6', art: (c, w, h) => { write(c, '에이플', w * .5, h * .26, .3, '#d9688a'); write(c, 'PC', w * .5, h * .5, .8, '#e2304a'); fill(c, 0, h * .78, w, h * .22, '#9a5a44') } }, fin: ['#e3c33c', '만화카페', '#6a4a24'] }], up: [[0, 1, 4.1, 10.2, corner('#d9b63a', [['카페', 2.1, .6, '#a9743a']])]] },
    { l: [-149, 154.6], r: [-151, 153], shops: [{ w: 1, back: '#6d6a62', g: { cut: 'x1', wall: '#b9b2a4' } }], up: [[0, 1, 4.1, 10.2, curtain('#3f9a98', '#d9b63a')]] },
    { l: [-163, 166], r: [-151, 164.4], post: '#7a5a4c', shops: [{ w: 1.1, back: '#4a4c4a', g: food('w1 w1', '#2f3133'), art: (c, w, h) => { for (let y = .06; y < h; y += .13) fill(c, 0, y, w, .03, '#6a6c69'); write(c, '에이플', w * .24, h * .5, .5, '#f1efea'); write(c, 'PC', w * .47, h * .5, .62, '#e2404e'); write(c, 'CAFE', w * .67, h * .5, .5, '#8f6fd0'); write(c, 'B1', w * .87, h * .5, .4, '#f1efea') } }, { w: 1, back: '#3f5c92', g: food('w1 w1', '#2f3133') }] }] },
  1144440092: { h: 14.8, wall: '#bfbab0', roof: '#a9aba6', faces: [
    { l: [-155, 123], r: [-150, 131], post: '#a5a097', shops: [{ w: 1.1, back: '#d3d1ca', text: '공인중개사', ink: '#5a6a72', g: office() }, { w: 1.2, back: '#d94f94', text: 'NAIL', ink: '#ffffff', font: 'round', g: { cut: 'w1 d1 w1', frame: '#8a4a7a', room: 'salon', art: notes('#e9c93f', '#f3b8d4', '#ffffff') } }], up: [[.62, .98, 4.2, 13.6, curtain('#3f7a72', '#8f9693', 1.4, 1.5)], [.02, .58, 4.1, 5, board('#5fa04a', [], (c, w, h) => { for (const x of [.2, .5, .8]) dot(c, w * x, h * .5, h * .28, '#f0f2e6') })]] }] },
  // 명지대1길 서쪽
  1144440090: { h: 6.6, wall: '#6a6e70', roof: '#6d7072', faces: [
    { l: [-133, 133], r: [-131, 127], post: '#5a5d5f', shops: [{ w: 1, back: '#efeeea', text: '돈까스', ink: '#33302e', awn: '#e39aa8', fin: ['#f3f2ee', '돈까스', '#33302e'], g: { cut: 'w1 w1 d1', frame: '#dcdcd8', room: 'food', art: notes('#d9d2ea', '#d9d2ea') } }] },
    { l: [-139, 132], r: [-133, 133], shops: [{ w: 1, bare: true, back: '#6a6e70', g: { cut: 'x1 b1 x1 b1 x.6', wall: '#6a6e70', room: 'food' } }] }] },
  1144440093: { h: 14.2, wall: '#c3c0b8', roof: '#b9bab5', faces: [
    { l: [-130, 125], r: [-128, 117], post: '#c3c0b8', shops: [{ w: 1, back: '#62b04a', text: '', ink: 'rgba(0,0,0,0)', art: (c, w, h) => { fill(c, 0, 0, w, .05, '#eef0ea'); fill(c, 0, h - .05, w, .05, '#eef0ea'); c.fillStyle = '#d9cdea'; c.beginPath(); c.moveTo(w * .22, h); c.lineTo(w * .33, h * .06); c.lineTo(w * .44, h); c.fill(); fill(c, w * .3, h * .5, w * .06, h * .5, '#e3b93a'); write(c, '띵똥와플', w * .7, h * .44, .5, '#e2c0ec', { font: 'round', max: w * .46, edge: '#a86fb8' }) }, awn: '#c4372f', g: { cut: 'w1.4 d1 w1', frame: '#a9aca9', room: 'goods', art: (c, w) => { for (let i = 0; i < 9; i++) poster(c, .2 + i % 5 * .5, .5 + (i > 4 ? .72 : 0), .38, .55, ['#f3f1ea', '#f0c9c9', '#e4eccb'][i % 3]); fill(c, w - .2, .3, .1, 1.6, '#c4372f') } } }] },
    { l: [-141, 121], r: [-130, 125], shops: [{ w: 1, bare: true, back: '#c3c0b8', g: { cut: 'x1', wall: '#c3c0b8' } }, { w: 1, bare: true, back: '#2a2c2d', awn: '#b5502f', g: { cut: 'w1 w1 w1 w1', frame: '#26282a', room: 'goods' } }] }] },
  1144440095: { h: 14.6, wall: '#c9bfae', roof: '#7f9a8b', faces: [
    { l: [-128, 110], r: [-126, 106], shops: [{ w: 1, back: '#f0f0ed', text: '아린카페', ink: '#2c2f33', font: 'script', art: (c, w, h) => { fill(c, w * .08, h * .32, w * .84, h * .38, '#3f7fc0'); dot(c, w * .2, h * .5, h * .34, '#eceaf0'); dot(c, w * .2, h * .46, h * .2, '#5a5a66') }, awn: '#2646a8', fin: ['#2f5f9e', '', '#ffffff'], g: cafe('w1 d1', '#4a4d50') }] }] },
  1141581093: { h: 14.2, wall: '#875e53', roof: '#5f6264', faces: [
    { l: [-122, 98], r: [-119, 86], post: '#eae7dc', shops: [{ w: 2.6, back: '#efece2', text: 'GOUTER', ink: '#22201e', font: 'serif', size: .5, g: { cut: 'b1.3 b1.3 b.9 d.8', wall: '#eae7dc', frame: '#eae7dc', room: 'cafe', art: (c, w, h) => { for (let i = 0; i < 4; i++) { c.strokeStyle = '#2f2d2a'; c.lineWidth = .025; c.strokeRect(w * (.03 + i * .2), h - .62, w * .17, .46) } write(c, 'GOUTER', w * .2, h * .4, .2, '#f4efe0', { font: 'serif' }) } } }, { w: 1, bare: true, back: '#2f2d2c', g: { cut: 'd1 w1.2', frame: '#2f2d2c', room: 'dark', art: notes('#c23a30', '#e9ebe8') } }] }] },
  // 명지대1길 동쪽
  1144440074: { h: 7.2, wall: '#6b403c', roof: '#8c8a84', p: [[-119, 122], [-122, 130], [-119, 135], [-110, 129], [-117, 120]], faces: [
    { l: [-119, 122], r: [-122, 130], post: '#c9c6bc', shops: [{ w: 1, back: '#e8c03c', text: '하나', ink: '#2a2826', awn: '#4a4b4a', g: food('w1 d1', '#4a4b4a') }, { w: 1.3, back: '#f1f0ec', text: '복사 제본', ink: '#c23a7a', sub: '세일복사', fin: ['#f1f0ec', '복사제본', '#c2303a'], g: { cut: 'w1.4 d1 w.6', frame: '#c2a93f', room: 'office', art: notes('#bfe0ea', '#ffffff', '#bfe0ea') } }, { w: 1.4, back: '#ea9a4a', text: '부동산', ink: '#fbf4e4', fin: ['#ecd05a', '부동산', '#c2562a'], g: office('w1 w1 w1', '#d9d6cc', (c, w, h) => { fill(c, .05, .1, w - .1, .6, '#f0cf2c'); write(c, '원룸 · 주택 · 상가', w / 2, .4, .32, '#26282a', { max: w * .8 }); fill(c, .05, h * .46, w - .1, .22, '#c2303a') }) }] }] },
  1144440073: { h: 17, wall: '#c2beb4', roof: '#a4a6a2', faces: [
    { l: [-113, 97], r: [-108, 97], shops: [{ w: 1, back: '#1f2022', text: 'GINZA', ink: '#f4f4f0', font: 'script', g: food('w1 d1', '#1f2022') }], up: [[.04, .96, 4.2, 6.9, banner('#2f8f98', 'The PLATINUM', '#ffffff')]] },
    { l: [-115, 98], r: [-118, 111], post: '#c2beb4', shops: [{ w: 1.7, back: '#232527', g: { cut: 'w1 w1 w1', frame: '#8a8d8c', room: 'cafe' } }, { w: 1, bare: true, back: '#6f6b64', g: { cut: 'x.2 d1 x.2', wall: '#c2beb4', room: 'stair' } }, { w: 1.2, back: '#2c2b2a', awn: '#5a5d5c', g: cafe('w1 d1 w1') }], up: [[.02, .42, 4.05, 6.5, banner('#2f8f98', '분양 홍보관', '#ffffff')], [.02, .42, 7.4, 9.8, banner('#6f4a86', '더 플래티넘', '#ffffff')], [.7, .98, 4.2, 6.6, (c, w, h) => { fill(c, 0, 0, w, h, '#2b2624'); for (let i = 0; i < 4; i++) dot(c, w * (.22 + i % 2 * .5), h * (.28 + (i >> 1) * .42), h * .13, ['#b5653a', '#c99a4a', '#8f3a2a', '#d9b06a'][i]) }]] }] },
  1141070027: { h: 14.4, wall: '#bb927d', roof: '#8f9290', faces: [
    { l: [-108, 83], r: [-103, 89], post: '#4a4a48', shops: [{ w: 1.6, back: '#26221f', text: '닭갈비 곱창', ink: '#e58a3a', font: 'round', g: food('w1 d1', '#8f2f2a') }] },
    { l: [-105, 90], r: [-101, 95], post: '#4a4a48', shops: [{ w: 1, back: '#26221f', ink: '#efe9da', text: '', g: { cut: 'b1 b1', wall: '#4a4a48', room: 'food' } }] }] },
  1144440119: { h: 15.4, wall: '#ad977d', roof: '#7a4a3c', faces: [] },
  // 큰길 북쪽
  1132881901: { h: 7, wall: '#5e4e4a', roof: '#7c7f7e', faces: [
    { l: [-106, 249], r: [-98, 242], shops: [{ w: 1, back: '#3a2f2c', text: '선율피아노', ink: '#efe6d0', g: office('w1 w1 d1', '#c9c4b8', (c, w) => { for (let i = 0; i < 14; i++) fill(c, .1 + i * .11, .9, .09, .5, i % 3 === 1 ? '#26282a' : '#f4f3ee'); poster(c, w * .55, .8, .5, .7, '#f0d9a0') }) }, { w: .8, back: '#e8e5dc', text: '', ink: '#7a5a4a', g: dark('s1 d1') }] }] },
  1132881903: { h: 7.3, wall: '#cf9658', roof: '#7f5c4c', faces: [
    { l: [-98, 238], r: [-89, 231], post: '#e9e2d0', shops: [{ w: 1.3, back: '#c2352c', text: '본도시락', ink: '#fbf3e4', awn: '#e8b53a', g: food('w1.2 d1 w1', '#7a4a34') }, { w: 1.2, back: '#2f6f7a', text: '명가공인중개사', ink: '#f4f6f0', sub: '부동산', fin: ['#c2352c', '부동산', '#ffffff'], g: office('w1.5 d1', '#c2352c') }, { w: .9, bare: true, back: '#c8863e', g: { cut: 'x.3 d1 x.3', wall: '#c8863e', room: 'stair' } }] }] },
  1132881902: { h: 11.6, wall: '#7b584f', roof: '#8a8c88', faces: [
    { l: [-89, 229], r: [-70, 213], post: '#d9d6cd', shops: [{ w: 1, back: '#e9e9e5', g: { cut: 'w1 w1 w1', frame: '#d4d6d3', room: 'dark' } }, { w: 1, back: '#232426', text: '', ink: '#e9e4d6', g: { cut: 'w1 d1', frame: '#1d1e20', room: 'food', art: notes('#e9ebe8', '#b5402a') }, awn: '#1f2022' }, { w: 1.1, back: '#5f6f5a', text: '', ink: '#e8d04a', awn: '#c4372f', g: { cut: 'w1 d1 w1', frame: '#d4b04a', room: 'goods' } }, { w: 1.2, back: '#1f2124', text: 'PC', ink: '#5fc0e8', fin: ['#1f2124', 'PC', '#5fc0e8'], g: { cut: 'd1 w1', frame: '#1f2124', room: 'stair' } }, { w: 1.1, back: '#23211f', text: '신화', ink: '#e0b04a', font: 'serif', g: food('w1 d1 w1', '#23211f') }], up: [[.06, .24, 4.5, 5.9, (c, w, h) => { fill(c, 0, 0, w, h, '#d9ae3a'); for (let i = 0; i < 3; i++) fill(c, .08 + i * (w - .1) / 3, .08, (w - .1) / 3 - .06, h - .16, '#4f6468'); fill(c, .08, h * .4, w - .16, .3, '#5f9ac8') }], [.3, .48, 4.5, 5.9, (c, w, h) => { fill(c, 0, 0, w, h, '#d9ae3a'); for (let i = 0; i < 3; i++) fill(c, .08 + i * (w - .1) / 3, .08, (w - .1) / 3 - .06, h - .16, '#4f6468'); fill(c, .08, h * .4, w - .16, .3, '#5f9ac8') }]] }] },
  1144440077: { h: 8.6, wall: '#e6dfca', roof: '#b9b6ac', faces: [
    { l: [-63, 206], r: [-56, 201], shops: [{ w: 1, bare: true, back: '#9a4a32', g: { cut: 'x1', wall: '#9a4a32', art: (c, w, h) => { // 벽돌 아치 셋
      for (let y = 0; y < h; y += .09) for (let x = (Math.round(y / .09) % 2) * -.12; x < w; x += .24) fill(c, x, y, .225, .076, ['#a5523a', '#93452f', '#9c4c35'][(Math.round(x * 9) + Math.round(y * 23)) % 3 & 3] ?? '#9c4c35')
      const arch = (x: number, a: number, low: number, inside: string) => { c.fillStyle = inside; c.beginPath(); c.moveTo(x, h - low); c.lineTo(x, 1.15); c.quadraticCurveTo(x + a / 2, .45, x + a, 1.15); c.lineTo(x + a, h - low); c.fill() }
      arch(w * .06, w * .3, .8, '#2f2723'); arch(w * .42, w * .3, 0, '#3a2e27'); arch(w * .78, w * .17, 0, '#33302c'); for (const x of [.1, .22]) fill(c, w * x, 1.5, .5, .45, '#e6c78a'); fill(c, w * .47, 1.2, w * .1, h - 1.2, '#6a4630'); fill(c, w * .61, 1.4, .45, .8, '#b5303a'); write(c, 'N\'D BAKERY', w * .5, .3, .3, '#f3e6c8', { font: 'serif' }); for (const x of [.03, .39, .75]) dot(c, w * x, 1.1, .08, '#ffdf9a') } } }], up: [[.68, .95, 2.4, 7.6, (c, w, h) => { fill(c, 0, 0, w, h, '#b83a48'); write(c, 'OPEN', w / 2, h * .28, .5, '#fbeccf', { max: w * .8 }); dot(c, w / 2, h * .5, w * .3, '#e8b878'); dot(c, w / 2, h * .48, w * .22, '#f3d9a4'); write(c, 'N\'D BAKERY', w / 2, h * .86, .26, '#fbeccf', { font: 'serif', max: w * .8 }) }]] }] },
  1144440079: { h: 12.6, wall: '#a76858', roof: '#a5a8a4', faces: [
    { l: [-55, 197], r: [-39, 183], post: '#2a2c2e', shops: [{ w: 1.2, back: '#26282a', text: '춘리마라탕', ink: '#e8452f', g: food('w1 d1 w1', '#26282a') }, { w: 1.5, back: '#34383a', text: 'GS25', ink: '#cfe6f4', g: MART }, { w: 1.6, back: '#26282a', text: '王家廚房', ink: '#e6c25a', font: 'serif', g: { cut: 'w.8 d1 d1 w.8', frame: '#b5272a', room: 'food', art: (c, w, h) => { for (const x of [.32, .53]) fill(c, w * x, .5, w * .15, h - .6, '#b5272a') } } }], up: [[.3, .99, 4.2, 12, curtain('#4f8f92', '#a9b4b4', 1.5, 1.5)]] }] },
  1144440102: { h: 17.6, wall: '#8b8e90', roof: '#b4b6b3', faces: [
    { l: [-33, 179], r: [-23, 170], post: '#5a5d60', shops: [{ w: 1, bare: true, back: '#3a3d40', g: { cut: 'w1 w1 d1 w1 w1', frame: '#33373a', room: 'office' } }], up: [[.03, .97, 3.6, 7, curtain('#52666e', '#33373a', 1.7, 1.7)], [.06, .5, 8.5, 9.9, curtain('#5f747c', '#6f7376', 1.6, 1.4)], [.55, .95, 11.8, 13.4, curtain('#5f747c', '#6f7376', 1.6, 1.6)]] }] },
  1144440101: { h: 7.6, wall: '#77534b', roof: '#4d5562', faces: [
    { l: [-20, 170], r: [-9, 160], post: '#ebe8df', shops: [{ w: 1.1, back: '#eceae4', text: 'Dica Hair', ink: '#26282a', font: 'serif', awn: '#3f9a86', g: { cut: 'w1 d1', frame: '#8f9693', room: 'salon' } }, { w: 1, back: '#a8683f', text: '토스트', ink: '#fbf0dc', awn: '#b5483a', g: food('b1.2 d1', '#6a4a38') }, { w: 1.1, back: '#efefec', text: '착한컵', ink: '#2a2c2e', art: (c, w, h) => { dot(c, w * .12, h * .5, h * .3, '#d9404a'); dot(c, w * .88, h * .5, h * .3, '#d9404a') }, g: cafe('w1.2 d1') }, { w: 1, back: '#f0eee6', text: 'COFFEE', ink: '#26282a', g: cafe('w1.4 d1') }] }] },
  1144440099: { h: 11, wall: '#ac7866', roof: '#5f8f78', faces: [
    { l: [-8, 156], r: [1, 148], post: '#c9b49a', shops: [{ w: 1.3, back: '#f0cc36', text: '미래부동산', ink: '#c2352c', awn: '#5f9a7a', g: office('w1 d1 w1', '#4a9a6a', notes('#f0cc36', '#ffffff', '#f0cc36')) }, { w: 1, back: '#d6d3ca', text: '', ink: '#6a6f72', g: { ...MART, frame: '#8f9693' } }] }] },
  g338: { h: 11, wall: '#a9a7a0', roof: '#8f938f', faces: [{ l: [-1, 144], r: [5, 139], shops: [{ w: 1, back: '#2f5f8f', text: '', ink: '#ffffff', g: office() }, { w: 1, back: '#efeeea', text: '', ink: '#a04a3a', g: dark('w1 d1') }] }] },
  1125028426: { h: 20.4, wall: '#d2d0c9', roof: '#a9aba7', faces: [{ l: [7, 144], r: [15, 137], post: '#b9b6ad', shops: [{ w: 1.2, bare: true, back: '#b9b6ad', g: { cut: 's1', frame: '#8a8d8c' } }, { w: 1, back: '#4a5560', text: '', ink: '#e9ebe8', g: office('w1 d1', '#6a6e70') }] }] },
  // 큰길 남쪽
  g687: { h: 10.4, wall: '#87645a', roof: '#7d8f86', faces: [
    { l: [-55, 223], r: [-64, 231], post: '#b9aea0', shops: [{ w: 1, back: '#e9c23a', text: 'CHICKEN', ink: '#a8301c', g: food('w1 d1') }, { w: 1, back: '#3a3a36', text: 'OLIVE CHICKEN', ink: '#cfd67a', awn: '#4a4d4a', g: food('w1 d1') }, { w: 1, back: '#efeeea', text: '장수촌', ink: '#26282a', g: food('b1 d1', '#7a5a44') }, { w: 1, back: '#2fa5a8', text: '무조건복사', ink: '#ffffff', fin: ['#efeeea', '복사', '#c2352c'], g: office('w1.4 d1', '#9a9e9c') }] }] },
  g684: { h: 7.4, wall: '#805e53', roof: '#a5a29a', faces: [
    { l: [-43, 214], r: [-53, 222], post: '#c9bda9', shops: [{ w: 1.1, back: '#e8ece6', text: 'SALAD', ink: '#2f7a55', awn: '#2f8f7a', g: { cut: 'w1 d1 w1', frame: '#e4e8e2', room: 'cafe', art: notes('#d9ecd2', '#efeeea') } }, { w: 1, bare: true, back: '#b5272a', awn: '#5fa39a', g: { cut: 'w1.4 d1', frame: '#b5272a', room: 'claw' } }, { w: 1.1, back: '#d9cfae', text: '엄마밥상', ink: '#3a322a', font: 'round', g: food('w1 d1 w.6', '#6a5a48') }, { w: .8, back: '#2a2c2e', text: '', ink: '#e9e4d6', g: food('w1 d1') }] }] },
  g676: { h: 7.2, wall: '#765149', roof: '#8c8f8c', faces: [
    { l: [-29, 200], r: [-37, 206], post: '#c4bdb0', shops: [{ w: 1.3, back: '#eceeea', text: '7-ELEVEN', ink: '#2f7a55', art: SEVEN, g: MART }, { w: 1, back: '#a8302c', text: '현대종합', ink: '#f6efe2', awn: '#2f66a8', g: dark('s1 d1') }] },
    { l: [-22, 209], r: [-29, 200], shops: [{ w: 1, back: '#4a4a48', text: '7-ELEVEN', ink: '#f4f4f0', art: SEVEN, g: { cut: 'x1', wall: '#cfcab0' } }, { w: .5, bare: true, back: '#7b4338', g: { cut: 'x1', wall: '#cfcab0' } }] }] },
  g610: { h: 7, wall: '#724844', roof: '#6d8f7f', faces: [
    { l: [-11, 194], r: [-16, 199], shops: [{ w: 1, back: '#3a332e', text: '에 심은 나무', ink: '#6fc4b0', font: 'script', g: { cut: 'w1 w1 d1', frame: '#5a4636', room: 'curtain' } }] },
    { l: [-16, 199], r: [-9, 208], shops: [{ w: 1.2, back: '#3a332e', text: '에 심은 나무', ink: '#6fc4b0', font: 'script', g: { cut: 'w1 w1 w1', frame: '#8f948f', room: 'curtain' } }, { w: 1, bare: true, back: '#7a3a34', g: { cut: 'x1', wall: '#b0623f' } }] }] },
  1144695795: { h: 7.4, wall: '#795850', roof: '#95989a', faces: [
    { l: [-10, 178], r: [-23, 189], post: '#c9bfae', shops: [{ w: 1, back: '#f0c22c', text: '로또', ink: '#c2352c', g: { ...MART, art: notes('#f0c22c', '#ffffff') } }, { w: 1.1, back: '#efeeea', text: '', ink: '#3a5a8a', g: office() }, { w: 1, back: '#3f7a5a', text: '', ink: '#f3f3ea', awn: '#3f7a5a', g: food() }, { w: 1, back: '#8a3a30', text: '', ink: '#f6ead2', g: food('w1 d1') }] }] },
}

const near = (ring: Point[], p: Point) => ring.reduce((a, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? q : a)
/** 가게 앞면을 붙인다. ringOf는 자료의 집 윤곽 */
export function buildRows(b: Builder, foot: (p: Point) => number, ringOf: (id: string) => Point[] | undefined): THREE.Object3D[] {
  const fronts = new Fronts()
  for (const [id, house] of Object.entries(ROW_HOUSES)) {
    const ring = house.p ?? ringOf(id); if (!ring) continue
    const base = ring.reduce((sum, p) => sum + foot(p), 0) / ring.length, mid = middle(ring)
    for (const f of house.faces) {
      const l = near(ring, f.l), r = near(ring, f.r); if (l === r) continue
      const s = side(l, r, mid, 0), L = s.long, paint = (m0: number, m1: number, y0: number, y1: number, out: number, p: Paint, k: number) => fronts.add(s.at(m0, -out), s.at(m1, -out), y0, y1, k, p)
      const shops = f.shops ?? [], sum = shops.reduce((n, q) => n + q.w, 0); let at = .06
      for (const q of shops) {
        const w = q.w / sum * (L - .12), a = at, c = at + w, y = Math.max(foot(s.at(a + .2, -.5)), foot(s.at((a + c) / 2, -.5)), foot(s.at(c - .2, -.5))) + .08, y1 = y + 2.72; at = c
        s.box(b, a, c, y - 1.6, y, -.2, .1, '#8d8a84') // 문턱: 비탈에서도 바닥이 뜨지 않게
        paint(a + (f.post ? .12 : 0), c - (f.post ? .12 : 0), y, y1, .09, glass(q.g ?? { cut: 'w1 d1' }), 46)
        if (f.post) for (const m of [a + .07, c - .07]) s.box(b, m - .13, m + .13, y - .1, y1 + .05, -.17, 0, f.post)
        if (q.bare) s.box(b, a, c, y1, y1 + .14, -.16, 0, q.back)
        else {
          s.box(b, a + .04, c - .04, y1, y1 + .86, -.28, 0, q.back)
          const words: Parameters<typeof board>[1] = []; if (q.text) words.push([q.text, .5, q.sub ? .4 : .53, q.size ?? (q.sub ? .46 : .6), q.ink ?? '#ffffff', { font: q.font, max: q.back === '#2b2d2e' || q.art === SEVEN ? .5 : .84 }]); if (q.sub) words.push([q.sub, .5, .8, .24, q.ink ?? '#ffffff', { max: .6 }])
          paint(a + .04, c - .04, y1, y1 + .86, .292, board(q.back, words, (g, wide, h) => { q.art?.(g, wide, h); if (q.text === '') { fill(g, wide * .22, h * .3, wide * .56, h * .24, q.ink ?? '#ffffff'); fill(g, wide * .34, h * .66, wide * .32, h * .1, q.ink ?? '#ffffff') } }), 62)
        }
        if (q.awn) { const h = q.bare ? y1 + .1 : y1; for (let i = 0, n = 3; i < n; i++) s.box(b, a + .08, c - .08, h - .42 * (i + 1) / n, h - .42 * i / n + .02, -.3 - .8 * (i + 1) / n, 0, q.awn) }
        if (q.fin) { const m = c - .16, tall = q.fin[1] ? .62 * [...q.fin[1]].length + .3 : 1.6, h = y1 + 1.05, [back, words, ink] = q.fin; s.box(b, m - .09, m + .09, h, h + tall, -.98, -.18, back); s.box(b, m - .03, m + .03, h + tall * .5, h + tall * .5 + .06, -.2, 0, '#6f7375')
          const sheet: Paint = (g, wide, high) => { fill(g, 0, 0, wide, high, back); if (words) write(g, words, wide / 2, high / 2, .5, ink, { down: true, max: wide * .8 }); else { fill(g, wide * .3, high * .15, wide * .4, high * .5, ink) } }
          fronts.add(s.at(m - .1, -.18), s.at(m - .1, -.98), h, h + tall, 50, sheet); fronts.add(s.at(m + .1, -.98), s.at(m + .1, -.18), h, h + tall, 50, sheet) }
      }
      for (const [m0, m1, h0, h1, p] of f.up ?? []) { s.box(b, L * m0, L * m1, base + h0, base + h1, -.14, .02, '#6f7476'); paint(L * m0, L * m1, base + h0, base + h1, .152, p, 26) }
      if (L > 6 && house.h > 7) for (let i = 0; i < Math.min(3, house.h / 3.6 - 1); i++) { const m = L * (.18 + .31 * i), y = base + 3.95 + (i % 2) * 3.6; if (y + 1 > base + house.h || f.up?.some(u => m + .5 > L * u[0] && m - .5 < L * u[1] && y < base + u[3] && y + .7 > base + u[2])) continue; s.box(b, m - .42, m + .42, y, y + .6, -.4, 0, '#dfe0dc'); s.box(b, m - .3, m + .1, y + .08, y + .52, -.42, -.3, '#8f9594') } // 실외기
      if (id === '1144440074' && shops.length) for (const i of [0, 1]) { const m = L * (.27 + i * .44), w = L * .2, h = base + house.h; s.prism(b, [[m - w, h + .1], [m, h + 1.5], [m + w, h + .1], [m + w, h - .35], [m, h + 1.05], [m - w, h - .35]], -.7, 4, '#e6e1d4'); s.prism(b, [[m - w, h - .3], [m, h + 1.05], [m + w, h - .3]], .1, 3.8, '#74332d') } // 톱니 지붕
    }
  }
  return fronts.finish()
}
