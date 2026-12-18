// Runs every check: `npm test`. It carries on after a failure, then says what passed and what didn't.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, pythonPath, setup, start } from './setup.mjs';

const tool = (...parts) => path.join(ROOT, 'node_modules', ...parts);
const FRONTEND = path.join(ROOT, 'frontend');

const CHECKS = [
  { name: 'Types', cwd: FRONTEND, args: [tool('typescript', 'bin', 'tsc'), '--noEmit'] },
  { name: 'Types in the end-to-end tests', cwd: path.join(ROOT, 'e2e'), args: [tool('typescript', 'bin', 'tsc'), '--noEmit'] },
  { name: 'Backend unit tests', command: pythonPath(), args: ['-m', 'pytest', '-q'] },
  { name: 'Frontend and script unit tests', args: [tool('vitest', 'vitest.mjs'), 'run'] },
  { name: 'End-to-end tests', cwd: path.join(ROOT, 'e2e'), args: [tool('@playwright', 'test', 'cli.js'), 'test'] },
];

await start(() => {
  setup();
  const results = CHECKS.map(({ name, command = process.execPath, args, cwd = ROOT }) => {
    console.log(`\n== ${name}\n`);
    return { name, passed: spawnSync(command, args, { cwd, stdio: 'inherit' }).status === 0 };
  });
  console.log('\n== Summary\n');
  for (const { name, passed } of results) console.log(`${passed ? 'Passed' : 'FAILED'}  ${name}`);
  if (results.some(({ passed }) => !passed)) process.exitCode = 1;
});
