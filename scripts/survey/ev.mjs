// node .preview/ev.mjs h|n '식(e=엔진)'
import { close, free, open } from './open.mjs'
const [c,s]=process.argv.slice(2),p=await open(c)
console.log(JSON.stringify(await p.evaluate(s=>{const e=__ENGINE__;return eval(s)},s)));await free(p,/[^=!<>]=[^=>]|\bset|delete/.test(s)) /* 값을 바꾼 식이면 다음엔 새로 연다 */;await close()
