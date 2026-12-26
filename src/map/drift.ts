import * as THREE from 'three'
import type { Kind } from './plants'
import type { Season } from './trees'
import { low, type Stand } from './ways'

/** 계절마다 흩날리는 것: 봄 벚꽃잎, 가을 은행잎과 단풍잎, 겨울 눈. 여름에는 없다.
 *  잎은 가까운 나무의 우듬지에서 떨어지고 눈은 보는 사람 둘레에만 내린다. 떨어지고 뒤집히는 몸짓은 셰이더가 셈한다 */
const EVER: Kind[] = [3, 4, 5, 6, 13, 14, 16, 17], GOLD: Kind[] = [2, 9, 18]
const REACH = 42, BOX = [22, 11, 22], HOLD = 9
/** 그 철에 잎을 떨구는 나무인지와 잎의 모양(0 꽃잎, 1 은행잎, 2 나뭇잎) */
export const sheds = (kind: Kind, season: Season): number | null => season === 'spring' ? kind === 1 ? 0 : null : season === 'autumn' ? EVER.includes(kind) || low(kind) ? null : GOLD.includes(kind) ? 1 : 2 : null

export class Drift {
  readonly mesh: THREE.InstancedMesh; private readonly from: THREE.InstancedBufferAttribute; private readonly way: THREE.InstancedBufferAttribute; private readonly most: number
  private readonly clock = { value: 0 }; private readonly eye = { value: new THREE.Vector3() }; private readonly snow = { value: 0 }; private readonly day = { value: 1 }; private season: Season = 'summer'; private last: THREE.Vector3 | null = null; private readonly owner: (Stand | null)[]; private readonly tint = new THREE.Color(); private near: Stand[] = []
  constructor(private readonly plants: readonly Stand[], private readonly floor: (x: number, z: number) => number, light: boolean) {
    const n = this.most = light ? 700 : 2600, g = new THREE.PlaneGeometry(1, 1, 2, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .34) // 가운데가 접힌 잎
    g.computeVertexNormals(); this.owner = Array(n).fill(null)
    g.setAttribute('from', this.from = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('way', this.way = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); const seed = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) seed[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 3))
    const skin = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); skin.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { clock: this.clock, eyeAt: this.eye, snow: this.snow, day: this.day })
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 from,way;attribute vec3 seed;uniform float clock,snow;uniform vec3 eyeAt;varying vec2 vAt;varying float vShape;
mat3 spin(float a,float b){float s=sin(a),c=cos(a),t=sin(b),d=cos(b);return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,d,t,0.,-t,d);}`)
        .replace('#include <beginnormal_vertex>', `vShape=snow>.5?3.:way.w;vAt=position.xy*2.;float t=fract(clock/way.y+seed.x),fell=from.w*t,r=clock*(1.1+seed.y*1.9)+seed.z*6.283;
mat3 m=spin(r*.7,snow>.5?0.:sin(r)*.9+seed.y*2.);vec3 objectNormal=m*normal;`)
        .replace('#include <begin_vertex>', `vec3 transformed;if(snow>.5){vec3 size=vec3(${BOX.map(v => v.toFixed(1)).join()}),q=seed*size;q.y-=clock*(.75+seed.x*.5);q.x+=clock*.35+sin(clock*.6+seed.z*9.)*.5;q.z+=sin(clock*.5+seed.y*9.)*.5;q=mod(q-eyeAt,size)-size*.5;
 vec4 v=viewMatrix*vec4(q+eyeAt,1.);float d=-v.z;v.xy+=position.xy*(.03+seed.y*.034)*min(1.,d*.28)*smoothstep(.5,1.6,d)*smoothstep(11.,9.,d);transformed=(inverse(viewMatrix)*v).xyz;}
