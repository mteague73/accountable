import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHECKS, QUICK_CHECKS, runAll, TESTS } from './checks.mjs';

const ends = (name, code) => ({ name, command: process.execPath, args: ['-e', `process.exit(${code})`] });
const names = (checks) => checks.map(({ name }) => name);

describe('runAll', () => {
  let printed;
  beforeEach(() => {
    printed = [];
    for (const method of ['log', 'error']) vi.spyOn(console, method).mockImplementation((text) => printed.push(text));
  });
  afterEach(() => vi.restoreAllMocks());

  it('passes when everything does', () => {
    expect(runAll([ends('One', 0), ends('Two', 0)])).toBe(true);
    expect(printed.slice(-2)).toEqual(['Passed  One', 'Passed  Two']);
  });

  it('carries on after a failure, then fails', () => {
    expect(runAll([ends('One', 0), ends('Two', 3), ends('Three', 0)])).toBe(false);
    expect(printed.slice(-3)).toEqual(['Passed  One', 'FAILED  Two', 'Passed  Three']);
  });

  it("fails when a program isn't installed, and says how to get it", () => {
    const missing = { name: 'Secrets', command: 'no-such-program', args: [], ifMissing: 'Install it like this.' };
    expect(runAll([missing])).toBe(false);
    expect(printed).toContain('Install it like this.');
    expect(printed.at(-1)).toBe('FAILED  Secrets');
  });
});

describe('the lists', () => {
  it('has every test in the full check', () => {
    expect(names(CHECKS)).toEqual(expect.arrayContaining(names(TESTS)));
  });

  it('leaves only the end-to-end tests out of the quick one', () => {
    expect(names(CHECKS).filter((name) => !names(QUICK_CHECKS).includes(name))).toEqual(['End-to-end tests']);
  });
});
