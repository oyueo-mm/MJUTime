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
/** 두께가 보이는 입체 글자. wide는 글자 전체 폭: 글꼴이 달라도 폭이 같다. 맨 앞 장의 가운데가 원점 */
export function raised(text: string, height: number, wide: number, color: string, edge: string, deep = .06) {
  const group = new THREE.Group(); for (const [out, tone] of [[-deep, edge], [-deep / 2, edge], [0, color]] as const) { const m = plate(text, height, tone); m.scale.x = wide / ((m.geometry as THREE.PlaneGeometry).parameters.width - height * 40 / 128); m.position.z = out; group.add(m) }
  return group
}
