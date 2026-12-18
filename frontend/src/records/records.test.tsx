import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContactPage, DealPage, OrganizationPage } from '../api/types';
import { activity, contact, deal, fakeBackend, organization, showScreen, stageChange } from '../testing/app';

// Today is Dec 16, 2026, so a deal that should have closed on Dec 10 is late.
const VANTOR = organization(1, 'Vantor Energy', {
  website: 'vantor.example',
  industry: 'Energy',
  notes: 'Prefers email.',
  open_pipeline: 12500,
});
const JOEL = contact(5, 'Joel Vance', {
  email: 'joel@vantor.example',
  phone: '(918) 555-0142',
  job_title: 'Buyer',
  status: 'customer',
  organization: { id: 1, name: 'Vantor Energy' },
});
const ROUTERS = deal(7, 'Depot routers', {
  contact: { id: 5, name: 'Joel Vance' },
  stage: 'proposal',
  value: 12500,
  probability: 50,
  close_date: '2026-12-10',
});
const RADIOS = deal(8, 'Night radios', { stage: 'won', value: 5000, probability: 100, close_date: '2026-11-03' });

const organizationPage = (changes: Partial<OrganizationPage> = {}): OrganizationPage => ({
  ...VANTOR,
  contacts: [],
  deals: [],
  timeline: [],
  ...changes,
});
const contactPage = (changes: Partial<ContactPage> = {}): ContactPage => ({
  ...JOEL,
  deals: [],
  timeline: [],
  ...changes,
});
const dealPage = (changes: Partial<DealPage> = {}): DealPage => ({ ...ROUTERS, timeline: [], ...changes });

const lists = {
  'GET /organizations': () => ({ body: [VANTOR] }),
  'GET /contacts': () => ({ body: [JOEL] }),
  'GET /deals': () => ({ body: [ROUTERS] }),
};
const DELETED = { status: 204, body: undefined };

const pageTitled = (name: string) => screen.findByRole('heading', { level: 1, name });
const panel = (title: string) => within(screen.getByRole('heading', { level: 2, name: title }).closest('section')!);
const rows = (title: string) =>
  panel(title)
    .queryAllByRole('listitem')
    .map((row) => row.textContent);
const details = () =>
  Object.fromEntries(
    screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent]),
  );
