import type { Contact, Deal } from '../api/types';
import type { PickerChoice } from '../ui/Picker';

/** Puts the likeliest choices first, and otherwise keeps their order. */
const likelyFirst = <Row>(rows: Row[], isLikely: (row: Row) => boolean) => [
  ...rows.filter(isLikely),
  ...rows.filter((row) => !isLikely(row)),
];

export const contactChoices = (contacts: Contact[], isLikely: (contact: Contact) => boolean): PickerChoice[] =>
  likelyFirst(contacts, isLikely).map(({ id, name, organization }) => ({ id, name, detail: organization?.name }));

export const dealChoices = (deals: Deal[], isLikely: (deal: Deal) => boolean): PickerChoice[] =>
  likelyFirst(
    deals.toSorted((a, b) => a.name.localeCompare(b.name, 'en-US')),
    isLikely,
  ).map(({ id, name, organization }) => ({ id, name, detail: organization.name }));
