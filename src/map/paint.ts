import * as THREE from 'three'
import { kept } from './pictures'
import type { CampusId, Point } from './campus'
import { inRing, middle, type MapData } from './geo'
import { shift, type Lane, type Street } from './street'
import { DRY, FAKE, grounds, OLD } from './nature/pitch'
import { BANK, ENTRY } from './nature/stadium'
import { LANES, LETTERS, TURF } from './nature/track'
import { HILLS, WOODS } from './nature/woods'
import { grate } from './avenue'
import { within } from './lighten'
import { grained, GRAINS, type Grain } from './grain'
import { paint, Picture, recorder, stamped } from './sketch'
import { CRACKLE, stamp, type Crackle } from './crackle'
import { YARDS, type Floor } from './yards'

const PALETTE = {
  human: { land: '#cfcdc4', site: '#cfcabd', wood: '#7f9d64', grass: '#95b06f' },
  nature: { land: '#9cad76', site: '#90a85f', wood: '#6f8852', grass: '#83a04f' },
}
/** 인문캠퍼스의 풀밭. 항공사진을 보고 어림으로 나눴다. */
const GREENS: Point[][] = [
  [[-405, 291], [-300, 288], [-300, 297], [-405, 300]], [[-272, 310], [-262, 312], [-258, 356], [-300, 392], [-300, 388], [-268, 366]], [[-229, 318], [-205, 313], [-178, 305], [-163, 292], [-158, 297], [-180, 320], [-214, 344]],
  [[-330, 236], [-292, 225], [-262, 195], [-250, 186], [-246, 246], [-290, 250], [-330, 252]], [[-206, 262], [-200, 243], [-160, 256], [-160, 268], [-185, 276], [-206, 278]], [[-425, 246], [-335, 250], [-335, 264], [-425, 270]], [[-140, 185], [-128, 185], [-122, 268], [-136, 262]],
]
/** 벽돌·돌로 깐 마당 */
const PAVED: Record<CampusId, Point[][]> = {
  human: [[[-300, 284], [-250, 281], [-232, 322], [-228, 344], [-257, 366], [-262, 330], [-275, 300], [-300, 300]], [[-388, 404], [-300, 404], [-306, 432], [-350, 470], [-385, 430]]],
  nature: [[[100, -34], [146, -36], [148, -14], [122, -8], [104, -22]], [[146, -158], [166, -170], [184, -160], [172, -142], [158, -130]], [[96, 34], [104, 48], [96, 66], [86, 58]], [[228, 26], [236, 32], [212, 52], [204, 48]]],
}
export const trace = (ring: Point[], c: CanvasRenderingContext2D, close = true) => { c.beginPath(); ring.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); if (close) c.closePath() }
const edges = new WeakMap<Point[], [number, number, number, number]>()
/** 윤곽의 둘레 네모. 땅 조각을 그릴 때마다 같은 윤곽을 묻기에 적어 둔다. 바뀌지 않는 윤곽에만 쓴다 */
function bounds(ring: Point[]) {
  let box = edges.get(ring); if (box) return box
  box = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of ring) { if (x < box[0]) box[0] = x; if (x > box[2]) box[2] = x; if (z < box[1]) box[1] = z; if (z > box[3]) box[3] = z } edges.set(ring, box); return box
}
const fake = within(FAKE)
type Region = { x: number; z: number; size: number }

