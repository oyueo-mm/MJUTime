import * as THREE from 'three'
import { bodyOf, EYE, headOf, swing, tailOf, type Pose, type Vec } from './cat'
import type { Coat, Tone } from './coat'

/** 겹겹이 띄운 털. 안쪽 겹은 살, 바깥 겹으로 갈수록 성기다 */
export const LAYERS = 9
export function furs() {
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })
  skin.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 rest;attribute float fur;varying vec3 vRest;varying float vLayer;varying float vFur;`).replace('#include <begin_vertex>', `vLayer=float(gl_InstanceID)/${LAYERS - 1}.;vRest=rest;vFur=smoothstep(.001,.006,fur);
vec3 transformed=position+(objectNormal+vec3(0.,-.55,0.)*vLayer*vLayer)*vLayer*fur;`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest;varying float vLayer;varying float vFur;
float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+1.),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 q=vRest+4.;float strand=fn(q*vec3(900.,900.,420.))*.72+fn(q*vec3(300.,300.,110.))*.28;if(vLayer>.01&&strand<.24+vLayer*.5)discard;
diffuseColor.rgb*=mix(1.,.66+.4*vLayer,.25+.75*vFur)+.24*(fn(q*vec3(520.,520.,90.))-.5);}`)
  }
  return skin
}
const color = new THREE.Color()
/** memo를 주면 5mm마다 한 번만 칠해 두고 다른 자세에서도 꺼내 쓴다 */
export function paint(g: THREE.BufferGeometry, tone: (q: Vec, i: number) => Tone, memo?: Map<number, Tone>) {
  const rest = g.getAttribute('rest').array, n = rest.length / 3, out = new Uint8Array(n * 3)
  for (let i = 0; i < n; i++) { const q: Vec = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]]; let c: Tone | undefined; if (memo) { const key = (Math.round(q[0] * 200) + 128) * 65536 + (Math.round(q[1] * 200) + 128) * 256 + Math.round(q[2] * 200) + 128; c = memo.get(key); if (!c) memo.set(key, c = tone(q, i)) } else c = tone(q, i); out[i * 3] = c[0] * 255; out[i * 3 + 1] = c[1] * 255; out[i * 3 + 2] = c[2] * 255 }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3, true)); return g
}
/** 자리마다의 털 길이(m). 얼굴과 귀와 발은 짧다 */
const LENGTH = { body: ([, y, z]: Vec) => y < .06 ? .0028 : y < .14 ? .0045 : z > .17 ? .009 : .0075, head: ([x, y, z]: Vec) => y > .04 ? .0012 : z > .03 ? .0012 : .0012 + Math.min(1, (.03 - z) / .035) * .0045 + (y < -.02 ? .002 : 0) + (Math.abs(x) > .04 && y < .01 ? .0015 : 0), tail: () => .008 }
function grow(g: THREE.BufferGeometry, long: (q: Vec) => number) { const rest = g.getAttribute('rest'), out = new Float32Array(rest.count); for (let i = 0; i < rest.count; i++) out[i] = long([rest.getX(i), rest.getY(i), rest.getZ(i)]); g.setAttribute('fur', new THREE.BufferAttribute(out, 1)); return g }
const layered = (g: THREE.BufferGeometry, skin: THREE.Material) => { const m = new THREE.InstancedMesh(g, skin, LAYERS), I = new THREE.Matrix4(); for (let i = 0; i < LAYERS; i++) m.setMatrixAt(i, I); return m }

