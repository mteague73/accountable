import { expect, type Page } from '@playwright/test';

// Things a person does in many of the tests.

/** A date some days from today, as it's typed into a form and as it's shown. */
export function day(fromToday: number) {
  const date = new Date();
  date.setDate(date.getDate() + fromToday);
  return {
    typed: date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }).replaceAll('/', ''),
    shown: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  };
}

export type Mode = 'light' | 'dark';

/** Makes every page open in this mode, as if it had been chosen before. */
export const saveMode = (page: Page, mode: Mode) =>
  page.addInitScript((saved) => localStorage.setItem('accountable-mode', saved), mode);

/** The light and dark mode button, named after the mode it switches to. */
export const modeButton = (page: Page, mode: Mode) => page.getByRole('button', { name: `Switch to ${mode} mode` });

/** The open form. */
export const form = (page: Page) => page.getByRole('dialog');

/** A question that has to be answered, such as whether to delete something. Messages have the same role. */
export const question = (page: Page) => page.getByRole('alertdialog').and(page.locator('section'));

export const press = (page: Page, name: string) => form(page).getByRole('button', { name, exact: true }).click();

export const fill = (page: Page, label: string, text: string) =>
  form(page).getByRole('textbox', { name: label }).fill(text);

/** Chooses a record by typing part of its name. */
export async function pick(page: Page, label: string, typed: string, name: string) {
  await form(page).getByRole('combobox', { name: label }).fill(typed);
  await page.getByRole('option', { name }).click();
}

/** Chooses from a short list, such as a stage. */
export async function choose(page: Page, label: string, name: string) {
  await form(page).getByRole('button', { name: label }).click();
  await page.getByRole('option', { name, exact: true }).click();
}

export async function typeDate(page: Page, label: string, digits: string) {
  await form(page).getByRole('group', { name: label }).getByRole('spinbutton').first().click();
  await page.keyboard.type(digits);
}

/** The message that says something was done. */
export const message = (page: Page, text: string | RegExp) => page.getByRole('alertdialog').filter({ hasText: text });

/** The number of records a table says it's showing. */
export const tableCount = (page: Page, text: string) => expect(page.getByRole('status')).toHaveText(text);

/** The text of one column, from top to bottom. */
export async function column(page: Page, heading: string): Promise<string[]> {
  const headings = await page.getByRole('columnheader').allInnerTexts();
  const index = headings.findIndex((text) => text.trim() === heading);
  return page.locator(`tbody tr td:nth-child(${index + 1})`).allInnerTexts();
}

export const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) });
