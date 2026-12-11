import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /e2e\.spec\.js/,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    permissions: ['camera'],
    launchOptions: {
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        '--autoplay-policy=no-user-gesture-required',
      ],
    },
  },
  webServer: {
    command: 'node scripts/dev-server.js',
    url: 'http://127.0.0.1:4173/api/booth?ping=1',
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: '4173',
      STORAGE_ADAPTER: 'memory',
      RATE_LIMIT_MAX_POST: '200',
      RATE_LIMIT_MAX_GET: '1000',
    },
  },
});
