import * as THREE from 'three'
import type { Point } from './campus'
import { inRing } from './geo'

/** 다 지은 뒤에 가볍게 한다: 겹친 꼭짓점을 합치고, 넓게 퍼진 덩어리는 구역으로 나눠 화면 밖을 건너뛰게 한다. 모양은 그대로다. */
const CELL = 200, WIDE = 200, SMALL = 200, TINY = .16, AWAY = 500

/** 색인을 어디까지 그릴지: 멀고 위에서, 위에서, 모두. low보다 위에서 보면 바닥을 보는 면은 안 보인다 */
interface Cut { far: number; above: number; all: number; low: number }
/** 바로 앞 여섯 점과 같은 점은 다시 쓴다. 상자와 벽은 네모마다 여섯 점이 네 점이 된다 */
function weld(from: THREE.BufferGeometry, triangles: Uint32Array | null, whole = false) {
  const names = Object.keys(from.attributes), all = names.map(name => from.getAttribute(name) as THREE.BufferAttribute), arrays = all.map(a => a.array), sizes = all.map(a => a.itemSize)
  const n = triangles ? triangles.length * 3 : all[0].count, index = new Uint32Array(n), kept = new Uint32Array(n); let count = 0
  const first = arrays[0], step = sizes[0]
  for (let i = 0; i < n; i++) {
    const k = triangles ? triangles[(i / 3) | 0] * 3 + i % 3 : i; let same = -1
    for (let j = count - 1; j >= 0 && j >= count - 6 && same < 0; j--) {
      const o = kept[j]; if (first[k * step] !== first[o * step] || first[k * step + 1] !== first[o * step + 1]) continue
      let equal = true; for (let a = 0; a < arrays.length && equal; a++) for (let c = 0, s = sizes[a]; c < s; c++) if (arrays[a][k * s + c] !== arrays[a][o * s + c]) { equal = false; break }
      if (equal) same = j
    }
    if (same < 0) { same = count; kept[count++] = k }
    index[i] = same
  }
  // 세모를 늘 보이는 것, 아주 작은 것, 바닥을 보는 것 차례로 세운다. 멀거나 위에서 볼 때 뒤쪽을 건너뛴다
  const p = arrays[names.indexOf('position')], ranks: number[][] = [[], [], []]; let low = -Infinity
  for (let t = 0; t < n; t += 3) {
    const a = kept[index[t]] * 3, b = kept[index[t + 1]] * 3, c = kept[index[t + 2]] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, under = ny < 0 && Math.abs(nx) + Math.abs(nz) < -ny * 1e-3; if (under) low = Math.max(low, p[a + 1], p[b + 1], p[c + 1])
    ranks[whole ? 0 : under ? 2 : Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2) < TINY * TINY ? 1 : 0].push(t)
  }
  const order = count < 65536 ? new Uint16Array(n) : new Uint32Array(n); let at = 0; for (const rank of ranks) for (const t of rank) { order[at++] = index[t]; order[at++] = index[t + 1]; order[at++] = index[t + 2] }
  const out = new THREE.BufferGeometry(); out.setIndex(new THREE.BufferAttribute(order, 1)); out.userData.cut = { far: ranks[0].length * 3, above: (ranks[0].length + ranks[1].length) * 3, all: n, low } satisfies Cut
  names.forEach((name, a) => {
    const s = sizes[a], source = arrays[a], normal = name === 'normal', size = normal ? 4 : s, to = normal ? new Int8Array(count * 4) : new Float32Array(count * s)
    if (normal) for (let i = 0; i < count; i++) for (let c = 0; c < s; c++) to[i * 4 + c] = Math.round(source[kept[i] * s + c] * 127)
    else for (let i = 0; i < count; i++) for (let c = 0; c < s; c++) to[i * s + c] = source[kept[i] * s + c]
    out.setAttribute(name, new THREE.BufferAttribute(to, size, normal))
  })
  out.computeBoundingSphere(); return out
}
/** 그래픽 장치로 올린 뒤에는 이쪽 사본을 버린다. 누를 수 있는 건물에는 쓰지 않는다 */
function release(geometry: THREE.BufferGeometry) {
  const drop = (a: THREE.BufferAttribute) => a.onUpload(() => { a.array = new (a.array.constructor as Float32ArrayConstructor)(0) })
  Object.values(geometry.attributes).forEach(a => drop(a as THREE.BufferAttribute)); drop(geometry.index!)
}
const plain = (g: THREE.BufferGeometry) => !g.index && !g.groups.length && g.drawRange.count === Infinity && Object.values(g.attributes).every(a => a instanceof THREE.BufferAttribute && a.array instanceof Float32Array)

