import { stamp, type Crackle } from './crackle'
import type { Tape } from './sketch'

/** 이보다 크면 things의 번호 */
export const THING = 1e15
/** 적은 붓질(`sketch.ts`)을 진짜 붓으로 옮긴다. 옆에서도 부르니 무거운 것을 가져오지 않는다 */
export function replay(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, { steps, names, things }: Tape, sheet: (id: number) => CanvasImageSource) {
  const gradients: CanvasGradient[] = [], to = c as unknown as Record<string, unknown> & Record<string, (...args: unknown[]) => unknown>
  const read = (at: number) => { const v = steps[at]; return v >= THING ? things[v - THING] : v }
  for (let i = 0; i < steps.length;) {
    const name = names[steps[i]], n = steps[i + 1]; i += 2
    if (n < 0) { const v = read(i++) as { gradient?: number } | null; to[name] = (typeof v === 'object' && v?.gradient !== undefined ? gradients[v.gradient] : v) as never; continue }
    const args: unknown[] = []; for (const end = i + n; i < end; i++) args.push(read(i))
    if (name === 'stop') gradients[args[0] as number].addColorStop(args[1] as number, args[2] as string)
    else if (name === 'createLinearGradient' || name === 'createRadialGradient') gradients.push(to[name](...args) as CanvasGradient)
    else if (name === 'drawImage') to[name](sheet((args[0] as { sheet: number }).sheet), ...args.slice(1))
    else if (name === 'crackle') stamp(c, args as unknown as Crackle)
    else to[name](...args)
  }
}
