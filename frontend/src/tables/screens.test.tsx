import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Contact } from '../api/types';
import { contact, deal, fakeBackend, organization, showScreen } from '../testing/app';

const VANTOR = organization(1, 'Vantor Energy', {
  website: 'vantor.example',
  industry: 'Energy',
  contact_count: 1200,
  deal_count: 3,
  open_pipeline: 13300,
});
const TAMARACK = organization(2, 'Tamarack Foods');

const JOEL = contact(5, 'Joel Vance', { job_title: 'Plant Manager', organization: TAMARACK });
const IRIS = contact(6, 'Iris Vale');
const ABIGAIL = contact(4, 'Abigail Thorne', {
  email: 'abigail@vantor.example',
  phone: '(918) 555-0142',
  job_title: 'Buyer',
  status: 'customer',
  organization: VANTOR,
});

// Today is Dec 16, 2026, so only the first one is late: the second is closed and the third is still to come.
const DEPOT = deal(7, 'Depot routers', {
  contact: ABIGAIL,
  stage: 'proposal',
  value: 12500,
  probability: 50,
  close_date: '2026-12-14',
});
const RADIOS = deal(8, 'Night radios', { stage: 'won', value: 4000, probability: 100, close_date: '2026-12-09' });
const LIGHTING = deal(9, 'Yard lighting', { value: 800, close_date: '2027-02-10' });

const lists = {
  'GET /organizations': () => ({ body: [VANTOR, TAMARACK] }),
  'GET /contacts': () => ({ body: [JOEL, IRIS, ABIGAIL] }),
  'GET /deals': () => ({ body: [DEPOT, RADIOS, LIGHTING] }),
};
const noRecords = {
  'GET /organizations': () => ({ body: [] }),
  'GET /contacts': () => ({ body: [] }),
  'GET /deals': () => ({ body: [] }),
};

const tableRows = () => screen.getAllByRole('row').slice(1);
/** What each row says, without its Edit and Delete buttons. */
const cells = () =>
  tableRows().map((row) =>
    within(row)
      .getAllByRole('cell')
      .slice(0, -1)
      .map((cell) => cell.textContent),
  );
const names = () => cells().map(([name]) => name);
const count = () => screen.getByRole('status').textContent;
const searchBox = () => screen.getByRole<HTMLInputElement>('searchbox');
const button = (name: string) => screen.getByRole('button', { name });
const opens = (name: string) => screen.getByRole('link', { name }).getAttribute('href');
const filters = () => screen.getAllByRole('radio').map((choice) => choice.textContent);

