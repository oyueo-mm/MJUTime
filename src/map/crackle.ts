import { stones } from './stones'

export type Crackle = [tones: string[], joint: string, n: number, gap: number]
/** 무늬 한 장의 크기 */
export const CRACKLE = 256
/** 금이 간 돌무늬 한 장을 찍는다(이어 붙여도 티가 안 난다). n은 한 변의 칸 수. 옆에서도 부른다 */
export function stamp(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, [tones, joint, n, gap]: Crackle) {
  const S = CRACKLE, image = c.createImageData(S, S), rgb = [...tones, joint].map(t => [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16))), last = rgb.pop()!
  let seed = n * 97; const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }, w = S / n, spots = Array.from({ length: n * n }, (_, i) => [(i % n + .1 + random() * .8) * w, (Math.floor(i / n) + .1 + random() * .8) * w, Math.floor(random() * rgb.length), .9 + random() * .2])
  stones(S, n, spots, (at, a, b, own) => { const spot = spots[own], line = Math.min(1, Math.max(0, (b - a) / gap)), grain = spot[3] * (.93 + random() * .14), k = at * 4; for (let i = 0; i < 3; i++) image.data[k + i] = (last[i] + (rgb[spot[2]][i] - last[i]) * line) * grain; image.data[k + 3] = 255 })
  c.putImageData(image, 0, 0)
}
