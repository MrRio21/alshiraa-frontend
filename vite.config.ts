import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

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
        target: 'http://logistics.test',
        changeOrigin: true,
      },
      '/storage': {
        target: 'http://logistics.test',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    pool: 'threads',
    fileParallelism: false,
    isolate: false,
  },
})
