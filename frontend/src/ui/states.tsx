import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ApiError, messageOf } from '../api/client';
import { Button } from './Button';

/** Says what belongs here, or that nothing was found, with something to do about it. */
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-4 px-6 py-14 text-center text-muted">
      <div className="max-w-[460px]">{children}</div>
      {action}
    </div>
  );
}

/** Only appears if loading takes long enough to notice. */
export function Waiting() {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="min-h-[60vh] py-10 text-muted">
      {isSlow && 'Loading...'}
    </div>
  );
}

/** A page that says something isn't here, with a way onwards. */
export function Missing({
  title,
  children,
  to,
  link,
}: {
  title: string;
  children: ReactNode;
  to: string;
  link: string;
}) {
  return (
    <div className="grid max-w-[560px] gap-4 py-10">
      <title>{`${title} · Accountable`}</title>
      <h1 className="text-title tracking-[-0.035em]">{title}</h1>
      <p>{children}</p>
      <p>
        <Link to={to}>{link}</Link>
      </p>
    </div>
  );
}

/** Takes the place of a screen that has broken, with the menu still beside it. */
export const Broken = () => (
  <div role="alert" className="grid max-w-[560px] justify-items-start gap-4 py-10">
    <title>Something went wrong · Accountable</title>
    <h1 className="text-title tracking-[-0.035em]">This screen stopped working</h1>
    <p>
      Everything you've saved is still there. Refresh the page to try again, or choose another section from the menu.
    </p>
    <Button look="main" onPress={() => window.location.reload()}>
      Refresh the page
    </Button>
  </div>
);

function Problem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mb-3 flex items-center justify-between gap-4 rounded-panel bg-panel px-[18px] py-4 text-error"
    >
      {messageOf(error)}
      <Button onPress={onRetry}>Try again</Button>
    </div>
  );
}

type LoadedProps<Data> = {
  query: UseQueryResult<Data>;
  /** What to show if the record no longer exists. */
  gone?: ReactNode;
  children: (data: Data) => ReactNode;
};

/** Shows what was loaded. If a reload fails, it keeps what was there and says so. */
export function Loaded<Data>({ query, gone, children }: LoadedProps<Data>) {
  const { data, error } = query;
  if (gone && error instanceof ApiError && error.isGone) return gone;
  return (
    <>
      {error && <Problem error={error} onRetry={() => void query.refetch()} />}
      {data !== undefined ? children(data) : !error && <Waiting />}
    </>
  );
}
