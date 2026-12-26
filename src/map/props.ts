import * as THREE from 'three'
import { SOFT } from './ink'
import { Crowd } from './lighten'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder } from './builder'
import { carShape, lacquer, MODELS } from './carshape'
import { glassy } from './glass'
import { CARS } from './nature/cars'
import type { CampusId, Point } from './campus'
import { edgeDistance, inRing, middle, type Ground, type MapData } from './geo'
import { buildSignals } from './signals'
import { shift, type Street } from './street'

type Hit = (x: number, z: number) => boolean
/** 같은 모양을 여러 곳에 놓는다 */
function scatter(parts: [THREE.BufferGeometry, string][], spots: { x: number; y: number; z: number; yaw?: number; s?: number; turn?: THREE.Quaternion }[], rough = .7) {
  const tone = new THREE.Color(), geometry = mergeGeometries(parts.map(([g, color]) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute('uv'); const n = flat.getAttribute('position').count, values = new Float32Array(n * 3); tone.set(color); for (let i = 0; i < n; i++) values.set([tone.r, tone.g, tone.b], i * 3); flat.setAttribute('color', new THREE.BufferAttribute(values, 3)); return flat }))
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }), spots.length), matrix = new THREE.Matrix4(), size = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  spots.forEach((p, i) => mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(p.x, p.y, p.z), p.turn ?? turn.setFromAxisAngle(up, p.yaw ?? 0), size.setScalar(p.s ?? 1)))); mesh.castShadow = mesh.receiveShadow = true; return mesh
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r: number, h: number, x = 0, y = 0, z = 0, r2 = r, n = 8) => new THREE.CylinderGeometry(r, r2, h, n).translate(x, y + h / 2, z)