async function openTable(address: string) {
  const opened = showScreen(address);
  await screen.findByRole('table');
  return opened;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T18:30:20Z') });
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('what each table shows', () => {
  it('shows organizations by name, with their numbers and open pipeline', async () => {
    fakeBackend(lists);
    await openTable('/organizations');
    expect(cells()).toEqual([
      ['Tamarack Foods', '', '', '0', '0', '$0'],
      ['Vantor Energy', 'Energy', 'vantor.example', '1,200', '3', '$13,300'],
    ]);
    expect([opens('Vantor Energy'), opens('vantor.example')]).toEqual(['/organizations/1', 'https://vantor.example']);
    expect(document.title).toBe('Organizations · Accountable');
  });

  it('shows contacts by name, and leaves blank what is not known', async () => {
    fakeBackend(lists);
    await openTable('/contacts');
    expect(cells()).toEqual([
      ['Abigail Thorne', 'Buyer', 'Vantor Energy', 'abigail@vantor.example', '(918) 555-0142', 'Customer'],
      ['Iris Vale', '', '', '', '', 'Lead'],
      ['Joel Vance', 'Plant Manager', 'Tamarack Foods', '', '', 'Lead'],
    ]);
    expect(['Abigail Thorne', 'Vantor Energy', 'abigail@vantor.example'].map(opens)).toEqual([
      '/contacts/4',
      '/organizations/1',
      'mailto:abigail@vantor.example',
    ]);
  });

  it('shows deals with the latest close date first, and tags the late one', async () => {
    fakeBackend(lists);
    await openTable('/deals');
    expect(cells()).toEqual([
      ['Yard lighting', 'Vantor Energy', '', 'New', '$800', '10%', 'Feb 10, 2027'],
      ['Depot routers', 'Vantor Energy', 'Abigail Thorne', 'Proposal', '$12,500', '50%', 'Dec 14, 2026Late'],
      ['Night radios', 'Vantor Energy', '', 'Won', '$4,000', '100%', 'Dec 9, 2026'],
    ]);
    expect([opens('Depot routers'), opens('Abigail Thorne')]).toEqual(['/deals/7', '/contacts/4']);
  });

  it('tags a deal that becomes late while the table is open', async () => {
    fakeBackend({ ...lists, 'GET /deals': () => ({ body: [{ ...LIGHTING, close_date: '2026-12-16' }] }) });
    await openTable('/deals');
    expect(cells()[0]).toContain('Dec 16, 2026');

    vi.setSystemTime(new Date('2026-12-17T18:30:20Z'));
    fireEvent.focus(window);
    expect(cells()[0]).toContain('Dec 16, 2026Late');
  });
});

describe('sorting by a number', () => {
  // As text, 1,200 would come before 90, and 100% before 50%.
  it.each([
    ['/organizations', 'Contacts', ['Tamarack Foods', 'Quillon Software', 'Vantor Energy']],
    ['/organizations', 'Deals', ['Tamarack Foods', 'Vantor Energy', 'Quillon Software']],
    ['/organizations', 'Open pipeline', ['Tamarack Foods', 'Quillon Software', 'Vantor Energy']],
    ['/deals', 'Probability', ['Yard lighting', 'Depot routers', 'Night radios']],
  ])('%s by %s goes from the smallest to the largest', async (address, heading, sorted) => {
    const quillon = organization(3, 'Quillon Software', { contact_count: 90, deal_count: 12, open_pipeline: 9000 });
    fakeBackend({ ...lists, 'GET /organizations': () => ({ body: [VANTOR, quillon, TAMARACK] }) });
    const { user } = await openTable(address);
    await user.click(button(heading));
    expect(names()).toEqual(sorted);
  });
});

describe('searching', () => {
  it.each([
    ['$12,500', ['Depot routers']],
    ['Dec 14', ['Depot routers']],
    ['late', ['Depot routers']],
    ['dec 2026', ['Depot routers', 'Night radios']],
    ['RADIOS vantor', ['Night radios']],
  ])('finds deals by "%s", as it is shown in the table', async (typed, found) => {
    fakeBackend(lists);
    const { user } = await openTable('/deals');
    await user.type(searchBox(), typed);
    expect(names()).toEqual(found);
    expect(count()).toBe(`${found.length} of 3 deals`);
  });

  it('needs every word to match', async () => {
    fakeBackend(lists);
    const { user } = await openTable('/deals');
    await user.type(searchBox(), 'radios proposal');
    expect(screen.getByText('No deals match your search.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(count()).toBe('0 of 3 deals');
  });

  it('can be cleared from the box', async () => {
    fakeBackend(lists);
    const { user } = await openTable('/contacts');
    await user.type(searchBox(), 'joel');
    expect(names()).toEqual(['Joel Vance']);
    await user.click(button('Clear search'));
    expect(searchBox().value).toBe('');
    expect(names()).toEqual(['Abigail Thorne', 'Iris Vale', 'Joel Vance']);
  });

  it('counts in words, with commas', async () => {
    const people = Array.from({ length: 1200 }, (_, index) => contact(index + 1, `Person ${index + 1}`));
    fakeBackend({ ...lists, 'GET /contacts': () => ({ body: people }) });
    const { user } = await openTable('/contacts');
    expect(count()).toBe('1,200 contacts');
    await user.type(searchBox(), '1200');
    expect(count()).toBe('1 of 1,200 contacts');
  });

  it('counts a single record as one', async () => {
    fakeBackend({ ...lists, 'GET /contacts': () => ({ body: [IRIS] }) });
    await openTable('/contacts');
    expect(count()).toBe('1 contact');
  });
});

describe('the status filter', () => {
  it('shows only one status, and then all of them again', async () => {
    fakeBackend(lists);
    const { user } = await openTable('/contacts');
    expect(filters()).toEqual(['All 3', 'Lead 2', 'Qualified 0', 'Customer 1']);

    await user.click(screen.getByRole('radio', { name: 'Lead 2' }));
    expect(names()).toEqual(['Iris Vale', 'Joel Vance']);
    expect(count()).toBe('2 of 3 contacts');

    await user.click(screen.getByRole('radio', { name: 'All 3' }));
    expect(count()).toBe('3 contacts');
  });

  it('counts only the contacts the search finds, whichever status is chosen', async () => {
    fakeBackend(lists);
    const { user } = await openTable('/contacts');
    await user.click(screen.getByRole('radio', { name: 'Customer 1' }));
    await user.type(searchBox(), 'joel');
    expect(filters()).toEqual(['All 1', 'Lead 1', 'Qualified 0', 'Customer 0']);
  });

  it('is cleared along with a search that finds nothing', async () => {
    fakeBackend(lists);
    const { user } = await openTable('/contacts');
    await user.click(screen.getByRole('radio', { name: 'Customer 1' }));
    await user.type(searchBox(), 'joel');
    const message = screen.getByText('No contacts match your search.').parentElement!;
    await user.click(within(message).getByRole('button', { name: 'Clear search' }));

    expect(searchBox().value).toBe('');
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'All 3' }).getAttribute('aria-checked')).toBe('true');
    expect(names()).toEqual(['Abigail Thorne', 'Iris Vale', 'Joel Vance']);
  });
});

