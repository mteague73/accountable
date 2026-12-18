import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contact, deal, fakeBackend, organization, showScreen } from '../testing/app';

const VANTOR = organization(1, 'Vantor Energy', { deal_count: 1 });
const JOEL = contact(5, 'Joel Vance');
const ROUTERS = deal(7, 'Depot routers', { stage: 'proposal', close_date: '2027-02-10' });
const LOST = { ...ROUTERS, stage: 'lost' as const, probability: 0, close_date: '2026-12-16' };

let people = [JOEL];

const button = (name: string) => screen.getByRole('button', { name });
const form = () => within(screen.getByRole('dialog'));
const nameField = () => form().getByRole<HTMLInputElement>('textbox', { name: /^Name/ });
const question = () => within(screen.getByRole('alertdialog', { name: 'Discard your changes?' }));
const section = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('link', { name });

/** Opens the contacts from the organizations, so there's a page to go back to, then the form to add one. */
async function openFormOnSecondPage() {
  const { user, router } = showScreen('/organizations');
  await screen.findByRole('table', { name: 'Organizations' });
  await user.click(section('Contacts'));
  await screen.findByRole('table', { name: 'Contacts' });
  await user.click(button('Add contact'));
  return { user, router, goBack: () => act(() => router.navigate(-1)) };
}

/** Whether the browser would ask before refreshing or closing the page. */
function asksBeforeRefreshing() {
  const leaving = new Event('beforeunload', { cancelable: true });
  fireEvent(window, leaving);
  return leaving.defaultPrevented;
}

beforeEach(() => {
  people = [JOEL];
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T18:30:20Z') });
  vi.stubGlobal('scrollTo', () => {});
  fakeBackend({
    'GET /organizations': () => ({ body: [VANTOR] }),
    'GET /organizations/1/delete-preview': () => ({
      body: { name: 'Vantor Energy', contacts: 0, deals: [{ id: 7, name: 'Depot routers' }] },
    }),
    'GET /contacts': () => ({ body: people }),
    'GET /contacts/5/delete-preview': () => ({
      body: { name: 'Joel Vance', deals: 0, activities_deleted: 0, activities_kept: 0 },
    }),
    'DELETE /contacts/5': () => {
      people = [contact(6, 'Iris Vale')];
      return { body: null };
    },
    'GET /deals': () => ({ body: [ROUTERS] }),
    'GET /deals/7': () => ({ body: { ...ROUTERS, timeline: [] } }),
    'PATCH /deals/7': () => ({ body: LOST }),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('an open dialog', () => {
  it('closes when a link in it is followed, and stays closed after going back', async () => {
    const { user, router } = showScreen('/organizations');
    await user.click(await screen.findByRole('button', { name: 'Delete Vantor Energy' }));
    const refusal = await screen.findByRole('dialog', { name: "Vantor Energy can't be deleted yet" });
    await user.click(within(refusal).getByRole('link', { name: 'Depot routers' }));
    expect(await screen.findByRole('heading', { name: 'Depot routers' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();

    await act(() => router.navigate(-1));
    expect(await screen.findByRole('table', { name: 'Organizations' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes when Back only goes to another search of the same table', async () => {
    const { user, router } = showScreen('/contacts?search=joel');
    await screen.findByRole('table');
    await user.click(section('Contacts'));
    await user.click(button('Add contact'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await act(() => router.navigate(-1));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('joel');
  });

  it('stays open when a search typed just before it reaches the address', async () => {
    const { user, router } = showScreen('/contacts');
    await screen.findByRole('table');
    await user.click(button('Add contact'));
    await act(() => router.navigate('/contacts?search=joel', { replace: true }));
    expect(screen.getByRole('dialog', { name: 'Add contact' })).toBeTruthy();
  });
});

describe('the keyboard, after a dialog closes', () => {
  it('returns to what opened it', async () => {
    const { user } = showScreen('/contacts');
    await user.click(await screen.findByRole('button', { name: 'Edit Joel Vance' }));
    expect(document.activeElement).toBe(nameField());
    await user.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(button('Edit Joel Vance')));
  });

  it('goes to the page if what opened it was deleted', async () => {
    const { user } = showScreen('/contacts');
    await user.click(await screen.findByRole('button', { name: 'Delete Joel Vance' }));
    await screen.findByText("This can't be undone.");
    await user.click(button('Delete contact'));
    await screen.findByRole('link', { name: 'Iris Vale' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')));
  });
});

describe('a form with something typed in it', () => {
  it('asks before going back, and stays if the answer is to keep editing', async () => {
    const { user, router, goBack } = await openFormOnSecondPage();
    await user.type(nameField(), 'Iris Vale');
    await goBack();
    await user.click(question().getByRole('button', { name: 'Keep editing' }));
    expect(nameField().value).toBe('Iris Vale');
    expect(router.state.location.pathname).toBe('/contacts');

    await goBack();
    await user.click(question().getByRole('button', { name: 'Discard changes' }));
    expect(await screen.findByRole('table', { name: 'Organizations' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks before the page is refreshed, until it is closed', async () => {
    const { user } = await openFormOnSecondPage();
    expect(asksBeforeRefreshing()).toBe(false);
    await user.type(nameField(), 'Iris Vale');
    expect(asksBeforeRefreshing()).toBe(true);
    await user.click(form().getByRole('button', { name: 'Cancel' }));
    await user.click(question().getByRole('button', { name: 'Discard changes' }));
    expect(asksBeforeRefreshing()).toBe(false);
  });

  it("asks before a message's button opens another form", async () => {
    const { user } = showScreen('/deals/7');
    await screen.findByRole('heading', { name: 'Depot routers' });
    await user.click(screen.getByRole('radio', { name: 'Lost' }));
    const edit = within(await screen.findByRole('region')).getByRole('button', { name: 'Edit' });
    await user.click(screen.getAllByRole('button', { name: 'Log activity' })[0]!);
    const description = () => form().getByRole<HTMLInputElement>('textbox', { name: /^Description/ });
    await user.type(description(), 'Talked it through');

    await user.click(edit);
    await screen.findByRole('alertdialog', { name: 'Discard your changes?' });
    expect(screen.queryByRole('dialog', { name: 'Edit Depot routers' })).toBeNull();
    await user.click(question().getByRole('button', { name: 'Discard changes' }));
    expect(await screen.findByRole('dialog', { name: 'Edit Depot routers' })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Log activity' })).toBeNull();
  });
});
