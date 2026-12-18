import { expect, test } from './fixtures';
import { choose, column, day, fill, form, message, pick, press, question, row, tableCount, typeDate } from './steps';

test('an organization can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/organizations');
  await tableCount(page, '15 organizations');
  expect((await column(page, 'Name')).slice(0, 2)).toEqual(['Brightwater Dental', 'Corwin & Hale Architects']);

  await page.getByRole('button', { name: 'Add organization' }).click();
  await fill(page, 'Name', 'Ashgrove Print');
  await fill(page, 'Website', 'ashgrove.example');
  await form(page).getByRole('combobox', { name: 'Industry' }).fill('Manu');
  await page.getByRole('option', { name: 'Manufacturing' }).click();
  await press(page, 'Add organization');
  await expect(message(page, 'Added Ashgrove Print').getByRole('link')).toHaveAttribute('href', /^\/organizations\/\d+$/);
  await tableCount(page, '16 organizations');

  await page.getByRole('searchbox').fill('PRINT manufacturing');
  await tableCount(page, '1 of 16 organizations');
  await expect(row(page, 'Ashgrove Print')).toContainText('ashgrove.example');

  await page.getByRole('button', { name: 'Edit Ashgrove Print' }).click();
  await fill(page, 'Name', 'Ashgrove Printing');
  await press(page, 'Save changes');
  await expect(row(page, 'Ashgrove Printing')).toBeVisible();

  await page.getByRole('button', { name: 'Clear search' }).click();
  await page.getByRole('button', { name: 'Open pipeline' }).click();
  await page.getByRole('button', { name: 'Open pipeline' }).click();
  await expect.poll(async () => (await column(page, 'Open pipeline')).slice(0, 2)).toEqual(['$72,000', '$67,000']);

  await page.reload();
  await expect(row(page, 'Ashgrove Printing')).toBeVisible();
  await page.getByRole('button', { name: 'Delete Ashgrove Printing' }).click();
  await expect(question(page)).toContainText("It has no contacts and no deals.This can't be undone.");
  await question(page).getByRole('button', { name: 'Delete organization' }).click();
  await tableCount(page, '15 organizations');
  await page.reload();
  await tableCount(page, '15 organizations');
});

test('a contact can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/contacts');
  await tableCount(page, '50 contacts');

  await page.getByRole('button', { name: 'Add contact' }).click();
  await expect(form(page).getByRole('button', { name: 'Status' })).toContainText('Lead');
  await fill(page, 'Name', 'Iris Vale');
  await fill(page, 'Email', 'iris.vale@vantor.example');
  await fill(page, 'Phone', '(918) 555-0177');
  await fill(page, 'Job title', 'Buyer');
  await pick(page, 'Organization', 'vantor', 'Vantor Energy');
  await press(page, 'Add contact');
  await expect(message(page, 'Added Iris Vale')).toBeVisible();

  await page.getByRole('searchbox').fill('vale 0177');
  await tableCount(page, '1 of 51 contacts');
  await page.getByRole('button', { name: 'Edit Iris Vale' }).click();
  await choose(page, 'Status', 'Customer');
  await press(page, 'Save changes');
  await expect(row(page, 'Iris Vale')).toContainText('Customer');

  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Job title' }).click();
  await expect.poll(async () => (await column(page, 'Job title'))[0]).toBe('Accounts Payable');
  // The second page holds the last of 51.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('row')).toHaveCount(2);

  await page.reload();
  await page.getByRole('searchbox').fill('Iris Vale');
  await page.getByRole('button', { name: 'Delete Iris Vale' }).click();
  await question(page).getByRole('button', { name: 'Delete contact' }).click();
  await expect(page.getByText('No contacts match your search.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).last().click();
  await tableCount(page, '50 contacts');
  await page.reload();
  await tableCount(page, '50 contacts');
});

