// 고양이, 잉어, 비둘기, 셔틀버스 짧은 영상의 장면을 cl/에. node clips.mjs cat|koi|pig|bus
import {start} from './lib.mjs'
const N=process.argv[2]==='bus'?60:40,k=process.argv[2]
const C={cat:{campus:'human',s:{season:'spring',time:'day',near:[-303.2,234.2],cam:[[-302.95,48.68,233.9],[-303.93,48.45,232.6],30]},pre:200},
koi:{campus:'human',s:{season:'summer',time:'day',near:[-146.9,267.2],cam:[[-146.7,34.55,266.1],[-148.35,32.3,264.75],44]},pre:260},
pig:{campus:'human',s:{season:'spring',time:'day',near:[-202,281],level:32.5,cam:[[-203.2,33.35,280.4],[-207.5,32.55,275.5],40]},pre:60},
bus:{campus:'nature',s:{season:'spring',time:'day',near:[172,-120]},pre:0}}[k]
const {b,p,shot}=await start({w:640,h:640,campus:C.campus})
if(k==='bus'){const at=await p.evaluate(()=>{const e=__ENGINE__,bs=e.world.buses;for(let i=0;i<4000;i++){bs.traffic.step(.05,null);if(i%4)continue;for(const c of bs.cars){if(c.bus.track.route.name!=='셔틀버스'&&c.bus.track.route.look!=='shuttle')continue;bs.advance(.05,e.camera.position,e.view,e.sun.position,null);if(!c.bus.away&&Math.hypot(c.x-143,c.z+130)<4)return [i,c.x,c.z,c.yaw,e.world.floor(c.x,c.z)]}}throw new Error('셔틀버스가 안 옴')})
 at[1]=152.2;at[2]=-117;at[4]=179.38;const y=at[4];C.s.cam=[[at[1]+9.5,y+2.2,at[2]-6.5],[at[1]+1.5,y+1.9,at[2]+5],58];C.s.near=[C.s.cam[0][0],C.s.cam[0][2]]}
await shot({...C.s,dt:.05,steps:C.pre||1,fresh:1},`/tmp/${k}.jpg`)
if(k==='pig'){const q=await p.evaluate(()=>{const e=__ENGINE__,g=e.world.birds.groups.filter(g=>g.swarm&&g.flock.kind==='pigeon').map(g=>g.swarm.birds.map(b=>[b.x,b.y,b.z])).sort((a,b)=>Math.hypot(a[0][0]+203,a[0][2]-280)-Math.hypot(b[0][0]+203,b[0][2]-280))[0];return g});const m=[0,1,2].map(i=>q.map(v=>v[i]).sort((a,b)=>a-b)[q.length>>1])
 C.s.cam=[[m[0]+2.6,m[1]+.95,m[2]+2.6],[m[0],m[1]+.1,m[2]],44];C.s.near=[m[0]+4,m[2]+4];await shot({...C.s,dt:.05,steps:20,fresh:1},'/tmp/pig2.jpg')}
for(let i=0;i<N;i++)await shot({...C.s,dt:1/24,steps:2},`cl/${k}-${String(i).padStart(3,'0')}.jpg`,.93)
await b.close()
