import {
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { useMemo, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import type { Sort } from './view';

export const ROWS_PER_PAGE = 50;

export type RecordColumn<Row> = {
  id: string;
  heading: string;
  /** What's shown, unless there's a `cell` as well. It's also what searching looks at. */
  text: (row: Row) => string;
  cell?: (row: Row) => ReactNode;
  /** What to sort by, if not the text. Nothing means blank, and blanks go last. */
  sortBy?: (row: Row) => string | number | undefined;
  isNumber?: boolean;
};

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

const alphabetical = new Intl.Collator('en-US', { numeric: true, sensitivity: 'base' });

const compare = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : alphabetical.compare(String(a), String(b));

type Props<Row> = {
  /** Read to screen readers, such as "Contacts". */
  label: string;
  rows: Row[];
  columns: RecordColumn<Row>[];
  sort: Sort;
  onSort: (sort: Sort) => void;
  page: number;
  onPage: (page: number) => void;
  onEdit: (row: Row) => void;
  onDelete: (row: Row) => void;
};

const Arrow = ({ isDown }: { isDown: boolean }) => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 12 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    aria-hidden="true"
  >
    <path
      d={isDown ? 'M6 2v8M2.5 6.5 6 10l3.5-3.5' : 'M6 10V2M2.5 5.5 6 2l3.5 3.5'}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A table whose headings sort it, 50 rows to a page, with Edit and Delete on each row. */
export function RecordTable<Row extends { id: number; name: string }>({
  label,
  rows,
  columns,
  sort,
  onSort,
  page,
  onPage,
  onEdit,
  onDelete,
}: Props<Row>) {
  const columnDefs = useMemo(
    () =>
      columns.map(({ id, text, sortBy = (row: Row) => text(row) || undefined }): ColumnDef<typeof features, Row> => ({
        id,
        accessorFn: sortBy,
        sortFn: (a, b, column) => compare(a.getValue(column), b.getValue(column)),
        sortUndefined: 'last',
      })),
    [columns],
  );
  const pages = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const pageIndex = Math.min(page, pages) - 1;
  const table = useTable({
    features,
    data: rows,
    columns: columnDefs,
    getRowId: (row) => String(row.id),
    state: { sorting: [sort], pagination: { pageIndex, pageSize: ROWS_PER_PAGE } },
    autoResetPageIndex: false,
  });

  const cellStyle = (column: RecordColumn<Row>) => (column.isNumber ? 'num text-right text-list' : '');
  return (
    <>
      <table className="w-full border-separate border-spacing-0" aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => {
              const isSorted = sort.id === column.id;
              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={isSorted ? (sort.desc ? 'descending' : 'ascending') : 'none'}
                  className={`px-1 pb-1.5 ${column.isNumber ? 'text-right' : 'text-left'}`}
                >
                  <button
                    type="button"
                    onClick={() => onSort({ id: column.id, desc: isSorted && !sort.desc })}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-list font-semibold hover:bg-hover-soft ${isSorted ? 'text-ink' : 'text-muted'} ${column.isNumber ? 'flex-row-reverse' : ''}`}
                  >
                    {column.heading}
                    <span className={isSorted ? '' : 'invisible'}>
                      <Arrow isDown={isSorted && sort.desc} />
                    </span>
                  </button>
                </th>
              );
            })}
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {table.getRowModel().rows.map(({ id, original: row }) => (
            <tr key={id} className="group hover:bg-page">
              {columns.map((column) => (
                <td
                  key={column.id}
                  className={`border-t border-page px-3 py-2 align-middle wrap-anywhere ${cellStyle(column)}`}
                >
                  {column.cell ? column.cell(row) : column.text(row)}
                </td>
              ))}
              <td className="w-px border-t border-page py-2 pr-2 whitespace-nowrap">
                <Button look="plain" size="small" aria-label={`Edit ${row.name}`} onPress={() => onEdit(row)}>
                  Edit
                </Button>
                <Button look="plain" size="small" aria-label={`Delete ${row.name}`} onPress={() => onDelete(row)}>
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-3 flex items-center justify-end gap-3">
          <Button isDisabled={pageIndex === 0} onPress={() => onPage(pageIndex)}>
            Previous
          </Button>
          <span>
            Page <span className="num">{pageIndex + 1}</span> of <span className="num">{pages}</span>
          </span>
          <Button isDisabled={pageIndex === pages - 1} onPress={() => onPage(pageIndex + 2)}>
            Next
          </Button>
        </nav>
      )}
    </>
  );
}
