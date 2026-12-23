import { defineConfig } from '@playwright/test';

const hosted = process.env.GAME_URL;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  use: {
    baseURL: hosted || 'http://127.0.0.1:4173/',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: hosted
    ? undefined
    : {
        command: 'npm start',
        url: 'http://127.0.0.1:4173/',
        reuseExistingServer: !process.env.CI,
      },
});
