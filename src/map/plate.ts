import * as THREE from 'three'
import { kept } from './pictures'

const maps = kept<string, { map: THREE.CanvasTexture; ratio: number }>()
/** 벽에 붙는 글자. 바탕은 비운다. */
export function plate(text: string, height: number, color: string, back?: string) {
  const key = `${text}|${color}|${back}`; let have = maps.get(key)
  if (!have) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!, font = '800 104px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; c.font = font
    canvas.width = Math.ceil(c.measureText(text).width) + 40; canvas.height = 128; if (back) { c.fillStyle = back; c.fillRect(0, 0, canvas.width, 128) }
    c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, canvas.width / 2, 68)
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; have = { map, ratio: canvas.width / 128 }; maps.set(key, have)
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(height * have.ratio, height), new THREE.MeshStandardMaterial({ map: have.map, alphaTest: back ? 0 : .35, roughness: .6 }))
}
