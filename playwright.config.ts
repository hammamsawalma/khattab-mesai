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
    command: 'npm run dev',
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
