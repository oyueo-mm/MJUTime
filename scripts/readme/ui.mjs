// 진짜 화면을 st/ui-*.png로. node ui.mjs route|card|room|w-n-garden
import { chromium } from '@playwright/test'
import { LAUNCH, PORT } from './lib.mjs'
const b = await chromium.launch(LAUNCH)
const which=process.argv[2], U=`http://127.0.0.1:${PORT}/MJUTime/`
const open=async(o,hash,season,time='day')=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.addInitScript(([s,t])=>{localStorage.setItem('mju-season',s);localStorage.setItem('mju-time',t);localStorage.setItem('mju-guide','1');Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})},[season,time]);await p.goto(U+hash);await p.waitForSelector('[data-status=ready]',{timeout:90000});return p}
const sharp=async(p,ms)=>{await p.waitForTimeout(ms);await p.evaluate(()=>{const e=__ENGINE__;cancelAnimationFrame(e.frame);e.tick=()=>{};e.renderer.setPixelRatio(devicePixelRatio);e.refine();while(e.world.busy())e.world.advance(e.renderer,12);e.thin();e.renderer.shadowMap.needsUpdate=true;e.renderer.render(e.scene,e.camera);e.placeLabels();e.placePins()})}
const D={viewport:{width:1280,height:760},deviceScaleFactor:1.5}, M={viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true}
if(which==='route'){const p=await open(D,'#nature/gate>n-myeongjin','spring');await sharp(p,6000);await p.screenshot({path:'st/ui-route.png'})}
if(which==='card'){const p=await open(D,'#human/h-main','spring');await sharp(p,7000);await p.screenshot({path:'st/ui-card.png'})}
if(which==='room'){const p=await open(M,'#human/S4318','spring');await sharp(p,6000);await p.screenshot({path:'st/ui-room.png'})}
if(which.startsWith('w-')){const id=which.slice(2),p=await open(M,'#nature/'+id,'spring');await p.waitForTimeout(3000);await p.getByRole('button',{name:'여기서 걷기'}).click();await sharp(p,14000);await p.screenshot({path:'st/ui-'+which+'.png'})}
await b.close()
