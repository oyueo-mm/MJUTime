// node .preview/look.mjs 이름:h|n:x,z,거리,방향,각  또는 이름:h|n:w:x,z,yaw도,pitch도   → .preview/shots/look.png 로 붙임
import { close, free, open, settle } from './open.mjs'
const W=+(process.env.W||1000),H=+(process.env.H||640)
const specs=process.argv.slice(2).map(s=>{const [n,c,...r]=s.split(':');return {n,c,fov:+(process.env.FOV||0),walk:r[0]==='w',v:r.at(-1).split(',').map(Number)}})
for(const c of ['h','n']){const mine=specs.filter(s=>s.c===c);if(!mine.length)continue
 const p=await open(c,{width:W,height:H,bare:true,labels:Boolean(process.env.L)})
 if(process.env.T)await p.evaluate(t=>__ENGINE__.setTime(t),process.env.T); if(process.env.S)await p.evaluate(t=>__ENGINE__.setSeason(t),process.env.S)
 for(const s of mine){await p.evaluate(s=>{const e=__ENGINE__,R=Math.PI/180;if(s.walk){if(!e.walking)e.walk(true);e.drop=null;e.walker.face(s.v[2]*R,(s.v[3]||0)*R);if(s.fov)e.wide=s.fov;e.put([s.v[0],s.v[1]]);if(s.fov){e.setFov();e.walker.eye+=.75;e.camera.position.y+=.75;e.dirty=true}}else{if(e.walking)e.walk(false);e.rig.fly({x:s.v[0],z:s.v[1],distance:s.v[2],heading:s.v[3]*R,tilt:s.v[4]*R,lift:6},0);e.dirty=true}},s);await settle(p);await p.screenshot({path:`.preview/shots/${s.n}.png`})
  if(s.walk)console.log(s.n,JSON.stringify(await p.evaluate(()=>{const d=__MAP__();return [d.camera.map(v=>+v.toFixed(1)),d.blocked,d.calls,d.triangles]})))}
 await free(p)}
await close()
