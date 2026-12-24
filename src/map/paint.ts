import * as THREE from 'three'
import type { CampusId, Point } from './campus'
import { inRing, middle, type MapData } from './geo'

export const ROAD: Record<string, number> = { trunk: 16, primary: 15, secondary: 12, tertiary: 9, residential: 6, unclassified: 6, service: 5, pedestrian: 5, living_street: 5, footway: 2.4, steps: 2.4, path: 1.8, track: 2.6, cycleway: 2.4 }
const PALETTE = {
  human: { land: '#dfddd2', site: '#bdd29c', wood: '#83aa68', grass: '#9cc27c' },
  nature: { land: '#b5c68c', site: '#a8c47d', wood: '#7a9f61', grass: '#a3c479' },
}
export const trace = (ring: Point[], c: CanvasRenderingContext2D, close = true) => { c.beginPath(); ring.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); if (close) c.closePath() }

/** 길·운동장·물은 지형 위에 그림으로 얹는다. 겹친 면이 깜빡이지 않고 그리기도 가볍다. */
export function paint(campus: CampusId, data: MapData, pixels: number, skip: Point[][], buildings: Point[][], lamps: Point[]) {
  const span = data.box[2] - data.box[0], p = PALETTE[campus]
  const start = (size: number) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const c = canvas.getContext('2d')!; c.scale(size / span, size / span); c.translate(-data.box[0], -data.box[1]); c.lineJoin = c.lineCap = 'round'; return c }
  const c = start(pixels); c.fillStyle = p.land; c.fillRect(data.box[0], data.box[1], span, span)
  const fill = (ring: Point[], color: string) => { trace(ring, c); c.fillStyle = color; c.fill() }
  const line = (ring: Point[], width: number, color: string, close = false) => { trace(ring, c, close); c.lineWidth = width; c.strokeStyle = color; c.stroke() }
  for (const a of data.areas) if (['wood', 'scrub'].includes(a.k)) fill(a.p, p.wood)
  if (data.site) fill(data.site, p.site)
  for (const a of data.areas) if (['park', 'garden', 'grass', 'grassland', 'playground', 'farmland', 'allotments'].includes(a.k)) fill(a.p, p.grass)
  for (const a of data.areas) if (a.k === 'parking') { fill(a.p, '#b9bdbd'); line(a.p, .5, '#dfe2e0', true) }
  for (const ring of buildings) { line(ring, 7, '#d3d0c433', true); line(ring, 5, '#d3d0c4aa', true) } // 건물 둘레 포장
  const roads = [...data.roads].sort((a, b) => (ROAD[a.k] ?? 3) - (ROAD[b.k] ?? 3))
  for (const pass of [0, 1]) for (const road of roads) {
    const width = ROAD[road.k] ?? 3, walk = width < 3
    line(road.p, width + (pass ? 0 : walk ? .8 : 2.4), pass ? walk ? '#e9dcc0' : width > 8 ? '#a9adae' : '#bcbfbd' : walk ? '#cdbf9f' : '#e4e1d6')
  }
  for (const road of roads) if (road.k === 'steps') { c.lineCap = 'butt'; c.setLineDash([.45, .45]); line(road.p, 2.2, '#9c9078'); c.setLineDash([]); c.lineCap = 'round' }
  c.lineCap = 'butt'
  for (const road of roads) if ((ROAD[road.k] ?? 3) >= 9) { line(road.p, .35, '#f0c14e'); if ((ROAD[road.k] ?? 3) > 11) { c.setLineDash([4, 5]); for (const side of [-1, 1]) line(shift(road.p, side * 3), .28, '#f5f5f0'); c.setLineDash([]) } }
  c.lineCap = 'round'
  for (const a of data.areas) if (a.k === 'water') { fill(a.p, '#6fa3b5'); line(a.p, 2.5, '#c9c3a6', true) }
  const open = data.areas.filter(a => a.k === 'pitch' && !skip.some(ring => inRing(...middle(a.p), ring)))
  for (const a of open) if (!a.s) { fill(a.p, '#d3c19a'); line(a.p, .4, '#ffffff99', true) }
  for (const a of data.areas) if (a.k === 'track') { fill(a.p, '#c26f54'); for (const k of [.98, .955, .93, .905]) { const m = middle(a.p); line(a.p.map(([x, z]): Point => [m[0] + (x - m[0]) * k, m[1] + (z - m[1]) * k]), .25, '#ffffff99', true) } }
  for (const a of open) if (a.s) {
    fill(a.p, a.s === 'soccer' ? '#62a35f' : a.s === 'tennis' ? '#4f7fa8' : '#c07f5e')
    if (a.s === 'soccer') stripes(a.p, c)
    line(a.p, .4, '#ffffffdd', true)
  }
  // 건물 발치의 그늘
  for (const ring of buildings) for (const [width, alpha] of [[5, .05], [3, .07], [1.4, .1]]) line(ring, width, `rgba(40,45,40,${alpha})`, true)
  const texture = (context: CanvasRenderingContext2D) => { const map = new THREE.CanvasTexture(context.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.flipY = false; return map }

  const glow = start(1024); glow.fillStyle = '#000'; glow.fillRect(data.box[0], data.box[1], span, span); glow.globalCompositeOperation = 'lighter'
  for (const [x, z] of lamps) { const g = glow.createRadialGradient(x, z, 0, x, z, 13); g.addColorStop(0, '#a08a68'); g.addColorStop(.4, '#4a3f2e'); g.addColorStop(1, '#000'); glow.fillStyle = g; glow.fillRect(x - 13, z - 13, 26, 26) }

  const small = document.createElement('canvas'); small.width = small.height = 1200; const m = small.getContext('2d')!; m.imageSmoothingQuality = 'high'; m.drawImage(c.canvas, 0, 0, 1200, 1200)
  m.scale(1200 / span, 1200 / span); m.translate(-data.box[0], -data.box[1]); for (const ring of buildings) { trace(ring, m); m.fillStyle = '#f7f4ec'; m.fill(); m.lineWidth = .9; m.strokeStyle = '#8e8a7d'; m.stroke() }
  return { land: p.land, map: texture(c), glow: texture(glow), plan: small }
}
function shift(line: Point[], by: number): Point[] {
  return line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / d * by, z + (b[0] - a[0]) / d * by] })
}
/** 축구장 잔디 결과 가운데 선 */
function stripes(ring: Point[], c: CanvasRenderingContext2D) {
  let best = 0, first = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; first = i } })
  const a = ring[first], b = ring[(first + 1) % ring.length], m = middle(ring), ux = (b[0] - a[0]) / best, uz = (b[1] - a[1]) / best
  c.save(); trace(ring, c); c.clip(); c.lineCap = 'butt'; c.strokeStyle = '#ffffff14'; c.lineWidth = best / 14
  for (let k = -7; k < 7; k += 2) { const x = m[0] + ux * (k + .5) * best / 14, z = m[1] + uz * (k + .5) * best / 14; c.beginPath(); c.moveTo(x - uz * 90, z + ux * 90); c.lineTo(x + uz * 90, z - ux * 90); c.stroke() }
  c.strokeStyle = '#ffffffdd'; c.lineWidth = .4; c.beginPath(); c.moveTo(m[0] - uz * 90, m[1] + ux * 90); c.lineTo(m[0] + uz * 90, m[1] - ux * 90); c.stroke(); c.beginPath(); c.arc(m[0], m[1], 9.15, 0, 7); c.stroke(); c.restore()
}
