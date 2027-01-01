import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// The dev server forwards /api, so the browser sees one origin, as in production.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: process.env.BACKEND_URL ?? 'http://localhost:8000',
        // Keep the browser's Host header, which Django checks
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
