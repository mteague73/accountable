// Starts Accountable: `npm run dev`.
import { spawnSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { Problem, ROOT, pythonPath, setup, start } from './setup.mjs';

const START_LIMIT_MS = 60_000;

export function ports(env = process.env) {
  return { api: Number(env.ACCOUNTABLE_API_PORT ?? 8000), web: Number(env.ACCOUNTABLE_WEB_PORT ?? 5173) };
}

function answers(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    const finish = (inUse) => {
      socket.destroy();
      resolve(inUse);
    };
    socket.setTimeout(500, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

/** Whether another program is using a port. "localhost" can mean either address, so both are tried. */
export async function portInUse(port) {
  const found = await Promise.all(['127.0.0.1', '::1'].map((host) => answers(port, host)));
  return found.includes(true);
}

export async function checkPorts({ api, web }) {
  const taken = [];
  for (const port of [web, api]) if (await portInUse(port)) taken.push(port);
  if (taken.length === 0) return;
  const which = taken.length === 1 ? `Port ${taken[0]} is` : `Ports ${taken.join(' and ')} are`;
  throw new Problem(
    `${which} already in use, so Accountable can't start.\n` +
      'It may already be running in another window. If not, close the program that is using it, then try again.',
  );
}

/** Waits until an address answers properly, or the time runs out. */
export async function waitFor(url, stillRunning) {
  const deadline = Date.now() + START_LIMIT_MS;
  while (stillRunning() && Date.now() < deadline) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(5000) })).ok) return true;
    } catch {
      // Not ready yet.
    }
    await wait(100);
  }
  return false;
}

/** Asks for a page and everything it loads, so Vite has prepared its files before anyone opens it. */
export async function warmUp(origin) {
  const seen = new Set();
  const visit = async (url) => {
    if (seen.has(url)) return;
    seen.add(url);
    const reply = await fetch(url);
    const text = await reply.text();
    if (!/javascript|html/.test(reply.headers.get('content-type') ?? '')) return;
    const found = [...text.matchAll(/(?:from\s*|import\s*|src=)"(\/[^"]+)"/g)].map((match) => origin + match[1]);
    await Promise.all(found.map(visit));
  };
  await visit(`${origin}/`);
}

const quote = (text) => `"${text}"`;

async function main() {
  setup();
  const { api, web } = ports();
  await checkPorts({ api, web });

  const python = pythonPath();
  const created = spawnSync(python, ['-m', 'accountable.reset', '--if-missing'], { cwd: ROOT, stdio: 'inherit' });
  if (created.status !== 0) throw new Problem("The database couldn't be created.");

  console.log('Starting Accountable...');
  // Not at the top of the file, because it may only just have been installed.
  const { concurrently } = await import('concurrently');
  let running = true;
  const { commands, result } = concurrently(
    [
      {
        name: 'backend',
        command: `${quote(python)} -m uvicorn accountable.app:app --host 127.0.0.1 --port ${api} --log-level warning`,
        cwd: ROOT,
      },
      {
        name: 'frontend',
        command: `${quote(process.execPath)} ${quote(path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'))} --logLevel warn`,
        cwd: path.join(ROOT, 'frontend'),
      },
    ],
    { killOthersOn: ['failure', 'success'], prefix: 'name' },
  );
  const finished = result
    .then(
      () => {},
      () => {},
    )
    .then(() => {
      running = false;
    });

  const address = `http://localhost:${web}`;
  const isRunning = () => running;
  const ready =
    (await waitFor(`http://127.0.0.1:${api}/api/dashboard`, isRunning)) &&
    (await waitFor(`${address}/api/dashboard`, isRunning));
  if (ready) {
    await warmUp(address).catch(() => {});
    console.log(`\nAccountable is ready. Open ${address}\nTo stop it, press Ctrl+C here.\n`);
  } else if (running) {
    for (const command of commands) command.kill();
    throw new Problem("Accountable didn't start within a minute. The messages above may say why.");
  }
  await finished;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await start(main);
