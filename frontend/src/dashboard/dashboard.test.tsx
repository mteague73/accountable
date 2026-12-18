import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dashboard } from '../api/types';
import { activity, fakeBackend, showScreen, stageChange } from '../testing/app';

const JOEL = { id: 5, name: 'Joel Vance' };
const ROUTERS = { id: 7, name: 'Depot routers' };
const CALL = activity(3, 'Call about the depot', { contact: JOEL, deal: ROUTERS, follow_up_date: '2026-12-14' });
const QUOTE = activity(4, 'Send the new quote', { deal: ROUTERS, follow_up_date: '2026-12-16' });
const VISIT = activity(6, 'Plan a site visit', { contact: JOEL, follow_up_date: '2026-12-23' });

const NOTHING_OPEN = { count: 0, value: 0, expected: 0 };

/** A dashboard with deals but no activities. The charts have their own tests, so there's little in them. */
const dashboard = (changes: Partial<Dashboard> = {}): Dashboard => ({
  today: '2026-12-16',
  late_deals: 0,
  months: [
    { month: '2026-10', revenue: 0, count: 0 },
    { month: '2026-11', revenue: 92000, count: 3 },
    { month: '2026-12', revenue: 61000, count: 1 },
  ],
  open: { count: 17, value: 560200, expected: 263575 },
  stages: [{ stage: 'new', count: 17, value: 560200, expected: 263575 }],
  funnel: [{ stage: 'new', value: 713200, percent: 100 }],
  follow_ups: { overdue: [], upcoming: [] },
  recent: [],
  ...changes,
});

const NOTHING = dashboard({
  months: ['2026-10', '2026-11', '2026-12'].map((month) => ({ month, revenue: 0, count: 0 })),
  open: NOTHING_OPEN,
  stages: [{ stage: 'new', ...NOTHING_OPEN }],
  funnel: [{ stage: 'new', value: 0, percent: 0 }],
});

const CANT_REACH = "Can't reach Accountable. Check it's still running, then try again.";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T18:30:20Z') });
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  // Messages outlive the screen that shows them, so the next test would start with them.
  for (const button of screen.queryAllByRole('button', { name: 'Close' })) fireEvent.click(button);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function showDashboard(changes: Partial<Dashboard> = {}) {
  fakeBackend({ 'GET /dashboard': () => ({ body: dashboard(changes) }) });
  const shown = showScreen('/');
  await screen.findByRole('heading', { level: 1 });
  return shown;
}

const summaryLine = () => screen.getByRole('heading', { level: 1 }).textContent;
const list = (name: string) => screen.getByRole('group', { name });
const items = (name: string) => within(list(name)).queryAllByRole('listitem');
const address = (item: HTMLElement, link: string) =>
  within(item).getByRole('link', { name: link }).getAttribute('href');

/** A figure with the note under it. */
const figure = (name: string) =>
  screen.getAllByRole('term').find((term) => term.textContent === name)!.nextElementSibling!.textContent;