/** 신호등, 정류장, 울타리, 의자, 정문처럼 길가에 서 있는 것. 신호등은 signals.ts. 정류장 자리는 OpenStreetMap, 나머지는 거리뷰를 보고 어림. */
export function furnish(campus: CampusId, data: MapData, street: Street, ground: Ground, busy: Hit) {
  const out: THREE.Object3D[] = [], b = new Builder(), at = (x: number, z: number) => ground.at(x, z), free = (x: number, z: number) => !busy(x, z)
  const signs = buildSignals(b, street, at); if (signs) out.push(signs)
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
/** 자연캠퍼스 주차장에서 거리뷰에 비어 있던 자리: 체육관 앞, 방목기념관 뒤 정원 앞줄. 셋째는 산학협력관 주차장에서 차가 서기에는 기운 칸 */
const BARE = [[257, -82, 15], [66, 98, 9.5], [50.7, 121.7, 1.6], [12, -220.5, 4] /* 학생회관 뒷문 앞 */]
/** 주차장에 세운 차. 장식. */
/** 비탈에 선 차: 네 바퀴가 닿는 땅에 맞춰 기울인다. 바퀴마다 높이가 너무 다른 자리(주차장 가장자리의 비탈)에는 세우지 않는다 */
export function park(ground: Pick<Ground, 'at'>, x: number, z: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, v: number) => ground.at(x + u * c + v * s, z - u * s + v * c), [a, b, d, e] = [at(-.85, -1.36), at(.85, -1.36), at(-.85, 1.36), at(.85, 1.36)]
  const side = (b + e - a - d) / 2 / 1.7, long = (d + e - a - b) / 2 / 2.72, warp = Math.abs(a + e - b - d) / 4; if (Math.hypot(side, long) > .27 || warp > .14) return null
  const right = new THREE.Vector3(c, side, -s).normalize(), back = new THREE.Vector3(s, long, c), up = back.cross(right).normalize(); return { y: (a + b + d + e) / 4, turn: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, right.clone().cross(up))) }
}
export function parkCars(campus: CampusId, data: MapData, ground: Ground, busy: Hit, drawn: Hit = () => false, lamp = { value: 0 }) {
  const spots: { x: number; y: number; z: number; yaw: number; turn: THREE.Quaternion }[] = []; let seed = 31; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }, add = (x: number, z: number, yaw: number) => { if (!busy(x, z) && !(campus === 'nature' && BARE.some(([a, c, r]) => Math.hypot(x - a, z - c) < r))) { const at = park(ground, x, z, yaw); if (at) spots.push({ x, z, yaw, ...at }) } }
  for (const a of data.areas) if (a.k === 'parking') {
    let best = 0, angle = 0; a.p.forEach((p, i) => { const q = a.p[(i + 1) % a.p.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; angle = Math.atan2(q[1] - p[1], q[0] - p[0]) } })
    const c = Math.cos(angle), s = Math.sin(angle), us = a.p.map(p => p[0] * c + p[1] * s), vs = a.p.map(p => -p[0] * s + p[1] * c), mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2, w = Math.max(...us) - Math.min(...us), h = Math.max(...vs) - Math.min(...vs)
    for (let z = -h / 2; z < h / 2; z += 16) for (const row of [z + 2.5, z + 13.5]) for (let x = -w / 2 + 1.25; x < w / 2; x += 2.5) { const u = mu + x, v = mv + row, px = u * c - v * s, pz = u * s + v * c; if (random() < .55 && !drawn(px, pz) && inRing(px, pz, a.p) && edgeDistance(px, pz, a.p) > 1.6) add(px, pz, -angle + (random() < .3 ? Math.PI : 0)) }
  }
  // 길가에 세운 차
  if (campus === 'nature') for (const [ax, az, bx, bz, n, along] of CARS) for (let i = 0; i < n; i++) if (random() < .8) add(ax + (bx - ax) * i / n, az + (bz - az) * i / n, -Math.atan2(bz - az, bx - ax) + (along ? 0 : Math.PI / 2))
  if (!spots.length) return null
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), paints = ['#f1f2f2', '#e6e8e9', '#25282c', '#7f868b', '#c3c8cb', '#2f3e58', '#7d2a28', '#17191c', '#f4f4f2', '#5b6166', '#ecebe6', '#f1f2f2', '#d9dcdd', '#1f2225', '#eceeee', '#8b9196', '#3a3f45', '#f4f4f2', '#b5babd', '#26292d', '#e3e5e5', '#4a5057'], black = '#1a1b1d', smoked = '#232c31'
  const disc = (r: number, n: number, x: number, y: number, z: number) => new THREE.CircleGeometry(r, n).rotateY(x > 0 ? Math.PI / 2 : -Math.PI / 2).translate(x, y, z) as THREE.BufferGeometry
  // 네 모서리 [x, y, z]를 잇는 여섯 면체. 아래 네 점, 위 네 점
  const hull = (low: number[][], up: number[][]) => { const at: number[] = [], face = (...p: number[][]) => at.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(low[i], low[j], up[j], up[i]) } face(up[0], up[1], up[2], up[3]); const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(at.length / 3 * 2).fill(0), 2)); return g }
  const plate = (w: number, y: number, z0: number, z1: number) => [[-w, y, z1], [w, y, z1], [w, y, z0], [-w, y, z0]]
  const near = new THREE.Group(), mid = new THREE.Group(), far = new THREE.Group(), finish = lacquer(lamp), pane = glassy(new THREE.MeshStandardMaterial({ color: '#1d2427', roughness: .3 }), lamp), trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 })
  // 차 밑 그늘: 해 그림자는 땅에서 조금 떨어져 시작해 차가 떠 보인다
  const under = document.createElement('canvas'), ink = under.getContext('2d', SOFT)!; under.width = 32; under.height = 64; { const p = ink.createImageData(32, 64), soft = (v: number) => Math.min(1, Math.max(0, v)) ** 1.5; for (let j = 0; j < 64; j++) for (let i = 0; i < 32; i++) p.data[(j * 32 + i) * 4 + 3] = 205 * soft((16 - Math.abs(i - 15.5)) / 5) * soft((32 - Math.abs(j - 31.5)) / 5); ink.putImageData(p, 0, 0) }
  const dim = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(under), color: '#0b0c0e', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  MODELS.forEach((m, kind) => {
    const mine = spots.filter((_, i) => [0, 1, 0, 1, 2, 0, 1, 0, 1, 0, 2, 1, 0][(i * 7 + 3) % 13] === kind); if (!mine.length) return
    const tones = mine.map(() => paints[Math.floor(random() * paints.length)])
    const place = (geometry: THREE.BufferGeometry, material: THREE.Material, painted = false) => { const mesh = new THREE.InstancedMesh(geometry, material, mine.length); mine.forEach((p, i) => { mesh.setMatrixAt(i, matrix.makeRotationFromQuaternion(p.turn).setPosition(p.x, p.y, p.z)); if (painted) mesh.setColorAt(i, color.set(tones[i])) }); mesh.castShadow = mesh.receiveShadow = true; return mesh }
    for (const [group, fine] of [[near, true], [mid, false]] as const) { const shape = carShape(m, fine); group.add(place(shape.paint, finish, true), place(shape.glass, pane), place(shape.trim, trim)); const shade = place(new THREE.PlaneGeometry(m.wide * 2 + .85, m.long * 2 + .85).rotateX(-Math.PI / 2).translate(0, .035, 0), dim); shade.castShadow = shade.receiveShadow = false; group.add(shade) }
    // 멀리서 볼 때 쓰는 가벼운 모양
    const { belt, low, up, base, slim } = m.cabin, top = m.cabin.roof, shape = new THREE.Shape([[m.long, m.sill + .1], ...[...m.top].reverse(), [-m.long, m.sill + .1]].map(([z, y]) => new THREE.Vector2(-z, y)))
    const plain = new THREE.ExtrudeGeometry(shape, { depth: m.wide * 2 - .06, bevelEnabled: false }).translate(0, 0, .03 - m.wide).rotateY(Math.PI / 2), roof = hull(plate(slim + .03, top - .02, up[0] - .06, up[1] + .06), plate(slim - .08, top + .05, up[0] + .12, up[1] - .1)), cabin = hull(plate(base, belt - .04, ...low), plate(slim, top, ...up))
    const body = place(mergeGeometries([plain.index ? plain.toNonIndexed() : plain, roof])!, new THREE.MeshStandardMaterial({ roughness: .28, metalness: .3 }), true); body.receiveShadow = false
    far.add(body, scatter([[cabin, smoked], [box(m.wide * 1.85, .2, m.long * 1.86, 0, .28), black], ...m.axle.flatMap(z => [-1, 1].map((x): [THREE.BufferGeometry, string] => [disc(m.wheel, 6, x * (m.wide + .02), m.wheel, z), black]))], mine, .3))
  })
  // 조각마다 거리가 달리 나와 따로 바뀌지 않게 둘레 공을 같이 쓴다
  for (const g of [near, mid, far]) for (const mesh of g.children as THREE.InstancedMesh[]) mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .7, 0), 2.75)
  // 눈에서 FINE 안은 자세한 차, NEAR 안은 칸을 줄인 차, 그 밖은 가벼운 차. close가 아니면 모두 가벼운 차
  const FINE = 42, NEAR = 260, groups = [near, mid, far], crowds = groups.map(group => (group.children as THREE.InstancedMesh[]).map(mesh => new Crowd(mesh))), group = new THREE.Group().add(...groups)
  void middle; return { group, spots, cull(eye: THREE.Vector3, close: boolean, view: THREE.Frustum | null, sun: THREE.Frustum | null) { crowds.forEach((list, i) => { for (const crowd of list) crowd.cull(crowd.all, view, sun, ball => { const d = ball.center.distanceTo(eye); return (!close || d >= NEAR ? 2 : d >= FINE ? 1 : 0) === i }) }) } }
}
