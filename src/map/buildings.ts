import * as THREE from 'three'
import type { Place, Point, StyleId } from './campus'
import { Builder, toShape } from './builder'
import { FLOOR, STYLES, facade } from './facade'
import { area, inRing, middle, type Ground, type MapData } from './geo'
import { buildBangmok, buildMcc } from './landmarks'

/** 창 무늬가 붙은 벽과, 경사지에서 땅까지 내려가는 밑벽 */
export function walls(rings: Point[][], bottom: (p: Point) => number, base: number, top: number, bay: number, shift = 0) {
  const position: number[] = [], uv: number[] = [], skirt: number[] = []
  for (const source of rings) {
    const ring = area(source) > 0 ? [...source].reverse() : source
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]), bays = length < 2.2 ? 0 : Math.max(1, Math.round(length / bay)) / 4, v = (top - base) / FLOOR / 4, u = shift + i * .75
      position.push(a[0], base, a[1], b[0], base, b[1], b[0], top, b[1], a[0], base, a[1], b[0], top, b[1], a[0], top, a[1])
      uv.push(u, 0, u + bays, 0, u + bays, v, u, 0, u + bays, v, u, v)
      const ya = Math.min(base, bottom(a)) - 1.5, yb = Math.min(base, bottom(b)) - 1.5
      skirt.push(a[0], ya, a[1], b[0], yb, b[1], b[0], base, b[1], a[0], ya, a[1], b[0], base, b[1], a[0], base, a[1])
    })
  }
  const make = (values: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); return g }
  const wall = make(position); wall.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return { wall, skirt: make(skirt) }
}

export interface Model { place: Place; group: THREE.Group; materials: THREE.MeshStandardMaterial[]; rings: Point[][]; center: Point; base: number; top: number; /** 지붕 테두리 높이 */ roof: number }

/** 네모난 건물의 긴 변을 기준으로 한 좌표. s는 긴 쪽 0~1, t는 짧은 쪽 0~1 */
function frame(ring: Point[]) {
  const n = ring.length; let first = 0, long = 0
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > long) { long = d; first = i } }
  const a = ring[first], b = ring[(first + 1) % n], u: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], side = area(ring) > 0 ? 1 : -1, v: Point = [-u[1] * side, u[0] * side]
  const depth = Math.max(...ring.map(p => (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1])), angle = -Math.atan2(u[1], u[0])
  const at = (s: number, t: number): Point => [a[0] + u[0] * long * s + v[0] * depth * t, a[1] + u[1] * long * s + v[1] * depth * t]
  return { long, depth, angle, at, part: (s0: number, s1: number, t0: number, t1: number): Point[] => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)] }
}
const scaled = (ring: Point[], k: number): Point[] => { const m = middle(ring); return ring.map(([x, z]) => [m[0] + (x - m[0]) * k, m[1] + (z - m[1]) * k]) }

