import { describe, expect, it } from 'vitest';
import type { Deal, Stage } from '../api/types';
import { deal } from '../testing/app';
import { applyMove, inColumn, moveFor } from './moves';

const TODAY = '2026-12-16';

// New: 1, 2, 3. Qualified: 4, 5. Proposal is empty. The list isn't grouped by stage.
const DEALS: Deal[] = [
  deal(1, 'One'),
  deal(4, 'Four', { stage: 'qualified', probability: 35 }),
  deal(2, 'Two'),
  deal(5, 'Five', { stage: 'qualified', probability: 25 }),
  deal(3, 'Three'),
];

const ids = (deals: Deal[], stage: Stage) => inColumn(deals, stage).map(({ id }) => id);

function drop(id: number, stage: Stage, place: number) {
  const move = moveFor(DEALS, id, stage, place);
  return { move, deals: move ? applyMove(DEALS, move, TODAY) : DEALS };
}

describe('dropping a card in another column', () => {
  it.each([
    ['at the top', 0, 4, [1, 4, 5]],
    ['in the middle', 1, 5, [4, 1, 5]],
    ['at the bottom', 2, null, [4, 5, 1]],
  ])('%s', (_name, place, before_id, order) => {
    const { move, deals } = drop(1, 'qualified', place);
    expect(move).toEqual({ id: 1, stage: 'qualified', before_id });
    expect(ids(deals, 'qualified')).toEqual(order);
    expect(ids(deals, 'new')).toEqual([2, 3]);
  });

  it('works for an empty column', () => {
    const { move, deals } = drop(2, 'proposal', 0);
    expect(move).toEqual({ id: 2, stage: 'proposal', before_id: null });
    expect(ids(deals, 'proposal')).toEqual([2]);
  });
});

describe('dropping a card in its own column', () => {
  it.each([
    ['further down', 1, 1, 3, [2, 1, 3]],
    ['at the bottom', 1, 2, null, [2, 3, 1]],
    ['further up', 3, 1, 2, [1, 3, 2]],
    ['at the top', 3, 0, 1, [3, 1, 2]],
  ])('%s', (_name, id, place, before_id, order) => {
    const { move, deals } = drop(id, 'new', place);
    expect(move).toEqual({ id, stage: 'new', before_id });
    expect(ids(deals, 'new')).toEqual(order);
  });

  it('sends nothing if it lands where it was', () => {
    expect(drop(2, 'new', 1).move).toBeNull();
  });

  it('changes only its place', () => {
    const { deals } = drop(4, 'qualified', 1);
    expect(deals.find(({ id }) => id === 4)).toEqual(DEALS[1]);
  });
});

describe('a new stage', () => {
  it('brings its usual probability, and an open one keeps the close date', () => {
    const moved = drop(1, 'negotiation', 0).deals.find(({ id }) => id === 1);
    expect(moved).toMatchObject({ stage: 'negotiation', probability: 75, close_date: '2027-01-15' });
  });

  it.each([
    ['won', 100],
    ['lost', 0],
  ] as const)('closes a %s deal today', (stage, probability) => {
    const moved = drop(1, stage, 0).deals.find(({ id }) => id === 1);
    expect(moved).toMatchObject({ stage, probability, close_date: TODAY });
  });
});

describe('a move on top of newly loaded data', () => {
  it('goes to the bottom if the card below it has gone', () => {
    const deals = applyMove(DEALS, { id: 1, stage: 'qualified', before_id: 99 }, TODAY);
    expect(ids(deals, 'qualified')).toEqual([4, 5, 1]);
  });

  it('changes nothing if the deal itself has gone', () => {
    expect(applyMove(DEALS, { id: 99, stage: 'won', before_id: null }, TODAY)).toBe(DEALS);
  });

  it('makes no difference if the data already has it', () => {
    const move = moveFor(DEALS, 1, 'qualified', 1)!;
    const once = applyMove(DEALS, move, TODAY);
    expect(applyMove(once, move, TODAY)).toEqual(once);
  });
});
