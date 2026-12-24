// 화면 확인용 캡처. 실행 중인 dev 서버가 필요.
// node scripts/shot.mjs <이름> [#campus/place] [지도|걷기|코스|시간여행] [--mobile] [--js "브라우저에서 실행할 식"]
import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const args = process.argv.slice(2), mobile = args.includes('--mobile'), at = args.indexOf('--js'), js = at >= 0 ? args[at + 1] : null
const [name = 'shot', hash = '#human', mode] = args.filter((arg, i) => !arg.startsWith('--') && i !== at + 1 | at < 0)
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage(mobile ? { viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 800 } })
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()))
await page.goto(`${process.env.BASE || 'http://127.0.0.1:5173/MJUTime/'}${hash}`)
await page.waitForSelector('[data-status=ready]', { timeout: 40_000 })
if (mode) await page.getByRole('navigation', { name: '보기 방식' }).getByRole('button', { name: mode }).click()
if (js) await page.evaluate(js)
await page.waitForTimeout(1700)
await mkdir('.preview/shots', { recursive: true })
await page.screenshot({ path: `.preview/shots/${name}.png` })
console.log(name, JSON.stringify(await page.evaluate(() => window.__MAP__?.())), errors.length ? `오류: ${errors.join(' | ')}` : '오류 없음')
await browser.close()
