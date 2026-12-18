import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { fill, form, message, pick, press, row } from './steps';

const CANT_REACH = "Can't reach Accountable. Check it's still running, then try again.";

// What Chrome and Vite write in the console while nothing answers.
const NOTHING_ANSWERS = [/Failed to load resource/, /WebSocket/, /\[vite\]/, /ERR_CONNECTION/];

const menu = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name }).click();

test('a half-filled form keeps its text when Accountable stops, and saves when it starts again', async ({
  page,
  app,
  expectProblems,
}) => {
  test.setTimeout(120_000);
  expectProblems(...NOTHING_ANSWERS);
  await page.goto('/contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await fill(page, 'Name', 'Wendell Okafor');
  await fill(page, 'Email', 'wendell@ashgrove.example');
  await pick(page, 'Organization', 'vant', 'Vantor Energy');

  await app.stop();
  await press(page, 'Add contact');
  await expect(form(page).getByRole('alert')).toContainText(CANT_REACH);
  await expect(form(page).getByRole('textbox', { name: 'Name' })).toHaveValue('Wendell Okafor');

  await app.start();
  // Long enough for Vite's page to notice, which would usually reload it.
  await page.waitForTimeout(3000);
  await expect(form(page).getByRole('textbox', { name: 'Name' })).toHaveValue('Wendell Okafor');
  await expect(form(page).getByRole('textbox', { name: 'Email' })).toHaveValue('wendell@ashgrove.example');
  await expect(form(page).getByRole('combobox', { name: 'Organization' })).toHaveValue('Vantor Energy');
  await press(page, 'Add contact');
  await expect(message(page, 'Added Wendell Okafor')).toBeVisible();
  await expect(row(page, 'Wendell Okafor')).toHaveCount(1);
});

test('a screen that can\'t load says so, and "Try again" loads it', async ({ page, app, expectProblems }) => {
  test.setTimeout(120_000);
  expectProblems(...NOTHING_ANSWERS);
  await page.goto('/organizations');
  await expect(row(page, 'Vantor Energy')).toBeVisible();

  await app.stop();
  for (const section of ['Dashboard', 'Contacts', 'Deals', 'Pipeline']) {
    await menu(page, section);
    await expect(page.getByRole('alert')).toContainText(CANT_REACH);
  }
  // What was already loaded stays, with the same message.
  await menu(page, 'Organizations');
  await expect(page.getByRole('alert')).toContainText(CANT_REACH);
  await expect(row(page, 'Vantor Energy')).toBeVisible();
  await row(page, 'Vantor Energy').getByRole('link', { name: 'Vantor Energy' }).click();
  await expect(page.getByRole('alert')).toContainText(CANT_REACH);

  await app.start();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Vantor Energy' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test("a delete that can't be saved says so, and the record stays", async ({ page, expectProblems }) => {
  expectProblems(/500/);
  await page.goto('/deals');
  await page.route('**/api/deals/*', (route) =>
    route.request().method() === 'DELETE' ? route.fulfill({ status: 500, body: '' }) : route.continue(),
  );
  await page.getByRole('button', { name: 'Delete Order forms' }).click();
  await page.getByRole('button', { name: 'Delete deal' }).click();
  await expect(page.getByText(CANT_REACH)).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(row(page, 'Order forms')).toBeVisible();
});

test("an Undo that can't be saved says so, even on another screen", async ({ page, expectProblems }) => {
  expectProblems(/500/);
  await page.goto('/');
  await page.getByRole('button', { name: 'Done: Chase the signed renewal' }).click();
  await expect(message(page, 'Marked done')).toBeVisible();
  await menu(page, 'Contacts');
  await expect(row(page, 'Abigail Thorne')).toBeVisible();

  await page.route('**/api/activities/*', (route) => route.fulfill({ status: 500, body: '' }));
  await message(page, 'Marked done').getByRole('button', { name: 'Undo' }).click();
  await expect(message(page, CANT_REACH)).toBeVisible();
});

test('a slow screen says it is loading', async ({ page }) => {
  for (const [address, request] of [
    ['/', 'dashboard'],
    ['/organizations', 'organizations'],
    ['/contacts', 'contacts'],
    ['/deals', 'deals'],
    ['/pipeline', 'deals'],
    ['/deals/1', 'deals/1'],
  ] as const) {
    let answer = () => {};
    const held = new Promise<void>((resolve) => (answer = resolve));
    await page.route(`**/api/${request}`, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(address);
    await expect(page.getByRole('status').filter({ hasText: 'Loading...' })).toBeVisible();
    answer();
    await expect(page.getByText('Loading...')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.unrouteAll({ behavior: 'wait' });
  }
});

test('a record that has gone has a page that says so', async ({ page, expectProblems }) => {
  expectProblems(/404/);
  for (const [section, one] of [
    ['organizations', 'organization'],
    ['contacts', 'contact'],
    ['deals', 'deal'],
  ] as const) {
    await page.goto(`/${section}/99999`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(one);
    await page.getByRole('main').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/${section}$`));
  }
});

test('a screen that breaks says so, and the others still work', async ({ page, expectProblems }) => {
  expectProblems(/./);
  await page.route('**/api/dashboard', (route) => route.fulfill({ json: {} }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'This screen stopped working' })).toBeVisible();
  await menu(page, 'Contacts');
  await expect(row(page, 'Abigail Thorne')).toBeVisible();
  await menu(page, 'Dashboard');
  await page.unrouteAll();
  await page.getByRole('button', { name: 'Refresh the page' }).click();
  await expect(page.getByRole('group', { name: 'Follow-ups' })).toBeVisible();
});

test('with nothing in it, every section says what belongs there', async ({ page }) => {
  const nothing = { count: 0, value: 0, expected: 0 };
  await page.route(/\/api\/(organizations|contacts|deals)$/, (route) => route.fulfill({ json: [] }));
  await page.route('**/api/dashboard', async (route) => {
    const reply = await (await route.fetch()).json();
    await route.fulfill({
      json: {
        ...reply,
        late_deals: 0,
        months: reply.months.map((month: object) => ({ ...month, revenue: 0, count: 0 })),
        open: nothing,
        stages: reply.stages.map(({ stage }: { stage: string }) => ({ stage, ...nothing })),
        funnel: reply.funnel.map(({ stage }: { stage: string }) => ({ stage, value: 0, percent: 0 })),
        follow_ups: { overdue: [], upcoming: [] },
        recent: [],
      },
    });
  });
  for (const [address, text, button] of [
    ['/', 'show here once you add deals', 'Add deal'],
    ['/organizations', '', 'Add organization'],
    ['/contacts', '', 'Add contact'],
    ['/deals', '', 'Add deal'],
    ['/pipeline', 'Your deals go here as cards', 'Add deal'],
  ] as const) {
    await page.goto(address);
    const main = page.getByRole('main');
    await expect(main).toContainText(text);
    await expect(main.getByRole('table')).toHaveCount(0);
    await main.getByRole('button', { name: button }).last().click();
    await expect(form(page)).toBeVisible();
  }
});
