import type { KeyboardEvent, ReactNode } from 'react';

// What all four charts share.

/** The figures' font, for the text inside a chart. */
export const FIGURES = { fontFamily: 'var(--font-mono)', fontSize: 13 } as const;

type Row = [name: string, value: string];

type TipProps = {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
};

/**
 * The exact figures of the part of a chart that's pointed at, or reached with the arrow keys. Screen
 * readers say them as they change.
 */
export function tipFor<Item>(describe: (item: Item) => { title: string; rows: Row[] }) {
  return function Tip({ active, payload }: TipProps) {
    const item = payload?.[0]?.payload as Item | undefined;
    const { title, rows } = active && item ? describe(item) : { title: '', rows: [] };
    return (
      <div
        role="status"
        aria-live="assertive"
        className={title && 'rounded-lg bg-raised px-3 py-2 text-ink shadow-card'}
      >
        {title && <p className="text-small text-muted">{title}</p>}
        {rows.map(([name, value]) => (
          <p key={name} className="flex justify-between gap-4 text-list whitespace-nowrap">
            {name} <span className="num font-semibold">{value}</span>
          </p>
        ))}
      </div>
    );
  };
}

type FigureProps = {
  title: string;
  /** The same figures as the chart, as text, for screen readers. */
  table: { headings: string[]; rows: string[][] };
  /** Whether the bars are in rows, one above another. */
  isInRows?: boolean;
  children: ReactNode;
};

/** A chart that fills the space it's given, with a text table of its figures for screen readers. */
export const ChartArea = ({ title, table, isInRows = false, children }: FigureProps) => (
  <div className="relative mt-2 min-h-0 flex-1" onKeyDownCapture={(event) => translate(event, isInRows)}>
    <div className="absolute inset-0">{children}</div>
    <div className="sr-only">
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            {table.headings.map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map(([name, ...values]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {values.map((value, index) => (
                <td key={table.headings[index + 1]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const IN_COLUMNS: Record<string, string> = { ArrowDown: 'ArrowRight', ArrowUp: 'ArrowLeft' };
const IN_ROWS: Record<string, string> = {
  ArrowDown: 'ArrowLeft',
  ArrowRight: 'ArrowLeft',
  ArrowUp: 'ArrowRight',
  ArrowLeft: 'ArrowRight',
};

/**
 * Makes the down and right arrows go to the next figure, and up and left to the one before. Recharts
 * only knows left and right, and goes the wrong way through rows.
 */
function translate(event: KeyboardEvent, isInRows: boolean) {
  const key = (isInRows ? IN_ROWS : IN_COLUMNS)[event.key];
  // The translated key comes through here as well.
  if (!key || !event.isTrusted) return;
  event.preventDefault();
  event.stopPropagation();
  event.target.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
}

/** Names a chart for screen readers. */
export const named = (name: string) => (svg: SVGSVGElement | null) =>
  svg?.setAttribute('aria-label', `${name}. Use the arrow keys to hear each figure.`);

type StatProps = { name: string; value: string; note: ReactNode; isLarge?: boolean };

export const Stat = ({ name, value, note, isLarge = false }: StatProps) => (
  <div>
    <dt className={`text-list ${isLarge ? 'text-mist' : 'text-muted'}`}>{name}</dt>
    <dd>
      <div
        className={`num font-semibold ${isLarge ? 'text-hero leading-[1.2] tracking-[-0.055em]' : 'text-figure leading-tight tracking-[-0.04em]'}`}
      >
        {value}
      </div>
      <div className={`text-small ${isLarge ? 'text-mist' : 'text-muted'}`}>{note}</div>
    </dd>
  </div>
);
