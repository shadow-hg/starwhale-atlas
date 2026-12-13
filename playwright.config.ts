import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4179'
export default defineConfig({
  testMatch: 'navigation.spec.ts',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run dev -- --port 4179 --strictPort',
    url: baseURL,
    timeout: 60_000,
  },
})
