import { test as base, expect } from '@playwright/test';
import { App } from './app';

type TestFixtures = {
  /** Names browser errors that a test causes on purpose. Any others fail the test. */
  expectProblems: (...patterns: RegExp[]) => void;
  sampleData: void;
};

let fileWithSampleData: string | undefined;

export const test = base.extend<TestFixtures, { app: App }>({
  app: [
    // Playwright reads the first argument's names, so it has to be written this way.
    async ({}, use, workerInfo) => {
      const app = new App(workerInfo.parallelIndex);
      await app.start();
      await use(app);
      await app.stop();
      app.remove();
    },
    { scope: 'worker', timeout: 120_000 },
  ],

  baseURL: async ({ app }, use) => use(app.url),

  // Each file begins with fresh sample data.
  sampleData: [
    async ({ app }, use, testInfo) => {
      if (fileWithSampleData !== testInfo.file) {
        const { output, worked } = app.seed('yes');
        if (!worked) throw new Error(`The sample data couldn't be put back:\n${output}`);
        fileWithSampleData = testInfo.file;
      }
      await use();
    },
    { auto: true },
  ],

  expectProblems: [
    async ({ context, app }, use) => {
      const allowed: RegExp[] = [];
      const problems: string[] = [];
      context.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) problems.push(`Console: ${message.text()}`);
      });
      context.on('weberror', (error) => problems.push(`Page error: ${error.error().message}`));
      context.on('request', (request) => {
        const url = request.url();
        if (!url.startsWith(app.url) && !/^(data|blob|about):/.test(url)) problems.push(`Asked for ${url}`);
      });
      await use((...patterns) => void allowed.push(...patterns));
      expect(problems.filter((problem) => !allowed.some((pattern) => pattern.test(problem)))).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
