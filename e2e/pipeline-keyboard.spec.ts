import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { card, cards, heading, landed } from './pipeline';
import { day, form, message, press, typeDate } from './steps';

/** Presses a key and gives the card time to slide, as a person would. */
async function keys(page: Page, ...pressed: string[]) {
  for (const key of pressed) {
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  }
}

/** What was last said to screen readers about the move. */
const said = (page: Page) => page.locator('[id^="rfd-announcement"]');

test('a card can be moved with only the keyboard', async ({ page }) => {
  await page.goto('/pipeline');
  await expect(card(page, 'Warehouse scanners')).toBeVisible();
  // The first card comes after the menu and the first column's Add deal button.
  await page.getByRole('button', { name: 'Add deal in New' }).focus();
  await page.keyboard.press('Tab');
  await expect(card(page, 'Warehouse scanners')).toBeFocused();

  await keys(page, 'Space');
  await expect(said(page)).toHaveText('Picked up Warehouse scanners, number 1 of 5 in New.');
  await keys(page, 'ArrowDown', 'ArrowDown');
  await expect(said(page)).toHaveText('Now number 3 of 5 in New.');
  await keys(page, 'Space');
  await landed(page);
  await expect(said(page)).toHaveText('Dropped. Warehouse scanners is number 3 of 5 in New.');
  const order = ['Front desk tablets', 'Store network upgrade', 'Warehouse scanners', 'Staff training days'];
  expect((await cards(page, 'New')).slice(0, 4)).toEqual(order);
  await expect(card(page, 'Warehouse scanners')).toBeFocused();

  await keys(page, 'Space', 'ArrowRight');
  await expect(said(page)).toHaveText(/^Now number \d of 5 in Qualified\.$/);
  await keys(page, 'Space');
  await landed(page);
  await expect(heading(page, 'Qualified')).toContainText('5 deals$165,900');
  await expect(card(page, 'Warehouse scanners')).toBeFocused();
  await expect(card(page, 'Warehouse scanners')).toContainText('25%');

  await page.reload();
  await expect(heading(page, 'Qualified')).toContainText('5 deals$165,900');
  expect((await cards(page, 'New')).slice(0, 3)).toEqual(order.filter((name) => name !== 'Warehouse scanners'));
});

test('Esc puts a card back', async ({ page }) => {
  await page.goto('/pipeline');
  await card(page, 'Field crew phones').focus();
  const before = await cards(page, 'Proposal');
  await keys(page, 'Space', 'ArrowRight', 'ArrowUp');
  await page.keyboard.press('Escape');
  await landed(page);
  await expect(said(page)).toHaveText('Canceled. Field crew phones is back at number 3 of 4 in Proposal.');
  expect(await cards(page, 'Proposal')).toEqual(before);
  await expect(card(page, 'Field crew phones')).toBeFocused();
});

test('a deal can be won, and its date changed, with the keyboard', async ({ page }) => {
  await page.goto('/pipeline');
  await card(page, 'Route planning').focus();
  await keys(page, 'Space', 'ArrowRight', 'Space');
  await landed(page);
  const changed = `Close date changed from ${day(3).shown} to ${day(0).shown}.`;
  await expect(message(page, changed)).toBeVisible();
  // F6 goes to the messages.
  await page.keyboard.press('F6');
  await page.keyboard.press('Tab');
  await expect(message(page, changed)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(message(page, changed).getByRole('button', { name: 'Edit' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(form(page)).toContainText('Edit Route planning');
  await typeDate(page, 'Close date', day(-1).typed);
  await press(page, 'Save changes');
  await expect(card(page, 'Route planning')).toContainText(day(-1).shown);
});

test('Enter opens the deal, and Back returns to the board', async ({ page }) => {
  await page.goto('/pipeline');
  await card(page, 'Claims portal').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Claims portal' })).toBeVisible();
  await page.goBack();
  await expect(card(page, 'Claims portal')).toBeVisible();
});