const address = (title: string, link: string) => panel(title).getByRole('link', { name: link }).getAttribute('href');
const button = (name: string) => screen.getByRole('button', { name });
const form = (name: string) => within(screen.getByRole('dialog', { name }));
const question = (name: string) => within(screen.getByRole('alertdialog', { name }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T18:30:20Z') });
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("an organization's page", () => {
  it('shows its details, its contacts, its deals and what happened with them', async () => {
    fakeBackend({
      'GET /organizations/1': () => ({
        body: organizationPage({
          contacts: [contact(4, 'Abigail Thorne'), JOEL],
          deals: [ROUTERS, RADIOS],
          timeline: [
            activity(21, 'Asked for a quote', { type: 'call', contact: JOEL, deal: ROUTERS }),
            stageChange(3, { from_stage: 'negotiation', to_stage: 'won', deal: RADIOS }),
          ],
        }),
      }),
    });
    showScreen('/organizations/1');
    await pageTitled('Vantor Energy');
    expect(document.title).toBe('Vantor Energy · Accountable');

    expect(details()).toEqual({
      Website: 'vantor.example',
      Industry: 'Energy',
      'Open pipeline': '$12,500',
      Notes: 'Prefers email.',
    });
    const website = screen.getByRole('link', { name: 'vantor.example' });
    expect([website.getAttribute('href'), website.getAttribute('target')]).toEqual([
      'https://vantor.example',
      '_blank',
    ]);

    expect(panel('Contacts').getByText('2 contacts')).toBeTruthy();
    expect(rows('Contacts')).toEqual(['Abigail ThorneLead', 'Joel VanceCustomerBuyer']);
    expect(address('Contacts', 'Joel Vance')).toBe('/contacts/5');

    expect(panel('Deals').getByText('2 deals')).toBeTruthy();
    expect(rows('Deals')).toEqual(['Depot routers$12,500ProposalLateDec 10, 2026', 'Night radios$5,000WonNov 3, 2026']);
    expect(address('Deals', 'Night radios')).toBe('/deals/8');

    expect(panel('Timeline').getByText('Asked for a quote')).toBeTruthy();
    expect(panel('Timeline').getByText('Moved from Negotiation to Won')).toBeTruthy();
  });

  it('says what is blank, and what belongs where there is nothing yet', async () => {
    fakeBackend({
      'GET /organizations/1': () => ({ body: { ...organizationPage(), ...organization(1, 'Vantor Energy') } }),
    });
    showScreen('/organizations/1');
    await pageTitled('Vantor Energy');
    expect(details()).toEqual({ Website: 'None', Industry: 'None', 'Open pipeline': '$0', Notes: 'None' });
    expect(panel('Contacts').getByText('0 contacts')).toBeTruthy();
    expect(panel('Contacts').getByText('Nobody here yet.')).toBeTruthy();
    expect(panel('Deals').getByText('No deals yet.')).toBeTruthy();
    expect(
      panel('Timeline').getByText('Nothing has happened yet. Activities logged with its contacts and deals show here.'),
    ).toBeTruthy();
    // An activity needs a contact or a deal, so it's logged from their pages.
    expect(screen.queryByRole('button', { name: 'Log activity' })).toBeNull();
  });
});

describe("a contact's page", () => {
  it('shows their details, status and organization, and the deals they are the main contact on', async () => {
    fakeBackend({
      'GET /contacts/5': () => ({
        body: contactPage({ deals: [RADIOS], timeline: [activity(21, 'Asked for a quote', { contact: JOEL })] }),
      }),
    });
    showScreen('/contacts/5');
    const heading = await pageTitled('Joel Vance');
    expect(within(heading.parentElement!).getByText('Customer')).toBeTruthy();
    expect(details()).toEqual({
      Organization: 'Vantor Energy',
      'Job title': 'Buyer',
      Email: 'joel@vantor.example',
      Phone: '(918) 555-0142',
    });
    expect(address('Details', 'Vantor Energy')).toBe('/organizations/1');
    expect(address('Details', 'joel@vantor.example')).toBe('mailto:joel@vantor.example');

    expect(panel('Deals').getByText('1 deal')).toBeTruthy();
    expect(rows('Deals')).toEqual(['Night radios$5,000WonVantor EnergyNov 3, 2026']);
    expect(address('Deals', 'Vantor Energy')).toBe('/organizations/1');
    expect(panel('Timeline').getByText('Asked for a quote')).toBeTruthy();
  });

  it('says what is blank, and what belongs on an empty timeline', async () => {
    fakeBackend({ 'GET /contacts/5': () => ({ body: { ...contactPage(), ...contact(5, 'Joel Vance') } }) });
    showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    expect(details()).toEqual({ Organization: 'None', 'Job title': 'None', Email: 'None', Phone: 'None' });
    expect(panel('Deals').getByText('No deals yet.')).toBeTruthy();
    expect(
      panel('Timeline').getByText('Nothing has happened yet. Notes, calls and emails with them go here.'),
    ).toBeTruthy();
  });
});

describe("a deal's page", () => {
  it('shows its stage, its details and links to its organization and main contact', async () => {
    fakeBackend({ 'GET /deals/7': () => ({ body: dealPage() }) });
    showScreen('/deals/7');
    await pageTitled('Depot routers');
    expect(details()).toEqual({
      Organization: 'Vantor Energy',
      'Main contact': 'Joel Vance',
      Value: '$12,500',
      Probability: '50%',
      'Close date': 'Dec 10, 2026Late',
    });
    expect(address('Details', 'Vantor Energy')).toBe('/organizations/1');
    expect(address('Details', 'Joel Vance')).toBe('/contacts/5');
    expect(screen.getAllByRole('radio').map((stage) => stage.textContent)).toEqual([
      'New',
      'Qualified',
      'Proposal',
      'Negotiation',
      'Won',
      'Lost',
    ]);
    expect(screen.getByRole('radio', { checked: true }).textContent).toBe('Proposal');
    expect(
      panel('Timeline').getByText('Nothing has happened yet. Notes, calls, emails and stage changes go here.'),
    ).toBeTruthy();
  });

  it("isn't late on the day it should close, and can have no main contact", async () => {
    fakeBackend({ 'GET /deals/7': () => ({ body: dealPage({ close_date: '2026-12-16', contact: null }) }) });
    showScreen('/deals/7');
    await pageTitled('Depot routers');
    expect(details()).toMatchObject({ 'Main contact': 'None', 'Close date': 'Dec 16, 2026' });
  });
});

describe("a record that isn't there", () => {
  it.each([
    { one: 'organization', section: 'organizations' },
    { one: 'contact', section: 'contacts' },
    { one: 'deal', section: 'deals' },
  ])('says that the $one no longer exists, with a link to the rest', async ({ one, section }) => {
    const message = `This ${one} no longer exists.`;
    fakeBackend({ [`GET /${section}/99`]: () => ({ status: 404, body: { message } }) });
    showScreen(`/${section}/99`);
    await pageTitled(`This ${one} no longer exists`);
    expect(screen.getByRole('link', { name: `Go to ${section}` }).getAttribute('href')).toBe(`/${section}`);
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
  });

  // This backend answers nothing, so asking it would show that the app can't be reached instead.
  it.each(['/contacts/joel', '/contacts/5.5', '/contacts/-5', '/contacts/12345678901234567890'])(
    'says the same at %s, which no contact could have',
    async (wrong) => {
      fakeBackend({});
      showScreen(wrong);
      await pageTitled('This contact no longer exists');
    },
  );

  it("doesn't say it's gone when the app has stopped, and shows it once the app is back", async () => {
    let isRunning = false;
    fakeBackend({ 'GET /contacts/5': () => (isRunning ? { body: contactPage() } : 'down') });
    const { user } = showScreen('/contacts/5');
    expect((await screen.findByRole('alert')).textContent).toContain("Can't reach Accountable.");
    isRunning = true;
    await user.click(button('Try again'));
    await pageTitled('Joel Vance');
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });
});

describe("changing a deal's stage from its page", () => {
  const stage = (name: string) => screen.getByRole('radio', { name });
  const chosen = () => screen.getByRole('radio', { checked: true }).textContent;

  it('sends only the stage, then shows what the new stage brought', async () => {
    let saved = dealPage({ close_date: '2027-02-10' });
    const sent = fakeBackend({
      'GET /deals/7': () => ({ body: saved }),
      'PATCH /deals/7': () => {
        const change = stageChange(3, { from_stage: 'proposal', to_stage: 'negotiation', deal: ROUTERS });
        saved = { ...saved, stage: 'negotiation', probability: 75, timeline: [change] };
        return { body: saved };
      },
    });
    const { user } = showScreen('/deals/7');
    await pageTitled('Depot routers');
    await user.click(stage('Negotiation'));

    expect(await screen.findByText('Moved to Negotiation')).toBeTruthy();
    await waitFor(() => expect(chosen()).toBe('Negotiation'));
    expect(details()).toMatchObject({ Probability: '75%', 'Close date': 'Feb 10, 2027' });
    expect(panel('Timeline').getByText('Moved from Proposal to Negotiation')).toBeTruthy();
    expect(sent).toEqual([{ request: 'PATCH /deals/7', body: { stage: 'negotiation' } }]);
  });

  it('gives both close dates after a win, with a button that opens the deal as it is now', async () => {
    let saved = dealPage({ close_date: '2027-03-03' });
    fakeBackend({
      ...lists,
      'GET /deals/7': () => ({ body: saved }),
      'PATCH /deals/7': () => {
        saved = { ...saved, stage: 'won', probability: 100, close_date: '2026-12-16' };
        return { body: saved };
      },
    });
    const { user } = showScreen('/deals/7');
    await pageTitled('Depot routers');
    await user.click(stage('Won'));

    const message = await screen.findByText('Moved to Won. Close date changed from Mar 3, 2027 to Dec 16, 2026.');
    saved = { ...saved, value: 20000 };
    await user.click(within(message.parentElement!).getByRole('button', { name: 'Edit' }));
    await screen.findByRole('dialog', { name: 'Edit Depot routers' });
    const value = form('Edit Depot routers').getByRole<HTMLInputElement>('textbox', { name: /Value/ });
    expect(value.value).toBe('$20,000');
  });

  it('stays where it was when the move fails, and says why', async () => {
    fakeBackend({ 'GET /deals/7': () => ({ body: dealPage() }), 'PATCH /deals/7': () => 'down' });
    const { user } = showScreen('/deals/7');
    await pageTitled('Depot routers');
    await user.click(stage('Lost'));
    expect(await screen.findByText("Can't reach Accountable. Check it's still running, then try again.")).toBeTruthy();
    expect(chosen()).toBe('Proposal');
    expect(details()).toMatchObject({ Probability: '50%' });
  });

  it('does nothing when its own stage is chosen', async () => {
    const sent = fakeBackend({ 'GET /deals/7': () => ({ body: dealPage() }) });
    const { user } = showScreen('/deals/7');
    await pageTitled('Depot routers');
    await user.click(stage('Proposal'));
    expect(chosen()).toBe('Proposal');
    expect(sent).toEqual([]);
  });

  it('makes one move at a time', async () => {
    let saved = dealPage();
    const sent = fakeBackend({
      'GET /deals/7': () => ({ body: saved }),
      'PATCH /deals/7': () => {
        saved = { ...saved, stage: 'qualified', probability: 25 };
        return { body: saved };
      },
    });
    const { user } = showScreen('/deals/7');
    await pageTitled('Depot routers');

    const answer = fetch;
    const saving = Promise.withResolvers<void>();
    vi.stubGlobal('fetch', async (...request: Parameters<typeof fetch>) => {
      await saving.promise;
      return answer(...request);
    });
    await user.click(stage('Qualified'));
    await user.click(stage('New'));
    saving.resolve();
    await waitFor(() => expect(chosen()).toBe('Qualified'));
    expect(sent).toEqual([{ request: 'PATCH /deals/7', body: { stage: 'qualified' } }]);
  });
});

describe('the timeline', () => {
  const entry = (text: string) => within(panel('Timeline').getByText(text).closest('li')!);
  const done = (description: string) =>
    screen.getByRole<HTMLInputElement>('checkbox', { name: `Done: ${description}` });

  it("says what happened and when, in this computer's time, and what it was with", async () => {
    fakeBackend({
      'GET /deals/7': () => ({
        body: dealPage({
          timeline: [
            // Already Dec 15 in UTC.
            activity(21, 'Asked for a quote', {
              type: 'call',
              happened_at: '2026-12-15T01:05:00Z',
              contact: { id: 4, name: 'Abigail Thorne' },
              deal: ROUTERS,
            }),
            stageChange(3, { to_stage: 'proposal', happened_at: '2026-12-01T17:30:00Z', deal: ROUTERS }),
            activity(20, 'Sent the brochure', {
              type: 'email',
              happened_at: '2026-10-06T16:00:00Z',
              deal: ROUTERS,
              follow_up_date: '2026-12-20',
            }),
            activity(19, 'Met at the trade show', { happened_at: '2026-10-05T07:00:00Z', deal: ROUTERS }),
          ],
        }),
      }),
    });
    showScreen('/deals/7');
    await pageTitled('Depot routers');
    // A stage change is history, so it has no Edit or Delete.
    expect(rows('Timeline')).toEqual([
      'CallAsked for a quoteDec 14, 2026, 5:05 PMAbigail ThorneDepot routersEditDelete',
      'StageMoved from New to ProposalDec 1, 2026, 9:30 AMDepot routers',
      'EmailSent the brochureOct 6, 2026, 9:00 AMDepot routersFollow-up Dec 20, 2026DoneEditDelete',
      'NoteMet at the trade showOct 5, 2026, 12:00 AMDepot routersEditDelete',
    ]);
    expect(address('Timeline', 'Abigail Thorne')).toBe('/contacts/4');
  });

  it('marks a follow-up as overdue from the day after its date, until it is done', async () => {
    fakeBackend({
      'GET /contacts/5': () => ({
        body: contactPage({
          timeline: [
            activity(1, 'Was due yesterday', { follow_up_date: '2026-12-15' }),
            activity(2, 'Is due today', { follow_up_date: '2026-12-16' }),
            activity(3, 'Was done in time', { follow_up_date: '2026-12-10', follow_up_done: true }),
            activity(4, 'Needs nothing more'),
          ],
        }),
      }),
    });
    showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    const isOverdue = (text: string) => entry(text).queryByText('Overdue') !== null;
    expect(['Was due yesterday', 'Is due today', 'Was done in time'].map(isOverdue)).toEqual([true, false, false]);
    expect(done('Was done in time').checked).toBe(true);
    expect(entry('Needs nothing more').queryByRole('checkbox')).toBeNull();
  });

  it('marks a follow-up done, and not done again', async () => {
    let follow_up_done = false;
    const sent = fakeBackend({
      'GET /contacts/5': () => ({
        body: contactPage({
          timeline: [activity(21, 'Send the contract', { follow_up_date: '2026-12-15', follow_up_done })],
        }),
      }),
      'PATCH /activities/21': (body) => {
        ({ follow_up_done } = body as { follow_up_done: boolean });
        return { body: {} };
      },
    });
    const { user } = showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    expect(entry('Send the contract').getByText('Overdue')).toBeTruthy();

    await user.click(done('Send the contract'));
    await waitFor(() => expect(done('Send the contract').checked).toBe(true));
    expect(entry('Send the contract').queryByText('Overdue')).toBeNull();

    await user.click(done('Send the contract'));
    await waitFor(() => expect(done('Send the contract').checked).toBe(false));
    expect(sent).toEqual([
      { request: 'PATCH /activities/21', body: { follow_up_done: true } },
      { request: 'PATCH /activities/21', body: { follow_up_done: false } },
    ]);
  });

  it('leaves a follow-up as it was when marking it fails, and says why', async () => {
    const message = 'This activity no longer exists.';
    fakeBackend({
      'GET /contacts/5': () => ({
        body: contactPage({ timeline: [activity(21, 'Send the contract', { follow_up_date: '2026-12-20' })] }),
      }),
      'PATCH /activities/21': () => ({ status: 404, body: { message } }),
    });
    const { user } = showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    await user.click(done('Send the contract'));
    expect(await screen.findByText(message)).toBeTruthy();
    expect(done('Send the contract').checked).toBe(false);
  });

  it('lets an activity be corrected', async () => {
    let call = activity(21, 'Asked for a price', { type: 'call', contact: JOEL });
    const sent = fakeBackend({
      ...lists,
      'GET /contacts/5': () => ({ body: contactPage({ timeline: [call] }) }),
      'PATCH /activities/21': () => {
        call = { ...call, description: 'Asked for a discount' };
        return { body: call };
      },
    });
    const { user } = showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    await user.click(button('Edit: Asked for a price'));
    const description = form('Edit activity').getByRole<HTMLTextAreaElement>('textbox', { name: /Description/ });
    expect(description.value).toBe('Asked for a price');
    await user.clear(description);
    await user.type(description, 'Asked for a discount');
    await user.click(form('Edit activity').getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(panel('Timeline').getByText('Asked for a discount')).toBeTruthy());
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      request: 'PATCH /activities/21',
      body: { type: 'call', description: 'Asked for a discount', contact_id: 5, deal_id: null },
    });
  });

  it('lets an activity be deleted, and stays on the page', async () => {
    let timeline = [activity(22, 'Likes to meet on Fridays'), activity(21, 'Asked for a quote', { type: 'call' })];
    const sent = fakeBackend({
      'GET /contacts/5': () => ({ body: contactPage({ timeline }) }),
      'DELETE /activities/21': () => {
        timeline = timeline.slice(0, 1);
        return DELETED;
      },
    });
    const { user, router } = showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    await user.click(button('Delete: Asked for a quote'));
    await user.click(question('Delete this call?').getByRole('button', { name: 'Delete activity' }));

    expect(await screen.findByText('Activity deleted')).toBeTruthy();
    await waitFor(() => expect(panel('Timeline').queryByText('Asked for a quote')).toBeNull());
    expect(panel('Timeline').getByText('Likes to meet on Fridays')).toBeTruthy();
    expect(sent.map(({ request }) => request)).toEqual(['DELETE /activities/21']);
    expect(router.state.location.pathname).toBe('/contacts/5');
  });
});

