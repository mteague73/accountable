import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { DialogHost } from './Dialog';
import { Menu } from './Menu';
import { Messages } from './messages';

/** Every screen: the menu, and the page beside it. */
export function Layout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // Following a link takes the link away, and the keyboard would go back to the start of the menu.
  useEffect(() => {
    if (lastPath.current !== pathname && document.activeElement === document.body) main.current?.focus();
    lastPath.current = pathname;
  }, [pathname]);

  return (
    <div className="grid min-h-screen grid-cols-[112px_minmax(0,1fr)]">
      <Menu />
      <main ref={main} tabIndex={-1} className="max-w-[1808px] min-w-0 px-5 pt-4 pb-5 outline-none">
        <DialogHost>
          <Outlet />
        </DialogHost>
      </main>
      <Messages />
      <ScrollRestoration />
    </div>
  );
}
