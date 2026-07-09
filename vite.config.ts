import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  base: '/', // CRITICAL: Use '/' for development. Only change to '/app/' for production build.
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
