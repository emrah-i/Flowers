import { defineConfig, devices } from '@playwright/test';

// Runs against the real Worker in staging mode, so routing, headers and validation are the ones that ship.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:8801', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build:preview && npm run dev:worker',
    url: 'http://localhost:8801/api/health',
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
});
