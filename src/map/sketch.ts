import * as THREE from 'three'
import type { Crackle } from './crackle'
import { fresh } from './pictures'
import { replay, THING } from './sketch-replay'

/**
 * 큰 그림은 옆에서 칠한다. 여기서는 붓질을 차례대로 적기만 하고(`Recorder`), 칠하는 일(인문 1.2초쯤)은 sketch-worker.ts가 맡는다.
 * 그동안 캠퍼스를 계속 짓고, 처음 그리기 전에 `sketched()`로 다 됐는지 기다린다. 옆에서 못 칠하는 브라우저는 여기서 바로 칠한다.
 */
export type Brush = CanvasRenderingContext2D
/** 적은 붓질. steps는 [이름 번호, 값 개수, 값…]이 이어진 줄이고 개수 -1은 넣는 값. 수가 아닌 값은 things에 두고 THING + 번호로 적는다: 수십만 붓질도 바로 넘어간다 */
export interface Tape { steps: Float64Array<ArrayBuffer>; names: string[]; things: unknown[] }
/** 붓질 속에서 다른 것을 가리키는 표: 그러데이션 번호, 먼저 칠한 그림 번호 */
interface Mark { gradient?: number; sheet?: number }
export interface Job { id: number; width: number; height: number; tape: Tape; /** 위아래를 뒤집어 돌려줄지. 그림 조각(ImageBitmap)은 옮길 때 못 뒤집는다 */ flip: boolean; /** 다음 그림이 가져다 쓰는 그림 */ keep: boolean }

