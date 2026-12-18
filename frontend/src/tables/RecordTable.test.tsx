import { screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import type { Contact, Deal } from '../api/types';
import { contact, deal, show } from '../testing/app';
import { CONTACT_COLUMNS } from './ContactsPage';
import { dealColumns } from './DealsPage';
import { RecordTable, type RecordColumn } from './RecordTable';

const TODAY = '2026-12-16';

function Table<Row extends Contact | Deal>({ rows, columns }: { rows: Row[]; columns: RecordColumn<Row>[] }) {
  const [sort, setSort] = useState({ id: 'name', desc: false });
  const [page, setPage] = useState(1);
  const ignore = () => {};
  return (
    <RecordTable
      label="Records"
      rows={rows}
      columns={columns}
      sort={sort}
      onSort={setSort}
      page={page}
      onPage={setPage}
      onEdit={ignore}
      onDelete={ignore}
    />
  );
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('link')[0]!.textContent);
const heading = (name: string) => screen.getByRole('button', { name });
const sorting = (name: string) => screen.getByRole('columnheader', { name }).getAttribute('aria-sort');

describe('sorting', () => {
  it('sorts by a heading, then the other way round', async () => {
    const deals = [
      deal(1, 'Beta', { value: 9000 }),
      deal(2, 'Alpha', { value: 10000 }),
      deal(3, 'Gamma', { value: 200 }),
    ];
    const { user } = show(<Table rows={deals} columns={dealColumns(TODAY)} />);
    expect(names()).toEqual(['Alpha', 'Beta', 'Gamma']);

    await user.click(heading('Value'));
    expect(names()).toEqual(['Gamma', 'Beta', 'Alpha']);
    expect([sorting('Value'), sorting('Name')]).toEqual(['ascending', 'none']);

    await user.click(heading('Value'));
    expect(names()).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(sorting('Value')).toBe('descending');
  });

  it('sorts dates by date, not by how they look', async () => {
    const deals = [
      deal(1, 'April', { close_date: '2027-04-01' }),
      deal(2, 'December', { close_date: '2026-12-20' }),
      deal(3, 'January', { close_date: '2027-01-09' }),
    ];
    const { user } = show(<Table rows={deals} columns={dealColumns(TODAY)} />);
    await user.click(heading('Close date'));
    expect(names()).toEqual(['December', 'January', 'April']);
  });

  it('sorts stages in pipeline order', async () => {
    const stages = ['won', 'proposal', 'lost', 'new', 'negotiation', 'qualified'] as const;
    const { user } = show(
      <Table rows={stages.map((stage, id) => deal(id, stage, { stage }))} columns={dealColumns(TODAY)} />,
    );
    await user.click(heading('Stage'));
    expect(names()).toEqual(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']);
  });

  it('sorts statuses from lead to customer', async () => {
    const statuses = ['customer', 'lead', 'qualified'] as const;
    const { user } = show(
      <Table rows={statuses.map((status, id) => contact(id, status, { status }))} columns={CONTACT_COLUMNS} />,
    );
    await user.click(heading('Status'));
    expect(names()).toEqual(['lead', 'qualified', 'customer']);
    await user.click(heading('Status'));
    expect(names()).toEqual(['customer', 'qualified', 'lead']);
  });

  it('puts blanks last both ways', async () => {
    const contacts = [
      contact(1, 'No job'),
      contact(2, 'Writer', { job_title: 'Writer' }),
      contact(3, 'Baker', { job_title: 'baker' }),
    ];
    const { user } = show(<Table rows={contacts} columns={CONTACT_COLUMNS} />);
    await user.click(heading('Job title'));
    expect(names()).toEqual(['Baker', 'Writer', 'No job']);
    await user.click(heading('Job title'));
    expect(names()).toEqual(['Writer', 'Baker', 'No job']);
  });
});

describe('pages', () => {
  it('shows 50 rows to a page', async () => {
    const contacts = Array.from({ length: 101 }, (_, index) => contact(index + 1, `Person ${index + 1}`));
    const { user } = show(<Table rows={contacts} columns={CONTACT_COLUMNS} />);
    expect(names()).toHaveLength(50);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous' }).disabled).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(names()[0]).toBe('Person 51');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(names()).toEqual(['Person 101']);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next' }).disabled).toBe(true);
  });

  it('has no page buttons for 50 rows or fewer', () => {
    const contacts = Array.from({ length: 50 }, (_, index) => contact(index + 1, `Person ${index + 1}`));
    show(<Table rows={contacts} columns={CONTACT_COLUMNS} />);
    expect(names()).toHaveLength(50);
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
  });
});

it('tags late deals, and only open ones', () => {
  const deals = [
    deal(1, 'Late', { close_date: '2026-12-15' }),
    deal(2, 'Due today', { close_date: TODAY }),
    deal(3, 'Won', { close_date: '2026-12-01', stage: 'won' }),
  ];
  show(<Table rows={deals} columns={dealColumns(TODAY)} />);
  const tagged = screen.getAllByRole('row').filter((row) => within(row).queryByText('Late', { selector: 'span' }));
  expect(tagged).toHaveLength(1);
  expect(tagged[0]!.textContent).toContain('Dec 15, 2026');
});
