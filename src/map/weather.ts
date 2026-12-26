import * as THREE from 'three'
import type { Kind } from './plants'
import type { Season } from './trees'
import { low, type Stand } from './ways'

/** 철마다 바닥에 앉는 것: 겨울 눈, 봄 벚꽃잎, 가을 낙엽. 실제 설경·벚꽃·단풍 사진을 보고 맞췄고 쌓인 자리와 두께는 어림이다.
 *  눈은 땅·바닥·지붕·나무가 같은 값을 보고 저마다 셰이더에서 덮고, 꽃잎과 낙엽은 나무 밑을 칠한 그림 한 장을 땅만 읽는다 */
export const snow = { value: 0 }
/** 먼 산이 물든 정도. 가을에만 1 */
export const tinted = { value: 0 }
/** 먼 산과 둘레 들판의 가을과 겨울. wood는 숲인 정도(0~1), at은 자리, ns는 그 셰이더의 얼룩 함수. 솔숲은 덩어리로 남아 늘 푸르다. 빛깔은 지도 안의 물든 나무를 멀리서 본 색에 맞춘 어림 */
export const HILLS_TURN = `float pine=smoothstep(.5,.66,ns(at*.0125+40.)*.7+ns(at*.05+7.)*.3),patch_=ns(at*.024+11.)*.6+ns(at*.08+3.)*.4;
if(kTurn>.5){vec3 leaf=mix(mix(vec3(.125,.046,.018),vec3(.2,.088,.022),smoothstep(.25,.5,patch_)),vec3(.25,.15,.032),smoothstep(.5,.78,patch_))*(.7+.6*ns(at*.13+5.));
diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),vec3(1.18,1.,.78),(1.-wood)*smoothstep(1.02,1.2,diffuseColor.g/diffuseColor.r)),leaf,wood*(1.-pine*.85));}
if(kSnow>.5){vec3 bare=mix(vec3(.2,.185,.18)*(.75+.5*patch_),diffuseColor.rgb*.9,pine);diffuseColor.rgb=mix(mix(diffuseColor.rgb,bare,wood),vec3(.7,.74,.8),mix(.86,.5-.22*pine,wood)*(.72+.4*ns(at*.03+21.)));}`
/** 눈빛. 그늘은 하늘빛을 받아 푸르다 */
const WHITE = 'vec3(.7,.74,.8)'
/** 셰이더 토막. noise는 그 셰이더에 있는 얼룩 함수. cover는 덮는 정도(0~1): 풀밭은 다 덮이고 쓸어 낸 길에는 얼룩으로 남는다 */
export const snowHead = (noise: string) => `uniform float kSnow;
vec3 snowed(vec3 c,vec2 p,float cover,float wide){float n=${noise}(p*.31)*.55+${noise}(p*1.3+9.)*.3+(wide<.4?${noise}(p*5.3+3.)*.15:.075),s=smoothstep(1.-cover-.1,1.-cover+.14,n)*step(.01,cover);
return mix(c,${WHITE}*(.93+.1*${noise}(p*2.7)+(wide<.05?(${noise}(p*21.)-.5)*.06:0.)),s*kSnow*.96);}`

/** 가을에 물든 잎의 빛깔(색상·짙기·밝기). 가지의 잎과 떨어진 잎이 같이 쓴다. h는 나무마다 다른 0~1 */
export const turned = (kind: Kind, h: number): [number, number, number] => kind === 11 ? [.99 + h * .05, .74, .41 + h * .07] : kind === 2 || kind === 9 || kind === 18 ? [.125 + h * .02, .8, .47 + h * .06] : kind === 1 ? [.025 + h * .055, .7, .43 + h * .09] : [.05 + h * .1, .62, .42 + h * .08]
/** 떨어진 꽃잎과 잎의 빛깔과 빽빽함. 안 떨구는 나무는 null. 가지의 잎은 잎 그림을 거치며 노란빛이 돌아 떨어진 잎도 그만큼 노랗게 */
export function fallen(kind: Kind, season: Season, h: number): [string, number] | null {
  if (season === 'spring') return kind === 1 ? ['255,214,226', .8] : null
  if (season !== 'autumn' || low(kind) || [3, 6, 14, 16].includes(kind)) return null
  const [hue, deep, light] = turned(kind, h), { r, g, b } = new THREE.Color().setHSL(hue + (kind === 11 ? 0 : .008), deep + .08, light - .02).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace)
  return [[r, g, b].map(v => Math.round(v * 255)).join(','), kind === 11 ? .8 : hue > .12 ? .95 : .62]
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
/** 땅 셰이더에서 꽃잎과 낙엽을 흩는다. 멀수록 몇 장씩 뭉친 큰 점으로 바꿔 그려 바닥빛과 섞여 탁해지지 않게 하고, 아주 멀면 거의 안 보인다. hs는 땅 셰이더의 난수 */
export const LITTER = `if(kFall>.5&&coarse<.6){vec4 fall=texture2D(kLitter,vMapUv);if(fall.a>.03){vec3 tone=pow(fall.rgb/fall.a,vec3(2.2));float much=fall.a*(kind==1?.4:kind==2||kind==12?.8:.7)*smoothstep(.74,.92,vUp);
float far=max(0.,log2(coarse/.019)),step0=floor(far),mixed=smoothstep(.3,.9,far-step0);
for(int i=0;i<4;i++){float f=float(i),up=step0+(i<2?0.:1.),part=i<2?1.-mixed:mixed,size=exp2(up),odd=mod(f,2.);if(part<.01)continue;vec2 g=vSpot*(15.-odd*2.7)/size+odd*vec2(3.7,8.1)+up*vec2(11.3,5.9),cell=floor(g);float h=hs(cell+f*31.+up*7.);
if(h<much*mix(1.,.55,min(1.,up*.4))){vec2 q=fract(g)-.5-(vec2(hs(cell+f+5.),hs(cell+f+13.))-.5)*.45;float a=h*61.;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float soft=coarse*15./size,e=1.-smoothstep(.29-soft*.5,.29+soft*.9,length(q*vec2(1.,1.5)));diffuseColor.rgb=mix(diffuseColor.rgb,tone*(.78+.42*hs(cell+f+29.)),e*part*.94*smoothstep(.6,.25,coarse));}}}}`
