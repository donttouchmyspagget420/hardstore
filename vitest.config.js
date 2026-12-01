import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{js,jsx}'],
    clearMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: 'coverage',
      include: [
        'server/utils/**/*.js',
        'server/middlewares/**/*.js',
        'src/utils/**/*.js',
        'src/hooks/**/*.js',
      ],
    },
  },
})
