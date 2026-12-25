import * as THREE from 'three'

let made: THREE.MeshStandardMaterial | undefined
/** 거푸집 자국이 남은 큰길 옹벽: 60cm 칸, 어긋난 빗금, 물구멍, 흘러내린 얼룩. 그림 한 장이 7.2m x 4.8m. 거리뷰 여섯 자리 */
function look() {
  if (made) return made; const W = 768, H = 512, U = 64, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d')!; let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647
  c.fillStyle = '#a3a296'; c.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? '#ffffff14' : '#2a2c2414'; c.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 7) }
  for (let i = 0; i < 90; i++) { const x = r() * W, w = 3 + r() * 16, l = H * (.25 + r() * .75), g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, r() < .7 ? '#3b3d3566' : '#d9d7c955'); g.addColorStop(1, '#3b3d3500'); c.fillStyle = g; c.fillRect(x, 0, w, l) }
  c.strokeStyle = '#5d5e55b0'; c.lineWidth = 1.6; c.beginPath(); for (let x = 0; x <= W; x += U) { c.moveTo(x, 0); c.lineTo(x, H) } for (let y = 0; y <= H; y += U) { c.moveTo(0, y); c.lineTo(W, y) }
  for (let j = 0; j < H / U; j++) for (let i = 0; i < W / U; i++) { const x = i * U, y = j * U, q = r(); if (q < .4) { const f = .25 + r() * .5; c.moveTo(x + U * f, y); c.lineTo(x + U * (f + .12), y + U) } else if (q < .75) { const f = .3 + r() * .4; c.moveTo(x, y + U * f); c.lineTo(x + U, y + U * (f - .1)) } } c.stroke()
  c.fillStyle = '#2b2c28'; for (const [x, y] of [[96, 224], [352, 224], [608, 224], [224, 96], [480, 96], [736, 96]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill() }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 12; return made = new THREE.MeshStandardMaterial({ map, roughness: .95 })
}
/** 벽 앞면 조각들: 아래 두 점, 위 두 점, 벽을 따라 잰 거리 */
export function formwork(faces: { a: [number, number]; c: [number, number]; low: [number, number]; high: [number, number]; m: number }[]) {
  const at: number[] = [], uv: number[] = []
  for (const { a, c, low, high, m } of faces) { const d = Math.hypot(c[0] - a[0], c[1] - a[1]), p = [[a, low[0], m], [c, low[1], m + d], [c, high[1], m + d], [a, high[0], m]] as const; for (const i of [0, 1, 2, 0, 2, 3]) { const [q, y, t] = p[i]; at.push(q[0], y, q[1]); uv.push(t / 7.2, 1 - ((i < 2 ? high[i] : high[3 - i]) - y) / 4.8) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return new THREE.Mesh(g, look())
}
