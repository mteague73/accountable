import { useMemo } from 'react';
import { useDeals } from '../api/queries';
import type { Deal } from '../api/types';
import { DealForm } from '../forms/DealForm';
import { DeleteDeal } from '../forms/DeleteDialogs';
import { formatDate, money, percent } from '../lib/format';
import { isLate, STAGE_NAMES, STAGES } from '../lib/stages';
import { useToday } from '../lib/today';
import { useDialog } from '../ui/Dialog';
import { RecordLink } from '../ui/links';
import { AlertTag, StageTag } from '../ui/Tag';
import type { RecordColumn } from './RecordTable';
import { TableScreen } from './TableScreen';
import { useTableView } from './view';

/** A deal's close date, with a tag if it's late. */
export function CloseDate({ deal, today }: { deal: Deal; today: string }) {
  if (!isLate(deal, today)) return <span className="num text-list">{formatDate(deal.close_date)}</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="num text-list text-error">{formatDate(deal.close_date)}</span>
      <AlertTag>Late</AlertTag>
    </span>
  );
}

export const dealColumns = (today: string): RecordColumn<Deal>[] => [
  {
    id: 'name',
    heading: 'Name',
    text: ({ name }) => name,
    cell: (deal) => <RecordLink to="deals" record={deal} className="font-semibold" />,
  },
  {
    id: 'organization',
    heading: 'Organization',
    text: ({ organization }) => organization.name,
    cell: ({ organization }) => <RecordLink to="organizations" record={organization} />,
  },
  {
    id: 'contact',
    heading: 'Main contact',
    text: ({ contact }) => contact?.name ?? '',
    cell: ({ contact }) => contact && <RecordLink to="contacts" record={contact} />,
  },
  {
    id: 'stage',
    heading: 'Stage',
    text: ({ stage }) => STAGE_NAMES[stage],
    sortBy: ({ stage }) => STAGES.indexOf(stage),
    cell: ({ stage }) => <StageTag stage={stage} />,
  },
  {
    id: 'value',
    heading: 'Value',
    text: ({ value }) => money(value),
    sortBy: ({ value }) => value,
    isNumber: true,
  },
  {
    id: 'probability',
    heading: 'Probability',
    text: ({ probability }) => percent(probability),
    sortBy: ({ probability }) => probability,
    isNumber: true,
  },
  {
    id: 'close',
    heading: 'Close date',
    text: (deal) => `${formatDate(deal.close_date)}${isLate(deal, today) ? ' Late' : ''}`,
    sortBy: ({ close_date }) => close_date,
    cell: (deal) => <CloseDate deal={deal} today={today} />,
  },
];

export function DealsPage() {
  const openDialog = useDialog();
  const today = useToday();
  return (
    <TableScreen
      title="Deals"
      one="deal"
      query={useDeals()}
      columns={useMemo(() => dealColumns(today), [today])}
      view={useTableView({ id: 'close', desc: true })}
      whatBelongs="Your potential sales go here, each with its stage, value and close date."
      onAdd={() => openDialog((close) => <DealForm close={close} />)}
      onEdit={(deal) => openDialog((close) => <DealForm deal={deal} close={close} />)}
      onDelete={(deal) => openDialog((close) => <DeleteDeal record={deal} close={close} />)}
    />
  );
}
