import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: {
    ...devices['Pixel 7'],
    baseURL: process.env.BASE_URL ?? 'http://localhost:4173',
    locale: 'ar-EG',
    timezoneId: 'Africa/Cairo',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  // BASE_URL=https://... runs the suite against a deployment
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run build && npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
