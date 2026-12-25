import { SOFT } from './ink'
import * as THREE from 'three'
import type { Builder } from './builder'
import type { Point } from './campus'

/** MCC 큰 계단 옆 비탈에 누운 둥근 학교 엠블럼. 그림과 비율은 겨울 산책 영상에서 읽었고, 지름 3m와 자리는 2026년 거리뷰(39m 거리)에서 잰 어림(0.5~1m) */
const GOLD = '#c9ab58', NAVY = '#4d4c5c', RIM = '#b48f3f'
/** 잎 자리. 가운데가 0, 바깥 테 안쪽이 1 */
const LEAVES: Point[] = [[-.13, .57], [.03, .57], [.17, .5], [.29, .41], [.45, .28], [-.24, .45], [-.03, .39], [-.15, .31], [.13, .31], [-.38, .31], [.32, .21], [.17, .15], [.5, .11], [-.46, .16], [-.27, .14], [-.11, .11], [.5, -.05], [-.46, -.02], [.36, -.14], [.21, -.19], [-.38, -.16], [-.23, -.21]]
function drawing() {
  const n = 1024, c = document.createElement('canvas'), p = c.getContext('2d', SOFT)!, R = n / 2 * .94, x = (u: number) => n / 2 + u * R, y = (v: number) => n / 2 - v * R; c.width = c.height = n
  p.fillStyle = NAVY; p.fillRect(0, 0, n, n); p.shadowColor = 'rgba(18,16,26,.75)'; p.shadowBlur = 5; p.shadowOffsetX = 6; p.shadowOffsetY = 7; p.fillStyle = GOLD; p.textAlign = 'center'; p.textBaseline = 'middle'
  for (const [u, v] of LEAVES) { const a = Math.atan2(v + .02, u), l = .108 * R, w = .058 * R; p.save(); p.translate(x(u), y(v)); p.rotate(-a); p.beginPath(); p.moveTo(-l, 0); p.bezierCurveTo(-l * .5, -w * 1.35, l * .45, -w * 1.35, l, 0); p.bezierCurveTo(l * .45, w * 1.35, -l * .5, w * 1.35, -l, 0); p.fill(); p.restore() }
  // 줄기와 두 갈래 가지. 밑동은 넓게 퍼진다
  p.beginPath(); ([[-.075, -.53], [-.045, -.45], [-.035, -.09], [-.3, .02], [-.3, .045], [-.03, .0], [-.012, .25], [.012, .25], [.03, .0], [.3, .045], [.3, .02], [.035, -.09], [.045, -.45], [.075, -.53]] as Point[]).forEach(([u, v], i) => i ? p.lineTo(x(u), y(v)) : p.moveTo(x(u), y(v))); p.fill()
  const arc = (text: string, from: number, to: number, size: number, flip: boolean) => [...text].forEach((ch, i) => { const a = (from + (to - from) * i / (text.length - 1)) * Math.PI / 180, r = .82; p.save(); p.translate(x(Math.cos(a) * r), y(Math.sin(a) * r)); p.rotate(flip ? -a - Math.PI / 2 : Math.PI / 2 - a); p.font = `800 ${size * R}px Arial,"Malgun Gothic",sans-serif`; p.fillText(ch, 0, 0); p.restore() })
  arc('MYONGJI UNIVERSITY', 180, 0, .135, false); arc('명지대학교', 224, 316, .17, true)
  for (const a of [202, 338]) { const t = a * Math.PI / 180; p.beginPath(); p.arc(x(Math.cos(t) * .84), y(Math.sin(t) * .84), .028 * R, 0, 7); p.fill() }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; return map
}
/** 동쪽으로 오르는 비탈(기울기 tilt) 위에 눕힌다. 그림의 위쪽이 비탈 위쪽 */
export function emblem(b: Builder, x: number, y: number, z: number, tilt: number, r = 1.05): THREE.Mesh {
  const c = Math.cos(tilt), s = Math.sin(tilt), lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(c, s, 0), new THREE.Vector3(-s, c, 0)).setPosition(x, y, z)
  const ring = new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false); ring.holes.push(new THREE.Path().absarc(0, 0, r * .94, 0, Math.PI * 2, true))
  const side = new THREE.ExtrudeGeometry(ring, { depth: .17, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -.05), face = new THREE.CircleGeometry(r * .945, 64).translate(0, 0, .085); { const uv = face.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + (uv.getX(i) - .5) * .945, .5 + (uv.getY(i) - .5) * .945) }
  b.add(side.applyMatrix4(lay), RIM)
  const mesh = new THREE.Mesh(face.applyMatrix4(lay), new THREE.MeshStandardMaterial({ map: drawing(), roughness: .5, metalness: .1 })); mesh.receiveShadow = true; return mesh
}