else{float open=smoothstep(0.,.05,t)*(1.-smoothstep(.95,1.,t))*way.x;vec3 spot=from.xyz+vec3(way.w>.5?.9:1.6,0.,.5)*t*(1.+seed.y)+vec3(sin(r*.8)*.28,-fell,cos(r*.66)*.28);transformed=m*position*open*way.z*smoothstep(.7,1.9,distance(spot,eyeAt))+spot;}`)
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;varying float vShape;uniform float day;').replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=vAt;float a=atan(p.x,p.y+.9),l=length(vec2(p.x,p.y+.9));if(vShape>2.5){if(dot(p,p)>.8)discard;}
else if(vShape<.5){if(length(p*vec2(1.35-p.y*.3,1.))>.95||p.y>.72&&abs(p.x)<(p.y-.72)*.7)discard;diffuseColor.rgb=mix(vec3(.93,.5,.62),diffuseColor.rgb,smoothstep(-1.,-.1,p.y));}
else if(vShape<1.5){if((l>1.62+.07*cos(a*14.)||abs(a)>.92||abs(a)<.05&&l>1.05)&&!(abs(p.x)<.05&&p.y<-.3))discard;diffuseColor.rgb*=.86+.14*cos(a*46.);}
else{if(abs(p.x)>.62*(1.-p.y*p.y)*(1.-p.y*.25)+.045||p.y<-.7&&abs(p.x)>.05)discard;diffuseColor.rgb*=abs(p.x)<.05?.75:1.;}}`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*day*(vShape>2.5?.75:vShape<.5?.4:.22);')
    }
    const mesh = this.mesh = new THREE.InstancedMesh(g, skin, n); mesh.setColorAt(0, this.tint); const I = new THREE.Matrix4(); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, I); mesh.frustumCulled = false; mesh.visible = false
  }
  setSeason(season: Season) { if (season === this.season) return; this.season = season; this.last = null; this.owner.fill(null) }
  setLights(level: number) { this.day.value = 1 - level * .8 }
  /** 멀어진 나무의 잎만 가까운 나무로 옮긴다 */
  private gather(eye: THREE.Vector3) {
    const { season, owner } = this, far = (t: Stand) => Math.hypot(t.x - eye.x, t.z - eye.z), near = this.plants.filter(t => sheds(t.kind, season) !== null && t.s * t.h > .35 && far(t) < REACH).sort((a, b) => far(a) - far(b)).slice(0, season === 'spring' ? 10 : 24), set = new Set(near), color = this.mesh.instanceColor!; this.near = near
    owner.forEach((old, i) => {
      if (old && set.has(old)) return; const t = near.length ? near[Math.floor(Math.random() ** 1.4 * near.length)] : null; owner[i] = t; if (!t) { this.way.setX(i, 0); return }
      const kind = sheds(t.kind, season)!, a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 3 * t.s, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, y = t.y + t.s * t.h * (2.6 + Math.random() * 2.2), base = this.floor(x + 1, z), drop = y - base; this.from.setXYZW(i, x, y, z, Math.max(.5, drop))
      const busy = kind ? near.length * 34 : near.length * 260, on = i < busy ? 1 : 0; this.way.setXYZW(i, on, drop / (kind ? .95 : .7), kind === 0 ? .05 : kind === 1 ? .1 : .11, kind)
      const h = Math.random(); this.tint.setHSL(...(kind === 0 ? [.95 + h * .02, .8, .86 + h * .07] : kind === 1 ? [.13 + h * .015, .88, .46 + h * .08] : t.kind === 11 ? [.99 + h * .03, .75, .36 + h * .1] : [.045 + h * .06, .62, .34 + h * .12]) as [number, number, number]); this.mesh.setColorAt(i, this.tint)
    })
    this.from.needsUpdate = this.way.needsUpdate = color.needsUpdate = true
  }
  /** 흩날리는 것이 보이면 true. close: 땅 가까이에서 보는지 */
  advance(dt: number, eye: THREE.Vector3, close: boolean, still: boolean) {
    const { mesh, season } = this, was = mesh.visible; if (!close || still || season === 'summer') { mesh.visible = false; return was }
    if (this.snow.value !== +(season === 'winter')) this.snow.value = +(season === 'winter')
    if (season === 'winter') { if (!this.last) { this.last = eye.clone(); for (let i = 0; i < this.most; i++) mesh.setColorAt(i, this.tint.set('#ffffff')); mesh.instanceColor!.needsUpdate = true; this.near = [] } } else if (!this.last || this.last.distanceTo(eye) > HOLD) { this.last = eye.clone(); this.gather(eye) }
    this.clock.value += dt; this.eye.value.copy(eye); mesh.visible = season === 'winter' || this.near.length > 0; return mesh.visible || was
  }
}
