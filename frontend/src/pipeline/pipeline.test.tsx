import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Deal } from '../api/types';
import { STAGES } from '../lib/stages';
import { deal, fakeBackend, showScreen } from '../testing/app';

const ROUTERS = deal(1, 'Depot routers', { value: 5000, close_date: '2027-02-10' });
const RADIOS = deal(2, 'Night radios', { value: 12000, close_date: '2026-12-15' });
const CAMERAS = deal(3, 'Yard cameras', { value: 3050 });
const CLAIMS = deal(4, 'Claims portal', {
  organization: { id: 2, name: 'Tamarack Foods' },
  stage: 'qualified',
  value: 20000,
  probability: 30,
  close_date: '2026-12-16',
});
const SAFETY = deal(5, 'Site safety app', { stage: 'qualified', value: 8000, probability: 25 });
const ROUTES = deal(6, 'Route planning', {
  stage: 'negotiation',
  value: 40000,
  probability: 75,
  close_date: '2027-03-03',
});
const STOCK = deal(7, 'Stock control', { stage: 'won', value: 9000, probability: 100, close_date: '2026-11-20' });
const TABLETS = deal(8, 'Fleet tablets', { stage: 'lost', value: 7000, probability: 0, close_date: '2026-10-05' });

// The list isn't grouped by stage.
const DEALS = [ROUTERS, CLAIMS, RADIOS, ROUTES, SAFETY, STOCK, CAMERAS, TABLETS];

const CANT_REACH = "Can't reach Accountable. Check it's still running, then try again.";

/** The deals as the backend has them. */
let stored: Deal[];

/**
 * jsdom lays nothing out, and the board needs to know where things are. This puts the columns side by side,
 * and each card as far down its column as the page asks for.
 */
function boxOf(element: Element): DOMRect {
  const column = element.closest<HTMLElement>('[data-rfd-droppable-id]');
  if (!column) return new DOMRect(0, 0, 1440, 900);
  const left = 120 + 212 * STAGES.findIndex((stage) => stage === column.dataset.rfdDroppableId);
  const card = element.closest<HTMLElement>('[data-rfd-draggable-id]');
  return card ? new DOMRect(left + 10, 200 + parseFloat(card.style.top), 180, 110) : new DOMRect(left, 200, 200, 600);
}

beforeEach(() => {
  stored = DEALS;
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T18:30:20Z') });
  vi.stubGlobal('scrollTo', () => {});
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boxOf(this);
  });
  for (const width of ['clientWidth', 'offsetWidth'] as const) {
    vi.spyOn(HTMLElement.prototype, width, 'get').mockImplementation(function (this: HTMLElement) {
      return boxOf(this).width;
    });
  }
  for (const height of ['clientHeight', 'offsetHeight'] as const) {
    vi.spyOn(HTMLElement.prototype, height, 'get').mockImplementation(function (this: HTMLElement) {
      return boxOf(this).height;
    });
  }
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function showBoard(replies: Parameters<typeof fakeBackend>[0] = {}) {
  let loads = 0;
  const sent = fakeBackend({
    'GET /deals': () => {
      loads += 1;
      return { body: stored };
    },
    'GET /organizations': () => ({ body: [] }),
    'GET /contacts': () => ({ body: [] }),
    ...replies,
  });
  const { user, router } = showScreen('/pipeline');
  await screen.findByRole('region', { name: 'New' });
  return { sent, user, router, timesLoaded: () => loads };
}

/** Saves a move as the backend does, and gives back the deal as it is now. */
const saves = (moved: Deal, list: Deal[]) => () => {
  stored = list;
  return { body: moved };
};

/** Keeps the replies to moves waiting, to show what happens meanwhile. Returns how to let the next one go. */
function holdReplies() {
  const answer = fetch;
  const held: (() => void)[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const reply = await answer(url, init);
    if (init.method === 'POST') await new Promise<void>((go) => held.push(go));
    return reply;
  });
  return async () => {
    await waitFor(() => expect(held).toHaveLength(1));
    held.pop()!();
  };
}

const column = (stage: string) => within(screen.getByRole('region', { name: stage }));
const heading = (stage: string) => column(stage).getByRole('heading').closest('header')!.textContent;
const cards = (stage: string) =>
  column(stage)
    .queryAllByRole('link')
    .map((link) => link.firstElementChild!.textContent);
