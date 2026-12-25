import { SOFT } from './ink'
import * as THREE from 'three'
import type { Point } from './campus'

/** 가게 앞면. 간판과 유리문, 유리 너머로 비치는 가게 안을 한 장의 그림에 모아 그리고 네모 판으로 붙인다(그리기 한두 번).
 *  그림 붓의 단위는 미터이고 왼쪽 위가 원점, 아래로 갈수록 y가 커진다. 왼쪽은 가게를 마주 본 사람의 왼쪽 */
export type Brush = CanvasRenderingContext2D
export type Paint = (c: Brush, w: number, h: number) => void
type Job = { l: Point; r: Point; y0: number; y1: number; w: number; h: number; k: number; paint: Paint; at?: [number, number] }
const WIDE = 2048, PAD = 2

export class Fronts {
  private readonly jobs: Job[] = []
  constructor() { seeds = 0 }
  /** 마주 보아 왼쪽 끝 l, 오른쪽 끝 r. k는 1m에 드는 점 수 */
  add(l: Point, r: Point, y0: number, y1: number, k: number, paint: Paint) { const w = Math.hypot(r[0] - l[0], r[1] - l[1]), h = y1 - y0; if (w > .05 && h > .05) this.jobs.push({ l, r, y0, y1, w, h, k: Math.min(k, (WIDE - PAD * 2) / w), paint }) }
  finish(): THREE.Mesh[] {
    if (!this.jobs.length) return []
    const px = (j: Job): [number, number] => [Math.ceil(j.w * j.k), Math.ceil(j.h * j.k)], order = [...this.jobs].sort((a, b) => px(b)[1] - px(a)[1]); let x = 0, y = 0, row = 0
    for (const j of order) { const [w, h] = px(j); if (x + w + PAD * 2 > WIDE) { x = 0; y += row; row = 0 } j.at = [x + PAD, y + PAD]; x += w + PAD * 2; row = Math.max(row, h + PAD * 2) }
    const tall = Math.ceil((y + row) / 256) * 256, canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!; canvas.width = WIDE; canvas.height = tall
    const pos: number[] = [], uv: number[] = []
    for (const j of this.jobs) {
      const [u, v] = j.at!, [w, h] = px(j); c.save(); c.beginPath(); c.rect(u - PAD, v - PAD, w + PAD * 2, h + PAD * 2); c.clip(); c.translate(u, v); c.scale(w / j.w, h / j.h); j.paint(c, j.w, j.h); c.restore()
      const u0 = u / WIDE, u1 = (u + w) / WIDE, v1 = 1 - v / tall, v0 = 1 - (v + h) / tall, [a, b] = [j.l, j.r]
      pos.push(a[0], j.y0, a[1], b[0], j.y0, b[1], b[0], j.y1, b[1], a[0], j.y0, a[1], b[0], j.y1, b[1], a[0], j.y1, a[1]); uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)
    }
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .62, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0 })); mesh.userData.glass = true; mesh.receiveShadow = true // 밤에는 유리처럼 안에서 불이 켜진다
    return [mesh]
  }
}

