import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campuses, placesOf, stateAt, type CampusId, type Place, type Point, type StyleId } from './campus'
import { area, Ground, inRing, middle, type MapData } from './geo'
import { Builder, buildBangmok, buildMcc, toShape } from './landmarks'

const STYLES: Record<StyleId, { wall: string; glass: string; band: string; roof: string; bay: number; pane: [number, number] }> = {
  cream: { wall: '#ece3d0', glass: '#5b7a90', band: '#f8f3e6', roof: '#cfc8b8', bay: 3.6, pane: [.66, .5] },
  white: { wall: '#eef0ee', glass: '#6d8ea3', band: '#ffffff', roof: '#d3d7d6', bay: 3.2, pane: [.78, .52] },
  brick: { wall: '#bd7e64', glass: '#50697a', band: '#e6d3c3', roof: '#cbbdb0', bay: 3.8, pane: [.52, .5] },
  glass: { wall: '#a9cccb', glass: '#5f9299', band: '#f1f5f2', roof: '#d6dcd8', bay: 2.4, pane: [.88, .78] },
  dark: { wall: '#8d969c', glass: '#3f5666', band: '#c5cbce', roof: '#b9bfc2', bay: 2.8, pane: [.84, .6] },
  tower: { wall: '#f0ece2', glass: '#66808f', band: '#d9d2c2', roof: '#cbc6ba', bay: 3.2, pane: [.5, .46] },
  shed: { wall: '#c9cfcf', glass: '#8097a0', band: '#dde1e0', roof: '#a9b6b8', bay: 6, pane: [.6, .28] },
}
const FLOOR = 3.6
const textures = new Map<StyleId, THREE.Texture>()
function facade(style: StyleId) {
  const known = textures.get(style); if (known) return known
  const s = STYLES[style], canvas = document.createElement('canvas'), n = 128; canvas.width = canvas.height = n
  const c = canvas.getContext('2d')!, w = n * s.pane[0], h = n * s.pane[1], x = (n - w) / 2, y = (n - h) / 2 + 4
  c.fillStyle = s.wall; c.fillRect(0, 0, n, n); c.fillStyle = s.band; c.fillRect(0, 0, n, 9)
  const shade = c.createLinearGradient(0, y, 0, y + h); shade.addColorStop(0, s.glass); shade.addColorStop(1, new THREE.Color(s.glass).offsetHSL(0, 0, .1).getStyle())
  c.fillStyle = shade; c.fillRect(x, y, w, h); c.fillStyle = s.band; c.fillRect(x + w / 2 - 2, y, 4, h); c.fillRect(x - 3, y + h, w + 6, 5)
  const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8
  textures.set(style, texture); return texture
}

function walls(rings: Point[][], bottom: (p: Point) => number, base: number, top: number, bay: number) {
  const position: number[] = [], uv: number[] = [], skirt: number[] = []
  for (const source of rings) {
    const ring = area(source) > 0 ? [...source].reverse() : source
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]), bays = length < 2.2 ? 0 : Math.max(1, Math.round(length / bay)), v = (top - base) / FLOOR
      position.push(a[0], base, a[1], b[0], base, b[1], b[0], top, b[1], a[0], base, a[1], b[0], top, b[1], a[0], top, a[1])
      uv.push(0, 0, bays, 0, bays, v, 0, 0, bays, v, 0, v)
      const ya = Math.min(base, bottom(a)) - 1.5, yb = Math.min(base, bottom(b)) - 1.5
      skirt.push(a[0], ya, a[1], b[0], yb, b[1], b[0], base, b[1], a[0], ya, a[1], b[0], base, b[1], a[0], base, a[1])
    })
  }
  const make = (values: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); return g }
  const wall = make(position); wall.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return { wall, skirt: make(skirt) }
}

export interface Model { place: Place; group: THREE.Group; materials: THREE.MeshStandardMaterial[]; rings: Point[][]; center: Point; base: number; top: number }

