// node .preview/top.mjs 이름:h|n:x0,z0,x1,z1,px/m  위에서 본 우리 지도(직교). grid.py와 같은 범위
import { close, free, open, settle } from './open.mjs'
for(const s of process.argv.slice(2)){const[n,c,v]=s.split(':'),[x0,z0,x1,z1,k]=v.split(',').map(Number),W=Math.round((x1-x0)*k),H=Math.round((z1-z0)*k),p=await open(c,{width:W,height:H,bare:true,labels:false})
await p.evaluate(([x,z,h])=>{const e=__ENGINE__;e.rig.fly({x,z,distance:h/2/Math.tan(4*Math.PI/180),heading:0,tilt:1.5,lift:0},0);e.rig.now.tilt=e.rig.want.tilt=1.5705;e.camera.fov=8;e.camera.far=9000;e.camera.updateProjectionMatrix();e.setFov=()=>{};e.dirty=true},[(x0+x1)/2,(z0+z1)/2,z1-z0]);await settle(p);await p.screenshot({path:`.preview/shots/${n}.png`});await free(p)}
await close()