const SANS = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'
export interface Lettering { /** 넘으면 옆으로 줄인다 */ max?: number; font?: 'sans' | 'serif' | 'round' | 'script' | 'thin'; align?: CanvasTextAlign; edge?: string; /** 세로쓰기 */ down?: boolean; lean?: number }
const FACE = { sans: `900 100px ${SANS}`, round: `900 100px "Arial Rounded MT Bold",${SANS}`, serif: '700 100px Georgia,"Batang","AppleMyungjo",serif', script: 'italic 700 100px Georgia,"Batang",serif', thin: `400 100px ${SANS}` }
/** 글자. size는 글자 키(m), (x, y)는 가운데 */
export function write(c: Brush, text: string, x: number, y: number, size: number, tone: string, o: Lettering = {}) {
  if (o.down) { [...text].forEach((ch, i) => write(c, ch, x, y + (i - (text.length - 1) / 2) * size * 1.12, size, tone, { ...o, down: false })); return }
  c.save(); c.translate(x, y); if (o.lean) c.transform(1, 0, -o.lean, 1, 0, 0); c.scale(size / 100, size / 100); c.font = FACE[o.font ?? 'sans']; c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle'
  const max = o.max ? o.max * 100 / size : 1e4; if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = 14; c.lineJoin = 'round'; c.strokeText(text, 0, 5, max) } c.fillStyle = tone; c.fillText(text, 0, 5, max); c.restore()
}
export const fill = (c: Brush, x: number, y: number, w: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(x, y, w, h) }
export const dot = (c: Brush, x: number, y: number, r: number, tone: string, ry = r) => { c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill() }
/** 작은 글줄: 읽히지 않는 글은 줄로만 */
export const lines = (c: Brush, x: number, y: number, w: number, h: number, tone: string, n = 3) => { for (let i = 0; i < n; i++) fill(c, x + (i * 37 % 10) / 100 * w, y + h * i / n, w * (.62 + i * 53 % 30 / 100), h / n * .5, tone) }
/** 유리에 붙인 종이 */
export const poster = (c: Brush, x: number, y: number, w: number, h: number, tone: string, ink = '#3a3a3a') => { fill(c, x, y, w, h, tone); lines(c, x + w * .1, y + h * .1, w * .8, h * .3, ink, 2); fill(c, x + w * .14, y + h * .48, w * .72, h * .3, ink === '#ffffff' ? 'rgba(255,255,255,.55)' : 'rgba(90,60,40,.4)'); lines(c, x + w * .1, y + h * .84, w * .8, h * .1, ink, 1) }

