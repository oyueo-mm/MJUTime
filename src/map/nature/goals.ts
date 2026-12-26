import * as THREE from 'three'
import type { Point } from '../campus'
import type { Kit } from '../yards'
import { nearby } from './near'

/** 놓인 것의 잔손질을 가까이서만 그리는 조립기 */
export function close(k: Kit, at: Point, reach = 300) { const group = new THREE.Group(); k.out.push(group); return nearby(group, at, k.y(...at), reach) }

/** 골대 하나: 골문 가운데, 그물이 뻗는 쪽(단위 길이), 너비, 높이, 깊이 */
export type Goal = { at: Point; back: Point; w: number; h: number; deep: number }
/** 뒤 받침과 그물이 있는 흰 골대. 그물은 여러 골대를 한 덩어리로 그린다 */
export function goals(k: Kit, b: Kit['b'], list: Goal[], tone = '#f2f3f1') {
  const v: number[] = [], r = .055
  for (const { at, back: [bx, bz], w, h, deep } of list) {
    const y = k.y(...at), yaw = -Math.atan2(bx, -bz), p = (s: number, d: number, up: number): [number, number, number] => [at[0] - bz * s * w / 2 + bx * d, y + up, at[1] + bx * s * w / 2 + bz * d], top = deep * .42
    const rod = (a: number[], c: number[], t = r) => { const from = new THREE.Vector3(...a), d = new THREE.Vector3(...c).sub(from), l = d.length(); b.add(new THREE.CylinderGeometry(t, t, l, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), tone) }
    for (const s of [-1, 1]) { rod(p(s, 0, 0), p(s, 0, h)); rod(p(s, 0, h), p(s, top, h), .03); rod(p(s, top, h), p(s, deep, .04), .03); rod(p(s, 0, .04), p(s, deep, .04), .03); const [x, , z] = p(s, 0, 0); k.solid(x, z, .2, .2, 0, y + h, y - 1) }
    rod(p(-1, 0, h), p(1, 0, h)); rod(p(-1, deep, .04), p(1, deep, .04), .03)
    { const [x, , z] = p(0, deep, 0); k.solid(x, z, w, .12, yaw, y + .8, y - 1) }
    const quad = (...q: number[][]) => { for (const i of [0, 1, 2, 0, 2, 3]) v.push(...q[i]) }
    quad(p(-1, top, h), p(1, top, h), p(1, deep, 0), p(-1, deep, 0)); quad(p(-1, 0, h), p(1, 0, h), p(1, top, h), p(-1, top, h)); for (const s of [-1, 1]) quad(p(s, 0, h), p(s, top, h), p(s, deep, 0), p(s, 0, 0))
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals()
  k.out.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f4f5f2', transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, roughness: 1 })))
}
/** 경기장 조명탑: 굵은 회색 기둥 위에 받침과 두 줄 투광등. 2025년 거리뷰 */
export function tower(k: Kit, x: number, z: number, yaw: number, h = 12, wide = 2.6) {
  const y = k.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw), grey = '#9aa0a2', n = wide > 3 ? 4 : 3
  k.b.add(new THREE.CylinderGeometry(.1, .19, h, 8).translate(x, y + h / 2, z), grey); k.b.box(wide, .07, .9, x, y + h - 1.5, z, '#7f8688', yaw)
  for (const up of [-1.05, -.2]) { k.b.box(wide, .07, .07, x, y + h + up, z, grey, yaw); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * (wide - .5); k.b.box(.5, .46, .5, x + a * c, y + h + up, z - a * s, '#e4e8e8', yaw) } }
  k.solid(x, z, .4, .4, 0, y + 6, y - 1)
}
