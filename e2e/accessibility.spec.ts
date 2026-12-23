import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { card } from './pipeline';
import { form, message, press, question, row, saveMode } from './steps';

const SCREENS: [name: string, address: string][] = [
  ['Dashboard', '/'],
  ['Organizations', '/organizations'],
  ['Contacts', '/contacts'],
  ['Deals', '/deals'],
  ['Pipeline', '/pipeline'],
  ['An organization', '/organizations/1'],
  ['A contact', '/contacts/1'],
  ['A deal', '/deals/15'],
  ['A search with no results', '/contacts?search=zzz'],
  ['An unknown address', '/nothing-here'],
];

/** Waits until a screen has loaded, and its fonts with it. */
async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    // React Aria's spoken messages. They stay for a few seconds after they're read out, even if what
    // they were about has closed.
    .exclude('[data-live-announcer]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html.slice(0, 160)).join(' | ')}`),
  ).toEqual([]);
}

/** Text that's too small, and text or pages that don't fit. */
const layoutProblems = (page: Page) =>
  page.evaluate(() => {
    const problems = new Set<string>();
    const isSkipped = (element: Element) =>
      !element.checkVisibility() || element.closest('script, style, title, .sr-only') !== null;
    // Text that's only for screen readers is a single pixel.
    const isForScreenReaders = (box: DOMRect, style: CSSStyleDeclaration) =>
      box.width <= 1 || box.height <= 1 || style.clipPath === 'inset(50%)';
    const isCutOff = (element: Element, box: DOMRect) => {
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowX === 'visible') continue;
        const edge = parent.getBoundingClientRect();
        return box.right > edge.right + 1 || box.left < edge.left - 1;
      }
      return false;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.trim();
      const element = walker.currentNode.parentElement;
      if (!text || !element || isSkipped(element)) continue;
      const style = getComputedStyle(element);
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      const box = range.getBoundingClientRect();
      if (isForScreenReaders(box, style)) continue;
      if (parseFloat(style.fontSize) < 13) problems.add(`Under 13 pixels: ${text}`);
      if (box.right > window.innerWidth + 1) problems.add(`Off the side of the window: ${text}`);
      if (isCutOff(element, box)) problems.add(`Cut off: ${text}`);
    }
    if (document.documentElement.scrollWidth > window.innerWidth) problems.add('The page scrolls sideways');
    return [...problems];
  });

for (const [name, address] of SCREENS) {
  test(`${name} meets WCAG AA and fits from 1280 to 1920 pixels wide`, async ({ page }) => {
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ] as const) {
      await page.setViewportSize({ width, height });
      await open(page, address);
      expect(await layoutProblems(page), `at ${width} pixels wide`).toEqual([]);
      await expectAccessible(page);
    }
  });
}

for (const [name, address] of SCREENS) {
  test(`${name} meets WCAG AA in dark mode`, async ({ page }) => {
    await saveMode(page, 'dark');
    await open(page, address);
    await expectAccessible(page);
  });
}

test('a late card and a table row meet WCAG AA in dark mode while pointed at', async ({ page }) => {
  await saveMode(page, 'dark');
  await open(page, '/pipeline');
  await card(page, 'Cellar monitoring').hover();
  await expectAccessible(page);

  await open(page, '/deals');
  await row(page, 'Cellar monitoring').hover();
  await expectAccessible(page);
});

