// 화면 확인용 캡처. 실행 중인 dev 서버가 필요.
// node scripts/shot.mjs <이름> [#campus/place] [지도|길찾기|걷기] [--mobile] [--js "브라우저에서 실행할 식"]
// 여러 장은 + 로 잇는다. 브라우저 하나로 같이 찍고, 한 장으로 붙인 sheet.png도 만든다.
// 한 바퀴는 '#human/tour'. node scripts/shot.mjs gate '#human' 걷기 + gym '#nature/n-gym' + gym-m '#nature/n-gym' --mobile
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const TOGETHER = 3, dir = '.preview/shots', groups = [[]]
for (const arg of process.argv.slice(2)) if (arg === '+') groups.push([]); else groups.at(-1).push(arg)
const jobs = groups.map(args => {
  const mobile = args.includes('--mobile'), at = args.indexOf('--js'), js = at >= 0 ? args[at + 1] : null
  const [name = 'shot', hash = '#human', mode] = args.filter((arg, i) => !arg.startsWith('--') && (at < 0 || i !== at + 1))
  return { name, hash, mode, mobile, js }
})
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
await mkdir(dir, { recursive: true })

async function shoot({ name, hash, mode, mobile, js }) {
  const page = await browser.newPage(mobile ? { viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1360, height: 800 } })
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  try {
    await page.goto(`${process.env.BASE || 'http://127.0.0.1:5173/MJUTime/'}${hash}`)
    await page.waitForSelector('[data-status=ready]', { timeout: 40_000 })
    if (mode) await page.getByRole('navigation', { name: '보기 방식' }).getByRole('button', { name: mode }).click()
    if (js) await page.evaluate(js)
    await page.waitForTimeout(1700)
    await page.screenshot({ path: `${dir}/${name}.png` })
    console.log(name, JSON.stringify(await page.evaluate(() => window.__MAP__?.())), errors.length ? `오류: ${errors.join(' | ')}` : '오류 없음')
    return name
  } catch (error) { console.log(name, `실패: ${error.message.split('\n')[0]}`, errors.join(' | ')); process.exitCode = 1; return null }
  finally { await page.close() }
}
const left = [...jobs], done = []
await Promise.all(Array.from({ length: TOGETHER }, async () => { for (let job; (job = left.shift());) done.push(await shoot(job)) }))
if (jobs.length > 1) {
  const names = jobs.map(job => job.name).filter(name => done.includes(name))
  const cells = await Promise.all(names.map(async name => `<figure><figcaption>${name}</figcaption><img src="data:image/png;base64,${(await readFile(`${dir}/${name}.png`)).toString('base64')}"></figure>`))
  const page = await browser.newPage({ viewport: { width: 1600, height: 800 } })
  await page.setContent(`<style>body{margin:8px;display:flex;flex-wrap:wrap;gap:8px;font:14px sans-serif}figure{margin:0}img{height:460px;display:block}</style>${cells.join('')}`)
  await page.screenshot({ path: `${dir}/sheet.png`, fullPage: true }); console.log(`붙인 그림 ${dir}/sheet.png`)
}
await browser.close()
