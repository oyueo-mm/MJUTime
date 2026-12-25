import * as THREE from 'three'

/** 걷는 눈 둘레 잔디밭에 세우는 풀잎. 땅 그림의 색과 결 위에 서서 가장자리를 가린다. 멀어지면 키가 줄어 땅에 묻힌다. */
const REACH = 8.5, GAP = .17, BLADES = 6
const hash = (i: number, j: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0 }
export class Tufts {
  readonly mesh: THREE.InstancedMesh; private last = [Infinity, Infinity]; private readonly eye = { value: new THREE.Vector3() }; private readonly lit = { value: new THREE.Vector3() }
  constructor(tone: string, season: { value: THREE.Vector4 }, night: { map: THREE.Texture; box: THREE.Vector3; land: THREE.MeshStandardMaterial }, private readonly grass: (x: number, z: number) => boolean | null, private readonly ground: (x: number, z: number) => number, private readonly floor: (x: number, z: number) => number) {
    const at: number[] = [], up: number[] = []
    for (let i = 0; i < BLADES; i++) { const a = i / BLADES * 6.283 + i * .7, r = .02 + .055 * (i * .618 % 1), x = Math.cos(a * 1.9) * r, z = Math.sin(a * 1.9) * r, w = .0055, tall = .034 + .03 * (i * .37 % 1), lean = .012 + .02 * (i * .73 % 1); at.push(x - Math.sin(a) * w, -.012, z + Math.cos(a) * w, x + Math.sin(a) * w, -.012, z - Math.cos(a) * w, x + Math.cos(a) * lean, tall, z + Math.sin(a) * lean); up.push(0, 1, 0, 0, 1, 0, 0, 1, 0) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3))
    this.glow = () => { const { emissive: c, emissiveIntensity: k } = night.land; this.lit.value.set(c.r * k, c.g * k, c.b * k) }
    const material = new THREE.MeshStandardMaterial({ color: tone, roughness: 1, side: THREE.DoubleSide })
    material.onBeforeCompile = shader => {
      shader.uniforms.kGrass = season; shader.uniforms.kEye = this.eye; Object.assign(shader.uniforms, { kGlow: { value: night.map }, kBox: { value: night.box }, kLit: this.lit })
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 kEye;varying float vTall;varying float vTone;varying vec2 vMap;uniform vec3 kBox;').replace('#include <begin_vertex>', `#include <begin_vertex>
vMap=(instanceMatrix[3].xz-kBox.xy)/kBox.z;vTall=step(0.,position.y);vTone=fract(instanceMatrix[3].x*7.13+instanceMatrix[3].z*3.71);transformed.y=mix(-.03,transformed.y,smoothstep(${REACH.toFixed(1)},${(REACH * .55).toFixed(1)},distance(kEye.xz,instanceMatrix[3].xz)));`)
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 kGrass;uniform sampler2D kGlow;uniform vec3 kLit;varying vec2 vMap;varying float vTall;varying float vTone;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=texture2D(kGlow,vMap).rgb*kLit*diffuseColor.rgb*2.8;').replace('#include <color_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),kGrass.w)*kGrass.rgb*mix(vec3(.62,.66,.6),mix(vec3(1.02,1.,.9),vec3(1.28,1.16,1.02),vTone),vTall);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;') // 뒤집힌 잎도 땅과 같은 빛을 받는다
    }
    const n = Math.ceil(REACH * 2 / GAP) + 1; this.mesh = new THREE.InstancedMesh(g, material, n * n); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.visible = false
  }
  private readonly glow: () => void
  /** 두 걸음마다 다시 심는다. walking이 아니면 감춘다 */
  move(x: number, z: number, level: number, walking: boolean, fresh = false) {
    this.eye.value.set(x, level, z); this.glow(); const { mesh, last } = this; if (!walking) { mesh.visible = false; last[0] = Infinity; return }
    if (!fresh && Math.hypot(x - last[0], z - last[1]) < 1) return; this.last = [x, z]
    const matrices = mesh.instanceMatrix.array as Float32Array, i0 = Math.floor((x - REACH) / GAP), j0 = Math.floor((z - REACH) / GAP), n = Math.ceil(REACH * 2 / GAP); let count = 0
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) {
      const h = hash(i, j), px = (i + (h & 255) / 255) * GAP, pz = (j + (h >> 8 & 255) / 255) * GAP; if ((px - x) ** 2 + (pz - z) ** 2 > REACH * REACH || !this.grass(px, pz)) continue
      const y = this.ground(px, pz); if (this.floor(px, pz) > y + .02) continue
      const turn = (h >> 16 & 255) / 40.6, size = .75 + (h >>> 24) / 255 * .6, c = Math.cos(turn) * size, s = Math.sin(turn) * size, k = count++ * 16
      matrices[k] = c; matrices[k + 1] = 0; matrices[k + 2] = -s; matrices[k + 3] = 0; matrices[k + 4] = 0; matrices[k + 5] = size; matrices[k + 6] = 0; matrices[k + 7] = 0; matrices[k + 8] = s; matrices[k + 9] = 0; matrices[k + 10] = c; matrices[k + 11] = 0; matrices[k + 12] = px; matrices[k + 13] = y; matrices[k + 14] = pz; matrices[k + 15] = 1
    }
    mesh.count = count; mesh.visible = count > 0; mesh.instanceMatrix.needsUpdate = true
  }
}
