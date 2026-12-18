import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { day, fill, press, typeDate } from './steps';

const figure = (page: Page, name: string) =>
  page
    .getByRole('main')
    .locator('dl > div, dl')
    .filter({ has: page.getByText(name, { exact: true }) })
    .last();

/** The figures in a chart's text table, by their row's name. */
async function table(page: Page, name: string): Promise<Record<string, string[]>> {
  const rows = await page.getByRole('table', { name }).getByRole('row').all();
  const entries = await Promise.all(
    rows
      .slice(1)
      .map(async (row) => [await row.getByRole('rowheader').innerText(), await row.getByRole('cell').allInnerTexts()]),
  );
  return Object.fromEntries(entries);
}

const month = (ago: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - ago, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
};

test('shows the sample data, with the same open figures as the pipeline', async ({ page }) => {
  await page.goto('/');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    `${today}, ${day(0).shown}. 4 follow-ups are overdue and 3 deals are running late.`,
  );
  await expect(figure(page, 'Revenue won this month')).toContainText('$61,000Last month $92,000');
  await expect(figure(page, 'Deals won this month')).toContainText('1Last month 3');
  await expect(figure(page, 'Open pipeline')).toContainText('$560,20017 open deals');
  await expect(figure(page, 'Expected revenue')).toContainText('$263,575');

  expect(await table(page, 'Open pipeline by stage')).toEqual({
    New: ['5', '$76,000', '$7,600'],
    Qualified: ['4', '$147,400', '$42,650'],
    Proposal: ['4', '$153,300', '$73,750'],
    Negotiation: ['4', '$183,500', '$139,575'],
  });
  expect(await table(page, 'Sales funnel')).toEqual({
    New: ['$1,265,700', '100%'],
    Qualified: ['$1,181,200', '93%'],
    Proposal: ['$1,021,800', '81%'],
    Negotiation: ['$797,500', '63%'],
    Won: ['$578,000', '46%'],
  });
  const revenue = await table(page, 'Revenue won each month');
  expect(Object.keys(revenue)).toHaveLength(12);
  expect([revenue[month(0)], revenue[month(1)]]).toEqual([['$61,000'], ['$92,000']]);

  await page.goto('/pipeline');
  await expect(page.getByRole('main')).toContainText('Open pipeline$560,200Expected revenue$263,575');
});

test('winning a deal changes the figures', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('main').getByRole('link', { name: 'Clinic records move' }).click();
  await page.getByRole('radio', { name: 'Won' }).click();
  await expect(page.getByRole('radio', { name: 'Won' })).toBeChecked();

  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Dashboard' }).click();
  // $61,000 and $72,000.
  await expect(figure(page, 'Revenue won this month')).toContainText('$133,000');
  await expect(figure(page, 'Deals won this month')).toContainText('2Last month 3');
  await expect(figure(page, 'Open pipeline')).toContainText('$488,20016 open deals');
  expect((await table(page, 'Sales funnel'))['Won']).toEqual(['$650,000', '51%']);
  expect((await table(page, 'Deals won each month'))[month(0)]).toEqual(['2 deals']);
  await expect(page.getByRole('group', { name: 'Recent activity' })).toContainText('Moved from Negotiation to Won');

  await page.goto('/pipeline');
  await expect(page.getByRole('main')).toContainText('Open pipeline$488,200Expected revenue$209,575');
});

test('a late deal moved to a later date is no longer counted as late', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('button', { name: 'Edit Cellar monitoring' }).click();
  await typeDate(page, 'Close date', day(30).typed);
  await press(page, 'Save changes');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('2 deals are running late.');
});

test('a new follow-up shows on the dashboard, soonest first', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('main').getByRole('link', { name: 'Keiko Arnett' }).click();
  await page.getByRole('button', { name: 'Log activity' }).first().click();
  await fill(page, 'Description', 'Wants a van for the south depot');
  await typeDate(page, 'Follow-up date', day(-20).typed);
  await press(page, 'Log activity');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('5 follow-ups are overdue');
  const first = page.getByRole('group', { name: 'Follow-ups' }).getByRole('listitem').first();
  await expect(first).toContainText('Wants a van for the south depot');
  await expect(first).toContainText(day(-20).shown);
  await first.getByRole('link', { name: 'Keiko Arnett' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Keiko Arnett' })).toBeVisible();
});

test("the arrow keys go through a chart's figures", async ({ page }) => {
  await page.goto('/');
  const said = (text: string) => expect(page.getByRole('status').filter({ hasText: text })).toBeVisible();
  await page.getByRole('application', { name: /^Revenue won each month/ }).focus();
  await page.keyboard.press('ArrowRight');
  await said(`${month(10)}Revenue won $28,500`);

  await page.getByRole('application', { name: /^Open pipeline by stage/ }).focus();
  await page.keyboard.press('ArrowDown');
  await said('Qualified, 4 dealsTotal value $147,400Expected revenue $42,650');
  await page.keyboard.press('ArrowUp');
  await said('New, 5 dealsTotal value $76,000');

  await page.getByRole('application', { name: /^Sales funnel/ }).focus();
  await page.keyboard.press('ArrowRight');
  await said('Reached QualifiedValue $1,181,200Of the first stage 93%');
});

test('pointing at a chart shows its figures', async ({ page }) => {
  await page.goto('/');
  const chart = page.getByRole('application', { name: /^Deals won each month/ });
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width - 12, box.y + box.height / 2);
  await expect(page.getByRole('status').filter({ hasText: month(0) })).toBeVisible();
});

test('fits a 1440 by 900 window without scrolling the page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('group', { name: 'Recent activity' })).toBeVisible();
  const { down, across } = await page.evaluate(() => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    across: document.documentElement.scrollWidth - window.innerWidth,
  }));
  expect([down, across]).toEqual([0, 0]);
  // The lists scroll inside their panels, by keyboard too.
  const list = page.getByRole('group', { name: 'Follow-ups' });
  await list.focus();
  await page.keyboard.press('End');
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
});