/** 눈, 코, 입, 수염 */
function features(coat: Coat, shut: boolean) {
  const at: number[] = [], tone: number[] = [], normal: number[] = []
  const put = (g: THREE.BufferGeometry, paint: (x: number, y: number, z: number) => string, m: THREE.Matrix4) => { const s = g.index ? g.toNonIndexed() : g, p = s.getAttribute('position'); const c = Array.from({ length: p.count }, (_, i) => paint(p.getX(i), p.getY(i), p.getZ(i))); s.applyMatrix4(m); const q = s.getAttribute('position'), n = s.getAttribute('normal'); for (let i = 0; i < q.count; i++) { at.push(q.getX(i), q.getY(i), q.getZ(i)); normal.push(n.getX(i), n.getY(i), n.getZ(i)); color.set(c[i]); tone.push(color.r, color.g, color.b) } g.dispose() }
  const M = (p: Vec, r: Vec, s: Vec) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)), { x, y, z, r } = EYE
  for (const s of [-1, 1]) {
    if (shut) put(new THREE.TorusGeometry(r * .85, .0011, 5, 14, Math.PI * .7).rotateZ(Math.PI * 1.15), () => '#1c1512', M([s * x, y + .0045, z + .0075], [-.18, s * .5, s * .22], [1, .7, 1]))
    else { put(new THREE.SphereGeometry(r, 18, 12), () => '#17110f', M([s * x, y, z], [-.12, s * .3, s * .22], [1.14, .92, .8])); put(new THREE.SphereGeometry(r, 28, 20), (a, b) => { const e = Math.hypot(a / r / .4, b / r / .8); return e < 1 ? '#0b0a0a' : e < 1.25 ? '#6f6a2c' : coat.eye }, M([s * x, y, z + .0014], [-.12, s * .3, s * .22], [1, .78, .8])); put(new THREE.SphereGeometry(.0017, 8, 6), () => '#ffffff', M([s * x + .0035, y + .004, z + .0098], [0, 0, 0], [1, 1, .5])) }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .2, long = .062 - Math.abs(i - 2) * .005; put(new THREE.CylinderGeometry(.00012, .0004, long, 3).translate(0, long / 2, 0), () => '#fbf8f2', M([s * .015, -.0155 + (2.5 - i) * .0022, .048], [-.25, 0, -s * (Math.PI / 2 - .12 + a)], [1, 1, 1])) }
    put(new THREE.CylinderGeometry(.0006, .0006, .0085, 4), () => '#5d4038', M([s * .0038, -.0185, .0572], [0, 0, s * 1.3], [1, 1, 1]))
  }
  put(new THREE.SphereGeometry(.0068, 14, 10), () => coat.nose, M([0, -.0085, .0578], [.45, 0, 0], [.86, .62, .5])); put(new THREE.CylinderGeometry(.0006, .0006, .006, 4), () => '#4a322c', M([0, -.0145, .057], [0, 0, 0], [1, 1, 1]))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); return g
}

/** 빚은 몸. 살집이 같은 고양이끼리는 색만 다르게 칠해 나눠 쓴다 */
export class Moulds {
  private readonly made = new Map<string, THREE.BufferGeometry>()
  take(key: string, pose: Pose, plump: number) { const name = `${plump}:${key}`; let g = this.made.get(name); if (!g) this.made.set(name, g = grow(bodyOf(pose, plump), LENGTH.body)); const own = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'rest', 'fur']) own.setAttribute(a, g.getAttribute(a)); own.setIndex(g.index); return own }
}
/** 고양이 한 마리의 겉. 자세가 바뀌면 몸을 새로 빚어 갈아 끼우고, 빚은 것은 두고 쓴다 */
export class Puppet {
  readonly group = new THREE.Group(); private readonly body: THREE.InstancedMesh; private readonly head: THREE.InstancedMesh; private readonly tail: THREE.InstancedMesh; readonly neck = new THREE.Group(); private readonly open: THREE.Mesh; private readonly shut: THREE.Mesh
  private readonly shapes = new Map<string, THREE.BufferGeometry>()
  private readonly memo = new Map<number, Tone>()
  constructor(private readonly moulds: Moulds, private readonly coat: Coat, skin: THREE.Material, wet: THREE.Material, first: Pose, key: string) {
    this.body = layered(this.mould(key, first), skin); this.head = layered(grow(paint(headOf(coat.cheek), coat.head), LENGTH.head), skin)
    const tail = tailOf(); this.tail = layered(grow(paint(tail, (q, i) => coat.tail(Math.floor(i / 9) / 22, q)), LENGTH.tail), skin); this.open = new THREE.Mesh(features(coat, false), wet); this.shut = new THREE.Mesh(features(coat, true), wet)
    for (const m of [this.body, this.head, this.tail]) { m.frustumCulled = false; m.receiveShadow = true }
    this.neck.add(this.head, this.open, this.shut); this.group.add(this.body, this.neck, this.tail); this.group.scale.setScalar(coat.size); this.pose(first, first.face, key)
  }
  private mould(key: string, pose: Pose) { let g = this.shapes.get(key); if (!g) this.shapes.set(key, g = paint(this.moulds.take(key, pose, this.coat.plump), this.coat.body, this.memo)); return g }
  has(key: string) { return this.shapes.has(key) }
  /** 몸은 key의 모양으로. 머리 각과 꼬리는 그때그때 */
  pose(pose: Pose, face: Vec, key: string, sway = 0, lift = 0) {
    this.body.geometry = this.mould(key, pose); this.neck.position.set(...pose.head); this.neck.rotation.set(face[1], face[0], face[2], 'YXZ')
    swing(this.tail.geometry, pose.tail.map((p, i): Vec => { const k = (i / 4) ** 1.6; return [p[0] + sway * k, p[1] + lift * k, p[2]] }), this.coat.brush)
  }
  eyes(open: boolean) { this.open.visible = open; this.shut.visible = !open }
  breathe(k: number) { this.body.scale.y = k }
  /** 털 겹의 수. 멀면 한 겹 */
  detail(layers: number) { for (const m of [this.body, this.head, this.tail]) m.count = layers }
  dispose() { this.shapes.forEach(g => g.dispose()); for (const m of [this.head, this.tail, this.open, this.shut]) m.geometry.dispose(); for (const m of [this.body, this.head, this.tail]) m.dispose() }
}
