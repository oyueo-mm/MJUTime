import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campuses, placesOf, stateAt, type CampusId, type Place, type Point } from './campus'
import { Builder, toShape } from './builder'
import { buildPlace, walls, type Model } from './buildings'
import { facade, STYLES } from './facade'
import { edgeDistance, Ground, inRing, middle, type MapData } from './geo'
import { paint, trace, ROAD } from './paint'
import { Paths, type Path } from './route'

export type { Model }
export interface World {
  scene: THREE.Group; ground: Ground; land: THREE.Mesh; models: Map<string, Model>; box: number[]
  /** 작은 지도에 쓰는 그림 */
  plan: HTMLCanvasElement
  blocked: (x: number, z: number) => boolean
  /** 걷는 중 이름표가 다른 건물 뒤에 가리는지 */
  covered: (eye: THREE.Vector3, model: Model) => boolean
  route: (from: string, to: string) => Path | null
  setYear: (year: number | null) => void; setLights: (level: number) => void; dispose: () => void
}
/** 두 건물이 한 윤곽으로 묶인 원본. 건물마다 직접 나눠 넣었다. */
const SPLIT = ['778045609', '778045620']

export function buildWorld(campus: CampusId, data: MapData, light: boolean): World {
  const scene = new THREE.Group(), ground = new Ground(data), models = new Map<string, Model>(), named = new Set<string>(campus === 'nature' ? SPLIT : []), solid: { ring: Point[]; box: number[]; place?: Place }[] = []
  const solidify = (ring: Point[], place?: Place) => { const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]); solid.push({ ring, place, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }) }
  for (const place of placesOf(campus)) {
    const model = buildPlace(place, data, ground); if (!model) continue
    models.set(place.id, model); scene.add(model.group); model.rings.forEach(ring => solidify(ring, place)); place.osm?.forEach(id => named.add(id))
  }
  const natural = ground.heights.slice(), mcc = models.get('h-mcc')
  if (mcc) ground.lower(mcc.rings[0], mcc.base - .3)
  const carved = ground.heights.slice()

  // 주변 건물: 하나로 합쳐 옅은 색으로
  const sides: THREE.BufferGeometry[] = [], roofs: THREE.BufferGeometry[] = [], tint = new THREE.Color()
  data.buildings.forEach((building, i) => {
    if (named.has(building.id)) return
    solidify(building.p)
    const levels = building.p.map(p => ground.at(...p)), low = Math.min(...levels), top = levels.reduce((s, v) => s + v, 0) / levels.length + (building.h ?? 7 + i * 7 % 5)
    const { wall, skirt } = walls([building.p], () => low, low - .2, top, STYLES.around.bay, i % 4 / 4); skirt.dispose()
    const roof = new THREE.ShapeGeometry(toShape(building.p)).rotateX(-Math.PI / 2).translate(0, top, 0).toNonIndexed(); roof.deleteAttribute('uv')
    tint.set(['#d9d5ca', '#d3d2cc', '#dcd3c6', '#cfd2d2', '#d8cfc4'][i % 5])
    for (const [g, k] of [[wall, 1], [roof, .97]] as const) { const count = g.getAttribute('position').count, values = new Float32Array(count * 3); for (let n = 0; n < count; n++) values.set([tint.r * k, tint.g * k, tint.b * k], n * 3); g.setAttribute('color', new THREE.BufferAttribute(values, 3)) }
    sides.push(wall); roofs.push(roof)
  })
  const town = facade('around').clone(), tops = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), around = [new THREE.Mesh(mergeGeometries(sides), town), new THREE.Mesh(mergeGeometries(roofs), tops)]
  ;[...sides, ...roofs].forEach(g => g.dispose()); around.forEach(mesh => { mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh) })

  // 땅
  const n = ground.cols, position = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), index: number[] = [], span = data.box[2] - data.box[0]
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, [x, z] = ground.point(i, j)
    position.set([x, ground.heights[k], z], k * 3); uv.set([(x - data.box[0]) / span, (z - data.box[1]) / span], k * 2)
    if (i < n - 1 && j < n - 1) index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1)
  }
  const landGeometry = new THREE.BufferGeometry(); landGeometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); landGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); landGeometry.setIndex(index); landGeometry.computeVertexNormals()
  const lamps = lampSpots(data, solid.map(s => s.ring)), painted = paint(campus, data, light ? 3072 : 4096, mcc ? mcc.rings : [], solid.map(s => s.ring), lamps)
  const landMaterial = new THREE.MeshStandardMaterial({ map: painted.map, emissiveMap: painted.glow, emissive: '#ffb95e', emissiveIntensity: 0, roughness: 1 })
  landMaterial.onBeforeCompile = shader => { // 가까이서도 밋밋하지 않게 잔 얼룩
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot=position.xz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSpot;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat green=smoothstep(.0,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));diffuseColor.rgb*=1.+(ns(vSpot*.07)-.5)*.2*green+(ns(vSpot*.9)-.5)*(.05+.14*green)+((ns(vSpot*5.)-.5)*(.06+.16*green)+(ns(vSpot*vec2(23.,17.))-.5)*(.07+.14*green))*smoothstep(60.,4.,vFogDepth);')
  }
  const land = new THREE.Mesh(landGeometry, landMaterial); land.receiveShadow = true; land.userData.ground = true; scene.add(land)
  // 지도 바깥: 안개 속으로 이어지는 땅
  const edge: number[] = [], rim: number[] = [], [cx, cz] = [(data.box[0] + data.box[2]) / 2, (data.box[1] + data.box[3]) / 2], mean = ground.heights.reduce((s, v) => s + v, 0) / ground.heights.length
  for (let i = 0; i < n - 1; i++) rim.push(i); for (let j = 0; j < n - 1; j++) rim.push(j * n + n - 1); for (let i = n - 1; i > 0; i--) rim.push((n - 1) * n + i); for (let j = n - 1; j > 0; j--) rim.push(j * n)
  const inner = (k: number) => [position[k * 3], position[k * 3 + 1] - .3, position[k * 3 + 2]], outer = (k: number) => [cx + (position[k * 3] - cx) * 5, mean, cz + (position[k * 3 + 2] - cz) * 5]
  rim.forEach((k, i) => { const m = rim[(i + 1) % rim.length]; edge.push(...inner(k), ...outer(m), ...outer(k), ...inner(k), ...inner(m), ...outer(m)) })
  const far = new THREE.BufferGeometry(); far.setAttribute('position', new THREE.Float32BufferAttribute(edge, 3)); far.setAttribute('normal', new THREE.Float32BufferAttribute(edge.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); scene.add(new THREE.Mesh(far, new THREE.MeshStandardMaterial({ color: painted.land, roughness: 1, side: THREE.DoubleSide })))
  for (const a of data.areas) if (a.k === 'water') {
    const y = Math.max(...a.p.map(p => ground.at(...p))) + .12
    const water = new THREE.Mesh(new THREE.ShapeGeometry(toShape(a.p)).rotateX(-Math.PI / 2).translate(0, y, 0), new THREE.MeshStandardMaterial({ color: '#4f8ea6', roughness: .12, metalness: .55 })); water.receiveShadow = true; scene.add(water)
  }

  const blocked = (x: number, z: number) => {
    const m = 6; if (x < data.box[0] + m || x > data.box[2] - m || z < data.box[1] + m || z > data.box[3] - m) return true
    return solid.some(({ ring, box, place }) => (!place || models.get(place.id)!.group.visible) && x > box[0] && x < box[2] && z > box[1] && z < box[3] && inRing(x, z, ring))
  }
  const covered = (eye: THREE.Vector3, target: Model) => {
    const dx = target.center[0] - eye.x, dz = target.center[1] - eye.z, dy = target.top + 5 - eye.y, steps = Math.ceil(Math.hypot(dx, dz) / 4), others = [...models.values()].filter(m => m !== target && m.group.visible)
    for (let i = 1; i < steps; i++) { const t = i / steps, x = eye.x + dx * t, z = eye.z + dz * t; if (others.some(m => m.top > eye.y + dy * t && m.rings.some(ring => inRing(x, z, ring)))) return true }
    return false
  }
  scene.add(...plantTrees(campus, data, ground, solid.map(s => s.ring), light), ...parkCars(data, ground, solid.map(s => s.ring)))
  if (campus === 'nature') scene.add(...stands(ground))
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.32, 6, 5).translate(0, 4.6, 0), new THREE.MeshBasicMaterial({ color: '#ffe2ad' }), lamps.length), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .1, 4.6, 5).translate(0, 2.3, 0), new THREE.MeshStandardMaterial({ color: '#5a646c', roughness: .6 }), lamps.length), matrix = new THREE.Matrix4()
  lamps.forEach(([x, z], i) => { matrix.makeTranslation(x, ground.at(x, z), z); bulbs.setMatrixAt(i, matrix); poles.setMatrixAt(i, matrix) }); scene.add(bulbs, poles)

  let paths: Paths | null = null
  const target = (id: string) => id === 'gate' ? campuses[campus].gate.at : models.get(id)!.rings
  return {
    scene, ground, land, models, blocked, covered, box: data.box, plan: painted.plan,
    route: (from, to) => (paths ??= new Paths(data, (x, z) => ground.at(x, z))).find(target(from), target(to)),
    setLights(level) {
      const set = (material: THREE.MeshStandardMaterial, glass: boolean) => { if (material.emissiveMap) material.emissiveIntensity = level * 1.05; else if (glass) material.emissiveIntensity = level * .3 }
      for (const { group } of models.values()) group.traverse(object => { if (object instanceof THREE.Mesh) set(object.material as THREE.MeshStandardMaterial, object.userData.glass) })
      town.emissiveIntensity = level * .6; landMaterial.emissiveIntensity = level * .62; bulbs.material.color.set(level ? '#ffe2ad' : '#dfe3e4')
    },
    setYear(year) {
      for (const { place, group, materials } of models.values()) {
        const state = year === null ? 'built' : stateAt(place, year); group.visible = state !== 'none'
        for (const material of materials) if (material.transparent !== (state === 'unknown')) { material.transparent = state === 'unknown'; material.opacity = state === 'unknown' ? .35 : 1; material.needsUpdate = true }
      }
      for (const mesh of around) { const past = year !== null; if (mesh.material.transparent !== past) { mesh.material.transparent = past; mesh.material.opacity = past ? .3 : 1; mesh.material.needsUpdate = true } mesh.castShadow = !past }
      if (mcc) {
        const heights = mcc.group.visible ? carved : natural; if (ground.heights[0] === heights[0] && ground.heights.every((v, i) => v === heights[i])) return
        ground.heights.set(heights); const p = landGeometry.getAttribute('position'); for (let i = 0; i < heights.length; i++) p.setY(i, heights[i]); p.needsUpdate = true; landGeometry.computeVertexNormals()
      }
    },
    dispose() {
      painted.map.dispose(); painted.glow.dispose()
      scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); (object.material as THREE.Material).dispose(); if (object instanceof THREE.InstancedMesh) object.dispose() } })
    },
  }
}

