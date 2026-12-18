import type { Stage } from '../api/types';
import { isOpen, STAGE_NAMES } from '../lib/stages';
import { webAddress } from '../ui/links';
import { NOT_A_CHOICE } from '../ui/Picker';

// What's wrong with a field, in plain words, or undefined if it's fine. The backend checks the same
// rules with the same words, in `backend/accountable/schemas.py` and `rules.py`.

type Problem = string | undefined;

export const VALUE_LIMIT = 1_000_000_000;

const isBlank = (text: string) => text.trim() === '';

export const checkName = (name: string): Problem => (isBlank(name) ? 'Enter a name.' : undefined);

/** Text that isn't the name of any choice mustn't be dropped without saying so. */
export const checkChoice = (id: number | null, ifBlank?: string): Problem =>
  id === NOT_A_CHOICE ? 'Choose one from the list.' : id === null ? ifBlank : undefined;

export const checkEmail = (email: string): Problem =>
  isBlank(email) || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email.trim())
    ? undefined
    : 'Enter an email address like name@acme.com.';

export const checkWebsite = (website: string): Problem =>
  isBlank(website) || webAddress(website.trim()) ? undefined : 'Enter a web address like acme.com.';

export const checkValue = (value: number | null): Problem => {
  if (value === null || value < 0 || !Number.isInteger(value)) return 'Enter the value in whole dollars, zero or more.';
  return value < VALUE_LIMIT ? undefined : 'Enter a value under $1 billion.';
};

export const checkProbability = (probability: number | null): Problem =>
  probability !== null && Number.isInteger(probability) && probability >= 0 && probability <= 100
    ? undefined
    : 'Enter a whole number from 0 to 100.';

/** Someone part-way through typing a year has a date such as 0020-12-14, and PART_OF_A_DATE is blank. */
const isWholeDate = (date: string | null): date is string => date !== null && date >= '1900';

export function checkCloseDate(date: string | null, stage: Stage, today: string): Problem {
  if (!isWholeDate(date)) return 'Enter a close date.';
  if (isOpen(stage) || date <= today) return undefined;
  return `The close date of a ${STAGE_NAMES[stage].toLowerCase()} deal can't be after today.`;
}

export const checkDescription = (text: string): Problem => (isBlank(text) ? 'Enter a description.' : undefined);

export function checkHappened(moment: string | null, now: Date): Problem {
  if (!isWholeDate(moment)) return 'Enter when it happened.';
  return new Date(moment) > now ? "This can't be in the future." : undefined;
}

export const checkFollowUp = (date: string | null): Problem =>
  date === null || isWholeDate(date) ? undefined : 'Enter a date for the follow-up.';

/** Optional text as the API keeps it: without spaces around it, and null when there isn't any. */
export const textOrNull = (text: string): string | null => text.trim() || null;
