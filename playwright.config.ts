import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
  },
  webServer: {
    command: '/opt/homebrew/Cellar/node/24.4.1/bin/node ./node_modules/.bin/vite --host',
    port: 5173,
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'Mobile Safari',
      use: { browserName: 'chromium' },
    },
  ],
});
