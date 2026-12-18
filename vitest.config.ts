import { defineConfig } from 'vitest/config';

// Dates are the easiest thing to get wrong west of London, so the tests run in Los Angeles time.
process.env.TZ = 'America/Los_Angeles';

// A test left marked `.only` would quietly skip all the others, so `npm test` fails instead.
// It's set in each project, because a project that extends a Vite config doesn't take it from here.
const allowOnly = false;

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
          allowOnly,
        },
      },
      { test: { name: 'scripts', environment: 'node', include: ['scripts/*.test.mjs'], allowOnly } },
    ],
  },
});
