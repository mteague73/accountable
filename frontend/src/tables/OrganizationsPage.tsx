import { useOrganizations } from '../api/queries';
import type { Organization } from '../api/types';
import { DeleteOrganization } from '../forms/DeleteDialogs';
import { OrganizationForm } from '../forms/OrganizationForm';
import { money } from '../lib/format';
import { useDialog } from '../ui/Dialog';
import { RecordLink, WebLink } from '../ui/links';
import type { RecordColumn } from './RecordTable';
import { TableScreen } from './TableScreen';
import { useTableView } from './view';

const COLUMNS: RecordColumn<Organization>[] = [
  {
    id: 'name',
    heading: 'Name',
    text: ({ name }) => name,
    cell: (organization) => <RecordLink to="organizations" record={organization} className="font-semibold" />,
  },
  { id: 'industry', heading: 'Industry', text: ({ industry }) => industry ?? '' },
  {
    id: 'website',
    heading: 'Website',
    text: ({ website }) => website ?? '',
    cell: ({ website }) => website && <WebLink address={website} />,
  },
  {
    id: 'contacts',
    heading: 'Contacts',
    text: ({ contact_count }) => contact_count.toLocaleString('en-US'),
    sortBy: ({ contact_count }) => contact_count,
    isNumber: true,
  },
  {
    id: 'deals',
    heading: 'Deals',
    text: ({ deal_count }) => deal_count.toLocaleString('en-US'),
    sortBy: ({ deal_count }) => deal_count,
    isNumber: true,
  },
  {
    id: 'open',
    heading: 'Open pipeline',
    text: ({ open_pipeline }) => money(open_pipeline),
    sortBy: ({ open_pipeline }) => open_pipeline,
    isNumber: true,
  },
];

export function OrganizationsPage() {
  const openDialog = useDialog();
  return (
    <TableScreen
      title="Organizations"
      one="organization"
      query={useOrganizations()}
      columns={COLUMNS}
      view={useTableView({ id: 'name', desc: false })}
      whatBelongs="The companies you do business with go here, each with its contacts and deals."
      onAdd={() => openDialog((close) => <OrganizationForm close={close} />)}
      onEdit={(organization) => openDialog((close) => <OrganizationForm organization={organization} close={close} />)}
      onDelete={(organization) => openDialog((close) => <DeleteOrganization record={organization} close={close} />)}
    />
  );
}
