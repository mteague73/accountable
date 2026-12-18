import { useOrganizations, useSaveContact } from '../api/queries';
import type { Contact, Status } from '../api/types';
import { STATUS_NAMES, STATUSES } from '../lib/stages';
import { FormDialog } from '../ui/Dialog';
import { ChoiceField, TextField } from '../ui/fields';
import { Picker } from '../ui/Picker';
import { checkChoice, checkEmail, checkName, textOrNull } from './checks';
import { tellSaved } from './saved';
import { useForm } from './useForm';

type Props = { contact?: Contact; close: () => void };

const startingValues = (contact: Contact | undefined) => ({
  name: contact?.name ?? '',
  email: contact?.email ?? '',
  phone: contact?.phone ?? '',
  job_title: contact?.job_title ?? '',
  organization_id: contact?.organization?.id ?? null,
  status: contact?.status ?? ('lead' as Status),
});

export function ContactForm({ contact, close }: Props) {
  const { data: organizations = [] } = useOrganizations();

  const { field, dialog } = useForm({
    start: startingValues(contact),
    check: ({ name, email, organization_id }) => ({
      name: checkName(name),
      email: checkEmail(email),
      organization_id: checkChoice(organization_id),
    }),
    toFields: ({ name, email, phone, job_title, organization_id, status }) => ({
      name: name.trim(),
      email: textOrNull(email),
      phone: textOrNull(phone),
      job_title: textOrNull(job_title),
      organization_id,
      status,
    }),
    save: useSaveContact(),
    id: contact?.id,
    onSaved: (saved) => {
      close();
      tellSaved('contacts', saved, !contact);
    },
  });

  return (
    <FormDialog
      title={contact ? `Edit ${contact.name}` : 'Add contact'}
      saveLabel={contact ? 'Save changes' : 'Add contact'}
      onClose={close}
      {...dialog}
    >
      <TextField label="Name" isRequired {...field('name')} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Email" type="email" {...field('email')} />
        <TextField label="Phone" type="tel" {...field('phone')} />
        <TextField label="Job title" {...field('job_title')} />
        <ChoiceField label="Status" isRequired choices={STATUSES} names={STATUS_NAMES} {...field('status')} />
      </div>
      <Picker label="Organization" choices={organizations} {...field('organization_id')} />
    </FormDialog>
  );
}