export function buildPlace(place: Place, data: MapData, ground: Ground): Model | null {
  const rings = place.rings ?? (place.osm ?? []).map(id => data.buildings.find(b => b.id === id)?.p).filter((ring): ring is Point[] => Boolean(ring))
  if (!rings.length) return null
  const group = new THREE.Group(), all = rings.flat(), look = STYLES[place.style], b = new Builder(), F = FLOOR
  let base: number, top: number, eaves: number | null = null
  if (place.shape === 'mcc' || place.shape === 'bangmok') {
    const built = place.shape === 'mcc' ? buildMcc(rings[0], ground) : buildBangmok(rings[0], ground)
    group.add(...built.meshes); base = built.base; top = built.top
  } else {
    const levels = all.map(p => ground.at(...p)), low = Math.min(...levels), high = Math.max(...levels), y = base = low + (high - low) * .6
    top = base + place.floors * F
    const wall = (parts: Point[][], from: number, to: number, id: StyleId = place.style, skirt = from === y) => {
      const made = walls(parts, p => ground.at(...p), from, to, STYLES[id].bay, all.length % 4 / 4); group.add(new THREE.Mesh(made.wall, facade(id).clone()))
      if (skirt) b.add(made.skirt, new THREE.Color(STYLES[id].wall).multiplyScalar(.8).getStyle()); else made.skirt.dispose()
    }
    const roof = (parts: Point[][], to: number, color = look.roof, edge = look.band, lip = .9) => {
      for (const ring of parts) {
        b.add(new THREE.ShapeGeometry(toShape(ring)).rotateX(-Math.PI / 2).translate(0, to, 0), color)
        if (lip) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1]; b.box(Math.hypot(dx, dz) + .4, lip, .4, (p[0] + q[0]) / 2, to + lip / 2 - .05, (p[1] + q[1]) / 2, edge, -Math.atan2(dz, dx)) })
      }
    }
    const block = (parts: Point[][], from: number, to: number, id: StyleId = place.style) => { wall(parts, from, to, id); roof(parts, to, STYLES[id].roof, STYLES[id].band) }
    const f = frame(rings[0]), put = (s: number, t: number, w: number, h: number, d: number, at: number, color: string) => { const [x, z] = f.at(s, t); b.box(w, h, d, x, at, z, color, f.angle) }
    const cone = (ring: Point[], from: number, rise: number, color: string) => {
      const [x, z] = middle(ring), values: number[] = [], order = area(ring) > 0 ? [...ring].reverse() : ring
      order.forEach((p, i) => { const q = order[(i + 1) % order.length]; values.push(p[0], from, p[1], q[0], from, q[1], x, from + rise, z) })
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); b.add(g, color)
    }
    /** 옥상 계단실과 설비 */
    const plant = (parts: Point[][], to: number) => {
      for (const ring of parts) {
        const m = middle(ring), size = Math.abs(area(ring)), g = frame(ring); if (size < 250 || !inRing(...m, ring)) continue
        b.box(7, 2.8, 5, m[0], to + 1.4, m[1], look.band, g.angle); b.box(7.4, .25, 5.4, m[0], to + 2.9, m[1], '#b9bdbc', g.angle)
        for (const s of [.2, .27, .74, .81]) { const p = g.at(s, .5); if (inRing(...p, ring)) b.box(2.2, 1.3, 1.6, p[0], to + .65, p[1], '#c3c9ca', g.angle) }
      }
    }
    switch (place.shape) {
      case 'main': { // 가로 띠와 세로 기둥, 옥상 글자판
        block(rings, y, top); plant(rings, top)
        const south = f.at(.5, 0)[1] > f.at(.5, 1)[1] ? 0 : 1, sign = signboard('명지대학교', 24, 4), s = f.at(0, 0)[0] < f.at(1, 0)[0] ? .72 : .28, [x, z] = f.at(s, south ? .93 : .07)
        sign.position.set(x, top + 3.6, z); sign.rotation.y = Math.abs(f.angle) > Math.PI / 2 ? f.angle + Math.PI : f.angle; group.add(sign)
        put(s, south ? .9 : .1, 25, 4.4, .4, top + 3.5, '#e9edf0'); put(.5, south ? 1.12 : -.12, 26, .5, 7, y + 3.4, '#f3eee2'); for (const k of [.4, .6]) put(k, south ? 1.24 : -.24, .7, 3.4, .7, y + 1.6, '#f3eee2')
        break
      }
      case 'brickdorm': wall(rings, y, top - F); wall(rings, top - F, top, 'white', false); roof(rings, top, '#cfc7bd', '#f4f1ea'); break
      case 'create': { // 유리 상자 위에 더 큰 흰 상자
        const lower = f.part(.06, .94, .1, .9), lift = y + 3 * F
        wall([lower], y, lift, 'glass'); b.volume(rings[0], lift - .5, lift, '#f6f7f5'); wall(rings, lift, top, 'stone'); roof(rings, top, '#dfe2df', '#ffffff')
        b.volume(f.part(.16, .84, .26, .74), top + .1, top + 1, '#7fb4d0'); for (let i = 1; i < 12; i++) put(.16 + .68 * i / 12, .5, .3, .3, f.depth * .5, top + 1.05, '#eef2f2')
        for (const s of [0, 1]) for (const [k, w] of [[.3, .3], [.7, .3]]) { const [x, z] = f.at(s, k); b.box(.3, (top - lift) * .8, f.depth * w, x, (top + lift) / 2, z, '#7fb2b4', f.angle) }
        for (const s of [.06, .28, .5, .72, .94]) for (const t of [.05, .95]) put(s, t, .9, 3 * F, .9, y + 1.5 * F, '#f4f5f2')
        const t = f.at(.5, 0)[1] > f.at(.5, 1)[1] ? -1 : 1 // 남쪽 나무 계단
        for (let i = 0; i < 8; i++) { const [x, z] = f.at(.5, t < 0 ? -.03 - i * .035 : 1.03 + i * .035); b.box(f.long * .5, .5 + (7 - i) * .42, f.depth * .036, x, y + (7 - i) * .21 - .4, z, i % 2 ? '#b98a5e' : '#c4976b', f.angle) }
        break
      }
      case 'myeongjin': { // 유리 밑단 위 흰 틀, 가운데 온실 지붕
        wall(rings, y, y + F, 'glass'); wall(rings, y + F, top, 'louver', false); roof(rings, top, '#dfe1df', '#ffffff', 1.4)
        for (const ring of rings) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1]; b.box(Math.hypot(dx, dz) + 1.6, .7, 1.6, (p[0] + q[0]) / 2, y + F, (p[1] + q[1]) / 2, '#ffffff', -Math.atan2(dz, dx)) })
        const well = f.part(.28, .72, .28, .72); b.volume(scaled(well, 1.12), top, top + 1.6, '#eef0ee'); b.volume(well, top + 1.6, top + 2.4, '#7fb4d0'); for (let i = 1; i < 7; i++) put(.28 + .44 * i / 7, .5, .3, .3, f.depth * .44, top + 2.5, '#f2f5f5')
        for (const s of [.16, .84]) put(s, .5, 5, 2.6, f.depth * .5, top + 1.3, '#e6e9e8')
        break
      }
      case 'chapel': { // 창이 거의 없는 둥근 벽
        wall(rings, y, y + F * .9, 'glass'); wall([scaled(rings[0], 1.02)], y + F * .9, top, 'panel', false); roof([scaled(rings[0], 1.02)], top, '#dcdfdf', '#f7f8f8', 1.2)
        const inner = scaled(rings[0], .62); b.volume(inner, top, top + 2.6, '#e8ebeb'); b.volume(scaled(rings[0], .66), top + 2.6, top + 2.9, '#ffffff'); break
      }
      case 'gym': { // 팔각 벽, 처마 밑 띠창, 갈색 지붕과 꼭대기 탑
        const eave = top - F * .5; wall(rings, y, eave - 2.4, 'fins'); eaves = eave - .4; b.volume(scaled(rings[0], .97), eave - 2.4, eave, '#5f868c'); const out = scaled(rings[0], 1.04)
        b.volume(out, eave, eave + .8, '#efe9dc'); cone(out, eave + .8, 8, '#8d7a69'); const [x, z] = middle(rings[0])
        out.forEach(p => { const dx = x - p[0], dz = z - p[1], d = Math.hypot(dx, dz), rib = new THREE.BoxGeometry(Math.hypot(d, 8), .35, .5).rotateZ(Math.atan2(8, d)).rotateY(-Math.atan2(dz, dx)).translate((x + p[0]) / 2, eave + 4.95, (z + p[1]) / 2); b.add(rib, '#a08d7b') })
        b.add(new THREE.CylinderGeometry(4, 4.4, 2.2, 8).translate(x, eave + 9, z), '#5f868c'); b.add(new THREE.CylinderGeometry(.4, 4.8, 1.8, 8).translate(x, eave + 11, z), '#8d7a69'); top = eave + 12; break
      }
      case 'culture': { // 가운데가 뚫린 옥상, 흰 기둥
        block(rings, y, top); for (const ring of rings) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(d / 7.2); for (let k = 0; k <= n && n; k++) b.box(.9, top - y, .9, p[0] + (q[0] - p[0]) * k / n, (y + top) / 2, p[1] + (q[1] - p[1]) * k / n, '#f8f5ec', -Math.atan2(q[1] - p[1], q[0] - p[0])) })
        const hole: Point[] = [[322, -70], [331, -56], [322, -50], [313, -64]]; b.volume(hole, top + .05, top + .2, '#4d565a'); hole.forEach((p, i) => { const q = hole[(i + 1) % 4]; b.box(Math.hypot(q[0] - p[0], q[1] - p[1]), 1, .5, (p[0] + q[0]) / 2, top + .5, (p[1] + q[1]) / 2, '#f8f5ec', -Math.atan2(q[1] - p[1], q[0] - p[0])) }); break
      }
      case 'science': { // 어두운 벽, 긴 면은 유리, 옥상 유리 지붕
        block(rings, y, top); for (const t of [0, 1]) put(.5, t, f.long * .62, top - y - 3, .7, (y + top) / 2 + .8, '#5f868c'); for (let i = 0; i <= 8; i++) for (const t of [0, 1]) put(.19 + .62 * i / 8, t, .3, top - y - 3, 1, (y + top) / 2 + .8, '#c9d2d4')
        const [x, z] = f.at(.5, .5), wedge = new THREE.CylinderGeometry(4.6, 4.6, f.long * .5, 3).rotateZ(Math.PI / 2).rotateY(f.angle).translate(x, top + 2, z); b.add(wedge, '#7fb4d0'); break
      }
      case 'memorial': { // 흰 밑단 위로 벌어지는 짙은 덩어리
        const ring = area(rings[0]) > 0 ? [...rings[0]].reverse() : rings[0], waist = y + F * 1.6; block([ring], y, waist, 'stone'); b.volume(scaled(ring, .7), waist, waist + 1.4, '#5f868c')
        const small = scaled(ring, .82), wide = scaled(ring, 1.12); b.loft(small, wide, waist + 1.4, top + 1, '#5a6066'); b.volume(small, waist + 1.2, waist + 1.5, '#474c51'); b.volume(wide, top + 1, top + 1.4, '#6b7177'); top += 1.4
        const g = frame(wide); for (const s of [.25, .4, .55, .7]) { const [x, z] = g.at(s, 0); b.box(3.4, 1.7, .7, x, waist + 4, z, '#8cc0c4', g.angle) } break
      }
      case 'eng2': { // 위는 흰색, 아래 세 층은 짙은 회색, 앞쪽 계단탑
        wall(rings, y, y + 3 * F, 'dark'); wall(rings, y + 3 * F, top, 'white', false); roof(rings, top, '#e4e6e5', '#ffffff')
        const side = f.at(.5, 0)[0] > f.at(.5, 1)[0] ? -.12 : 1.12; put(.32, side, 9, top - y + 5, 5, (y + top) / 2 - .5, '#eceeec'); put(.32, side < 0 ? side - .17 : side + .17, 5, top - y - 4, .5, (y + top) / 2, '#5f868c')
        plant(rings, top); break
      }
      case 'eng5': block(rings, y, top); for (const s of [0, 1]) put(s, .5, .6, top - y + .6, f.depth * .7, (y + top) / 2, '#e8eaea'); plant(rings, top); break
      case 'hambak': { // 높은 본동과 낮은 별동
        const main: Point[] = [[109.7, 46.9], [120.5, 64.1], [173.6, 30.8], [162.7, 13.5]], annex: Point[] = [[129.1, 58.7], [137.4, 71.9], [173.6, 49], [165.4, 36]]
        block([main], y, top); plant([main], top); wall([annex], y, y + 2 * F, 'cream'); roof([annex], y + 2 * F, '#7d8387', '#f6f0e2'); break
      }
      case 'tower': { // 가운데로 계단이 파인 탑
        block(rings, y, top); plant(rings, top)
        for (const t of [0, 1]) { put(.5, t, 4.4, top - y + .5, .5, (y + top) / 2, '#8f8675'); for (let k = 1; k <= place.floors; k++) put(.5, t, 4.6, .9, 1.5, y + k * F - 2.4, '#e9e1cf') } break
      }
      case 'dome': { // 막 지붕
        block(rings, y, top); const g = f; for (let i = 0; i < 9; i++) { const p = g.at((i + .5) / 9, .5), rib = new THREE.CylinderGeometry(g.depth / 2, g.depth / 2, g.long / 9 - .3, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, .42, 1).rotateY(g.angle).translate(p[0], top, p[1]); b.add(rib, i % 2 ? '#f3f5f5' : '#e6eaea') } top += g.depth * .2; break
      }
      default: block(rings, y, top); plant(rings, top)
    }
    group.add(...b.finish())
  }
  const materials: THREE.MeshStandardMaterial[] = []
  group.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = object.receiveShadow = true; object.userData.place = place.id; materials.push(object.material as THREE.MeshStandardMaterial) } })
  const main = rings.reduce((a, c) => Math.abs(area(a)) >= Math.abs(area(c)) ? a : c)
  return { place, group, materials, rings, center: middle(main), base, top, roof: eaves ?? (place.shape === 'mcc' ? base + 7.6 : place.shape === 'memorial' ? base + FLOOR * 1.6 : base + (place.shape === 'bangmok' ? 15 : place.floors * FLOOR)) }
}

function signboard(text: string, w: number, h: number) {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 128; const c = canvas.getContext('2d')!
  c.fillStyle = '#f2f5f7'; c.fillRect(0, 0, 768, 128); c.fillStyle = '#1b3b7a'; c.font = '800 96px "Malgun Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 384, 68, 720)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0, roughness: .7 }))
}