class Gradient { constructor(readonly gradient: number, private readonly add: (name: string, ...args: unknown[]) => void) {} addColorStop(at: number, tone: string) { this.add('stop', this.gradient, at, tone) } }
let ruler: Brush | null = null
/** 글자 너비는 바로 알아야 자리를 잡는다 */
const measure = (font: string, text: string) => { ruler ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!; ruler.font = font; return ruler.measureText(text) }
const START: Record<string, unknown> = { globalAlpha: 1, lineCap: 'butt', lineJoin: 'miter', lineWidth: 1, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', fillStyle: '#000000', strokeStyle: '#000000', globalCompositeOperation: 'source-over' }

/** 붓질을 받아 적는 가짜 붓. 점 색을 되읽는 것(getImageData)은 못 한다 */
export function recorder(width: number, height: number) {
  const steps: number[] = [], names: string[] = [], things: unknown[] = [], codes = new Map<string, number>(), words = new Map<string, number>()
  const code = (name: string) => { let k = codes.get(name); if (k === undefined) { codes.set(name, k = names.length); names.push(name) } return k }
  const value = (v: unknown) => { if (typeof v === 'number') return v; if (typeof v !== 'string') return THING + things.push(v) - 1; let k = words.get(v); if (k === undefined) words.set(v, k = things.push(v) - 1); return THING + k }
  const add = (name: string, ...args: unknown[]) => { steps.push(code(name), args.length); for (const v of args) steps.push(value(v)) }
  let state = { ...START }, dash: number[] = [], count = 0; const stack: [typeof state, number[]][] = []
  const own: Record<string, unknown> = {
    canvas: { width, height },
    save() { stack.push([state, dash]); state = { ...state }; add('save') },
    restore() { const last = stack.pop(); if (last) [state, dash] = last; add('restore') },
    setLineDash(list: number[]) { dash = [...list]; add('setLineDash', dash) }, getLineDash: () => [...dash],
    measureText: (text: string) => measure(state.font as string, text),
    createImageData: (w: number, h: number) => new ImageData(w, h),
    createLinearGradient(...args: number[]) { add('createLinearGradient', ...args); return new Gradient(count++, add) },
    createRadialGradient(...args: number[]) { add('createRadialGradient', ...args); return new Gradient(count++, add) },
    drawImage(from: unknown, ...rest: number[]) { if (!(from instanceof Sheet)) throw new Error('sketch: drawImage'); add('drawImage', { sheet: from.id } satisfies Mark, ...rest) },
  }
  const brush = new Proxy(own, {
    get: (_, name: string) => name in own ? own[name] : name in state ? state[name] : (own[name] = (...args: unknown[]) => { add(name, ...args) }),
    set: (_, name: string, next: unknown) => { if (state[name] !== next) { state[name] = next; steps.push(code(name), -1, value(next instanceof Gradient ? { gradient: next.gradient } satisfies Mark : next)) } return true },
  }) as unknown as Brush
  return { brush, tape: (): Tape => ({ steps: Float64Array.from(steps), names, things }) }
}

/** 금이 간 돌무늬를 찍게 적는다. 점마다 재는 셈도 옆에서 한다 */
export const stamped = (c: Brush, look: Crackle) => { (c as unknown as { crackle(...look: Crackle): void }).crackle(...look) }
/** 칠하기를 맡긴 그림. 다 되면 done이 부른다 */
export class Sheet { constructor(readonly id: number) {} }
interface Order { job: Job; done: (image: ImageBitmap | HTMLCanvasElement) => void; settle: () => void; hand?: Hand }
/** 칠하는 손. load는 남은 붓질 */
interface Hand { worker: Worker; load: number }
/** 칸이 넉넉하면 둘이 나눠 칠한다 */
const HANDS = typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 4 ? 2 : 1
const orders = new Map<number, Order>(), kept = new Map<number, HTMLCanvasElement | ImageBitmap>(), waiting = new Set<Promise<void>>(), owner = new Map<number, Hand>()
let hands: Hand[] = [], serial = 0, able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined'
fresh(() => kept.clear())

/** 여기서 칠한다: 옆에서 못 칠할 때 */
function here({ job, done, settle }: Order) {
  const canvas = document.createElement('canvas'); canvas.width = job.width; canvas.height = job.height
  replay(canvas.getContext('2d', { willReadFrequently: true })!, job.tape, id => kept.get(id)!); if (job.keep) kept.set(job.id, canvas); done(canvas); settle()
}
/** 옆에서 못 하면 맡긴 것을 모두 차례대로 여기서 */
function giveUp() { able = false; dismiss(); const left = [...orders.values()]; orders.clear(); left.forEach(here) }
function dismiss() { for (const { worker } of hands) worker.terminate(); hands = []; owner.clear() }
/** 미리 불러 둔다: 처음 그림이 올 때쯤 깨어 있게 */
export function sharpen() {
  if (!able || hands.length) return
  try { hands = Array.from({ length: HANDS }, () => ({ worker: new Worker(new URL('./sketch-worker.ts', import.meta.url), { type: 'module' }), load: 0 })) } catch { giveUp(); return }
  for (const { worker } of hands) {
    worker.onmessage = ({ data: { id, image } }: MessageEvent<{ id: number; image: ImageBitmap | null }>) => {
      const order = orders.get(id); if (!order) { image?.close(); return } if (!image) { giveUp(); return }
      orders.delete(id); order.hand!.load -= effort(order.job); if (order.job.keep) kept.set(id, image); order.done(image); order.settle()
    }
    worker.onerror = event => { event.preventDefault(); giveUp() }
  }
}
/** 넓이와 붓질로 어림한 품 */
const effort = ({ width, height, tape }: Job) => width * height / 8 + tape.steps.length
/** 그림 하나를 맡긴다. 다 되면 done을 부른다 */
export function paint(width: number, height: number, tape: Tape, done: Order['done'], { flip = false, keep = false } = {}): Sheet {
  const id = serial++, job: Job = { id, width, height, tape, flip, keep }
  const wait = new Promise<void>(settle => {
    const order: Order = { job, done, settle }; sharpen(); if (!able) { here(order); return }
    const base = tape.things.find(thing => (thing as Mark | null)?.sheet !== undefined) as Mark | undefined // 먼저 칠한 그림을 쓰면 그 그림을 칠한 손에게
    const hand = order.hand = (base && owner.get(base.sheet!)) ?? hands.reduce((a, b) => b.load < a.load ? b : a); hand.load += effort(job); if (keep) owner.set(id, hand)
    orders.set(id, order); hand.worker.postMessage(job)
  })
  waiting.add(wait); void wait.then(() => waiting.delete(wait)); return new Sheet(id)
}
/** 맡긴 그림이 모두 다 됐을 때 */
export async function sketched() { while (waiting.size) await Promise.all(waiting) }
/** 다 연 뒤에는 돌려보낸다. 다음에 맡길 때 다시 부른다 */
export function rest() { if (!orders.size) { dismiss(); kept.clear() } }

/** 옆에서 칠하는 그림. 다 되기 전에는 크기만 있고 그래픽 장치에 올리지 않는다 */
export class Picture extends THREE.CanvasTexture {
  constructor(width: number, height: number, draw: ((c: Brush) => void) | Tape, options: { flip?: boolean; keep?: boolean } = {}) {
    super({ width, height } as HTMLCanvasElement); this.version = 0; this.flipY = options.flip ?? true
    let tape = draw as Tape; if (typeof draw === 'function') { const rec = recorder(width, height); draw(rec.brush); tape = rec.tape() }
    this.sheet = paint(width, height, tape, image => { this.source.data = image; for (const one of this.twins) one.needsUpdate = true; this.twins.length = 0 }, { ...options, flip: this.flipY })
  }
  readonly sheet: Sheet
  private readonly twins: THREE.Texture[] = [this]
  /** 같은 그림을 다르게 펴서 쓰는 것도 그림이 다 돼야 올린다 */
  clone(): this { const twin = new THREE.CanvasTexture(this.image as HTMLCanvasElement).copy(this); if (this.twins.length) { twin.version = 0; this.twins.push(twin) } return twin as this }
}
/** 붓을 먼저 받아 그리고 나중에 done으로 맡긴다 */
export function easel(width: number, height: number) { const { brush: c, tape } = recorder(width, height); return { c, done: () => new Picture(width, height, tape()) } }
