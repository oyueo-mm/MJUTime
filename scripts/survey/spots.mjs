// 명소 카드에 쓰는 그림 public/spots/*.jpg 를 지도에서 찍는다. 명소 모습이 크게 바뀌면 다시 돌린다. dev 서버 필요
// BASE=http://127.0.0.1:5174/MJUTime/ node scripts/survey/spots.mjs [id,id]
// 여는 화면의 흐린 배경(index.html의 --view)에 쓸 작은 그림도 .preview/view-*.jpg 로 남긴다
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const only = process.argv[2]?.split(','), base = process.env.BASE || 'http://127.0.0.1:5173/MJUTime/'
await mkdir('public/spots', { recursive: true }); await mkdir('.preview', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--enable-webgl', '--enable-unsafe-swiftshader'] })
await Promise.all(['human', 'nature'].map(async campus => {
  const page = await browser.newPage({ viewport: { width: 480, height: 300 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await page.addInitScript(() => { localStorage.setItem('mju-guide', '1') })
  await page.goto(`${base}#${campus}`); await page.waitForSelector('[data-status=ready]', { timeout: 150_000 })
  await page.addStyleTag({ content: 'main>:not(.stage){display:none!important}' })
  const ids = await page.evaluate(async campus => { const { spotsOf } = await import(`${location.pathname}src/map/campus.ts`); return spotsOf(campus).map(one => one.id) }, campus)
  const shoot = async (path, js, size) => {
    await page.evaluate(js); await page.waitForTimeout(1200)
    const data = await page.evaluate(async ([w, h, q]) => { const to = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = to.getContext('2d'); c.imageSmoothingQuality = 'high'; const blob = await window.__ENGINE__.photo(), bitmap = await createImageBitmap(blob), k = Math.max(w / bitmap.width, h / bitmap.height); c.drawImage(bitmap, (w - bitmap.width * k) / 2, (h - bitmap.height * k) / 2, bitmap.width * k, bitmap.height * k); return to.toDataURL('image/jpeg', q) }, size)
    await writeFile(path, Buffer.from(data.split(',')[1], 'base64')); console.log(path)
  }
  if (!only) await shoot(`.preview/view-${campus}.jpg`, '0', [128, 80, .45])
  for (const id of ids) if (!only || only.includes(id)) await shoot(`public/spots/${id}.jpg`, `window.__ENGINE__.select(${JSON.stringify(id)})`, [304, 192, .72])
  await page.close()
}))
await browser.close()