describe('logging an activity', () => {
  it('links it to the contact, and shows it on their timeline', async () => {
    let page = contactPage({ timeline: [activity(20, 'Met at the trade show')] });
    const sent = fakeBackend({
      ...lists,
      'GET /contacts/5': () => ({ body: page }),
      'POST /activities': () => {
        page = contactPage({ timeline: [activity(21, 'Asked for a quote'), ...page.timeline] });
        return { status: 201, body: page.timeline[0] };
      },
    });
    const { user } = showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    await user.click(button('Log activity'));
    await user.type(form('Log activity').getByRole('textbox', { name: /Description/ }), 'Asked for a quote');
    await user.click(form('Log activity').getByRole('button', { name: 'Log activity' }));

    await waitFor(() => expect(panel('Timeline').getByText('Asked for a quote')).toBeTruthy());
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ request: 'POST /activities', body: { contact_id: 5, deal_id: null } });
  });

  it('is offered by an empty timeline, and links it to the deal', async () => {
    const sent = fakeBackend({
      ...lists,
      'GET /deals/7': () => ({ body: dealPage() }),
      'POST /activities': () => ({ status: 201, body: {} }),
    });
    const { user } = showScreen('/deals/7');
    await pageTitled('Depot routers');
    await user.click(panel('Timeline').getByRole('button', { name: 'Log activity' }));
    await user.type(form('Log activity').getByRole('textbox', { name: /Description/ }), 'Sent the brochure');
    await user.click(form('Log activity').getByRole('button', { name: 'Log activity' }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({ request: 'POST /activities', body: { contact_id: null, deal_id: 7 } });
  });
});

