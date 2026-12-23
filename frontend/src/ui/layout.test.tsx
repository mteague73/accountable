import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contact, fakeBackend, showScreen } from '../testing/app';

const JOEL = contact(5, 'Joel Vance');

const replies = {
  'GET /contacts': () => ({ body: [JOEL] }),
  'GET /contacts/5': () => ({ body: { ...JOEL, deals: [], timeline: [] } }),
  'GET /contacts/99': () => ({ status: 404, body: { message: 'This contact no longer exists.' } }),
  'GET /organizations': () => ({ body: [] }),
  'GET /deals': () => ({ body: [] }),
  'GET /dashboard': () => 'down' as const,
};

const menu = () => within(screen.getByRole('navigation', { name: 'Sections' }));
const page = () => screen.getByRole('main');

beforeEach(() => {
  vi.stubGlobal('scrollTo', () => {});
  fakeBackend(replies);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the menu', () => {
  it('links to the five sections', () => {
    showScreen('/contacts');
    const links = menu().getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Dashboard', '/'],
      ['Organizations', '/organizations'],
      ['Contacts', '/contacts'],
      ['Deals', '/deals'],
      ['Pipeline', '/pipeline'],
    ]);
  });

  it.each([
    ['/', ['Dashboard']],
    ['/contacts?search=joel', ['Contacts']],
    ['/contacts/5', ['Contacts']],
    ['/pipeline', ['Pipeline']],
    ['/nowhere', []],
  ])('at %s marks %j', (address, marked) => {
    showScreen(address);
    const current = menu().queryAllByRole('link', { current: 'page' });
    expect(current.map((link) => link.textContent)).toEqual(marked);
  });
});

describe('the light and dark mode button', () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.mode;
  });

  it('names the mode it switches to, and keeps the keyboard', async () => {
    const { user } = showScreen('/contacts');
    const button = screen.getByRole('button', { name: 'Switch to dark mode' });
    expect(button.textContent).toBe('Dark mode');

    await user.click(button);
    expect(document.documentElement.dataset.mode).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBe(button);
    expect(button.textContent).toBe('Light mode');
    expect(document.activeElement).toBe(button);
  });

  it('offers light mode when the page opened in dark mode', () => {
    document.documentElement.dataset.mode = 'dark';
    showScreen('/contacts');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeTruthy();
  });

  it('comes after the five sections, and is not one of them', async () => {
    const { user } = showScreen('/contacts');
    expect(menu().queryByRole('button')).toBeNull();
    menu().getByRole('link', { name: 'Pipeline' }).focus();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Switch to dark mode' }));
  });
});

describe('the keyboard', () => {
  it('goes to the new page after following a link that has gone', async () => {
    const { user } = showScreen('/contacts');
    await user.click(await screen.findByRole('link', { name: 'Joel Vance' }));
    expect(await screen.findByRole('heading', { name: 'Joel Vance' })).toBeTruthy();
    expect(document.activeElement).toBe(page());
  });

  it('stays on the menu after following a link there', async () => {
    const { user } = showScreen('/contacts');
    const deals = menu().getByRole('link', { name: 'Deals' });
    await user.click(deals);
    expect(await screen.findByRole('heading', { name: 'Deals' })).toBeTruthy();
    expect(document.activeElement).toBe(deals);
  });

  it('is left alone when the app opens', async () => {
    showScreen('/contacts');
    await screen.findByRole('table');
    expect(document.activeElement).toBe(document.body);
  });
});

describe('a page that is not there', () => {
  it('says so at an address with nothing at it, with a link to the dashboard', () => {
    showScreen('/nowhere');
    expect(within(page()).getByRole('heading', { name: "There's nothing at this address" })).toBeTruthy();
    expect(within(page()).getByRole('link', { name: 'Go to the dashboard' }).getAttribute('href')).toBe('/');
    expect(document.title).toBe("There's nothing at this address · Accountable");
  });

  it('says so for a record that no longer exists, with a link back to its table', async () => {
    const { user } = showScreen('/contacts/99');
    expect(await screen.findByRole('heading', { name: 'This contact no longer exists' })).toBeTruthy();
    await user.click(within(page()).getByRole('link', { name: 'Go to contacts' }));
    expect(await screen.findByRole('table', { name: 'Contacts' })).toBeTruthy();
  });
});

describe('a screen that breaks', () => {
  beforeEach(() => {
    // React and React Router both report the error, which is the point of the test.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeBackend({ ...replies, 'GET /dashboard': () => ({ body: {} }) });
  });

  it('says so, and the menu still works', async () => {
    const { user } = showScreen('/');
    expect(await screen.findByRole('heading', { name: 'This screen stopped working' })).toBeTruthy();
    await user.click(menu().getByRole('link', { name: 'Contacts' }));
    expect(await screen.findByRole('table', { name: 'Contacts' })).toBeTruthy();
    expect(screen.queryByText('This screen stopped working')).toBeNull();
  });

  it('offers to refresh the page', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    const { user } = showScreen('/');
    await user.click(await screen.findByRole('button', { name: 'Refresh the page' }));
    expect(reload).toHaveBeenCalledOnce();
  });
});
