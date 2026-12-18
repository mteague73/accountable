import { useSyncExternalStore } from 'react';
import { localDate } from './format';

export const today = () => localDate(new Date());

/** Checks the date again at midnight, and whenever the window is selected or the computer wakes up. */
function watch(check: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const waitForMidnight = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(
      () => {
        check();
        waitForMidnight();
      },
      midnight.getTime() - now.getTime() + 50,
    );
  };
  waitForMidnight();
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', check);
  return () => {
    clearTimeout(timer);
    window.removeEventListener('focus', check);
    document.removeEventListener('visibilitychange', check);
  };
}

/** Today's date on this computer. The app may stay open for days, so it can change. */
export const useToday = () => useSyncExternalStore(watch, today);
