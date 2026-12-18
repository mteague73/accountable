// Gets the computer ready to run Accountable: checks for Node.js and uv, then installs the app's
// packages if they're missing or out of date. Uses only what's built into Node.js, because this
// runs before anything is installed.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLDEST_NODE = 24;

/** A problem to show in plain words, without a stack trace. */
export class Problem extends Error {}

export function pythonPath(root = ROOT, platform = process.platform) {
  return platform === 'win32'
    ? path.join(root, '.venv', 'Scripts', 'python.exe')
    : path.join(root, '.venv', 'bin', 'python');
}

/** What's missing or too old, as instructions. An empty list means everything is there. */
export function missingTools(nodeVersion, hasUv) {
  const problems = [];
  if (Number.parseInt(nodeVersion, 10) < OLDEST_NODE) {
    problems.push(
      `Accountable needs Node.js ${OLDEST_NODE} or later, and this computer has ${nodeVersion}.\n` +
        'Get the current LTS version from https://nodejs.org, install it, then open a new terminal and try again.',
    );
  }
  if (!hasUv) {
    problems.push(
      "Accountable needs uv, and it isn't installed.\n" +
        'Follow the steps at https://docs.astral.sh/uv/getting-started/installation/, then open a new terminal and try again.',
    );
  }
  return problems;
}

// Each lock file, and where its fingerprint is kept once its packages are installed. The note is
// inside the folder it describes, so deleting the folder means installing again.
const parts = (root) => ({
  node: { lock: path.join(root, 'package-lock.json'), note: path.join(root, 'node_modules', '.accountable-installed') },
  python: { lock: path.join(root, 'uv.lock'), note: path.join(root, '.venv', '.accountable-installed') },
});

const fingerprint = (file) =>
  createHash('sha256').update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n')).digest('hex');

/** Which packages need installing: "node", "python", both or neither. */
export function outOfDate(root = ROOT) {
  return Object.entries(parts(root))
    .filter(([, { lock, note }]) => !existsSync(note) || readFileSync(note, 'utf8') !== fingerprint(lock))
    .map(([name]) => name);
}

export function markInstalled(name, root = ROOT) {
  const { lock, note } = parts(root)[name];
  writeFileSync(note, fingerprint(lock));
}

/** Runs a command and waits for it. Returns whether it worked. */
function run(command, args) {
  return spawnSync(command, args, { cwd: ROOT, stdio: 'inherit' }).status === 0;
}

function runNpm(args) {
  // npm gives its own location to the scripts it runs. Without it, npm on Windows needs a shell.
  const npm = process.env.npm_execpath;
  if (npm?.endsWith('.js')) return run(process.execPath, [npm, ...args]);
  return spawnSync(`npm ${args.join(' ')}`, { cwd: ROOT, stdio: 'inherit', shell: true }).status === 0;
}

const install = {
  node: () => runNpm(['ci', '--no-audit', '--no-fund']),
  python: () => run('uv', ['sync', '--locked']),
};

export function hasUv() {
  return spawnSync('uv', ['--version'], { stdio: 'ignore' }).status === 0;
}

export function setup() {
  const problems = missingTools(process.versions.node, hasUv());
  if (problems.length > 0) throw new Problem(problems.join('\n\n'));

  for (const name of outOfDate()) {
    console.log(name === 'node' ? 'Installing the frontend packages...' : 'Installing the backend packages...');
    if (!install[name]()) {
      throw new Problem("The packages couldn't be installed. Check the internet connection, then try again.");
    }
    markInstalled(name);
  }
}

/** Runs a script's main function, showing a Problem as plain text. */
export async function start(main) {
  try {
    await main();
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    console.error(`\n${error.message}\n`);
    process.exitCode = 1;
  }
}