/** 캠퍼스 안 길가의 가로등. 위치는 장식. */
function lampSpots(data: MapData, buildings: Point[][]) {
  const spots: Point[] = []
  for (const road of data.roads) {
    const width = ROAD[road.k] ?? 3; let left = 14
    for (let i = 1; i < road.p.length; i++) {
      const [ax, az] = road.p[i - 1], [bx, bz] = road.p[i], d = Math.hypot(bx - ax, bz - az); if (!d) continue
      for (; left < d; left += 30) {
        const x = ax + (bx - ax) * left / d - (bz - az) / d * (width / 2 + 1), z = az + (bz - az) * left / d + (bx - ax) / d * (width / 2 + 1)
        if (inRing(x, z, data.site) && !buildings.some(ring => inRing(x, z, ring)) && !spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 20)) spots.push([x, z])
      }
      left -= d
    }
  }
  return spots
}

/** 주차장에 세운 차. 장식. */
function parkCars(data: MapData, ground: Ground, buildings: Point[][]) {
  const spots: [number, number, number][] = []; let seed = 31; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }
  for (const a of data.areas) if (a.k === 'parking') {
    let best = 0, angle = 0; a.p.forEach((p, i) => { const q = a.p[(i + 1) % a.p.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; angle = Math.atan2(q[1] - p[1], q[0] - p[0]) } })
    const [mx, mz] = middle(a.p), c = Math.cos(angle), s = Math.sin(angle), reach = Math.max(...a.p.map(p => Math.hypot(p[0] - mx, p[1] - mz)))
    for (let v = -reach, row = 0; v < reach; v += row++ % 2 ? 11 : 5.2) for (let u = -reach; u < reach; u += 2.7) {
      const x = mx + u * c - v * s, z = mz + u * s + v * c
      if (random() < .62 && inRing(x, z, a.p) && edgeDistance(x, z, a.p) > 2.6 && !buildings.some(ring => inRing(x, z, ring))) spots.push([x, z, angle])
    }
  }
  if (!spots.length) return []
  const body = new THREE.BoxGeometry(1.75, .75, 4.3).translate(0, .65, 0), cabin = new THREE.BoxGeometry(1.5, .6, 2.2).translate(0, 1.3, -.1), geometry = mergeGeometries([body, cabin])
  const cars = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: .35, metalness: .2 }), spots.length), matrix = new THREE.Matrix4(), color = new THREE.Color(), colors = ['#f4f5f5', '#e9ebec', '#2c3035', '#8d949a', '#c6cbce', '#3b4a63', '#8a2f2c', '#1f2226']
  spots.forEach(([x, z, angle], i) => { cars.setMatrixAt(i, matrix.makeRotationY(-angle).setPosition(x, ground.at(x, z), z)); cars.setColorAt(i, color.set(colors[Math.floor(random() * colors.length)])) })
  cars.castShadow = true; return [cars]
}

