// node .preview/float.mjs h|n x0,z0,x1,z1 : 땅이나 다른 것에 닿지 않고 떠 있는 조각 찾기
import { chromium } from '@playwright/test'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu']}),p=await b.newPage(),[c,v]=process.argv.slice(2),R=v.split(',').map(Number);p.on('pageerror',e=>console.log('ERR',e.message))
await p.goto('http://127.0.0.1:5174/MJUTime/'+(c==='h'?'#human':'#nature'));await p.waitForSelector('[data-status=ready]',{timeout:60000})
const r=await p.evaluate(([X0,Z0,X1,Z1])=>{const w=__ENGINE__.world,g=w.ground,root=w.group??w.scene??__ENGINE__.scene,P=[];root.updateMatrixWorld(true)
root.traverse(m=>{if(!m.isMesh||m.isInstancedMesh||!m.geometry.attributes.position)return;const a=m.geometry.attributes.position,ix=m.geometry.index,n=ix?ix.count:a.count;if(n>900000)return;m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);if(bb.max.x<X0||bb.min.x>X1||bb.max.z<Z0||bb.min.z>Z1)return
if(bb.max.x-bb.min.x>900)return
const ids=new Map(),par=[],box=[],find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},V=new m.position.constructor(),get=i=>{V.fromBufferAttribute(a,ix?ix.getX(i):i).applyMatrix4(m.matrixWorld);const k=Math.round(V.x*200)+','+Math.round(V.y*200)+','+Math.round(V.z*200);let id=ids.get(k);if(id===undefined){id=par.length;ids.set(k,id);par.push(id);box.push([V.x,V.y,V.z,V.x,V.y,V.z])}return id}
for(let i=0;i<n;i+=3){const q=[get(i),get(i+1),get(i+2)];for(const s of [1,2]){const A=find(q[0]),B=find(q[s]);if(A!==B)par[B]=A}}
const out=new Map();box.forEach((o,i)=>{const f=find(i),h=out.get(f);if(!h)out.set(f,[...o]);else for(let k=0;k<3;k++){h[k]=Math.min(h[k],o[k]);h[k+3]=Math.max(h[k+3],o[k+3])}})
for(const o of out.values())if(o[3]>X0&&o[0]<X1&&o[5]>Z0&&o[2]<Z1)P.push({o,name:(m.material.color?.getHexString?.()||'')+(m.name||'')})})
const ok=P.map(({o})=>{for(const f of [0,.25,.5,.75,1])for(const e of [0,.5,1])if(o[1]<g.at(o[0]+(o[3]-o[0])*f,o[2]+(o[5]-o[2])*e)+.12)return true;return false}),cell=new Map(),key=(x,z)=>x+','+z,S=4,cells=o=>{const l=[];for(let x=Math.floor((o[0]-.1)/S);x<=Math.floor((o[3]+.1)/S);x++)for(let z=Math.floor((o[2]-.1)/S);z<=Math.floor((o[5]+.1)/S);z++)l.push(key(x,z));return l}
P.forEach(({o},i)=>{for(const k of cells(o)){if(!cell.has(k))cell.set(k,[]);cell.get(k).push(i)}});const q=ok.map((v,i)=>v?i:-1).filter(i=>i>=0),E=.09
while(q.length){const i=q.pop(),o=P[i].o;for(const k of cells(o))for(const j of cell.get(k))if(!ok[j]){const u=P[j].o;if(u[0]<o[3]+E&&u[3]>o[0]-E&&u[1]<o[4]+E&&u[4]>o[1]-E&&u[2]<o[5]+E&&u[5]>o[2]-E){ok[j]=true;q.push(j)}}}
return {n:P.length,bad:P.filter((_,i)=>!ok[i]).map(({o,name})=>[name,...[(o[0]+o[3])/2,(o[2]+o[5])/2,o[3]-o[0],o[4]-o[1],o[5]-o[2],o[1]-g.at((o[0]+o[3])/2,(o[2]+o[5])/2)].map(v=>+v.toFixed(1))].join(' '))}},R)
console.log(r.n,'조각, 떠 있는 것',r.bad.length);console.log(r.bad.slice(0,60).join('\n'));await b.close()
