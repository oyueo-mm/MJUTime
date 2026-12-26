import { SOFT } from './ink'
import * as THREE from 'three'
import type { Point } from './campus'
import { glassy } from './glass'
import { lamp } from './skin'

/** 도서관 1층 유리벽(광장 쪽). 칸 나눔은 2023년 탐방 영상(유튜브 CkrnYH8wEFE 418~456초) 여덟 장면의 카메라 자리를 풀어 바닥과 천장 선에서 읽었다.
 *  M 뿌연 판, C 맑은 판, L 작은 여닫이창이 층층이 든 좁은 칸, 두 글자면 위와 아래가 다르다 */
type Pane = [width: number, look: string]
/** 큰 벽: 북서쪽 둥근 모서리에서 정문 오른쪽 기둥까지. 앞 3.6m는 둥근 데 */
const FRONT: Pane[] = [[.9, 'M'], [.45, 'L'], [1, 'M'], [1.05, 'M'], [.45, 'L'], [1.05, 'M'], [1.05, 'M'], [.5, 'L'], [1.1, 'M'], [1.1, 'M'], [1.25, 'MM'], [1.2, 'CM'], [.6, 'LC'], [1.2, 'CC'], [1.1, 'CC'], [1.05, 'CC'], [1.05, 'CC'], [1.05, 'CC'], [1.05, 'CC'], [.55, 'CC'], [.95, 'MC'], [.55, 'MM']]
/** 서쪽 길가 벽, 정문 오른쪽 물러난 벽, 문 옆 마구리 */
const SIDE: Pane[] = [[1.1, 'M'], [1.1, 'M'], [.45, 'L'], [1.1, 'CM'], [1.1, 'M'], [.45, 'L']], FINS: Pane[] = [[.95, 'C'], [.42, 'M'], [.9, 'C'], [1.1, 'C'], [.35, 'CM'], [1.1, 'C']], CHEEK: Pane[] = [[.8, 'M'], [.8, 'M'], [.85, 'M']]
const length = (panes: Pane[]) => panes.reduce((sum, [w]) => sum + w, 0)