export type Room = 'shelf' | 'cafe' | 'salon' | 'claw' | 'dark' | 'food' | 'office' | 'curtain' | 'stair' | 'goods'
/** 고르게 흩는 수. 같은 가게는 늘 같은 모양 */
const spread = (seed: number) => { let s = seed * 7919 % 2147483647 || 1; return () => (s = s * 48271 % 2147483647) / 2147483647 }
/** 유리 너머 가게 안 */
export function room(c: Brush, w: number, h: number, kind: Room, seed: number) {
  const r = spread(seed + 3), wash = (top: string, low: string) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h) }, lights = (n: number, tone: string, y = .1) => { for (let i = 0; i < n; i++) fill(c, w * (i + .3) / n, h * y, w / n * .42, .045, tone) }
  if (kind === 'shelf' || kind === 'goods') {
    wash('#5b6462', '#2f3533'); lights(Math.ceil(w / 1.1), '#f4f6ee'); const tones = kind === 'goods' ? ['#d8c9a8', '#c96f5b', '#7f9fb0', '#e4e0d4', '#b98a4a', '#8a93a0'] : ['#c4473a', '#e0b63c', '#3f7fae', '#e9e6dc', '#5a9a55', '#d97f38']
    if (kind === 'goods') { // 걸린 옷과 가방, 낮은 진열대
      fill(c, 0, h * .26, w, .025, '#a9adaa'); for (let x = .06; x < w - .1; x += .17 + r() * .1) { const tall = .4 + r() * .35, wide = .13 + r() * .08; fill(c, x, h * .27, wide, tall, tones[Math.floor(r() * tones.length)]) } fill(c, 0, h * .68, w, .05, '#b9b2a4'); for (let x = .1; x < w - .2; x += .34) { const t = .12 + r() * .16; fill(c, x, h * .68 - t, .24, t, tones[Math.floor(r() * tones.length)]) } fill(c, 0, h * .7, w, h * .3, '#3b3f3e')
    } else for (let y = h * .2; y < h * .9; y += .36) { fill(c, 0, y + .28, w, .035, '#a3a7a2'); for (let x = .05; x < w;) { const tone = tones[Math.floor(r() * tones.length)], n = 2 + Math.floor(r() * 4), tall = .1 + r() * .14, wide = .06 + r() * .06; for (let k = 0; k < n; k++) fill(c, x + k * (wide + .008), y + .28 - tall, wide, tall, tone); x += n * (wide + .008) + .03 } }
    c.fillStyle = 'rgba(20,28,30,.45)'; c.fillRect(0, 0, w, h)
  } else if (kind === 'cafe' || kind === 'food') {
    wash(kind === 'cafe' ? '#3b3430' : '#54463a', '#221f1d'); fill(c, 0, h * .3, w, h * .22, kind === 'cafe' ? '#4a4038' : '#6b5644'); { const x = r() * Math.max(0, w - 1.5); fill(c, x, h * .15, Math.min(1.3, w), .34, r() > .5 ? '#c9b48c' : '#77604a'); lines(c, x + .08, h * .15 + .05, Math.min(1.1, w * .8), .24, 'rgba(50,35,25,.6)') }
    fill(c, 0, h * .58, w, h * .12, '#7a5f45'); fill(c, 0, h * .7, w, h * .3, '#3a2f28'); for (let x = .35 + r() * .3; x < w; x += .8) { fill(c, x - .006, 0, .012, h * .1, '#191715'); const g = c.createRadialGradient(x, h * .13, .01, x, h * .13, .3); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(.25, 'rgba(255,200,120,.4)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(x - .3, 0, .6, h * .4) }
    for (let x = .3; x < w; x += .95) { fill(c, x, h * .76, .5, .045, '#a98a62'); fill(c, x + .23, h * .77, .04, h * .2, '#2a2420'); fill(c, x - .12, h * .72, .06, h * .24, '#1e1a18') }
  } else if (kind === 'salon' || kind === 'office') {
    wash('#8b918c', '#5b605c'); lights(Math.ceil(w / .9), '#fbfbf4', .07); for (let x = .15; x < w - .3; x += .8) { fill(c, x, h * .24, .5, h * .34, kind === 'salon' ? '#c9d2d0' : '#d8d4c8'); if (kind === 'office') lines(c, x + .05, h * .28, .4, h * .24, 'rgba(70,80,90,.5)', 4); else fill(c, x + .06, h * .27, .38, h * .28, '#9fb0b0') } fill(c, 0, h * .66, w, h * .06, '#b8ad9b'); for (let x = .3; x < w; x += .9) { fill(c, x, h * .6, .3, h * .22, '#2e3132'); fill(c, x + .12, h * .8, .06, h * .16, '#8d9291') } c.fillStyle = 'rgba(25,38,42,.35)'; c.fillRect(0, 0, w, h)
  } else if (kind === 'claw') { // 뽑기 기계
    wash('#5a3f7c', '#33265a'); for (let x = .06; x < w - .4; x += .66) { const t = ['#c65bd0', '#5f7fe0', '#e070a8', '#8b62e0'][Math.floor(r() * 4)]; fill(c, x, h * .2, .6, h * .76, t); fill(c, x + .05, h * .3, .5, h * .34, '#d9d3f2'); for (let i = 0; i < 9; i++) dot(c, x + .1 + r() * .4, h * .55 + r() * h * .07, .05, ['#f2c14a', '#ef7d9a', '#8fd0e8', '#f4f1ea'][i % 4]); fill(c, x + .05, h * .22, .5, .07, '#fbf0ff'); fill(c, x + .1, h * .7, .4, .1, '#2c2440') }
  } else if (kind === 'curtain') { wash('#a7bdbb', '#6f8a8a'); for (let x = 0; x < w; x += .12) { c.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '60,90,90'},.14)`; c.fillRect(x, 0, .06, h) }
  } else if (kind === 'stair') { wash('#6f6a63', '#24221f'); for (let i = 0; i < 9; i++) { const y = h * (.96 - i * .075), d = i * .035 * w; fill(c, d, y - h * .03, w - d * 2, h * .03, '#a39c90'); fill(c, d, y, w - d * 2, h * .04, '#55504a') } fill(c, w * .3, h * .03, w * .4, .06, '#f3efe0')
  } else { wash('#3a4648', '#1f2628'); for (let i = 0; i < w / .8; i++) { c.fillStyle = 'rgba(120,135,135,.16)'; c.fillRect(r() * w, h * (.4 + r() * .3), .3 + r() * .5, h * .3) } }
}
/** 벽돌 벽. 벽돌마다 빛깔이 조금씩 다르다 */
export const bricks = (tones: string[], joint: string, long = .22, tall = .075): Paint => (c, w, h) => { const r = spread(tones.length * 31 + Math.round(w * 10)); fill(c, 0, 0, w, h, joint); for (let y = 0, i = 0; y < h; y += tall, i++) for (let x = i % 2 ? -long / 2 : 0; x < w; x += long) fill(c, x, y, long - .014, tall - .014, tones[Math.floor(r() * tones.length)]) }
export interface Glass {
  /** 유리칸 차례: w 창, d 문, b 낮은 벽 위 창, s 셔터, x 벽. 뒤의 수는 너비 비율 */
  cut: string; frame?: string; room?: Room; wall?: string; /** 위쪽 작은 창 높이(m) */ top?: number; /** 아래 막힌 띠 높이(m)와 색 */ kick?: [number, string]; art?: Paint
}
let seeds = 0
/** 유리문과 진열창 한 칸 */
export const glass = (g: Glass): Paint => { const seed = ++seeds; return (c, w, h) => {
  const frame = g.frame ?? '#3a3d40', cuts = g.cut.split(' ').map(s => ({ k: s[0], w: +s.slice(1) || 1 })), sum = cuts.reduce((s, q) => s + q.w, 0), top = g.top ?? 0
  fill(c, 0, 0, w, h, frame); let x = 0
  cuts.forEach((q, i) => {
    const wide = q.w / sum * w, b = .045, x0 = x + (i ? b / 2 : b), x1 = x + wide - (i < cuts.length - 1 ? b / 2 : b); x += wide
    if (q.k === 'x') { fill(c, x0 - b, 0, x1 - x0 + b * 2, h, g.wall ?? '#8a857c'); return }
    if (q.k === 's') { fill(c, x0, 0, x1 - x0, h, '#8f9698'); for (let y = 0; y < h; y += .09) fill(c, x0, y, x1 - x0, .025, '#747b7e'); return }
    const low = q.k === 'b' ? .75 : q.k === 'd' ? .1 : .07 + (g.kick?.[0] ?? 0)
    c.save(); c.beginPath(); c.rect(x0, b, x1 - x0, h - low - b); c.clip(); c.translate(x0, 0); room(c, x1 - x0, h, g.room ?? 'dark', seed * 5 + i); c.restore()
    if (q.k === 'b') fill(c, x0, h - low, x1 - x0, low, g.wall ?? '#d9d6cd'); else if (g.kick && q.k !== 'd') fill(c, x0, h - low, x1 - x0, low - .05, g.kick[1])
    // 하늘이 비치는 비스듬한 빛
    c.save(); c.beginPath(); c.rect(x0, b, x1 - x0, h - low - b); c.clip(); const s = c.createLinearGradient(0, 0, 0, h * .7); s.addColorStop(0, 'rgba(205,222,230,.34)'); s.addColorStop(1, 'rgba(205,222,230,0)'); c.fillStyle = s; c.fillRect(x0, 0, x1 - x0, h); c.fillStyle = 'rgba(225,236,240,.1)'; c.beginPath(); c.moveTo(x0 + wide * .2, 0); c.lineTo(x0 + wide * .55, 0); c.lineTo(x0 + wide * .2, h); c.lineTo(x0 - wide * .15, h); c.fill(); c.restore()
    if (q.k === 'd') { const n = wide > 1.35 ? 2 : 1, y = top || Math.max(.05, h - 2.35); fill(c, x0, y - .03, x1 - x0, .06, frame); for (let k = 1; k < n; k++) fill(c, (x0 + x1) / 2 - .035, y, .07, h - y, frame); for (const m of n > 1 ? [(x0 + x1) / 2 - .11, (x0 + x1) / 2 + .08] : [x1 - .14]) { fill(c, m, h - 1.45, .035, .75, '#d5d8d6') } fill(c, x0, h - low - .06, x1 - x0, .06, frame) } else if (top) fill(c, x0, top - .025, x1 - x0, .05, frame)
  })
  g.art?.(c, w, h)
} }
export type Word = [text: string, x: number, y: number, size: number, tone: string, o?: Lettering]
/** 간판. 글자 자리는 폭과 높이에 대한 비율, 크기는 높이에 대한 비율 */
export const board = (back: string, words: Word[] = [], art?: Paint, edge?: string): Paint => (c, w, h) => {
  fill(c, 0, 0, w, h, back); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); c.fillStyle = g; c.fillRect(0, 0, w, h)
  if (edge) { c.strokeStyle = edge; c.lineWidth = .07; c.strokeRect(.035, .035, w - .07, h - .07) } art?.(c, w, h)
  for (const [text, x, y, size, tone, o] of words) write(c, text, x * w, y * h, size * h, tone, { ...o, max: (o?.max ?? .92) * w })
}
