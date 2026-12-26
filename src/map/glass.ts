import * as THREE from 'three'

/** 유리가 비추는 것: 위는 하늘, 아래는 건너편 나무와 건물의 어두운 윤곽. 하늘 그림을 다시 읽지 않고 방향만으로 셈한다. 벽(skin.ts)과 유리판(builder.ts, library.ts)이 같이 쓴다 */
export const MIRROR = `
float kh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x),f.y);}
vec3 kMirror(vec3 v,vec3 n){vec3 b=reflect(v,n);float a=atan(b.x,b.z)*2.2,i=floor(a),f=a-i,q=kh(vec2(i,2.)),tree=.03+.1*kn(vec2(a*2.6,1.))+.05*kn(vec2(a*17.,4.)),block=q*.2*step(.35,q)*step(.1,f)*step(f,.85),line=max(tree,block),w=.006+fwidth(b.y);
  vec3 sky=mix(vec3(.62,.7,.75),vec3(.2,.34,.5),smoothstep(0.,.6,b.y)),near=block>tree?vec3(.24,.25,.26):vec3(.07,.09,.065);
  return mix(mix(vec3(.1,.125,.115),near,smoothstep(-.12,-.03,b.y)),sky,smoothstep(line-w,line+w,b.y))*(.2+.62*pow(1.-max(dot(-v,n),0.),3.));}`
/** 유리 제 빛깔. 실제 유리는 푸르기보다 어둡고 잿빛이다(2023·2025년 영상과 거리뷰). 색조는 조금만 남긴다 */
export function smoke(hex: string, dark = .62) { const c = new THREE.Color(hex), g = c.r * .3 + c.g * .59 + c.b * .11; return c.setRGB((g + (c.r - g) * .34) * dark, (g + (c.g - g) * .34) * dark, (g + (c.b - g) * .34) * dark) }
/** 지도 위의 자리와 면이 보는 쪽. 여럿을 한 번에 그리는 것(세운 차)은 저마다의 자리까지 */
export const PLACED = `mat4 kSpot=modelMatrix;
#ifdef USE_INSTANCING
kSpot=kSpot*instanceMatrix;
#endif
vPane=(kSpot*vec4(position,1.)).xyz;vFace=normalize(mat3(kSpot)*normal);`
/** 판판한 유리에 비친 풍경을 얹는다. 밤에는 lamp만큼 옅어진다 */
export function glassy<T extends THREE.MeshStandardMaterial>(material: T, lamp: { value: number }) {
  material.onBeforeCompile = s => {
    s.uniforms.kLamp = lamp
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPane;varying vec3 vFace;').replace('#include <begin_vertex>', `#include <begin_vertex>
${PLACED}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPane;varying vec3 vFace;uniform float kLamp;${MIRROR}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 v=normalize(vPane-cameraPosition),n=normalize(vFace);if(dot(n,v)>0.)n=-n;float s=dot(vPane.xz,vec2(n.z,-n.x)); // 판이 조금씩 휘어 비친 것이 물결친다
totalEmissiveRadiance+=kMirror(v,normalize(n+vec3(n.z,0.,-n.x)*sin(s*1.9+vPane.y*.6)*.008+vec3(0.,sin(s*2.7+vPane.y*1.3)*.008,0.)))*(1.-kLamp*.92);}`)
  }
  material.customProgramCacheKey = () => 'glassy'; return material
}
