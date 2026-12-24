import * as THREE from 'three'
import type { StyleId } from './campus'

export const FLOOR = 3.6
type Kind = 'punch' | 'strip' | 'curtain' | 'fins' | 'louver' | 'panel' | 'shed'
interface Look { kind: Kind; wall: string; glass: string; band: string; roof: string; bay: number; pane: [number, number] }
export const STYLES: Record<StyleId | 'around', Look> = {
  cream: { kind: 'punch', wall: '#e9dfca', glass: '#5b7a90', band: '#f6f0e2', roof: '#cfc8b8', bay: 3.6, pane: [.68, .5] },
  white: { kind: 'punch', wall: '#eceeec', glass: '#5f8198', band: '#ffffff', roof: '#d6d9d8', bay: 3.4, pane: [.56, .5] },
  brick: { kind: 'punch', wall: '#b87a60', glass: '#4f6778', band: '#dcc3b1', roof: '#cbbdb0', bay: 3.8, pane: [.54, .5] },
  glass: { kind: 'curtain', wall: '#a9cccb', glass: '#6aa0a6', band: '#f1f5f2', roof: '#d6dcd8', bay: 2.4, pane: [.9, .8] },
  dark: { kind: 'strip', wall: '#6d757b', glass: '#4b6779', band: '#a9b1b6', roof: '#b9bfc2', bay: 3.2, pane: [1, .5] },
  tower: { kind: 'punch', wall: '#ddd3bf', glass: '#5d7686', band: '#c9bea8', roof: '#cbc6ba', bay: 3.2, pane: [.52, .44] },
  shed: { kind: 'shed', wall: '#c9cfcf', glass: '#8097a0', band: '#dde1e0', roof: '#a9b6b8', bay: 5, pane: [.6, .24] },
  fins: { kind: 'fins', wall: '#e4dac4', glass: '#5b7787', band: '#f3ecdc', roof: '#cfc8b8', bay: 3.7, pane: [1, .46] },
  louver: { kind: 'louver', wall: '#eef0ed', glass: '#5a8391', band: '#ffffff', roof: '#d9dcda', bay: 4.6, pane: [.86, .74] },
  panel: { kind: 'panel', wall: '#eceeee', glass: '#6d8ea3', band: '#d3d8da', roof: '#dcdfdf', bay: 6, pane: [0, 0] },
  stone: { kind: 'strip', wall: '#e8e3d6', glass: '#5f8590', band: '#f4f1e8', roof: '#d8d4c8', bay: 3, pane: [1, .5] },
  around: { kind: 'punch', wall: '#ffffff', glass: '#bcc6cc', band: '#ffffff', roof: '#fff', bay: 4, pane: [.46, .4] },
}
const N = 4, CELL = 128, SIZE = N * CELL
const known = new Map<string, THREE.MeshStandardMaterial>()

