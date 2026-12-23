import { useState } from 'react';
import { currentMode, switchMode } from '../lib/mode';
import { MENU_ITEM, MenuIcon } from './menuParts';

const MOON = 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z';
const SUN =
  'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4';

/** Switches between light and dark mode. It names the mode it switches to. */
export function ModeButton() {
  const [mode, setMode] = useState(currentMode);
  const [label, name, icon] =
    mode === 'dark' ? ['Light mode', 'Switch to light mode', SUN] : ['Dark mode', 'Switch to dark mode', MOON];
  return (
    <button type="button" aria-label={name} onClick={() => setMode(switchMode())} className={`w-full ${MENU_ITEM}`}>
      <MenuIcon path={icon} />
      {label}
    </button>
  );
}
