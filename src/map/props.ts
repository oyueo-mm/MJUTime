import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder } from './builder'
import type { CampusId, Point } from './campus'
import { edgeDistance, inRing, middle, type Ground, type MapData } from './geo'
import { plate } from './plate'
import { shift, type Street } from './street'

type Hit = (x: number, z: number) => boolean
/** 같은 모양을 여러 곳에 놓는다 */
function scatter(parts: [THREE.BufferGeometry, string][], spots: { x: number; y: number; z: number; yaw?: number; s?: number }[], rough = .7) {
  const tone = new THREE.Color(), geometry = mergeGeometries(parts.map(([g, color]) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute('uv'); const n = flat.getAttribute('position').count, values = new Float32Array(n * 3); tone.set(color); for (let i = 0; i < n; i++) values.set([tone.r, tone.g, tone.b], i * 3); flat.setAttribute('color', new THREE.BufferAttribute(values, 3)); return flat }))
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }), spots.length), matrix = new THREE.Matrix4(), size = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  spots.forEach((p, i) => mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(p.x, p.y, p.z), turn.setFromAxisAngle(up, p.yaw ?? 0), size.setScalar(p.s ?? 1)))); mesh.castShadow = mesh.receiveShadow = true; return mesh
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r: number, h: number, x = 0, y = 0, z = 0, r2 = r, n = 8) => new THREE.CylinderGeometry(r, r2, h, n).translate(x, y + h / 2, z)

