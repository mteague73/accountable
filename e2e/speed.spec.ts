import { DatabaseSync } from 'node:sqlite';
import type { Page } from '@playwright/test';
import type { App } from './app';
import { expect, test } from './fixtures';
import { card, columnOf, landed } from './pipeline';
import { day, fill, press } from './steps';

const SAMPLE_LIMIT_MS = 1000;
const MANY_LIMIT_MS = 500;

/** Does something, and measures how long until the page shows the result, checked on every frame. */
async function timed(
  page: Page,
  act: () => Promise<unknown>,
  shows: (...args: string[]) => boolean,
  ...args: string[]
) {
  const started = Date.now();
  await act();
  const source = `(${shows.toString()})(...${JSON.stringify(args)}) && Date.now()`;
  const finished = await page.waitForFunction(source, undefined, { polling: 'raf', timeout: 20_000 });
  return Number(await finished.jsonValue()) - started;
}

const mainShows = (text: string) => document.querySelector('main')?.innerText.includes(text) ?? false;
const mainLacks = (text: string) => !document.querySelector('main')?.innerText.includes(text);

/** Checks every time at once, so that a slow one doesn't hide the others. */
function expectWithin(limit: number, times: Record<string, number>) {
  test.info().annotations.push({ type: 'times', description: JSON.stringify(times) });
  console.log(
    Object.entries(times)
      .map(([what, time]) => `      ${String(time).padStart(5)} ms  ${what}`)
      .join('\n'),
  );
  expect(Object.entries(times).filter(([, time]) => time >= limit)).toEqual([]);
}

const SCREENS = [
  ['Dashboard', '/', 'Recent activity'],
  ['Organizations', '/organizations', 'Vantor Energy'],
  ['Contacts', '/contacts', 'Abigail Thorne'],
  ['Deals', '/deals', 'Recipe database'],
  ['Pipeline', '/pipeline', 'Warehouse scanners'],
] as const;

test('with the sample data, every screen opens in under a second', async ({ page }) => {
  const times: Record<string, number> = {};
  for (const [name, address, text] of [
    ...SCREENS,
    ['An organization', '/organizations/1', 'Timeline'],
    ['A contact', '/contacts/1', 'Timeline'],
    ['A deal', '/deals/15', 'Timeline'],
  ] as const) {
    times[`${name}, by its address`] = await timed(
      page,
      () => page.goto(address, { waitUntil: 'commit' }),
      mainShows,
      text,
    );
  }
  for (const [name, , text] of SCREENS) {
    const link = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name });
    times[`${name}, from the menu`] = await timed(page, () => link.click(), mainShows, text);
  }
  expectWithin(SAMPLE_LIMIT_MS, times);
});