describe('editing from a page', () => {
  it.each([
    { at: '/organizations/1', page: organizationPage(), field: 'Website', has: 'vantor.example' },
    { at: '/contacts/5', page: contactPage(), field: 'Job title', has: 'Buyer' },
    { at: '/deals/7', page: dealPage(), field: 'Value', has: '$12,500' },
  ])('opens a form with what is already there, at $at', async ({ at, page, field, has }) => {
    fakeBackend({ ...lists, [`GET ${at}`]: () => ({ body: page }) });
    const { user } = showScreen(at);
    await pageTitled(page.name);
    await user.click(button('Edit'));
    const box = (name: string) =>
      form(`Edit ${page.name}`).getByRole<HTMLInputElement>('textbox', { name: new RegExp(name) });
    expect([box('Name').value, box(field).value]).toEqual([page.name, has]);
  });

  it('shows the change on the page once it is saved', async () => {
    let page = organizationPage();
    const sent = fakeBackend({
      ...lists,
      'GET /organizations/1': () => ({ body: page }),
      'PATCH /organizations/1': () => {
        page = organizationPage({ name: 'Vantor Energy Group' });
        return { body: page };
      },
    });
    const { user } = showScreen('/organizations/1');
    await pageTitled('Vantor Energy');
    await user.click(button('Edit'));
    await user.type(form('Edit Vantor Energy').getByRole('textbox', { name: /Name/ }), ' Group');
    await user.click(form('Edit Vantor Energy').getByRole('button', { name: 'Save changes' }));
    await pageTitled('Vantor Energy Group');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ request: 'PATCH /organizations/1', body: { name: 'Vantor Energy Group' } });
  });
});

