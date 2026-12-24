import * as THREE from 'three'

export type Time = 'day' | 'dusk' | 'night'
interface Mood { top: string; low: string; glow: string; sun: string; power: number; from: [number, number, number]; upper: string; lower: string; fill: number; air: number; lights: number; exposure: number }
export const MOODS: Record<Time, Mood> = {
  day: { top: '#5c9bd8', low: '#dcebf3', glow: '#fff6e0', sun: '#fff0d6', power: 2.7, from: [-420, 620, 380], upper: '#dcebff', lower: '#a39f86', fill: 1.05, air: .55, lights: 0, exposure: 1 },
  dusk: { top: '#4f6fa8', low: '#f0d2b2', glow: '#ff9d5c', sun: '#ffc795', power: 3.3, from: [-720, 235, 250], upper: '#bccbe6', lower: '#8d8a72', fill: 1, air: .5, lights: .45, exposure: 1 },
  night: { top: '#0b1530', low: '#2c3c63', glow: '#6d86bd', sun: '#9db6ea', power: 1.15, from: [-300, 640, -320], upper: '#7088bd', lower: '#3a4148', fill: 1.35, air: .4, lights: 1, exposure: 1.05 },
}
/** 하늘 돔. 구름은 옅게, 밤에는 별. */
export class Sky {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
  constructor() {
    const color = () => ({ value: new THREE.Color() })
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { top: color(), low: color(), glow: color(), sun: { value: new THREE.Vector3() }, stars: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,sun;uniform float stars;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(low,top,pow(y,.55));float s=max(dot(v,normalize(sun)),0.);
c+=glow*(pow(s,8.)*.22+smoothstep(.9994,.9998,s)*(1.-stars*.4));
if(v.y>.03){vec2 p=v.xz/(v.y+.12)*1.5;float k=n(p)*.55+n(p*2.3+4.)*.3+n(p*5.1)*.15;float m=smoothstep(.52,.8,k)*smoothstep(.03,.22,v.y);c=mix(c,mix(low,vec3(1.),.6*(1.-stars)),m*(.75-.5*stars));
vec2 q=floor(v.xz/(v.y+.3)*170.);c+=stars*step(.9965,h(q))*h(q+3.)*(1.-m);}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    })); this.mesh.renderOrder = -1; this.mesh.frustumCulled = false
  }
  set(mood: Mood) {
    const u = this.mesh.material.uniforms; u.top.value.set(mood.top); u.low.value.set(mood.low); u.glow.value.set(mood.glow); u.sun.value.set(...mood.from); u.stars.value = mood.lights === 1 ? 1 : 0
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose() }
}
