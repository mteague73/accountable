import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { Button as AriaButton, Input, Label, SearchField } from 'react-aria-components';
import { counted } from '../lib/format';
import { search } from '../lib/search';
import { Button } from '../ui/Button';
import { INPUT } from '../ui/fields';
import { Empty, Loaded } from '../ui/states';
import { RecordTable, type RecordColumn } from './RecordTable';
import type { TableView } from './view';

type Props<Row> = {
  title: string;
  /** One of them, such as "contact". */
  one: string;
  query: UseQueryResult<Row[]>;
  columns: RecordColumn<Row>[];
  view: TableView;
  /** Narrows the rows further, such as to one status. It's given the rows that match the search. */
  filter?: { control: (found: Row[]) => ReactNode; keeps: (row: Row) => boolean };
  /** What belongs here, for when there's nothing yet. */
  whatBelongs: string;
  onAdd: () => void;
  onEdit: (row: Row) => void;
  onDelete: (row: Row) => void;
};

/** A section's table, with its search box and Add button. */
export function TableScreen<Row extends { id: number; name: string }>(props: Props<Row>) {
  const { title, one, query, view, filter, whatBelongs, onAdd } = props;
  return (
    <>
      <title>{`${title} · Accountable`}</title>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-title leading-[1.1] tracking-[-0.035em]">{title}</h1>
        <Button look="main" onPress={onAdd}>
          {`Add ${one}`}
        </Button>
      </div>
      <Loaded query={query}>
        {(rows) =>
          rows.length > 0 ? (
            <Rows {...props} rows={rows} view={view} filter={filter} />
          ) : (
            <div className="rounded-panel bg-panel">
              <Empty action={<Button look="main" onPress={onAdd}>{`Add ${one}`}</Button>}>{whatBelongs}</Empty>
            </div>
          )
        }
      </Loaded>
    </>
  );
}

function Rows<Row extends { id: number; name: string }>({
  title,
  one,
  rows,
  columns,
  view,
  filter,
  onEdit,
  onDelete,
}: Omit<Props<Row>, 'query' | 'filter'> & { rows: Row[]; filter: Props<Row>['filter'] | undefined }) {
  const texts = useMemo(
    () => new Map(rows.map((row) => [row, columns.map((column) => column.text(row)).join(' ')])),
    [rows, columns],
  );
  const found = useMemo(() => search(rows, view.search, (row) => texts.get(row) ?? ''), [rows, texts, view.search]);
  const keeps = filter?.keeps;
  const shown = useMemo(() => (keeps ? found.filter(keeps) : found), [found, keeps]);

  return (
    <div className="rounded-panel bg-panel px-3 pt-3.5 pb-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2 px-1">
        <SearchField value={view.search} onChange={view.setSearch} className="group relative w-[300px]">
          <Label className="sr-only">{`Search ${title.toLowerCase()}`}</Label>
          <Input
            placeholder={`Search ${title.toLowerCase()}`}
            className={`${INPUT} pr-9 [&::-webkit-search-cancel-button]:hidden`}
          />
          <AriaButton
            aria-label="Clear search"
            className="absolute top-1 right-1 grid size-8 place-items-center rounded-lg hover:bg-hover-soft group-data-empty:hidden"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="m2 2 8 8M10 2l-8 8" strokeLinecap="round" />
            </svg>
          </AriaButton>
        </SearchField>
        {filter?.control(found)}
        <p role="status" className="ml-auto pr-2 text-muted">
          {shown.length === rows.length
            ? counted(rows.length, one)
            : `${shown.length.toLocaleString('en-US')} of ${counted(rows.length, one)}`}
        </p>
      </div>
      {shown.length > 0 ? (
        <RecordTable
          label={title}
          rows={shown}
          columns={columns}
          sort={view.sort}
          onSort={view.setSort}
          page={view.page}
          onPage={view.setPage}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ) : (
        <Empty
          action={<Button onPress={view.clear}>Clear search</Button>}
        >{`No ${title.toLowerCase()} match your search.`}</Empty>
      )}
    </div>
  );
}