/** 운동장 서쪽 관중석. 단 수와 폭은 어림. */
function stands(ground: Ground) {
  const b = new Builder(), a: Point = [287, -244], c: Point = [352, -151], d = Math.hypot(c[0] - a[0], c[1] - a[1]), u: Point = [(c[0] - a[0]) / d, (c[1] - a[1]) / d], out: Point = [-u[1], u[0]], angle = -Math.atan2(u[1], u[0]), y = ground.at(330, -210)
  for (let row = 0; row < 6; row++) for (let part = 0; part < 5; part++) {
    const along = d * (part + .5) / 5, away = 3 + row * 1.5, x = a[0] + u[0] * along + out[0] * away, z = a[1] + u[1] * along + out[1] * away, h = .6 + row * .6
    b.box(d / 5 - 1.4, h + 2, 1.5, x, y + h / 2 - 1, z, '#d5d3ca', angle); b.box(d / 5 - 1.8, .12, .7, x, y + h + .06, z, part === 2 ? '#e8b54a' : part % 2 ? '#5f9a72' : '#5b86b4', angle)
  }
  return b.finish().map(mesh => { mesh.castShadow = mesh.receiveShadow = true; return mesh })
}

/** 나무 위치는 실제 조사값이 아니라 녹지 안에 흩뿌린 장식. */
function plantTrees(campus: CampusId, data: MapData, ground: Ground, buildings: Point[][], light: boolean) {
  const span = data.box[2] - data.box[0], size = Math.round(span / 2), canvas = document.createElement('canvas'); canvas.width = canvas.height = size
  const c = canvas.getContext('2d', { willReadFrequently: true })!; c.scale(.5, .5); c.translate(-data.box[0], -data.box[1])
  const draw = (ring: Point[], color: string, line: number, close = true) => { trace(ring, c, close); c.lineWidth = line; c.strokeStyle = c.fillStyle = color; if (close) c.fill(); if (line) c.stroke() }
  c.fillStyle = campus === 'nature' ? '#333' : '#000'; c.fillRect(data.box[0], data.box[1], span, span)
  if (campus === 'nature') draw(data.site, '#aaa', 0)
  for (const a of data.areas) if (['wood', 'scrub'].includes(a.k)) draw(a.p, '#fff', 0); else if (['park', 'garden', 'grass'].includes(a.k)) draw(a.p, '#666', 0)
  if (campus === 'human') draw(data.site, '#777', 0)
  for (const a of data.areas) if (['pitch', 'track', 'water', 'parking', 'farmland', 'allotments', 'playground'].includes(a.k)) draw(a.p, '#000', a.k === 'track' ? 30 : 9)
  for (const ring of buildings) draw(ring, '#000', 11)
  for (const road of data.roads) draw(road.p, '#000', (ROAD[road.k] ?? 3) + 6, false)
  const [gx, gz] = campuses[campus].gate.at; c.fillStyle = '#000'; c.fillRect(gx - 12, gz - 12, 24, 24) // 걷기 시작점은 비움
  const mask = c.getImageData(0, 0, size, size).data
  let seed = 7; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const spots: [number, number, number][][] = [[], []], tries = campus === 'nature' ? 32000 : 16000, limit = light ? 3000 : 7500
  for (let i = 0, count = 0; i < tries && count < limit; i++) {
    const x = data.box[0] + random() * span, z = data.box[1] + random() * span, chance = mask[(Math.floor((z - data.box[1]) / 2) * size + Math.floor((x - data.box[0]) / 2)) * 4] / 255
    if (random() < chance * .55) { spots[random() < (chance > .8 ? .4 : .16) ? 1 : 0].push([x, z, .7 + random() * .75]); count++ }
  }
  const tone = (g: THREE.BufferGeometry, color: string) => { const { r, g: green, b } = new THREE.Color(color), count = g.getAttribute('position').count, values = new Float32Array(count * 3); for (let i = 0; i < count; i++) values.set([r, green, b], i * 3); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(values, 3)); return g }
  const blob = (r: number, x: number, y: number, z: number, color: string) => tone(new THREE.IcosahedronGeometry(r, 0).scale(1, 1.08, 1).rotateY(x + y).translate(x, y, z), color)
  const leafy = mergeGeometries([blob(2.5, 0, 5.2, 0, '#ffffff'), blob(1.8, 1.4, 4.3, .7, '#e2e2e2'), blob(1.7, -1.1, 4.1, -1, '#d4d4d4'), tone(new THREE.CylinderGeometry(.2, .32, 3.2, 4, 1, true).toNonIndexed().translate(0, 1.4, 0), '#9c6d4a')])
  const pine = mergeGeometries([[2.5, 4, 3.6], [1.9, 3.6, 5.7], [1.2, 3.2, 7.7]].map(([r, h, y], i) => tone(new THREE.ConeGeometry(r, h, 6, 1, true).toNonIndexed().rotateY(i).translate(0, y, 0), ['#d9d9d9', '#eeeeee', '#ffffff'][i])).concat(tone(new THREE.CylinderGeometry(.18, .3, 2.2, 4, 1, true).toNonIndexed().translate(0, 1, 0), '#8a5b3c')))
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  return [leafy, pine].map((geometry, kind) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), spots[kind].length)
    spots[kind].forEach(([x, z, s], i) => {
      matrix.compose(new THREE.Vector3(x, ground.at(x, z) - .2, z), turn.setFromAxisAngle(up, i * 2.4), new THREE.Vector3(s, s * (.9 + i * 7 % 5 / 14), s)); mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, kind ? color.setHSL(.36 + i % 7 / 120, .3, .24 + i * 5 % 9 / 110) : color.setHSL(.22 + i * 13 % 11 / 130, .4, .35 + i * 7 % 10 / 85))
    })
    mesh.castShadow = !light; mesh.receiveShadow = true; return mesh
  })
}
