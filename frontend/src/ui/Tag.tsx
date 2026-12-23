import type { ReactNode } from 'react';
import type { Stage, Status } from '../api/types';
import { STAGE_NAMES, STATUS_NAMES } from '../lib/stages';

const TAG = 'inline-block rounded-[5px] px-[7px] text-small leading-5 font-semibold whitespace-nowrap';

/** Late and Overdue. */
export const AlertTag = ({ children }: { children: ReactNode }) => (
  <span className={`${TAG} bg-alert text-white`}>{children}</span>
);

/** A stage's color behind its name, with text that can be read on it. */
export const STAGE_FILL: Record<Stage, string> = {
  new: 'bg-new text-midnight',
  qualified: 'bg-qualified text-midnight',
  proposal: 'bg-proposal text-midnight',
  negotiation: 'bg-negotiation-fill text-white',
  won: 'bg-won text-lost',
  lost: 'bg-lost text-midnight',
};

const STATUS_FILL: Record<Status, string> = {
  lead: 'bg-new text-midnight',
  qualified: 'bg-qualified text-midnight',
  customer: 'bg-proposal text-midnight',
};

export const StageTag = ({ stage }: { stage: Stage }) => (
  <span className={`${TAG} ${STAGE_FILL[stage]}`}>{STAGE_NAMES[stage]}</span>
);

export const StatusTag = ({ status }: { status: Status }) => (
  <span className={`${TAG} ${STATUS_FILL[status]}`}>{STATUS_NAMES[status]}</span>
);
