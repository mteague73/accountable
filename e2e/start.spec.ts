import { expect, test } from './fixtures';

const SECTIONS = ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard'];

test('opens on the dashboard, and every section shows sample data', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Dashboard · Accountable');
  await expect(page.getByRole('group', { name: 'Follow-ups' })).toContainText('Chase the signed renewal');

  const menu = page.getByRole('navigation', { name: 'Sections' });
  for (const [section, name] of [
    ['Organizations', 'Vantor Energy'],
    ['Contacts', 'Abigail Thorne'],
    ['Deals', 'Recipe database'],
    ['Pipeline', 'Warehouse scanners'],
  ] as const) {
    await menu.getByRole('link', { name: section }).click();
    await expect(page.getByRole('main').getByRole('link', { name }).first()).toBeVisible();
  }
});

test('the menu opens each section and marks the current one', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Sections' });
  for (const name of SECTIONS) {
    await menu.getByRole('link', { name }).click();
    await expect(menu.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    await expect(menu.locator('[aria-current]')).toHaveCount(1);
    await expect(page).toHaveTitle(`${name} · Accountable`);
  }
});

test('an address with nothing at it has a helpful page', async ({ page }) => {
  await page.goto('/reports/2026');
  await expect(page.getByRole('heading', { name: "There's nothing at this address" })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the dashboard' }).click();
  await expect(page).toHaveTitle('Dashboard · Accountable');
});
