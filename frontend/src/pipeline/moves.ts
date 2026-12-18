import type { Deal, Stage } from '../api/types';
import { atStage } from '../lib/stages';

// Where a card goes when it's dropped. The list of deals is in card order, so a column is the deals at
// its stage, in the order they're listed.

/** What's sent to the backend: the deal goes just above another card, or to the bottom if that's null. */
export type Move = { id: number; stage: Stage; before_id: number | null };

export const inColumn = (deals: Deal[], stage: Stage) => deals.filter((deal) => deal.stage === stage);

/**
 * The move for a card dropped at a place in a column, counting from 0 without the card itself.
 * Null if that's where it already is.
 */
export function moveFor(deals: Deal[], id: number, stage: Stage, place: number): Move | null {
  const deal = deals.find((each) => each.id === id);
  if (!deal) return null;
  const column = inColumn(deals, stage);
  if (deal.stage === stage && column.indexOf(deal) === place) return null;
  return { id, stage, before_id: column.filter((each) => each !== deal)[place]?.id ?? null };
}

/** The deals after a move. A new stage brings its usual probability, and Won and Lost today's date. */
export function applyMove(deals: Deal[], { id, stage, before_id }: Move, today: string): Deal[] {
  const deal = deals.find((each) => each.id === id);
  if (!deal) return deals;
  const moved = deal.stage === stage ? deal : { ...deal, ...atStage(stage, today) };
  const others = deals.filter((each) => each !== deal);
  const below = others.findIndex((each) => each.id === before_id && each.stage === stage);
  return below === -1 ? [...others, moved] : others.toSpliced(below, 0, moved);
}
