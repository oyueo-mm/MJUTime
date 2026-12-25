// 한 장 그리는 데 드는 그래픽 장치 시간(ms). 화면 배율을 1.5로 못 박고, 같은 장면을 스무 번 그린 뒤 다 끝날 때까지 기다려 나눈다. 다섯 번 재어 가운데 값.
// node .preview/frame.mjs [이름=주소 …]   보기: node .preview/frame.mjs 지금=http://127.0.0.1:5174/MJUTime/ 오림=http://127.0.0.1:5174/MJUTime/?tree=cut 예전=http://127.0.0.1:5175/MJUTime/
// 주소마다 "모두 / 나무 빼고 / 그림자까지 새로"를 적는다. 앞 두 값의 차이가 나무 몫이고, 서로 다른 커밋의 "나무 빼고"를 견주면 바닥·벽 재질 몫이다.
// ONLY=전체,날기 로 자리를 고르고, N=2 REPS=1 이면 그래픽 장치 없는 곳에서도 돈다. 재는 동안 다른 지도 탭과 창을 닫아 둔다.
import { chromium } from '@playwright/test'
const N = +(process.env.N || 20), REPS = +(process.env.REPS || 5), only = process.env.ONLY?.split(',')
const sites = (process.argv.length > 2 ? process.argv.slice(2) : ['지금=http://127.0.0.1:5174/MJUTime/']).map(s => [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)])
/** 자리: 첫 화면 / a x,z,거리,방향,기울기 / f x,z,높이,방향,숙임(날기) / w x,z,방향(걷기) */
const VIEWS = [['nature', '전체', 'home'], ['nature', '1300m위', 'a:0,0,1300,.4,.9'], ['nature', '날기', 'f:150,60,70,3.6,-.35'], ['nature', '날기낮게', 'f:-250,20,35,5,-.3'], ['nature', '걷기', 'w:120,20,2.2'], ['human', '전체', 'home'], ['human', '걷기', 'w:-180,230,2.2']].filter(v => !only || only.includes(v[1]))
const own = process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' }
const browser = await chromium.launch({ ...own, args: [`--use-angle=${process.env.BROWSER_GL || 'd3d11'}`, '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), table = {}
for (const [name, address] of sites) for (const campus of [...new Set(VIEWS.map(v => v[0]))]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 }); await page.goto(`${address}#${campus}`); await page.waitForSelector('[data-status=ready]', { timeout: 300_000 })
  for (const [, label, view] of VIEWS.filter(v => v[0] === campus)) {
    const [all, bare, shaded] = await page.evaluate(async ([view, N, REPS]) => {
      const e = window.__ENGINE__, R = e.renderer, gl = R.getContext(), [mode, rest = ''] = view.split(':'), v = rest.split(',').map(Number), draw = R.render; let now = performance.now(); cancelAnimationFrame(e.frame)
      const tick = count => { for (let i = 0; i < count; i++) { now += 50; e.tick(now); cancelAnimationFrame(e.frame) } }
      R.render = () => {}
      if (mode === 'home' || mode === 'a') { if (e.walking) e.walk(false); if (mode === 'home') e.home(true); else e.rig.fly({ x: v[0], z: v[1], distance: v[2], heading: v[3], tilt: v[4], lift: 6 }, 0) }
      else {
        if (e.walking && e.walker.flying) e.setFly(false); if (!e.walking) e.walk(true); e.drop = null; e.walker.face(mode === 'w' ? v[2] : v[3], mode === 'w' ? .02 : v[4]); e.settle(v[0], v[1])
        if (mode === 'f') { e.setFly(true); e.high = -1e9; e.walker.level = e.world.floor(v[0], v[1]) + v[2]; e.walker.eye = e.walker.level + 1.7; e.walker.vy = 0 }
      }
      for (let i = 0; i < 60; i++) { e.dirty = true; tick(4); if (i > 5 && !e.world.busy()) break; await new Promise(done => setTimeout(done, 0)) }
      if (mode === 'f') e.walker.face(v[3], v[4])
      R.render = draw; R.setPixelRatio(1.5); e.thin(); e.sky.mesh.position.copy(e.camera.position); R.shadowMap.needsUpdate = true; R.render(e.scene, e.camera)
      const one = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one), time = (shade = false) => { R.render(e.scene, e.camera); wait(); const list = []; for (let r = 0; r < REPS; r++) { const from = performance.now(); for (let i = 0; i < N; i++) { R.shadowMap.needsUpdate = shade; R.render(e.scene, e.camera) } wait(); list.push((performance.now() - from) / N) } return list.sort((a, b) => a - b)[REPS >> 1] }
      const trees = []; e.scene.traverse(o => { if (o.name === 'trees') trees.push(o) }); const all = time(), shaded = time(true); trees.forEach(o => { o.visible = false }); const bare = time(); trees.forEach(o => { o.visible = true }); return [all, bare, shaded]
    }, [view, N, REPS])
    ;(table[`${campus} ${label}`] ??= {})[name] = `${all.toFixed(1)} / ${bare.toFixed(1)} / ${shaded.toFixed(1)}`
  }
  await page.close()
}
console.table(table); await browser.close()
