import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../campus'
import type { Kit } from '../yards'
import { boxed } from './topiary'

/** 정문 '명지대학교' 글자 조형물. 2026년 봄 둥근 경비실을 헐고 세웠다(학교 소식 2026-03-18, 캠퍼스 안내 영상).
 *  글자 크기·간격·자리는 영상 한 장면에서 풀어 낸 어림(±2m). '학교' 두 글자와 밤 불빛 색은 어림 */
const HIGH = 1.25, DEEP = .24, LIFT = .42, PITCH = 1.36
/** 글자 획: 왼쪽 아래가 0, m. 가운데를 기준으로 놓는다 */
type Stroke = Point[] | { ring: [number, number, number, number, number] }
const bar = (x0: number, y0: number, x1: number, y1: number): Stroke => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const LETTERS: Stroke[][] = [
  // 명
  [bar(0, .66, .17, 1.23), bar(.17, 1.08, .64, 1.23), bar(.17, .66, .64, .81), bar(.47, .81, .64, 1.08), bar(.64, 1.0, .8, 1.12), bar(.64, .76, .8, .88), bar(.8, .6, 1, HIGH), { ring: [.58, .29, .34, .29, .16] }],
  // 지
  [bar(.02, 1.04, .8, 1.19), [[.33, 1.04], [.49, 1.04], [.45, .82], [.33, .62], [.14, .46], [0, .56], [.18, .7], [.29, .85]], [[.43, .85], [.49, .72], [.66, .46], [.8, .55], [.62, .76], [.47, .93]], bar(.88, 0, 1.08, HIGH)],
  // 대
  [bar(0, .44, .17, 1.22), bar(.17, 1.07, .56, 1.22), bar(.17, .44, .66, .58), bar(.6, 0, .79, HIGH), bar(.79, .7, .93, .84), bar(.93, 0, 1.12, HIGH)],
  // 학
  [bar(.2, 1.13, .5, HIGH), bar(.02, .97, .68, 1.09), { ring: [.35, .74, .27, .19, .12] }, bar(.78, .48, .97, HIGH), bar(.97, .81, 1.12, .95), bar(.1, .26, .97, .4), bar(.78, 0, .97, .26)],
  // 교
  [bar(.1, 1.06, .95, 1.21), [[.76, 1.06], [.95, 1.06], [.9, .68], [.84, .5], [.66, .54], [.73, .76]], bar(.26, .15, .42, .62), bar(.6, .15, .76, .5), bar(0, 0, 1.12, .15)],
]
/** 줄의 가운데(대), 글자가 바라보는 쪽 */
const MID: Point = [56.35, -355.5], YAW = 2.734

export function gatename(k: Kit) {
  const s = Math.sin(YAW), c = Math.cos(YAW), at = (m: number, d = 0): Point => [MID[0] + c * m + s * d, MID[1] - s * m + c * d]
  const base = Math.max(...[-3, 0, 3].map(m => k.y(...at(m)))), parts: THREE.BufferGeometry[] = []
  LETTERS.forEach((letter, i) => {
    const mid = (i - 2) * PITCH, left = mid - .55
    for (const stroke of letter) {
      let shape: THREE.Shape
      if (Array.isArray(stroke)) shape = new THREE.Shape(stroke.map(([x, y]) => new THREE.Vector2(x, y)))
      else { const [x, y, w, h, t] = stroke.ring; shape = new THREE.Shape().absellipse(x, y, w, h, 0, Math.PI * 2, false, 0); shape.holes.push(new THREE.Path().absellipse(x, y, w - t, h - t, 0, Math.PI * 2, true, 0)) }
      parts.push(new THREE.ExtrudeGeometry(shape, { depth: DEEP, bevelEnabled: false, curveSegments: 20 }).translate(left, base + LIFT, -DEEP / 2))
    }
    // 가는 회색 받침대
    for (const m of [-.38, .36]) { const [x, z] = at(mid + m), y = k.y(x, z), top = base + LIFT + (i === 1 ? .7 : .5); k.b.box(.06, top - y + .1, .06, x, (top + y - .1) / 2, z, '#8b9197', YAW) }
  })
  const shape = mergeGeometries(parts); parts.forEach(g => g.dispose()); shape.rotateY(YAW).translate(MID[0], 0, MID[1])
  const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .42, metalness: .12, emissive: '#fff3dc', emissiveIntensity: 0 }))
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.lamplit = .72; k.out.push(mesh)
  k.solid(...MID, PITCH * 5, .5, YAW, base + LIFT + HIGH, base - 1); k.lights.push(at(-1.6, .8), at(1.6, .8))
  // 앞 화단의 낮은 나무, 뒤쪽 배전함
  boxed(k, [.55, 1.15].map(d => ({ line: [at(-3.1, d), at(0, d), at(3.6, d)], w: .62, h: .38 })), '#cfe08e', 1.6)
  { const [x, z] = at(3.1, -2.6); k.box(x, z, .6, 1.05, .35, '#8794a3', YAW, 0, true) }
}
