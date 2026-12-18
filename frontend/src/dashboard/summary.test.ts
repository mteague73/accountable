import { expect, it } from 'vitest';
import { summary } from './summary';

it.each([
  [0, 0, 'No follow-ups are overdue and no deals are running late.'],
  [1, 0, '1 follow-up is overdue.'],
  [0, 1, '1 deal is running late.'],
  [1, 1, '1 follow-up is overdue and 1 deal is running late.'],
  [4, 3, '4 follow-ups are overdue and 3 deals are running late.'],
  [0, 3, '3 deals are running late.'],
])('%i overdue and %i late', (overdue, late, sentence) => {
  expect(summary(overdue, late)).toBe(sentence);
});
