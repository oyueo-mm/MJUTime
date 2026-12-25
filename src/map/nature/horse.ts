import * as THREE from 'three'
import { Builder } from '../builder'
import type { Kit } from '../yards'
import { FAR } from './horse-far'

/** 백마상. 조각은 scripts/map/horse.py가 한 덩어리로 뽑아 둔 것(가까이 4만 6천, 멀리 2천 세모꼴)이고 여기서는 읽어 세운다.
 *  비율은 공개 사진 다섯 장과 거리뷰 네 방향에서 쟀다. 왼쪽 옆구리와 공 뒷면, 구름 자락 모양은 어림 */
const R = .74, LO = [-4.15, -2.12, -1.35], SPAN = [5.65, 6.07, 2.7]
function read(raw: ArrayBuffer): THREE.BufferGeometry {
  const [n, m] = new Uint32Array(raw, 0, 2), q = new Uint16Array(raw, 8, n * 3), dim = new Uint8Array(raw, 8 + n * 6, n), t = new Uint16Array(raw, (8 + n * 7 + 3) & ~3, m * 3), p = new Float32Array(n * 3), c = new Float32Array(n * 3)
  // 움푹한 곳은 어둡고 조금 누렇다
  for (let i = 0; i < n * 3; i++) { p[i] = (LO[i % 3] + q[i] / 65535 * SPAN[i % 3]) * R; c[i] = (dim[Math.floor(i / 3)] / 255) ** [1, 1.05, 1.18][i % 3] }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(t, 1)); g.computeVertexNormals(); return g
}

