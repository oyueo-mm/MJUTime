import * as THREE from 'three'
import { Crowd } from './lighten'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder } from './builder'
import { CARS } from './nature/cars'
import type { CampusId, Point } from './campus'
import { edgeDistance, inRing, middle, type Ground, type MapData } from './geo'
import { type Crossing, shift, type Street } from './street'

type Hit = (x: number, z: number) => boolean
/** 같은 모양을 여러 곳에 놓는다 */
function scatter(parts: [THREE.BufferGeometry, string][], spots: { x: number; y: number; z: number; yaw?: number; s?: number }[], rough = .7) {
  const tone = new THREE.Color(), geometry = mergeGeometries(parts.map(([g, color]) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute('uv'); const n = flat.getAttribute('position').count, values = new Float32Array(n * 3); tone.set(color); for (let i = 0; i < n; i++) values.set([tone.r, tone.g, tone.b], i * 3); flat.setAttribute('color', new THREE.BufferAttribute(values, 3)); return flat }))
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }), spots.length), matrix = new THREE.Matrix4(), size = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  spots.forEach((p, i) => mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(p.x, p.y, p.z), turn.setFromAxisAngle(up, p.yaw ?? 0), size.setScalar(p.s ?? 1)))); mesh.castShadow = mesh.receiveShadow = true; return mesh
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r: number, h: number, x = 0, y = 0, z = 0, r2 = r, n = 8) => new THREE.CylinderGeometry(r, r2, h, n).translate(x, y + h / 2, z)

