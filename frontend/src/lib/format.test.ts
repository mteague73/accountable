import { expect, it } from 'vitest';
import {
  counted,
  formatDate,
  formatDateTime,
  localDate,
  money,
  monthAndYear,
  monthName,
  shortMoney,
  weekday,
} from './format';

it('runs in Los Angeles time, where a date read as UTC would be a day early', () => {
  expect(new Date('2026-12-15').getDate()).toBe(14);
});

it('shows money in whole dollars', () => {
  expect([12500, 0, 999999999, 1265700].map(money)).toEqual(['$12,500', '$0', '$999,999,999', '$1,265,700']);
});

it('shortens money where there is little room', () => {
  expect([50000, 1265700, 0, 2500, 100000, 1000000].map(shortMoney)).toEqual([
    '$50K',
    '$1.27M',
    '$0',
    '$2.5K',
    '$100K',
    '$1M',
  ]);
});

it('shows plain dates on the day they say, in any time zone', () => {
  expect(formatDate('2026-12-14')).toBe('Dec 14, 2026');
  expect(formatDate('2027-01-01')).toBe('Jan 1, 2027');
  expect(formatDate('2028-02-29')).toBe('Feb 29, 2028');
  expect(weekday('2026-12-14')).toBe('Monday');
  expect(weekday('2027-01-01')).toBe('Friday');
});

it('shows months', () => {
  expect(monthName('2026-12')).toBe('Dec');
  expect(monthAndYear('2027-01')).toBe('Jan 2027');
});

it('shows moments in local time', () => {
  expect(formatDateTime('2026-12-15T01:05:00+00:00')).toBe('Dec 14, 2026, 5:05 PM');
  expect(formatDateTime('2027-01-01T07:30:00Z')).toBe('Dec 31, 2026, 11:30 PM');
  expect(formatDateTime('2026-07-01T07:00:00Z')).toBe('Jul 1, 2026, 12:00 AM');
});

it('gives the local date of a moment', () => {
  expect(localDate(new Date('2027-01-01T07:59:00Z'))).toBe('2026-12-31');
  expect(localDate(new Date('2027-01-01T08:00:00Z'))).toBe('2027-01-01');
});

it('counts things', () => {
  expect([counted(1, 'deal'), counted(0, 'deal'), counted(3000, 'deal')]).toEqual(['1 deal', '0 deals', '3,000 deals']);
  expect(counted(2, 'activity', 'activities')).toBe('2 activities');
});