function buildPlace(place: Place, data: MapData, ground: Ground): Model | null {
  const rings = place.rings ?? (place.osm ?? []).map(id => data.buildings.find(b => b.id === id)?.p).filter((ring): ring is Point[] => Boolean(ring))
  if (!rings.length) return null
  const group = new THREE.Group(), all = rings.flat(), style = STYLES[place.style]
  let base: number, top: number
  if (place.shape === 'mcc' || place.shape === 'bangmok') {
    const built = place.shape === 'mcc' ? buildMcc(rings[0], ground) : buildBangmok(rings[0], ground)
    group.add(...built.meshes); base = built.base; top = built.top
  } else {
    const levels = all.map(p => ground.at(...p)), low = Math.min(...levels), high = Math.max(...levels)
    base = low + (high - low) * .6; top = base + place.floors * FLOOR
    const b = new Builder()
    const block = (parts: Point[][], from: number, to: number, id: StyleId) => {
      const { wall, skirt } = walls(parts, p => ground.at(...p), from, to, STYLES[id].bay)
      group.add(new THREE.Mesh(wall, new THREE.MeshStandardMaterial({ map: facade(id), roughness: .8 })))
      b.add(skirt, new THREE.Color(STYLES[id].wall).multiplyScalar(.86).getStyle())
      for (const ring of parts) {
        b.add(new THREE.ShapeGeometry(toShape(ring)).rotateX(-Math.PI / 2).translate(0, to, 0), STYLES[id].roof)
        ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1]; b.box(Math.hypot(dx, dz) + .4, 1, .4, (p[0] + q[0]) / 2, to + .4, (p[1] + q[1]) / 2, STYLES[id].band, -Math.atan2(dz, dx)) })
      }
    }
    if (place.shape === 'stage') { // 넓은 아래 상자 위에 안쪽으로 물린 유리 층, 다시 큰 상자
      const inner = rings.map(ring => { const m = middle(ring); return ring.map(([x, z]): Point => [m[0] + (x - m[0]) * .93, m[1] + (z - m[1]) * .9]) })
      block(inner, base, base + 3 * FLOOR, 'glass'); block(rings, base + 3 * FLOOR, top, place.style)
      for (const ring of rings) b.volume(ring, base + 3 * FLOOR - .4, base + 3 * FLOOR, style.band)
    } else block(rings, base, top, place.style)
    if (place.shape === 'dome') for (const ring of rings) {
      const [x, z] = middle(ring), rise = place.floors > 2 ? 8 : 4, points: number[] = []
      const order = area(ring) > 0 ? [...ring].reverse() : ring
      order.forEach((p, i) => { const q = order[(i + 1) % order.length]; points.push(p[0], top + .9, p[1], q[0], top + .9, q[1], x, top + rise, z) })
      const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); roof.computeVertexNormals()
      b.add(roof, place.style === 'shed' ? '#e8ecec' : '#a58a78'); top += rise
    } else for (const ring of rings) {
      const m = middle(ring); if (inRing(...m, ring) && Math.abs(area(ring)) > 250) b.box(6, 2.6, 4.5, m[0], top + 1.3, m[1], style.band)
    }
    group.add(...b.finish())
  }
  const materials: THREE.MeshStandardMaterial[] = []
  group.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = object.receiveShadow = true; object.userData.place = place.id; materials.push(object.material as THREE.MeshStandardMaterial) } })
  const main = rings.reduce((a, b) => Math.abs(area(a)) >= Math.abs(area(b)) ? a : b)
  return { place, group, materials, rings, center: middle(main), base, top }
}

const ROAD: Record<string, number> = { primary: 15, secondary: 12, tertiary: 9, residential: 6, unclassified: 6, service: 5, pedestrian: 5, living_street: 5, footway: 2.4, steps: 2.4, path: 1.8, track: 2.6, cycleway: 2.4 }
const PALETTE = {
  human: { land: '#e3e1d6', site: '#c6d9a6', wood: '#8fb375', grass: '#a5c886' },
  nature: { land: '#bccb95', site: '#b2cb88', wood: '#86a86c', grass: '#acca82' },
}
const sum = (ring: Point[], c: CanvasRenderingContext2D, close = true) => { c.beginPath(); ring.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); if (close) c.closePath() }

