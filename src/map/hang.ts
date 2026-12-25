import { SOFT } from './ink'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Builder } from './builder'
import type { Point } from './campus'
import { ART, Pen, type Art, type ArtName } from './prints'

/** 현수막 천. 네 귀를 끈으로 당겨 가운데가 조금 처지고 결이 진다. 뒤에서 보면 글이 비친다(실물도 그렇다).
 *  한 캠퍼스의 천은 모두 한 덩이, 인쇄는 그림 한 장(`printed`)에 모은다. 도안은 `prints.ts` */
export type Spot3 = [number, number, number]
export interface Cloth { art: ArtName; shape: THREE.BufferGeometry }
export interface Hang {
  /** 가운데가 처지는 깊이와 앞으로 배가 부르는 깊이 */ sag?: number; bow?: number
  /** 왼쪽·오른쪽 끈을 묶는 기둥 자리와 굵기. 없으면 천 바로 옆 난간에 짧게 묶는다. false면 끈이 없다 */ to?: [Point | null, Point | null] | false; wrap?: number
  /** 짧은 끈이 뒤로 가는 거리(천에서 난간까지) */ back?: number
}
const CORD = '#dcd9cd'

/** a는 앞에서 보아 왼쪽 위 귀, c는 오른쪽 위 귀, h는 천 높이 */
export function hang(b: Builder, art: ArtName, a: Spot3, c: Spot3, h: number, o: Hang = {}): Cloth {
  const dx = c[0] - a[0], dz = c[2] - a[2], w = Math.hypot(dx, dz), u: Point = [dx / w, dz / w], n: Point = [-u[1], u[0]], sag = o.sag ?? w * .012, bow = o.bow ?? .035, seed = a[0] * 1.7 + a[2] * 2.3 + a[1], cols = Math.max(4, Math.min(30, Math.round(w / .22))), rows = h > 2 ? 8 : 4
  const g = new THREE.PlaneGeometry(1, 1, cols, rows), at = g.getAttribute('position'), full = o.to !== false
  for (let i = 0; i < at.count; i++) {
    const s = at.getX(i) + .5, v = .5 - at.getY(i), arch = 4 * s * (1 - s), side = Math.min(s, 1 - s) * w
    // 귀에서 가운데로 퍼지는 당김 주름, 아래로 갈수록 커지는 결. 네 귀는 제자리
    const pull = Math.sin((side * 5.2 - Math.abs(v - .5) * h * 7) + seed) * .017 * Math.exp(-side * 1.1), wave = Math.sin(s * w * 3.3 + v * h * 1.6 + seed) * .02 * (.3 + v), out = full ? (bow * (.55 + .45 * v) + wave) * Math.min(1, arch * 1.6) + pull * (side > .01 ? 1 : 0) : bow * arch * .5 + wave * .5 * arch
    const drop = v * h + (full ? sag * arch * (1 + .18 * v) : 0), tuck = full ? Math.sin(v * Math.PI) * .018 * w ** .5 * (s < .5 ? 1 : -1) * Math.exp(-side * 6) : 0
    at.setXYZ(i, a[0] + dx * s + u[0] * tuck + n[0] * out, a[1] + (c[1] - a[1]) * s - drop, a[2] + dz * s + u[1] * tuck + n[1] * out)
  }
  g.computeVertexNormals(); const shape = g.toNonIndexed(); g.dispose()
  if (o.to !== false) for (const right of [0, 1]) {
    const e = right ? c : a, way = right ? 1 : -1, pole = o.to?.[right], back = o.back ?? .05
    for (const low of [0, 1]) {
      const from: Spot3 = [e[0] - u[0] * way * .03, e[1] - (low ? h - .03 : .03), e[2] - u[1] * way * .03], far = pole ? Math.hypot(pole[0] - from[0], pole[1] - from[2]) : 0
      const to: Spot3 = pole ? [pole[0], from[1] + (low ? .1 : .16) * far + (low ? -.02 : .02), pole[1]] : [from[0] + u[0] * way * .2 - n[0] * back, from[1] + (low ? .02 : .05), from[2] + u[1] * way * .2 - n[1] * back]
      cord(b, from, to); if (pole) b.add(new THREE.CylinderGeometry(o.wrap ?? .075, o.wrap ?? .075, .035, 8, 1, true).translate(to[0], to[1], to[2]), CORD); else b.add(new THREE.OctahedronGeometry(.022).translate(...to), CORD)
    }
  }
  return { art, shape }
}
function cord(b: Builder, p: Spot3, q: Spot3) {
  const from = new THREE.Vector3(...p), way = new THREE.Vector3(...q).sub(from), long = way.length(); if (long < .02) return
  b.add(new THREE.CylinderGeometry(.007, .007, long, 3, 1, true).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize())).translate(...p), CORD)
}
/** 동그란 판(틀 꼭대기 학교 표) */
export const badge = (art: ArtName, x: number, y: number, z: number, r: number, yaw: number): Cloth => ({ art, shape: new THREE.CircleGeometry(r, 24).toNonIndexed().rotateY(yaw).translate(x, y, z) })