/** 창 16칸짜리 타일. 색, 창 반사, 밤에 켜지는 창을 같은 자리에 그린다. */
export function facade(style: StyleId | 'around') {
  const have = known.get(style); if (have) return have
  const s = STYLES[style], [color, night, shine] = [0, 1, 2].map(() => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE; return canvas.getContext('2d')! })
  let seed = style.length * 97 + style.charCodeAt(1); const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  const soft = style === 'around'
  color.fillStyle = s.wall; color.fillRect(0, 0, SIZE, SIZE); night.fillStyle = '#000'; night.fillRect(0, 0, SIZE, SIZE); shine.fillStyle = 'rgb(0,225,0)'; shine.fillRect(0, 0, SIZE, SIZE)
  const box = (x: number, y: number, w: number, h: number, fill: string) => { color.fillStyle = fill; color.fillRect(x, y, w, h) }
  const pane = (x: number, y: number, w: number, h: number) => {
    const base = new THREE.Color(s.glass).offsetHSL(0, 0, (random() - .5) * .07), shade = color.createLinearGradient(0, y, 0, y + h)
    shade.addColorStop(0, base.clone().multiplyScalar(soft ? .95 : .62).getStyle()); shade.addColorStop(.25, base.getStyle()); shade.addColorStop(1, base.clone().offsetHSL(0, 0, .07).getStyle())
    color.fillStyle = shade; color.fillRect(x, y, w, h)
    if (!soft && random() < .3) box(x, y, w, h * (.2 + random() * .35), 'rgba(236,232,220,.6)') // 블라인드
    shine.fillStyle = soft ? 'rgb(0,150,40)' : 'rgb(0,38,120)'; shine.fillRect(x, y, w, h)
    if (random() < (soft ? .34 : .46)) { const warm = ['#ffd99a', '#ffe7bd', '#f7f0dc', '#ffcf86'][Math.floor(random() * 4)]; night.globalAlpha = .55 + random() * .45; night.fillStyle = warm; night.fillRect(x, y, w, h); night.globalAlpha = 1 }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x0 = i * CELL, y0 = j * CELL, w = CELL * s.pane[0], h = CELL * s.pane[1], x = x0 + (CELL - w) / 2, y = y0 + (CELL - h) / 2 + 4
    if (s.kind === 'punch') {
      if (!soft) { box(x0, y0, CELL, 7, s.band); box(x0, y0 + 7, CELL, 2, 'rgba(60,50,40,.18)') }
      if (!soft) box(x - 4, y - 4, w + 8, h + 8, 'rgba(50,45,40,.22)')
      pane(x, y, w / 2 - 2, h); pane(x + w / 2 + 2, y, w / 2 - 2, h)
      if (!soft) { box(x + w / 2 - 2, y, 4, h, s.band); box(x - 5, y + h, w + 10, 6, s.band); box(x - 5, y + h + 6, w + 10, 3, 'rgba(40,35,30,.25)') }
    } else if (s.kind === 'strip' || s.kind === 'fins') {
      pane(x0, y, CELL / 2, h); pane(x0 + CELL / 2, y, CELL / 2, h)
      box(x0, y - 5, CELL, 5, 'rgba(30,30,35,.35)'); box(x0, y + h, CELL, 5, s.band)
      for (const k of [0, .5]) box(x0 + CELL * k, y, 4, h, s.band)
      if (s.kind === 'fins') { box(x0, y0, 15, CELL, s.band); box(x0 + 15, y0, 7, CELL, 'rgba(50,40,30,.3)'); box(x0, y0, CELL, 5, 'rgba(60,50,40,.16)') }
    } else if (s.kind === 'curtain') {
      pane(x0 + 5, y0 + 8, CELL - 10, CELL * .66); box(x0 + 5, y0 + 8 + CELL * .66 + 5, CELL - 10, CELL * .22, new THREE.Color(s.glass).multiplyScalar(.7).getStyle())
      box(x0, y0, 5, CELL, s.band); box(x0, y0, CELL, 6, s.band)
    } else if (s.kind === 'louver') {
      box(x - 5, y - 5, w + 10, h + 10, '#8b9192'); pane(x, y, w * .62, h); box(x + w * .62, y, w * .38, h, '#8a6549')
      for (let k = y; k < y + h; k += 9) box(x + w * .62, k, w * .38, 3, '#5f432f')
      box(x + w * .3, y, 4, h, '#e6e9e8'); box(x, y + h * .7, w * .62, 4, '#e6e9e8')
    } else if (s.kind === 'panel') { box(x0, y0, CELL, 4, s.band); box(x0, y0 + 64, CELL, 3, s.band); if (i % 2 === j % 2) box(x0, y0, 3, 64, s.band) }
    else { for (let k = 0; k < CELL; k += 16) { box(x0 + k, y0, 5, CELL, 'rgba(70,85,90,.16)'); box(x0 + k + 5, y0, 3, CELL, 'rgba(255,255,255,.3)') } if (j % 2 === 0) pane(x, y0 + 20, w, h) }
  }
  const texture = (context: CanvasRenderingContext2D, srgb: boolean) => { const map = new THREE.CanvasTexture(context.canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping; if (srgb) map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map }
  const orm = texture(shine, false)
  const material = new THREE.MeshStandardMaterial({ map: texture(color, true), emissiveMap: texture(night, true), emissive: '#ffffff', emissiveIntensity: 0, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, vertexColors: soft })
  known.set(style, material); return material
}
