import { counted } from '../lib/format';

const overdue = (count: number) => `${counted(count, 'follow-up')} ${count === 1 ? 'is' : 'are'} overdue`;
const late = (count: number) => `${counted(count, 'deal')} ${count === 1 ? 'is' : 'are'} running late`;

/** The dashboard's sentence: "4 follow-ups are overdue and 3 deals are running late." */
export function summary(overdueFollowUps: number, lateDeals: number): string {
  if (overdueFollowUps === 0 && lateDeals === 0) return 'No follow-ups are overdue and no deals are running late.';
  const parts = [];
  if (overdueFollowUps > 0) parts.push(overdue(overdueFollowUps));
  if (lateDeals > 0) parts.push(late(lateDeals));
  return `${parts.join(' and ')}.`;
}
