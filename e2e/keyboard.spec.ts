import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { form, question, tableCount } from './steps';

/** Presses Tab until something with this name is selected, the way a person would. */
async function tabTo(page: Page, name: string, key = 'Tab') {
  for (let presses = 0; presses < 300; presses++) {
    await page.keyboard.press(key);
    const focused = page.locator(':focus');
    if (
      (await focused.count()) &&
      (await focused.evaluate((element) => accessibleName(element as HTMLElement))) === name
    )
      return;
  }
  throw new Error(`The keyboard never reached "${name}"`);
}

declare function accessibleName(element: HTMLElement): string;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, {
      accessibleName: (element: HTMLElement) => {
        const label = element.getAttribute('aria-label');
        if (label) return label;
        const ids = element.getAttribute('aria-labelledby')?.split(' ') ?? [];
        const named = ids.map((id) => document.getElementById(id)?.textContent?.trim()).join(' ');
        return (named || element.textContent || '').replace(/[ *]+$/, '').trim();
      },
    });
  });
});

test('a contact can be added, edited and deleted with only the keyboard', async ({ page }) => {
  await page.goto('/contacts');
  await tableCount(page, '50 contacts');

  await tabTo(page, 'Add contact');
  await page.keyboard.press('Enter');
  await expect(form(page).getByRole('textbox', { name: 'Name' })).toBeFocused();
  await page.keyboard.type('Iris Vale');
  await page.keyboard.press('Tab');
  await page.keyboard.type('iris.vale@vantor.example');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Buyer');
  await page.keyboard.press('Tab');
  // A short list opens with the arrow keys and takes a typed letter.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('q');
  await page.keyboard.press('Enter');
  await expect(form(page).getByRole('button', { name: 'Status' })).toContainText('Qualified');
  await page.keyboard.press('Tab');
  await page.keyboard.type('vantor');
  await expect(page.getByRole('option')).toHaveText(['Vantor Energy']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(form(page).getByRole('combobox', { name: 'Organization' })).toHaveValue('Vantor Energy');
  await tabTo(page, 'Add contact');
  await page.keyboard.press('Enter');
  await tableCount(page, '51 contacts');
  await expect(page.getByRole('button', { name: 'Add contact' })).toBeFocused();

  await tabTo(page, 'Search contacts');
  await page.keyboard.type('iris vale');
  await tableCount(page, '1 of 51 contacts');
  await tabTo(page, 'Edit Iris Vale');
  await page.keyboard.press('Enter');
  await tabTo(page, 'Job title');
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Head Buyer');
  // Enter in a field saves the form.
  await page.keyboard.press('Enter');
  await expect(page.getByRole('cell', { name: 'Head Buyer' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit Iris Vale' })).toBeFocused();

  await tabTo(page, 'Delete Iris Vale');
  await page.keyboard.press('Enter');
  await expect(question(page).getByRole('button', { name: 'Cancel' })).toBeFocused();
  await tabTo(page, 'Delete contact');
  await page.keyboard.press('Enter');
  await expect(page.getByText('No contacts match your search.')).toBeVisible();
  // The button that opened it has gone, so the keyboard goes to the page.
  await expect(page.getByRole('main')).toBeFocused();
});

test('a dialog keeps the keyboard inside, and gives it back when it closes', async ({ page }) => {
  await page.goto('/deals');
  await tabTo(page, 'Edit Claims portal');
  await page.keyboard.press('Enter');
  await expect(form(page)).toBeVisible();
  for (let presses = 0; presses < 30; presses++) {
    await page.keyboard.press(presses < 15 ? 'Tab' : 'Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit Claims portal' })).toBeFocused();
});
