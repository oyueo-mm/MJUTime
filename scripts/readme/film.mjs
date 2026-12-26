// 정문에서 도서관까지 걷는 영상의 장면을 fr/에. node film.mjs 처음 끝 (0 116, 셋으로 나눠 함께 돌리면 1분쯤)
import {start} from './lib.mjs'; import fs from 'fs'
export const FPS=12
const K=[ // t, 눈, 보는 점, fov
[0,[-168,128,452],[-262,34,300],46],[1.6,[-196,84,392],[-250,38,285],50],[3.2,[-230.5,35.4,322],[-232,38.5,284],60],[4.3,[-231.8,33.7,306],[-231.5,37.4,276],64],[5.6,[-231.4,33.8,288],[-228,36.2,262],64],[6.6,[-228.2,34.1,272],[-212,37,252],64],[7.4,[-223.4,34.2,265.2],[-200,38,247],64],[8.2,[-217.6,34.2,263.4],[-192,38.6,246],64],[9.6,[-214.6,34.2,264],[-192,38.2,249.5],64]]
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
export function at(t){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const u=Math.min(1,(t-K[i][0])/(K[i+1][0]-K[i][0])),g=j=>K[Math.max(0,Math.min(K.length-1,j))];const v=k=>[0,1,2].map(n=>cr(g(i-1)[k][n],g(i)[k][n],g(i+1)[k][n],g(i+2)[k][n],u));return [v(1),v(2),K[i][3]+(K[i+1][3]-K[i][3])*u]}
const N=Math.round(9.6*FPS)+1,[a,z,step=1]=process.argv.slice(2).map(Number)
const {b,shot}=await start({w:1200,h:600,campus:'human'});fs.mkdirSync('fr',{recursive:true})
for(let i=a;i<Math.min(z,N);i+=step){const cam=at(i/FPS);cam[0][1]=Math.max(cam[0][1],33.6);await shot({season:'spring',time:'day',cam,near:i/FPS<3.2?[-230.5,318]:undefined,dt:1/FPS,steps:i===a?Math.max(1,a):step,fresh:i===a},`fr/w-${String(i).padStart(3,'0')}.jpg`,.92)}
await b.close();console.log('ok',a,N)
