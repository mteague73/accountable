import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// Every pairing of text and background in docs/spec.md, under Look, read from the colors the app uses.

const css = readFileSync(`${import.meta.dirname}/theme.css`, 'utf8');
const colors = Object.fromEntries(
  [...css.matchAll(/--color-([\w-]+): (#[\da-f]{6});/g)].map(([, name, color]) => [name!, color!]),
);

const ON_LIGHT = ['ink', 'muted', 'link', 'alert', 'green-text', 'marigold-text', 'coral-text'];

const PAIRS = [
  ...ON_LIGHT.flatMap((text) => [
    [text, 'panel'],
    [text, 'page'],
  ]),
  // The menu and the Won panel.
  ['mist', 'ink'],
  ['ink', 'mist'],
  ['white', 'ink'],
  // Buttons and messages, also while pointed at.
  ['ink', 'main'],
  ['ink', 'main-hover'],
  ['white', 'ink-hover'],
  ['white', 'info'],
  ['white', 'alert'],
  ['white', 'alert-hover'],
  // The stages, and the statuses that share their colors.
  ['ink', 'new'],
  ['ink', 'qualified'],
  ['ink', 'proposal'],
  ['white', 'negotiation-fill'],
  ['mist', 'won'],
  ['ink', 'lost'],
] as [string, string][];

function brightness(name: string) {
  const color = colors[name];
  if (!color) throw new Error(`theme.css has no color called ${name}`);
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const part = parseInt(color.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(text: string, background: string) {
  const [darker, lighter] = [brightness(text), brightness(background)].sort((a, b) => a - b) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

it.each(PAIRS)('%s on %s measures at least 4.5:1', (text, background) => {
  expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
});

it('measures the pairs the spec gives figures for', () => {
  expect(contrast('white', 'negotiation')).toBeCloseTo(3.96, 2);
  expect(contrast('white', 'ink') > contrast('mist', 'ink')).toBe(true);
});
