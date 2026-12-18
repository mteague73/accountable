import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { activity, fakeBackend, showDialog } from '../testing/app';
import { DeleteActivity, DeleteContact, DeleteDeal, DeleteOrganization } from './DeleteDialogs';

const VANTOR = { id: 1, name: 'Vantor Energy' };
const JOEL = { id: 5, name: 'Joel Vance' };
const ROUTERS = { id: 7, name: 'Depot routers' };

const FOR_GOOD = "This can't be undone.";
const DELETED = { status: 204, body: undefined };

const question = (name: string) => within(screen.getByRole('alertdialog', { name }));
const sentences = (name: string) =>
  question(name)
    .queryAllByRole('paragraph')
    .map((line) => line.textContent);

afterEach(() => vi.unstubAllGlobals());

/** Keeps the backend from answering until it's told to. */
function holdReplies() {
  const answer = fetch;
  const { promise, resolve } = Promise.withResolvers<void>();
  vi.stubGlobal('fetch', async (...request: Parameters<typeof fetch>) => {
    await promise;
    return answer(...request);
  });
  return resolve;
}

describe('deleting an organization', () => {
  const preview = (contacts: number, deals: { id: number; name: string }[] = []) => ({
    'GET /organizations/1/delete-preview': () => ({ body: { name: 'Vantor Energy', contacts, deals } }),
  });

  it.each([
    { contacts: 3, effect: 'Its 3 contacts will stay, with no organization.' },
    { contacts: 1, effect: 'Its 1 contact will stay, with no organization.' },
    { contacts: 0, effect: 'It has no contacts and no deals.' },
  ])('says what happens to its contacts when it has $contacts', async ({ contacts, effect }) => {
    fakeBackend(preview(contacts));
    await showDialog((close) => <DeleteOrganization record={VANTOR} close={close} />);
    await waitFor(() => expect(sentences('Delete Vantor Energy?')).toEqual([effect, FOR_GOOD]));
    expect(question('Delete Vantor Energy?').getByRole('button', { name: 'Delete organization' })).toBeTruthy();
  });

  it.each([
    {
      count: 'one deal',
      deals: [ROUTERS],
      advice: 'It still has a deal. Move it to another organization or delete it first.',
      links: [['Depot routers', '/deals/7']],
    },
    {
      count: 'two deals',
      deals: [ROUTERS, { id: 8, name: 'Night radios' }],
      advice: 'It still has 2 deals. Move them to another organization or delete them first.',
      links: [
        ['Depot routers', '/deals/7'],
        ['Night radios', '/deals/8'],
      ],
    },
  ])('is refused while it has $count, with links to what is in the way', async ({ deals, advice, links }) => {
    const sent = fakeBackend(preview(3, deals));
    const user = await showDialog((close) => <DeleteOrganization record={VANTOR} close={close} />);

    const refusal = within(await screen.findByRole('dialog', { name: "Vantor Energy can't be deleted yet" }));
    expect(refusal.getByText(advice)).toBeTruthy();
    expect(refusal.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual(links);
    expect(refusal.queryByRole('button', { name: /Delete/ })).toBeNull();

    await user.click(refusal.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toEqual([]);
  });

  it('shows why when it gained a deal after the question was asked', async () => {
    const problem = 'Vantor Energy still has deals. Move or delete them first.';
    fakeBackend({
      ...preview(0),
      'DELETE /organizations/1': () => ({ status: 409, body: { message: problem, deals: [ROUTERS] } }),
    });
    const onDeleted = vi.fn();
    const user = await showDialog((close) => (
      <DeleteOrganization record={VANTOR} close={close} onDeleted={onDeleted} />
    ));
    await waitFor(() => expect(sentences('Delete Vantor Energy?')).toContain(FOR_GOOD));
    await user.click(question('Delete Vantor Energy?').getByRole('button', { name: 'Delete organization' }));
    expect((await question('Delete Vantor Energy?').findByRole('alert')).textContent).toBe(problem);
    expect(onDeleted).not.toHaveBeenCalled();
  });
});

describe('deleting a contact', () => {
  it.each([
    {
      links: 'many of everything',
      preview: { deals: 2, activities_deleted: 3, activities_kept: 4 },
      effects: [
        '2 deals will stay, with no main contact.',
        '3 activities linked only to them will be deleted.',
        '4 activities also linked to a deal will stay on the deal.',
      ],
    },
    {
      links: 'one of everything',
      preview: { deals: 1, activities_deleted: 1, activities_kept: 1 },
      effects: [
        '1 deal will stay, with no main contact.',
        '1 activity linked only to them will be deleted.',
        '1 activity also linked to a deal will stay on the deal.',
      ],
    },
    {
      links: 'only activities of their own',
      preview: { deals: 0, activities_deleted: 2, activities_kept: 0 },
      effects: ['2 activities linked only to them will be deleted.'],
    },
    {
      links: 'nothing',
      preview: { deals: 0, activities_deleted: 0, activities_kept: 0 },
      effects: ['They have no deals and no activities.'],
    },
  ])('says what will happen when they have $links', async ({ preview, effects }) => {
    fakeBackend({ 'GET /contacts/5/delete-preview': () => ({ body: { name: 'Joel Vance', ...preview } }) });
    await showDialog((close) => <DeleteContact record={JOEL} close={close} />);
    await waitFor(() => expect(sentences('Delete Joel Vance?')).toEqual([...effects, FOR_GOOD]));
    expect(question('Delete Joel Vance?').getByRole('button', { name: 'Delete contact' })).toBeTruthy();
  });
});

describe('deleting a deal', () => {
  it.each([
    {
      links: 'a long history',
      preview: { stage_changes: 2, activities_deleted: 3, activities_kept: 4 },
      effects: [
        'Its 2 stage changes will be deleted.',
        '3 activities linked only to it will be deleted.',
        '4 activities also linked to a contact will stay on the contact.',
      ],
    },
    {
      links: 'one of everything',
      preview: { stage_changes: 1, activities_deleted: 1, activities_kept: 1 },
      effects: [
        'Its 1 stage change will be deleted.',
        '1 activity linked only to it will be deleted.',
        '1 activity also linked to a contact will stay on the contact.',
      ],
    },
    {
      links: 'only activities it shares',
      preview: { stage_changes: 0, activities_deleted: 0, activities_kept: 2 },
      effects: ['2 activities also linked to a contact will stay on the contact.'],
    },
    {
      links: 'no history',
      preview: { stage_changes: 0, activities_deleted: 0, activities_kept: 0 },
      effects: ['It has no history.'],
    },
  ])('says what will happen when it has $links', async ({ preview, effects }) => {
    fakeBackend({ 'GET /deals/7/delete-preview': () => ({ body: { name: 'Depot routers', ...preview } }) });
    await showDialog((close) => <DeleteDeal record={ROUTERS} close={close} />);
    await waitFor(() => expect(sentences('Delete Depot routers?')).toEqual([...effects, FOR_GOOD]));
    expect(question('Delete Depot routers?').getByRole('button', { name: 'Delete deal' })).toBeTruthy();
  });
});

describe('deleting an activity', () => {
  it('quotes it, and mentions its follow-up', async () => {
    fakeBackend({});
    const call = activity(21, 'Asked for a quote', { type: 'call', follow_up_date: '2026-12-20' });
    await showDialog((close) => <DeleteActivity activity={call} close={close} />);
    expect(sentences('Delete this call?')).toEqual([
      '"Asked for a quote"',
      'Its follow-up will be deleted too.',
      FOR_GOOD,
    ]);
  });

  it("doesn't mention a follow-up it doesn't have", async () => {
    fakeBackend({});
    const note = activity(22, 'Likes to meet on Fridays');
    await showDialog((close) => <DeleteActivity activity={note} close={close} />);
    expect(sentences('Delete this note?')).toEqual(['"Likes to meet on Fridays"', FOR_GOOD]);
  });
});

describe('answering the question', () => {
  const title = 'Delete Joel Vance?';
  const preview = {
    'GET /contacts/5/delete-preview': () => ({
      body: { name: 'Joel Vance', deals: 0, activities_deleted: 2, activities_kept: 0 },
    }),
  };
  const button = (name: string) => question(title).getByRole<HTMLButtonElement>('button', { name });
  const untilAnswerable = () => waitFor(() => expect(button('Delete contact').disabled).toBe(false));

  it('starts the keyboard on Cancel, so pressing Enter deletes nothing', async () => {
    const sent = fakeBackend(preview);
    const user = await showDialog((close) => <DeleteContact record={JOEL} close={close} />);
    await untilAnswerable();
    expect(document.activeElement).toBe(button('Cancel'));
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('alertdialog', { name: title })).toBeNull();
    expect(sent).toEqual([]);
  });

  it('deletes nothing when Esc is pressed', async () => {
    const sent = fakeBackend(preview);
    const user = await showDialog((close) => <DeleteContact record={JOEL} close={close} />);
    await untilAnswerable();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog', { name: title })).toBeNull();
    expect(sent).toEqual([]);
  });

  it("can't be answered with Delete until it has said what will happen", async () => {
    const sent = fakeBackend(preview);
    const answerNow = holdReplies();
    const user = await showDialog((close) => <DeleteContact record={JOEL} close={close} />);
    expect(sentences(title)).toEqual([]);
    expect(button('Delete contact').disabled).toBe(true);
    await user.click(button('Delete contact'));

    answerNow();
    await untilAnswerable();
    expect(sentences(title)).toEqual(['2 activities linked only to them will be deleted.', FOR_GOOD]);
    expect(sent).toEqual([]);
  });

  it("can't be answered with Delete when what will happen can't be worked out", async () => {
    fakeBackend({ 'GET /contacts/5/delete-preview': () => 'down' });
    await showDialog((close) => <DeleteContact record={JOEL} close={close} />);
    expect((await question(title).findByRole('alert')).textContent).toContain("Can't reach Accountable.");
    expect(button('Delete contact').disabled).toBe(true);
  });

  it('stays open with the problem when deleting fails, and can be tried again', async () => {
    let isRunning = false;
    const sent = fakeBackend({ ...preview, 'DELETE /contacts/5': () => (isRunning ? DELETED : 'down') });
    const onDeleted = vi.fn();
    const user = await showDialog((close) => <DeleteContact record={JOEL} close={close} onDeleted={onDeleted} />);
    await untilAnswerable();
    await user.click(button('Delete contact'));
    expect((await question(title).findByRole('alert')).textContent).toContain("Can't reach Accountable.");
    expect(onDeleted).not.toHaveBeenCalled();

    isRunning = true;
    await user.click(button('Delete contact'));
    expect(await screen.findByText('Deleted Joel Vance')).toBeTruthy();
    expect(screen.queryByRole('alertdialog', { name: title })).toBeNull();
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(sent.map(({ request }) => request)).toEqual(['DELETE /contacts/5', 'DELETE /contacts/5']);
  });
});