/** 길·운동장·물은 지형 위에 그림으로 얹는다. 겹친 면이 깜빡이지 않고 그리기도 가볍다. */
function paint(campus: CampusId, data: MapData, pixels: number, skip: Point[][]) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = pixels
  const c = canvas.getContext('2d')!, span = data.box[2] - data.box[0], scale = pixels / span, p = PALETTE[campus]
  c.scale(scale, scale); c.translate(-data.box[0], -data.box[1]); c.lineJoin = c.lineCap = 'round'
  c.fillStyle = p.land; c.fillRect(data.box[0], data.box[1], span, span)
  const fill = (ring: Point[], color: string) => { sum(ring, c); c.fillStyle = color; c.fill() }
  for (const a of data.areas) if (['wood', 'scrub'].includes(a.k)) fill(a.p, p.wood)
  if (data.site) fill(data.site, p.site)
  for (const a of data.areas) if (['park', 'garden', 'grass', 'grassland', 'playground', 'farmland', 'allotments'].includes(a.k)) fill(a.p, p.grass)
  for (const a of data.areas) if (a.k === 'parking') fill(a.p, '#cfd1cf')
  const roads = [...data.roads].sort((a, b) => (ROAD[a.k] ?? 3) - (ROAD[b.k] ?? 3))
  for (const pass of [0, 1]) for (const road of roads) {
    const width = ROAD[road.k] ?? 3, walk = width < 3
    sum(road.p, c, false); c.lineWidth = width + (pass ? 0 : walk ? .8 : 1.6)
    c.strokeStyle = pass ? walk ? '#efe5cf' : '#fbfaf6' : walk ? '#d8cbb0' : '#c9c9c0'; c.stroke()
  }
  for (const a of data.areas) if (a.k === 'water') { fill(a.p, '#7fb4cf'); c.lineWidth = 1.5; c.strokeStyle = '#a9ccd8'; c.stroke() }
  for (const a of data.areas) if (a.k === 'track') fill(a.p, '#c9795c')
  for (const a of data.areas.filter(a => a.k === 'pitch').sort((a, b) => Number(Boolean(a.s)) - Number(Boolean(b.s)))) if (!skip.some(ring => inRing(...middle(a.p), ring))) {
    fill(a.p, a.s === 'soccer' ? '#6fae6c' : a.s === 'tennis' ? '#5b86a8' : a.s ? '#c98663' : '#d8c7a2')
    c.lineWidth = .5; c.strokeStyle = '#ffffffcc'; c.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; texture.flipY = false
  return texture
}

export interface World {
  scene: THREE.Group; ground: Ground; models: Map<string, Model>; blocked: (x: number, z: number) => boolean
  /** 걷는 중 이름표가 다른 건물 뒤에 가리는지 */
  covered: (eye: THREE.Vector3, model: Model) => boolean
  setYear: (year: number | null) => void; dispose: () => void
}
export function buildWorld(campus: CampusId, data: MapData, light: boolean): World {
  const scene = new THREE.Group(), ground = new Ground(data), models = new Map<string, Model>(), named = new Set<string>(), solid: { ring: Point[]; box: number[]; place?: Place }[] = []
  const solidify = (ring: Point[], place?: Place) => { const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]); solid.push({ ring, place, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }) }
  for (const place of placesOf(campus)) {
    const model = buildPlace(place, data, ground); if (!model) continue
    models.set(place.id, model); scene.add(model.group); model.rings.forEach(ring => solidify(ring, place)); place.osm?.forEach(id => named.add(id))
  }
  if (campus === 'nature') for (const id of ['778045609', '778045620']) named.add(id) // 직접 나눠 넣은 윤곽
  const natural = ground.heights.slice(), mcc = models.get('h-mcc')
  if (mcc) ground.lower(mcc.rings[0], mcc.base - .3)
  const carved = ground.heights.slice()

  // 땅
  const n = ground.cols, position = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), index: number[] = [], span = data.box[2] - data.box[0]
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, [x, z] = ground.point(i, j)
    position.set([x, ground.heights[k], z], k * 3); uv.set([(x - data.box[0]) / span, (z - data.box[1]) / span], k * 2)
    if (i < n - 1 && j < n - 1) index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1)
  }
  const landGeometry = new THREE.BufferGeometry(); landGeometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); landGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); landGeometry.setIndex(index); landGeometry.computeVertexNormals()
  const landTexture = paint(campus, data, light ? 2048 : 4096, mcc ? mcc.rings : [])
  const land = new THREE.Mesh(landGeometry, new THREE.MeshStandardMaterial({ map: landTexture, roughness: 1 })); land.receiveShadow = true; land.userData.ground = true; scene.add(land)

  // 주변 건물: 하나로 합쳐 옅은 색으로
  const parts: THREE.BufferGeometry[] = []
  data.buildings.forEach((building, i) => {
    if (named.has(building.id)) return
    solidify(building.p)
    const levels = building.p.map(p => ground.at(...p)), low = Math.min(...levels), top = levels.reduce((s, v) => s + v, 0) / levels.length + (building.h ?? 7 + i * 7 % 5)
    const g = new THREE.ExtrudeGeometry(toShape(building.p), { depth: top - low + 1.5, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, low - 1.5, 0); g.deleteAttribute('uv'); parts.push(g)
  })
  const around = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: '#d5d3ca', roughness: .95 })); parts.forEach(part => part.dispose())
  around.castShadow = around.receiveShadow = true; scene.add(around)

  const blocked = (x: number, z: number) => {
    const m = 6; if (x < data.box[0] + m || x > data.box[2] - m || z < data.box[1] + m || z > data.box[3] - m) return true
    return solid.some(({ ring, box, place }) => (!place || models.get(place.id)!.group.visible) && x > box[0] && x < box[2] && z > box[1] && z < box[3] && inRing(x, z, ring))
  }
  const covered = (eye: THREE.Vector3, target: Model) => {
    const dx = target.center[0] - eye.x, dz = target.center[1] - eye.z, dy = target.top + 5 - eye.y, steps = Math.ceil(Math.hypot(dx, dz) / 4), others = [...models.values()].filter(m => m !== target && m.group.visible)
    for (let i = 1; i < steps; i++) { const t = i / steps, x = eye.x + dx * t, z = eye.z + dz * t; if (others.some(m => m.top > eye.y + dy * t && m.rings.some(ring => inRing(x, z, ring)))) return true }
    return false
  }
  scene.add(...plantTrees(campus, data, ground, solid.map(s => s.ring), light))

  return {
    scene, ground, models, blocked, covered,
    setYear(year) {
      for (const { place, group, materials } of models.values()) {
        const state = year === null ? 'built' : stateAt(place, year)
        group.visible = state !== 'none'
        for (const material of materials) { material.transparent = state === 'unknown'; material.opacity = state === 'unknown' ? .35 : 1; material.needsUpdate = true }
      }
      around.material.transparent = year !== null; around.material.opacity = year === null ? 1 : .3; around.material.needsUpdate = true; around.castShadow = year === null
      const heights = mcc && !mcc.group.visible ? natural : carved
      if (mcc) {
        ground.heights.set(heights); const p = landGeometry.getAttribute('position'); for (let i = 0; i < heights.length; i++) p.setY(i, heights[i]); p.needsUpdate = true; landGeometry.computeVertexNormals()
      }
    },
    dispose() {
      landTexture.dispose()
      scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); (object.material as THREE.Material).dispose() } })
    },
  }
}

