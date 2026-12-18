import { useNavigate } from 'react-router';
import { useOrganization } from '../api/queries';
import type { OrganizationPage as Organization } from '../api/types';
import { DeleteOrganization } from '../forms/DeleteDialogs';
import { OrganizationForm } from '../forms/OrganizationForm';
import { money } from '../lib/format';
import { useDialog } from '../ui/Dialog';
import { WebLink } from '../ui/links';
import { Panel } from '../ui/Panel';
import { ContactList, DealList } from './lists';
import { Details, RecordHeading, RecordPage, TwoColumns } from './RecordPage';
import { Timeline } from './Timeline';

function Contents({ organization }: { organization: Organization }) {
  const openDialog = useDialog();
  const navigate = useNavigate();
  const { name, website, industry, notes, open_pipeline, contacts, deals, timeline } = organization;
  return (
    <>
      <RecordHeading
        name={name}
        onEdit={() => openDialog((close) => <OrganizationForm organization={organization} close={close} />)}
        onDelete={() =>
          openDialog((close) => (
            <DeleteOrganization
              record={organization}
              close={close}
              onDeleted={() => void navigate('/organizations', { replace: true })}
            />
          ))
        }
      />
      <TwoColumns
        left={
          <>
            <Panel title="Details">
              <Details
                rows={[
                  ['Website', website && <WebLink address={website} />],
                  ['Industry', industry],
                  ['Open pipeline', <span className="num">{money(open_pipeline)}</span>],
                  ['Notes', notes],
                ]}
              />
            </Panel>
            <ContactList contacts={contacts} />
            <DealList deals={deals} />
          </>
        }
        right={
          <Timeline
            entries={timeline}
            ifEmpty="Nothing has happened yet. Activities logged with its contacts and deals show here."
          />
        }
      />
    </>
  );
}

export const OrganizationPage = () => (
  <RecordPage section="organizations" one="organization" load={useOrganization}>
    {(organization) => <Contents organization={organization} />}
  </RecordPage>
);
