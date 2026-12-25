import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/MJUTime/',
  plugins: [react(), tailwindcss()],
  test: { include: ['src/**/*.test.ts'] },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html', 'history.html', 'geography.html'], output: { manualChunks: id => /node_modules\/(react|react-dom|scheduler)\/|commonjsHelpers|preload-helper/.test(id) ? 'react' : /node_modules\/three\/build\//.test(id) ? 'three' : /node_modules\/@react-three\//.test(id) ? 'scene' : undefined} } },
})
