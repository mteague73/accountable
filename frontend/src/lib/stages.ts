import type { ActivityType, Stage, Status } from '../api/types';

// The same stages and usual probabilities as `backend/accountable/rules.py`.

export const STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation'];

export const STAGE_NAMES: Record<Stage, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
};

export const USUAL_PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

export const STATUSES: Status[] = ['lead', 'qualified', 'customer'];
export const STATUS_NAMES: Record<Status, string> = { lead: 'Lead', qualified: 'Qualified', customer: 'Customer' };

export const ACTIVITY_TYPES: ActivityType[] = ['note', 'call', 'email'];
export const ACTIVITY_TYPE_NAMES: Record<ActivityType, string> = { note: 'Note', call: 'Call', email: 'Email' };

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage);

/** Plain dates are in an order that can be compared as text. */
export const isLate = (deal: { stage: Stage; close_date: string }, today: string) =>
  isOpen(deal.stage) && deal.close_date < today;

/** What a deal's probability and close date become at a new stage. */
export const atStage = (stage: Stage, today: string) => ({
  stage,
  probability: USUAL_PROBABILITY[stage],
  ...(isOpen(stage) ? {} : { close_date: today }),
});

export const movedText = (change: { from_stage: Stage; to_stage: Stage }) =>
  `Moved from ${STAGE_NAMES[change.from_stage]} to ${STAGE_NAMES[change.to_stage]}`;
