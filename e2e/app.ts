import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const START_LIMIT_MS = 90_000;

/** Accountable itself, started the way a person starts it, with its own ports and database. */
export class App {
  readonly folder = mkdtempSync(path.join(os.tmpdir(), 'accountable-e2e-'));
  readonly database = path.join(this.folder, 'accountable.db');
  readonly url: string;
  readonly apiUrl: string;
  private readonly env: NodeJS.ProcessEnv;
  private running: ChildProcess | undefined;

  constructor(worker: number) {
    const web = 5210 + worker;
    const api = 8110 + worker;
    this.url = `http://localhost:${web}`;
    this.apiUrl = `http://127.0.0.1:${api}/api`;
    this.env = {
      ...process.env,
      ACCOUNTABLE_DB: this.database,
      ACCOUNTABLE_API_PORT: String(api),
      ACCOUNTABLE_WEB_PORT: String(web),
    };
  }

  async start(): Promise<void> {
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts', 'dev.mjs')], {
      cwd: ROOT,
      env: this.env,
      detached: process.platform !== 'win32',
      windowsHide: true,
    });
    this.running = child;
    let output = '';
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Accountable didn't start:\n${output}`)), START_LIMIT_MS);
      const read = (chunk: Buffer) => {
        output += chunk.toString();
        if (!output.includes('Accountable is ready')) return;
        clearTimeout(timer);
        resolve();
      };
      child.stdout.on('data', read);
      child.stderr.on('data', read);
      child.once('exit', () => {
        clearTimeout(timer);
        reject(new Error(`Accountable stopped:\n${output}`));
      });
    });
  }

  async stop(): Promise<void> {
    const child = this.running;
    this.running = undefined;
    if (!child?.pid || child.exitCode !== null) return;
    const stopped = new Promise((resolve) => child.once('exit', resolve));
    if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)]);
    else process.kill(-child.pid, 'SIGTERM');
    await stopped;
  }

  /** Runs `npm run seed`, typing the given answer. */
  seed(answer: string): { output: string; worked: boolean } {
    const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'seed.mjs')], {
      cwd: ROOT,
      env: this.env,
      input: `${answer}\n`,
      encoding: 'utf8',
      windowsHide: true,
    });
    return { output: result.stdout + result.stderr, worked: result.status === 0 };
  }

  remove(): void {
    rmSync(this.folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}