/** 넓은 덩어리 하나를 구역마다 하나씩으로. 나눌 것이 아니면 그대로 돌려준다 */
function split(mesh: THREE.Mesh): THREE.Mesh[] {
  const g = mesh.geometry, material = mesh.material as THREE.Material; if (mesh instanceof THREE.InstancedMesh || !plain(g) || material.transparent) return [mesh]
  g.boundingSphere ?? g.computeBoundingSphere(); const p = g.getAttribute('position').array, count = p.length / 9; if (g.boundingSphere!.radius < WIDE || count < 3000) return [mesh]
  const cells = new Map<number, number[]>()
  for (let t = 0; t < count; t++) { const i = t * 9, key = Math.floor((p[i] + p[i + 3] + p[i + 6]) / 3 / CELL) * 4096 + Math.floor((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / CELL) + 2048, cell = cells.get(key); if (cell) cell.push(t); else cells.set(key, [t]) }
  // 자투리 구역은 가까운 큰 구역에 붙인다
  const big = [...cells].filter(([, list]) => list.length >= SMALL), at = (key: number) => { const x = Math.floor(key / 4096); return [x, key - x * 4096 - 2048] }; if (big.length < 2) return [mesh]
  for (const [key, list] of cells) if (list.length < SMALL) { const [x, z] = at(key), near = big.reduce((a, b) => { const [ax, az] = at(a[0]), [bx, bz] = at(b[0]); return Math.hypot(bx - x, bz - z) < Math.hypot(ax - x, az - z) ? b : a }); for (const t of list) near[1].push(t) }
  return big.map(([, list]) => { const piece = mesh.clone(); piece.userData = { ...mesh.userData, light: true }; piece.geometry = weld(g, Uint32Array.from(list)); release(piece.geometry); return piece })
}
/** 장면 전체를 훑어 나누고 합친다. picked는 눌러서 고르는 묶음, userData.whole은 비칠 때가 있어 차례를 지켜야 하는 것. 돌려주는 함수는 눈 자리에 맞춰 안 보이는 면을 건너뛴다 */
export function lighten(scene: THREE.Object3D, picked: Set<THREE.Object3D>) {
  const made = new Map<THREE.BufferGeometry, THREE.BufferGeometry>()
  const visit = (node: THREE.Object3D, keep: boolean) => { for (const child of [...node.children]) {
    const kept = keep || picked.has(child); visit(child, kept)
    if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh || child.userData.light) continue
    const { whole } = child.userData, parts = kept || whole ? [child] : split(child); if (parts.length > 1) { node.remove(child); node.add(...parts); continue }
    if (!plain(child.geometry) || child.geometry.getAttribute('position').count < 300) continue
    let next = made.get(child.geometry); if (!next) { made.set(child.geometry, next = weld(child.geometry, null, whole)); if (!kept) release(next) } child.geometry = next
  } }
  visit(scene, false); made.clear(); scene.updateMatrixWorld(true)
  const uses = new Map<THREE.BufferGeometry, number>(), list: { geometry: THREE.BufferGeometry; cut: Cut; low: number; ball: THREE.Sphere }[] = []
  scene.traverse(o => { if (o instanceof THREE.Mesh) uses.set(o.geometry, (uses.get(o.geometry) ?? 0) + 1) })
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return; const geometry = o.geometry as THREE.BufferGeometry, cut = geometry.userData.cut as Cut | undefined, m = o.matrixWorld.elements
    if (!cut || uses.get(geometry)! > 1 || (o.material as THREE.Material).side !== THREE.FrontSide || Math.abs(m[1]) + Math.abs(m[9]) + Math.abs(m[4]) + Math.abs(m[6]) > 1e-6 || m[5] <= 0) return
    list.push({ geometry, cut, low: cut.low * m[5] + m[13], ball: geometry.boundingSphere!.clone().applyMatrix4(o.matrixWorld) }); let shown = Infinity
    o.onBeforeShadow = () => { shown = geometry.drawRange.count; geometry.setDrawRange(0, Infinity) }; o.onAfterShadow = () => geometry.setDrawRange(0, shown)
  })
  return (eye: THREE.Vector3 | null) => { for (const { geometry, cut, low, ball } of list) geometry.setDrawRange(0, !eye || eye.y <= low ? Infinity : ball.distanceToPoint(eye) > AWAY ? cut.far : cut.above) }
}

