import * as THREE from 'three'
import { snow, snowHead } from './weather'
import { CELLS, GRAINS, SPAN, weave, type Grain } from './grain-data'

/**
 * 바닥 결. 색은 땅 그림(paint.ts)이 정하고, 여기서는 가까이서 보이는 줄눈·모서리·잔돌·풀잎을 2.7m 한 장에 담아 곱한다.
 * 결은 평균이 1이라 멀어지면 저절로 땅 그림의 색만 남는다. 무엇을 곱할지는 땅 그림의 투명도 칸에 적힌 번호로 안다.
 * 셈은 grain-data.ts, 옆에서 돌리는 것은 grain-worker.ts.
 */
/** 그래픽 장치에 올린 뒤에는 이쪽 사본을 버린다. 만들 때 쓴 배열을 붙들지 않게 따로 둔다 */
function forget(map: THREE.DataArrayTexture, N: number) { map.onUpdate = () => { map.source.data = { width: N, height: N, depth: GRAINS.length }; map.onUpdate = null } }
let sheets: THREE.DataArrayTexture | null = null
const side = (small: boolean) => small ? 256 : 512
let brewing: { N: number; data: Promise<Uint8Array> } | null = null
/** 결 계산(0.7초쯤)을 옆에서 먼저 돌려 둔다. 그동안 여기서는 캠퍼스를 짓는다 */
export function brew(small: boolean) {
  const N = side(small); if (brewing?.N === N) return
  const data = new Promise<Uint8Array>((done, fail) => {
    const worker = new Worker(new URL('./grain-worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = event => { done(event.data); worker.terminate() }; worker.onerror = event => { event.preventDefault(); worker.terminate(); fail(new Error('grain')) }; worker.postMessage(N)
  }).catch(() => weave(N)) // 옆에서 못 돌리는 브라우저는 여기서
  brewing = { N, data }
}
/** 결 열여섯 장. 휴대폰은 반으로 줄인 것. 올린 뒤 사본을 버리니 지도를 지을 때마다 새로 만든다. ready가 끝나야 그릴 수 있다 */
export function grains(small: boolean) {
  brew(small); const { N, data } = brewing!; brewing = null; sheets?.dispose()
  const map = new THREE.DataArrayTexture(null, N, N, GRAINS.length); map.format = THREE.RGBAFormat; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.generateMipmaps = true; map.anisotropy = small ? 4 : 8
  forget(map, N)
  sheets = map; shared.value = map; return { map, ready: data.then(data => { map.image.data = data; map.needsUpdate = true }) }
}
export function dropGrains(map: THREE.Texture) { map.dispose(); if (sheets === map) sheets = shared.value = null }
const shared: { value: THREE.Texture | null } = { value: null }
export { GRAINS, SPAN, type Grain }
export const grainUniforms = () => ({ kGrain: shared, kCell: { value: GRAINS.map(name => new THREE.Vector4(...CELLS[name] ?? [0, 0, 0, 0])) } })
/** kgrain(자리(m), 번호): 곱할 결. 칸마다 다른 밝기는 여기서 섞어 같은 무늬가 되풀이돼 보이지 않게 한다 */
export const GRAIN_HEAD = `uniform sampler2DArray kGrain;uniform vec4 kCell[${GRAINS.length}];
float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 kgrain(vec2 p,int id,vec2 dx,vec2 dy){vec3 g=texture(kGrain,vec3(p/${SPAN},float(id))).rgb*1.992;float small=min(length(dx),length(dy)),gone=smoothstep(.05,.09,small);if(gone>=1.)return vec3(1.); // 멀어서 결이 안 보이면 건너뛴다
vec4 cell=kCell[id];
if(cell.w>0.){vec2 b=p/${SPAN}*cell.xy;b.x+=floor(mod(floor(b.y),2.))*cell.z;vec2 at=floor(b);float wide=max(length(dx),length(dy)),shown=1.-smoothstep(.25,1.1,wide*min(cell.x,cell.y)/${SPAN});g*=1.+((gh(at+3.)-.5)*2.*cell.w+vec3(.022,0.,-.026)*(gh(at.yx+71.)-.5)*2.)*shown;}
return mix(g,vec3(1.),gone);}`

/** 재질에 결을 입힌다. 이름을 주면 바닥에 깐 것(위에서 본 자리), 안 주면 아무 쪽이나 보는 시멘트·돌 덩어리 */
export function grained<T extends THREE.MeshStandardMaterial>(material: T, name?: Grain): T {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, grainUniforms(), { kSnow: snow }, name && { kLaid: { value: GRAINS.indexOf(name) }, kCover: { value: ['grass', 'loose', 'ivy', 'litter'].includes(name) ? 1 : .58 } })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;varying vec3 vOut;').replace('#include <begin_vertex>', `#include <begin_vertex>
mat4 kPlace=modelMatrix;
#ifdef USE_INSTANCING
kPlace=modelMatrix*instanceMatrix;
#endif
vAt=(kPlace*vec4(position,1.)).xyz;vOut=mat3(kPlace)*normal;`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;varying vec3 vOut;${name ? 'uniform int kLaid;uniform float kCover;' : ''}${GRAIN_HEAD}\nfloat gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
${snowHead('gn')}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${name ? `diffuseColor.rgb*=kgrain(vAt.xz,kLaid,dFdx(vAt.xz),dFdy(vAt.xz))*(1.+(gn(vAt.xz*.8)-.5)*.1);if(kSnow>0.&&vOut.y>.5)diffuseColor.rgb=snowed(diffuseColor.rgb,vAt.xz,kCover,length(dFdx(vAt.xz)));` : `{
vec3 n=normalize(vOut);float up=step(.6,abs(n.y));vec2 t=normalize(vec2(-n.z,n.x)+1e-5);vec2 p=up>.5?vAt.xz:vec2(dot(vAt.xz,t),vAt.y),dx=up>.5?dFdx(vAt.xz):vec2(dot(dFdx(vAt.xz),t),dFdx(vAt.y)),dy=up>.5?dFdy(vAt.xz):vec2(dot(dFdy(vAt.xz),t),dFdy(vAt.y));
float light=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),pale=smoothstep(.06,.3,light)*(1.-smoothstep(.25,.6,(light-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b))/max(light,.01))); // 칠한 것과 검은 쇠에는 옅게
float stain=max(length(dx),length(dy))>.2?0.:up>.5?(gn(p*.9)-.5)*.14+(gn(p*3.7)-.5)*.07:(gn(p*vec2(1.9,.22))-.5)*.13+(gn(p*vec2(7.,.6)+9.)-.5)*.07;
float wide=max(length(dx),length(dy)),seam=up>.5?0.:(1.-smoothstep(.004,.009+wide,abs(fract(p.x/1.2)-.5)*1.2))*smoothstep(.1,.2,light)*(1.-smoothstep(.62,.78,light))*(1.-smoothstep(.02,.07,wide)); // 돌과 시멘트는 1.2m마다 이음
diffuseColor.rgb*=mix(vec3(1.),kgrain(p,0,dx,dy)*(1.+stain)*(1.-.22*seam)
,.25+.75*pale);
if(kSnow>0.&&n.y>.55)diffuseColor.rgb=snowed(diffuseColor.rgb,vAt.xz,.86,max(length(dx),length(dy)));
}`}`)
  }
  material.customProgramCacheKey = () => name ? 'grain-laid' : 'grain-any' /* 결의 번호는 값으로 넘긴다. 글자로 적으면 결마다 셰이더를 따로 옮긴다 */; return material
}
