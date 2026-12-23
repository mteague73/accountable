import type { Contact, Deal } from '../api/types';
import { counted, formatDate, money } from '../lib/format';
import { isLate } from '../lib/stages';
import { useToday } from '../lib/today';
import { RecordLink } from '../ui/links';
import { Panel } from '../ui/Panel';
import { AlertTag, StageTag, StatusTag } from '../ui/Tag';

// The lines are tall enough to click one link without hitting the one under it.
const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 leading-6 wrap-anywhere';

const Count = ({ children }: { children: string }) => <span className="text-list text-muted">{children}</span>;

export const ContactList = ({ contacts }: { contacts: Contact[] }) => (
  <Panel title="Contacts" note={<Count>{counted(contacts.length, 'contact')}</Count>}>
    {contacts.length === 0 && <p className="mt-2 text-muted">Nobody here yet.</p>}
    <ul className="mt-3 grid gap-3 empty:hidden">
      {contacts.map((contact) => (
        <li key={contact.id} className={ROW}>
          <RecordLink to="contacts" record={contact} className="font-semibold" />
          <StatusTag status={contact.status} />
          <span className="text-list text-muted">{contact.job_title}</span>
        </li>
      ))}
    </ul>
  </Panel>
);

export function DealList({ deals, withOrganization = false }: { deals: Deal[]; withOrganization?: boolean }) {
  const today = useToday();
  return (
    <Panel title="Deals" note={<Count>{counted(deals.length, 'deal')}</Count>}>
      {deals.length === 0 && <p className="mt-2 text-muted">No deals yet.</p>}
      <ul className="mt-3 grid gap-3 empty:hidden">
        {deals.map((deal) => (
          <li key={deal.id} className={ROW}>
            <RecordLink to="deals" record={deal} className="font-semibold" />
            <span className="num text-right">{money(deal.value)}</span>
            <span className="flex items-center gap-2 text-list">
              <StageTag stage={deal.stage} />
              {withOrganization && <RecordLink to="organizations" record={deal.organization} />}
            </span>
            <span className="flex items-center justify-end gap-2">
              {isLate(deal, today) && <AlertTag>Late</AlertTag>}
              <span className={`num text-small ${isLate(deal, today) ? 'text-error' : 'text-muted'}`}>
                {formatDate(deal.close_date)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
