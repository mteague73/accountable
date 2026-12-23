import { readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from './fixtures';
import { fill, message, modeButton, press, row, tableCount } from './steps';

test('changes are still there after a restart, and a reset brings the sample data back', async ({ page, app }) => {
  await page.goto('/organizations');
  await page.getByRole('button', { name: 'Add organization' }).click();
  await fill(page, 'Name', 'Ashgrove Print');
  await press(page, 'Add organization');
  await expect(message(page, 'Added Ashgrove Print')).toBeVisible();

  await page.goto('about:blank');
  await app.stop();
  await app.start();
  await page.goto('/organizations');
  await tableCount(page, '16 organizations');
  await expect(row(page, 'Ashgrove Print')).toBeVisible();

  const copies = () => readdirSync(path.join(app.folder, 'backups')).length;
  const before = copies();
  expect(app.seed('no').worked).toBe(false);
  expect(copies()).toBe(before);
  await page.reload();
  await tableCount(page, '16 organizations');

  expect(app.seed('yes').worked).toBe(true);
  expect(copies()).toBe(before + 1);
  await page.reload();
  await tableCount(page, '15 organizations');
});

test('dark mode is still chosen after a restart and after a reset', async ({ page, app }) => {
  await page.goto('/contacts');
  await modeButton(page, 'dark').click();

  await page.goto('about:blank');
  await app.stop();
  await app.start();
  await page.goto('/contacts');
  await expect(modeButton(page, 'light')).toBeVisible();

  expect(app.seed('yes').worked).toBe(true);
  await page.reload();
  await expect(modeButton(page, 'light')).toBeVisible();
});
