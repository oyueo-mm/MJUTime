// node .preview/ht.mjs h|n x,z x,z ... 땅 높이
import { chromium } from '@playwright/test'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu']}),p=await b.newPage(),[c,...v]=process.argv.slice(2)
await p.goto('http://127.0.0.1:5174/MJUTime/'+(c==='h'?'#human':'#nature'));await p.waitForSelector('[data-status=ready]',{timeout:60000})
const q=v.map(s=>s.split(',').map(Number));const r=await p.evaluate(q=>{const w=__ENGINE__.world,g=w.ground;return q.map(([x,z])=>g.at(x,z).toFixed(2))},q);q.forEach((a,i)=>console.log(a.join(','),r[i]));await b.close()
