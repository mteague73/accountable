import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { column, day, fill, form, message, press, question, tableCount, typeDate } from './steps';

test('the status filter shows how many of each there are, and only those', async ({ page }) => {
  await page.goto('/contacts');
  const status = page.getByRole('radiogroup', { name: 'Status' });
  await expect(status.getByRole('radio')).toHaveText(['All 50', 'Lead 11', 'Qualified 12', 'Customer 27']);

  await status.getByRole('radio', { name: 'Lead' }).click();
  await tableCount(page, '11 of 50 contacts');
  expect(new Set(await column(page, 'Status'))).toEqual(new Set(['Lead']));

  // The numbers follow the search.
  await page.getByRole('searchbox').fill('vantor');
  await expect(status.getByRole('radio')).toHaveText(['All 3', 'Lead 0', 'Qualified 1', 'Customer 2']);
  await expect(page.getByText('No contacts match your search.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).last().click();
  await tableCount(page, '50 contacts');
});

const main = (page: Page) => page.getByRole('main');
const link = (page: Page, name: string) => main(page).getByRole('link', { name, exact: true });

test('an organization, its contacts and its deals link to each other', async ({ page }) => {
  await page.goto('/organizations');
  await link(page, 'Vantor Energy').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Vantor Energy' })).toBeVisible();
  await expect(link(page, 'vantor.example')).toHaveAttribute('href', 'https://vantor.example');
  await expect(main(page)).toContainText('$37,800');
  for (const name of ['Joel Vance', 'Carmen Iglesias', 'Derek Osgood', 'Field crew phones', 'Meter reading app']) {
    await expect(link(page, name).first()).toBeVisible();
  }

  await link(page, 'Joel Vance').first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Joel Vance' })).toBeVisible();
  await expect(link(page, 'joel.vance@vantor.example')).toHaveAttribute('href', 'mailto:joel.vance@vantor.example');

  await link(page, 'Field crew phones').first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Field crew phones' })).toBeVisible();
  await expect(link(page, 'Joel Vance').first()).toBeVisible();

  await link(page, 'Vantor Energy').first().click();
  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Field crew phones' })).toBeVisible();
});

test("changing a deal's stage on its page shows in its timeline, and on the organization's", async ({ page }) => {
  await page.goto('/deals');
  await link(page, 'Claims portal').click();
  const stage = page.getByRole('radiogroup', { name: 'Stage' });
  await expect(stage.getByRole('radio', { name: 'Qualified' })).toBeChecked();

  await stage.getByRole('radio', { name: 'Proposal' }).click();
  await expect(stage.getByRole('radio', { name: 'Proposal' })).toBeChecked();
  await expect(page.getByRole('listitem').filter({ hasText: 'Moved from Qualified to Proposal' })).toBeVisible();
  // The usual probability of the new stage replaces the 35% that was typed for this deal.
  await expect(main(page)).toContainText('Probability50%');
  await expect(main(page)).toContainText(`Close date${day(66).shown}`);

  await stage.getByRole('radio', { name: 'Lost' }).click();
  await expect(message(page, `Close date changed from ${day(66).shown} to ${day(0).shown}.`)).toBeVisible();
  await message(page, 'Moved to Lost').getByRole('button', { name: 'Edit' }).click();
  await typeDate(page, 'Close date', day(-3).typed);
  await press(page, 'Save changes');
  await expect(main(page)).toContainText(`Close date${day(-3).shown}`);

  await link(page, 'Wexcombe Insurance').click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Moved from Proposal to Lost' })).toBeVisible();
});

test("an older message's Edit button opens the deal as it is now", async ({ page }) => {
  await page.goto('/deals');
  await link(page, 'Route planning').click();
  const stage = page.getByRole('radiogroup', { name: 'Stage' });
  await stage.getByRole('radio', { name: 'Won' }).click();
  await expect(message(page, 'Moved to Won')).toBeVisible();
  await stage.getByRole('radio', { name: 'Proposal' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Moved from Won to Proposal' })).toBeVisible();

  await message(page, 'Moved to Won').getByRole('button', { name: 'Edit' }).click();
  await expect(form(page).getByRole('button', { name: 'Stage' })).toContainText('Proposal');
  await expect(form(page).getByRole('textbox', { name: 'Probability' })).toHaveValue('50%');
});

test("a message's Edit button asks before it replaces a half-typed form", async ({ page }) => {
  await page.goto('/deals');
  await link(page, 'Support plan renewal').click();
  const halfType = async (stage: string) => {
    await page.getByRole('radiogroup', { name: 'Stage' }).getByRole('radio', { name: stage }).click();
    await expect(message(page, `Moved to ${stage}`)).toBeVisible();
    await page.getByRole('button', { name: 'Log activity' }).first().click();
    await fill(page, 'Description', 'Talked through the renewal');
    await message(page, `Moved to ${stage}`).getByRole('button', { name: 'Edit' }).click();
    await expect(question(page)).toContainText('Discard your changes?');
  };

  await halfType('Won');
  await question(page).getByRole('button', { name: 'Keep editing' }).click();
  await expect(question(page)).toHaveCount(0);
  await expect(form(page).getByRole('textbox', { name: 'Description' })).toHaveValue('Talked through the renewal');
  // The keyboard is still in the form.
  await expect(form(page).locator(':focus')).toHaveCount(1);
  await press(page, 'Cancel');
  await question(page).getByRole('button', { name: 'Discard changes' }).click();
  await expect(form(page)).toHaveCount(0);

  await halfType('Lost');
  await question(page).getByRole('button', { name: 'Discard changes' }).click();
  await expect(form(page).getByRole('heading', { name: 'Edit Support plan renewal' })).toBeVisible();
  await expect(form(page).getByRole('button', { name: 'Stage' })).toContainText('Lost');
});

test('a record that no longer exists says so', async ({ page, expectProblems }) => {
  expectProblems(/404/);
  for (const [address, section] of [
    ['/contacts/9999', 'contacts'],
    ['/deals/not-a-number', 'deals'],
  ] as const) {
    await page.goto(address);
    await expect(page.getByRole('heading', { name: /no longer exists/ })).toBeVisible();
    await page.getByRole('link', { name: `Go to ${section}` }).click();
    await expect(page.getByRole('table')).toBeVisible();
  }
});

test('deleting a record from its page goes back to its table', async ({ page }) => {
  await page.goto('/contacts');
  await link(page, 'Wendy Castellano').click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await question(page).getByRole('button', { name: 'Delete contact' }).click();
  await tableCount(page, '49 contacts');
});
