// 확인 도구가 같이 쓰는 지도 탭. 크롬 하나를 켜 두고 다음 실행에서 그대로 다시 쓴다. 코드가 바뀌면 알아서 다시 연다.
// 20분 동안 안 쓰면 스스로 꺼진다. 바로 끄기: node .preview/open.mjs stop   늘 새로 열기: FRESH=1
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const me = fileURLToPath(import.meta.url), BASE = process.env.BASE || 'http://127.0.0.1:5174/MJUTime/', NOTE = resolve('.preview/browser.json'), IDLE = 20 * 60_000
const HIDE = '.top,.chips,.tools,.modes,.hint,.look,.near,.mini,.begin,footer{display:none!important}'
const sleep = ms => new Promise(done => setTimeout(done, ms))
const newest = dir => { try { return Math.max(0, ...readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => statSync(resolve(f.parentPath, f.name)).mtimeMs)) } catch { return 0 } }
const note = () => { try { return JSON.parse(readFileSync(NOTE, 'utf8')) } catch { return null } }

async function keep() { // 뒤에서 크롬을 붙들고 있는 쪽
  const port = await new Promise(done => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)) }) })
  const own = process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' }
  const browser = await chromium.launch({ ...own, args: [`--use-angle=${process.env.BROWSER_GL || 'd3d11'}`, '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1'] })
  mkdirSync(dirname(NOTE), { recursive: true }); writeFileSync(NOTE, JSON.stringify({ port, pid: process.pid }))
  const mine = () => note()?.pid === process.pid
  while (browser.isConnected() && mine() && Date.now() - statSync(NOTE).mtimeMs < IDLE) await sleep(2000)
  if (mine()) rmSync(NOTE, { force: true }); await browser.close(); process.exit(0)
}
async function connect() {
  const at = note(); if (!at) return null
  try { const browser = await chromium.connectOverCDP(`http://127.0.0.1:${at.port}`, { timeout: 5000 }); utimesSync(NOTE, new Date(), new Date()); return browser } catch { return null }
}
let link = null
async function browser() {
  if (link) return link
  if (link = await connect()) return link
  rmSync(NOTE, { force: true }); spawn(process.execPath, [me, 'keep'], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
  for (let i = 0; i < 100; i++) { await sleep(200); if (link = await connect()) return link }
  throw new Error('크롬을 켜지 못함')
}
/** 페이지가 뜨기 전에 넣는다. 코드가 바뀌었다는 알림은 표시만 해 두고, 다음에 쓸 때 다시 연다. */
const prepare = () => {
  window.__AT__ = Date.now(); window.__BUSY__ = Date.now(); const Real = window.WebSocket
  window.WebSocket = class extends Real {
    constructor(url, kind) {
      super(url, kind); if (!String(kind).startsWith('vite')) return
      this.addEventListener('message', event => { let type; try { type = JSON.parse(event.data).type } catch { return } if (type === 'update' || type === 'full-reload') { window.__OLD__ = true; event.stopImmediatePropagation() } })
      this.addEventListener('close', event => { window.__OLD__ = true; event.stopImmediatePropagation() })
    }
  }
}
/** 비어 있는 탭을 하나 맡는다. 같이 돌리는 도구끼리 같은 탭을 쓰지 않는다. */
const take = () => { if (window.__BUSY__ && Date.now() - window.__BUSY__ < 300_000) return false; window.__BUSY__ = Date.now(); return true }

/** 준비된 지도 탭. campus는 h|n. 다 쓰면 close()를 부른다. */
export async function open(campus, { width = 1280, height = 720, labels = true, bare = false } = {}) {
  const context = (await browser()).contexts()[0], url = `${BASE}${campus === 'h' ? '#human' : '#nature'}`; let page = null
  for (const until = Date.now() + 8000; !page;) { // 다른 도구가 쓰는 중이면 새로 여는 것보다 기다리는 쪽이 빠르다
    const tabs = context.pages().filter(one => one.url().startsWith(url))
    for (const one of tabs) if (await one.evaluate(take).catch(() => false)) { page = one; break }
    if (page || !tabs.length || Date.now() > until) break
    await sleep(100)
  }
  const found = Boolean(page); page ??= await context.newPage()
  const errors = e => console.log('ERR', e.message.slice(0, 600)), logs = m => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 900)); page.on('pageerror', errors); page.on('console', logs)
  await page.setViewportSize({ width, height }); await page.addInitScript(prepare)
  const old = !found || process.env.FRESH || await page.evaluate(at => window.__OLD__ || !window.__ENGINE__ || document.querySelector('[data-status]')?.dataset.status !== 'ready' || window.__AT__ < at, Math.max(newest('src'), newest('public')))
  if (old) { if (found) await page.reload(); else await page.goto(url); await page.waitForSelector('[data-status=ready]', { timeout: 60_000 }) }
  await page.evaluate(({ css }) => { // 앞에 쓴 도구가 바꾼 것을 되돌린다
    let style = document.getElementById('tool'); if (!style) { style = document.createElement('style'); style.id = 'tool'; document.head.append(style) } style.textContent = css
    const e = window.__ENGINE__; delete e.setFov; e.wide = 62; if (e.walking) e.walk(false); e.camera.far = 4500; e.camera.fov = 42; e.camera.updateProjectionMatrix(); e.setTime('day'); e.setSeason('summer'); e.setYear?.(null); e.home(true); e.dirty = true
  }, { css: (bare ? HIDE : '') + (labels ? '' : '.labels{display:none!important}') })
  return page
}
/** 자세한 그림까지 다 그려질 때까지만 기다린다 */
export async function settle(page) {
  await page.evaluate(() => new Promise(done => {
    const e = window.__ENGINE__, start = performance.now(); let calm = 0, last = start
    e.patch = { x: 1e9, z: 0, size: 0, walking: false } // 바닥 그림과 그림자를 이 자리에 맞춰 새로 그린다
    const look = now => {
      const quiet = !e.world.busy() && !e.dirty && !e.drop && !e.rig.flying && e.renderer.getPixelRatio() === e.full
      calm = quiet ? calm + Math.min(100, now - last) : 0; last = now // 멈춘 뒤 자세히 그리기 시작할 틈(0.14초)보다 길게 본다
      if (calm > 350 || now - start > 15_000) done(); else requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  }))
}
/** 탭을 돌려준다. spoiled면 다음 도구가 새로 연다. */
export async function free(page, spoiled = false) {
  await page.evaluate(bad => { if (bad) window.__OLD__ = true; window.__BUSY__ = 0 }, spoiled)
  for (const one of page.context().pages()) if (one !== page && one.url() === page.url() && await one.evaluate(take).catch(() => false)) await one.close() // 놀고 있는 탭은 하나만 남긴다
}
export async function close() { await link?.close(); link = null }

if (process.argv[1] && resolve(process.argv[1]) === me) {
  if (process.argv[2] === 'keep') await keep()
  if (process.argv[2] === 'stop') rmSync(NOTE, { force: true })
}
