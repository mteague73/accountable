import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { markInstalled, missingTools, outOfDate, Problem, pythonPath, start } from './setup.mjs';

describe('missingTools', () => {
  it('finds nothing wrong with Node.js 24 or later and uv', () => {
    expect(missingTools('24.0.0', true)).toEqual([]);
    expect(missingTools('26.15.0', true)).toEqual([]);
  });

  it('says how to get a newer Node.js', () => {
    const [problem, ...rest] = missingTools('22.4.1', true);
    expect(rest).toEqual([]);
    expect(problem).toContain('needs Node.js 24 or later, and this computer has 22.4.1');
    expect(problem).toContain('https://nodejs.org');
  });

  it('says how to get uv', () => {
    const [problem, ...rest] = missingTools('26.0.0', false);
    expect(rest).toEqual([]);
    expect(problem).toContain('needs uv');
    expect(problem).toContain('https://docs.astral.sh/uv/');
  });

  it('mentions both at once when both are missing', () => {
    expect(missingTools('18.0.0', false)).toHaveLength(2);
  });
});

describe('outOfDate', () => {
  let root;
  beforeEach(() => {
    // A space in the name, because people's folders have them.
    root = mkdtempSync(path.join(os.tmpdir(), 'accountable setup '));
    writeFileSync(path.join(root, 'package-lock.json'), '{}\n');
    writeFileSync(path.join(root, 'uv.lock'), 'version = 1\n');
    mkdirSync(path.join(root, 'node_modules'));
    mkdirSync(path.join(root, '.venv'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('installs both the first time', () => {
    expect(outOfDate(root)).toEqual(['node', 'python']);
  });

  it('installs nothing when the lock files have not changed', () => {
    markInstalled('node', root);
    markInstalled('python', root);
    expect(outOfDate(root)).toEqual([]);
  });

  it('ignores a change of line endings, which git makes on Windows', () => {
    markInstalled('node', root);
    markInstalled('python', root);
    writeFileSync(path.join(root, 'uv.lock'), 'version = 1\r\n');
    expect(outOfDate(root)).toEqual([]);
  });

  it('installs only the part whose lock file changed', () => {
    markInstalled('node', root);
    markInstalled('python', root);
    writeFileSync(path.join(root, 'uv.lock'), 'version = 2\n');
    expect(outOfDate(root)).toEqual(['python']);
  });

  it('installs again when the packages were deleted', () => {
    markInstalled('node', root);
    markInstalled('python', root);
    rmSync(path.join(root, 'node_modules'), { recursive: true });
    expect(outOfDate(root)).toEqual(['node']);
  });
});

it('finds Python inside the project on each system', () => {
  expect(pythonPath('/app', 'win32')).toMatch(/Scripts.python\.exe$/);
  expect(pythonPath('/app', 'darwin')).toMatch(/bin.python$/);
  expect(pythonPath('/app', 'linux')).toMatch(/bin.python$/);
});

describe('start', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
  });

  it('shows a problem in plain words, without a stack trace, and fails', async () => {
    const shown = vi.spyOn(console, 'error').mockImplementation(() => {});
    await start(() => {
      throw new Problem('The ports are in use.');
    });
    expect(shown.mock.calls).toEqual([['\nThe ports are in use.\n']]);
    expect(process.exitCode).toBe(1);
  });

  it('lets any other error through, so it can be found', async () => {
    const bug = new TypeError('x is undefined');
    await expect(start(() => Promise.reject(bug))).rejects.toBe(bug);
  });
});