const WIDE = 2048, GAP = 4, FINE = 2
/** 천 한 장의 인쇄: 도안, 접어 박은 단과 바느질, 고리, 옅은 결 */
function print(c: CanvasRenderingContext2D, art: Art, x: number, y: number, fine: number) {
  const { w, h } = art; c.save(); c.beginPath(); c.rect(x - 1.5, y - 1.5, w * fine + 3, h * fine + 3); c.clip(); c.translate(x, y); c.scale(fine, fine); art.draw(new Pen(c), w, h)
  if (!art.plain) {
    for (let i = 0; i * 74 < w + h; i++) { const X = i * 74 + i * 29 % 31, g = c.createLinearGradient(X - 17, 0, X + 17, 9); g.addColorStop(0, 'rgba(30,34,48,0)'); g.addColorStop(.42, 'rgba(30,34,48,.075)'); g.addColorStop(.58, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-2, -2, w + 4, h + 4) }
    c.fillStyle = 'rgba(20,22,30,.10)'; c.fillRect(0, 0, w, 2.6); c.fillRect(0, h - 2.6, w, 2.6); c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h)
    c.strokeStyle = 'rgba(20,22,30,.3)'; c.lineWidth = .45; c.setLineDash([1.6, 1]); c.strokeRect(3, 2.6, w - 6, h - 5.2); c.setLineDash([])
    for (const X of [4.4, w - 4.4]) for (const Y of [4.4, h - 4.4]) { c.fillStyle = '#c3c6c8'; c.beginPath(); c.arc(X, Y, 2.1, 0, 7); c.fill(); c.fillStyle = '#3c3f43'; c.beginPath(); c.arc(X, Y, 1, 0, 7); c.fill() }
  }
  c.restore()
}
/** 쓴 도안만 그림 한 장에 채워 넣고, 천을 모두 한 덩이로 */
export function printed(cloths: Cloth[]): THREE.Mesh[] {
  if (!cloths.length) return []
  const names = [...new Set(cloths.map(one => one.art))], size = (art: Art) => { const f = art.fine ?? FINE; return [Math.ceil(art.w * f) + GAP * 2, Math.ceil(art.h * f) + GAP * 2] }, wide = Math.min(WIDE, Math.max(...names.map(n => size(ART[n])[0]), names.length > 1 ? WIDE : 0))
  const rows: { y: number; h: number; x: number }[] = [], cells = new Map<ArtName, [number, number, number, number]>(); let high = 0
  for (const name of names.sort((p, q) => size(ART[q])[1] - size(ART[p])[1] || size(ART[q])[0] - size(ART[p])[0])) { const art = ART[name], [w, h] = size(art); let row = rows.find(r => r.h >= h && r.x + w <= wide); if (!row) { rows.push(row = { y: high, h, x: 0 }); high += h } cells.set(name, [row.x + GAP, row.y + GAP, art.w * (art.fine ?? FINE), art.h * (art.fine ?? FINE)]); row.x += w }
  const canvas = document.createElement('canvas'); canvas.width = wide; canvas.height = high; const c = canvas.getContext('2d', SOFT)!; for (const [name, [x, y]] of cells) print(c, ART[name], x, y, ART[name].fine ?? FINE)
  for (const { art, shape } of cloths) { const [x, y, w, h] = cells.get(art)!, uv = shape.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / wide, 1 - (y + (1 - uv.getY(i)) * h) / high) }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16
  const mesh = new THREE.Mesh(mergeGeometries(cloths.map(one => one.shape)), new THREE.MeshStandardMaterial({ map, roughness: .86, side: THREE.DoubleSide })); cloths.forEach(one => one.shape.dispose()); mesh.name = 'cloths'; return [mesh]
}
