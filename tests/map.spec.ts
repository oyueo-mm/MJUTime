import { expect, test, type Page } from '@playwright/test'

const state = (page: Page) => page.evaluate(() => window.__MAP__!())
const mode = (page: Page, name: string) => page.getByRole('navigation', { name: '보기 방식' }).getByRole('button', { name }).click()
async function open(page: Page, hash = '') { await page.goto(`./${hash}`); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 }) }
/** 휴대폰에서는 접혀 있는 단추 */
const tool = async (page: Page, name: RegExp | string) => { const more = page.getByRole('button', { name: '더 보기' }); if (await more.isVisible() && await more.getAttribute('aria-expanded') === 'false') await more.click(); await page.getByRole('button', { name }).click() }
const look = async (page: Page, name: string) => { const open = page.getByRole('button', { name: '시간과 계절' }); if (await open.getAttribute('aria-expanded') === 'false') await open.click(); await page.locator('.scenery').getByRole('button', { name, exact: true }).click() }
let errors: string[] = []
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', error => errors.push(error.message)) })
test.afterEach(() => expect(errors).toEqual([]))

test('첫 화면은 인문캠퍼스, 자연캠퍼스로 바꿀 수 있다', async ({ page }) => {
  await open(page); expect(await state(page)).toMatchObject({ campus: 'human', missing: [] }); expect((await state(page)).models).toHaveLength(8)
  await page.getByRole('group', { name: '캠퍼스' }).getByRole('button', { name: /자연/ }).click()
  await expect.poll(async () => (await state(page)).campus, { timeout: 60_000 }).toBe('nature')
  expect(await state(page)).toMatchObject({ missing: [] }); await expect(page).toHaveURL(/#nature/)
})
test('찾기로 다른 캠퍼스 건물까지 열고 그 앞에서 걷는다', async ({ page }) => {
  await open(page); await page.getByLabel('건물 찾기').fill('파리바게뜨'); await page.getByRole('navigation', { name: '건물 목록' }).getByRole('button').first().click()
  await expect(page.getByRole('complementary', { name: '창조예술관' })).toBeVisible(); await expect(page).toHaveURL(/#nature\/n-create/)
  await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 })
  await page.getByRole('button', { name: '여기서 걷기' }).click()
  await expect.poll(async () => (await state(page)).walking).toBe(true); expect(await state(page)).toMatchObject({ blocked: false })
  const before = (await state(page)).camera
  await page.keyboard.down('KeyS'); await expect.poll(async () => { const now = (await state(page)).camera; return Math.hypot(now[0] - before[0], now[2] - before[2]) }).toBeGreaterThan(1.5); await page.keyboard.up('KeyS')
  expect((await state(page)).blocked).toBe(false)
  await page.keyboard.press('Escape'); await expect.poll(async () => (await state(page)).walking).toBe(false)
})
test('열어 둔 채 주소를 바꾸면 그 캠퍼스와 건물, 길로 가고, 뒤로 가면 돌아온다', async ({ page }) => {
  test.slow(Boolean(process.env.SOFTWARE_GL), '캠퍼스를 네 번 연다'); const main = page.locator('main'), ready = () => expect(main).toHaveAttribute('data-status', 'ready', { timeout: 60_000 }), shown = (campus: string) => expect.poll(async () => (await state(page)).campus, { timeout: 60_000 }).toBe(campus)
  await open(page, '#human/h-main'); await page.evaluate(() => { location.hash = '#nature' }); await shown('nature'); await ready(); await expect(page.getByRole('complementary')).toHaveCount(0); await expect(page).toHaveURL(/#nature$/)
  await page.evaluate(() => { location.hash = '#nature/n-create' }); await expect(page.getByRole('complementary', { name: '창조예술관' })).toBeVisible()
  await page.evaluate(() => { location.hash = '#human/gate>h-main' }); await shown('human'); await ready(); await expect(page.getByRole('region', { name: '길찾기' }).getByText(/^\d+분$/)).toBeVisible()
  await page.goBack(); await expect(page.getByRole('complementary', { name: '창조예술관' })).toBeVisible({ timeout: 60_000 }); await expect(page).toHaveURL(/#nature\/n-create$/)
})
test('걷다가 주소로 캠퍼스를 바꾸면 그 캠퍼스의 처음 자리에서 본다', async ({ page }) => {
  test.slow(Boolean(process.env.SOFTWARE_GL), '캠퍼스를 세 번 연다'); const spot = async () => { await expect.poll(async () => (await state(page)).flying).toBe(false); const { x, z, distance } = (await state(page)).view; return [x, z, distance].map(Math.round) }
  await open(page, '#human'); const home = await spot(); await page.evaluate(() => { location.hash = '#nature' }); await expect.poll(async () => (await state(page)).campus, { timeout: 60_000 }).toBe('nature'); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready')
  await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true); await page.evaluate(() => { location.hash = '#human' }); await expect.poll(async () => (await state(page)).campus, { timeout: 60_000 }).toBe('human')
  await expect(page.locator('main')).toHaveAttribute('data-status', 'ready'); await page.waitForTimeout(500); expect((await state(page)).walking).toBe(false); expect(await spot()).toEqual(home)
})
test('메뉴는 셋이다', async ({ page }) => {
  await open(page); await expect(page.getByRole('navigation', { name: '보기 방식' }).getByRole('button')).toHaveText(['지도', '길찾기', '걷기'])
})
test('강의실 번호로 건물과 층을 찾고, 그리로 길을 잇는다', async ({ page }) => {
  await open(page, '#nature'); const field = page.getByLabel('건물 찾기'), list = page.getByRole('navigation', { name: '건물 목록' }); await field.fill('s 4318'); await expect(list.getByRole('button').first()).toContainText('국제관 3층 18호'); await field.press('Enter')
  const card = page.getByRole('complementary', { name: '국제관' }); await expect(card).toContainText('S4318'); await expect(page).toHaveURL(/#human\/S4318/); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 })
  await card.getByRole('button', { name: '길찾기' }).click(); await expect(page.getByRole('region', { name: '길찾기' })).toContainText('도착하면 3층 18호'); await expect(page).toHaveURL(/gate(>|%3E)S4318/); await page.reload(); await expect(page.getByRole('region', { name: '길찾기' })).toContainText('도착하면 3층 18호', { timeout: 40_000 })
  await mode(page, '지도'); await field.fill('S7123'); await expect(list).toContainText('없는 번호'); await expect(page.getByRole('button', { name: /한 바퀴/ })).toHaveCount(0)
})
test('건물이 아닌 곳도 찾아 보고 길을 찾는다', async ({ page }) => {
  await open(page, '#nature'); await page.getByLabel('건물 찾기').fill('백마상'); await page.getByRole('navigation', { name: '건물 목록' }).getByRole('button').first().click()
  const card = page.getByRole('complementary', { name: '백마상' }); await expect(card).toBeVisible(); await card.getByRole('button', { name: '길찾기' }).click()
  await expect(page.getByRole('region', { name: '길찾기' }).getByText(/^\d+분$/)).toBeVisible()
})
test('명소에 가까이 가면 이름이 뜨고, 누르면 소개가 나온다', async ({ page }) => {
  await open(page, '#nature/n-horse'); await page.getByRole('button', { name: '여기서 걷기' }).click()
  await expect.poll(async () => (await state(page)).near).toBe('n-horse'); await expect(page.locator('.map-label.is-spot', { hasText: '백마상' })).toBeVisible()
  await page.getByRole('button', { name: '백마상 소개' }).click(); await expect(page.getByRole('region', { name: '백마상 소개' }).getByText(/흰 말/)).toBeVisible()
})
test('걷다가 떠 있는 이름을 누르면 정보가 나오고, 이름에서 끌면 둘러본다', async ({ page, isMobile }) => {
  await open(page, '#nature/n-horse'); await page.getByRole('button', { name: '여기서 걷기' }).click(); await expect.poll(async () => (await state(page)).near).toBe('n-horse')
  const label = page.locator('.map-label.is-spot', { hasText: '백마상' }), told = page.getByRole('region', { name: '백마상 소개' }); await expect(label).toBeVisible(); await page.waitForTimeout(1500)
  const middle = async () => { const box = (await label.boundingBox())!; return [box.x + box.width / 2, box.y + box.height / 2] as const }, press = async () => { const at = await middle(); await (isMobile ? page.touchscreen.tap(...at) : page.mouse.click(...at)) }
  const from = await state(page); await press(); await expect(told).toBeVisible(); await page.getByRole('button', { name: '소개 닫기' }).click(); await expect(told).toHaveCount(0)
  await press(); await expect(told).toBeVisible(); await page.keyboard.press('Escape'); await expect(told).toHaveCount(0); expect((await state(page)).walking).toBe(true); expect((await state(page)).camera[0]).toBeCloseTo(from.camera[0], 0)
  const [x, y] = await middle(); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y, { steps: 4 }); await page.mouse.up(); await expect.poll(async () => Math.abs((await state(page)).yaw - from.yaw)).toBeGreaterThan(.1); await expect(told).toHaveCount(0)
})
test('지도의 건물을 눌러 정보를 연다', async ({ page }) => {
  await open(page, '#human/h-main'); await expect.poll(async () => (await state(page)).flying).toBe(false)
  await page.getByRole('button', { name: '닫기' }).click()
  const box = (await page.locator('.stage canvas').boundingBox())!; await page.mouse.click(box.width / 2, box.height / 2)
  await expect(page.getByRole('complementary')).toBeVisible()
})
test('길을 찾고 걸어 본다. 링크로도 열린다', async ({ page }) => {
  await open(page); await mode(page, '길찾기'); const sheet = page.getByRole('region', { name: '길찾기' })
  await sheet.getByLabel('도착', { exact: true }).selectOption('h-main'); await expect(sheet.getByText(/^\d+분$/)).toBeVisible(); await expect(page).toHaveURL(/#human\/gate(>|%3E)h-main/)
  await page.goto('about:blank'); await open(page, '#human/gate%3Eh-main'); await expect(sheet.getByText(/^\d+분$/)).toBeVisible(); expect((await state(page)).route).toBe(true)
  await sheet.getByRole('button', { name: '걸어서 가기' }).click(); await expect.poll(async () => (await state(page)).touring).toBe(true)
  const before = (await state(page)).camera; await expect.poll(async () => { const now = (await state(page)).camera; return Math.hypot(now[0] - before[0], now[2] - before[2]) }).toBeGreaterThan(5)
  await page.getByRole('button', { name: '걷기 끝내기' }).click(); await expect(sheet.getByText(/^\d+분$/)).toBeVisible()
})
test('작은 지도와 바닥을 눌러 움직인다', async ({ page }) => {
  await open(page); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true)
  const away = async (from: number[]) => { const now = (await state(page)).camera; return Math.hypot(now[0] - from[0], now[2] - from[2]) }
  const start = (await state(page)).camera; await page.getByRole('img', { name: '작은 지도' }).click({ position: { x: 90, y: 40 } }); await expect.poll(() => away(start)).toBeGreaterThan(5)
  expect((await state(page)).blocked).toBe(false)
  const next = (await state(page)).camera, box = (await page.locator('.stage canvas').boundingBox())!; await page.mouse.click(box.width * .55, box.height * .72); await expect.poll(() => away(next)).toBeGreaterThan(1)
})
test('앞으로 걸어도 벽을 뚫지 않는다', async ({ page }) => {
  await open(page); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true)
  await page.getByRole('img', { name: '작은 지도' }).waitFor(); const level = (await state(page)).level
  await page.keyboard.down('KeyW'); await page.waitForTimeout(6000); await page.keyboard.up('KeyW')
  const now = await state(page); expect(now.blocked).toBe(false); expect(Math.abs(now.level - level)).toBeLessThan(15)
})
test('달리기는 눌러 켜고 다시 눌러 끈다', async ({ page }) => {
  await open(page); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true)
  const run = page.getByRole('button', { name: '달리기' }), pressed = (on: boolean) => expect(run).toHaveAttribute('aria-pressed', String(on))
  await pressed(false); await run.click(); await pressed(true); await page.keyboard.down('KeyW'); await page.waitForTimeout(300); await page.keyboard.up('KeyW'); await pressed(true)
  await page.keyboard.press('Shift'); await pressed(false); await page.keyboard.press('Shift'); await pressed(true)
  await page.getByRole('button', { name: '걷기 끝내기' }).click(); await mode(page, '걷기'); await pressed(false)
})
test('컴퓨터: 걷는 동안 단추가 물러났다가 마우스를 움직이면 돌아온다', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), '마우스를 쓰는 화면만'); await open(page); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true)
  const app = page.locator('main'), coach = page.locator('.coach'), dock = page.locator('.dock'); await expect(coach).toHaveAttribute('data-on', 'true'); await expect(coach).toContainText('달리기')
  await page.mouse.move(400, 400); await page.keyboard.down('KeyA'); await expect(app).toHaveClass(/is-quiet/); await expect(dock).toHaveCSS('opacity', '0'); await expect(coach).toHaveAttribute('data-on', 'false')
  await page.mouse.move(500, 450, { steps: 5 }); await expect(app).not.toHaveClass(/is-quiet/); await expect(dock).toHaveCSS('opacity', '1'); await page.keyboard.up('KeyA')
  await page.keyboard.press('KeyR'); await expect(coach).toContainText('내려앉기'); await expect(coach).toHaveAttribute('data-on', 'true'); await expect(coach).toHaveAttribute('data-on', 'false', { timeout: 20_000 })
  await mode(page, '지도'); await expect.poll(async () => (await state(page)).walking).toBe(false); await expect(app).not.toHaveClass(/is-quiet/); await expect(page.getByRole('group', { name: '보는 방향' }).getByRole('button')).toHaveCount(6)
})
test('점프를 누르고 있으면 이어서 뛴다', async ({ page }, info) => {
  await open(page); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true); await page.waitForTimeout(1500)
  const button = page.getByRole('button', { name: '점프' }), hold = async (on: boolean) => { if (info.project.name === 'mobile') await button.dispatchEvent(on ? 'pointerdown' : 'pointerup', { pointerId: 1 }); else await page.keyboard[on ? 'down' : 'up']('Space') }
  const count = () => page.evaluate(async () => { let n = 0, was = window.__MAP__!().air; const end = performance.now() + 3500; while (performance.now() < end) { await new Promise(requestAnimationFrame); const { air } = window.__MAP__!(); if (air && !was) n++; was = air } return n })
  await hold(true); expect(await count()).toBeGreaterThan(1); await hold(false); await page.waitForTimeout(1500); expect(await count()).toBe(0)
})
test('날기를 켜면 떠올라 빠르게 가고, 끄면 내려온다', async ({ page }, info) => {
  await open(page, '#nature'); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true); const low = (await state(page)).level
  const button = page.getByRole('button', { name: '날기' }), press = () => info.project.name === 'mobile' ? button.dispatchEvent('pointerdown', { pointerId: 1 }) : page.keyboard.press('KeyR')
  await press(); await expect(button).toHaveAttribute('aria-pressed', 'true'); await expect.poll(async () => (await state(page)).level).toBeGreaterThan(low + 15)
  const from = (await state(page)).camera; await page.keyboard.down('KeyW'); await expect.poll(async () => { const { camera } = await state(page); return Math.hypot(camera[0] - from[0], camera[2] - from[2]) }).toBeGreaterThan(45); await page.keyboard.up('KeyW')
  await press(); await expect(button).toHaveAttribute('aria-pressed', 'false'); await expect.poll(async () => (await state(page)).air, { timeout: 10_000 }).toBe(false); expect((await state(page)).blocked).toBe(false)
  await press(); await expect.poll(async () => (await state(page)).level).toBeGreaterThan(low + 15); const rise = async (key: string, on: boolean) => info.project.name === 'mobile' ? page.getByRole('button', { name: key === 'KeyE' ? '올라가기' : '내려가기' }).dispatchEvent(on ? 'pointerdown' : 'pointerup', { pointerId: 1 }) : page.keyboard[on ? 'down' : 'up'](key)
  await page.waitForTimeout(1500); const mid = (await state(page)).level; await rise('KeyE', true); await expect.poll(async () => (await state(page)).level).toBeGreaterThan(mid + 4); await rise('KeyE', false)
  await page.waitForTimeout(600); const top = (await state(page)).level; await page.waitForTimeout(500); expect(Math.abs((await state(page)).level - top)).toBeLessThan(.3)
  await rise('KeyQ', true); await expect.poll(async () => (await state(page)).soaring, { timeout: 20_000 }).toBe(false); if (info.project.name !== 'mobile') await rise('KeyQ', false); /* 내려앉으면 휴대폰의 내려가기 단추는 사라진다 */ expect((await state(page)).blocked).toBe(false)
})
/** 자리를 일부러 그렇게 둔 곳: 잔디 단의 울타리, 가운데 화단, 보도 옆 울타리. x0, z0, x1, z1 */
const BEDS: Record<string, number[][]> = { human: [[-406, 256, -298, 270]], nature: [[-3, -161, 32, -138], [-345, -183, -322, -174]] }
for (const campus of ['human', 'nature']) test(`다리·계단·길·문 앞에 나무와 떨기가 없다: ${campus}`, async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', '화면 크기와 상관없다'); test.setTimeout(180_000); await open(page, `#${campus}`)
  const found = await page.evaluate(() => window.__TANGLE__!()); expect(found.filter(t => !BEDS[campus].some(([x0, z0, x1, z1]) => t.at[0] > x0 && t.at[0] < x1 && t.at[1] > z0 && t.at[1] < z1))).toEqual([])
})
test('지도에서 땅을 누르면 그 자리에서 걷는다', async ({ page }, info) => {
  await open(page); const box = (await page.locator('.stage canvas').boundingBox())!, door = page.getByRole('button', { name: '여기서 걷기' })
  const { view } = await state(page); await page.mouse.click(box.width * (info.project.name === 'mobile' ? .5 : .559), box.height * .572) // 운동장은 MCC관 지붕이라 그 동쪽 길을 누른다
  await expect(door).toBeVisible(); await door.click(); await expect.poll(async () => (await state(page)).walking).toBe(true)
  const now = await state(page); expect(now.blocked).toBe(false); expect(Math.hypot(now.camera[0] - view.x, now.camera[2] - view.z)).toBeLessThan(view.distance * .13)
})
// 보이는 계단을 모두 찾아 걷기, 달리기, 뛰기로 오르내린다. 새로 지은 계단도 저절로 걸린다
const KNOWN = { human: [[-312.3, 168.1]], nature: [] as number[][] } // 아직 못 고친 곳: 공개 지형에서만 막히는 줄
for (const [campus, least] of [['human', 200], ['nature', 500]] as const) test(`계단을 모두 오르내린다: ${campus}`, async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', '걷는 계산은 같다'); test.setTimeout(240_000)
  await open(page, `#${campus}`); const { flights, fails } = await page.evaluate(() => window.__CLIMB__!())
  expect(flights.length).toBeGreaterThan(least)
  expect(fails.filter(f => !KNOWN[campus].some(([x, z]) => Math.hypot(f.at[0] - x, f.at[1] - z) < 2)).map(f => `${f.at.map(v => v.toFixed(1))} ${f.way}`)).toEqual([])
})
test('계절과 조작법', async ({ page }) => {
  await open(page); await look(page, '가을'); expect((await state(page)).season).toBe('autumn'); await page.keyboard.press('Escape'); await expect(page.locator('.scenery:visible')).toHaveCount(0)
  await tool(page, '조작법'); const help = page.getByRole('dialog', { name: '조작법' }); await expect(help.getByText('East Asian Buildings')).toBeVisible()
  await page.keyboard.press('Escape'); await expect(help).toHaveCount(0)
})
test('끌면 옮겨지고 휠로 확대된다', async ({ page }) => {
  await open(page); const start = (await state(page)).view, { width, height } = page.viewportSize()!; await page.mouse.move(width * .4, height * .5); await page.mouse.down()
  await page.waitForTimeout(400); const { frames } = await state(page); for (let i = 1; i <= 10; i++) { await page.mouse.move(width * (.4 + .02 * i), height * (.5 + .008 * i)); await page.waitForTimeout(40) }
  expect((await state(page)).frames - frames).toBeGreaterThan(5); await page.mouse.up() // 끄는 동안에도 화면이 따라온다
  await expect.poll(async () => { const { view } = await state(page); return Math.hypot(view.x - start.x, view.z - start.z) }).toBeGreaterThan(5)
  await page.mouse.wheel(0, -500); await expect.poll(async () => (await state(page)).view.distance).toBeLessThan(start.distance * .8)
})
test('명소를 모아 본다', async ({ page }) => {
  await open(page); await page.getByRole('button', { name: '명소' }).click(); await expect(page.locator('.map-label.is-mark')).toHaveCount(8); await expect(page.locator('.map-label.is-mark', { hasText: '명지호수' })).toBeVisible()
  await expect(page.locator('.map-label:not(.is-mark):visible')).toHaveCount(0)
  const strip = page.getByRole('group', { name: '명소 고르기' }), pictures = strip.locator('img'); await expect(pictures).toHaveCount(8); await expect.poll(() => pictures.first().evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await strip.getByRole('button', { name: '명지호수' }).click(); await expect(page.getByRole('complementary', { name: '명지호수' })).toBeVisible(); await page.getByRole('complementary').getByRole('button', { name: '닫기' }).click(); await expect(strip).toBeVisible()
})
test('명소마다 카드에 쓸 그림이 있다', async ({ page }) => {
  await open(page, '#nature'); await page.getByRole('button', { name: '명소' }).click(); const pictures = page.getByRole('group', { name: '명소 고르기' }).locator('img'); await expect(pictures).toHaveCount(15)
  for (const src of await pictures.evaluateAll(all => all.map(img => (img as HTMLImageElement).src))) expect((await page.request.get(src)).headers()['content-type'], src).toContain('image/jpeg')
})
test('모아 본 가게는 이름표가 하나도 빠지지 않고, 누르면 가게와 시간이 나온다', async ({ page }) => {
  await open(page); const marks = page.locator('.map-label.is-mark')
  await page.getByRole('button', { name: '편의점' }).click(); await expect(marks).toHaveCount(5); await expect.poll(() => marks.evaluateAll(all => all.filter(el => getComputedStyle(el).visibility === 'visible').length)).toBe(5)
  await marks.filter({ hasText: '종합관' }).click(); const card = page.getByRole('complementary', { name: '종합관' }); await expect(card.getByRole('list', { name: '가게와 편의시설' })).toContainText('이마트24'); await expect(card.getByRole('heading', { name: 'TMI' })).toBeVisible()
  await card.getByRole('button', { name: '여기서 걷기' }).click(); await expect.poll(async () => (await state(page)).near).toBe('h-main') // 바로 뒤의 MCC관이 아니라 보고 선 건물
})
test('모아 보기와 밤 화면', async ({ page }) => {
  await open(page, '#nature'); await page.getByRole('button', { name: '카페' }).click(); await expect(page.locator('.map-label.is-mark')).toHaveCount(6); await expect(page.locator('.map-label', { hasText: '파리바게뜨 4층' })).toBeVisible()
  await look(page, '노을'); await look(page, '밤'); expect((await state(page)).time).toBe('night')
  await page.reload(); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 }); expect((await state(page)).time).toBe('night')
})
test('3D가 끊기면 보던 캠퍼스로 스스로 되살아나고, 지도 파일이 없으면 알맞게 알린다', async ({ page }) => {
  await open(page, '#nature'); await page.evaluate(() => { document.querySelector<HTMLCanvasElement>('.stage canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(page.locator('main')).toHaveAttribute('data-status', 'loading'); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 }); expect(await state(page)).toMatchObject({ campus: 'nature', missing: [] })
  await page.route(/\/human-[^/]*\.js/, route => route.abort()); await page.getByRole('group', { name: '캠퍼스' }).getByRole('button', { name: /인문/ }).click()
  await expect(page.getByRole('heading', { name: '지도를 불러오지 못했어요' })).toBeVisible(); await expect(page.getByRole('button', { name: '새로고침' })).toBeVisible()
})
test('걷다가 큰 지도에서 고른 곳까지 안내받고, 멈췄다 잇고, 바로 간다', async ({ page }) => {
  await open(page); await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true)
  const big = page.getByRole('dialog', { name: '큰 지도' }), pick = async (id: string) => { await page.getByRole('button', { name: '큰 지도 펼치기' }).click(); const map = big.getByRole('img', { name: '캠퍼스 전체' }), box = (await map.boundingBox())!, [x, y] = await map.evaluate((el, id) => (el as HTMLElement).dataset[id]!.split(',').map(Number), id); await map.click({ position: { x: box.width * x, y: box.height * y } }) }
  await pick('hMain'); await expect(big.getByText('종합관')).toBeVisible(); await big.getByRole('button', { name: '걸어서 가기' }).click(); await expect(big).toHaveCount(0); await expect.poll(async () => (await state(page)).touring).toBe(true); expect((await state(page)).route).toBe(true)
  await page.waitForTimeout(800); await page.keyboard.down('KeyS'); await expect.poll(async () => (await state(page)).touring).toBe(false); await page.keyboard.up('KeyS'); await page.getByRole('button', { name: '이어서 걷기' }).click(); await expect.poll(async () => (await state(page)).touring).toBe(true)
  await pick('hStudent'); await big.getByRole('button', { name: '바로 가기' }).click(); await expect.poll(async () => (await state(page)).near).toBe('h-student'); expect(await state(page)).toMatchObject({ blocked: false, touring: false, route: false })
  await page.getByRole('button', { name: '학생회관 소개' }).click(); await expect(page.getByRole('region', { name: '학생회관 소개' })).toContainText('학생식당')
})
test('고른 건물이 길찾기로 이어지고, 캠퍼스를 바꿔도 보던 방식이 남는다', async ({ page }) => {
  await open(page, '#human/h-main'); await mode(page, '길찾기'); const sheet = page.getByRole('region', { name: '길찾기' }); await expect(sheet.getByLabel('도착', { exact: true })).toHaveValue('h-main'); await expect(sheet.getByText(/^\d+분$/)).toBeVisible()
  await page.getByRole('group', { name: '캠퍼스' }).getByRole('button', { name: /자연/ }).click(); await expect.poll(async () => (await state(page)).campus, { timeout: 30_000 }).toBe('nature')
  await expect(page.getByRole('region', { name: '길찾기' }).getByLabel('도착', { exact: true })).toHaveValue('')
})
test('찾는 것이 없으면 모아 보기를 권한다', async ({ page }) => {
  await open(page); await page.getByLabel('건물 찾기').fill('없는곳'); await page.getByRole('navigation', { name: '건물 목록' }).getByRole('button', { name: '카페' }).click()
  await expect(page.locator('.map-label.is-mark')).toHaveCount(2); await expect(page.locator('.map-label.is-mark', { hasText: '학생회관' })).toBeVisible(); await expect(page.locator('.map-label.is-mark', { hasText: 'MCC관' })).toBeVisible()
})
// 휴대폰: 세로와 눕힌 화면에서 단추가 화면 밖으로 나가거나 다른 것에 가리지 않는다
for (const [name, width, height] of [['세로', 360, 640], ['눕힘', 740, 340], ['작게 눕힘', 568, 300]] as const) test(`휴대폰 ${name}: 단추가 모두 눌린다`, async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '손가락 화면만'); await page.setViewportSize({ width, height }); await open(page)
  const hidden = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main button, main select, main input')].filter(el => !el.matches('.map-label, .map-door')).flatMap(el => {
    const box = el.closest('.chips, .list, .card, .sheet, .extra'); if (box?.matches('.chips, .list')) return []
    if (box) el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); if (!r.width) return []
    const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, top = document.elementFromPoint(x, y), label = el.getAttribute('aria-label') ?? el.textContent
    return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight ? [`${label} 잘림`] : top && (el.contains(top) || top.closest('label')?.contains(el)) ? [] : [`${label} 가림: ${top?.className}`]
  }))
  expect(await hidden()).toEqual([]); await page.getByRole('button', { name: '더 보기' }).click(); expect(await hidden()).toEqual([])
  await page.getByRole('button', { name: '더 보기' }).click(); await page.getByRole('button', { name: '명소' }).click(); await expect(page.getByRole('group', { name: '명소 고르기' })).toBeVisible(); await page.getByRole('button', { name: '명소' }).click()
  for (const next of ['길찾기', '걷기']) { await mode(page, next); if (next === '길찾기') { expect(await hidden(), '갈 곳 고르기 전').toEqual([]); await page.getByLabel('도착', { exact: true }).selectOption('h-main'); await expect(page.getByRole('button', { name: '걸어서 가기' })).toBeVisible() } expect(await hidden(), next).toEqual([]) }
  await page.getByRole('button', { name: '큰 지도 펼치기' }).click(); const map = page.getByRole('img', { name: '캠퍼스 전체' }); await map.click(); expect(await page.evaluate(() => [...document.querySelectorAll('.big button')].filter(el => { const r = el.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight }).length)).toBe(0); await page.getByRole('button', { name: '큰 지도 닫기' }).click()
  await page.getByRole('button', { name: '날기' }).dispatchEvent('pointerdown', { pointerId: 1 }); await expect(page.getByRole('button', { name: '내려가기' })).toBeVisible(); expect(await hidden(), '날기').toEqual([])
})
test('휴대폰: 뒤로 가기는 열린 것부터 닫고, 두 번 누르면 가까워진다', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '손가락 화면만'); await page.goto('about:blank'); await open(page)
  await mode(page, '걷기'); await expect.poll(async () => (await state(page)).walking).toBe(true); await page.goBack(); await expect.poll(async () => (await state(page)).walking).toBe(false)
  await page.getByRole('button', { name: '처음 화면' }).click(); await page.waitForTimeout(300)
  await expect.poll(async () => (await state(page)).flying).toBe(false); const far = (await state(page)).view.distance, { width, height } = page.viewportSize()!
  const cdp = await page.context().newCDPSession(page), at = Date.now() / 1000 // 화면이 느려도 0.1초 간격으로 누른 것으로 보낸다
  await Promise.all([0, 1, 2, 3].map(i => cdp.send('Input.dispatchTouchEvent', { type: i % 2 ? 'touchEnd' : 'touchStart', touchPoints: i % 2 ? [] : [{ x: width * .3, y: height * .72 }], timestamp: at + i * .05 }))); await expect.poll(async () => (await state(page)).view.distance).toBeLessThan(far * .5); await expect(page.getByRole('complementary')).toHaveCount(0)
  await page.getByLabel('건물 찾기').fill('종합관'); await page.getByRole('navigation', { name: '건물 목록' }).getByRole('button').first().click(); await expect(page.getByRole('complementary')).toBeVisible(); await page.goBack(); await expect(page.getByRole('complementary')).toHaveCount(0)
})
test('첫 방문: 코드를 받는 동안과 못 받았을 때도 빈 화면이 아니다', async ({ page }) => {
  let go = () => {}; const held = new Promise<void>(done => { go = done }); await page.route('**/assets/index-*.js', async route => { await held; await route.continue() })
  await page.goto('./', { waitUntil: 'commit' }); await expect(page.getByRole('heading', { name: '명지대학교 3D 캠퍼스' })).toBeVisible(); await expect(page.getByText('지도를 불러오는 중')).toBeVisible()
  go(); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 }); await expect(page.locator('.splash')).toHaveCount(0)
  await page.unrouteAll(); await page.route('**/assets/index-*.js', route => route.abort()); await page.goto('about:blank'); await page.goto('./'); await expect(page.getByText('인터넷이 끊겨')).toBeVisible(); await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible()
})
test('첫 방문: 카카오톡 안에서는 브라우저로 열 수 있고, 3D가 안 되면 먼저 권한다', async ({ browser }, info) => {
  test.skip(info.project.name !== 'mobile', '손가락 화면만')
  const context = await browser.newContext({ ...info.project.use, userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 KAKAOTALK/25.10.0 (INAPP)' }), page = await context.newPage()
  await page.addInitScript(() => { Reflect.deleteProperty(Navigator.prototype, 'canShare') }) // 안드로이드 카톡에는 없다. 윈도우 크롬에는 있어 공유 창으로 빠진다
  await open(page); await page.getByRole('button', { name: '더 보기' }).click(); await expect(page.getByRole('button', { name: '브라우저로 열기' })).toBeVisible(); await page.getByRole('button', { name: '사진 저장' }).click(); await expect(page.locator('.toast')).toContainText('카톡 안에서는')
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null }); await page.reload(); await expect(page.locator('main')).toHaveAttribute('data-status', 'failed'); await expect(page.locator('.fallback .ways button').first()).toHaveText('브라우저로 열기'); await context.close()
})
test('고양이를 찾아가 쓰다듬으면 친구가 되고, 다시 열어도 남는다', async ({ page }, info) => {
  test.slow(Boolean(process.env.SOFTWARE_GL), '두 번 열고 고양이가 걸어오기를 기다린다')
  await open(page); await page.getByRole('button', { name: '고양이' }).click(); const strip = page.getByRole('group', { name: '캠퍼스 고양이' }); await expect(strip.getByRole('button')).toHaveCount(9); await expect(strip.getByRole('button', { name: /단체 사진/ })).toBeDisabled()
  await strip.getByRole('button', { name: /생활관 편의점 앞/ }).click(); await expect(page.getByRole('button', { name: '가까이 가 보기' })).toBeVisible(); await expect.poll(async () => (await state(page)).flying, { timeout: 30_000 }).toBe(false); await page.waitForTimeout(400); await page.getByRole('button', { name: '가까이 가 보기' }).click()
  await expect.poll(async () => (await state(page)).walking).toBe(true); await page.evaluate(() => localStorage.setItem('mju-cats', 'dding')); await page.reload(); await expect(page.locator('main')).toHaveAttribute('data-status', 'ready', { timeout: 60_000 }) // 만난 적이 있으면 바로 곁으로 간다
  await page.getByRole('button', { name: '고양이' }).click(); await strip.getByRole('button', { name: /띵냥이/ }).click(); await expect.poll(async () => (await state(page)).flying, { timeout: 30_000 }).toBe(false); await page.waitForTimeout(400); await page.getByRole('button', { name: '만나러 가기' }).click()
  const start = page.getByRole('button', { name: '띵냥이 쓰다듬기' }); await expect(start).toBeVisible({ timeout: 90_000 }); await start.click(); const dock = page.getByRole('region', { name: '띵냥이 쓰다듬기' }); await expect(dock).toBeVisible(); if (info.project.name === 'mobile') await expect(page.locator('.stick')).toBeHidden()
  await expect(async () => { await dock.getByRole('button', { name: '쓰다듬기' }).click(); await expect(dock.getByText('친구', { exact: true })).toBeVisible({ timeout: 250 }) }).toPass({ timeout: 90_000 })
  await dock.getByRole('button', { name: '일어나기' }).click(); await expect(dock).toBeHidden(); expect(await page.evaluate(() => localStorage.getItem('mju-cat-friends'))).toBe('dding')
})