const card = (name: string) => screen.getByRole('link', { name: new RegExp(`^${name}`) });
const page = () => screen.getByRole('main').textContent;
const form = () => within(screen.getByRole('dialog'));

const KEYS = { Escape: 27, Space: 32, Left: 37, Up: 38, Right: 39, Down: 40 };

/** The drag and drop library knows keys by their codes, which user-event leaves out. */
function press(...keys: (keyof typeof KEYS)[]) {
  for (const key of keys) fireEvent.keyDown(document.activeElement!, { keyCode: KEYS[key] });
}

/** Picks up a card, presses some keys, then drops it. */
async function move(name: string, ...keys: (keyof typeof KEYS)[]) {
  card(name).focus();
  press('Space', ...keys, 'Space');
  await said(new RegExp(`^Dropped. ${name} `));
}

/** What screen readers were last told. */
const said = (text: string | RegExp) => screen.findByText(text, { selector: '[aria-live=assertive]' });

/** Ends the slide of a card that's going back, which a browser would do by itself. */
const land = (name: string) => fireEvent.transitionEnd(card(name), { propertyName: 'transform' });

describe('the board', () => {
  it("has a column for each stage, with its deals' number, value and expected revenue", async () => {
    await showBoard();
    // New is 10% of $5,000, $12,000 and $3,050. Qualified is 30% of $20,000 and 25% of $8,000.
    expect(heading('New')).toBe('New3 deals$20,050Expected $2,005');
    expect(heading('Qualified')).toBe('Qualified2 deals$28,000Expected $8,000');
    expect(heading('Proposal')).toBe('Proposal0 deals$0Expected $0');
    expect(heading('Negotiation')).toBe('Negotiation1 deal$40,000Expected $30,000');
    expect(heading('Won')).toBe('Won1 deal$9,000Expected $9,000');
    expect(heading('Lost')).toBe('Lost1 deal$7,000Expected $0');
    expect(cards('New')).toEqual(['Depot routers', 'Night radios', 'Yard cameras']);
    expect(cards('Qualified')).toEqual(['Claims portal', 'Site safety app']);
    expect(cards('Proposal')).toEqual([]);
  });

  it('leaves Won and Lost out of the open pipeline and its expected revenue', async () => {
    await showBoard();
    expect(page()).toContain('Open pipeline$88,050Expected revenue$40,005');
  });

  it('shows each deal on its card, with a Late tag only if it is open and past its close date', async () => {
    await showBoard();
    expect(card('Night radios').textContent).toBe('Night radiosVantor Energy$12,00010%Dec 15, 2026Late');
    expect(card('Claims portal').textContent).toBe('Claims portalTamarack Foods$20,00030%Dec 16, 2026');
    expect(card('Stock control').textContent).toBe('Stock controlVantor Energy$9,000100%Nov 20, 2026');
    expect(screen.getAllByText('Late')).toHaveLength(1);
  });

  it('counts every deal in a long column, and only draws the cards in view', async () => {
    stored = Array.from({ length: 500 }, (_, index) => deal(index + 1, `Deal ${index + 1}`));
    await showBoard();
    expect(heading('New')).toBe('New500 deals$500,000Expected $50,000');
    expect(cards('New').slice(0, 3)).toEqual(['Deal 1', 'Deal 2', 'Deal 3']);
    expect(cards('New').length).toBeLessThan(20);
  });

  it('opens a deal when its card is clicked, or with Enter', async () => {
    const { user, router } = await showBoard({ 'GET /deals/1': () => ({ body: { ...ROUTERS, timeline: [] } }) });
    await user.click(card('Depot routers'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Depot routers' })).toBeTruthy();

    await user.click(screen.getByRole('link', { name: 'Pipeline' }));
    card('Depot routers').focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Depot routers' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/deals/1');
  });
});

describe('adding a deal', () => {
  const closeDate = () =>
    within(form().getByRole('group', { name: /Close date/ }))
      .getAllByRole('spinbutton')
      .map((part) => part.textContent)
      .join('/');

  it.each([
    ['Proposal', '50%', 'mm/dd/yyyy'],
    ['Won', '100%', '12/16/2026'],
  ])('in the %s column starts at that stage', async (stage, probability, date) => {
    const { user } = await showBoard();
    await user.click(column(stage).getByRole('button', { name: `Add deal in ${stage}` }));
    expect(form().getByRole('button', { name: /Stage/ }).textContent).toContain(stage);
    expect(form().getByRole<HTMLInputElement>('textbox', { name: /Probability/ }).value).toBe(probability);
    expect(closeDate()).toBe(date);
  });

  it('is offered in place of the columns when there are no deals', async () => {
    fakeBackend({
      'GET /deals': () => ({ body: [] }),
      'GET /organizations': () => ({ body: [] }),
      'GET /contacts': () => ({ body: [] }),
    });
    const { user } = showScreen('/pipeline');
    await screen.findByText(/^Your deals go here as cards, in a column for each stage/);
    expect(screen.queryByRole('region', { name: 'New' })).toBeNull();
    expect(page()).toContain('Open pipeline$0Expected revenue$0');

    await user.click(screen.getByRole('button', { name: 'Add deal' }));
    expect(form().getByRole('heading', { name: 'Add deal' })).toBeTruthy();
    expect(form().getByRole('button', { name: /Stage/ }).textContent).toContain('New');
  });
});

describe('moving a card with the keyboard', () => {
  it('is explained to screen readers on each card', async () => {
    await showBoard();
    const description =
      'Press Space to pick up this deal. Then use the arrow keys to move it, and Space to drop it or Esc to cancel. ' +
      'Press Enter to open the deal.';
    expect(screen.getByRole('link', { name: /^Depot routers/, description })).toBeTruthy();
  });

  it('within its column changes only its place', async () => {
    const { sent } = await showBoard({
      'POST /deals/1/move': saves(ROUTERS, [RADIOS, ROUTERS, CAMERAS, CLAIMS, SAFETY, ROUTES, STOCK, TABLETS]),
    });
    card('Depot routers').focus();
    press('Space');
    await said('Picked up Depot routers, number 1 of 3 in New.');
    press('Down', 'Down');
    await said('Now number 3 of 3 in New.');
    press('Up');
    await said('Now number 2 of 3 in New.');
    press('Space');
    await said('Dropped. Depot routers is number 2 of 3 in New.');

    await waitFor(() => expect(cards('New')).toEqual(['Night radios', 'Depot routers', 'Yard cameras']));
    expect(heading('New')).toBe('New3 deals$20,050Expected $2,005');
    expect(card('Depot routers').textContent).toBe('Depot routersVantor Energy$5,00010%Feb 10, 2027');
    await waitFor(() =>
      expect(sent).toEqual([{ request: 'POST /deals/1/move', body: { stage: 'new', before_id: 3 } }]),
    );
    await waitFor(() => expect(document.activeElement).toBe(card('Depot routers')));
  });

  it('to another column changes its probability and the figures at once, before it is saved', async () => {
    const moved: Deal = { ...ROUTERS, stage: 'qualified', probability: 25 };
    const { sent, timesLoaded } = await showBoard({
      'POST /deals/1/move': saves(moved, [RADIOS, CAMERAS, moved, CLAIMS, SAFETY, ROUTES, STOCK, TABLETS]),
    });
    const answerNext = holdReplies();
    card('Depot routers').focus();
    press('Space', 'Right');
    await said('Now number 1 of 3 in Qualified.');
    press('Space');
    await said('Dropped. Depot routers is number 1 of 3 in Qualified.');

    const check = () => {
      expect(cards('New')).toEqual(['Night radios', 'Yard cameras']);
      expect(cards('Qualified')).toEqual(['Depot routers', 'Claims portal', 'Site safety app']);
      expect(card('Depot routers').textContent).toContain('25%');
      expect(heading('New')).toBe('New2 deals$15,050Expected $1,505');
      expect(heading('Qualified')).toBe('Qualified3 deals$33,000Expected $9,250');
      expect(page()).toContain('Open pipeline$88,050Expected revenue$40,755');
    };
    await waitFor(check);
    await answerNext();
    expect(sent).toEqual([{ request: 'POST /deals/1/move', body: { stage: 'qualified', before_id: 4 } }]);
    await waitFor(() => expect(timesLoaded()).toBe(2));
    check();
  });

  it('can be canceled with Esc, which puts it back', async () => {
    const { sent } = await showBoard();
    card('Night radios').focus();
    press('Space', 'Right');
    await said(/^Now number \d of 3 in Qualified\.$/);
    press('Escape');
    land('Night radios');
    await said('Canceled. Night radios is back at number 2 of 3 in New.');
    expect(cards('New')).toEqual(['Depot routers', 'Night radios', 'Yard cameras']);
    expect(cards('Qualified')).toEqual(['Claims portal', 'Site safety app']);
    expect(sent).toEqual([]);
  });

  it('saves nothing if it is dropped where it was', async () => {
    const { sent } = await showBoard();
    await move('Night radios', 'Down', 'Up');
    expect(cards('New')).toEqual(['Depot routers', 'Night radios', 'Yard cameras']);
    expect(sent).toEqual([]);
  });
});

describe('moving a card with the mouse', () => {
  it('puts it back if it is dropped outside the columns', async () => {
    const { sent } = await showBoard();
    fireEvent.mouseDown(card('Depot routers'), { clientX: 200, clientY: 230 });
    fireEvent.mouseMove(card('Depot routers'), { clientX: 190, clientY: 220 });
    await said('Picked up Depot routers, number 1 of 3 in New.');
    fireEvent.mouseMove(card('Depot routers'), { clientX: 40, clientY: 20 });
    await said('Not over a column.');
    fireEvent.mouseUp(card('Depot routers'));
    land('Depot routers');
    await said('Canceled. Depot routers is back at number 1 of 3 in New.');
    expect(cards('New')).toEqual(['Depot routers', 'Night radios', 'Yard cameras']);
    expect(sent).toEqual([]);
  });
});

describe('saving moves', () => {
  const ROUTERS_MOVED: Deal = { ...ROUTERS, stage: 'qualified', probability: 25 };
  const RADIOS_MOVED: Deal = { ...RADIOS, stage: 'qualified', probability: 25 };
  const REST = [CAMERAS, ROUTES, STOCK, TABLETS];
  const first = { request: 'POST /deals/1/move', body: { stage: 'qualified', before_id: 4 } };
  const second = { request: 'POST /deals/2/move', body: { stage: 'qualified', before_id: 1 } };
  const bothSaved = {
    'POST /deals/1/move': saves(ROUTERS_MOVED, [RADIOS, ROUTERS_MOVED, CLAIMS, SAFETY, ...REST]),
    'POST /deals/2/move': saves(RADIOS_MOVED, [RADIOS_MOVED, ROUTERS_MOVED, CLAIMS, SAFETY, ...REST]),
  };

  it('happens one at a time, in the order they were made', async () => {
    const { sent, timesLoaded } = await showBoard(bothSaved);
    const answerNext = holdReplies();
    await move('Depot routers', 'Right');
    await move('Night radios', 'Right');
    const order = ['Night radios', 'Depot routers', 'Claims portal', 'Site safety app'];
    await waitFor(() => expect(cards('Qualified')).toEqual(order));
    expect(sent).toEqual([first]);

    await answerNext();
    await waitFor(() => expect(sent).toEqual([first, second]));
    expect(cards('Qualified')).toEqual(order);
    expect(timesLoaded()).toBe(1);
    await answerNext();
    await waitFor(() => expect(timesLoaded()).toBe(2));
    expect(cards('Qualified')).toEqual(order);
  });

  it('carries on after someone leaves the pipeline', async () => {
    const { sent, user } = await showBoard(bothSaved);
    const answerNext = holdReplies();
    await move('Depot routers', 'Right');
    await move('Night radios', 'Right');
    await user.click(screen.getByRole('link', { name: 'Deals' }));
    await screen.findByRole('heading', { level: 1, name: 'Deals' });
    await answerNext();
    await answerNext();
    expect(sent).toEqual([first, second]);
  });

  it("puts the card back if it can't be saved, and says why", async () => {
    await showBoard({ 'POST /deals/1/move': () => 'down' });
    await move('Depot routers', 'Right');
    expect(await screen.findByText(`Depot routers couldn't be moved. ${CANT_REACH}`)).toBeTruthy();
    await waitFor(() => expect(cards('New')).toEqual(['Depot routers', 'Night radios', 'Yard cameras']));
    expect(heading('New')).toBe('New3 deals$20,050Expected $2,005');
    expect(heading('Qualified')).toBe('Qualified2 deals$28,000Expected $8,000');
    expect(card('Depot routers').textContent).toContain('10%');
  });

  it('holds the board still while a card is being moved, even if an earlier move fails', async () => {
    const message = 'The pipeline changed while you were moving this deal. Try again.';
    await showBoard({ 'POST /deals/5/move': () => ({ status: 409, body: { message } }) });
    const answerNext = holdReplies();
    await move('Site safety app', 'Right');
    card('Depot routers').focus();
    press('Space');
    await said('Picked up Depot routers, number 1 of 3 in New.');
    await answerNext();
    await screen.findByText(`Site safety app couldn't be moved. ${message}`);
    expect(cards('Proposal')).toEqual(['Site safety app']);

    press('Escape');
    land('Depot routers');
    await said('Canceled. Depot routers is back at number 1 of 3 in New.');
    await waitFor(() => expect(cards('Proposal')).toEqual([]));
    expect(cards('Qualified')).toEqual(['Claims portal', 'Site safety app']);
  });
});

describe('closing a deal by moving it', () => {
  const ROUTES_WON: Deal = { ...ROUTES, stage: 'won', probability: 100, close_date: '2026-12-16' };
  const WON = 'Moved to Won. Close date changed from Mar 3, 2027 to Dec 16, 2026.';
  const win = {
    'POST /deals/6/move': saves(ROUTES_WON, [ROUTERS, RADIOS, CAMERAS, CLAIMS, SAFETY, ROUTES_WON, STOCK, TABLETS]),
  };

  const message = async (text: string) =>
    within((await screen.findByText(text)).closest<HTMLElement>('[role=alertdialog]')!);

  it('says how its close date changed, with a button that opens the deal as it is now', async () => {
    const now = { ...ROUTES_WON, name: 'Route planning 2027', value: 45000, timeline: [] };
    const { user } = await showBoard({ ...win, 'GET /deals/6': () => ({ body: now }) });
    await move('Route planning', 'Right');
    const edit = (await message(WON)).getByRole('button', { name: 'Edit' });
    expect(card('Route planning').textContent).toBe('Route planningVantor Energy$40,000100%Dec 16, 2026');

    await user.click(edit);
    expect(await screen.findByRole('dialog', { name: 'Edit Route planning 2027' })).toBeTruthy();
    expect(form().getByRole<HTMLInputElement>('textbox', { name: /Value/ }).value).toBe('$45,000');
  });

  it("says so if the deal has been deleted by the time it's edited", async () => {
    const gone = { status: 404, body: { message: 'This deal no longer exists.' } };
    const { user } = await showBoard({ ...win, 'GET /deals/6': () => gone });
    await move('Route planning', 'Right');
    await user.click((await message(WON)).getByRole('button', { name: 'Edit' }));
    expect(await screen.findByText('This deal no longer exists.')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it("doesn't mention the close date if it was today's already", async () => {
    const lost: Deal = { ...CLAIMS, stage: 'lost', probability: 0 };
    await showBoard({
      'POST /deals/4/move': saves(lost, [ROUTERS, RADIOS, CAMERAS, SAFETY, ROUTES, STOCK, lost, TABLETS]),
    });
    await move('Claims portal', 'Right', 'Right', 'Right', 'Right');
    expect((await message('Moved to Lost')).getByRole('button', { name: 'Edit' })).toBeTruthy();
    expect(cards('Lost')).toContain('Claims portal');
  });

  it('keeps the close date of a won deal that goes back to an open stage, so it can be late', async () => {
    const reopened: Deal = { ...STOCK, stage: 'negotiation', probability: 75 };
    await showBoard({
      'POST /deals/7/move': saves(reopened, [ROUTERS, RADIOS, CAMERAS, CLAIMS, SAFETY, reopened, ROUTES, TABLETS]),
    });
    await move('Stock control', 'Left');
    const reopenedCard = 'Stock controlVantor Energy$9,00075%Nov 20, 2026Late';
    await waitFor(() => expect(card('Stock control').textContent).toBe(reopenedCard));
    expect(page()).toContain('Open pipeline$97,050Expected revenue$46,755');
  });
});
