import { Link, NavLink } from 'react-router';
import { MENU_ITEM, MenuIcon } from './menuParts';
import { ModeButton } from './ModeButton';

const SECTIONS = [
  { name: 'Dashboard', path: '/', icon: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z' },
  { name: 'Organizations', path: '/organizations', icon: 'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3M8 17h3' },
  { name: 'Contacts', path: '/contacts', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0' },
  { name: 'Deals', path: '/deals', icon: 'M4 7h16v12H4zM9 7V4h6v3M4 12h16' },
  { name: 'Pipeline', path: '/pipeline', icon: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z' },
];

/** The links to the five sections, and the light and dark mode button, on every screen. */
export function Menu() {
  return (
    <div className="on-dark sticky top-0 flex h-screen flex-col overflow-y-auto bg-midnight px-2 py-5 text-mist">
      <Link
        to="/"
        aria-label="Accountable"
        className="mx-auto mb-6 grid size-11 place-items-center rounded-xl bg-main text-figure font-bold tracking-[-0.04em] text-midnight hover:no-underline"
      >
        A
      </Link>
      <nav aria-label="Sections" className="grid gap-1.5">
        {SECTIONS.map(({ name, path, icon }) => (
          <NavLink
            key={name}
            to={path}
            end={path === '/'}
            className={`${MENU_ITEM} hover:no-underline aria-[current=page]:bg-mist aria-[current=page]:font-semibold aria-[current=page]:text-midnight`}
          >
            <MenuIcon path={icon} />
            {name}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto pt-6">
        <ModeButton />
      </div>
    </div>
  );
}
