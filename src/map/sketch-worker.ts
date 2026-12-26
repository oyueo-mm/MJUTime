import type { Job } from './sketch'
import { replay } from './sketch-replay'

const PAD = 2048, kept = new Map<number, OffscreenCanvas>(); let line = Promise.resolve(), pad: OffscreenCanvasRenderingContext2D | null = null
const board = (width: number, height: number) => new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
/** 판을 새로 만들 때마다 짓는 쪽이 쉴 때까지 멈추는 브라우저가 있다. 판 하나를 지우고 다시 쓴다 */
const wiped = () => { if (pad) pad.reset(); else pad = board(PAD, PAD); return pad }
const make = async ({ id, width, height, tape, flip, keep }: Job) => {
  let image: ImageBitmap | null = null
  try {
    const own = keep || width > PAD || height > PAD || !('reset' in OffscreenCanvasRenderingContext2D.prototype), c = own ? board(width, height) : wiped()
    replay(c, tape, id => kept.get(id)!); if (keep) kept.set(id, c.canvas)
    image = await createImageBitmap(c.canvas, 0, 0, width, height, { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  } catch { /* 빈 그림을 받으면 저쪽에서 직접 칠한다 */ }
  self.postMessage({ id, image }, { transfer: image ? [image] : [] })
}
self.onmessage = ({ data }: MessageEvent<Job>) => { line = line.then(() => make(data)) }
