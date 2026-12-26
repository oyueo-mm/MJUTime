import * as THREE from 'three'

export type Time = 'day' | 'dusk' | 'night'
interface Mood { top: string; low: string; glow: string; sun: string; power: number; from: [number, number, number]; upper: string; lower: string; fill: number; air: number; lights: number; exposure: number; cloud: string; shade: string; cover: number }
/** cloud, shade: 구름의 볕 든 쪽과 그늘. cover: 하늘을 덮는 정도 */
export const MOODS: Record<Time, Mood> = {
  day: { top: '#3f86d2', low: '#d3e7f4', glow: '#fff3d8', sun: '#fff0d6', power: 2.8, from: [-420, 620, 380], upper: '#e6ecf4', lower: '#a39f8c', fill: 1.05, air: .55, lights: 0, exposure: 1, cloud: '#ffffff', shade: '#b9cbdd', cover: .5 },
  dusk: { top: '#3f66b4', low: '#ffc892', glow: '#ff9a4d', sun: '#ffb877', power: 4.4, from: [-720, 270, 250], upper: '#bccdf2', lower: '#b3a08a', fill: 2.35, air: .8, lights: .45, exposure: 1.06, cloud: '#ffc39a', shade: '#8a8fba', cover: .47 },
  night: { top: '#081230', low: '#243a66', glow: '#5f7cba', sun: '#a5bdf0', power: 1.25, from: [-300, 640, -320], upper: '#8396c4', lower: '#474a58', fill: 2, air: .5, lights: 1, exposure: 1.18, cloud: '#2c3f68', shade: '#172444', cover: .42 },
}
/** 하늘 돔. 구름은 옅게, 밤에는 별. */
export class Sky {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
  constructor() {
    const color = () => ({ value: new THREE.Color() })
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { top: color(), low: color(), glow: color(), cloud: color(), shade: color(), sun: { value: new THREE.Vector3() }, stars: { value: 0 }, cover: { value: .5 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,sun,cloud,shade;uniform float stars,cover;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d),l=normalize(sun);float y=max(v.y,0.),s=max(dot(v,l),0.),side=dot(normalize(v.xz+1e-4),normalize(l.xz))*.5+.5;
vec3 base=mix(low,mix(low,top,.55),(1.-side)*.5*(1.-stars)*step(l.y,.5)),c=mix(base,top,pow(y,.5)); // 해 질 녘 해 반대쪽은 푸르다
c+=glow*(pow(s,6.)*.2+pow(s,60.)*.22*(1.-stars)+smoothstep(.9994,.9998,s)*(1.-stars*.4));
if(v.y>.02){vec2 p=v.xz/(v.y+.16)*1.35;p+=vec2(n(p*.7+9.),n(p*.7+31.))*.5;float k=n(p)*.5+n(p*2.1+4.)*.26,edge=1.-cover,m=0.;
if(k+.24>edge){k+=n(p*4.3+1.)*.13+n(p*8.9)*.07+n(p*18.)*.04;m=smoothstep(edge,edge+.2,k)*smoothstep(.02,.16,v.y);
vec2 q=p+normalize(l.xz)*.16;float t=n(q)*.5+n(q*2.1+4.)*.26+.12,lit=clamp(.62+(k-t)*2.6-smoothstep(edge+.1,edge+.42,k)*.3,0.,1.); // 해 쪽이 더 옅으면 볕이 든 가장자리
c=mix(c,mix(shade,cloud,lit)+glow*pow(s,8.)*.25*(1.-stars),m*mix(.94,.6,stars));}
if(stars>.5){vec2 g=v.xz/(v.y+.3)*170.,q=floor(g);float b=step(.9962,h(q))*h(q+3.);c+=b*b*1.5*(1.-m)*smoothstep(.5,.1,length(fract(g)-.5))*vec3(1.,.97,.9);}}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    })); this.mesh.renderOrder = -1; this.mesh.frustumCulled = false
  }
  set(mood: Mood) {
    const u = this.mesh.material.uniforms; u.top.value.set(mood.top); u.low.value.set(mood.low); u.glow.value.set(mood.glow); u.sun.value.set(...mood.from); u.cloud.value.set(mood.cloud); u.shade.value.set(mood.shade); u.cover.value = mood.cover; u.stars.value = mood.lights === 1 ? 1 : 0
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose() }
}