describe('deleting from a page', () => {
  it.each([
    { one: 'organization', table: '/organizations', page: organizationPage(), preview: { contacts: 0, deals: [] } },
    {
      one: 'contact',
      table: '/contacts',
      page: contactPage(),
      preview: { deals: 0, activities_deleted: 0, activities_kept: 0 },
    },
    {
      one: 'deal',
      table: '/deals',
      page: dealPage(),
      preview: { stage_changes: 0, activities_deleted: 0, activities_kept: 0 },
    },
  ])('deletes the $one, then goes to its table', async ({ one, table, page, preview }) => {
    const at = `${table}/${page.id}`;
    const sent = fakeBackend({
      [`GET ${at}`]: () => ({ body: page }),
      [`GET ${at}/delete-preview`]: () => ({ body: { name: page.name, ...preview } }),
      [`DELETE ${at}`]: () => DELETED,
      [`GET ${table}`]: () => ({ body: [] }),
    });
    const { user, router } = showScreen(at);
    await pageTitled(page.name);
    await user.click(button('Delete'));
    const ask = question(`Delete ${page.name}?`);
    await ask.findByText("This can't be undone.");
    await user.click(ask.getByRole('button', { name: `Delete ${one}` }));

    expect(await screen.findByText(`Deleted ${page.name}`)).toBeTruthy();
    expect(router.state.location.pathname).toBe(table);
    expect(sent).toEqual([{ request: `DELETE ${at}`, body: undefined }]);
  });

  it('leaves no way Back to a record that has gone', async () => {
    fakeBackend({
      ...lists,
      'GET /organizations/1': () => ({ body: organizationPage({ contacts: [contact(6, 'Iris Vale')] }) }),
      'GET /contacts/6': () => ({ body: { ...contactPage(), ...contact(6, 'Iris Vale') } }),
      'GET /contacts/6/delete-preview': () => ({
        body: { name: 'Iris Vale', deals: 0, activities_deleted: 0, activities_kept: 0 },
      }),
      'DELETE /contacts/6': () => DELETED,
    });
    const { user, router } = showScreen('/organizations/1');
    await pageTitled('Vantor Energy');
    await user.click(panel('Contacts').getByRole('link', { name: 'Iris Vale' }));
    await pageTitled('Iris Vale');
    await user.click(button('Delete'));
    await question('Delete Iris Vale?').findByText("This can't be undone.");
    await user.click(question('Delete Iris Vale?').getByRole('button', { name: 'Delete contact' }));
    await pageTitled('Contacts');

    await act(() => router.navigate(-1));
    await pageTitled('Vantor Energy');
  });

  it('is refused for an organization with deals, whose links lead to them', async () => {
    const sent = fakeBackend({
      'GET /organizations/1': () => ({ body: organizationPage({ deals: [ROUTERS] }) }),
      'GET /organizations/1/delete-preview': () => ({
        body: { name: 'Vantor Energy', contacts: 0, deals: [{ id: 7, name: 'Depot routers' }] },
      }),
      'GET /deals/7': () => ({ body: dealPage() }),
    });
    const { user, router } = showScreen('/organizations/1');
    await pageTitled('Vantor Energy');
    await user.click(button('Delete'));
    const refusal = await screen.findByRole('dialog', { name: "Vantor Energy can't be deleted yet" });
    await user.click(within(refusal).getByRole('link', { name: 'Depot routers' }));

    await pageTitled('Depot routers');
    expect(router.state.location.pathname).toBe('/deals/7');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(sent).toEqual([]);
  });

  it('returns the keyboard to Delete when it is canceled', async () => {
    const sent = fakeBackend({
      'GET /contacts/5': () => ({ body: contactPage() }),
      'GET /contacts/5/delete-preview': () => ({
        body: { name: 'Joel Vance', deals: 0, activities_deleted: 0, activities_kept: 0 },
      }),
    });
    const { user, router } = showScreen('/contacts/5');
    await pageTitled('Joel Vance');
    await user.click(button('Delete'));
    await user.click(question('Delete Joel Vance?').getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(document.activeElement).toBe(button('Delete')));
    expect(router.state.location.pathname).toBe('/contacts/5');
    expect(sent).toEqual([]);
  });
});
