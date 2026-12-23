export type Mode = 'light' | 'dark';

/** `index.html` reads this too, before the app's own code runs. */
const SAVED_AS = 'accountable-mode';

export const currentMode = (): Mode => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light');

/** Switches between light and dark mode, and remembers the choice. Returns the new mode. */
export function switchMode(): Mode {
  const mode = currentMode() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.mode = mode;
  try {
    localStorage.setItem(SAVED_AS, mode);
  } catch {
    // The browser blocks storage, so the choice lasts until the page is refreshed.
  }
  return mode;
}
