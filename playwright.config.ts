import { defineConfig } from '@playwright/test'

// Runs against the unpackaged build; `npm run test:e2e` builds first.
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.spec.ts',
  workers: 1,
  forbidOnly: true,
  reporter: 'list',
  timeout: 30_000
})
