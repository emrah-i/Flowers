import { defineConfig, devices } from '@playwright/test';

/** Uses the graphics card, as a customer’s browser does. Without one, the bouquet designer draws many times slower. */
const chromium = { launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [] } };

// Runs against the real Worker in staging mode, so routing, headers and validation are the ones that ship.
export default defineConfig({
  testDir: 'tests/e2e',
  // DESIGNER OFF: its page can’t be opened, so its browser tests wait here.
  testIgnore: '**/design.spec*.ts',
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
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...chromium } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...chromium } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
});