const ball = new THREE.Sphere(), place = new THREE.Matrix4()
/** 여럿을 한 번에 그리는 묶음에서 화면에 드는 것을 앞으로 모아 그만큼만 그린다. 그림자를 만들 때는 해가 보는 것까지 그린다. */
export class Crowd {
  private seen = 0; private cast = 0; readonly all: number
  constructor(readonly mesh: THREE.InstancedMesh) {
    mesh.geometry.boundingSphere ?? mesh.geometry.computeBoundingSphere(); mesh.frustumCulled = false; this.all = mesh.count
    mesh.onBeforeShadow = () => { mesh.count = this.cast }; mesh.onAfterShadow = () => { mesh.count = this.seen }
  }
  /** all개 가운데 use가 참인 것만 쓴다. view가 없으면 모두 */
  cull(all: number, view: THREE.Frustum | null, sun: THREE.Frustum | null, use?: (ball: THREE.Sphere) => boolean) {
    const { mesh } = this, matrices = mesh.instanceMatrix.array, colors = mesh.instanceColor?.array, sphere = mesh.geometry.boundingSphere!; let low = Infinity, high = -1
    const swap = (i: number, j: number) => {
      if (i === j) return; low = Math.min(low, i, j); high = Math.max(high, i, j)
      for (let c = 0; c < 16; c++) { const v = matrices[i * 16 + c]; matrices[i * 16 + c] = matrices[j * 16 + c]; matrices[j * 16 + c] = v }
      if (colors) for (let c = 0; c < 3; c++) { const v = colors[i * 3 + c]; colors[i * 3 + c] = colors[j * 3 + c]; colors[j * 3 + c] = v }
    }
    const gather = (from: number, frustum: THREE.Frustum | null) => { let end = from; for (let i = from; i < all; i++) { ball.copy(sphere).applyMatrix4(place.fromArray(matrices, i * 16)); if ((!use || use(ball)) && (!frustum || frustum.intersectsSphere(ball))) swap(i, end++) } return end }
    this.seen = gather(0, view); this.cast = view ? gather(this.seen, sun) : this.seen; mesh.count = this.seen; mesh.visible = this.cast > 0
    if (high >= 0) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
  }
}

/** 여러 윤곽 가운데 하나에라도 드는지. 둘레 네모로 먼저 거른다 */
export function within(rings: Point[][]) {
  const boxes = rings.map(ring => { const x = ring.map(p => p[0]), z = ring.map(p => p[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)] })
  return (x: number, z: number) => rings.some((ring, i) => { const b = boxes[i]; return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && inRing(x, z, ring) })
}
