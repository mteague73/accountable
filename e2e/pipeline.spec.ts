import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { card, cards, columnOf, heading, landed } from './pipeline';
import { day, fill, form, message, pick, press, row, typeDate } from './steps';

/** Drags a card by mouse to just above another card, or to just below the last one. */
async function drag(page: Page, name: string, to: { stage: string; above?: string }) {
  const from = await card(page, name).boundingBox();
  if (!from) throw new Error(`${name} isn't on the screen`);
  const start = { x: from.x + from.width / 2, y: from.y + 20 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 10, start.y + 10, { steps: 4 });

  const column = await columnOf(page, to.stage).boundingBox();
  const others = columnOf(page, to.stage).getByRole('link');
  const target = to.above ? others.filter({ hasText: to.above }) : others.last();
  const box = (await target.count()) ? await target.boundingBox() : null;
  if (!column) throw new Error(`There's no ${to.stage} column`);
  const x = column.x + column.width / 2;
  // The card is held near its top, and its middle decides where it goes.
  const y = box ? (to.above ? box.y - from.height / 2 + 30 : box.y + box.height) : column.y + 200;
  await page.mouse.move(x, y, { steps: 15 });
  await page.mouse.move(x, y + 1);
  await page.waitForTimeout(300);
  await page.mouse.up();
  await landed(page);
}

test('a card can be dragged to another column, and stays there', async ({ page }) => {
  await page.goto('/pipeline');
  await expect(heading(page, 'New')).toHaveText('New5 deals$76,000Expected $7,600');
  await expect(heading(page, 'Qualified')).toHaveText('Qualified4 deals$147,400Expected $42,650');
  await expect(page.getByRole('main')).toContainText('Open pipeline$560,200Expected revenue$263,575');

  await drag(page, 'Front desk tablets', { stage: 'Qualified', above: 'Claims portal' });
  expect(await cards(page, 'Qualified')).toEqual([
    'Patient booking system',
    'Cellar monitoring',
    'Front desk tablets',
    'Claims portal',
    'Site safety app',
  ]);
  await expect(heading(page, 'New')).toHaveText('New4 deals$66,800Expected $6,680');
  await expect(heading(page, 'Qualified')).toHaveText('Qualified5 deals$156,600Expected $44,950');
  await expect(page.getByRole('main')).toContainText('Open pipeline$560,200Expected revenue$264,955');
  await expect(card(page, 'Front desk tablets')).toContainText('25%');

  await page.reload();
  await expect.poll(() => cards(page, 'Qualified')).toContain('Front desk tablets');
  expect((await cards(page, 'Qualified')).indexOf('Front desk tablets')).toBe(2);

  await page.goto('/deals');
  await expect(row(page, 'Front desk tablets')).toContainText('Qualified');
  await expect(row(page, 'Front desk tablets')).toContainText('25%');
});

test('a card can be dragged within its column, which changes only its place', async ({ page }) => {
  await page.goto('/pipeline');
  await drag(page, 'Plant maintenance plan', { stage: 'Proposal' });
  const order = ['Design file storage', 'Field crew phones', 'Online ordering', 'Plant maintenance plan'];
  expect(await cards(page, 'Proposal')).toEqual(order);
  await expect(heading(page, 'Proposal')).toHaveText('Proposal4 deals$153,300Expected $73,750');

  await page.reload();
  await expect.poll(() => cards(page, 'Proposal')).toEqual(order);
  await page.getByRole('link', { name: 'Plant maintenance plan' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Plant maintenance plan' })).toBeVisible();
  // It had these two already.
  await expect(page.getByRole('listitem').filter({ hasText: 'Moved from' })).toHaveCount(2);
});

test('winning a deal sets its close date to today, which can be changed from the message', async ({ page }) => {
  await page.goto('/pipeline');
  await drag(page, 'Room booking upgrade', { stage: 'Won', above: 'Stock control system' });
  const changed = `Moved to Won. Close date changed from ${day(22).shown} to ${day(0).shown}.`;
  await expect(message(page, changed)).toBeVisible();
  const won = card(page, 'Room booking upgrade');
  await expect(won).toContainText('100%');
  await expect(won).toContainText(day(0).shown);

  await message(page, changed).getByRole('button', { name: 'Edit' }).click();
  await typeDate(page, 'Close date', day(-2).typed);
  await press(page, 'Save changes');
  await expect(won).toContainText(day(-2).shown);

  // Going back to an open stage keeps that date, so now it's late.
  await drag(page, 'Room booking upgrade', { stage: 'Negotiation', above: 'Clinic records move' });
  await expect(won).toContainText('75%');
  await expect(won).toContainText(day(-2).shown);
  await expect(won).toContainText('Late');
});

test('a deal added in a column starts at its stage, at the top', async ({ page }) => {
  await page.goto('/pipeline');
  await page.getByRole('button', { name: 'Add deal in Lost' }).click();
  await expect(form(page).getByRole('button', { name: 'Stage' })).toContainText('Lost');
  await fill(page, 'Name', 'Canteen tablets');
  await pick(page, 'Organization', 'thorn', 'Thornbury Schools');
  await fill(page, 'Value', '4000');
  await press(page, 'Add deal');
  await expect.poll(async () => (await cards(page, 'Lost'))[0]).toBe('Canteen tablets');
  await expect(card(page, 'Canteen tablets')).toContainText(day(0).shown);
  await expect(heading(page, 'Lost')).toContainText('6 deals$131,500Expected $0');
});

test('only open deals past their close date have the Late tag', async ({ page }) => {
  await page.goto('/pipeline');
  await expect(card(page, 'Support plan renewal')).toContainText(`${day(-15).shown}Late`);
  await expect(card(page, 'Route planning')).not.toContainText('Late');
  await expect(columnOf(page, 'Won')).not.toContainText('Late');
});

test("a move that can't be saved goes back, with a message", async ({ page, expectProblems }) => {
  expectProblems(/500/);
  await page.goto('/pipeline');
  const before = await cards(page, 'New');
  const figures = await heading(page, 'New').textContent();
  await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: '' }));
  await drag(page, 'Recipe database', { stage: 'Proposal' });
  await expect(
    message(
      page,
      "Recipe database couldn't be moved. Can't reach Accountable. Check it's still running, then try again.",
    ),
  ).toBeVisible();
  expect(await cards(page, 'New')).toEqual(before);
  await expect(heading(page, 'New')).toHaveText(figures!);
});

test('quick moves are all kept, in the order they were made', async ({ page }) => {
  await page.goto('/pipeline');
  // Slow replies, so the second and third are made before the first is saved.
  await page.route('**/api/deals/*/move', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await drag(page, 'Warehouse scanners', { stage: 'Negotiation', above: 'Route planning' });
  await drag(page, 'Store network upgrade', { stage: 'Negotiation', above: 'Route planning' });
  await drag(page, 'Staff training days', { stage: 'Negotiation', above: 'Warehouse scanners' });
  const order = await cards(page, 'Negotiation');
  expect(order).toEqual(expect.arrayContaining(['Warehouse scanners', 'Store network upgrade', 'Staff training days']));
  expect(order.indexOf('Staff training days')).toBe(order.indexOf('Warehouse scanners') - 1);
  await page.waitForResponse((reply) => reply.url().endsWith('/api/deals') && reply.request().method() === 'GET');
  expect(await cards(page, 'Negotiation')).toEqual(order);
  await page.reload();
  await expect.poll(() => cards(page, 'Negotiation')).toEqual(order);
});
