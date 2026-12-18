import type { ReactNode } from 'react';

type Props = { title?: string; note?: ReactNode; children: ReactNode; className?: string };

/** A white, rounded area with a heading. */
export function Panel({ title, note, children, className = '' }: Props) {
  return (
    <section className={`min-w-0 rounded-panel bg-panel px-[18px] py-4 ${className}`}>
      {title && (
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-heading whitespace-nowrap">{title}</h2>
          {note}
        </div>
      )}
      {children}
    </section>
  );
}
