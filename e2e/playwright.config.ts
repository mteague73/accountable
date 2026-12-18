import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  // One at a time. Each worker already has its own ports and database, so this can go up later.
  workers: 1,
  fullyParallel: false,
  // A test left marked `.only` would quietly skip all the others, so `npm test` fails instead.
  forbidOnly: true,
  timeout: 60_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../playwright-report' }]],
  use: {
    channel: 'chrome',
    // Playwright hides scroll bars, but they take up room in the window that people see.
    launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