/** 횡단보도 하나에 딸린 신호등 머리 넷: 보행 신호 둘, 찻길 위 신호 둘. 불은 bus.ts가 켠다 */
export function signalHeads(c: Crossing, at: (x: number, z: number) => number) {
  const v: Point = [-c.u[1], c.u[0]]
  return [-1, 1].flatMap(s => {
    const x = c.x + v[0] * s * (c.w / 2 + 1.3) + c.u[0] * 2.6, z = c.z + v[1] * s * (c.w / 2 + 1.3) + c.u[1] * 2.6, yaw = Math.atan2(-v[0] * s, -v[1] * s)
    const px = c.x + v[0] * s * (c.w / 2 + 1.1) + c.u[0] * s * 5.4, pz = c.z + v[1] * s * (c.w / 2 + 1.1) + c.u[1] * s * 5.4, way = c.drawn ? -s : s, arm = c.w * .42
    return [{ walk: true, x: x + Math.sin(yaw) * .2, y: at(x, z) + 2.65, z: z + Math.cos(yaw) * .2, yaw, foot: [x, z] as Point, s, arm }, { walk: false, x: px - v[0] * s * arm, y: at(px, pz) + 5.85, z: pz - v[1] * s * arm, yaw: Math.atan2(c.u[0] * way, c.u[1] * way), foot: [px, pz] as Point, s, arm }]
  })
}
/** 신호등, 정류장, 울타리, 의자, 정문처럼 길가에 서 있는 것. 신호등·정류장 자리는 OpenStreetMap, 나머지는 거리뷰를 보고 어림. */
export function furnish(campus: CampusId, data: MapData, street: Street, ground: Ground, busy: Hit) {
  const out: THREE.Object3D[] = [], b = new Builder(), at = (x: number, z: number) => ground.at(x, z), free = (x: number, z: number) => !busy(x, z)
  // 차 신호등: 길 오른쪽 기둥에서 팔이 뻗는다. 보행 신호등은 횡단보도 양끝.
  const bulb = (x: number, y: number, z: number, yaw: number, colors: string[], on: number, tall: boolean) => { const c = Math.cos(yaw), s = Math.sin(yaw); b.box(tall ? .36 : 1.25, tall ? .8 : .42, .3, x, y, z, '#1f2326', yaw); colors.forEach((color, i) => { const o = (i - (colors.length - 1) / 2) * .38; const g = new THREE.CylinderGeometry(.14, .14, .06, 14).rotateX(Math.PI / 2).rotateY(yaw).translate(x + (tall ? 0 : o * c) + s * .17, y + (tall ? -o : 0), z - (tall ? 0 : o * s) + c * .17); b.add(g, i === on ? color : '#3a3532') }) }
  const lit = (color: string, x: number, y: number, z: number) => { const mesh = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false })); mesh.position.set(x, y, z); return mesh }; void lit
  for (const c of street.crossings) if (c.signal) {
    const v: Point = [-c.u[1], c.u[0]]
    for (const { walk, x, y, z, yaw, foot: [fx, fz], s, arm } of signalHeads(c, at)) {
      const base = at(fx, fz); if (walk) { b.add(rod(.07, 3.1, fx, base, fz), '#b9bec0'); bulb(x, y, z, yaw, ['#e0402f', '#2fc46b'], 1, true); continue }
      b.add(rod(.12, 6.4, fx, base, fz, .16), '#b9bec0'); b.box(.12, .12, arm, fx - v[0] * s * arm / 2, base + 6.1, fz - v[1] * s * arm / 2, '#b9bec0', Math.atan2(v[0], v[1])); bulb(x, y, z, yaw, ['#e0402f', '#e8b53a', '#2fc46b'], 0, false)
    }
  }
  // 정류장: 벽은 비치는 유리
  const panes: THREE.BufferGeometry[] = []
  for (const s of street.stops) {
    if (!free(s.x, s.z)) continue; const y = at(s.x, s.z), c = Math.cos(s.yaw), n = Math.sin(s.yaw), put = (a: number, d: number): Point => [s.x + c * a + n * d, s.z - n * a + c * d]
    const [px, pz] = put(2.6, 0); b.add(rod(.06, 3, px, y, pz), '#6c7478'); b.box(.75, .75, .07, px, y + 2.7, pz, '#1d5fd1', s.yaw)
    for (const a of [-1.9, 1.9]) { const [x, z] = put(a, -.9); b.box(.1, 2.5, .1, x, y + 1.25, z, '#4a5257', s.yaw) } { const [x, z] = put(0, -.5); b.box(4.4, .12, 1.7, x, y + 2.55, z, '#4a5257', s.yaw) } { const [x, z] = put(0, -1); panes.push(new THREE.BoxGeometry(4, 1.7, .04).rotateY(s.yaw).translate(x, y + 1.35, z)) } for (const a of [-1.9, 1.9]) { const [x, z] = put(a, -.5); panes.push(new THREE.BoxGeometry(.04, 1.7, .9).rotateY(s.yaw).translate(x, y + 1.35, z)) } { const [x, z] = put(0, -.6); b.box(2.6, .1, .45, x, y + .48, z, '#a87950', s.yaw) }
  }
  if (panes.length) out.push(new THREE.Mesh(mergeGeometries(panes), new THREE.MeshStandardMaterial({ color: '#a9cdd0', transparent: true, opacity: .32, roughness: .2, depthWrite: false })))
  // 거북골로 가운데 울타리: 검정·노랑 기둥
  for (const [p, q] of street.fence) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = -Math.atan2(q[1] - p[1], q[0] - p[0]), n = Math.max(1, Math.round(d / 2)); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n, y = at(x, z); b.add(rod(.07, .85, x, y, z), '#2a2c2e'); for (const h of [.35, .62]) b.add(rod(.075, .12, x, y + h, z), '#e3b52f'); if (k < n) for (const h of [.42, .74]) b.box(d / n, .028, .028, x + (q[0] - p[0]) / n / 2, at(x, z) + h, z + (q[1] - p[1]) / n / 2, '#6b6742', a) } }
  // 긴 의자
  const seats: { x: number; y: number; z: number; yaw: number }[] = [], sit = (x: number, z: number, yaw: number) => { if (free(x, z)) seats.push({ x, y: at(x, z), z, yaw }) }
  if (campus === 'nature') { for (const [x, z, a] of [[112, -30, .55], [118, -22, .55], [104, -26, .55], [150, -160, 2.6], [158, -164, 2.6], [170, -148, -.5], [96, 44, 1], [60, -36, .55], [38, -16, .55], [72, -118, 2.2], [108, -148, 1], [100, -130, 1], [226, 44, .5]]) sit(x, z, a) } else for (const [x, z, a] of [[-287, 291, 0], [-279, 291, 0], [-258, 302, .9], [-252, 312, .9], [-339, 433, 0], [-322, 433, 0], [-348, 446, .6], [-312, 425, 0], [-236, 326, 2.4]]) sit(x, z, a)
  if (seats.length) out.push(scatter([[box(1.8, .07, .5, 0, .44), '#a8754b'], [box(1.8, .4, .06, 0, .74, -.25), '#a8754b'], [box(.07, .44, .46, -.75, .22), '#454b4f'], [box(.07, .44, .46, .75, .22), '#454b4f']], seats))
  // 말뚝: 큰길 횡단보도 앞
  const posts = campus === 'human' ? street.crossings.filter(c => c.w > 8 && inRing(c.x, c.z, [[-330, 260], [-90, 260], [-90, 470], [-330, 470]])).flatMap(c => { const v: Point = [-c.u[1], c.u[0]]; return [-1, 1].flatMap(s => [-1.5, 0, 1.5].map(k => { const x = c.x + v[0] * s * (c.w / 2 + 1.5) + c.u[0] * k, z = c.z + v[1] * s * (c.w / 2 + 1.5) + c.u[1] * k; return { x, y: at(x, z), z } })) }) : []
  if (posts.length) out.push(scatter([[rod(.07, .85), '#3b3f43'], [rod(.072, .06, 0, .7), '#8f9598']], posts))
  const meshes = b.finish(at); meshes.forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true }); void data; return [...out, ...meshes]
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
/** 자연캠퍼스 주차장에서 거리뷰에 비어 있던 자리: 체육관 앞, 방목기념관 뒤 정원 앞줄 */
const BARE = [[257, -82, 15], [66, 98, 9.5]]
/** 주차장에 세운 차. 장식. */
export function parkCars(campus: CampusId, data: MapData, ground: Ground, busy: Hit, drawn: Hit = () => false) {
  const spots: { x: number; y: number; z: number; yaw: number }[] = []; let seed = 31; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }, add = (x: number, z: number, yaw: number) => { if (!busy(x, z) && !(campus === 'nature' && BARE.some(([a, c, r]) => Math.hypot(x - a, z - c) < r))) spots.push({ x, y: ground.at(x, z), z, yaw }) }
  for (const a of data.areas) if (a.k === 'parking') {
    let best = 0, angle = 0; a.p.forEach((p, i) => { const q = a.p[(i + 1) % a.p.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; angle = Math.atan2(q[1] - p[1], q[0] - p[0]) } })
    const c = Math.cos(angle), s = Math.sin(angle), us = a.p.map(p => p[0] * c + p[1] * s), vs = a.p.map(p => -p[0] * s + p[1] * c), mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2, w = Math.max(...us) - Math.min(...us), h = Math.max(...vs) - Math.min(...vs)
    for (let z = -h / 2; z < h / 2; z += 16) for (const row of [z + 2.5, z + 13.5]) for (let x = -w / 2 + 1.25; x < w / 2; x += 2.5) { const u = mu + x, v = mv + row, px = u * c - v * s, pz = u * s + v * c; if (random() < .55 && !drawn(px, pz) && inRing(px, pz, a.p) && edgeDistance(px, pz, a.p) > 1.6) add(px, pz, -angle + (random() < .3 ? Math.PI : 0)) }
  }
  // 길가에 세운 차
  if (campus === 'nature') for (const [ax, az, bx, bz, n, along] of CARS) for (let i = 0; i < n; i++) if (random() < .8) add(ax + (bx - ax) * i / n, az + (bz - az) * i / n, -Math.atan2(bz - az, bx - ax) + (along ? 0 : Math.PI / 2))
  if (!spots.length) return null
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), paints = ['#f1f2f2', '#e6e8e9', '#25282c', '#7f868b', '#c3c8cb', '#2f3e58', '#7d2a28', '#17191c', '#f4f4f2', '#5b6166', '#ecebe6', '#f1f2f2', '#d9dcdd', '#1f2225', '#eceeee', '#8b9196', '#3a3f45', '#f4f4f2', '#b5babd', '#26292d', '#e3e5e5', '#4a5057'], black = '#1a1b1d', glass = '#232c31'
  const disc = (r: number, n: number, x: number, z: number) => new THREE.CircleGeometry(r, n).rotateY(x > 0 ? Math.PI / 2 : -Math.PI / 2).translate(x, .33, z) as THREE.BufferGeometry, tyre = (x: number, z: number) => new THREE.CylinderGeometry(.33, .33, .2, 12, 1, true).rotateZ(Math.PI / 2).translate(x * .83, .33, z) as THREE.BufferGeometry
  const flat = (w: number, h: number, x: number, y: number, z: number) => new THREE.PlaneGeometry(w, h).rotateY(z > 0 ? 0 : Math.PI).translate(x, y, z) as THREE.BufferGeometry, wheels = [[-1, -1.36], [1, -1.36], [-1, 1.36], [1, 1.36]]
  // 네 모서리 [x, y, z]를 잇는 여섯 면체. 아래 네 점, 위 네 점
  const hull = (low: number[][], up: number[][]) => { const at: number[] = [], face = (...p: number[][]) => at.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(low[i], low[j], up[j], up[i]) } face(up[0], up[1], up[2], up[3]); const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(at.length / 3 * 2).fill(0), 2)); return g }
  const plate = (w: number, y: number, z0: number, z1: number) => [[-w, y, z1], [w, y, z1], [w, y, z0], [-w, y, z0]]
  // 세단과 SUV: 차체 옆선, 허리 높이, 지붕 높이, 유리 앞뒤 끝(아래, 위)
  const models = [
    { line: [[-2.2, .34], [2.18, .34], [2.24, .62], [2.1, .8], [1.05, .97], [-1.55, 1], [-2.2, .92], [-2.26, .6]], belt: .95, roof: 1.44, low: [-1.1, 1.75], up: [-.2, .95], tail: .8 },
    { line: [[-2.15, .4], [2.1, .4], [2.18, .75], [2.08, .95], [1.1, 1.1], [-2.02, 1.12], [-2.18, 1.02], [-2.22, .6]], belt: 1.06, roof: 1.66, low: [-1.12, 2.02], up: [-.35, 1.62], tail: .95 },
  ]
  const near = new THREE.Group(), far = new THREE.Group(); near.visible = false
  models.forEach((m, kind) => {
    const mine = spots.filter((_, i) => (i * 7 + 3) % 5 < 2 === (kind === 1)); if (!mine.length) return
    const shape = new THREE.Shape(m.line.map(([x, y]) => new THREE.Vector2(x, y))), lower = new THREE.ExtrudeGeometry(shape, { depth: 1.62, bevelEnabled: true, bevelSize: .05, bevelThickness: .1, bevelSegments: 1 }).translate(0, 0, -.81).rotateY(Math.PI / 2)
    const [z0, z1] = m.low, [t0, t1] = m.up, wide = .84, slim = .64, corner = (x: number, f: number) => [x * (wide + (slim - wide) * f), m.belt + (m.roof - m.belt) * f], post = (a: number, b: number, w: number) => [-1, 1].map(x => { const [px, py] = corner(x, 0), [qx, qy] = corner(x, 1), o = .02 * x, r = -.05 * x; return hull(x > 0 ? [[px + r, py, a + w], [px + o, py, a + w], [px + o, py, a - w], [px + r, py, a - w]] : [[px + o, py, a + w], [px + r, py, a + w], [px + r, py, a - w], [px + o, py, a - w]], x > 0 ? [[qx + r, qy, b + w], [qx + o, qy, b + w], [qx + o, qy, b - w], [qx + r, qy, b - w]] : [[qx + o, qy, b + w], [qx + r, qy, b + w], [qx + r, qy, b - w], [qx + o, qy, b - w]]) })
    const roof = hull(plate(slim + .03, m.roof - .02, t0 - .06, t1 + .06), plate(slim - .08, m.roof + .06, t0 + .12, t1 - .1)), mirrors = [-1, 1].map(x => box(.2, .13, .1, x * .98, m.belt + .06, z0 + .45))
    const body = mergeGeometries([lower.index ? lower.toNonIndexed() : lower, roof, ...post(z0 + .05, t0, .05), ...post(z1 - .1, t1, .09), ...mirrors.map(g => g.index ? g.toNonIndexed() : g)])!
    const cabin = () => hull(plate(wide - .01, m.belt - .04, z0, z1), plate(slim - .01, m.roof, t0, t1)), mid = (t0 + t1) / 2 + .1, tones = mine.map(() => paints[Math.floor(random() * paints.length)])
    const paint = (geometry: THREE.BufferGeometry) => { const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: .28, metalness: .3 }), mine.length); mine.forEach((p, i) => { mesh.setMatrixAt(i, matrix.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z)); mesh.setColorAt(i, color.set(tones[i])) }); mesh.castShadow = true; return mesh }
    near.add(paint(body), scatter([[cabin(), glass], ...post(mid, mid, .05).map((g): [THREE.BufferGeometry, string] => [g, black]), [box(1.7, .16, 4.2, 0, .32), black], [flat(1.5, .2, 0, .52, -2.32), black], ...[-1, 1].flatMap((x): [THREE.BufferGeometry, string][] => [[box(.42, .13, .12, x * .62, m.tail - .08, -2.2), '#f6f3e4'], [box(.4, .15, .1, x * .64, m.tail + .04, 2.21), '#a3211d']]), [flat(.5, .12, 0, .56, 2.32), '#e9ebea'], [flat(.5, .12, 0, .46, -2.33), '#e9ebea'],
      ...wheels.flatMap(([x, z]): [THREE.BufferGeometry, string][] => [[tyre(x, z), black], [disc(.33, 12, x * .93, z), black], [disc(.21, 10, x * .94, z), '#a9aeb1']])], mine, .3))
    // 멀리서 볼 때 쓰는 가벼운 모양
    const plain = new THREE.ExtrudeGeometry(shape, { depth: 1.8, bevelEnabled: false }).translate(0, 0, -.9).rotateY(Math.PI / 2)
    far.add(paint(mergeGeometries([plain.index ? plain.toNonIndexed() : plain, roof])!), scatter([[cabin(), glass], [box(1.7, .2, 4.1, 0, .28), black], ...wheels.map(([x, z]): [THREE.BufferGeometry, string] => [disc(.33, 6, x * .93, z), black])], mine, .3))
  })
  // 눈에서 NEAR 안은 자세한 차, 그 밖은 가벼운 차. close가 아니면 모두 가벼운 차
  const NEAR = 260, crowds = [near, far].map(group => (group.children as THREE.InstancedMesh[]).map(mesh => new Crowd(mesh))), group = new THREE.Group().add(near, far); near.visible = true
  void middle; return { group, spots, cull(eye: THREE.Vector3, close: boolean, view: THREE.Frustum | null, sun: THREE.Frustum | null) { crowds.forEach((list, i) => { for (const crowd of list) crowd.cull(crowd.all, view, sun, ball => (close && ball.center.distanceTo(eye) < NEAR) === !i) }) } }
}
