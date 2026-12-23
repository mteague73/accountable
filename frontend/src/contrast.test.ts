import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Every pairing of text and background in docs/spec.md, under Look, read from the colors the app uses.

const css = readFileSync(`${import.meta.dirname}/theme.css`, 'utf8');
const startOfDark = css.indexOf("[data-mode='dark']");
const endOfDark = css.indexOf('}', startOfDark);

const colorsIn = (block: string) =>
  Object.fromEntries([...block.matchAll(/--color-([\w-]+): ([^;]+);/g)].map(([, name, color]) => [name!, color!]));

const light = colorsIn(css.slice(css.indexOf('@theme'), startOfDark));
const darkOnly = colorsIn(css.slice(startOfDark, endOfDark));
const dark = { ...light, ...darkOnly };

type Colors = Record<string, string>;
type Pair = [text: string, background: string];

const on = (backgrounds: string[], texts: string[]) =>
  backgrounds.flatMap((background) => texts.map((text): Pair => [text, background]));

const PAIRS: Pair[] = [
  ...on(['panel', 'page'], ['ink', 'muted', 'link', 'error', 'green-text', 'marigold-text', 'coral-text']),
  // Lists, calendars, chart details, and a card that's pointed at.
  ...on(['raised'], ['ink', 'muted', 'error-raised']),
  // Pointed at.
  ...on(['hover'], ['ink']),
  ...on(['hover-soft'], ['ink', 'muted']),
  // A selected filter or date.
  ['on-ink', 'ink'],
  // The pipeline's columns.
  ...on(['new-tint', 'qualified-tint', 'proposal-tint', 'negotiation-tint', 'won-tint', 'lost-tint'], ['ink']),
  // The menu and the Won panel.
  ['mist', 'midnight'],
  ['mist', 'midnight-hover'],
  ['midnight', 'mist'],
  ['white', 'won'],
  ['mist', 'won'],
  // Buttons, a ticked checkbox and messages, also while pointed at.
  ['midnight', 'main'],
  ['midnight', 'main-hover'],
  ['white', 'info'],
  ['white', 'alert'],
  ['white', 'alert-hover'],
  // The stages, and the statuses that share their colors.
  ...on(['new', 'qualified', 'proposal', 'lost'], ['midnight']),
  ['white', 'negotiation-fill'],
  ['lost', 'won'],
];

function brightness(colors: Colors, name: string) {
  const color = colors[name];
  if (!color?.match(/^#[\da-f]{6}$/)) throw new Error(`theme.css has no plain color called ${name}`);
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const part = parseInt(color.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(colors: Colors, text: string, background: string) {
  const [darker, lighter] = [brightness(colors, text), brightness(colors, background)].sort((a, b) => a - b) as [
    number,
    number,
  ];
  return (lighter + 0.05) / (darker + 0.05);
}

describe.each([
  ['light', light],
  ['dark', dark],
])('in %s mode', (_mode, colors) => {
  it.each(PAIRS)('%s on %s measures at least 4.5:1', (text, background) => {
    expect(contrast(colors, text, background)).toBeGreaterThanOrEqual(4.5);
  });
});

it('keeps the less important text readable on a choice that is pointed at in dark mode', () => {
  expect(contrast(dark, 'muted', 'hover')).toBeGreaterThanOrEqual(4.5);
});

it('measures the pairs the spec gives figures for', () => {
  expect(contrast(light, 'white', 'negotiation')).toBeCloseTo(3.96, 2);
  expect(contrast(dark, 'error', 'panel')).toBeCloseTo(5.8, 2);
  expect(contrast(dark, 'error', 'page')).toBeCloseTo(4.51, 2);
});

it('gives every dark color a light one', () => {
  expect(Object.keys(darkOnly).filter((name) => !(name in light))).toEqual([]);
});

it('keeps every color in theme.css', () => {
  const files = globSync('**/*.{ts,tsx}', { cwd: import.meta.dirname }).filter((file) => !file.includes('.test.'));
  expect(files.length).toBeGreaterThan(0);
  const withColors = files.filter((file) =>
    /#[\da-f]{3,8}\b|\b(rgb|hsl|oklch)a?\(/i.test(readFileSync(`${import.meta.dirname}/${file}`, 'utf8')),
  );
  expect(withColors).toEqual([]);
});