describe('the dashboard', () => {
  it('starts with the day, the date and what needs attention', async () => {
    await showDashboard({ late_deals: 3, follow_ups: { overdue: [CALL], upcoming: [QUOTE, VISIT] } });
    expect(summaryLine()).toBe('Wednesday, Dec 16, 2026. 1 follow-up is overdue and 3 deals are running late.');
    expect(document.title).toBe('Dashboard · Accountable');
  });

  it("shows this month's wins with last month's under them, and the open pipeline", async () => {
    await showDashboard();
    expect(figure('Revenue won this month')).toBe('$61,000Last month $92,000');
    expect(figure('Deals won this month')).toBe('1Last month 3');
    expect(figure('Open pipeline')).toBe('$560,20017 open deals');
    expect(figure('Expected revenue')).toBe('$263,575Value times probability');
  });

  it('says what will show here when nothing has been added, and offers to add a deal', async () => {
    fakeBackend({
      'GET /dashboard': () => ({ body: NOTHING }),
      'GET /organizations': () => ({ body: [] }),
      'GET /contacts': () => ({ body: [] }),
    });
    const { user } = showScreen('/');
    expect(await screen.findByText(/show here once you add deals and log activities\.$/)).toBeTruthy();
    expect(summaryLine()).toBe('Wednesday, Dec 16, 2026.');
    expect(screen.queryByRole('table')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(within(screen.getByRole('dialog')).getByRole('textbox', { name: /Value/ })).toBeTruthy();
  });

  it('shows everything as soon as there is one activity', async () => {
    await showDashboard({ ...NOTHING, recent: [activity(8, 'Met at the trade fair', { contact: JOEL })] });
    expect(summaryLine()).toContain('No follow-ups are overdue and no deals are running late.');
    expect(figure('Open pipeline')).toBe('$00 open deals');
    expect(items('Recent activity')).toHaveLength(1);
  });

  it('says when it fails to load, and Try again loads it', async () => {
    let isRunning = false;
    fakeBackend({ 'GET /dashboard': () => (isRunning ? { body: dashboard() } : 'down') });
    const { user } = showScreen('/');
    const problem = await screen.findByRole('alert');
    expect(problem.textContent).toContain(CANT_REACH);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();

    isRunning = true;
    await user.click(within(problem).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('$560,200', { selector: 'dd *' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('loads the figures again when a new day starts', async () => {
    let body = dashboard();
    fakeBackend({ 'GET /dashboard': () => ({ body }) });
    showScreen('/');
    await screen.findByText(/^Wednesday, Dec 16, 2026\. No follow-ups are overdue/);

    // The computer was asleep overnight, and the follow-up for the 16th became overdue.
    body = dashboard({ today: '2026-12-17', follow_ups: { overdue: [QUOTE], upcoming: [] } });
    vi.setSystemTime(new Date('2026-12-17T16:00:00Z'));
    act(() => void window.dispatchEvent(new Event('focus')));
    expect(await screen.findByText('Thursday, Dec 17, 2026. 1 follow-up is overdue.')).toBeTruthy();
  });
});

describe('follow-ups', () => {
  it('lists the overdue ones first, then the next 7 days, with the number in each group', async () => {
    await showDashboard({ follow_ups: { overdue: [CALL], upcoming: [QUOTE, VISIT] } });
    const headings = within(list('Follow-ups')).getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['Overdue1', 'Next 7 days 2']);
    expect(items('Follow-ups').map((item) => item.textContent)).toEqual([
      'Call about the depotDoneJoel VanceDepot routersDec 14, 2026',
      'Send the new quoteDoneDepot routersDec 16, 2026',
      'Plan a site visitDoneJoel VanceDec 23, 2026',
    ]);
  });

  it('links to the contact and the deal', async () => {
    await showDashboard({ follow_ups: { overdue: [CALL], upcoming: [] } });
    const [item] = items('Follow-ups');
    expect(address(item!, 'Joel Vance')).toBe('/contacts/5');
    expect(address(item!, 'Depot routers')).toBe('/deals/7');
  });

  it('leaves out the heading of a group with nothing in it', async () => {
    await showDashboard({ follow_ups: { overdue: [], upcoming: [QUOTE] } });
    const headings = within(list('Follow-ups')).getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['Next 7 days 1']);
  });

  it('says how to add one when there are none', async () => {
    await showDashboard();
    expect(list('Follow-ups').textContent).toBe(
      'Nothing to follow up in the next 7 days. Add a follow-up date when you log an activity, and it shows here.',
    );
  });
});

describe('marking a follow-up done', () => {
  let isRunning: boolean;

  beforeEach(() => {
    isRunning = true;
  });

  /** Keeps whether the call is done, so it goes from the next dashboard that's loaded, and comes back. */
  async function showFollowUps() {
    let isDone = false;
    const sent = fakeBackend({
      'GET /dashboard': () => ({
        body: dashboard({ follow_ups: { overdue: isDone ? [] : [CALL], upcoming: [QUOTE] } }),
      }),
      'GET /contacts': () => ({ body: [] }),
      'PATCH /activities/3': (body) => {
        if (!isRunning) return 'down';
        isDone = (body as { follow_up_done: boolean }).follow_up_done;
        return { body: { ...CALL, follow_up_done: isDone } };
      },
    });
    const { user } = showScreen('/');
    await screen.findByRole('button', { name: 'Done: Call about the depot' });
    return { user, sent };
  }

  const done = () => screen.queryByRole('button', { name: 'Done: Call about the depot' });
  const message = async (text: string) => {
    const shown = await screen.findByRole('alertdialog');
    expect(within(shown).getByText(text)).toBeTruthy();
    return within(shown);
  };

  it('removes it from the list, and Undo brings it back', async () => {
    const { user, sent } = await showFollowUps();
    await user.click(done()!);
    const { getByRole } = await message('Marked done: Call about the depot');
    await waitFor(() => expect(done()).toBeNull());
    expect(summaryLine()).toContain('No follow-ups are overdue');
    expect(screen.getByRole('button', { name: 'Done: Send the new quote' })).toBeTruthy();

    await user.click(getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(done()).toBeTruthy());
    expect(summaryLine()).toContain('1 follow-up is overdue.');
    expect(sent).toEqual([
      { request: 'PATCH /activities/3', body: { follow_up_done: true } },
      { request: 'PATCH /activities/3', body: { follow_up_done: false } },
    ]);
    // Undoing needs no message of its own.
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });

  it('keeps the keyboard in the list when its button goes', async () => {
    const { user } = await showFollowUps();
    act(() => done()!.focus());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(done()).toBeNull());
    expect(document.activeElement).toBe(list('Follow-ups'));
  });

  it("stays in the list when it can't be saved, and can be marked again", async () => {
    isRunning = false;
    const { user } = await showFollowUps();
    await user.click(done()!);
    const problem = await message(CANT_REACH);
    expect(problem.queryByRole('button', { name: 'Undo' })).toBeNull();
    expect(done()).toBeTruthy();

    isRunning = true;
    await user.click(done()!);
    await waitFor(() => expect(done()).toBeNull());
    expect(screen.getByText('Marked done: Call about the depot')).toBeTruthy();
  });

  it('can be undone from another screen, which says so if that fails', async () => {
    const { user, sent } = await showFollowUps();
    await user.click(done()!);
    const { getByRole } = await message('Marked done: Call about the depot');
    await user.click(screen.getByRole('link', { name: 'Contacts' }));
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Follow-ups' })).toBeNull());

    isRunning = false;
    await user.click(getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText(CANT_REACH)).toBeTruthy();
    expect(sent.at(-1)).toEqual({ request: 'PATCH /activities/3', body: { follow_up_done: false } });
  });
});

describe('recent activity', () => {
  it('shows what happened, its kind, its links and the local time', async () => {
    await showDashboard({
      recent: [
        stageChange(2, { from_stage: 'proposal', to_stage: 'negotiation', deal: ROUTERS }),
        activity(9, 'Asked for a discount', {
          type: 'email',
          contact: JOEL,
          deal: ROUTERS,
          happened_at: '2026-12-13T01:05:00Z',
        }),
        // The same number as the stage change, because each kind is numbered separately.
        activity(2, 'Left a voicemail', { type: 'call', contact: JOEL, happened_at: '2026-07-01T16:30:00Z' }),
      ],
    });
    const [moved, email, call] = items('Recent activity');
    expect(moved!.textContent).toBe(
      'Moved from Proposal to NegotiationStage changeDepot routersDec 14, 2026, 10:00 AM',
    );
    expect(address(moved!, 'Depot routers')).toBe('/deals/7');
    expect(email!.textContent).toBe('Asked for a discountEmailJoel VanceDepot routersDec 12, 2026, 5:05 PM');
    expect(address(email!, 'Joel Vance')).toBe('/contacts/5');
    expect(address(email!, 'Depot routers')).toBe('/deals/7');
    expect(call!.textContent).toBe('Left a voicemailCallJoel VanceJul 1, 2026, 9:30 AM');
  });

  it('says what belongs here when nothing has happened', async () => {
    await showDashboard();
    expect(list('Recent activity').textContent).toBe(
      'Notes, calls, emails and stage changes show here as they happen.',
    );
  });
});