/** 돌 결: 잔 알갱이와 옅은 빗물 자국 */
function grain(stone: THREE.MeshStandardMaterial) {
  stone.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRock;
float speck(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }
float cloudy(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(speck(i), speck(i + vec3(1,0,0)), f.x), mix(speck(i + vec3(0,1,0)), speck(i + vec3(1,1,0)), f.x), f.y), mix(mix(speck(i + vec3(0,0,1)), speck(i + vec3(1,0,1)), f.x), mix(speck(i + vec3(0,1,1)), speck(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float close = clamp(1. - length(vViewPosition) / 14., 0., 1.);
diffuseColor.rgb *= 1. + (speck(vRock * 160.) - .5) * .14 * close;
diffuseColor.rgb *= mix(vec3(1.), vec3(.86, .85, .8), smoothstep(.52, .85, cloudy(vRock * vec3(5., 1.1, 5.)) * .65 + cloudy(vRock * 2.3) * .35));`)
  }
  stone.customProgramCacheKey = () => 'horse'; return stone
}

export function whiteHorse(k: Kit, x: number, z: number, yaw: number) {
  const y = k.y(x, z), H = 1.3, foot = y + H + .3, c = Math.cos(yaw), s = Math.sin(yaw), b = k.b, fine = new Builder(), at = (a: number, h: number, e: number): [number, number, number] => [x + c * a + s * e, foot + h, z - s * a + c * e]
  // 돌 화단: 엇갈려 쌓은 회색 돌, 갓돌, 풀밭
  k.solid(x, z, 9.6, 5.6, yaw, y + H, y - 1); b.box(9.6, H + .6, 5.6, x, y + H / 2 - .3, z, '#6f7476', yaw)
  for (let row = 0; row < 4; row++) for (const [long, deep, turn] of [[9.6, 5.6, 0], [5.6, 9.6, Math.PI / 2]] as const) for (const side of [-1, 1]) { const w = .8; for (let i = row % 2 ? -.5 : 0; i < long / w; i++) { const p0 = Math.max(0, i * w) + .012, p1 = Math.min(long, (i + 1) * w) - .012; if (p1 - p0 < .05) continue; const u = (p0 + p1) / 2 - long / 2, v = side * (deep / 2 + .012), a = turn ? v : u, e = turn ? u : v, [px, , pz] = at(a, 0, e); fine.box(turn ? .06 : p1 - p0, .3, turn ? p1 - p0 : .06, px, y + .16 + row * .325, pz, ['#8f9496', '#878c8f', '#969b9c', '#8b9092'][(Math.floor(i + 1) * 7 + row * 3 + (side > 0 ? 1 : 0)) % 4], yaw) } }
  for (const [w, d, a, e] of [[9.86, .4, 0, 2.7], [9.86, .4, 0, -2.7], [.4, 5.02, 4.73, 0], [.4, 5.02, -4.73, 0]]) { const [px, , pz] = at(a, 0, e); b.box(w, .1, d, px, y + H + .02, pz, '#a6aaaa', yaw) }
  b.box(9.08, .1, 5.02, x, y + H + .02, z, '#7b9b4c', yaw)
  for (let i = 0; i < 420; i++) { const a = (i * .618034 % 1 - .5) * 8.9, e = (i * .754877 % 1 - .5) * 4.8; if (Math.abs(a) < 3.1 && Math.abs(e) < 1.85) continue; const h = .12 + i % 5 * .035, [px, , pz] = at(a, 0, e); fine.add(new THREE.ConeGeometry(.03, h, 3, 1, true).rotateX((i % 7 - 3) * .1).rotateY(i).translate(px, y + H + .07 + h / 2, pz), ['#7a9a4a', '#84a34f', '#71914a'][i % 3]) }
  { const close = new THREE.LOD(), parts = new THREE.Group(); for (const mesh of fine.finish()) { mesh.castShadow = false; mesh.receiveShadow = true; mesh.position.sub(new THREE.Vector3(x, y, z)); parts.add(mesh) } close.position.set(x, y, z); close.addLevel(parts, 0); close.addLevel(new THREE.Object3D(), 70, .08); k.out.push(close) } // 돌 이음과 풀잎은 가까이서만
  // 검은 돌판과 하얀 굽
  b.box(6, .2, 3.5, x, foot - .16, z, '#24282b', yaw); b.box(5.84, .05, 3.34, x, foot - .04, z, '#33393d', yaw); for (const a of [-1.46, 0, 1.46]) { const [px, , pz] = at(a, 0, 0); b.box(.02, .052, 3.34, px, foot - .038, pz, '#5a6166', yaw) } b.box(4.36, .12, 2.3, x, foot + .05, z, '#d6d1c4', yaw)
  // 사다리꼴 받침: 아래위 두 토막
  const block = (y0: number, y1: number, tone: string) => { const edge = (h: number, sa: number, se: number) => at(sa * (2.04 - h * .43), h, se * (1.02 - h * .44)), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, faces: [number, number, number][][] = q.map(([a, e], i) => { const [d, f] = q[(i + 1) % 4]; return [edge(y0, d, f), edge(y0, a, e), edge(y1, a, e), edge(y1, d, f)] }); faces.push(q.map(([a, e]) => edge(y1, a, e)).reverse()); const v = faces.flatMap(([p, o, r, t]) => [p, o, r, p, r, t]).flat(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, tone) }
  block(.1, .56, '#d8d2c4'); block(.556, .575, '#a59f92'); block(.571, .86, '#dad4c7'); { const [px, , pz] = at(-1.9, 0, 0); b.box(.03, .16, .3, px, foot + .36, pz, '#3f4344', yaw) }
  // 말과 공과 구름
  const low = read(Uint8Array.from(atob(FAR), ch => ch.charCodeAt(0)).buffer), stone = grain(new THREE.MeshStandardMaterial({ color: '#dad2c1', vertexColors: true, roughness: .92 })), near = new THREE.Mesh(low, stone), far = new THREE.Mesh(low, stone), lod = new THREE.LOD()
  for (const mesh of [near, far]) mesh.castShadow = mesh.receiveShadow = true
  lod.addLevel(near, 0); lod.addLevel(far, 48, .08); lod.position.set(...at(1.05, 2.29, 0)); lod.rotation.y = yaw; k.out.push(lod); k.solid(x, z, 4, 2.1, yaw, foot + 4.6, y)
  if (typeof window !== 'undefined') void fetch(new URL('./horse.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))).then(raw => { near.geometry = read(raw) }).catch(() => { /* 못 받으면 멀리서 보는 꼴 그대로 */ })
}
