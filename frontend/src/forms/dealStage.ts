import type { Stage } from '../api/types';
import { atStage, isOpen } from '../lib/stages';

export type StageValues = { stage: Stage; probability: number | null; close_date: string | null };

/**
 * What choosing a stage in the form fills in. It can all be changed before saving. Going back to the
 * stage the deal started at brings back what it had, so choosing the wrong one first does no harm.
 */
export function chooseStage(stage: Stage, current: StageValues, start: StageValues, today: string): StageValues {
  if (stage === start.stage) return start;
  const wasFilledIn = !isOpen(current.stage) && current.stage !== start.stage;
  return { close_date: wasFilledIn ? start.close_date : current.close_date, ...atStage(stage, today) };
}
