import { expect, test } from './fixtures';
import { form, question, row, tableCount } from './steps';

test("an organization that has deals can't be deleted, and its deals are listed", async ({ page }) => {
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Delete Saltmarsh Brewing' }).click();
  await expect(form(page)).toContainText("Saltmarsh Brewing can't be deleted yet");
  await expect(form(page)).toContainText(
    'It still has 2 deals. Move them to another organization or delete them first.',
  );
  await expect(form(page).getByRole('link')).toHaveText(['Cellar monitoring', 'Delivery tracking']);
  await form(page).getByRole('button', { name: 'Close' }).click();
  await tableCount(page, '15 organizations');
});

test('deleting a contact keeps their deals, with no main contact', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('button', { name: 'Delete Priya Raman' }).click();
  await expect(question(page)).toContainText('Delete Priya Raman?');
  for (const effect of [
    '2 deals will stay, with no main contact.',
    '1 activity linked only to them will be deleted.',
    '5 activities also linked to a deal will stay on the deal.',
    "This can't be undone.",
  ]) {
    await expect(question(page)).toContainText(effect);
  }
  await question(page).getByRole('button', { name: 'Cancel' }).click();
  await tableCount(page, '50 contacts');

  await page.getByRole('button', { name: 'Delete Priya Raman' }).click();
  await question(page).getByRole('button', { name: 'Delete contact' }).click();
  await tableCount(page, '49 contacts');

  await page.goto('/deals');
  await tableCount(page, '40 deals');
  await expect(row(page, 'Route planning')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Priya Raman' })).toHaveCount(0);
});

test('deleting a deal keeps its contact, and the organization can be deleted after its last one', async ({ page }) => {
  await page.goto('/deals');
  for (const name of ['Cellar monitoring', 'Delivery tracking']) {
    await page.getByRole('button', { name: `Delete ${name}` }).click();
    await expect(question(page)).toContainText('also linked to a contact will stay on the contact.');
    await question(page).getByRole('button', { name: 'Delete deal' }).click();
    await expect(row(page, name)).toHaveCount(0);
  }
  await tableCount(page, '38 deals');

  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Delete Saltmarsh Brewing' }).click();
  await expect(question(page)).toContainText('Its 3 contacts will stay, with no organization.');
  await question(page).getByRole('button', { name: 'Delete organization' }).click();
  await tableCount(page, '14 organizations');

  await page.goto('/contacts');
  await tableCount(page, '49 contacts');
  await expect(row(page, 'Tomas Reyes')).toBeVisible();
  await expect(row(page, 'Tomas Reyes')).not.toContainText('Saltmarsh');
});
