// node .preview/ev.mjs h|n '식(e=엔진)'
import { chromium } from '@playwright/test'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu']}),p=await b.newPage(),[c,s]=process.argv.slice(2)
await p.goto('http://127.0.0.1:5174/MJUTime/'+(c==='h'?'#human':'#nature'));await p.waitForSelector('[data-status=ready]',{timeout:60000})
console.log(JSON.stringify(await p.evaluate(s=>{const e=__ENGINE__;return eval(s)},s)));await b.close()
