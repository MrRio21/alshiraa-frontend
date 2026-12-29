import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

// Backend for the dev proxy: Herd locally, the backend nginx container in Docker.
const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://gs-trans.test'

export default defineConfig({
  plugins: [react()],
  base: '/', // CRITICAL: Use '/' for development. Only change to '/app/' for production build.
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      'react-router-dom': path.resolve(__dirname, './src/i18n/react-router-dom.ts'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
      },
      '/storage': {
        target: proxyTarget,
        changeOrigin: true,
      },
      '/broadcasting': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    pool: 'threads',
    // Each file gets its own module cache: with a shared one, files that mock the
    // same hook differently broke each other depending on run order.
    // 3 workers keep a full run near 1GB of RAM (container cap is 4GB).
    isolate: true,
    fileParallelism: true,
    maxWorkers: 3,
  },
})
