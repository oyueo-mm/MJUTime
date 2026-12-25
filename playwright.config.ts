import { defineConfig, devices } from '@playwright/test'

const site = `http://127.0.0.1:4187${process.env.BASE_PATH ?? '/MJUTime/'}`

export default defineConfig({
  testDir: './tests',
  testIgnore: 'history/**', // 예전 화면은 tests/history/playwright.config.ts
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 12_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: site,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-webgl', '--enable-unsafe-swiftshader', ...(process.env.SOFTWARE_GL ? ['--use-angle=swiftshader'] : [])] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium', channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium' } },
  ],
  webServer: { command: 'npm run preview -- --port 4187 --strictPort', url: site, reuseExistingServer: !process.env.CI },
})
