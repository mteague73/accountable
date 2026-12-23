import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentMode, switchMode } from './mode';

const html = document.documentElement;
const saved = () => localStorage.getItem('accountable-mode');

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  delete html.dataset.mode;
});

describe('light and dark mode', () => {
  it('is light when nothing is saved', () => {
    expect(currentMode()).toBe('light');
  });

  it('switches to dark and back, and saves each choice', () => {
    expect(switchMode()).toBe('dark');
    expect([currentMode(), html.dataset.mode, saved()]).toEqual(['dark', 'dark', 'dark']);

    expect(switchMode()).toBe('light');
    expect([currentMode(), html.dataset.mode, saved()]).toEqual(['light', 'light', 'light']);
  });

  it('still switches if the browser refuses to save', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage is blocked');
    });
    expect(switchMode()).toBe('dark');
    expect(currentMode()).toBe('dark');
  });
});
