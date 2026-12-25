import { defineConfig } from '@playwright/test'
import base from '../../playwright.config'

// 예전 역사 화면은 빌드에 안 들어가고 개발 서버에서만 열린다
export default defineConfig({
  ...base, testDir: '.', testIgnore: [], use: { ...base.use, baseURL: 'http://127.0.0.1:4189/MJUTime/' },
  webServer: { command: 'npm run dev -- --port 4189 --strictPort', cwd: '../..', url: 'http://127.0.0.1:4189/MJUTime/history.html', reuseExistingServer: true },
})