describe('a table with nothing in it yet', () => {
  it.each([
    ['/organizations', 'The companies you do business with go here', 'Add organization'],
    ['/contacts', 'The people you deal with go here', 'Add contact'],
    ['/deals', 'Your potential sales go here', 'Add deal'],
  ])('%s says what belongs there and offers to add one', async (address, whatBelongs, add) => {
    fakeBackend(noRecords);
    const { user } = showScreen(address);
    const message = (await screen.findByText(new RegExp(`^${whatBelongs}`))).parentElement!;
    expect(screen.queryByRole('searchbox')).toBeNull();
    await user.click(within(message).getByRole('button', { name: add }));
    expect(screen.getByRole('dialog', { name: add })).toBeTruthy();
  });
});

describe('adding, editing and deleting', () => {
  it.each([
    ['/organizations', 'organization', 'Tamarack Foods', { contacts: 0, deals: [] }],
    ['/contacts', 'contact', 'Joel Vance', { deals: 0, activities_deleted: 0, activities_kept: 0 }],
    ['/deals', 'deal', 'Night radios', { stage_changes: 0, activities_deleted: 0, activities_kept: 0 }],
  ])('%s opens a blank form, and the form and question of one row', async (address, one, name, preview) => {
    const answer = () => ({ body: { name, ...preview } });
    fakeBackend({
      ...lists,
      'GET /organizations/2/delete-preview': answer,
      'GET /contacts/5/delete-preview': answer,
      'GET /deals/8/delete-preview': answer,
    });
    const { user } = await openTable(address);
    const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: /^Name/ }).value;
    const cancel = () => user.click(button('Cancel'));

    await user.click(button(`Add ${one}`));
    expect(screen.getByRole('dialog', { name: `Add ${one}` })).toBeTruthy();
    expect(nameField()).toBe('');
    await cancel();

    await user.click(button(`Edit ${name}`));
    expect(screen.getByRole('dialog', { name: `Edit ${name}` })).toBeTruthy();
    expect(nameField()).toBe(name);
    await cancel();

    await user.click(button(`Delete ${name}`));
    expect(screen.getByRole('alertdialog', { name: `Delete ${name}?` })).toBeTruthy();
    expect(await screen.findByText("This can't be undone.")).toBeTruthy();
    expect(button(`Delete ${one}`)).toBeTruthy();
  });

  it('keeps the table up to date, and confirms each change', async () => {
    let people: Contact[] = [JOEL];
    const sent = fakeBackend({
      ...lists,
      'GET /contacts': () => ({ body: people }),
      'POST /contacts': () => {
        people = [JOEL, IRIS];
        return { body: IRIS };
      },
      'PATCH /contacts/6': () => {
        const changed = { ...IRIS, job_title: 'Buyer' };
        people = [JOEL, changed];
        return { body: changed };
      },
      'GET /contacts/6/delete-preview': () => ({
        body: { name: 'Iris Vale', deals: 0, activities_deleted: 0, activities_kept: 0 },
      }),
      'DELETE /contacts/6': () => {
        people = [JOEL];
        return { body: null };
      },
    });
    const { user } = await openTable('/contacts');

    await user.click(button('Add contact'));
    await user.type(screen.getByRole('textbox', { name: /^Name/ }), 'Iris Vale');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add contact' }));
    const added = await screen.findByText(/^Added/);
    expect(within(added).getByRole('link', { name: 'Iris Vale' }).getAttribute('href')).toBe('/contacts/6');
    await waitFor(() => expect(names()).toEqual(['Iris Vale', 'Joel Vance']));

    await user.click(button('Edit Iris Vale'));
    await user.type(screen.getByRole('textbox', { name: 'Job title' }), 'Buyer');
    await user.click(button('Save changes'));
    await waitFor(() => expect(cells()[0]).toEqual(['Iris Vale', 'Buyer', '', '', '', 'Lead']));

    await user.click(button('Delete Iris Vale'));
    await screen.findByText('They have no deals and no activities.');
    await user.click(button('Delete contact'));
    expect(await screen.findByText('Deleted Iris Vale')).toBeTruthy();
    await waitFor(() => expect(names()).toEqual(['Joel Vance']));
    expect(sent.map(({ request }) => request)).toEqual(['POST /contacts', 'PATCH /contacts/6', 'DELETE /contacts/6']);
  });
});
