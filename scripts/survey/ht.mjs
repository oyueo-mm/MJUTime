// node .preview/ht.mjs h|n x,z x,z ... 땅 높이
import { close, free, open } from './open.mjs'
const [c,...v]=process.argv.slice(2),p=await open(c)
const q=v.map(s=>s.split(',').map(Number));const r=await p.evaluate(q=>{const w=__ENGINE__.world,g=w.ground;return q.map(([x,z])=>g.at(x,z).toFixed(2))},q);q.forEach((a,i)=>console.log(a.join(','),r[i]));await free(p);await close()
