import { expect, it } from 'vitest';
import { formatDate, money } from './format';
import { search } from './search';

const deals = [
  { name: 'Field crew phones', organization: 'Vantor Energy', value: 12500, close_date: '2026-12-14' },
  { name: 'Meter reading app', organization: 'Vantor Energy', value: 52000, close_date: '2026-10-21' },
  { name: 'Guest Wi-Fi', organization: 'Pellworth Hotels', value: 27000, close_date: '2026-12-09' },
];
const find = (typed: string) =>
  search(deals, typed, (deal) =>
    [deal.name, deal.organization, money(deal.value), formatDate(deal.close_date)].join(' '),
  ).map((deal) => deal.name);

it('finds everything when nothing is typed', () => {
  expect(find('')).toHaveLength(3);
  expect(find('   ')).toHaveLength(3);
});

it('needs every word to match, in any order and any part of the text', () => {
  expect(find('vantor')).toEqual(['Field crew phones', 'Meter reading app']);
  expect(find('energy meter')).toEqual(['Meter reading app']);
  expect(find('vantor hotels')).toEqual([]);
});

it('ignores capitals and extra spaces', () => {
  expect(find('  GUEST   wi-fi ')).toEqual(['Guest Wi-Fi']);
});

it('finds money and dates as they are shown', () => {
  expect(find('$12,500')).toEqual(['Field crew phones']);
  expect(find('Dec 14')).toEqual(['Field crew phones']);
  expect(find('dec 2026')).toEqual(['Field crew phones', 'Guest Wi-Fi']);
});
