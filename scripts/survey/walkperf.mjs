// 달리며/끌며 실제 프레임 간격과 CPU 프로파일. node .preview/walkperf.mjs
import { chromium } from '@playwright/test'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']}),BASE=process.env.BASE||'http://127.0.0.1:5174/MJUTime/'
for(const [c,name,v] of [['human','걷기 정문→위','-200,335,-60'],['human','걷기 거북골로','-150,372,-70'],['human','지도 끌기',''],['nature','걷기 정문길','72,-330,180'],['nature','걷기 방목 앞','53,28,180'],['nature','지도 끌기','']]){
 const p=await(await b.newContext({viewport:{width:1440,height:810},deviceScaleFactor:2})).newPage(),s=await p.context().newCDPSession(p);await p.goto(BASE+'#'+c);await p.waitForSelector('[data-status=ready]',{timeout:90000});await p.waitForTimeout(4000)
 if(v)await p.evaluate(v=>{const e=__ENGINE__;e.walk(true);e.drop=null;e.walker.face(v[2]*Math.PI/180,0);e.put([v[0],v[1]])},v.split(',').map(Number));await p.waitForTimeout(1500)
 await p.evaluate(()=>{window.G=[];let l=performance.now();const f=()=>{const n=performance.now();G.push(n-l);l=n;window.H=requestAnimationFrame(f)};f()})
 await s.send('Profiler.enable');await s.send('Profiler.start')
 if(v){await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW');await p.waitForTimeout(7000);await p.keyboard.up('KeyW')}
 else{await p.mouse.move(700,400);await p.mouse.down();for(let i=0;i<110;i++){await p.mouse.move(700+240*Math.sin(i/14),400+90*Math.sin(i/9));await p.waitForTimeout(30)}await p.mouse.up()}
 const {profile}=await s.send('Profiler.stop'),self={},N=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((id,i)=>{const f=N.get(id).callFrame,k=f.functionName+'@'+f.url.split('/').pop().split('?')[0]+':'+f.lineNumber;self[k]=(self[k]||0)+profile.timeDeltas[i]/1000})
 const g=await p.evaluate(()=>G),t=[...g].sort((a,b)=>a-b),q=f=>+t[Math.floor(t.length*f)].toFixed(0)
 console.log(name,JSON.stringify({프레임:g.length,중간:q(.5),느린5퍼:q(.95),최악:q(.999),'50ms넘음':g.filter(x=>x>50).length,ratio:await p.evaluate(()=>__MAP__().ratio)}));console.log('   ',Object.entries(self).filter(([k])=>!/idle|program/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k+' '+v.toFixed(0)).join(' | '))
 await p.close()}
await b.close()
