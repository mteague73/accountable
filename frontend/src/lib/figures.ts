import type { Deal, Stage, Totals } from '../api/types';
import { isOpen } from './stages';

// The pipeline's figures are worked out here, so they change as soon as a card lands. The dashboard's
// come from `backend/accountable/figures.py`, and `fixtures/figures.json` tests both.

type Figures = Pick<Deal, 'stage' | 'value' | 'probability'>;

/** How many deals, their total value, and their expected revenue to the nearest dollar. */
export function totals(deals: Figures[]): Totals {
  let value = 0;
  let weighted = 0;
  for (const deal of deals) {
    value += deal.value;
    weighted += deal.value * deal.probability;
  }
  return { count: deals.length, value, expected: Math.floor((weighted + 50) / 100) };
}

export const openTotals = (deals: Figures[]) => totals(deals.filter((deal) => isOpen(deal.stage)));

export const stageTotals = (deals: Figures[], stage: Stage) => totals(deals.filter((deal) => deal.stage === stage));
