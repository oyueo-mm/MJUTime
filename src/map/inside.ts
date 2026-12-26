import * as THREE from 'three'
import type { Point } from './campus'
import { MIRROR } from './glass'
import type { Paint } from './fronts'

/** 유리 너머 가게 안. 판을 더 세우지 않고, 유리판을 칠할 때 눈길이 닿는 곳(앞 진열대, 가운데 진열대, 뒷벽, 옆벽, 바닥, 천장)을 셈해 깊이를 낸다.
 *  세 겹 그림은 간판과 같은 한 장에 모은다. 유리에 붙인 종이와 문틀은 Fronts의 그림이 그 위를 덮는다 */
export interface Den {
  /** 마주 보아 왼쪽 끝과 오른쪽 끝, 바닥과 천장 높이 */ l: Point; r: Point; y0: number; y1: number
  /** 뒷벽, 가운데 진열대, 앞 진열대까지의 깊이(m) */ deep: number; mid: number; near: number
  floor: string; back: Paint; middle?: Paint; front?: Paint
}
/** 안 그림 1m에 드는 점 수 */
export const FINE = 60
/** 세 겹을 위에서 아래로 쌓아 그린다 */
export const layers = (d: Den): Paint => (c, w, h) => { const tall = h / 3; [d.back, d.middle, d.front].forEach((paint, i) => { c.save(); c.translate(0, i * tall); c.beginPath(); c.rect(0, 0, w, tall); c.clip(); paint?.(c, w, tall); c.restore() }) }

export function insideMaterial(map: THREE.Texture, metre: [number, number]) {
  const material = new THREE.MeshStandardMaterial({ map, roughness: .62, emissive: '#ffffff', emissiveIntensity: 0 })
  material.onBeforeCompile = s => {
    s.uniforms.kMetre = { value: new THREE.Vector2(...metre) }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aSpot;attribute vec4 aDen;attribute vec3 aDeep;attribute vec3 aFloor;varying vec2 vSpot;varying vec4 vDen;varying vec3 vDeep;varying vec3 vFloor;varying vec3 vRay;varying vec3 vOut;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vSpot=aSpot;vDen=aDen;vDeep=aDeep;vFloor=aFloor;{vec3 n=normalize(mat3(modelMatrix)*normal),e=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vOut=n;vRay=vec3(dot(e,normalize(cross(vec3(0.,1.,0.),n))),e.y,-dot(e,n));}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec2 kMetre;varying vec2 vSpot;varying vec4 vDen;varying vec3 vDeep;varying vec3 vFloor;varying vec3 vRay;varying vec3 vOut;`).replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
${MIRROR}
vec4 kLayer(float i,vec2 q,vec2 gx,vec2 gy){vec2 uv=vec2(vDen.x+q.x*kMetre.x,vDen.y-(i*vDen.w+vDen.w-q.y)*kMetre.y);return textureGrad(map,uv,gx,gy);}
bool kIn(vec2 q){return q.x>0.&&q.x<vDen.z&&q.y>.02&&q.y<vDen.w-.02;}
/* 돌아 나오는 곳은 하나로. 여럿이면 어떤 그래픽카드가 빈 값으로 본다 */vec3 kInside(){
 float far=max(vRay.z,.05);vec2 m=vRay.xy/far,p=vSpot,gx=dFdx(p)*kMetre,gy=dFdy(p)*kMetre,q=vec2(0.);vec4 c=vec4(0.);vec3 r=vec3(0.);bool got=false;
 q=p+m*vDeep.z;if(kIn(q)){float g=1.+vDeep.z/far;c=kLayer(2.,q,gx*g,gy*g);if(c.a>.5){r=c.rgb*.95;got=true;}}
 if(!got){q=p+m*vDeep.y;if(kIn(q)){float g=1.+vDeep.y/far;c=kLayer(1.,q,gx*g,gy*g);if(c.a>.5){r=c.rgb*.86;got=true;}}}
 if(!got){float tx=m.x>0.?(vDen.z-p.x)/m.x:p.x/max(-m.x,1e-4),ty=m.y>0.?(vDen.w-p.y)/m.y:p.y/max(-m.y,1e-4),t=min(vDeep.x,min(tx,ty)),dim=mix(1.,.72,t/vDeep.x),g=1.+t/far;q=p+m*t;
 vec2 tile=fract(vec2(q.x,t)/.6),lamp=vec2(fract(q.x/1.6),fract(t/1.5));if(t==vDeep.x)r=kLayer(0.,clamp(q,vec2(.02),vDen.zw-.02),gx*g,gy*g).rgb*dim;
 else if(t==tx)r=kLayer(0.,vec2(clamp(mod(m.x>0.?-t:t,vDen.z),.02,vDen.z-.02),clamp(q.y,.02,vDen.w-.02)),gx*g*2.,gy*g*2.).rgb*dim*.8;
 else if(m.y<0.)r=vFloor*dim*.72*(.9+.1*step(.02,min(tile.x,tile.y)))*(1.+.35*smoothstep(.5,.2,abs(fract(q.x/1.6)-.5)));
 else r=lamp.x>.12&&lamp.x<.88&&lamp.y>.4&&lamp.y<.56?vec3(1.25,1.24,1.18):vec3(.5,.51,.5)*dim;}return r;
}`).replace('#include <map_fragment>', `vec4 kPaper=texture2D(map,vMapUv);vec3 kRoom=kInside()*vec3(.5,.57,.555);
diffuseColor.rgb=mix(kRoom,kPaper.rgb,kPaper.a);`).replace('#include <emissivemap_fragment>', `{float lamp=min(1.,totalEmissiveRadiance.r/.3),open=1.-kPaper.a;vec3 n=normalize(vOut),v=normalize(vRay.x*normalize(cross(vec3(0.,1.,0.),n))+vec3(0.,vRay.y,0.)-vRay.z*n);
totalEmissiveRadiance*=diffuseColor.rgb*(1.+1.5*open);totalEmissiveRadiance+=open*(kRoom*.3+kMirror(v,n)*(1.-lamp*.92));}`)
  }
  material.customProgramCacheKey = () => 'inside'; return material
}
