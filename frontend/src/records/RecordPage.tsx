import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { Linked } from '../api/types';
import { Button } from '../ui/Button';
import { Loaded, Missing } from '../ui/states';

type Section = 'organizations' | 'contacts' | 'deals';

type Props<Row extends Linked> = {
  section: Section;
  /** One of them, such as "contact". */
  one: string;
  load: (id: number) => UseQueryResult<Row>;
  children: (record: Row) => ReactNode;
};

/** Loads the record in the address, or says that it no longer exists. */
export function RecordPage<Row extends Linked>(props: Props<Row>) {
  const { id = '' } = useParams();
  const { section, one } = props;
  const gone = (
    <Missing title={`This ${one} no longer exists`} to={`/${section}`} link={`Go to ${section}`}>
      It may have been deleted, or the address may be wrong.
    </Missing>
  );
  return /^\d{1,15}$/.test(id) ? <Found key={id} {...props} id={Number(id)} gone={gone} /> : gone;
}

function Found<Row extends Linked>({ load, children, id, gone }: Props<Row> & { id: number; gone: ReactNode }) {
  return (
    <Loaded query={load(id)} gone={gone}>
      {(record) => (
        <>
          <title>{`${record.name} · Accountable`}</title>
          {children(record)}
        </>
      )}
    </Loaded>
  );
}

type HeadingProps = {
  name: string;
  tags?: ReactNode;
  onLog?: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export const RecordHeading = ({ name, tags, onLog, onEdit, onDelete }: HeadingProps) => (
  <div className="mb-4 flex items-start justify-between gap-6">
    <div className="flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-1">
      <h1 className="text-title leading-[1.1] tracking-[-0.035em] wrap-anywhere">{name}</h1>
      {tags}
    </div>
    <div className="flex shrink-0 gap-2.5 pt-1">
      {onLog && (
        <Button look="main" onPress={onLog}>
          Log activity
        </Button>
      )}
      <Button look="onPage" onPress={onEdit}>
        Edit
      </Button>
      <Button look="onPage" onPress={onDelete}>
        Delete
      </Button>
    </div>
  </div>
);

/** What the record is on the left, and what has happened on the right. */
export const TwoColumns = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <div className="grid grid-cols-[minmax(340px,2fr)_minmax(0,3fr)] items-start gap-3.5">
    <div className="grid min-w-0 gap-3.5">{left}</div>
    {right}
  </div>
);

/** The record's fields. Ones that were left blank say so. */
export const Details = ({ rows }: { rows: [label: string, value: ReactNode][] }) => (
  <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5">
    {rows.map(([label, value]) => (
      <div key={label} className="col-span-2 grid grid-cols-subgrid">
        <dt className="text-muted">{label}</dt>
        <dd className="wrap-anywhere whitespace-pre-line">{value || <span className="text-muted">None</span>}</dd>
      </div>
    ))}
  </dl>
);
