import { weave } from './grain-data'

self.onmessage = ({ data: N }: MessageEvent<number>) => { const data = weave(N); self.postMessage(data, { transfer: [data.buffer] }) }
