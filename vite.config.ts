import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: process.env.BASE_PATH ?? '/MJUTime/', // 배포할 때는 저장소 이름에서 온다
  plugins: [react(), tailwindcss()],
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { output: { manualChunks: id => /node_modules\/(react|react-dom|scheduler)\/|commonjsHelpers|preload-helper/.test(id) ? 'react' : /node_modules\/three\/build\//.test(id) ? 'three' : /node_modules\/@react-three\//.test(id) ? 'scene' : undefined} } },
})