/** 신호등, 정류장, 울타리, 의자, 정문처럼 길가에 서 있는 것. 신호등·정류장 자리는 OpenStreetMap, 나머지는 거리뷰를 보고 어림. */
export function furnish(campus: CampusId, data: MapData, street: Street, ground: Ground, busy: Hit) {
  const out: THREE.Object3D[] = [], b = new Builder(), at = (x: number, z: number) => ground.at(x, z), free = (x: number, z: number) => !busy(x, z)
  // 차 신호등: 길 오른쪽 기둥에서 팔이 뻗는다. 보행 신호등은 횡단보도 양끝.
  const bulb = (x: number, y: number, z: number, yaw: number, colors: string[], on: number, tall: boolean) => { const c = Math.cos(yaw), s = Math.sin(yaw); b.box(tall ? .36 : 1.25, tall ? .8 : .42, .3, x, y, z, '#1f2326', yaw); colors.forEach((color, i) => { const o = (i - (colors.length - 1) / 2) * .38; const g = new THREE.CylinderGeometry(.14, .14, .06, 14).rotateX(Math.PI / 2).rotateY(yaw).translate(x + (tall ? 0 : o * c) + s * .17, y + (tall ? -o : 0), z - (tall ? 0 : o * s) + c * .17); b.add(g, i === on ? color : '#3a3532') }) }
  const lit = (color: string, x: number, y: number, z: number) => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false })); mesh.position.set(x, y, z); return mesh }; void lit
  for (const c of street.crossings) if (c.signal) {
    const v: Point = [-c.u[1], c.u[0]]
    for (const s of [-1, 1]) {
      const x = c.x + v[0] * s * (c.w / 2 + 1.3) + c.u[0] * 2.6, z = c.z + v[1] * s * (c.w / 2 + 1.3) + c.u[1] * 2.6, y = at(x, z), yaw = Math.atan2(-v[0] * s, -v[1] * s)
      b.add(rod(.07, 3.1, x, y, z), '#b9bec0'); bulb(x + Math.sin(yaw) * .2, y + 2.65, z + Math.cos(yaw) * .2, yaw, ['#e0402f', '#2fc46b'], 1, true)
      const px = c.x + v[0] * s * (c.w / 2 + 1.1) + c.u[0] * s * 5.4, pz = c.z + v[1] * s * (c.w / 2 + 1.1) + c.u[1] * s * 5.4, py = at(px, pz), face = Math.atan2(c.u[0] * s, c.u[1] * s), arm = c.w * .42
      b.add(rod(.12, 6.4, px, py, pz, .16), '#b9bec0'); b.box(.12, .12, arm, px - v[0] * s * arm / 2, py + 6.1, pz - v[1] * s * arm / 2, '#b9bec0', Math.atan2(v[0], v[1])); bulb(px - v[0] * s * arm, py + 5.85, pz - v[1] * s * arm, face, ['#e0402f', '#e8b53a', '#2fc46b'], 0, false)
    }
  }
  // 정류장
  for (const s of street.stops) {
    if (!free(s.x, s.z)) continue; const y = at(s.x, s.z), c = Math.cos(s.yaw), n = Math.sin(s.yaw), put = (a: number, d: number): Point => [s.x + c * a + n * d, s.z - n * a + c * d]
    const [px, pz] = put(2.6, 0); b.add(rod(.06, 3, px, y, pz), '#6c7478'); b.box(.75, .75, .07, px, y + 2.7, pz, '#1d5fd1', s.yaw)
    for (const a of [-1.9, 1.9]) { const [x, z] = put(a, -.9); b.box(.1, 2.5, .1, x, y + 1.25, z, '#4a5257', s.yaw) } { const [x, z] = put(0, -.5); b.box(4.4, .12, 1.7, x, y + 2.55, z, '#4a5257', s.yaw) } { const [x, z] = put(0, -1); b.box(4, 1.7, .05, x, y + 1.35, z, '#8cc0c4', s.yaw) } { const [x, z] = put(0, -.6); b.box(2.6, .1, .45, x, y + .48, z, '#a87950', s.yaw) }
  }
  // 거북골로 가운데 울타리: 검정·노랑 기둥
  for (let i = 1; i < street.fence.length; i++) { const p = street.fence[i - 1], q = street.fence[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.floor(d / 2); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n, y = at(x, z); b.add(rod(.07, .85, x, y, z), '#2a2c2e'); for (const h of [.35, .62]) b.add(rod(.075, .12, x, y + h, z), '#e3b52f'); if (k < n) for (const h of [.4, .72]) b.box(d / n, .05, .05, x + (q[0] - p[0]) / n / 2, at(x, z) + h, z + (q[1] - p[1]) / n / 2, '#33373a', a) } }
  // 긴 의자
  const seats: { x: number; y: number; z: number; yaw: number }[] = [], sit = (x: number, z: number, yaw: number) => { if (free(x, z)) seats.push({ x, y: at(x, z), z, yaw }) }
  if (campus === 'nature') { for (const [x, z, a] of [[112, -30, .55], [118, -22, .55], [104, -26, .55], [150, -160, 2.6], [158, -164, 2.6], [170, -148, -.5], [96, 44, 1], [60, -36, .55], [38, -16, .55], [72, -118, 2.2], [108, -148, 1], [100, -130, 1], [226, 44, .5]]) sit(x, z, a) } else for (const [x, z, a] of [[-287, 291, 0], [-279, 291, 0], [-258, 302, .9], [-252, 312, .9], [-339, 433, 0], [-322, 433, 0], [-348, 446, .6], [-312, 425, 0], [-236, 326, 2.4]]) sit(x, z, a)
  if (seats.length) out.push(scatter([[box(1.8, .07, .5, 0, .44), '#a8754b'], [box(1.8, .4, .06, 0, .74, -.25), '#a8754b'], [box(.07, .44, .46, -.75, .22), '#454b4f'], [box(.07, .44, .46, .75, .22), '#454b4f']], seats))
  // 말뚝: 큰길 횡단보도 앞
  const posts = campus === 'human' ? street.crossings.filter(c => c.w > 8 && inRing(c.x, c.z, [[-330, 260], [-90, 260], [-90, 470], [-330, 470]])).flatMap(c => { const v: Point = [-c.u[1], c.u[0]]; return [-1, 1].flatMap(s => [-1.5, 0, 1.5].map(k => { const x = c.x + v[0] * s * (c.w / 2 + 1.5) + c.u[0] * k, z = c.z + v[1] * s * (c.w / 2 + 1.5) + c.u[1] * k; return { x, y: at(x, z), z } })) }) : []
  if (posts.length) out.push(scatter([[rod(.09, .8), '#c9ccca'], [rod(.095, .1, 0, .6), '#e3b52f']], posts))
  if (campus === 'nature') gate(b, at, out); else humanGate(b, at, out)
  if (campus === 'nature') { stands(b, at); stage(b, at); hanok(b, at) }
  const meshes = b.finish(); meshes.forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true }); void data; return [...out, ...meshes]
}
type At = (x: number, z: number) => number
/** 자연캠퍼스 정문: 회색 기둥과 둥근 초소, 파란 안내판 */
function gate(b: Builder, at: At, out: THREE.Object3D[]) {
  const x = 57, z = -361, y = at(x, z); b.box(1.6, 9, 2.6, x, y + 4.5, z, '#9fa4a5'); const sign = plate('명지대학교', 1.2, '#ffffff'); sign.position.set(x, y + 4.6, z - 1.34); sign.rotation.set(0, Math.PI, -Math.PI / 2, 'YXZ'); out.push(sign)
  const n = plate('MYONG JI UNIVERSITY', .7, '#ffffff'); n.position.set(x + .82, y + 4.6, z); n.rotation.set(0, Math.PI / 2, -Math.PI / 2, 'YXZ'); out.push(n)
  const bx = 84.5, bz = -287, by = at(bx, bz); b.add(new THREE.CylinderGeometry(1.7, 1.7, 2.7, 18).translate(bx, by + 1.35, bz), '#5f868c'); b.add(new THREE.CylinderGeometry(1.75, 1.75, .9, 18).translate(bx, by + .45, bz), '#d9dbd8'); b.add(new THREE.CylinderGeometry(2.4, 2.2, .35, 18).translate(bx, by + 2.9, bz), '#eceeec')
  for (const [px, pz, a] of [[72, -318, .1], [112, -186, .6], [71, -186, 1]]) { const py = at(px, pz); b.box(1.3, 3, .3, px, py + 1.5, pz, '#2b6ba8', a); b.box(1.3, .5, .32, px, py + 2.8, pz, '#1c4b80', a) }
}
/** 인문캠퍼스 정문: 광장 아래 주차장 입구와 돌담, 이름 기둥 */
function humanGate(b: Builder, at: At, out: THREE.Object3D[]) {
  const x = -213, z = 330, y = at(x, z), sign = plate('명지대학교', 1.1, '#ffffff'); b.box(1.4, 6.6, 1.4, x, y + 3.3, z, '#8d9296', .7); sign.position.set(x + Math.sin(.7) * .73, y + 3.6, z + Math.cos(.7) * .73); sign.rotation.set(0, .7, -Math.PI / 2, 'YXZ'); out.push(sign)
  const px = -240, pz = 331, py = at(px + 5, pz); b.box(.6, 3, 7, px, py + 1.5, pz - 4, '#c9c6bc'); b.box(.6, 3, .6, px, py + 1.5, pz + 4, '#c9c6bc'); b.box(1.2, .9, 9.4, px, py + 3.3, pz, '#dedbd1'); b.box(.3, 2.8, 7.6, px - .3, py + 1.4, pz, '#23282b')
  for (const [bx, bz] of [[-224, 318], [-219, 322]]) { const h = at(bx, bz); b.box(1.7, 2.5, 1.7, bx, h + 1.25, bz, '#dfe3e2', .7); b.box(1.75, 1, 1.75, bx, h + 1.5, bz, '#5f868c', .7); b.box(2.2, .2, 2.2, bx, h + 2.6, bz, '#f1f3f1', .7) }
}
/** 운동장 서쪽 관중석. 단 수는 항공사진을 보고 어림. */
function stands(b: Builder, at: At) {
  const a: Point = [277, -246], c: Point = [346, -141], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], out: Point = [-u[1], u[0]], angle = -Math.atan2(u[1], u[0]), y = at(333, -215), parts = 9
  for (let row = 0; row < 9; row++) for (let part = 0; part < parts; part++) {
    const along = d * (part + .5) / parts, away = 1 + row * 1, x = a[0] + u[0] * along + out[0] * away, z = a[1] + u[1] * along + out[1] * away, h = .5 + row * .5, mid = part === 4
    b.box(d / parts - 1.2, h + 2, 1.02, x, y + h / 2 - 1, z, '#cfccc2', angle); if (!mid) b.box(d / parts - 1.6, .3, .4, x, y + h + .15, z, [0, 1, 7, 8].includes(part) ? '#4c79b3' : '#4f9166', angle)
  }
  const x = a[0] + u[0] * d / 2 + out[0] * 6, z = a[1] + u[1] * d / 2 + out[1] * 6; b.box(d / parts, 4.4, 8, x, y + 5, z, '#ded9cc', angle); b.box(d / parts + 1.4, .4, 10, x, y + 7.4, z, '#3f74b5', angle); b.box(d / parts - 1, 1.6, 8.1, x, y + 5.7, z, '#5f868c', angle)
}
/** 야외 무대: 흰 막 지붕과 반원 객석 */
function stage(b: Builder, at: At) {
  const x = -186, z = 240, y = at(x, z); b.add(new THREE.CylinderGeometry(9, 9.4, 1.1, 28).translate(x, y + .4, z), '#c8c3b6'); for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(4.6, 4.2, 4, 1, true).scale(1.5, 1, .55).translate(x + 1.5, y + 6.4, z - 6 + i * 4); b.add(g, i % 2 ? '#eceeed' : '#fafbfa'); b.add(rod(.12, 5.4, x + 7, y, z - 6 + i * 4), '#8d9599') }
  for (let r = 0; r < 6; r++) b.add(new THREE.TorusGeometry(15 + r * 2.6, .32, 4, 40, Math.PI * .8).rotateX(-Math.PI / 2).rotateY(Math.PI * .6).translate(x - 2, at(x - 15 - r * 2.6, z) + .3, z), '#bdb7a9')
}
/** 디자인조형센터 아래 정자 */
function hanok(b: Builder, at: At) {
  const x = -92, z = 118, y = at(x, z); for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) b.add(rod(.16, 2.7, x + dx, y + .4, z + dz), '#7a4a35'); b.box(5.4, .5, 5.4, x, y + .25, z, '#b7b1a3'); b.box(5.2, .3, 5.2, x, y + 3.15, z, '#7a4a35'); b.add(new THREE.ConeGeometry(5, 2, 4).rotateY(Math.PI / 4).translate(x, y + 4.3, z), '#474d52')
}

