import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { choose, day, fill, form, message, pick, press, question } from './steps';

const entry = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text });

async function open(page: Page, section: string, name: string) {
  await page.goto(`/${section}`);
  await page.getByRole('main').getByRole('link', { name, exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('a call with a contact about a deal shows on both pages, and once on the organization', async ({ page }) => {
  await open(page, 'deals', 'Claims portal');
  await page.getByRole('button', { name: 'Log activity' }).click();
  await expect(form(page).getByRole('combobox', { name: 'Deal' })).toHaveValue('Claims portal');
  await expect(form(page).getByRole('combobox', { name: 'Contact' })).toHaveValue('');
  await fill(page, 'Description', 'Talked through the security review');
  await choose(page, 'Type', 'Call');
  await pick(page, 'Contact', 'amir', 'Amir Haddad');
  await press(page, 'Log activity');
  await expect(message(page, 'Activity logged')).toBeVisible();

  // It's the newest, so it comes first.
  await expect(page.getByRole('main').locator('ol > li').first()).toContainText('Talked through the security review');
  const logged = entry(page, 'Talked through the security review');
  await expect(logged).toContainText('Call');
  await expect(logged).toContainText(day(0).shown);

  await logged.getByRole('link', { name: 'Amir Haddad' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Amir Haddad' })).toBeVisible();
  await expect(logged).toHaveCount(1);
  await page.getByRole('link', { name: 'Wexcombe Insurance' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Wexcombe Insurance' })).toBeVisible();
  await expect(logged).toHaveCount(1);
});

test('an activity can be edited, marked done and deleted where it shows', async ({ page }) => {
  await open(page, 'contacts', 'Keiko Arnett');
  await page.getByRole('button', { name: 'Log activity' }).first().click();
  await expect(form(page).getByRole('combobox', { name: 'Contact' })).toHaveValue('Keiko Arnett');
  await fill(page, 'Description', 'Wants a van for the south depot');
  await press(page, 'Log activity');

  await page.getByRole('button', { name: 'Edit: Wants a van for the south depot' }).click();
  await fill(page, 'Description', 'Wants two vans for the south depot');
  await form(page).getByRole('group', { name: 'Follow-up date' }).getByRole('spinbutton').first().click();
  await page.keyboard.type(day(-1).typed);
  await press(page, 'Save changes');
  const logged = entry(page, 'Wants two vans for the south depot');
  await expect(logged).toContainText(`Follow-up ${day(-1).shown}`);
  await expect(logged).toContainText('Overdue');

  const done = logged.getByRole('checkbox', { name: /^Done/ });
  await logged.getByText('Done', { exact: true }).click();
  await expect(done).toBeChecked();
  await expect(logged).not.toContainText('Overdue');
  await page.reload();
  await expect(done).toBeChecked();
  await logged.getByText('Done', { exact: true }).click();
  await expect(logged).toContainText('Overdue');

  await page.getByRole('button', { name: 'Delete: Wants two vans for the south depot' }).click();
  await expect(question(page)).toContainText("Its follow-up will be deleted too.This can't be undone.");
  await question(page).getByRole('button', { name: 'Delete activity' }).click();
  await expect(logged).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
  await expect(logged).toHaveCount(0);
});

test("an activity can't be logged in the future, or without a contact or a deal", async ({ page }) => {
  await open(page, 'contacts', 'Keiko Arnett');
  await page.getByRole('button', { name: 'Log activity' }).first().click();
  await form(page).getByRole('group', { name: 'When it happened' }).getByRole('spinbutton').first().click();
  await page.keyboard.type(day(2).typed);
  await form(page).getByRole('combobox', { name: 'Contact' }).fill('');
  await page.keyboard.press('Tab');
  await press(page, 'Log activity');
  for (const problem of ['Enter a description.', "This can't be in the future.", 'Choose a contact, a deal or both.']) {
    await expect(form(page).getByText(problem)).toBeVisible();
  }
});

test('a follow-up can be marked done on the dashboard, and undone', async ({ page }) => {
  await page.goto('/');
  const followUps = page.getByRole('group', { name: 'Follow-ups' });
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText('4 follow-ups are overdue');

  await followUps.getByRole('button', { name: 'Done: Chase the signed renewal' }).click();
  await expect(followUps).not.toContainText('Chase the signed renewal');
  await expect(title).toContainText('3 follow-ups are overdue');
  await message(page, 'Marked done: Chase the signed renewal').getByRole('button', { name: 'Undo' }).click();
  await expect(followUps).toContainText('Chase the signed renewal');
  await expect(title).toContainText('4 follow-ups are overdue');

  // It's done on its deal's page as well.
  await followUps.getByRole('button', { name: 'Done: Chase the signed renewal' }).click();
  await expect(followUps).not.toContainText('Chase the signed renewal');
  await open(page, 'deals', 'Support plan renewal');
  await expect(entry(page, 'Chase the signed renewal').getByRole('checkbox')).toBeChecked();
});
