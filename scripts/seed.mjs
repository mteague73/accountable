// Puts the sample data back: `npm run seed`. It asks first, and keeps a copy of the old data.
import { spawnSync } from 'node:child_process';
import { ROOT, pythonPath, setup, start } from './setup.mjs';

await start(() => {
  setup();
  const reset = spawnSync(pythonPath(), ['-m', 'accountable.reset', ...process.argv.slice(2)], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  process.exitCode = reset.status ?? 1;
});
