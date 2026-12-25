import * as THREE from 'three'
import type { Point } from './campus'
import { glassy, smoke } from './glass'
import { grained } from './grain'
import { lamp } from './skin'

export const toShape = (ring: Point[]) => new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))
/** 유리로 다루는 색. 낮엔 하늘을 비추고 밤엔 안에서 불이 켜진다. */
const GLASS = new Set(['#7fb2b4', '#5f868c', '#3d6167', '#7fb4d0', '#8cc0c4', '#8fb4c4',
  '#53686a', '#6f8789', '#53757b', '#54777a', '#5d8286', '#8ab3b6', '#4a716c', '#7fa0a6', '#5f8a87', '#7fa5a4', '#6d8f92', '#5b858a', '#64878c', '#5f8a8c', '#6f9d99', '#5f8f98', '#58747a', '#93b3b6', '#6f8f96', '#7fa8a8', '#6f9b98', '#648d8c', '#4b6166', '#8fbfb8', '#5a7574'])
export const glow = '#ffcf8a'

/** 자연석: 비스듬한 켜와 흰 줄, 이끼 낀 윗면을 자리마다 계산한다 */
function rock() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock;varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock=(modelMatrix*vec4(position,1.)).xyz;vUp=normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRock;varying vec3 vUp;
float rh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p=vRock;float e=length(fwidth(p)),near=1.-smoothstep(.03,.2,e);
  float bed=dot(p,vec3(.75,1.45,.55))+rn(p*.6)*1.9,grain=rn(vec3(bed*6.,p.xz*.8)),fine=rn(p*11.);
  float vein=(1.-smoothstep(.0,.028+e*1.6,abs(fract(bed*.85+rn(p*2.1)*.35)-.5)))*smoothstep(.45,.75,rn(p*1.1+4.)),crack=(1.-smoothstep(.0,.045+e*2.,abs(fract(bed*.5+rn(p*.9+7.)*.5)-.5)))*smoothstep(.3,.6,rn(p*.7+11.));
  vec3 c=diffuseColor.rgb*(.72+.4*rn(p*.7)+.34*(grain-.5)+.24*(fine-.5)*near);c=mix(c,vec3(.66,.66,.64),vein*.55*near);c*=1.-.55*crack*near;
  float moss=smoothstep(.45,.95,normalize(vUp).y)*smoothstep(.35,.7,rn(p*1.9+2.));diffuseColor.rgb=mix(c,vec3(.2,.27,.1),moss*.6); }`)
  }
  m.customProgramCacheKey = () => 'rock'; return m
}
/** 한 변이 1인 상자: 꼭짓점 36개의 자리와 바깥쪽 */
const CUBE = /* @__PURE__ */ (() => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); return { at: g.getAttribute('position').array, out: g.getAttribute('normal').array } })()
interface Part { at: Float32Array; out: Float32Array; tint: THREE.Color }
/** 색을 꼭짓점에 담아 건물마다 한두 번만 그리는 조립기. */
export class Builder {
  private readonly parts: Record<'solid' | 'glass' | 'rock', Part[]> = { solid: [], glass: [], rock: [] }
  private readonly tints = new Map<string, { kind: 'solid' | 'glass' | 'rock'; tint: THREE.Color }>()
  /** 색 앞에 rock을 붙이면 돌결을 입고('rock#8d918d'), glass를 붙이면 무슨 색이든 유리가 된다('glass#4a5f64') */
  private put(at: Float32Array, out: Float32Array, paint: string) {
    let look = this.tints.get(paint)
    if (!look) { const stone = paint.startsWith('rock'), clear = paint.startsWith('glass'), color = stone ? paint.slice(4) : clear ? paint.slice(5) : paint, pane = clear || GLASS.has(color); this.tints.set(paint, look = { kind: stone ? 'rock' : pane ? 'glass' : 'solid', tint: pane ? smoke(color) : new THREE.Color(color) }) }
    this.parts[look.kind].push({ at, out, tint: look.tint })
  }
  add(geometry: THREE.BufferGeometry, paint: string) {
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals()
    const at = geometry.getAttribute('position').array as Float32Array, out = geometry.getAttribute('normal').array as Float32Array, index = geometry.index?.array; if (!index) { this.put(at, out, paint); return }
    const at2 = new Float32Array(index.length * 3), out2 = new Float32Array(index.length * 3)
    for (let i = 0, k = 0; i < index.length; i++) { const from = index[i] * 3; for (let c = 0; c < 3; c++, k++) { at2[k] = at[from + c]; out2[k] = out[from + c] } }
    this.put(at2, out2, paint)
  }
  /** 가장 많이 쓰는 모양이라 BoxGeometry를 거치지 않고 바로 적는다. 꼭짓점 차례는 같다. hide는 안 그릴 면: 24면 앞(+z), 30이면 뒤(-z) */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, angle = 0, hide: 24 | 30 | 36 = 36) {
    const size = hide < 36 ? 90 : 108, at = new Float32Array(size), out = new Float32Array(size), c = Math.cos(angle), s = Math.sin(angle)
    for (let i = 0; i < size; i += 3) {
      const k = i < hide * 3 ? i : i + 18, px = CUBE.at[k] * w, pz = CUBE.at[k + 2] * d, nx = CUBE.out[k], nz = CUBE.out[k + 2]
      at[i] = c * px + s * pz + x; at[i + 1] = CUBE.at[k + 1] * h + y; at[i + 2] = c * pz - s * px + z
      out[i] = c * nx + s * nz; out[i + 1] = CUBE.out[k + 1]; out[i + 2] = c * nz - s * nx
    }
    this.put(at, out, color)
  }
  volume(shape: Point[] | THREE.Shape, bottom: number, top: number, color: string) {
    if (Array.isArray(shape) && shape.length < 3) return
    this.add(new THREE.ExtrudeGeometry(Array.isArray(shape) ? toShape(shape) : shape, { depth: top - bottom, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, bottom, 0), color)
  }
  /** 아래와 위 윤곽이 다른 덩어리(벌어지는 벽) */
  loft(lower: Point[], upper: Point[], bottom: number, top: number, color: string) {
    const values: number[] = []
    lower.forEach((a, i) => { const j = (i + 1) % lower.length, b = lower[j], c = upper[j], d = upper[i]; values.push(a[0], bottom, a[1], b[0], bottom, b[1], c[0], top, c[1], a[0], bottom, a[1], c[0], top, c[1], d[0], top, d[1]) })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(values, 3)); g.computeVertexNormals(); this.add(g, color)
  }
  /** floor를 주면 땅에 묻혀 보일 일이 없는 밑면을 버린다 */
  finish(floor?: (x: number, z: number) => number) {
    const meshes = (['solid', 'glass', 'rock'] as const).filter(kind => this.parts[kind].length).map(kind => {
      const list = this.parts[kind], size = list.reduce((sum, part) => sum + part.at.length, 0), at = new Float32Array(size), out = new Float32Array(size), tone = new Float32Array(size); let k = 0
      for (const part of list) { at.set(part.at, k); out.set(part.out, k); const { r, g, b } = part.tint; for (const end = k + part.at.length; k < end; k += 3) { tone[k] = r; tone[k + 1] = g; tone[k + 2] = b } }
      const merged = new THREE.BufferGeometry(); for (const [name, array] of [['position', at], ['normal', out], ['color', tone]] as const) merged.setAttribute(name, new THREE.BufferAttribute(array, 3))
      if (floor) unbury(merged, floor)
      const mesh = new THREE.Mesh(merged, kind === 'rock' ? rock() : kind === 'glass' ? glassy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, emissive: glow, emissiveIntensity: 0 }), lamp) : grained(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })))
      mesh.userData.glass = kind === 'glass'; return mesh
    })
    this.parts.solid = []; this.parts.glass = []; this.parts.rock = []; return meshes
  }
}
function unbury(g: THREE.BufferGeometry, floor: (x: number, z: number) => number) {
  const p = g.getAttribute('position').array, n = g.getAttribute('normal').array, keep: number[] = [], sunk = (i: number) => p[i + 1] < floor(p[i], p[i + 2]) - .03
  for (let i = 0; i < p.length; i += 9) if (n[i + 1] > -.99 || !(sunk(i) && sunk(i + 3) && sunk(i + 6))) keep.push(i)
  if (keep.length * 9 === p.length) return
  for (const name of Object.keys(g.attributes)) { const from = g.getAttribute(name).array as Float32Array, to = new Float32Array(keep.length * 9); for (let k = 0; k < keep.length; k++) for (let c = 0; c < 9; c++) to[k * 9 + c] = from[keep[k] + c]; g.setAttribute(name, new THREE.BufferAttribute(to, 3)) }
}
