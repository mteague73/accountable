import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { card } from './pipeline';
import { fill, message, modeButton, press, saveMode, type Mode } from './steps';

const PAGE_COLOR = { light: 'rgb(240, 244, 245)', dark: 'rgb(4, 35, 46)' };

const BLACK = 'rgb(0, 0, 0)';
const WHITE = 'rgb(255, 255, 255)';
const MIDNIGHT = 'rgb(7, 59, 76)';
const SEA_MIST = 'rgb(205, 216, 219)';
const RAISED = 'rgb(11, 51, 64)';
const WON_SHAPE = 'rgb(143, 179, 193)';

const expectMode = (page: Page, mode: Mode) =>
  expect(page.locator('body')).toHaveCSS('background-color', PAGE_COLOR[mode]);

for (const mode of ['light', 'dark'] as const) {
  test(`a page opens in ${mode} mode before the app's own code runs`, async ({ page }) => {
    await saveMode(page, mode);
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/src/main.tsx*', async (route) => {
      await held;
      await route.continue();
    });

    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.locator('body')).toHaveCSS('background-color', PAGE_COLOR[mode]);
    await expect(page.locator('#root')).toBeEmpty();

    release();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', PAGE_COLOR[mode]);
  });
}

test('it starts in light mode, even on a device set to dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', PAGE_COLOR.light);
});

test('the button switches the whole screen, and the choice is remembered', async ({ page }) => {
  const panel = page.locator('main section').filter({ hasText: 'Follow-ups' });
  const menu = page
    .locator('div')
    .filter({ has: page.getByRole('navigation') })
    .last();

  await page.goto('/');
  await expect(panel).toHaveCSS('background-color', WHITE);
  await modeButton(page, 'dark').click();
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expectMode(page, 'dark');
    await expect(panel).toHaveCSS('background-color', BLACK);
    await expect(panel).toHaveCSS('color', SEA_MIST);
    await expect(menu).toHaveCSS('background-color', MIDNIGHT);
  }

  await modeButton(page, 'light').click();
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expectMode(page, 'light');
    await expect(panel).toHaveCSS('background-color', WHITE);
    await expect(menu).toHaveCSS('background-color', MIDNIGHT);
  }
});

test('the button is on every page, and the mode stays the same between them', async ({ page }) => {
  await page.goto('/');
  await modeButton(page, 'dark').click();
  for (const section of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
    await page.getByRole('navigation').getByRole('link', { name: section }).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(modeButton(page, 'light')).toBeInViewport();
    await expectMode(page, 'dark');
  }
  for (const address of ['/deals/15', '/nothing-here']) {
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(modeButton(page, 'light')).toBeInViewport();
    await expectMode(page, 'dark');
  }
});

test('the button can be reached in a short window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 360 });
  await page.goto('/contacts');
  await modeButton(page, 'dark').click();
  await expectMode(page, 'dark');
});

test('the button works with the keyboard', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).focus();
  await page.keyboard.press('Tab');
  await expect(modeButton(page, 'dark')).toBeFocused();
  await page.keyboard.press('Enter');
  await expectMode(page, 'dark');
  await expect(modeButton(page, 'light')).toBeFocused();
  await page.keyboard.press('Space');
  await expectMode(page, 'light');
});

test('switching keeps the search, the scroll position and an open message', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/contacts?search=a');
  await page.getByRole('button', { name: 'Add contact' }).click();
  await fill(page, 'Name', 'Ada Marsh');
  await press(page, 'Add contact');
  const added = message(page, 'Added Ada Marsh');
  await expect(added).toBeVisible();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  // The wheel scrolls smoothly, so wait for it to stop.
  await page.waitForFunction(async () => {
    const before = window.scrollY;
    await new Promise((resolve) => setTimeout(resolve, 150));
    return window.scrollY === before;
  });
  const scrolled = await page.evaluate(() => window.scrollY);

  await modeButton(page, 'dark').click();
  await expectMode(page, 'dark');
  await expect(added).toBeVisible();
  await expect(page).toHaveURL(/\/contacts\?search=a$/);
  await expect(page.getByRole('searchbox')).toHaveValue('a');
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
});

test('Won in the funnel, and a late card pointed at, have their own dark colors', async ({ page }) => {
  await saveMode(page, 'dark');
  await page.goto('/');
  await expect(page.locator('svg[aria-label^="Sales funnel"] path[fill*="won"]')).toHaveCSS('fill', WON_SHAPE);

  await page.goto('/pipeline');
  const late = card(page, 'Cellar monitoring');
  await expect(late).toHaveCSS('background-color', BLACK);
  await late.hover();
  await expect(late).toHaveCSS('background-color', RAISED);
  await expect(late.getByText(/^\w{3} \d+, \d{4}$/)).toHaveCSS('color', SEA_MIST);
  await expect(late.getByText('Late')).toBeVisible();
});
