import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  outputDir: './test-results',
  use: {
    baseURL: 'http://127.0.0.1:3038',
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    viewport: { width: 1440, height: 900 },
  },
  webServer: [
    {
      cwd: '../backend',
      command:
        'APP_ENV=development .venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8000',
      url: 'http://127.0.0.1:8000/api/openapi.json',
      reuseExistingServer: true,
    },
    {
      command: 'python3 -m http.server 3038 --bind 127.0.0.1 --directory out',
      url: 'http://127.0.0.1:3038',
      reuseExistingServer: true,
    },
  ],
});
