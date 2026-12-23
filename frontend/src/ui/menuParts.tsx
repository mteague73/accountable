// What the section links and the mode button share, so they look alike.

export const MENU_ITEM =
  'grid justify-items-center gap-1 rounded-[10px] px-0.5 pt-2.5 pb-[9px] text-small font-medium text-mist hover:bg-midnight-hover';

export const MenuIcon = ({ path }: { path: string }) => (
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
    <path d={path} />
  </svg>
);
