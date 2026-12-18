import { describe, expect, it } from 'vitest';
import cases from '../../../fixtures/figures.json';
import type { Stage } from '../api/types';
import { openTotals, stageTotals } from './figures';
import { isLate, STAGES } from './stages';

// The backend is tested with the same cases, so the two sets of figures can't drift apart.
describe.each(cases)('$name', ({ deals: rows, open, stages, late, today }) => {
  const deals = rows.map((deal) => ({ ...deal, stage: deal.stage as Stage }));

  it('has the right open pipeline', () => {
    expect(openTotals(deals)).toEqual(open);
  });

  it('has the right totals for each stage', () => {
    expect(Object.fromEntries(STAGES.map((stage) => [stage, stageTotals(deals, stage)]))).toEqual(stages);
  });

  it('has the right number of late deals', () => {
    expect(deals.filter((deal) => isLate(deal, today))).toHaveLength(late);
  });
});
