import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contact, fakeBackend, showScreen } from '../testing/app';

// What a table shows is kept in the address, and read back from it.

/** Person 1 to Person 120, where every even one is a customer and their jobs go the other way, from 120 to 1. */
const PEOPLE = Array.from({ length: 120 }, (_, index) =>
  contact(index + 1, `Person ${index + 1}`, {
    job_title: `Job ${120 - index}`,
    status: index % 2 === 0 ? 'lead' : 'customer',
  }),
);

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('link')[0]!.textContent);
const searchBox = () => screen.getByRole<HTMLInputElement>('searchbox');
const chosenStatus = () => screen.getByRole('radio', { checked: true }).textContent;
const sorting = (name: string) => screen.getByRole('columnheader', { name }).getAttribute('aria-sort');
const button = (name: string) => screen.getByRole('button', { name });
const section = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('link', { name });

async function openTable(address: string) {
  const { user, router } = showScreen(address);
  await screen.findByRole('table');
  const { location } = router.state;
  expect(location.pathname + location.search).toBe(address);
  return {
    user,
    address: () => router.state.location.pathname + router.state.location.search,
    goBack: () => act(() => router.navigate(-1)),
  };
}

type User = Awaited<ReturnType<typeof openTable>>['user'];

beforeEach(() => {
  fakeBackend({
    'GET /contacts': () => ({ body: PEOPLE }),
    'GET /contacts/118': () => ({ body: { ...PEOPLE[117], deals: [], timeline: [] } }),
    'GET /organizations': () => ({ body: [] }),
  });
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => vi.unstubAllGlobals());

it('puts the search, filter, sorting and page in the address', async () => {
  const { user, address } = await openTable('/contacts');
  await user.type(searchBox(), 'person');
  expect(address()).toBe('/contacts?search=person');
  await user.click(screen.getByRole('radio', { name: /^Customer/ }));
  expect(address()).toBe('/contacts?search=person&status=customer');
  await user.click(button('Job title'));
  expect(address()).toBe('/contacts?search=person&status=customer&sort=job');
  await user.click(button('Job title'));
  expect(address()).toBe('/contacts?search=person&status=customer&sort=-job');
  await user.click(button('Next'));
  expect(address()).toBe('/contacts?search=person&status=customer&sort=-job&page=2');
});

it('brings back the same view from a bookmark', async () => {
  await openTable('/contacts?search=person&status=customer&sort=-name&page=2');
  expect(searchBox().value).toBe('person');
  expect(chosenStatus()).toBe('Customer 60');
  expect(sorting('Name')).toBe('descending');
  // The 60 customers are Person 120, 118 and so on, so the second page starts after the first 50, at Person 20.
  expect(names()).toEqual([20, 18, 16, 14, 12, 10, 8, 6, 4, 2].map((number) => `Person ${number}`));
});

it('goes back from a record to the same view', async () => {
  const before = '/contacts?search=11&status=customer&sort=-name';
  const { user, address, goBack } = await openTable(before);
  // The last five are found by their jobs: Person 10 has job 111, and Person 2 has job 119.
  const found = [118, 116, 114, 112, 110, 10, 8, 6, 4, 2].map((number) => `Person ${number}`);
  expect(names()).toEqual(found);

  await user.click(screen.getByRole('link', { name: 'Person 118' }));
  expect(await screen.findByRole('heading', { name: 'Person 118' })).toBeTruthy();
  await goBack();
  expect(address()).toBe(before);
  expect([searchBox().value, sorting('Name')]).toEqual(['11', 'descending']);
  expect(names()).toEqual(found);
});

it("doesn't step back through each letter typed", async () => {
  const { user, address, goBack } = await openTable('/contacts');
  await user.click(section('Organizations'));
  await screen.findByText(/^The companies you do business with/);
  await user.click(section('Contacts'));
  await user.type(searchBox(), 'person 7');
  expect(address()).toBe('/contacts?search=person+7');
  await goBack();
  expect(address()).toBe('/organizations');
});

it('empties the search box when the menu opens the whole table again', async () => {
  const { user, address } = await openTable('/contacts?search=person+7&status=lead');
  await user.click(section('Contacts'));
  await waitFor(() => expect(searchBox().value).toBe(''));
  expect(address()).toBe('/contacts');
  expect(chosenStatus()).toBe('All 120');
});

describe('changing anything but the page goes back to the first page', () => {
  it.each([
    ['searching', async (user: User) => user.type(searchBox(), 'p')],
    ['choosing a status', async (user: User) => user.click(screen.getByRole('radio', { name: /^Lead/ }))],
    ['sorting', async (user: User) => user.click(button('Status'))],
  ])('%s', async (_change, change) => {
    const { user } = await openTable('/contacts?page=2');
    expect(names()[0]).toBe('Person 51');
    await change(user);
    expect(names()[0]).toBe('Person 1');
  });
});

it('leaves the first page out of the address', async () => {
  const { user, address } = await openTable('/contacts?page=2');
  await user.click(button('Previous'));
  expect(address()).toBe('/contacts');
  expect(names()[0]).toBe('Person 1');
});

describe('nonsense in the address', () => {
  it.each([
    ['letters', 'abc', 'Person 1'],
    ['a page before the first', '-3', 'Person 1'],
    ['zero', '0', 'Person 1'],
    ['part of a page', '2.9', 'Person 51'],
    ['a page after the last', '99', 'Person 101'],
  ])('a page that is %s still shows a page', async (_what, page, first) => {
    await openTable(`/contacts?page=${page}`);
    expect(names()[0]).toBe(first);
  });

  it('a column that does not exist still shows the table', async () => {
    const { user } = await openTable('/contacts?sort=shoe-size');
    expect(names()).toHaveLength(50);
    await user.click(button('Job title'));
    expect(names()[0]).toBe('Person 120');
  });

  it('a status that does not exist finds nothing, and can be cleared', async () => {
    const { user } = showScreen('/contacts?status=friend');
    const message = (await screen.findByText('No contacts match your search.')).parentElement!;
    await user.click(within(message).getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('status').textContent).toBe('120 contacts');
  });
});
