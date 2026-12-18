import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contact, deal, fakeBackend, organization, showDialog } from '../testing/app';
import { ActivityForm } from './ActivityForm';
import { ContactForm } from './ContactForm';
import { DealForm } from './DealForm';
import { OrganizationForm } from './OrganizationForm';

const VANTOR = organization(1, 'Vantor Energy', { industry: 'Energy' });
const JOEL = contact(5, 'Joel Vance', { organization: VANTOR });
const ROUTERS = deal(7, 'Depot routers', { contact: JOEL, value: 5000, probability: 40, close_date: '2027-02-10' });

const lists = {
  'GET /organizations': () => ({ body: [VANTOR, organization(2, 'Tamarack Foods')] }),
  'GET /contacts': () => ({ body: [contact(4, 'Abigail Thorne'), JOEL] }),
  'GET /deals': () => ({ body: [ROUTERS] }),
};

const form = () => within(screen.getByRole('dialog'));
const box = (name: string | RegExp) => form().getByRole<HTMLInputElement>('textbox', { name });
const picker = (name: string | RegExp) => form().getByRole<HTMLInputElement>('combobox', { name });
const press = (name: string) => form().getByRole('button', { name });
const closeDate = () =>
  within(form().getByRole('group', { name: /Close date/ }))
    .getAllByRole('spinbutton')
    .map((part) => part.textContent)
    .join('/');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T18:30:20Z') });
  // jsdom gives everything no size, and the pickers only draw the choices in view.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function chooseStage(user: Awaited<ReturnType<typeof showDialog>>, name: string) {
  await user.click(form().getByRole('button', { name: /Stage/ }));
  await user.click(screen.getByRole('option', { name }));
}

