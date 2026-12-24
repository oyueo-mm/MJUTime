import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/MJUTime/',
  plugins: [react(), tailwindcss()],
  test: { include: ['src/**/*.test.ts'] },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html', 'history.html', 'geography.html'], output: { manualChunks: { three: ['three'], scene: ['@react-three/fiber', '@react-three/drei'] } } } },
})
