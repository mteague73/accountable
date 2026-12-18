import { expect, type Page } from '@playwright/test';

// Reading the pipeline board.

export const columnOf = (page: Page, stage: string) => page.getByRole('region', { name: stage, exact: true });

export const heading = (page: Page, stage: string) => columnOf(page, stage).locator('header');

/** A deal's card, and not a link to the deal in a message. */
export const card = (page: Page, name: string) => page.locator('[data-rfd-draggable-id]').filter({ hasText: name });

/** The names of the cards in a column that are drawn, from top to bottom. */
export async function cards(page: Page, stage: string): Promise<string[]> {
  return columnOf(page, stage)
    .getByRole('link')
    .evaluateAll((links) =>
      links
        .map((link) => ({ top: link.getBoundingClientRect().top, name: link.querySelector('span')?.textContent ?? '' }))
        .sort((a, b) => a.top - b.top)
        .map(({ name }) => name),
    );
}

/** Waits until a dropped card has settled into its place. */
export const landed = (page: Page) =>
  expect(page.locator('[data-rfd-draggable-id][style*="position: fixed"]')).toHaveCount(0);