/** 나무 위치는 실제 조사값이 아니라 녹지 안에 흩뿌린 장식. */
function plantTrees(campus: CampusId, data: MapData, ground: Ground, buildings: Point[][], light: boolean) {
  const span = data.box[2] - data.box[0], size = Math.round(span / 2), canvas = document.createElement('canvas'); canvas.width = canvas.height = size
  const c = canvas.getContext('2d', { willReadFrequently: true })!; c.scale(.5, .5); c.translate(-data.box[0], -data.box[1])
  const draw = (ring: Point[], color: string, line: number, close = true) => { sum(ring, c, close); c.lineWidth = line; c.strokeStyle = c.fillStyle = color; if (close) c.fill(); if (line) c.stroke() }
  c.fillStyle = campus === 'nature' ? '#333' : '#000'; c.fillRect(data.box[0], data.box[1], span, span)
  if (campus === 'nature') draw(data.site, '#ccc', 0)
  for (const a of data.areas) if (['wood', 'scrub'].includes(a.k)) draw(a.p, '#fff', 0); else if (['park', 'garden', 'grass'].includes(a.k)) draw(a.p, '#666', 0)
  if (campus === 'human') draw(data.site, '#777', 0)
  for (const a of data.areas) if (['pitch', 'track', 'water', 'parking', 'farmland', 'allotments', 'playground'].includes(a.k)) draw(a.p, '#000', 9)
  for (const ring of buildings) draw(ring, '#000', 11)
  for (const road of data.roads) draw(road.p, '#000', (ROAD[road.k] ?? 3) + 6, false)
  const [gx, gz] = campuses[campus].gate.at; c.fillStyle = '#000'; c.fillRect(gx - 12, gz - 12, 24, 24) // 걷기 시작점은 비움
  const mask = c.getImageData(0, 0, size, size).data
  let seed = 7; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const spots: [number, number, number][] = [], tries = campus === 'nature' ? 32000 : 16000, limit = light ? 2200 : 7000
  for (let i = 0; i < tries && spots.length < limit; i++) {
    const x = data.box[0] + random() * span, z = data.box[1] + random() * span, chance = mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] / 255
    if (random() < chance * .55) spots.push([x, z, .75 + random() * .7])
  }
  const crown = new THREE.IcosahedronGeometry(2.7, 1).scale(1, 1.25, 1).translate(0, 5.4, 0), trunk = new THREE.CylinderGeometry(.22, .32, 3.4, 5).translate(0, 1.5, 0)
  const crowns = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), spots.length), trunks = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#8a7059', roughness: 1 }), spots.length)
  const matrix = new THREE.Matrix4(), color = new THREE.Color()
  spots.forEach(([x, z, s], i) => {
    matrix.makeScale(s, s, s).setPosition(x, ground.at(x, z) - .2, z); crowns.setMatrixAt(i, matrix); trunks.setMatrixAt(i, matrix)
    crowns.setColorAt(i, color.setHSL(.24 + (i * 13 % 10) / 150, .36, .33 + (i * 7 % 10) / 90))
  })
  crowns.castShadow = !light; return [crowns, trunks]
}