test('with the sample data, every change shows in under a second', async ({ page }) => {
  const times: Record<string, number> = {};
  await page.goto('/contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await fill(page, 'Name', 'Aaron Test');
  times['Adding a contact'] = await timed(page, () => press(page, 'Add contact'), mainShows, 'Aaron Test');
  await page.getByRole('button', { name: 'Edit Aaron Test' }).click();
  await fill(page, 'Job title', 'Van driver');
  times['Editing a contact'] = await timed(page, () => press(page, 'Save changes'), mainShows, 'Van driver');
  await page.getByRole('button', { name: 'Delete Aaron Test' }).click();
  const remove = page.getByRole('button', { name: 'Delete contact' });
  times['Deleting a contact'] = await timed(page, () => remove.click(), mainLacks, 'Aaron Test');

  await page.goto('/deals/3');
  const stage = page.getByRole('radio', { name: 'Won' });
  times['Changing a stage'] = await timed(page, () => stage.click(), mainShows, 'to Won');
  await page.goto('/');
  const done = page.getByRole('button', { name: 'Done: Chase the signed renewal' });
  times['Marking a follow-up done'] = await timed(page, () => done.click(), mainLacks, 'Chase the signed renewal');
  expectWithin(SAMPLE_LIMIT_MS, times);
});

const MANY = 3000;

/** Adds records until there are 3,000 of each kind, and returns how many there are. */
function addMany(app: App): number[] {
  const database = new DatabaseSync(app.database);
  try {
    const count = (table: string) => Number(database.prepare(`SELECT count(*) AS n FROM ${table}`).get()!['n']);
    const add = (table: string, record: (n: number) => Record<string, string | number | null>) => {
      for (let n = count(table) + 1; n <= MANY; n++) {
        const values = { id: n, created_at: yesterday, ...record(n) };
        const names = Object.keys(values);
        database
          .prepare(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`)
          .run(...Object.values(values));
      }
    };
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().replace('T', ' ').replace('Z', '000');
    const date = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const statuses = ['lead', 'qualified', 'customer'];
    const stages = [
      ['new', 10],
      ['new', 10],
      ['qualified', 25],
      ['proposal', 50],
      ['negotiation', 75],
      ['won', 100],
      ['lost', 0],
    ] as const;

    database.exec('PRAGMA foreign_keys = ON; BEGIN');
    add('organizations', (n) => ({
      name: `Organization ${n}`,
      website: `org${n}.example`,
      industry: 'Retail',
      notes: `Notes about organization ${n}`,
    }));
    add('contacts', (n) => ({
      name: `Contact ${n}`,
      email: `contact${n}@org${n}.example`,
      phone: '(206) 555-0100',
      job_title: 'Buyer',
      organization_id: n,
      status: statuses[n % statuses.length]!,
    }));
    add('deals', (n) => {
      const [stage, probability] = stages[n % stages.length]!;
      return {
        name: `Deal ${n}`,
        organization_id: n,
        contact_id: n,
        stage,
        value: 1000 + n * 7,
        probability,
        close_date: date(stage === 'won' || stage === 'lost' ? -(n % 360) : (n % 90) - 10),
        position: 1000 + n,
      };
    });
    add('activities', (n) => ({
      type: 'call',
      description: `Spoke about order ${n}`,
      happened_at: yesterday,
      contact_id: n,
      deal_id: n,
      follow_up_date: n % 100 === 0 ? date(3) : null,
      follow_up_done: 0,
    }));
    database.exec('COMMIT');
    return ['organizations', 'contacts', 'deals', 'activities'].map(count);
  } finally {
    database.close();
  }
}

test.describe('with 3,000 of each', () => {
  test.beforeEach(({ app }) => {
    expect(addMany(app)).toEqual([MANY, MANY, MANY, MANY]);
  });

  test('searching and sorting show within half a second', async ({ page }) => {
    const times: Record<string, number> = {};
    for (const [name, address, typed, result] of [
      ['organizations', '/organizations', 'Organization 2718', '1 of 3,000 organizations'],
      ['contacts', '/contacts', 'Contact 2718', '1 of 3,000 contacts'],
      ['deals', '/deals', 'Deal 2718', '1 of 3,000 deals'],
    ] as const) {
      await page.goto(address);
      const all = `3,000 ${name}`;
      await expect(page.getByRole('main')).toContainText(all);
      const box = page.getByRole('searchbox');
      times[`Searching ${name}`] = await timed(page, () => box.fill(typed), mainShows, result);
      times[`Clearing the search of ${name}`] = await timed(
        page,
        () => box.fill(''),
        (text) => document.querySelector('main [role=status]')?.textContent === text,
        all,
      );
      for (const heading of await page.getByRole('columnheader').getByRole('button').allInnerTexts()) {
        const button = page.getByRole('columnheader').getByRole('button', { name: heading });
        const before = (await page.locator('tbody').innerText()) + (await sortOf(page));
        times[`Sorting ${name} by ${heading}`] = await timed(
          page,
          () => button.click(),
          (old) => {
            const sorted = document.querySelector('th[aria-sort]:not([aria-sort=none])');
            return document.querySelector('tbody')!.innerText + sorted?.textContent + sorted?.ariaSort !== old;
          },
          before,
        );
      }
    }
    expectWithin(MANY_LIMIT_MS, times);
  });

  test('a dropped card and the new totals show within half a second', async ({ page }) => {
    const times: Record<string, number> = {};
    await page.goto('/pipeline');
    // The second is dropped low down in a column that's scrolled to its top, so it has further to settle.
    for (const [name, down] of [
      ['Front desk tablets', 260],
      ['Recipe database', 700],
    ] as const) {
      await expect(card(page, name)).toBeVisible();
      const from = (await card(page, name).boundingBox())!;
      const to = (await columnOf(page, 'Proposal').boundingBox())!;
      const header = await columnOf(page, 'Proposal').locator('header').innerText();
      await page.mouse.move(from.x + 60, from.y + 20);
      await page.mouse.down();
      await page.mouse.move(from.x + 70, from.y + 30, { steps: 4 });
      await page.mouse.move(to.x + to.width / 2, to.y + down, { steps: 15 });
      await page.waitForTimeout(300);
      times[`Dropping ${name}`] = await timed(
        page,
        () => page.mouse.up(),
        (dropped, old) => {
          const column = document.querySelector<HTMLElement>('section[aria-label=Proposal]')!;
          const settled = !document.querySelector('[data-rfd-draggable-id][style*="position: fixed"]');
          return settled && column.innerText.includes(dropped!) && column.querySelector('header')!.innerText !== old;
        },
        name,
        header,
      );
      await landed(page);
    }
    // It's saved as well as shown.
    await page.reload();
    await expect(columnOf(page, 'Proposal')).toContainText('Front desk tablets');
    expectWithin(MANY_LIMIT_MS, times);
  });

  test('every screen still opens, and the dashboard still fits', async ({ page }) => {
    const times: Record<string, number> = {};
    for (const [name, address, text] of [
      ['Dashboard', '/', 'Recent activity'],
      ['Organizations', '/organizations', '3,000 organizations'],
      ['Contacts', '/contacts', '3,000 contacts'],
      ['Deals', '/deals', '3,000 deals'],
      ['Pipeline', '/pipeline', 'Warehouse scanners'],
    ] as const) {
      times[name] = await timed(page, () => page.goto(address, { waitUntil: 'commit' }), mainShows, text);
    }
    // The spec sets no limit for this, so it's a loose one.
    expectWithin(3000, times);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(day(0).shown);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
  });
});

const sortOf = (page: Page) =>
  page.evaluate(() => {
    const sorted = document.querySelector('th[aria-sort]:not([aria-sort=none])');
    return `${sorted?.textContent}${sorted?.ariaSort}`;
  });
