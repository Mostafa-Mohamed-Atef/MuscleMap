import { defineConfig } from '@playwright/test'

// Runs against an app that is already started (docker compose up).
export default defineConfig({
  testDir: './e2e',
  use: {
    actionTimeout: 5_000,
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8080',
    // Set E2E_CHANNEL=msedge or chrome to use an installed browser
    channel: process.env.E2E_CHANNEL,
    screenshot: 'only-on-failure',
  },
})
