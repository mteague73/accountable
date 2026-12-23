import { useCallback } from 'react';
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { useContacts } from '../api/queries';
import type { Contact } from '../api/types';
import { ContactForm } from '../forms/ContactForm';
import { DeleteContact } from '../forms/DeleteDialogs';
import { STATUS_NAMES, STATUSES } from '../lib/stages';
import { useDialog } from '../ui/Dialog';
import { EmailLink, RecordLink } from '../ui/links';
import { StatusTag } from '../ui/Tag';
import type { RecordColumn } from './RecordTable';
import { TableScreen } from './TableScreen';
import { useTableView } from './view';

export const CONTACT_COLUMNS: RecordColumn<Contact>[] = [
  {
    id: 'name',
    heading: 'Name',
    text: ({ name }) => name,
    cell: (contact) => <RecordLink to="contacts" record={contact} className="font-semibold" />,
  },
  { id: 'job', heading: 'Job title', text: ({ job_title }) => job_title ?? '' },
  {
    id: 'organization',
    heading: 'Organization',
    text: ({ organization }) => organization?.name ?? '',
    cell: ({ organization }) => organization && <RecordLink to="organizations" record={organization} />,
  },
  {
    id: 'email',
    heading: 'Email',
    text: ({ email }) => email ?? '',
    cell: ({ email }) => email && <EmailLink address={email} />,
  },
  {
    id: 'phone',
    heading: 'Phone',
    text: ({ phone }) => phone ?? '',
    cell: ({ phone }) => <span className="num text-list">{phone}</span>,
  },
  {
    id: 'status',
    heading: 'Status',
    text: ({ status }) => STATUS_NAMES[status],
    sortBy: ({ status }) => STATUSES.indexOf(status),
    cell: ({ status }) => <StatusTag status={status} />,
  },
];

const CHOICE =
  'rounded-lg px-3 py-1.5 text-list font-medium hover:bg-hover data-selected:bg-ink data-selected:text-on-ink';

function StatusFilter({
  contacts,
  value,
  onChange,
}: {
  contacts: Contact[];
  value: string;
  onChange: (status: string) => void;
}) {
  const choices = [
    { id: 'all', name: 'All', count: contacts.length },
    ...STATUSES.map((status) => ({
      id: status,
      name: STATUS_NAMES[status],
      count: contacts.filter((contact) => contact.status === status).length,
    })),
  ];
  return (
    <ToggleButtonGroup
      aria-label="Status"
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value || 'all']}
      onSelectionChange={(keys) => {
        const [chosen] = keys;
        onChange(chosen === 'all' ? '' : String(chosen));
      }}
      className="flex gap-1 rounded-[10px] bg-page p-1"
    >
      {choices.map(({ id, name, count }) => (
        <ToggleButton key={id} id={id} className={CHOICE}>
          {name} <span className="num text-small">{count.toLocaleString('en-US')}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export function ContactsPage() {
  const openDialog = useDialog();
  const view = useTableView({ id: 'name', desc: false });
  const { status } = view;
  const keeps = useCallback((contact: Contact) => status === '' || contact.status === status, [status]);
  return (
    <TableScreen
      title="Contacts"
      one="contact"
      query={useContacts()}
      columns={CONTACT_COLUMNS}
      view={view}
      filter={{
        keeps,
        control: (found) => <StatusFilter contacts={found} value={status} onChange={view.setStatus} />,
      }}
      whatBelongs="The people you deal with go here, from new leads to customers."
      onAdd={() => openDialog((close) => <ContactForm close={close} />)}
      onEdit={(contact) => openDialog((close) => <ContactForm contact={contact} close={close} />)}
      onDelete={(contact) => openDialog((close) => <DeleteContact record={contact} close={close} />)}
    />
  );
}
