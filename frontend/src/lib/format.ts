// Dates and money, US style.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const wholeDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const shortDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumSignificantDigits: 3,
});
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const longDay = new Intl.DateTimeFormat('en-US', { weekday: 'long' });

/** 12500 is $12,500. */
export const money = (dollars: number) => wholeDollars.format(dollars);

/** 50000 is $50K and 1265700 is $1.27M, for where there's little room. */
export const shortMoney = (dollars: number) => shortDollars.format(dollars);

export const percent = (number: number) => `${number}%`;

/** Splits a plain date such as "2026-12-14". `new Date()` would read it as UTC, a day early in the US. */
function dateParts(date: string) {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return { year, month, day };
}

/** "2026-12-14" is Dec 14, 2026. */
export function formatDate(date: string): string {
  const { year, month, day } = dateParts(date);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** "2026-12-14" is Monday. */
export function weekday(date: string): string {
  const { year, month, day } = dateParts(date);
  return longDay.format(new Date(year, month - 1, day));
}

/** "2026-12" is Dec. */
export const monthName = (month: string) => MONTHS[dateParts(month).month - 1] ?? '';

/** "2026-12" is Dec 2026. */
export const monthAndYear = (month: string) => `${monthName(month)} ${dateParts(month).year}`;

/** The date on this computer at a moment in time, such as "2026-12-14". */
export function localDate(moment: Date): string {
  const twoDigits = (number: number) => String(number).padStart(2, '0');
  return `${moment.getFullYear()}-${twoDigits(moment.getMonth() + 1)}-${twoDigits(moment.getDate())}`;
}

/** A moment in time from the API is Dec 14, 2026, 5:05 PM on this computer. */
export function formatDateTime(moment: string): string {
  const local = new Date(moment);
  // Newer browsers put a narrow space before AM and PM, which doesn't match one that's typed.
  return `${formatDate(localDate(local))}, ${clock.format(local).replace(/\s/g, ' ')}`;
}

/** 1 deal, 2 deals. */
export const counted = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;
