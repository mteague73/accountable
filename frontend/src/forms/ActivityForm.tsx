import { useContacts, useDeals, useSaveActivity } from '../api/queries';
import type { Activity, ActivityFields } from '../api/types';
import { ACTIVITY_TYPE_NAMES, ACTIVITY_TYPES } from '../lib/stages';
import { FormDialog } from '../ui/Dialog';
import { DateField, DateTimeField } from '../ui/dates';
import { CheckField, ChoiceField, TextField } from '../ui/fields';
import { tell } from '../ui/messages';
import { Picker } from '../ui/Picker';
import { checkChoice, checkDescription, checkFollowUp, checkHappened } from './checks';
import { contactChoices, dealChoices } from './choices';
import { useForm } from './useForm';

type Props = {
  activity?: Activity;
  /** The record it's logged from, which it starts out linked to. */
  contactId?: number | null;
  dealId?: number | null;
  close: () => void;
};

/** Now, without the seconds, which the form doesn't show. */
const thisMinute = () => new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();

type Values = Omit<ActivityFields, 'happened_at'> & { happened_at: string | null };

const blank = (contactId: number | null, dealId: number | null): Values => ({
  type: 'note',
  description: '',
  happened_at: thisMinute(),
  contact_id: contactId,
  deal_id: dealId,
  follow_up_date: null,
  follow_up_done: false,
});

const valuesOf = (activity: Activity): Values => ({
  type: activity.type,
  description: activity.description,
  happened_at: activity.happened_at,
  contact_id: activity.contact?.id ?? null,
  deal_id: activity.deal?.id ?? null,
  follow_up_date: activity.follow_up_date,
  follow_up_done: activity.follow_up_done,
});

export function ActivityForm({ activity, contactId = null, dealId = null, close }: Props) {
  const { data: contacts = [] } = useContacts();
  const { data: deals = [] } = useDeals();

  const { values, change, field, dialog } = useForm({
    start: activity ? valuesOf(activity) : blank(contactId, dealId),
    check: (typed) => ({
      description: checkDescription(typed.description),
      happened_at: checkHappened(typed.happened_at, new Date()),
      contact_id: checkChoice(
        typed.contact_id,
        typed.deal_id === null ? 'Choose a contact, a deal or both.' : undefined,
      ),
      deal_id: checkChoice(typed.deal_id),
      follow_up_date: checkFollowUp(typed.follow_up_date),
    }),
    toFields: ({ description, happened_at, ...rest }) => ({
      ...rest,
      description: description.trim(),
      // The check above made sure of this.
      happened_at: happened_at!,
    }),
    save: useSaveActivity(),
    id: activity?.id,
    onSaved: () => {
      close();
      tell(activity ? 'Activity saved' : 'Activity logged');
    },
  });

  // On a deal its main contact comes first, and for a contact the deals they're the main contact on.
  const mainContact = deals.find((deal) => deal.id === values.deal_id)?.contact?.id;
  return (
    <FormDialog
      title={activity ? 'Edit activity' : 'Log activity'}
      saveLabel={activity ? 'Save changes' : 'Log activity'}
      onClose={close}
      {...dialog}
    >
      <TextField label="Description" isRequired lines={3} {...field('description')} />
      <div className="grid grid-cols-2 gap-4">
        <ChoiceField label="Type" isRequired choices={ACTIVITY_TYPES} names={ACTIVITY_TYPE_NAMES} {...field('type')} />
        <DateTimeField label="When it happened" isRequired {...field('happened_at')} />
        <Picker
          label="Contact"
          choices={contactChoices(contacts, (contact) => contact.id === mainContact)}
          {...field('contact_id')}
          onChange={(contact_id) => change({ contact_id })}
        />
        <Picker
          label="Deal"
          choices={dealChoices(deals, (deal) => values.contact_id !== null && deal.contact?.id === values.contact_id)}
          {...field('deal_id')}
          // Choosing either one settles a problem with both being empty.
          onChange={(deal_id) => change({ deal_id, contact_id: values.contact_id })}
        />
        <DateField
          label="Follow-up date"
          {...field('follow_up_date')}
          onChange={(follow_up_date) =>
            change({ follow_up_date, follow_up_done: follow_up_date !== null && values.follow_up_done })
          }
        />
        <div className="grid content-center pt-5">
          <CheckField
            label="Follow-up done"
            isDisabled={values.follow_up_date === null}
            value={values.follow_up_done}
            onChange={(follow_up_done) => change({ follow_up_done })}
          />
        </div>
      </div>
    </FormDialog>
  );
}
