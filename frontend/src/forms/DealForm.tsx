import { useState } from 'react';
import { useContacts, useOrganizations, useSaveDeal } from '../api/queries';
import type { Deal, DealFields, Stage } from '../api/types';
import { isOpen, STAGE_NAMES, STAGES, USUAL_PROBABILITY } from '../lib/stages';
import { useToday } from '../lib/today';
import { FormDialog } from '../ui/Dialog';
import { DateField, PART_OF_A_DATE } from '../ui/dates';
import { ChoiceField, NumberField, TextField } from '../ui/fields';
import { Picker } from '../ui/Picker';
import { checkChoice, checkCloseDate, checkName, checkProbability, checkValue } from './checks';
import { chooseStage } from './dealStage';
import { contactChoices } from './choices';
import { tellSaved } from './saved';
import { useForm } from './useForm';

type Props = {
  deal?: Deal;
  /** The stage a new deal starts at. */
  stage?: Stage;
  close: () => void;
};

type Values = Omit<DealFields, 'organization_id' | 'value' | 'probability' | 'close_date'> & {
  organization_id: number | null;
  value: number | null;
  probability: number | null;
  close_date: string | null;
};

const blank = (stage: Stage, today: string): Values => ({
  name: '',
  organization_id: null,
  contact_id: null,
  stage,
  value: null,
  probability: USUAL_PROBABILITY[stage],
  close_date: isOpen(stage) ? null : today,
});

const valuesOf = ({ name, organization, contact, stage, value, probability, close_date }: Deal): Values => ({
  name,
  organization_id: organization.id,
  contact_id: contact?.id ?? null,
  stage,
  value,
  probability,
  close_date,
});

export function DealForm({ deal, stage = 'new', close }: Props) {
  const today = useToday();
  const { data: organizations = [] } = useOrganizations();
  const { data: contacts = [] } = useContacts();

  const { start, values, change, field, dialog } = useForm({
    start: deal ? valuesOf(deal) : blank(stage, today),
    check: (typed) => ({
      name: checkName(typed.name),
      organization_id: checkChoice(typed.organization_id, 'Choose an organization.'),
      contact_id: checkChoice(typed.contact_id),
      value: checkValue(typed.value),
      probability: checkProbability(typed.probability),
      close_date: checkCloseDate(typed.close_date, typed.stage, today),
    }),
    toFields: ({ name, organization_id, value, probability, close_date, ...rest }) => ({
      ...rest,
      name: name.trim(),
      // The check above made sure of these.
      organization_id: organization_id!,
      value: value!,
      probability: probability!,
      close_date: close_date!,
    }),
    save: useSaveDeal(),
    id: deal?.id,
    onSaved: (saved) => {
      close();
      tellSaved('deals', saved, !deal);
    },
  });

  const [openDate, setOpenDate] = useState<string | null>();
  const choose = (chosen: Stage) => {
    // Today's date takes the place of a half-typed one, which can't be brought back.
    if (isOpen(values.stage)) setOpenDate(values.close_date === PART_OF_A_DATE ? null : values.close_date);
    change(chooseStage(chosen, values, start, today, openDate));
  };

  const isClosed = !isOpen(values.stage);
  return (
    <FormDialog
      title={deal ? `Edit ${deal.name}` : 'Add deal'}
      saveLabel={deal ? 'Save changes' : 'Add deal'}
      onClose={close}
      {...dialog}
    >
      <TextField label="Name" isRequired {...field('name')} />
      <Picker label="Organization" isRequired choices={organizations} {...field('organization_id')} />
      <Picker
        label="Main contact"
        choices={contactChoices(contacts, (contact) => contact.organization?.id === values.organization_id)}
        {...field('contact_id')}
      />
      <div className="grid grid-cols-2 gap-4">
        <ChoiceField
          label="Stage"
          isRequired
          choices={STAGES}
          names={STAGE_NAMES}
          {...field('stage')}
          onChange={choose}
        />
        <NumberField label="Value" isRequired format="dollars" {...field('value')} />
        <NumberField
          label="Probability"
          isRequired
          format="percent"
          isDisabled={isClosed}
          hint={
            isClosed &&
            `Always ${USUAL_PROBABILITY[values.stage]}% for a ${STAGE_NAMES[values.stage].toLowerCase()} deal`
          }
          {...field('probability')}
        />
        <DateField label="Close date" isRequired {...field('close_date')} />
      </div>
    </FormDialog>
  );
}
