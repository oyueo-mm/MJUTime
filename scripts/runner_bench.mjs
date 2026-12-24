// Temporary: which GPU draws the map on this machine, and how long one frame takes while dragging it.
import { chromium } from '@playwright/test'
const mac = process.platform === 'darwin'
const browser = await chromium.launch({ channel: 'chromium', args: mac ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-webgl', '--enable-unsafe-swiftshader'] })
for (const [campus, dpr] of [['human', 1], ['nature', 1]]) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr })).newPage()
  const t = Date.now()
  await page.goto('http://127.0.0.1:4187/MJUTime/#' + campus); await page.waitForSelector('[data-status=ready]', { timeout: 90000 })
  const ready = Date.now() - t; await page.waitForTimeout(3000)
  const gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'none' })
  await page.evaluate(() => { window.G = []; let l = performance.now(); const f = () => { const n = performance.now(); G.push(n - l); l = n; requestAnimationFrame(f) }; f() })
  await page.mouse.move(640, 400); await page.mouse.down()
  for (let i = 0; i < 100; i++) { await page.mouse.move(640 + 240 * Math.sin(i / 14), 400 + 90 * Math.sin(i / 9)); await page.waitForTimeout(30) }
  await page.mouse.up()
  const g = (await page.evaluate(() => G)).sort((a, b) => a - b), q = f => Math.round(g[Math.floor(g.length * f)])
  console.log('BENCH', JSON.stringify({ campus, gpu, readyMs: ready, frames: g.length, medianMs: q(.5), p95Ms: q(.95), ratio: (await page.evaluate(() => window.__MAP__?.()))?.ratio }))
  await page.close()
}
await browser.close()
