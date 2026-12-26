// 대표 그림, 사계절, 지어지는 순서의 바탕 장면을 st/에. node scenes.mjs hero|herom|sea|stage
import {start} from './lib.mjs'
const W=1920
const J={
hero:['human',W,1000,[['hero-day',{season:'spring',time:'day',sky:[-275,300,246,32,10,54]}],['hero-dusk',{time:'dusk'}],['hero-night',{time:'night'}]].map(([n,s])=>[n,{sky:[-275,300,246,32,10,54],...s}])],
herom:['human',960,1120,[['herom-day',{season:'spring',time:'day'}],['herom-dusk',{time:'dusk'}],['herom-night',{time:'night'}]].map(([n,s])=>[n,{sky:[-262,300,310,32,12,64],fov:46,...s}])],
sea:['nature',W,900,['spring','summer','autumn','winter'].map(q=>['sea-'+q,{season:q,time:'day',sky:[96,-120,240,203,19,8]}])],
}
J.stage=['nature',1600,800,[1,2,3,4].map(k=>['stage-'+k,{season:'spring',time:'day',sky:[110,-130,330,212,24,4],stage:k}])]
const [c,w,h,L]=J[process.argv[2]]
const {b,shot}=await start({w,h,campus:c})
for(const [n,s] of L)await shot({...s,fresh:1},`st/${n}.jpg`,.95)
await b.close()
