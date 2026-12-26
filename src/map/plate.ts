import { SOFT } from './ink'
import * as THREE from 'three'
import { kept } from './pictures'

const maps = kept<string, { map: THREE.CanvasTexture; ratio: number }>()
/** 벽에 붙는 글자. 바탕은 비운다. 판보다 2cm 넘게 앞에 둘 것: 같은 깊이면 지글거린다(`scripts/survey/signs.mjs`가 찾는다) */
export function plate(text: string, height: number, color: string, back?: string) {
  const key = `${text}|${color}|${back}`; let have = maps.get(key)
  if (!have) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!, font = '800 104px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; c.font = font
    canvas.width = Math.ceil(c.measureText(text).width) + 40; canvas.height = 128; if (back) { c.fillStyle = back; c.fillRect(0, 0, canvas.width, 128) }
    c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, canvas.width / 2, 68)
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; have = { map, ratio: canvas.width / 128 }; maps.set(key, have)
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * have.ratio, height), new THREE.MeshStandardMaterial({ map: have.map, alphaTest: back ? 0 : .35, roughness: .6 })); mesh.name = text; return mesh
}
const rosters = kept<string, THREE.CanvasTexture>()
/** 건물 이름을 줄줄이 적은 안내판의 앞면. 뒷면에는 돌려서 하나 더 단다. 줄은 [번호, 이름] */
export function roster(rows: [string, string][], w: number, h: number, tone: string) {
  const key = `${tone}|${rows.map(r => r.join()).join('|')}`; let map = rosters.get(key)
  if (!map) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d', SOFT)!, W = canvas.width = 256, H = canvas.height = Math.round(256 * h / w), step = H * .84 / rows.length, size = Math.min(step * .66, 30); c.fillStyle = tone; c.fillRect(0, 0, W, H)
    c.fillStyle = '#f3f8fc'; c.textBaseline = 'middle'
    rows.forEach(([no, name], i) => { const y = H * .08 + step * (i + .5); c.font = `800 ${size}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`; c.textAlign = 'right'; c.fillText(no, 56, y); c.textAlign = 'left'; c.fillText(name, 72, y, W - 84) })
    map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; rosters.set(key, map)
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .6 }))
}
/** 두께가 보이는 입체 글자. wide는 글자 전체 폭: 글꼴이 달라도 폭이 같다. 맨 앞 장의 가운데가 원점 */
export function raised(text: string, height: number, wide: number, color: string, edge: string, deep = .06) {
  const group = new THREE.Group(); for (const [out, tone] of [[-deep, edge], [-deep / 2, edge], [0, color]] as const) { const m = plate(text, height, tone); m.scale.x = wide / ((m.geometry as THREE.PlaneGeometry).parameters.width - height * 40 / 128); m.position.z = out; group.add(m) }
  return group
}
