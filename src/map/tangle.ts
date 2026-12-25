import * as THREE from 'three'
import type { Point } from './campus'
import { wander } from './climb'
import { edgeDistance, inRing } from './geo'
import type { Kind } from './trees'
import { depth, type Step } from './ways'
import type { World } from './world'

/** 가장 좁은 쪽 너비. 계단과 다리는 좁고 마당은 넓다 */
const narrow = (ring: Point[]) => Math.min(...ring.map((a, i) => { const c = ring[(i + 1) % ring.length], d = Math.hypot(c[0] - a[0], c[1] - a[1]); if (d < .5) return Infinity; const off = ring.map(p => ((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / d); return Math.max(...off) - Math.min(...off) }))
export interface Tangle { kind: Kind; at: Point; size: number; where: string; deep: number; spots: number }
const SIDE = 40, CELL = .2, LAYERS = 3
/** 위에서 본 색(선형)이 풀이나 흙인지. 심어 둔 화단과 비탈은 길이 아니다 */
const planted = (r: number, g: number, b: number) => b < g * .8 && g > r * .82 || b < g * .62

/**
 * 다리, 계단, 좁은 단, 길 한가운데, 문 앞에 몸이 걸리는 나무와 떨기를 모두 찾는다. 시험에서만 부른다.
 * 정문에서 걸어서 닿는 자리만 본다. 풀빛이나 흙빛인 단은 화단으로 보고 넘어간다. deep은 몸에 드는 깊이(m), spots는 걸리는 자리 수(0.5m 칸)
 */
export function tangles(world: World, renderer: THREE.WebGLRenderer, site: Point[], start: Point, lanes: { p: Point[]; w: number }[]): Tangle[] {
  const loose = world.scene.children.filter(o => o.name === 'trees'), stands = world.plants
  const cells = new Map<string, number[]>(), key = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`; stands.forEach((t, i) => { const k = key(t.x, t.z), cell = cells.get(k); if (cell) cell.push(i); else cells.set(k, [i]) })
  const reach = wander(world, start, site), found = new Map<string, Tangle>(), near = (x: number, z: number) => inRing(x, z, site) || edgeDistance(x, z, site) < 20
  /** 그 자리에 걸리는 것들 */
  const hits = ([x, y, z]: Step, crown = false) => { const out: [number, number][] = []; for (const a of [-8, 0, 8]) for (const c of [-8, 0, 8]) for (const i of cells.get(key(x + a, z + c)) ?? []) { const deep = depth(stands[i], [x, y, z], crown); if (deep > .3 && !(stands[i].y > y - .1 && world.blocked(stands[i].x, stands[i].z, y))) out.push([i, deep]) } /* 화분과 돋운 화단에 심은 것은 둔다 */ return out }
  const note = (where: string, list: [number, number][]) => { for (const [i, deep] of list) { const t = stands[i], k = `${i} ${where}`, old = found.get(k); if (old) { old.deep = Math.max(old.deep, deep); old.spots++ } else found.set(k, { kind: t.kind, at: [+t.x.toFixed(1), +t.z.toFixed(1)], size: +t.s.toFixed(2), where, deep, spots: 1 }) } }
  // 다리, 계단, 단: 걸리는 자리를 먼저 모으고 그곳 바닥 색만 본다
  const tiles = new Map<string, { step: Step; list: [number, number][] }[]>()
  for (const d of world.decks) { if (narrow(d.ring) > 6) continue; for (let x = d.box[0] + .25; x < d.box[2]; x += .5) for (let z = d.box[1] + .25; z < d.box[3]; z += .5) {
    if (!near(x, z) || !inRing(x, z, d.ring) || edgeDistance(x, z, d.ring) < .2) continue
    const y = d.at(x, z); if (world.floor(x, z, y) > y + .05) continue; const list = hits([x, y, z]); if (!list.length || world.blocked(x, z, y) || !reach([x, z], y)) continue
    const k = `${Math.floor(x / SIDE)},${Math.floor(z / SIDE)}`, tile = tiles.get(k); if (tile) tile.push({ step: [x, y, z], list }); else tiles.set(k, [{ step: [x, y, z], list }])
  } }
  const n = Math.round(SIDE / CELL), target = new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), above = new THREE.DataTexture(new Float32Array(n * n * 4), n, n, THREE.RGBAFormat, THREE.FloatType)
  const paint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { above: { value: above }, peel: { value: 0 } }, vertexShader: 'attribute vec3 color;varying float y;varying vec3 tone;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;tone=color;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'uniform sampler2D above;uniform float peel;varying float y;varying vec3 tone;void main(){if(peel>.5&&y>texelFetch(above,ivec2(gl_FragCoord.xy),0).r-.05)discard;gl_FragColor=vec4(y,tone);}' })
  const scene = new THREE.Scene(), home = world.scene.parent, seen = loose.map(o => o.visible), camera = new THREE.OrthographicCamera(-SIDE / 2, SIDE / 2, SIDE / 2, -SIDE / 2, 1, 1200); loose.forEach(o => { o.visible = false }); scene.add(world.scene); scene.overrideMaterial = paint
  for (const [k, steps] of tiles) {
    const [i, j] = k.split(',').map(Number), mid: Point = [(i + .5) * SIDE, (j + .5) * SIDE], layers: Float32Array[] = []; camera.position.set(mid[0], 900, mid[1]); camera.up.set(0, 0, -1); camera.lookAt(mid[0], 0, mid[1]); camera.updateMatrixWorld()
    for (let l = 0; l < LAYERS; l++) { paint.uniforms.peel.value = l; const out = new Float32Array(n * n * 4); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, n, n, out); layers.push(out); (above.image.data as Float32Array).set(out); above.needsUpdate = true }
    for (const { step: [x, y, z], list } of steps) {
      const at = (Math.floor((mid[1] + SIDE / 2 - z) / CELL) * n + Math.floor((x - mid[0] + SIDE / 2) / CELL)) * 4, top = layers.map(l => l.subarray(at, at + 4)).reduce((a, c) => Math.abs(c[0] - y) < Math.abs(a[0] - y) ? c : a)
      if (Math.abs(top[0] - y) < .35 && !planted(top[1], top[2], top[3])) note('단', list)
    }
  }
  renderer.setRenderTarget(null); home?.add(world.scene); loose.forEach((o, i) => { o.visible = seen[i] }); target.dispose(); above.dispose(); paint.dispose()
  // 길 한가운데. 길 줄이 어긋나 화단을 지나는 곳은 바닥 그림의 색으로 가려낸다
  const plan = world.plan, ink = plan.getContext('2d')!.getImageData(0, 0, plan.width, plan.height).data, [bx, bz, ex] = world.box, dot = plan.width / (ex - bx), line2 = (v: number) => (v / 255) ** 2.2
  const green = (x: number, z: number) => { const at = (Math.floor((z - bz) * dot) * plan.width + Math.floor((x - bx) * dot)) * 4; return planted(line2(ink[at]), line2(ink[at + 1]), line2(ink[at + 2])) }
  for (const { p: line, w } of lanes) for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), half = Math.min(.5, w / 4); for (let s = 0; s < d; s += .5) for (const o of [-half, 0, half]) { const x = a[0] + (c[0] - a[0]) * s / d - (c[1] - a[1]) / d * o, z = a[1] + (c[1] - a[1]) * s / d + (c[0] - a[0]) / d * o, y = world.ground.at(x, z); if (!near(x, z) || world.floor(x, z, y) > y + .05 || green(x, z)) continue; const list = hits([x, y, z]); if (list.length && !world.blocked(x, z, y) && reach([x, z], y)) note('길', list) } }
  for (const { ring, at } of world.ways) { const xs = ring.map(c => c[0]), zs = ring.map(c => c[1]); for (let x = Math.min(...xs) + .1; x < Math.max(...xs); x += .3) for (let z = Math.min(...zs) + .1; z < Math.max(...zs); z += .3) if (inRing(x, z, ring) && edgeDistance(x, z, ring) > .15) note('다리·계단·문', hits([x, at(x, z), z], true)) }
  return [...found.values()].filter(t => t.spots >= 3).map(t => ({ ...t, deep: +t.deep.toFixed(2) })).sort((a, b) => b.spots - a.spots)
}
