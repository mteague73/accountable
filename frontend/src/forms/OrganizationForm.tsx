import { useOrganizations, useSaveOrganization } from '../api/queries';
import type { Organization } from '../api/types';
import { FormDialog } from '../ui/Dialog';
import { TextField } from '../ui/fields';
import { SuggestField } from '../ui/Picker';
import { checkName, checkWebsite, textOrNull } from './checks';
import { tellSaved } from './saved';
import { useForm } from './useForm';

type Props = { organization?: Organization; close: () => void };

export function OrganizationForm({ organization, close }: Props) {
  const { data: organizations = [] } = useOrganizations();
  const industries = [...new Set(organizations.map(({ industry }) => industry).filter((name) => name !== null))].sort();

  const { field, dialog } = useForm({
    start: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
    check: ({ name, website }) => ({ name: checkName(name), website: checkWebsite(website) }),
    toFields: ({ name, website, industry, notes }) => ({
      name: name.trim(),
      website: textOrNull(website),
      industry: textOrNull(industry),
      notes: textOrNull(notes),
    }),
    save: useSaveOrganization(),
    id: organization?.id,
    onSaved: (saved) => {
      close();
      tellSaved('organizations', saved, !organization);
    },
  });

  return (
    <FormDialog
      title={organization ? `Edit ${organization.name}` : 'Add organization'}
      saveLabel={organization ? 'Save changes' : 'Add organization'}
      onClose={close}
      {...dialog}
    >
      <TextField label="Name" isRequired autoFocus {...field('name')} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Website" {...field('website')} />
        <SuggestField label="Industry" suggestions={industries} {...field('industry')} />
      </div>
      <TextField label="Notes" lines={4} {...field('notes')} />
    </FormDialog>
  );
}
