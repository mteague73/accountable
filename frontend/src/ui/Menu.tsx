import { Link, NavLink } from 'react-router';

const SECTIONS = [
  { name: 'Dashboard', path: '/', icon: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z' },
  { name: 'Organizations', path: '/organizations', icon: 'M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3M8 17h3' },
  { name: 'Contacts', path: '/contacts', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0' },
  { name: 'Deals', path: '/deals', icon: 'M4 7h16v12H4zM9 7V4h6v3M4 12h16' },
  { name: 'Pipeline', path: '/pipeline', icon: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z' },
];

/** The links to the five sections, on every screen. */
export function Menu() {
  return (
    <div className="on-dark sticky top-0 h-screen overflow-y-auto bg-ink px-2 py-5 text-mist">
      <Link
        to="/"
        aria-label="Accountable"
        className="mx-auto mb-6 grid size-11 place-items-center rounded-xl bg-main text-figure font-bold tracking-[-0.04em] text-ink hover:no-underline"
      >
        A
      </Link>
      <nav aria-label="Sections" className="grid gap-1.5">
        {SECTIONS.map(({ name, path, icon }) => (
          <NavLink
            key={name}
            to={path}
            end={path === '/'}
            className="grid justify-items-center gap-1 rounded-[10px] px-0.5 pt-2.5 pb-[9px] text-small font-medium text-mist hover:bg-ink-hover hover:no-underline aria-[current=page]:bg-mist aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d={icon} />
            </svg>
            {name}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