describe('the deal form', () => {
  it("fills in a new deal's usual probability for its stage, which can then be changed", async () => {
    const sent = fakeBackend({ ...lists, 'POST /deals': () => ({ body: deal(8, 'Night radios') }) });
    const user = await showDialog((close) => <DealForm close={close} />);
    expect(box(/Probability/).value).toBe('10%');

    await chooseStage(user, 'Proposal');
    expect(box(/Probability/).value).toBe('50%');
    await user.clear(box(/Probability/));
    await user.type(box(/Probability/), '65');

    await user.type(box(/Name/), '  Night radios ');
    await user.type(picker(/Organization/), 'vant');
    await user.click(screen.getByRole('option', { name: /Vantor Energy/ }));
    await user.type(box(/Value/), '12500');
    await user.click(form().getAllByRole('spinbutton')[0]!);
    await user.keyboard('03012027');
    await user.click(press('Add deal'));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent).toEqual([
      {
        request: 'POST /deals',
        body: {
          name: 'Night radios',
          organization_id: 1,
          contact_id: null,
          stage: 'proposal',
          value: 12500,
          probability: 65,
          close_date: '2027-03-01',
        },
      },
    ]);
    expect(screen.getByRole('link', { name: 'Night radios' }).getAttribute('href')).toBe('/deals/8');
  });

  it('sets the date of a won deal to today, and an earlier one can be typed', async () => {
    const sent = fakeBackend({ ...lists, 'PATCH /deals/7': () => ({ body: ROUTERS }) });
    const user = await showDialog((close) => <DealForm deal={ROUTERS} close={close} />);
    expect([box(/Probability/).value, closeDate()]).toEqual(['40%', '2/10/2027']);

    await chooseStage(user, 'Won');
    expect([box(/Probability/).value, closeDate()]).toEqual(['100%', '12/16/2026']);
    expect(box(/Probability/).disabled).toBe(true);

    await user.click(form().getAllByRole('spinbutton')[1]!);
    await user.keyboard('11');
    await user.click(press('Save changes'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toMatchObject({ stage: 'won', probability: 100, close_date: '2026-12-11' });
  });

  it('brings back what the deal had when its own stage is chosen again', async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <DealForm deal={ROUTERS} close={close} />);
    await chooseStage(user, 'Lost');
    expect([box(/Probability/).value, closeDate()]).toEqual(['0%', '12/16/2026']);
    await chooseStage(user, 'New');
    expect([box(/Probability/).value, closeDate()]).toEqual(['40%', '2/10/2027']);
  });

  it('keeps everything that was typed, whichever stages are chosen', async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <DealForm close={close} />);
    await user.type(box(/Name/), 'Night radios');
    await user.type(picker(/Organization/), 'vant');
    await user.click(screen.getByRole('option', { name: /Vantor Energy/ }));
    await user.type(box(/Value/), '12500');
    await user.click(form().getAllByRole('spinbutton')[0]!);
    await user.keyboard('03012027');
    const typed = () => [box(/Name/).value, picker(/Organization/).value, box(/Value/).value, closeDate()];
    const everything = ['Night radios', 'Vantor Energy', '$12,500', '3/1/2027'];
    expect(typed()).toEqual(everything);

    await chooseStage(user, 'Proposal');
    expect(typed()).toEqual(everything);
    await chooseStage(user, 'New');
    expect(typed()).toEqual(everything);

    // Won fills in today's date, and the typed one comes back with an open stage.
    for (const open of ['Proposal', 'New']) {
      await chooseStage(user, 'Won');
      expect(closeDate()).toBe('12/16/2026');
      await chooseStage(user, open);
      expect(typed()).toEqual(everything);
    }
  });

  it('keeps the close date of a won deal that is opened again', async () => {
    fakeBackend(lists);
    const won = { ...ROUTERS, stage: 'won' as const, probability: 100, close_date: '2026-11-03' };
    const user = await showDialog((close) => <DealForm deal={won} close={close} />);
    await chooseStage(user, 'Negotiation');
    expect([box(/Probability/).value, closeDate()]).toEqual(['75%', '11/3/2026']);
    await chooseStage(user, 'Won');
    expect([box(/Probability/).value, closeDate()]).toEqual(['100%', '11/3/2026']);
  });

  it('shows each problem beside its field and sends nothing', async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <DealForm close={close} />);
    await user.click(press('Add deal'));

    const described = (field: HTMLElement) =>
      (field.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(' ');
    expect(described(box(/Name/))).toContain('Enter a name.');
    expect(described(picker(/Organization/))).toContain('Choose an organization.');
    expect(described(box(/Value/))).toContain('Enter the value in whole dollars, zero or more.');
    expect(described(form().getAllByRole('spinbutton')[0]!)).toContain('Enter a close date.');
    expect(document.activeElement).toBe(box(/Name/));
    expect(sent).toEqual([]);

    await user.type(box(/Name/), 'N');
    expect(form().queryByText('Enter a name.')).toBeNull();
  });

  it('never drops a decimal point, which would make 18500.00 into $1,850,000', async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <DealForm deal={ROUTERS} close={close} />);
    const retype = async (name: RegExp, text: string) => {
      await user.clear(box(name));
      await user.type(box(name), text);
      await user.tab();
      return box(name).value;
    };
    expect(await retype(/Value/, '18500.00')).toBe('$18,500');
    expect(await retype(/Probability/, '40.0')).toBe('40%');

    // Parts of a dollar or of a percent are refused, and not rounded without saying so.
    expect(await retype(/Value/, '12500.75')).toBe('$12,500.75');
    expect(await retype(/Probability/, '7.5')).toBe('7.5%');
    await user.click(press('Save changes'));
    expect(form().getByText('Enter the value in whole dollars, zero or more.')).toBeTruthy();
    expect(form().getByText('Enter a whole number from 0 to 100.')).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it('refuses a close date after today on a lost deal', async () => {
    const sent = fakeBackend(lists);
    const lost = { ...ROUTERS, stage: 'lost' as const, probability: 0, close_date: '2026-12-10' };
    const user = await showDialog((close) => <DealForm deal={lost} close={close} />);
    await user.click(form().getAllByRole('spinbutton')[1]!);
    await user.keyboard('17');
    await user.click(press('Save changes'));
    expect(form().getByText("The close date of a lost deal can't be after today.")).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it("lists the organization's own contacts first", async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <DealForm deal={{ ...ROUTERS, contact: null }} close={close} />);
    await user.click(within(picker(/Main contact/).parentElement!).getByRole('button'));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Joel VanceVantor Energy',
      'Abigail Thorne',
    ]);
  });
});

describe('saving', () => {
  it('keeps what was typed when the app has stopped, and it can be saved later', async () => {
    let isRunning = false;
    const sent = fakeBackend({
      ...lists,
      'POST /contacts': () => (isRunning ? { body: contact(9, 'Iris Vale') } : 'down'),
    });
    const user = await showDialog((close) => <ContactForm close={close} />);
    await user.type(box(/Name/), 'Iris Vale');
    await user.type(box(/Email/), 'iris@vale.example');
    await user.click(press('Add contact'));

    await waitFor(() => expect(form().getByRole('alert').textContent).toContain("Can't reach Accountable."));
    expect([box(/Name/).value, box(/Email/).value]).toEqual(['Iris Vale', 'iris@vale.example']);

    isRunning = true;
    await user.click(press('Add contact'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent).toHaveLength(2);
  });

  it("shows the backend's problems beside their fields, and keeps what was typed", async () => {
    fakeBackend({
      ...lists,
      'POST /organizations': () => ({
        status: 422,
        body: { errors: { website: 'Enter a web address like acme.com.' } },
      }),
    });
    const user = await showDialog((close) => <OrganizationForm close={close} />);
    await user.type(box(/Name/), 'Quillon Software');
    await user.type(box(/Website/), 'quillon.example');
    await user.click(press('Add organization'));
    await waitFor(() => expect(form().getByText('Enter a web address like acme.com.')).toBeTruthy());
    expect(box(/Website/).value).toBe('quillon.example');
    expect(document.activeElement).toBe(box(/Website/));
  });

  it('checks email and web addresses before sending them', async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <ContactForm close={close} />);
    await user.type(box(/Name/), 'Iris Vale');
    await user.type(box(/Email/), 'iris at vale');
    await user.click(press('Add contact'));
    expect(form().getByText('Enter an email address like name@acme.com.')).toBeTruthy();
    expect(sent).toEqual([]);
  });
});

