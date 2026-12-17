import { defineConfig } from 'vitest/config'

// End-to-end specs belong to Playwright. passWithNoTests stays off (C01).
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/e2e/**'],
    passWithNoTests: false,
    environment: 'node'
  }
})