/** glow면 저녁에 안에서 비치는 빛만: 뿌연 판은 고르게 밝고 맑은 판은 천장 쪽이 밝다. 2026년 12월 해 질 녘 사진 */
function paint(panes: Pane[], tall: number, wide: number, glow: boolean) {
  const W = length(panes), c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!, high = glow ? 192 : 384; c.width = wide; c.height = high; const sx = wide / W, sy = high / tall; let seed = 7
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, box = (x: number, y0: number, w: number, y1: number, tone: string | CanvasGradient) => { p.fillStyle = tone; p.fillRect(x * sx, (tall - y1) * sy, w * sx, (y1 - y0) * sy) }
  const fade = (y0: number, y1: number, a: string, b: string) => { const g = p.createLinearGradient(0, (tall - y1) * sy, 0, (tall - y0) * sy); g.addColorStop(0, a); g.addColorStop(1, b); return g }, sill = 2.55, head = tall - .9
  let x = 0
  for (const [w, look] of panes) {
    ([[0, sill, look[1] ?? look[0]], [sill, head, look[0]], [head, tall, look[0]]] as const).forEach(([y0, y1, kind], tier) => {
      const v = Math.round(r() * 9), tone = (a: number, b: number, d: number) => `rgb(${a + v},${b + v},${d + v})`
      if (glow) box(x, y0, w, y1, kind === 'M' ? fade(y0, y1, tier === 1 ? '#dbe6d3' : '#c3d0c0', tier === 0 ? '#93a196' : '#b4c3b2') : kind === 'C' ? fade(y0, y1, '#c4d0be', '#7f8d82') : '#a3b1a2')
      else if (kind === 'M') box(x, y0, w, y1, tier === 2 ? tone(124, 140, 132) : fade(y0, y1, tone(166, 184, 175), tone(150, 169, 160)))
      else { box(x, y0, w, y1, fade(y0, y1, tone(42, 57, 54), tone(27, 39, 37))); if (kind === 'C' && !tier) { box(x + w * r() * .5, y0 + .5, w * .3, y0 + .5 + r(), 'rgba(150,165,165,.12)'); box(x, y0, w, y0 + .5, 'rgba(130,150,148,.22)') } }
      if (kind === 'L' && !glow) { box(x, y0, w, y1, tone(140, 158, 150)); for (const y of tier === 0 ? [.04, 1.95] : tier === 1 ? [sill + .06] : [head + .04]) { box(x, y - .05, w, y + .6, '#1f2629'); box(x + .07, y + .03, w - .12, y + .5, tone(112, 130, 124)) } }
    })
    x += w
  }
  x = 0; for (const [w] of panes) { box(x - .04, 0, .08, tall, '#1b2224'); box(x + .04, 0, .015, tall, '#5f6a66'); x += w } box(W - .03, 0, .03, tall, '#1f2629')
  for (const y of [0, sill, head, tall]) { box(0, y - .035, W, y + .035, '#262e31'); box(0, y - .06, W, y - .035, '#808b87') }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 12; return map
}
function draw(panes: Pane[], tall: number, wide: number) {
  const map = paint(panes, tall, wide, false)
  return glassy(new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .5, emissive: '#e6f4d6', emissiveMap: paint(panes, tall, wide / 2, true), emissiveIntensity: 0 }), lamp)
}
/** 선을 따라 세운 유리벽. whole이면 그림 한 장을 벽 길이에 맞추고, 아니면 되풀이한다 */
function pane(line: Point[], y0: number, y1: number, panes: Pane[], wide: number, whole = false) {
  let total = 0; for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
  const W = length(panes), turns = whole ? 1 : Math.max(1, Math.round(total / W)), v: number[] = [], uv: number[] = []; let s = 0
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], u0 = s / total * turns; s += Math.hypot(c[0] - a[0], c[1] - a[1]); const u1 = s / total * turns; v.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]); uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, draw(panes, y1 - y0, wide)); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.lamplit = 1.1; return mesh // 저녁이면 안에서 불이 켜진다
}
/** 큰 벽이 도는 자리와 정문 가운데, 정문 방향 */
export const POST: Point = [-197.1, 254.9], TURN: Point = [-209.6, 248.2], DOOR: Point = [-200.78, 252.93], DOOR_YAW = -.492
const BEND: Point[] = [[-212.8, 243.2], [-212.75, 244.4], [-212.3, 245.6], [-211.6, 246.5], [-210.7, 247.4], TURN], WEST: Point[] = [[-211.3, 221.4], [-211.9, 229], [-212.4, 236.6], [-212.8, 243.2]], RECESS: Point[] = [[-196.7, 254.5], [-181.3, 254.4]], END: Point[] = [[-181.3, 254.4], [-181.2, 257.3]]
/** 1층 바깥 윤곽: 동쪽에서 서쪽으로, 다시 북쪽으로 */
export const GROUND_LINE: Point[] = [...END].reverse().concat([[-196.7, 254.5], POST, TURN], [...BEND].reverse().slice(1), [...WEST].reverse().slice(1))
/** L 바닥, top 다리 밑 천장, hem 물결 유리 몸통 밑 천장 */
export const libraryGlass = (L: number, top: number, hem: number) => [pane([...BEND, POST], L, top, FRONT, 2048, true), pane(WEST, L, top, SIDE, 512), pane(RECESS, L, hem, FINS, 512), pane(END, L, hem, CHEEK, 256, true)]

/** 큰길 쪽 낮은 유리채: 위는 비치고 아래는 흰 가림막. 2026년 거리뷰 두 자리 */
export function annexGlass(line: Point[], y0: number, y1: number) {
  const c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!, N = 512, n = 8; c.width = c.height = N; const g = p.createLinearGradient(0, 0, 0, N); g.addColorStop(0, '#a5b3a6'); g.addColorStop(.17, '#9dada2'); g.addColorStop(.175, '#8d9a98'); g.addColorStop(.46, '#939f9c'); g.addColorStop(.47, '#c3cbc3'); g.addColorStop(1, '#b4beb6'); p.fillStyle = g; p.fillRect(0, 0, N, N)
  for (let i = 0; i <= n; i++) { p.fillStyle = '#6f7a76'; p.fillRect(i * N / n - 2, 0, 4, N) }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = pane(line, y0, y1, CHEEK, 4, true); (mesh.material as THREE.MeshStandardMaterial).map!.dispose(); mesh.material = glassy(new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .5, emissive: '#ffcf8a', emissiveMap: map, emissiveIntensity: 0 }), lamp); return mesh
}
