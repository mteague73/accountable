import type { Stage } from '../api/types';
import { isOpen, USUAL_PROBABILITY } from '../lib/stages';

export type StageValues = { stage: Stage; probability: number | null; close_date: string | null };

/**
 * What choosing a stage in the form fills in. It can all be changed before saving. Going back to the
 * stage the deal started at brings back what it had, so choosing the wrong one first does no harm.
 *
 * `openDate` is the close date from when the form was last at an open stage, or undefined if it hasn't
 * been at one. Won and Lost fill in today's date over it, and an open stage brings it back.
 */
export function chooseStage(
  stage: Stage,
  current: StageValues,
  start: StageValues,
  today: string,
  openDate: string | null | undefined,
): StageValues {
  const isStart = stage === start.stage;
  const dateIfOpen = isOpen(current.stage) || openDate === undefined ? current.close_date : openDate;
  const dateIfClosed = isStart ? start.close_date : today;
  // Only these three, because `start` can be a whole form, and the rest of what was typed has to stay.
  return {
    stage,
    probability: isStart ? start.probability : USUAL_PROBABILITY[stage],
    close_date: isOpen(stage) ? dateIfOpen : dateIfClosed,
  };
}