test('a deal can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/deals');
  await tableCount(page, '40 deals');
  expect((await column(page, 'Name'))[0]).toBe('Recipe database');
  await expect(row(page, 'Support plan renewal')).toContainText('Late');

  await page.getByRole('button', { name: 'Add deal' }).click();
  await fill(page, 'Name', 'Yard lighting');
  await pick(page, 'Organization', 'redfern', 'Redfern Builders');
  await pick(page, 'Main contact', 'nadia', 'Nadia Petrov');
  await choose(page, 'Stage', 'Proposal');
  await expect(form(page).getByRole('textbox', { name: 'Probability' })).toHaveValue('50%');
  await fill(page, 'Value', '12500');
  await typeDate(page, 'Close date', day(200).typed);
  await press(page, 'Add deal');
  await expect(message(page, 'Added Yard lighting')).toBeVisible();

  // The latest close date comes first.
  await expect.poll(async () => (await column(page, 'Name'))[0]).toBe('Yard lighting');
  await page.getByRole('searchbox').fill(`$12,500 ${day(200).shown}`);
  await tableCount(page, '1 of 41 deals');

  await page.getByRole('button', { name: 'Edit Yard lighting' }).click();
  await fill(page, 'Value', '13,750');
  await press(page, 'Save changes');
  await page.getByRole('searchbox').fill('yard');
  await expect(row(page, 'Yard lighting')).toContainText('$13,750');

  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Stage' }).click();
  await expect.poll(async () => (await column(page, 'Stage')).slice(0, 6)).toEqual([
    'New',
    'New',
    'New',
    'New',
    'New',
    'Qualified',
  ]);

  await page.reload();
  await expect(row(page, 'Yard lighting')).toContainText('$13,750');
  await page.getByRole('button', { name: 'Delete Yard lighting' }).click();
  await expect(question(page)).toContainText('It has no history.');
  await question(page).getByRole('button', { name: 'Delete deal' }).click();
  await tableCount(page, '40 deals');
  await page.reload();
  await tableCount(page, '40 deals');
});

test('problems are shown beside their fields, and closing a changed form asks first', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('button', { name: 'Add deal' }).click();
  await press(page, 'Add deal');
  await expect(form(page).getByText('Enter a close date.')).toBeVisible();
  await expect(form(page).getByRole('textbox', { name: 'Name' })).toBeFocused();
  await fill(page, 'Name', 'Half a deal');

  // Back asks too, and refreshing is stopped by the browser.
  await page.keyboard.press('Escape');
  await question(page).getByRole('button', { name: 'Keep editing' }).click();
  await expect(form(page).getByRole('textbox', { name: 'Name' })).toHaveValue('Half a deal');
  await press(page, 'Cancel');
  await question(page).getByRole('button', { name: 'Discard changes' }).click();
  await expect(form(page)).toHaveCount(0);
  await tableCount(page, '40 deals');
});

test('Back closes a dialog, even when it only goes to another search of the same table', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('searchbox').fill('manager');
  await expect(page).toHaveURL(/search=manager$/);
  const section = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Contacts' });

  // A form that was changed asks first.
  await section.click();
  await page.getByRole('button', { name: 'Add contact' }).click();
  await fill(page, 'Name', 'Half typed');
  await page.goBack();
  await question(page).getByRole('button', { name: 'Discard changes' }).click();
  await expect(page).toHaveURL(/search=manager$/);
  await expect(form(page)).toHaveCount(0);

  await section.click();
  await page.getByRole('button', { name: 'Add contact' }).click();
  await expect(form(page)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/search=manager$/);
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toHaveValue('manager');
});

test('going back to a table keeps its search, filter, sorting and page', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('radio', { name: /^Customer/ }).click();
  await page.getByRole('searchbox').pressSequentially('manager');
  await page.getByRole('button', { name: 'Organization' }).click();
  await page.getByRole('button', { name: 'Organization' }).click();
  const before = await column(page, 'Name');
  expect(before.length).toBeGreaterThan(2);

  await page.getByRole('link', { name: before[0]!, exact: true }).click();
  await expect(page).toHaveURL(/\/contacts\/\d+$/);
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('manager');
  await expect(page.getByRole('radio', { name: /^Customer/ })).toBeChecked();
  expect(await column(page, 'Name')).toEqual(before);
});
