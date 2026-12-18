// What `npm test`, `npm run check` and `npm run format` run, and how they run it.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, pythonPath, setup, start } from './setup.mjs';

const FRONTEND = path.join(ROOT, 'frontend');
const E2E = path.join(ROOT, 'e2e');
const FRONTEND_CODE = ['frontend', 'e2e', 'scripts', 'eslint.config.js', 'vitest.config.ts'];

const node = (file, ...args) => ({ command: process.execPath, args: [path.join(ROOT, 'node_modules', file), ...args] });
const python = (...args) => ({ command: pythonPath(), args: ['-m', ...args] });
const gitleaks = (...args) => ({
  command: 'gitleaks',
  args: [...args, '--no-banner', '--redact', '--verbose', '.'],
  ifMissing: "gitleaks isn't installed. Follow the steps at https://github.com/gitleaks/gitleaks#installing",
});

const prettier = (mode) => node('prettier/bin/prettier.cjs', mode, ...FRONTEND_CODE);
const tsc = node('typescript7/bin/tsc', '--noEmit');

const END_TO_END_TESTS = { name: 'End-to-end tests', ...node('@playwright/test/cli.js', 'test'), cwd: E2E };

export const TESTS = [
  { name: 'Types', ...tsc, cwd: FRONTEND },
  { name: 'Types in the end-to-end tests', ...tsc, cwd: E2E },
  { name: 'Backend unit tests', ...python('pytest', '-q', '--cov') },
  { name: 'Frontend and script unit tests', ...node('vitest/vitest.mjs', 'run', '--coverage') },
  END_TO_END_TESTS,
];

export const CHECKS = [
  { name: "Secrets in git's history", ...gitleaks('git') },
  { name: 'Secrets in this folder', ...gitleaks('dir', '--config', '.gitleaks-folder.toml') },
  { name: 'Frontend formatting', ...prettier('--check') },
  { name: 'Frontend lint', ...node('eslint/bin/eslint.js', ...FRONTEND_CODE) },
  { name: 'Backend formatting', ...python('ruff', 'format', '--check', 'backend') },
  { name: 'Backend lint', ...python('ruff', 'check', 'backend') },
  { name: 'Backend types', ...python('ty', 'check') },
  ...TESTS,
];

export const QUICK_CHECKS = CHECKS.filter((check) => check !== END_TO_END_TESTS);

export const FORMATTERS = [
  { name: 'Frontend formatting', ...prettier('--write'), args: [...prettier('--write').args, '--list-different'] },
  { name: 'Backend imports', ...python('ruff', 'check', '--select', 'I', '--fix', 'backend') },
  { name: 'Backend formatting', ...python('ruff', 'format', 'backend') },
];

function passes({ command, args, cwd = ROOT, ifMissing }) {
  const { status, error } = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (error) console.error(error.code === 'ENOENT' && ifMissing ? ifMissing : error.message);
  return status === 0;
}

/** Runs everything, even after a failure, then says what passed. Returns whether it all did. */
export function runAll(checks) {
  const results = checks.map((check) => {
    console.log(`\n== ${check.name}\n`);
    return { name: check.name, passed: passes(check) };
  });
  console.log('\n== Summary\n');
  for (const { name, passed } of results) console.log(`${passed ? 'Passed' : 'FAILED'}  ${name}`);
  return results.every(({ passed }) => passed);
}

/** What each of the commands does: installs anything that's missing, then runs its list. */
export const main = (checks) =>
  start(() => {
    setup();
    if (!runAll(checks)) process.exitCode = 1;
  });