describe('choosing a record by typing its name', () => {
  it('takes the whole name as choosing it', async () => {
    const sent = fakeBackend({ ...lists, 'POST /contacts': () => ({ body: contact(9, 'Iris Vale') }) });
    const user = await showDialog((close) => <ContactForm close={close} />);
    await user.type(box(/Name/), 'Iris Vale');
    await user.type(picker(/Organization/), 'vantor energy');
    await user.click(press('Add contact'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toMatchObject({ organization_id: 1 });
  });

  it("keeps text that isn't a name, and says so instead of saving without it", async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <ContactForm close={close} />);
    await user.type(box(/Name/), 'Iris Vale');
    await user.type(picker(/Organization/), 'vant');
    await user.tab();
    await user.click(press('Add contact'));
    expect(form().getByText('Choose one from the list.')).toBeTruthy();
    expect(picker(/Organization/).value).toBe('vant');
    expect(sent).toEqual([]);
  });

  it('can be cleared', async () => {
    const sent = fakeBackend({ ...lists, 'PATCH /contacts/5': () => ({ body: JOEL }) });
    const user = await showDialog((close) => <ContactForm contact={JOEL} close={close} />);
    await waitFor(() => expect(picker(/Organization/).value).toBe('Vantor Energy'));
    await user.clear(picker(/Organization/));
    await user.tab();
    await user.click(press('Save changes'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toMatchObject({ organization_id: null });
  });
});

describe('the activity form', () => {
  it('starts as a note, now, linked to the record it was opened from', async () => {
    const sent = fakeBackend({ ...lists, 'POST /activities': () => ({ body: {} }) });
    const user = await showDialog((close) => <ActivityForm contactId={5} close={close} />);
    await waitFor(() => expect(picker(/Contact/).value).toBe('Joel Vance'));
    await user.type(box(/Description/), 'Asked for a quote');
    await user.click(press('Log activity'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toEqual({
      type: 'note',
      description: 'Asked for a quote',
      happened_at: '2026-12-16T18:30:00.000Z',
      contact_id: 5,
      deal_id: null,
      follow_up_date: null,
      follow_up_done: false,
    });
  });

  it('needs a contact or a deal', async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <ActivityForm contactId={5} close={close} />);
    await waitFor(() => expect(picker(/Contact/).value).toBe('Joel Vance'));
    await user.type(box(/Description/), 'Asked for a quote');
    await user.clear(picker(/Contact/));
    await user.tab();
    await user.click(press('Log activity'));
    expect(form().getByText('Choose a contact, a deal or both.')).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it("suggests a deal's main contact first without filling it in", async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <ActivityForm dealId={7} close={close} />);
    await waitFor(() => expect(picker(/Deal/).value).toBe('Depot routers'));
    expect(picker(/Contact/).value).toBe('');
    await user.click(within(picker(/Contact/).parentElement!).getByRole('button'));
    expect(screen.getAllByRole('option')[0]!.textContent).toBe('Joel VanceVantor Energy');
  });

  it("can't mark a follow-up done without a date", async () => {
    fakeBackend(lists);
    await showDialog((close) => <ActivityForm dealId={7} close={close} />);
    expect(form().getByRole<HTMLInputElement>('checkbox', { name: 'Follow-up done' }).disabled).toBe(true);
  });
});

describe('a date with only part of it filled in', () => {
  const date = (name: RegExp) => within(form().getByRole('group', { name }));
  const part = (name: RegExp, index: number) => date(name).getAllByRole('spinbutton')[index]!;
  const shown = (name: RegExp) =>
    date(name)
      .getAllByRole('spinbutton')
      .map((each) => each.textContent)
      .join('/');

  it('is refused as a follow-up, which used to be saved without it', async () => {
    const sent = fakeBackend({ ...lists, 'POST /activities': () => ({ body: {} }) });
    const user = await showDialog((close) => <ActivityForm contactId={5} close={close} />);
    await user.type(box(/Description/), 'Call back before the holidays');
    await user.click(part(/Follow-up date/, 0));
    await user.keyboard('1220');
    await user.click(press('Log activity'));
    expect(form().getByText('Enter a date for the follow-up.')).toBeTruthy();
    expect(shown(/Follow-up date/)).toBe('12/20/yyyy');
    expect(sent).toEqual([]);

    await user.click(part(/Follow-up date/, 2));
    await user.keyboard('2026');
    expect(form().queryByText('Enter a date for the follow-up.')).toBeNull();
    await user.click(press('Log activity'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toMatchObject({ follow_up_date: '2026-12-20' });
  });

  it('is refused as a close date, which used to be saved as another day', async () => {
    const sent = fakeBackend({ ...lists, 'PATCH /deals/7': () => ({ body: ROUTERS }) });
    const user = await showDialog((close) => <DealForm deal={ROUTERS} close={close} />);
    await user.click(part(/Close date/, 1));
    await user.keyboard('{Backspace}{Backspace}');
    expect(closeDate()).toBe('2/dd/2027');
    // Changing something else doesn't bring back the day that was cleared.
    await user.type(box(/Name/), ' and masts');
    expect(closeDate()).toBe('2/dd/2027');
    await user.click(press('Save changes'));
    expect(form().getByText('Enter a close date.')).toBeTruthy();
    expect(sent).toEqual([]);

    // Feb 1 is what it was for a moment, when one digit of the 10 had gone.
    await user.click(part(/Close date/, 1));
    await user.keyboard('01');
    await user.click(press('Save changes'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toMatchObject({ close_date: '2027-02-01' });
  });

  it('can be finished from the calendar', async () => {
    const sent = fakeBackend({ ...lists, 'PATCH /deals/7': () => ({ body: ROUTERS }) });
    const user = await showDialog((close) => <DealForm deal={ROUTERS} close={close} />);
    await user.click(part(/Close date/, 1));
    await user.keyboard('{Backspace}{Backspace}');
    await user.click(date(/Close date/).getByRole('button'));
    await user.click(screen.getByRole('button', { name: /February 1, 2027/ }));
    expect(closeDate()).toBe('2/1/2027');
    await user.click(press('Save changes'));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.body).toMatchObject({ close_date: '2027-02-01' });
  });

  it('is refused as the time something happened', async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <ActivityForm contactId={5} close={close} />);
    await user.type(box(/Description/), 'Asked for a quote');
    await user.click(part(/When it happened/, 1));
    await user.keyboard('{Backspace}{Backspace}');
    await user.click(press('Log activity'));
    expect(form().getByText('Enter when it happened.')).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it('counts as a change, so closing asks first, until all of it is cleared', async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <ActivityForm contactId={5} close={close} />);
    await user.click(part(/Follow-up date/, 0));
    await user.keyboard('12');
    await user.click(press('Cancel'));
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(shown(/Follow-up date/)).toBe('12/dd/yyyy');

    await user.click(part(/Follow-up date/, 0));
    await user.keyboard('{Backspace}{Backspace}');
    expect(shown(/Follow-up date/)).toBe('mm/dd/yyyy');
    await user.click(press('Cancel'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it("gives way to today's date for Won, and has to be typed again at an open stage", async () => {
    const sent = fakeBackend(lists);
    const user = await showDialog((close) => <DealForm deal={ROUTERS} close={close} />);
    await user.click(part(/Close date/, 1));
    await user.keyboard('{Backspace}{Backspace}');
    await chooseStage(user, 'Proposal');
    expect(closeDate()).toBe('2/dd/2027');
    await chooseStage(user, 'Won');
    expect(closeDate()).toBe('12/16/2026');
    await chooseStage(user, 'Proposal');
    expect(closeDate()).toBe('mm/dd/yyyy');
    await user.click(press('Save changes'));
    expect(form().getByText('Enter a close date.')).toBeTruthy();
    expect(sent).toEqual([]);
  });
});

describe('closing', () => {
  it('asks first when something was typed', async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <OrganizationForm organization={VANTOR} close={close} />);
    await user.type(box(/Name/), ' Group');
    await user.keyboard('{Escape}');

    const question = within(screen.getByRole('alertdialog', { name: 'Discard your changes?' }));
    await user.click(question.getByRole('button', { name: 'Keep editing' }));
    expect(box(/Name/).value).toBe('Vantor Energy Group');

    await user.click(press('Cancel'));
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it("doesn't ask when nothing was changed", async () => {
    fakeBackend(lists);
    const user = await showDialog((close) => <OrganizationForm organization={VANTOR} close={close} />);
    await user.type(box(/Name/), 'X{Backspace}');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog', { name: 'Discard your changes?' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
