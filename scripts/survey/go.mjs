// 걸어서 가 본다: node .preview/go.mjs h x0,z0,x1,z1 ... 출발 높이 → 도착 높이, 못 간 거리
import { chromium } from '@playwright/test'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu']}),p=await b.newPage(),[c,...v]=process.argv.slice(2)
await p.goto('http://127.0.0.1:5174/MJUTime/'+(c==='h'?'#human':'#nature'));await p.waitForSelector('[data-status=ready]',{timeout:60000})
for(const s of v){const q=s.split(',').map(Number);console.log(s,await p.evaluate(([x,z,X,Z])=>{const e=__ENGINE__,w=e.world,k=e.walker;if(!e.walking)e.walk(true);e.drop=null;k.put([x,z],w);k.face(Math.atan2(-(X-x),-(Z-z)),0);const a=k.level;let top=a;for(let i=0;i<60*Math.hypot(X-x,Z-z)/3;i++){if(Math.hypot(X-k.x,Z-k.z)<.4)break;k.face(Math.atan2(-(X-k.x),-(Z-k.z)),0);k.step(1/60,0,1,4,w);top=Math.max(top,k.level)}return `${a.toFixed(2)} → ${k.level.toFixed(2)} (최고 ${top.toFixed(2)}), 남은 ${Math.hypot(X-k.x,Z-k.z).toFixed(1)}m at ${k.x.toFixed(1)},${k.z.toFixed(1)}`},q))}
await b.close()
