import * as THREE from 'three'
import type { Kind } from './plants'
import type { Season } from './trees'
import { low, type Stand } from './ways'

/** 철마다 바닥에 앉는 것: 겨울 눈, 봄 벚꽃잎, 가을 낙엽. 실제 설경·벚꽃·단풍 사진을 보고 맞췄고 쌓인 자리와 두께는 어림이다.
 *  눈은 땅·바닥·지붕·나무가 같은 값을 보고 저마다 셰이더에서 덮고, 꽃잎과 낙엽은 나무 밑을 칠한 그림 한 장을 땅만 읽는다 */
export const snow = { value: 0 }
/** 눈빛. 그늘은 하늘빛을 받아 푸르다 */
const WHITE = 'vec3(.7,.74,.8)'
/** 셰이더 토막. noise는 그 셰이더에 있는 얼룩 함수. cover는 덮는 정도(0~1): 풀밭은 다 덮이고 쓸어 낸 길에는 얼룩으로 남는다 */
export const snowHead = (noise: string) => `uniform float kSnow;
vec3 snowed(vec3 c,vec2 p,float cover,float wide){float n=${noise}(p*.31)*.55+${noise}(p*1.3+9.)*.3+(wide<.4?${noise}(p*5.3+3.)*.15:.075),s=smoothstep(1.-cover-.1,1.-cover+.14,n)*step(.01,cover);
return mix(c,${WHITE}*(.93+.1*${noise}(p*2.7)+(wide<.05?(${noise}(p*21.)-.5)*.06:0.)),s*kSnow*.96);}`

/** 떨어진 꽃잎과 잎의 빛깔. 안 떨구는 나무는 null */
export function fallen(kind: Kind, season: Season, hue: number): [string, number] | null {
  if (season === 'spring') return kind === 1 ? ['255,214,226', .8] : null
  if (season !== 'autumn' || low(kind) || [3, 6, 14, 16].includes(kind)) return null
  if (kind === 2 || kind === 9 || kind === 18) return ['232,178,34', .95]
  if (kind === 11) return ['196,58,36', .8]
  return [hue < .5 ? '206,134,62' : '182,100,48', .62]
}
/** 나무 밑에 쌓인 꽃잎과 낙엽. 투명도를 미리 곱해 두니 빛깔은 셰이더에서 나눈 뒤에 편다. 색은 그림의 색, 빽빽한 정도는 투명도 */
export class Litter {
  readonly map: THREE.CanvasTexture; readonly on = { value: 0 }
  private readonly c: CanvasRenderingContext2D; private drawn: Season = 'summer'
  constructor(private readonly box: number[], small: boolean) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = small ? 512 : 1024; this.c = canvas.getContext('2d')!
    this.map = new THREE.CanvasTexture(canvas); this.map.flipY = false; this.map.premultiplyAlpha = true
  }
  set(season: Season, plants: readonly (Stand & { hue?: number })[]) {
    this.on.value = season === 'spring' || season === 'autumn' ? 1 : 0; if (!this.on.value || season === this.drawn) return
    this.drawn = season; const { c, box: [x0, z0, x1] } = this, n = c.canvas.width, k = n / (x1 - x0); c.clearRect(0, 0, n, n)
    for (const t of plants) {
      const look = fallen(t.kind, season, t.hue ?? 0); if (!look) continue
      const x = (t.x - x0) * k, z = (t.z - z0) * k, r = 4.6 * t.s * k, [tone, thick] = look, g = c.createRadialGradient(x, z, 0, x, z, r)
      g.addColorStop(0, `rgba(${tone},${thick})`); g.addColorStop(.5, `rgba(${tone},${thick * .62})`); g.addColorStop(1, `rgba(${tone},0)`); c.fillStyle = g; c.fillRect(x - r, z - r, r * 2, r * 2)
    }
    this.map.needsUpdate = true
  }
  dispose() { this.map.dispose() }
}
/** 땅 셰이더에서 꽃잎과 낙엽을 한 장씩 흩는다. 멀면 빛깔만 옅게 섞는다. hs는 땅 셰이더의 난수 */
export const LITTER = `if(kFall>.5){vec4 fall=texture2D(kLitter,vMapUv);if(fall.a>.03){vec3 tone=pow(fall.rgb/fall.a,vec3(2.2));float much=fall.a*(kind==1?.4:kind==2||kind==12?.95:.7)*smoothstep(.74,.92,vUp),cover=0.,shade=1.;
if(coarse<.05){for(int i=0;i<3;i++){float f=float(i);vec2 g=vSpot*(15.-f*1.9)+f*vec2(3.7,8.1),cell=floor(g);float h=hs(cell+f*31.);if(h<much){vec2 q=fract(g)-.5-(vec2(hs(cell+f+5.),hs(cell+f+13.))-.5)*.5;float a=h*61.;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float e=1.-smoothstep(.27,.27+coarse*14.,length(q*vec2(1.,1.55)));cover=max(cover,e);shade=mix(shade,.72+.5*hs(cell+f+29.),e);}}
cover=mix(cover,much*.36,smoothstep(.02,.05,coarse));shade=mix(shade,.93,smoothstep(.02,.05,coarse));}else{cover=much*.36;shade=.93;}
diffuseColor.rgb=mix(diffuseColor.rgb,tone*shade,cover*.94);}}`
