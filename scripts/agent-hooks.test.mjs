import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { checkTurn, failures, protectEnv } from './agent-hooks.mjs';
import { ROOT } from './setup.mjs';

describe('protectEnv', () => {
  const decision = (tool_input) => protectEnv({ tool_input })?.hookSpecificOutput.permissionDecision;

  it.each([
    '.env',
    '/app/.env',
    'C:\\app\\.env',
    'C:\\app\\frontend\\.env',
    // Windows and macOS open the same file for these.
    '.ENV',
    '.env.',
  ])('refuses an edit to %s', (file_path) => {
    expect(decision({ file_path, content: 'KEY=1' })).toBe('deny');
  });

  it.each(['.env.example', '.env-old', 'frontend/src/env.ts', 'docs/production.env', 'environment.md'])(
    'allows an edit to %s',
    (file_path) => {
      expect(decision({ file_path, content: 'Copy it to .env' })).toBeUndefined();
    },
  );

  it.each([
    'echo KEY=1 >> .env',
    'echo KEY=1 >.env',
    "sed -i 's/a/b/' ./.env",
    'cp .env.example .env',
    'rm -f ".env"',
    'Set-Content -Path C:\\app\\.env -Value KEY=1',
    'git add .env; git status',
  ])('refuses the command %s', (command) => {
    expect(decision({ command })).toBe('deny');
  });

  it.each(['npm run check', 'node -e "console.log(process.env.PATH)"', 'cat .env.example', 'uv run --env-file x y'])(
    'allows the command %s',
    (command) => {
      expect(decision({ command })).toBeUndefined();
    },
  );

  it('says no in the form Claude Code reads, when run as a hook', () => {
    const input = JSON.stringify({ tool_name: 'Write', tool_input: { file_path: path.join(ROOT, '.env') } });
    const { status, stdout } = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'protect-env.mjs')], { input });
    expect(status).toBe(0);
    expect(JSON.parse(stdout).hookSpecificOutput).toMatchObject({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
    });
  });
});

const OUTPUT = `
== Frontend lint

src/a.ts: 'x' is never used

== Backend lint

All checks passed!

== Backend types

b.py: wrong type

== Summary

FAILED  Frontend lint
Passed  Backend lint
FAILED  Backend types
`;

describe('checkTurn', () => {
  it('lets the agent stop when the checks pass', () => {
    expect(checkTurn({ stop_hook_active: false }, () => ({ passed: true, output: OUTPUT }))).toBeUndefined();
  });

  it('sends it back with what failed', () => {
    const { decision, reason } = checkTurn({ stop_hook_active: false }, () => ({ passed: false, output: OUTPUT }));
    expect(decision).toBe('block');
    expect(reason).toContain("'x' is never used");
    expect(reason).toContain('wrong type');
  });

  it('lets it stop the second time, without checking again', () => {
    const check = vi.fn();
    expect(checkTurn({ stop_hook_active: true }, check)).toBeUndefined();
    expect(check).not.toHaveBeenCalled();
  });
});

describe('failures', () => {
  it('leaves out the checks that passed', () => {
    expect(failures(OUTPUT)).toBe(
      "Frontend lint\n\nsrc/a.ts: 'x' is never used\n\n== Backend types\n\nb.py: wrong type",
    );
  });

  it('works with Windows line endings', () => {
    const report = failures(OUTPUT.replaceAll('\n', '\r\n'));
    expect(report).toContain('wrong type');
    expect(report).not.toContain('All checks passed!');
  });

  it("keeps everything when the checks couldn't run", () => {
    expect(failures("\nAccountable needs uv, and it isn't installed.\n")).toBe(
      "Accountable needs uv, and it isn't installed.",
    );
  });

  it('keeps the end of each failure when there is too much to send', () => {
    const long = `\n== One\n\n${'a'.repeat(50_000)}\nlast of one\n== Two\n\n${'b'.repeat(50_000)}\nlast of two\n`;
    const report = failures(`${long}\n== Summary\n\nFAILED  One\nFAILED  Two\n`);
    expect(report.length).toBeLessThan(10_000);
    expect(report).toContain('last of one');
    expect(report).toContain('last of two');
  });
});