/** 캠퍼스 안 길가의 가로등. 위치는 장식. */
export function lampSpots(data: MapData, street: Street, busy: Hit) {
  const spots: Point[] = []
  for (const l of street.lanes) { if (!l.campus && !l.side || l.k === 'path' || l.k === 'track') continue
    for (const p of walkAlong(shift(l.p, l.w / 2 + (l.side ? l.side * .8 : 1)), 26, 12)) if ((l.side || inRing(...p, data.site)) && !busy(...p) && !spots.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 19)) spots.push(p) }
  return spots
}
export function walkAlong(line: Point[], gap: number, first = 0): Point[] {
  const out: Point[] = []; let left = first; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], d = Math.hypot(bx - ax, bz - az); for (; left < d; left += gap) out.push([ax + (bx - ax) * left / d, az + (bz - az) * left / d]); left -= d } return out
}
export function lampMeshes(spots: Point[], ground: Ground) {
  const bulbs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.26, .2, .22, 10).translate(0, 4.5, 0), new THREE.MeshBasicMaterial({ color: '#dfe3e4' }), spots.length), matrix = new THREE.Matrix4(), poles = scatter([[rod(.05, 4.4, 0, 0, 0, .08), '#474e53'], [rod(.34, .08, 0, 4.62), '#474e53'], [rod(.14, .5), '#3c4246']], spots.map(([x, z]) => ({ x, y: ground.at(x, z), z })))
  spots.forEach(([x, z], i) => bulbs.setMatrixAt(i, matrix.makeTranslation(x, ground.at(x, z), z))); return { bulbs, poles }
}
/** 주차장에 세운 차. 장식. */
export function parkCars(campus: CampusId, data: MapData, ground: Ground, busy: Hit) {
  const spots: { x: number; y: number; z: number; yaw: number }[] = []; let seed = 31; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }, add = (x: number, z: number, yaw: number) => { if (!busy(x, z)) spots.push({ x, y: ground.at(x, z), z, yaw }) }
  for (const a of data.areas) if (a.k === 'parking') {
    let best = 0, angle = 0; a.p.forEach((p, i) => { const q = a.p[(i + 1) % a.p.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; angle = Math.atan2(q[1] - p[1], q[0] - p[0]) } })
    const c = Math.cos(angle), s = Math.sin(angle), us = a.p.map(p => p[0] * c + p[1] * s), vs = a.p.map(p => -p[0] * s + p[1] * c), mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2, w = Math.max(...us) - Math.min(...us), h = Math.max(...vs) - Math.min(...vs)
    for (let z = -h / 2; z < h / 2; z += 16) for (const row of [z + 2.5, z + 13.5]) for (let x = -w / 2 + 1.25; x < w / 2; x += 2.5) { const u = mu + x, v = mv + row, px = u * c - v * s, pz = u * s + v * c; if (random() < .55 && inRing(px, pz, a.p) && edgeDistance(px, pz, a.p) > 1.6) add(px, pz, -angle + (random() < .3 ? Math.PI : 0)) }
  }
  // 길가에 세운 차
  if (campus === 'nature') for (const [ax, az, bx, bz, n] of [[166, -83, 175, -70, 5], [186, -42, 196, -28, 3], [280, -178, 296, -152, 6], [289, -146, 304, -124, 9], [62, 0, 84, -14, 8], [90, 6, 116, -8, 10]]) for (let i = 0; i < n; i++) if (random() < .8) add(ax + (bx - ax) * i / n, az + (bz - az) * i / n, -Math.atan2(bz - az, bx - ax) + (n > 7 ? 0 : Math.PI / 2))
  if (!spots.length) return []
  const side = new THREE.Shape(); side.moveTo(-2.15, .32); side.lineTo(2.15, .32); side.lineTo(2.2, .72); side.quadraticCurveTo(2.1, .92, 1.25, .98); side.lineTo(.55, 1.42); side.quadraticCurveTo(-.3, 1.52, -1.25, 1.4); side.lineTo(-1.95, 1); side.lineTo(-2.2, .9); side.closePath()
  const body = new THREE.ExtrudeGeometry(side, { depth: 1.66, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, -.83).rotateY(Math.PI / 2), matrix = new THREE.Matrix4(), color = new THREE.Color(), paints = ['#f1f2f2', '#e6e8e9', '#25282c', '#7f868b', '#c3c8cb', '#2f3e58', '#7d2a28', '#17191c', '#f4f4f2']
  const shell = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: .25, metalness: .35 }), spots.length); spots.forEach((p, i) => { shell.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)); shell.setColorAt(i, color.set(paints[Math.floor(random() * paints.length)])) }); shell.castShadow = true
  const wheel = (x: number, z: number) => new THREE.CylinderGeometry(.33, .33, .22, 12).rotateZ(Math.PI / 2).translate(x, .33, z) as THREE.BufferGeometry
  const trim = scatter([[box(1.86, .3, 1.25, 0, 1.2, .1), '#1d2529'], [box(1.5, .34, 2.55, 0, 1.2, .1), '#232c31'], [box(1.4, .13, .05, 0, .72, -2.25), '#f6f3e4'], [box(1.4, .13, .05, 0, .76, 2.25), '#a3211d'], ...[[-.82, -1.35], [.82, -1.35], [-.82, 1.35], [.82, 1.35]].map(([x, z]): [THREE.BufferGeometry, string] => [wheel(x, z), '#1a1b1d'])], spots, .3)
  void middle; return [shell, trim]
}
