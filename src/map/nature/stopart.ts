import type { Art, Pen } from '../prints'
import { BUILT, FIELDS, LANES } from './plan-data'

/** 명지대 정류장에 붙은 것들. 짜임은 2025년 여름 거리뷰에서 읽음: 가운데 어두운 항공사진과 양옆 흰 칸에 이름을 늘어놓은 안내도, 초록 하나와 빨강 여덟 줄의 노선판, 주황 벽보 두 장.
 *  실물의 잔글씨는 안 읽혀서 안내도의 그림과 이름은 이 지도에서, 노선은 지도에 다니는 버스에서 가져왔다. 벽보 글은 지음 */
const INK = '#23282c', NAVY = '#24346b', WHITE = '#fbfbf9'

/** 안내도의 한가운데 그림이 차지하는 자리(cm)와 1cm에 담는 거리(m) */
const LEFT = 26, TOP = 10, WIDE = 82, HIGH = 78, SCALE = 12, MID = [-30, 6]
const plan: Art = { w: 134, h: 92, plain: true, fine: 9, draw: (p, w, h) => {
  p.box(-1, -1, w + 2, h + 2, WHITE); p.say('명지대학교 자연캠퍼스 안내도', w / 2, 6.6, 4.3, 70, { to: 'center', tone: NAVY, heavy: .02 }); p.mark(31.5, 5, 5.4, NAVY)
  const c = p.c, at = (x: number, z: number): [number, number] => [LEFT + WIDE / 2 + (x - MID[0]) / SCALE, TOP + HIGH / 2 + (z - MID[1]) / SCALE], line = (q: number[]) => { c.beginPath(); for (let i = 0; i < q.length; i += 2) { const [x, y] = at(q[i], q[i + 1]); if (i) c.lineTo(x, y); else c.moveTo(x, y) } }
  c.save(); c.beginPath(); c.rect(LEFT, TOP, WIDE, HIGH); c.clip(); p.box(LEFT, TOP, WIDE, HIGH, '#2f4a34')
  for (let i = 0; i < 520; i++) p.dot(LEFT + i * 37.7 % WIDE, TOP + i * 61.3 % HIGH, .7 + i % 5 * .28, i % 3 ? '#38583c' : '#294230')
  for (const [kind, ...q] of FIELDS) { line(q); c.closePath(); c.fillStyle = kind === 'w' ? '#5f9fbd' : kind === 't' ? '#b5654a' : '#7fae6a'; c.fill() }
  c.lineCap = c.lineJoin = 'round'; for (const [extra, tone] of [[.35, '#23382a'], [0, '#d8d3c4']] as const) for (const [wide, ...q] of LANES) { line(q); c.strokeStyle = tone; c.lineWidth = wide / SCALE * 1.25 + extra; c.stroke() }
  for (const [, , ...rings] of BUILT) for (const ring of rings) { c.save(); c.translate(.22, .3); line(ring); c.closePath(); c.fillStyle = '#16241a99'; c.fill(); c.restore(); line(ring); c.closePath(); c.fillStyle = '#f1e9d6'; c.fill(); c.strokeStyle = '#a99c80'; c.lineWidth = .16; c.stroke() }
  for (const [no, , ...rings] of BUILT) { const ring = rings[0], n = ring.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += ring[i * 2] / n; z += ring[i * 2 + 1] / n } const [px, py] = at(x, z); p.dot(px, py, 1.5, '#ffffff'); p.dot(px, py, 1.32, '#2d5fa8'); p.say(String(no), px, py + .72, 1.95, 2.2, { to: 'center', tone: WHITE }) }
  // 지금 선 곳
  { const [x, y] = at(138, -309); p.shape('#d8333f', [x, y], [x - 1.3, y - 2.6], [x + 1.3, y - 2.6]); p.dot(x, y - 3.3, 1.7, '#d8333f'); p.dot(x, y - 3.3, .65, WHITE); p.box(x + 2.3, y - 5, 9.6, 3.3, '#d8333f', .7); p.say('현위치', x + 7.1, y - 2.5, 2.5, 9, { to: 'center', tone: WHITE }) }
  { const x = LEFT + WIDE - 5, y = TOP + 6; p.shape(WHITE, [x, y - 3.4], [x + 1.5, y + 1.6], [x, y + .6], [x - 1.5, y + 1.6]); p.say('N', x, y + 4.2, 2.6, 4, { to: 'center', tone: WHITE }) }
  c.restore()
  const half = Math.ceil(BUILT.length / 2), step = (HIGH - 5) / half
  for (const s of [0, 1]) { const x = s ? LEFT + WIDE + 1.6 : 1.6; p.box(x, TOP, 22.8, 4, NAVY); p.say(s ? '실험동 · 생활관' : '건물 안내', x + 11.4, TOP + 3, 2.5, 21, { to: 'center', tone: WHITE }); BUILT.slice(s * half, (s + 1) * half).forEach(([no, name], i) => { const y = TOP + 5 + step * i; if (i % 2) p.box(x, y, 22.8, step, '#eef1f4'); p.dot(x + 1.9, y + step / 2, 1.45, '#2d5fa8'); p.say(String(no), x + 1.9, y + step / 2 + .72, 1.95, 2.3, { to: 'center', tone: WHITE }); p.say(name, x + 4.2, y + step / 2 + .85, 2.35, 18.2, { tone: INK }) }) }
  p.say('MYONGJI UNIVERSITY  NATURAL SCIENCE CAMPUS', w / 2, h - 1.3, 1.7, 80, { to: 'center', tone: '#6d7680' })
} }
/** 노선판: 이 정류장에 들어오는 것과 정문 앞 큰길을 지나는 것 */
const LINES: [string, string, string][] = [['셔틀버스', '명진당 · 제3공학관 · 함박관 · 채플관', '#3f9a62'], ['5001-1A', '신논현역 방면', ''], ['5001-1B', '신논현역 방면', ''], ['5600', '강변역 방면', ''], ['5700A', '강변역 방면', ''], ['5700B', '강변역 방면', ''], ['5000', '서울역 방면 · 정문 앞 큰길', ''], ['5003A', '신논현역 방면 · 정문 앞 큰길', ''], ['5003B', '신논현역 방면 · 정문 앞 큰길', '']]
function bus(p: Pen, x: number, y: number, tone: string) { p.box(x, y, 9, 9, tone, 1.6); p.box(x + 1.8, y + 1.6, 5.4, 3.2, WHITE, .5); p.dot(x + 2.7, y + 6.6, .75, WHITE); p.dot(x + 6.3, y + 6.6, .75, WHITE) }
const routes: Art = { w: 78, h: 178, plain: true, fine: 5, draw: (p, w, h) => {
  p.box(-1, -1, w + 2, h + 2, '#f6f7f7'); p.box(-1, -1, w + 2, 17, '#3a4147'); p.say('명지대', 5, 11.6, 9, 34, { tone: WHITE }); p.say('버스 노선 안내', w - 5, 11.2, 5.4, 34, { to: 'right', tone: '#d7dde0' })
  LINES.forEach(([line, to, tone], i) => { const y = 20 + i * 16.4; bus(p, 5, y + 3, tone || '#c8403c'); p.say(line, 18, y + 8, 6.6, 54, { tone: tone || '#a92f2d' }); p.say(to, 18, y + 13.2, 3.5, 56, { tone: '#4b5258', thin: true }); p.box(4, y + 16, w - 8, .4, '#c9ced1') })
  p.say('출발 시각은 버스 앱에서 확인해 주세요', w / 2, h - 4, 3.2, w - 10, { to: 'center', tone: '#7b8388' })
} }
const posters: Art = { w: 64, h: 44, plain: true, fine: 3, draw: (p, _, h) => { for (const s of [0, 1]) { const x = s * 32; p.box(x, -1, 32, h + 2, '#c98343'); p.box(x, h - 9, 32, 10, '#8b5a35'); p.dot(x + 16, 18, 13.4, '#fbf4ea'); p.box(x + 5, 18, 22, 17, '#fbf4ea', 4); p.say('독서의 계절', x + 16, 15.4, 4.4, 22, { to: 'center', tone: '#c05a2c' }); p.say('책 한 권 어때요', x + 16, 21.4, 2.9, 21, { to: 'center' }); p.say('명지대학교 도서관', x + 16, 31, 2.3, 20, { to: 'center', tone: '#7a6a5a' }) } p.box(31.8, -1, .4, h + 2, '#e9d9c4') } }
const skyline: Art = { w: 62, h: 92, plain: true, fine: 3, draw: (p, w, h) => { const g = p.c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b5fa6'); g.addColorStop(.55, '#8fc3e6'); g.addColorStop(1, '#e8f3f8'); p.box(-1, -1, w + 2, h + 2, g); for (const [x, y, a, b] of [[4, 56, 10, 26], [15, 48, 9, 34], [26, 60, 13, 22], [41, 44, 8, 38], [50, 58, 9, 24]]) { p.box(x, y, a, b, '#f4f7f8'); for (let v = y + 3; v < y + b - 2; v += 4) p.box(x + 1.4, v, a - 2.8, 1.6, '#7fa3bd') } p.box(-1, 80, w + 2, 14, '#5d8f5c'); p.say('명지대학교', w / 2, 17, 8.6, 54, { to: 'center', tone: WHITE }); p.say('자연캠퍼스', w / 2, 27, 6.4, 54, { to: 'center', tone: WHITE }); p.say('MYONGJI UNIVERSITY', w / 2, 34, 3, 54, { to: 'center', tone: '#dcebf6' }) } }
export const STOP_ART = { plan, routes, posters, skyline }