// Each mode deletes its own deal.
for (const [mode, deal] of [
  ['light', 'Order forms'],
  ['dark', 'Laptop rollout'],
] as const) {
  test(`every form meets WCAG AA in ${mode} mode, with and without problems`, async ({ page }) => {
    await saveMode(page, mode);
    await page.setViewportSize({ width: 1280, height: 720 });
    for (const [address, opener, saver] of [
      ['/organizations', 'Add organization', 'Add organization'],
      ['/contacts', 'Add contact', 'Add contact'],
      ['/deals', 'Add deal', 'Add deal'],
      ['/contacts/1', 'Log activity', 'Log activity'],
    ] as const) {
      await open(page, address);
      await page.getByRole('button', { name: opener }).first().click();
      await expect(form(page)).toBeVisible();
      await expectAccessible(page);
      await press(page, saver);
      await expect(form(page).locator('[data-invalid]').first()).toBeVisible();
      await expectAccessible(page);
      expect(await layoutProblems(page)).toEqual([]);
    }
  });

  test(`lists, calendars, questions and messages meet WCAG AA in ${mode} mode`, async ({ page }) => {
    await saveMode(page, mode);
    await open(page, '/deals');
    await page.getByRole('button', { name: 'Add deal' }).click();
    await form(page).getByRole('combobox', { name: 'Organization' }).fill('e');
    await expect(page.getByRole('option').first()).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press('Escape');

    await form(page).getByRole('button', { name: 'Stage' }).click();
    await expect(page.getByRole('option').first()).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press('Escape');

    await form(page).getByRole('group', { name: 'Close date' }).getByRole('button').click();
    await expect(page.getByRole('grid')).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press('Escape');

    await press(page, 'Cancel');
    await expect(question(page)).toContainText('Discard your changes?');
    await expectAccessible(page);
    await question(page).getByRole('button', { name: 'Discard changes' }).click();

    await page.getByRole('button', { name: `Delete ${deal}` }).click();
    await expect(question(page)).toContainText("This can't be undone.");
    await expectAccessible(page);
    await question(page).getByRole('button', { name: 'Delete deal' }).click();
    await expect(message(page, `Deleted ${deal}`)).toBeVisible();
    await expectAccessible(page);

    await open(page, '/organizations');
    await page.getByRole('button', { name: 'Delete Vantor Energy' }).click();
    await expect(form(page)).toContainText("can't be deleted yet");
    await expectAccessible(page);
  });
}

test('every control on every screen can be reached with Tab, and shows where it is', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const [name, address] of SCREENS.slice(0, 8)) {
    await open(page, address);
    // A group of choices, such as the status filter, is one stop, and the arrow keys move inside it.
    const expected = await page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex="0"]')].filter(
          (element) =>
            element.checkVisibility() && element.tabIndex >= 0 && !element.matches(':disabled, [role=radio]'),
        ).length,
    );
    const reached = await page.evaluate(() => {
      (window as unknown as { reached: Set<Element> }).reached = new Set();
      return 0;
    });
    let count: number = reached;
    for (let presses = 0; presses < expected + 10; presses++) {
      await page.keyboard.press('Tab');
      const state = await page.evaluate(() => {
        const { reached } = window as unknown as { reached: Set<Element> };
        const element = document.activeElement;
        if (!element || element === document.body) return { count: reached.size, outline: true, html: '' };
        if (!element.matches('[role=radio]')) reached.add(element);
        const { outlineStyle, outlineWidth } = getComputedStyle(element);
        const ring = element.matches('input[type=checkbox]') ? element.closest('label')?.querySelector('span') : null;
        const shown = outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2;
        return {
          count: reached.size,
          outline: shown || (!!ring && getComputedStyle(ring).outlineStyle !== 'none'),
          html: element.outerHTML.slice(0, 120),
        };
      });
      count = state.count;
      expect(state.outline, `${name} shows no outline on ${state.html}`).toBe(true);
    }
    // The pipeline draws more cards as its columns scroll.
    expect(count, `${name}: controls reached`).toBeGreaterThanOrEqual(expected);
  }
});

test('there is no movement for people who ask for less', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/contacts');
  await page.getByRole('button', { name: 'Add contact' }).click();
  const longest = await page.evaluate(() =>
    Math.max(
      ...[...document.querySelectorAll('*')].flatMap((element) => {
        const { transitionDuration, animationDuration } = getComputedStyle(element);
        return [transitionDuration, animationDuration].map((time) => parseFloat(time) || 0);
      }),
    ),
  );
  expect(longest).toBeLessThan(0.001);
});
