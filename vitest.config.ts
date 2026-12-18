import { defineConfig } from 'vitest/config';

// Dates are the easiest thing to get wrong west of London, so the tests run in Los Angeles time.
process.env.TZ = 'America/Los_Angeles';

export default defineConfig({
  test: {
    projects: [
      {
        extends: './frontend/vite.config.ts',
        test: {
          name: 'frontend',
          root: './frontend',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['src/testing/setup.ts'],
        },
      },
      { test: { name: 'scripts', environment: 'node', include: ['scripts/*.test.mjs'] } },
    ],
  },
});
