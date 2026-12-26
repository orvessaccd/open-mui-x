import { defineConfig } from '@playwright/test';

const external = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = external || 'http://127.0.0.1:45181';

export default defineConfig({
  testDir: './tests',
  workers: 2,
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    locale: 'zh-CN',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1920, height: 1080 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
    },
  ],
  webServer: external ? undefined : {
    command: 'pnpm dev --port 45181 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
