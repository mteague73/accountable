import { useNavigate } from 'react-router';
import { useDeal } from '../api/queries';
import type { DealPage as Deal } from '../api/types';
import { ActivityForm } from '../forms/ActivityForm';
import { DealForm } from '../forms/DealForm';
import { DeleteDeal } from '../forms/DeleteDialogs';
import { money, percent } from '../lib/format';
import { useToday } from '../lib/today';
import { CloseDate } from '../tables/DealsPage';
import { Button } from '../ui/Button';
import { useDialog } from '../ui/Dialog';
import { RecordLink } from '../ui/links';
import { Panel } from '../ui/Panel';
import { Details, RecordHeading, RecordPage, TwoColumns } from './RecordPage';
import { StageControl } from './StageControl';
import { Timeline } from './Timeline';

function Contents({ deal }: { deal: Deal }) {
  const openDialog = useDialog();
  const navigate = useNavigate();
  const today = useToday();
  const { id, name, organization, contact, value, probability, timeline } = deal;
  const logActivity = () => openDialog((close) => <ActivityForm dealId={id} close={close} />);
  return (
    <>
      <RecordHeading
        name={name}
        onLog={logActivity}
        onEdit={() => openDialog((close) => <DealForm deal={deal} close={close} />)}
        onDelete={() =>
          openDialog((close) => (
            <DeleteDeal record={deal} close={close} onDeleted={() => void navigate('/deals', { replace: true })} />
          ))
        }
      />
      <TwoColumns
        left={
          <>
            <Panel title="Stage">
              <StageControl deal={deal} />
            </Panel>
            <Panel title="Details">
              <Details
                rows={[
                  ['Organization', <RecordLink to="organizations" record={organization} />],
                  ['Main contact', contact && <RecordLink to="contacts" record={contact} />],
                  ['Value', <span className="num">{money(value)}</span>],
                  ['Probability', <span className="num">{percent(probability)}</span>],
                  ['Close date', <CloseDate deal={deal} today={today} />],
                ]}
              />
            </Panel>
          </>
        }
        right={
          <Timeline
            entries={timeline}
            ifEmpty="Nothing has happened yet. Notes, calls, emails and stage changes go here."
            action={<Button onPress={logActivity}>Log activity</Button>}
          />
        }
      />
    </>
  );
}

export const DealPage = () => (
  <RecordPage section="deals" one="deal" load={useDeal}>
    {(deal) => <Contents deal={deal} />}
  </RecordPage>
);
