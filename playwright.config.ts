import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240000,
  workers: 1,
  expect: { timeout: 30000 },
  webServer: {
    command: 'node scripts/serve.mjs',
    env: { PORT: '4174' },
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: true,
  },
  use: {
    baseURL: 'http://127.0.0.1:4174',
    viewport: { width: 1366, height: 840 },
    launchOptions: {
      executablePath:
        process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--enable-unsafe-swiftshader'],
    },
    screenshot: 'only-on-failure',
  },
})
