// 느린 화면(클라우드)에서 걷기를 손으로 돌려 본다. 그리지 않고 시간을 보내고(run), 볼 장만 그린다(shot). dev 서버 필요
import { chromium } from '@playwright/test'
export async function stage(campus, { width = 1280, height = 760, mobile = false, scale = 1, store = {} } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: mobile, isMobile: mobile })
  page.on('pageerror', e => console.log('ERR', e.message)); page.on('console', m => m.type() === 'error' && console.log('LOG', m.text().slice(0, 300)))
  await page.addInitScript(store => { localStorage.setItem('mju-guide', '1'); for (const [k, v] of Object.entries(store)) if (!sessionStorage.getItem('set')) localStorage.setItem(k, v); sessionStorage.setItem('set', '1') }, store)
  await page.goto(`${process.env.BASE || 'http://127.0.0.1:5173/MJUTime/'}#${campus}`); await page.waitForSelector('[data-status=ready]', { timeout: 200_000 }); await page.waitForTimeout(1500)
  await page.evaluate(() => { const e = window.__ENGINE__, r = e.renderer, draw = r.render.bind(r); window.requestAnimationFrame = () => 0; cancelAnimationFrame(e.frame); let now = performance.now() + 100; r.render = () => {}
    window.run = (s, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) { now += dt * 1000; e.tick(now) } }
    window.paint = () => { r.render = draw; e.dirty = true; e.settled = 0; now += 16; e.tick(now); r.render = () => {} } })
  const run = s => page.evaluate(s => window.run(s), s), js = code => page.evaluate(code)
  const shot = async (path, options = {}) => { await page.evaluate(() => { for (let i = 0; i < 60 && window.__ENGINE__.world.busy(); i++) window.run(.034); window.paint() }); await page.waitForTimeout(300); await page.screenshot({ path, type: 'jpeg', quality: 88, ...options }) }
  return { page, run, js, shot, close: () => browser.close() }
}