/** 땅에 얹는 그림. 전체를 한 번 그려 두고, 보는 곳 둘레만 훨씬 촘촘하게 다시 그린다. */
const TILE = 512
interface Sheet { target: THREE.WebGLRenderTarget; size: number; held: string[]; ready: boolean }
const slot = (i: number, n: number) => ((i % n) + n) % n
export class Painter {
  readonly map: Picture; readonly glow: THREE.CanvasTexture; readonly plan: HTMLCanvasElement; readonly land: string
  /** 가까운 그림이 덮는 자리: x0, z0, x1, z1 */
  readonly spot = new THREE.Vector4(0, 0, 0, 0)
  /** 1 / 그림 한 장의 길이(m) */
  readonly scale = { value: 1 }
  readonly near: { value: THREE.Texture }
  private readonly close: CanvasRenderingContext2D
  /** 조각마다 남겨 둔 풀밭 자리(17cm 칸). 풀잎을 심을 때 본다 */
  private readonly turf = new Map<string, Uint8Array>()
  private readonly piece: THREE.DataTexture; private readonly tags: CanvasRenderingContext2D
  constructor(private readonly campus: CampusId, private readonly data: MapData, private readonly street: Street, private readonly skip: Point[][], private readonly buildings: Point[][], lamps: Point[], pixels: number, private readonly detail: number) {
    const span = data.box[2] - data.box[0], whole = { x: data.box[0], z: data.box[1], size: span }, make = (size: number, often = false) => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; return canvas.getContext('2d', { willReadFrequently: often })! }
    this.land = PALETTE[campus].land
    const base = recorder(pixels, pixels); this.draw(base.brush, whole); this.close = make(TILE, true); this.tags = make(TILE, true)
    const texture = (c: CanvasRenderingContext2D) => { const map = new THREE.CanvasTexture(c.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 12; map.flipY = false; return map }
    this.map = Object.assign(new Picture(pixels, pixels, base.tape(), { flip: false, keep: true }), { colorSpace: THREE.SRGBColorSpace, anisotropy: 12 }); this.piece = new THREE.DataTexture(new Uint8Array(TILE * TILE * 4), TILE, TILE); this.piece.colorSpace = THREE.SRGBColorSpace
    const target = () => { const t = new THREE.WebGLRenderTarget(detail, detail, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 12, colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); return t }
    const sheet = (): Sheet => ({ target: target(), size: 0, held: [], ready: false }); this.front = sheet(); this.back = sheet(); this.near = { value: this.front.target.texture }
    const glow = make(1024); this.aim(glow, whole); glow.fillStyle = '#000'; glow.fillRect(whole.x, whole.z, span, span)
    this.glow = texture(glow); this.shine(lamps)
    const { brush: m, tape } = recorder(1200, 1200); m.imageSmoothingQuality = 'high'; m.drawImage(this.map.sheet as unknown as CanvasImageSource, 0, 0, 1200, 1200); this.aim(m, whole)
    for (const ring of buildings) { trace(ring, m); m.fillStyle = '#f7f4ec'; m.fill(); m.lineWidth = .9; m.strokeStyle = '#8e8a7d'; m.stroke() }
    const plan = make(1200); this.plan = plan.canvas; paint(1200, 1200, tape(), image => plan.drawImage(image, 0, 0))
  }
  /** 캠퍼스 밖 동네에 선 건물인지. 조각마다 다시 재지 않는다 */
  private readonly outer = new Map<Point, boolean>()
  private known: { n: number; data: Uint8Array } | null = null
  /** 1m 칸마다 풀밭인지. 길찾기가 쓴다 */
  lawn(n: number) {
    if (this.known?.n === n) return this.known.data
    const sheet = document.createElement('canvas'); sheet.width = sheet.height = n; const c = sheet.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high'; c.drawImage(this.map.image as HTMLCanvasElement, 0, 0, n, n)
    const { data: rgba } = c.getImageData(0, 0, n, n), data = new Uint8Array(n * n); for (let i = 0; i < data.length; i++) { const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2]; data[i] = g > r + 8 && g > b + 24 ? 1 : 0 }
    sheet.width = 0; this.known = { n, data }; return data
  }
  /** 그래픽 장치에 올린 뒤에는 큰 그림의 이쪽 사본(3072²)을 버린다. 풀밭 자리만 남긴다 */
  release(renderer: THREE.WebGLRenderer, n: number) {
    if (this.freed) return; this.freed = true; this.lawn(n)
    for (const map of [this.map, this.glow]) { renderer.initTexture(map); const image = map.image as HTMLCanvasElement | ImageBitmap; map.source.data = { width: image.width, height: image.height }; if (image instanceof HTMLCanvasElement) image.width = image.height = 0; else image.close() }
  }
  private freed = false
  private job: { sheet: Sheet; at: Region; left: Point[] } | null = null
  private back: Sheet
  private front: Sheet
  get busy() { return this.job !== null }
  /** 보는 곳을 옮긴다. 그림은 땅에 붙은 조각들이라, 겹치는 조각은 두고 새로 보이는 조각만 그린다. */
  focus(x: number, z: number, size: number) {
    const n = this.detail / TILE, part = size / n, i0 = Math.round((x - size / 2) / part), j0 = Math.round((z - size / 2) / part), same = this.front.size === size, sheet = same ? this.front : this.back, left: Point[] = [], at = { x: i0 * part, z: j0 * part, size }
    if (sheet.size !== size) { sheet.size = size; sheet.held = [] }
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) if (sheet.held[slot(i, n) + slot(j, n) * n] !== `${i},${j}`) left.push([i, j])
    left.sort((a, b) => Math.hypot((b[0] + .5) * part - x, (b[1] + .5) * part - z) - Math.hypot((a[0] + .5) * part - x, (a[1] + .5) * part - z))
    if (same) { const s = this.spot; s.set(Math.max(s.x, at.x), Math.max(s.y, at.z), Math.min(s.z, at.x + size), Math.min(s.w, at.z + size)) } // 곧 바뀔 조각은 가린다
    this.job = { sheet, at, left }
  }
  /** 조각을 몇 개 그린다. 다 그렸으면 true */
  advance(renderer: THREE.WebGLRenderer, count: number) {
    const { job } = this; if (!job) return false
    const { sheet, at, left } = job, n = this.detail / TILE, part = at.size / n, { texture } = sheet.target; if (!sheet.ready) { renderer.initRenderTarget(sheet.target); sheet.ready = true }
    const start = performance.now(); for (let k = 0; k < count && left.length && (!k || performance.now() - start < 14); k++) { // 한 번에 14ms쯤만. 오래 붙잡으면 다시 끌 때 끊긴다
      const [i, j] = left.pop()!, u = slot(i, n), v = slot(j, n); this.stamp({ x: i * part, z: j * part, size: part }); sheet.held[u + v * n] = `${i},${j}`
      texture.generateMipmaps = !left.length; renderer.copyTextureToTexture(this.piece, texture, null, new THREE.Vector2(u * TILE, v * TILE))
    }
    if (left.length) return false
    texture.generateMipmaps = true
    if (sheet === this.back) { this.back = this.front; this.front = sheet; this.near.value = texture; this.scale.value = 1 / at.size; Object.assign(this.back, { size: 0, held: [], ready: false }); this.back.target.dispose() } // 안 쓰는 장은 비운다
    this.spot.set(at.x, at.z, at.x + at.size, at.z + at.size); this.job = null; return true
  }
  /** 등 밑을 밝힌다 */
  shine(lamps: Point[]) {
    const c = (this.glow.image as HTMLCanvasElement).getContext('2d')!; this.glow.needsUpdate = true; c.globalCompositeOperation = 'lighten' // 가까이 선 등끼리 겹쳐도 타지 않게
    for (const [x, z] of lamps) { const g = c.createRadialGradient(x, z, 0, x, z, 13); g.addColorStop(0, '#a08a68'); g.addColorStop(.4, '#4a3f2e'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(x - 13, z - 13, 26, 26) }
  }
  /** 마지막으로 물은 조각. 풀잎 만 포기가 잇달아 묻는다 */
  private asked: { i: number; j: number; part: number; cells?: Uint8Array } | null = null
  /** 가까운 그림에서 풀밭인지 */
  green(x: number, z: number) { const part = 1 / this.scale.value / (this.detail / TILE), i = Math.floor(x / part), j = Math.floor(z / part), last = this.asked; if (!last || last.i !== i || last.j !== j || last.part !== part) this.asked = { i, j, part, cells: this.turf.get(`${Math.round(part * 100)},${i},${j}`) }
    const { cells } = this.asked!, n = TILE / 4; return !!cells?.[Math.floor((z / part - j) * n) * n + Math.floor((x / part - i) * n)] && !(this.campus === 'nature' && fake(x, z)) }
  private aim(c: CanvasRenderingContext2D, at: Region) { const k = c.canvas.width / at.size; c.setTransform(k, 0, 0, k, -at.x * k, -at.z * k); c.lineJoin = c.lineCap = 'round' }

  /** 조각 하나를 그리고, 바닥 결 번호를 투명도 칸에 적는다 */
  private stamp(at: Region) {
    const { close, tags } = this, fine = at.size / TILE < .11; if (fine) { this.aim(tags, at); tags.fillStyle = '#000'; tags.fillRect(at.x, at.z, at.size, at.size) }
    this.draw(close, at, fine ? tags : undefined)
    const out = this.piece.image.data as Uint8Array; out.set(close.getImageData(0, 0, TILE, TILE).data)
    if (fine) { const { data } = tags.getImageData(0, 0, TILE, TILE); let last = 0; for (let i = 0; i < data.length; i += 4) { const v = data[i]; if (v !== last && data[i + 1] === MATCH[v * 2] && data[i + 2] === MATCH[v * 2 + 1]) last = v; out[i + 3] = last } } // 두 바닥의 가장자리가 섞인 값은 옆 칸을 따른다
    else for (let i = 3; i < out.length; i += 4) out[i] = 0
    if (fine && at.size < 30) { // 걸을 때만
      const n = TILE / 4, green = new Uint8Array(n * n), grass = GRAINS.indexOf('grass') * 15; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) green[j * n + i] = out[((j * 4 + 2) * TILE + i * 4 + 2) * 4 + 3] === grass ? 1 : 0
      if (this.turf.size > 80) this.turf.clear(); this.turf.set(`${Math.round(at.size * 100)},${Math.round(at.x / at.size)},${Math.round(at.z / at.size)}`, green); this.asked = null
    }
    this.piece.needsUpdate = true
  }
  private draw(c: CanvasRenderingContext2D, at: Region, tags?: CanvasRenderingContext2D) {
    const { data, street, campus } = this, p = PALETTE[campus], cell = at.size / c.canvas.width, fine = cell < .11
    this.aim(c, at); c.globalAlpha = 1; c.fillStyle = p.land; c.fillRect(at.x, at.z, at.size, at.size)
    const seen = (ring: Point[], m = 8) => { const [x0, z0, x1, z1] = bounds(ring); return x1 > at.x - m && x0 < at.x + at.size + m && z1 > at.z - m && z0 < at.z + at.size + m }
    /** 덮는 색이 어떤 바닥인지. 비치는 색은 밑의 결을 그대로 둔다 */
    const tag = (color: string, kind?: Grain) => { if (!tags || color.length > 7 || c.globalAlpha < 1) return false; tags.fillStyle = tags.strokeStyle = `rgb(${STAMP[GRAINS.indexOf(kind ?? KIND[color] ?? 'plain')]})`; return true }
    const fill = (ring: Point[], color: string, kind?: Grain) => { if (!seen(ring)) return; trace(ring, c); c.fillStyle = color; c.fill(); if (tag(color, kind)) { trace(ring, tags!); tags!.fill() } }
    const line = (ring: Point[], width: number, color: string, close = false, kind?: Grain) => { if (!seen(ring, width)) return /* 조각 밖의 선이 대부분이다 */; trace(ring, c, close); c.lineWidth = width; c.strokeStyle = color; c.stroke(); if (tag(color, kind)) { const t = tags!; t.lineCap = c.lineCap; t.setLineDash(c.getLineDash()); trace(ring, t, close); t.lineWidth = width; t.stroke() } }
    const stone = FLAT.stone, brick = campus === 'nature' ? EARTH : FLAT.brick, pink = '#c9a79c'
    for (const a of data.areas) if (['wood', 'scrub'].includes(a.k)) fill(a.p, p.wood)
    const town = (at: Point) => { let far = this.outer.get(at); if (far === undefined) this.outer.set(at, far = campus === 'human' && !inRing(at[0], at[1], data.site)); return far }
    for (const ring of this.buildings) if (seen(ring) && town(ring[0])) line(ring, 13, '#97978f', true) // 동네는 집 사이까지 시멘트 바닥
    fill(data.site, campus === 'human' ? stone : p.site)
    if (campus === 'nature') { for (const ring of HILLS) fill(ring, '#62764a'); c.save(); c.lineJoin = 'round'; for (const w of WOODS) if (seen(w.ring)) { c.globalAlpha = .085; for (let wide = 9; wide > .3; wide -= .5) line(w.ring, wide, '#4a5533', true); c.globalAlpha = 1; fill(w.ring, '#4a5533') } c.restore() }
    for (const a of data.areas) if (['park', 'garden', 'grass', 'grassland', 'playground', 'farmland', 'allotments'].includes(a.k)) fill(a.p, p.grass)
    if (campus === 'human') for (const ring of GREENS) { fill(ring, p.grass); if (fine && seen(ring)) line(ring, .28, '#a5a198', true) }
    for (const ring of PAVED[campus]) fill(ring, campus === 'human' ? brick : stone)
    for (const a of data.areas) if (a.k === 'parking' && seen(a.p)) { fill(a.p, '#8f9292'); slots(a.p, c) }
    for (const ring of this.buildings) if (seen(ring)) { line(ring, 6, town(ring[0]) ? '#97978f' : stone, true); if (fine) line(ring, 6.4, 'rgba(60,58,50,.06)', true) } // 건물 둘레 포장
    const lanes = street.lanes.filter(l => l.box[2] > at.x && l.box[0] < at.x + at.size && l.box[3] > at.z && l.box[1] < at.z + at.size).sort((a, b) => a.w - b.w), drive = lanes.filter(l => l.w >= 5 && l.k !== 'pedestrian'), walk = lanes.filter(l => !drive.includes(l))
    if (campus === 'human') for (const l of drive) if (!l.side && !l.campus) line(l.p, l.w + 4.4, '#838583') // 동네 골목은 벽까지 아스팔트
    // 걷는 길
    for (const l of walk) { const dirt = ['path', 'track'].includes(l.k); line(l.p, l.w + .5, dirt ? '#b7a57d55' : '#a9a498'); line(l.p, l.w, dirt ? '#bfac84' : l.k === 'pedestrian' ? stone : stone) }
    for (const l of walk) if (l.k === 'steps') { c.lineCap = 'butt'; c.setLineDash([.32, .06]); line(l.p, l.w, '#c4bfb2'); c.setLineDash([.06, .32]); line(l.p, l.w, '#6d695f'); c.setLineDash([]); c.lineCap = 'round' }
    // 보도, 연석, 아스팔트 순서로 겹친다
    for (const l of drive) if (l.side) { line(l.p, l.w + l.side * 2 + .5, '#a39f94'); line(l.p, l.w + l.side * 2, campus === 'nature' ? brick : stone); if (campus === 'human') { if (l.drawn) { if (l.w > 9) line(shift(l.p, -l.w / 2 - 1.35), 1.95, pink) } else if (!l.grey) line(l.p, l.w + 2.6, pink) } }
    const main = (l: Lane) => campus === 'human' && l.k === 'tertiary', NEW = '#6a6866' // 거북골로는 새로 깔아 짙다
    for (const l of drive) { line(l.p, l.w + .9, '#8a877e'); line(l.p, l.w + .55, main(l) ? '#b4b1a7' : l.side || l.campus ? '#d2cfc6' : campus === 'human' ? '#8f908b' : '#b8b5ab') }
    const tar = campus === 'nature' ? '#96918a' : '#87827a' // 자연캠 길은 오래 바래 밝은 회색이다
    for (const l of drive) line(l.p, l.w, main(l) ? NEW : l.side || l.campus ? tar : campus === 'nature' ? '#949390' : '#8f8b85')
    // 차선. 교차로 안은 지운다.
    c.lineCap = 'butt'; const yellow = '#d8a92c', white = '#eceae2'
    for (const l of drive) {
      if (l.edge) for (const s of l.edge === true ? [-1, 1] : [l.edge]) line(shift(l.p, s * (l.w / 2 - (l.inset ?? .4))), .14, yellow)
      if (l.mid) for (const s of l.w > 9 ? [-.13, .13] : [0]) line(shift(l.p, s), .13, yellow)
      if (l.lanes > 2) { c.setLineDash([3, 5]); for (let k = 1; k < l.lanes; k++) { const s = -l.w / 2 + l.w * k / l.lanes; if (Math.abs(s) > .8 || !l.mid) line(shift(l.p, s), .14, white) } c.setLineDash([]) }
    }
    const joints = new Map<string, { p: Point; n: number; w: number }>(); for (const l of drive) l.p.forEach((q, i) => { const key = q.join(), have = joints.get(key) ?? { p: q, n: 0, w: 0 }; have.n += i && i < l.p.length - 1 ? 2 : 1; have.w = Math.max(have.w, l.w); joints.set(key, have) })
    c.lineCap = 'round'; for (const l of drive) l.p.forEach((q, i) => { const j = joints.get(q.join())!; if (j.n < 3) return; const color = main(l) ? NEW : l.side || l.campus ? tar : campus === 'nature' ? '#949390' : '#8f8b85'; for (const n of [l.p[i - 1], l.p[i + 1]]) if (n) { const d = Math.hypot(n[0] - q[0], n[1] - q[1]) || 1, t = Math.min(1, (j.w / 2 + .6) / d); line([q, [q[0] + (n[0] - q[0]) * t, q[1] + (n[1] - q[1]) * t]], l.w - .02, color) } })
    const open = data.areas.filter(a => a.k === 'pitch' && seen(a.p) && !(campus === 'nature' && (a.s === 'volleyball' || a.s === 'basketball' || OLD.some(at => inRing(...at, a.p)))) && !this.skip.some(ring => inRing(...middle(a.p), ring)))
    const bowl = open.filter(a => !a.s && a.p.length > 6); for (const a of bowl) fill(a.p, '#a79f8b') // 트랙을 품은 운동장 터
    c.lineCap = 'round'
    for (const { ring: edge, look } of YARDS[campus].floors) if (seen(edge)) { const ring = look === 'shade' ? frayed(edge) : edge; if (look !== 'shade' && look !== 'asphalt' && look !== 'lot') line(ring, .3, look === 'grass' ? '#d2cfc6' : look === 'ivy' ? '#6d9246' : '#a9a498', true); fill(ring, look === 'grass' ? p.grass : look === 'asphalt' ? tar : look === 'lot' ? campus === 'nature' ? '#a29f99' : '#969893' : look === 'brick' ? brick : FLAT[look], look === 'asphalt' || look === 'lot' ? 'asphalt' : LAID[look]) }
    for (const l of drive) if (l.drawn) line(l.p, l.w, NEW) // 정문 앞 옛 아스팔트 위로도 새 길이 지나간다
    if (campus === 'human' && fine) for (const [x, z, kind] of YARDS.human.trees) if (kind === 8 || kind === 12) { const ring = grate([x, z]); if (ring && seen(ring)) { line(ring, .16, '#8f918e', true); fill(ring, '#55585a') } }
    c.lineCap = 'butt'
    for (const { x, z, u, w, depth, hump, drawn, rows = 1 } of street.crossings) {
      if (x < at.x - 12 || x > at.x + at.size + 12 || z < at.z - 12 || z > at.z + at.size + 12) continue
      const v: Point = [-u[1], u[0]], spot = (a: number, b: number): Point => [x + u[0] * a + v[0] * b, z + u[1] * a + v[1] * b], n = Math.max(3, Math.round(w / 1.05))
      if (hump) fill([spot(-depth / 2, -w / 2), spot(depth / 2, -w / 2), spot(depth / 2, w / 2), spot(-depth / 2, w / 2)], '#7d7a70')
      for (let i = 0; i < n; i++) { const b = -w / 2 + w * (i + .5) / n, lean = hump ? depth * .22 : 0; if (hump && i % 2) continue; if (rows > 1) for (const s of [-1, 1]) line([spot(s * depth / 2, b + s * .26), spot(s * .12, b + s * .26)], .5, white); else line([spot(-depth / 2, b - lean), spot(depth / 2, b + lean)], hump ? .75 : .5, hump ? '#e0b43a' : white) }
      if (!hump && !drawn && w > 7) for (const s of [-1, 1]) line([spot(s * (depth / 2 + 2), s > 0 ? -w / 2 + .5 : .3), spot(s * (depth / 2 + 2), s > 0 ? -.3 : w / 2 - .5)], .42, white) // 정지선
      if (campus === 'human' && w > 7) for (const s of [-1, 1]) fill([spot(-depth / 2, s * (w / 2 + .5)), spot(depth / 2, s * (w / 2 + .5)), spot(depth / 2, s * (w / 2 + 1.1)), spot(-depth / 2, s * (w / 2 + 1.1))], '#e3b92f', 'dots') // 점자블록
    }
    if (cell < .3) for (const { x, z, u, text } of street.words) { c.save(); c.translate(x, z); c.rotate(Math.atan2(u[1], u[0]) + Math.PI / 2); c.scale(1, 2.3); c.fillStyle = white; c.font = '700 1.7px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.fillText(text, 0, 0); c.restore() }
    for (const [x, z, ux, uz, w, depth, rows] of YARDS[campus].cross) for (let i = 0, n = Math.round(w / 1.05); i < n; i++) { const b = -w / 2 + w * (i + .5) / n, bar = (a: number, c: number, o: number) => line([[x + ux * a - uz * o, z + uz * a + ux * o], [x + ux * c - uz * o, z + uz * c + ux * o]], .5, white); if (rows) for (const s of [-1, 1]) bar(s * depth / 2, s * .12, b + s * .26); else bar(depth / 2, -depth / 2, b) }
    for (const { p, w, tone } of YARDS[campus].lines ?? []) line(p, w, tone ?? yellow)
    if (cell < .3) for (const [x, z, ux, uz, text, size, tone, tall] of YARDS[campus].words) { c.save(); c.translate(x, z); c.rotate(Math.atan2(uz, ux) + Math.PI / 2); c.scale(1, tall ?? 1); c.fillStyle = tone ?? yellow; c.font = `800 ${size}px "Malgun Gothic",sans-serif`; c.textAlign = 'center'; c.fillText(text, 0, 0); c.restore() }
    c.lineCap = 'round'
    if (fine) this.wear(c, drive.map(l => l.p))
    if (street.median.length && seen(street.median)) { line(street.median, .9, '#c9c5bb', true); fill(street.median, FLAT.brick) }
    for (const a of data.areas) if (a.k === 'water' && seen(a.p)) { fill(a.p, '#5d7f7c'); line(a.p, 2.2, '#a39c82', true) }
    for (const a of data.areas) if (a.k === 'track' && seen(a.p)) { fill(a.p, '#a9574c'); for (const lane of LANES) line(lane, .09 + cell * .4, '#f1ede4cc', true) }
    if (campus === 'nature') { for (const ring of TURF) fill(ring, '#4f8f46', 'grass'); fill(BANK, DRY, 'loose'); for (const ring of ENTRY) fill(ring, stone, 'square'); grounds(c, fill, seen) }
    for (const a of open) if (!bowl.includes(a)) { court(c, a.p, a.s); if (tags) { tag('#4f8f46', a.s === 'soccer' ? 'grass' : a.s === 'tennis' || a.s === 'basketball' ? 'asphalt' : 'loose'); trace(a.p, tags); tags.fill() } }
    if (campus === 'nature' && seen([LETTERS.at])) { const { at, u, text } = LETTERS; c.save(); c.translate(...at); c.rotate(Math.atan2(u[1], u[0])); c.fillStyle = '#eef0ea'; c.font = '700 5.4px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, .2); c.restore() }
    // 건물 발치의 그늘
    for (const ring of this.buildings) if (seen(ring)) for (const [width, alpha] of [[4, .06], [2, .09], [.8, .14]]) line(ring, width, `rgba(35,38,36,${alpha})`, true)
  }
  /** 바퀴 자국과 때운 자리 */
  private wear(c: CanvasRenderingContext2D, roads: Point[][]) {
    for (const road of roads) for (const s of [-1.6, 1.6]) { trace(shift(road, s), c, false); c.lineWidth = .5; c.strokeStyle = 'rgba(40,42,45,.07)'; c.stroke() }
    let seed = 1; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
    for (const road of roads) if ((seed = Math.abs(Math.round(road[0][0] * 70 + road[0][1] * 130)) + 1)) for (let i = 1, lid = [1e9, 0]; i < road.length; i++) if (random() < .25) { const t = random(), x = road[i][0] * t + road[i - 1][0] * (1 - t), z = road[i][1] * t + road[i - 1][1] * (1 - t), at = [x + random() * 2 - 1, z + random() * 2 - 1]; if (Math.hypot(at[0] - lid[0], at[1] - lid[1]) < 14) continue; /* 잘게 휜 길에서 뚜껑이 줄줄이 놓이지 않게 */ lid = at; c.beginPath(); c.arc(at[0], at[1], .36, 0, 7); c.fillStyle = '#5b5d5e'; c.fill(); c.lineWidth = .06; c.strokeStyle = '#4a4c4d'; c.stroke() }
  }
  dispose() { for (const map of [this.map, this.piece, this.glow, this.front.target, this.back.target]) map.dispose() }
}

type Paving = Exclude<Floor, 'grass' | 'asphalt' | 'lot'>
/** 나무 그늘 밑 흙의 가장자리: 자로 자른 듯하지 않게 안쪽으로만 들쭉날쭉하게(바깥의 길이나 바닥은 안 덮는다) */
const frays = new WeakMap<Point[], Point[]>()
function frayed(ring: Point[]): Point[] {
  const have = frays.get(ring); if (have) return have; const out: Point[] = [], turn = Math.sign(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) || 1
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < .01) return; const n = Math.max(1, Math.round(d / .45)), u: Point = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]
    for (let k = 0; k < n; k++) { const x = p[0] + u[0] * d * k / n, z = p[1] + u[1] * d * k / n, deep = Math.min(d / 4, .55 + .3 * Math.sin(x * 1.1 + z * .7) + .22 * Math.sin(x * 2.9 - z * 3.7) + .16 * Math.sin(x * 7.3 + z * 6.1)) * turn; out.push([x - u[1] * deep, z + u[0] * deep]) } })
  frays.set(ring, out); return out
}
const FLAT: Record<Paving, string> = { stone: '#c9c5b9', brick: '#c3a392', pink: '#c99e8c', paver: '#bd7f61', sand: '#cdb896', wood: '#8a6a50', check: '#d0ad81', clay: '#93694f', turf: '#a3a486', soil: '#7d6853', tan: '#ada08c', slab: '#c9bba7', shade: '#7e8653', ivy: '#6d9246', grey: '#a09c94', sage: '#858f86', granite: '#acaca7', redpave: '#ab8e81', flag: '#dac9a3', timber: '#85756a', blush: '#c2ad9b' }
/** 자연캠 보도의 벽돌: 인문보다 흙빛이다(2025년 거리뷰) */
const EARTH = '#a08f80'
/** 바닥마다 입히는 결 */
export const LAID: Record<Floor, Grain> = { grass: 'grass', asphalt: 'asphalt', lot: 'asphalt', stone: 'square', grey: 'brick', sage: 'square', granite: 'square', redpave: 'brick', brick: 'brick', pink: 'brick', paver: 'paver', tan: 'brick', slab: 'slab', sand: 'loose', soil: 'loose', shade: 'litter', wood: 'wood', check: 'check', clay: 'clay', turf: 'turf', ivy: 'ivy', flag: 'clay', timber: 'wood', blush: 'brick' }
/** 바닥 번호(×15)와 맞춤 값 둘. 가장자리에서 두 번호가 섞여 엉뚱한 번호가 되면 뒤의 둘이 안 맞는다 */
const STAMP = GRAINS.map((_, k) => [k * 15, k * 7 % 16 * 15, (k * k * 3 + k * 5) % 16 * 15]), MATCH = new Int16Array(512).fill(-1); for (const [v, g, b] of STAMP) { MATCH[v * 2] = g; MATCH[v * 2 + 1] = b }
const KIND: Record<string, Grain> = {
  '#cfcdc4': 'plain', '#cfcabd': 'square', '#9cad76': 'grass', '#90a85f': 'grass', '#7f9d64': 'litter', '#6f8852': 'litter', '#95b06f': 'grass', '#83a04f': 'grass', '#62764a': 'litter', '#4a5533': 'litter', '#7e8653': 'litter', '#6d9246': 'ivy', '#c9a79c': 'brick', '#bfac84': 'loose', '#a79f8b': 'loose',
  '#87827a': 'asphalt', '#96918a': 'asphalt', '#949390': 'asphalt', '#8f8b85': 'asphalt', '#8f9292': 'asphalt', '#838583': 'asphalt', '#7d7a70': 'asphalt', '#d8a92c': 'asphalt', '#eceae2': 'asphalt', '#e0b43a': 'asphalt',
  '#c9c5b9': 'square', '#c3a392': 'brick', '#a08f80': 'brick',
}
/** 땅 위에 따로 놓인 바닥판이 입는 재질. 땅과 같은 색과 결 */
export const laid = (look: Exclude<Floor, 'asphalt' | 'lot'>, tone?: string) => grained(new THREE.MeshStandardMaterial({ color: tone ?? (look === 'grass' ? '#95b06f' : FLAT[look]), roughness: .95 }), LAID[look])
const made = kept<Paving, HTMLCanvasElement>()
/** 금이 간 돌무늬 한 장. 붓으로 옮겨 찍을 때 쓴다 */
export function crackle(...look: Crackle) { const canvas = document.createElement('canvas'); canvas.width = canvas.height = CRACKLE; stamp(canvas.getContext('2d')!, look); return canvas }
/** 금이 간 돌무늬를 바로 입힐 때. 옆에서 찍는다 */
export const cracks = (...look: Crackle) => new Picture(CRACKLE, CRACKLE, c => stamped(c, look))
/** 4m짜리 보도블록 무늬 */
export function paving(name: Paving) {
  const have = made.get(name); if (have) return have
  if (name === 'clay') { const stamped = crackle(['#946a52', '#8f664f', '#997058', '#926950', '#9b735a'], '#8a624b', 8, 3); made.set(name, stamped); return stamped }
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256; const c = canvas.getContext('2d')!
  if (['sand', 'soil', 'shade'].includes(name)) { c.fillStyle = FLAT[name]; c.fillRect(0, 0, 256, 256); let s = 9; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647 }; for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? '#ffffff1c' : '#3a28181c'; const k = 1 + r() * 3; c.fillRect(r() * 256, r() * 256, k, k) } made.set(name, canvas); return canvas }
  if (name === 'ivy') { c.fillStyle = '#557338'; c.fillRect(0, 0, 256, 256); let s = 23; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647 }; for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, k = 4 + r() * 7, turn = r() * 6; c.fillStyle = ['#5f8839', '#71a045', '#84b152', '#587c36', '#96bd5e'][Math.floor(r() * 5)]; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + dx, y + dy, k, k * .7, turn, 0, 7); c.fill() } } made.set(name, canvas); return canvas }
  if (name === 'turf') { c.fillStyle = '#b3b0a0'; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { c.fillStyle = ['#8d9b63', '#97a26c', '#849259'][(i * 7 + j * 5) % 3]; c.fillRect(i * 16 + 3, j * 16 + 3, 10, 10) } made.set(name, canvas); return canvas }
  if (name === 'check') { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { c.fillStyle = (i + j) % 2 ? '#b98652' : '#e6d3b0'; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = '#6d4f3255'; c.strokeRect(i * 64, j * 64, 64, 64) } made.set(name, canvas); return canvas }
  const colors = { stone: ['#cbc7bc', '#c3bfb4', '#d2cec4', '#bfbbb1'], brick: ['#b98f7c', '#ad8472', '#c49b88', '#a87d6b'], pink: ['#caa08e', '#c29684', '#d1a998', '#bc8f7d'], paver: ['#c9987a', '#c28e70', '#b67963', '#bb8069'], wood: ['#8a6a50', '#7d5f47', '#94745a', '#84654c'], tan: ['#b3a691', '#a89b87', '#bbae9a', '#a19480'], slab: ['#cbbdaa', '#c3b4a0', '#d3c6b4', '#bdae9a'], grey: ['#a5a199', '#9c9890', '#aeaaa2', '#94908a'], sage: ['#87928a', '#7b877f', '#939c92', '#8b8f86'], granite: ['#acaca7', '#a4a5a0', '#b4b4af', '#9fa09c'], redpave: ['#b0917f', '#a68474', '#b79c8d', '#9f7f70'] }[name as 'stone' | 'brick' | 'pink' | 'paver' | 'wood' | 'tan' | 'grey' | 'slab' | 'sage'], [w, h] = name === 'stone' || name === 'grey' || name === 'sage' ? [32, 32] : name === 'slab' ? [64, 32] : name === 'wood' ? [128, 16] : [32, 16]
  c.fillStyle = '#8f8a80'; c.fillRect(0, 0, 256, 256); let seed = name.length * 31; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  for (let j = 0; j < 256 / h; j++) for (let i = -1; i < 256 / w; i++) { c.fillStyle = colors[name === 'paver' ? ((i + 2 >> 1) + (j >> 2)) % 2 * 2 + Math.floor(random() * 2) : Math.floor(random() * 4)]; const x = i * w + (j % 2) * w / 2; c.fillRect(x + .8, j * h + .8, w - 1.6, h - 1.6); if (i < 0) c.fillRect(x + 256 + .8, j * h + .8, w - 1.6, h - 1.6) }
  made.set(name, canvas); return canvas
}
/** 네모 윤곽의 긴 쪽을 가로로 놓는 자리 */
function lay(ring: Point[]) {
  let best = 0, first = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; first = i } })
  const a = ring[first], b = ring[(first + 1) % ring.length], u: Point = [(b[0] - a[0]) / best, (b[1] - a[1]) / best], v: Point = [-u[1], u[0]], us = ring.map(p => p[0] * u[0] + p[1] * u[1]), vs = ring.map(p => p[0] * v[0] + p[1] * v[1]), mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2
  return { angle: Math.atan2(u[1], u[0]), x: u[0] * mu + v[0] * mv, z: u[1] * mu + v[1] * mv, w: Math.max(...us) - Math.min(...us), h: Math.max(...vs) - Math.min(...vs) }
}
function slots(ring: Point[], c: CanvasRenderingContext2D) {
  const f = lay(ring); c.save(); trace(ring, c); c.clip(); c.translate(f.x, f.z); c.rotate(f.angle); c.strokeStyle = '#e4e2da'; c.lineWidth = .12; c.beginPath()
  for (let z = -f.h / 2; z < f.h / 2; z += 16) for (const row of [z, z + 11]) for (let x = -f.w / 2; x <= f.w / 2; x += 2.5) { c.moveTo(x, row); c.lineTo(x, row + 5) }
  c.stroke(); c.restore()
}
/** 경기장 선. 규격 크기를 그 자리 크기에 맞춘다. */
export function court(c: CanvasRenderingContext2D, ring: Point[], sport?: string) {
  const f = lay(ring), { w, h } = f, box = (x: number, z: number, a: number, b: number) => c.strokeRect(x, z, a, b), row = (x0: number, z0: number, x1: number, z1: number) => { c.beginPath(); c.moveTo(x0, z0); c.lineTo(x1, z1); c.stroke() }, ringAt = (x: number, z: number, r: number, from = 0, to = 7) => { c.beginPath(); c.arc(x, z, r, from, to); c.stroke() }
  c.save(); trace(ring, c); c.fillStyle = sport === 'soccer' ? '#4f8f46' : sport === 'tennis' ? '#79a88a' : sport === 'basketball' ? '#5f8d6a' : '#c9b58c'; c.fill(); c.clip(); c.translate(f.x, f.z); c.rotate(f.angle); c.strokeStyle = '#f3f2ec'; c.lineWidth = .12; c.lineCap = 'butt'
  if (sport === 'soccer') {
    c.fillStyle = '#ffffff12'; for (let i = 0; i < 12; i += 2) c.fillRect(-w / 2 + w * i / 12, -h / 2, w / 12, h)
    const a = w / 2 - 1.5, b = h / 2 - 1.5, k = Math.min(1, w / 100), r = 9.15 * k; box(-a, -b, a * 2, b * 2); row(0, -b, 0, b); ringAt(0, 0, r); ringAt(0, 0, .2)
    for (const s of [-1, 1]) { box(s > 0 ? a - 16.5 * k : -a, -20 * k, 16.5 * k, 40 * k); box(s > 0 ? a - 5.5 * k : -a, -9 * k, 5.5 * k, 18 * k); ringAt(s * (a - 11 * k), 0, r, s > 0 ? Math.PI - .92 : -.92, s > 0 ? Math.PI + .92 : .92) }
  } else if (sport === 'tennis') {
    const n = Math.max(1, Math.round(w / 17)); if (h > 30 && w > 14) for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + .5) / n; c.fillStyle = '#5182b0'; c.fillRect(x - 5.5, -11.9, 11, 23.8); box(x - 5.5, -11.9, 11, 23.8); row(x - 4.1, -11.9, x - 4.1, 11.9); row(x + 4.1, -11.9, x + 4.1, 11.9); row(x - 4.1, -6.4, x + 4.1, -6.4); row(x - 4.1, 6.4, x + 4.1, 6.4); row(x, -6.4, x, 6.4) }
    else { const m = Math.max(1, Math.round(w / 34)); for (let i = 0; i < m; i++) { const x = -w / 2 + w * (i + .5) / m; c.fillStyle = '#5182b0'; c.fillRect(x - 11.9, -5.5, 23.8, 11); box(x - 11.9, -5.5, 23.8, 11); row(x - 11.9, -4.1, x + 11.9, -4.1); row(x - 11.9, 4.1, x + 11.9, 4.1); row(x - 6.4, 0, x + 6.4, 0); row(x - 6.4, -4.1, x - 6.4, 4.1); row(x + 6.4, -4.1, x + 6.4, 4.1) } }
  } else if (sport === 'basketball') {
    const a = w / 2 - 1, b = h / 2 - 1; box(-a, -b, a * 2, b * 2); row(0, -b, 0, b); ringAt(0, 0, 1.8); for (const s of [-1, 1]) { c.fillStyle = '#a9573f'; c.fillRect(s > 0 ? a - 5.8 : -a, -2.45, 5.8, 4.9); box(s > 0 ? a - 5.8 : -a, -2.45, 5.8, 4.9); ringAt(s * (a - 5.8), 0, 1.8); ringAt(s * (a - 1.6), 0, Math.min(b - .4, 6.75), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2) }
  } else box(-w / 2 + .6, -h / 2 + .6, w - 1.2, h - 1.2)
  c.restore()
}
