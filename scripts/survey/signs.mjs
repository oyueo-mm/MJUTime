// node .preview/signs.mjs h|n : 간판 글자판이 벽·판에 묻히거나 겹치는 곳
import { close, free, open } from './open.mjs'
const c=process.argv[2]||'h',p=await open(c,{bare:true})
const r=await p.evaluate(async()=>{const e=__ENGINE__,scene=e.scene;scene.updateMatrixWorld(true)
 const plates=[],rest=[];scene.traverse(m=>{if(!m.isMesh||!m.visible)return;if(m.geometry?.type==='PlaneGeometry'&&m.material?.map?.isCanvasTexture)plates.push(m);else if(!m.isInstancedMesh&&m.geometry?.attributes?.position?.array?.length)rest.push(m)})
 const V=m=>m.position.constructor;const out=[];if(!plates.length)return['no plates']
 const Vec=V(plates[0]);const tris=[] // 가까운 세모만 모은다
 const info=plates.map(m=>{const q=m.geometry.parameters,c=new Vec().setFromMatrixPosition(m.matrixWorld);const n=new Vec(0,0,1).transformDirection(m.matrixWorld);return{m,c,n,w:q.width*m.scale.x,h:q.height*m.scale.y,near:[],text:''}})
 const cell=new Map();info.forEach((i,k)=>{for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){const key=(Math.floor(i.c.x/8)+x)+','+(Math.floor(i.c.z/8)+z);(cell.get(key)??cell.set(key,[]).get(key)).push(k)}})
 const a=new Vec,b=new Vec,d=new Vec
 for(const m of rest){const pos=m.geometry.attributes.position,ix=m.geometry.index,n=ix?ix.count:pos.count;if(pos.isInterleavedBufferAttribute&&!pos.data.array.length)continue
  for(let i=0;i<n;i+=3){const g=k=>ix?ix.getX(i+k):i+k;a.fromBufferAttribute(pos,g(0)).applyMatrix4(m.matrixWorld);b.fromBufferAttribute(pos,g(1)).applyMatrix4(m.matrixWorld);d.fromBufferAttribute(pos,g(2)).applyMatrix4(m.matrixWorld)
   const x0=Math.min(a.x,b.x,d.x),x1=Math.max(a.x,b.x,d.x),z0=Math.min(a.z,b.z,d.z),z1=Math.max(a.z,b.z,d.z);const seen=new Set
   for(let X=Math.floor(x0/8);X<=Math.floor(x1/8)&&X-x0/8<40;X++)for(let Z=Math.floor(z0/8);Z<=Math.floor(z1/8);Z++)for(const k of cell.get(X+','+Z)??[]){if(seen.has(k))continue;seen.add(k);const s=info[k],r=s.w/2+.3;if(x1<s.c.x-r||x0>s.c.x+r||z1<s.c.z-r||z0>s.c.z+r)continue;if(Math.max(a.y,b.y,d.y)<s.c.y-s.h/2||Math.min(a.y,b.y,d.y)>s.c.y+s.h/2)continue;const f=v=>(v.x-s.c.x)*s.n.x+(v.y-s.c.y)*s.n.y+(v.z-s.c.z)*s.n.z;const A=f(a),B=f(b),D=f(d);if(Math.min(A,B,D)>.4||Math.max(A,B,D)<-.03)continue;s.near.push([a.clone(),b.clone(),d.clone()])}}}
 const {Ray}=0||{};const hit=(o,dir,t)=>{const e1=t[1].clone().sub(t[0]),e2=t[2].clone().sub(t[0]),h=dir.clone().cross(e2),A=e1.dot(h);if(Math.abs(A)<1e-9)return null;const s=o.clone().sub(t[0]),u=s.dot(h)/A;if(u<0||u>1)return null;const q=s.cross(e1),v=dir.dot(q)/A;if(v<0||u+v>1)return null;return e2.dot(q)/A}
 for(const s of info){let fight=0,bury=0,N=0,deep=0;const ux=new Vec(1,0,0).transformDirection(s.m.matrixWorld),uy=new Vec(0,1,0).transformDirection(s.m.matrixWorld)
  for(let i=0;i<9;i++)for(let j=0;j<5;j++){N++;const q=s.c.clone().addScaledVector(ux,((i+.5)/9-.5)*s.w*.88).addScaledVector(uy,((j+.5)/5-.5)*s.h*.62).addScaledVector(s.n,.4),dir=s.n.clone().negate();let best=9;for(const t of s.near){const k=hit(q,dir,t);if(k!==null&&k>0&&k<best)best=k}const g=.4-best;if(g>-.012&&g<.012)fight++;else if(g>=.012){bury++;deep=Math.max(deep,g)}}
  if(fight||bury){const img=s.m.material.map.image;out.push(`${[s.c.x,s.c.y,s.c.z].map(v=>v.toFixed(1))} w${s.w.toFixed(1)} h${s.h.toFixed(2)} fight${fight} buried${bury}/${N} deep${deep.toFixed(2)} ${s.m.name}`)}}
 return [`${info.length} plates, ${rest.length} meshes`,...out]})
console.log(r.join('\n'));await free(p);await close()
