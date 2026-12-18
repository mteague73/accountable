import { defineConfig } from 'vitest/config';

// Dates are the easiest thing to get wrong west of London, so the tests run in Los Angeles time.
process.env.TZ = 'America/Los_Angeles';

// A test left marked `.only` would quietly skip all the others, so `npm test` fails instead.
// It's set in each project, because a project that extends a Vite config doesn't take it from here.
const allowOnly = false;

export default defineConfig({
  test: {
    coverage: {
      // Every file, so that one with no tests counts too. Only the tests and their helpers are left out.
      include: ['frontend/src/**/*.{ts,tsx}', 'scripts/*.mjs'],
      exclude: ['**/*.test.*', 'frontend/src/testing/**'],
      reporter: [['text', { skipFull: true }], 'html'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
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
