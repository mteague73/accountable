import { useNavigate } from 'react-router';
import { useContact } from '../api/queries';
import type { ContactPage as Contact } from '../api/types';
import { ActivityForm } from '../forms/ActivityForm';
import { ContactForm } from '../forms/ContactForm';
import { DeleteContact } from '../forms/DeleteDialogs';
import { Button } from '../ui/Button';
import { useDialog } from '../ui/Dialog';
import { EmailLink, RecordLink } from '../ui/links';
import { Panel } from '../ui/Panel';
import { StatusTag } from '../ui/Tag';
import { DealList } from './lists';
import { Details, RecordHeading, RecordPage, TwoColumns } from './RecordPage';
import { Timeline } from './Timeline';

function Contents({ contact }: { contact: Contact }) {
  const openDialog = useDialog();
  const navigate = useNavigate();
  const { id, name, email, phone, job_title, status, organization, deals, timeline } = contact;
  const logActivity = () => openDialog((close) => <ActivityForm contactId={id} close={close} />);
  return (
    <>
      <RecordHeading
        name={name}
        tags={<StatusTag status={status} />}
        onLog={logActivity}
        onEdit={() => openDialog((close) => <ContactForm contact={contact} close={close} />)}
        onDelete={() =>
          openDialog((close) => (
            <DeleteContact
              record={contact}
              close={close}
              onDeleted={() => void navigate('/contacts', { replace: true })}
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
                  ['Organization', organization && <RecordLink to="organizations" record={organization} />],
                  ['Job title', job_title],
                  ['Email', email && <EmailLink address={email} />],
                  ['Phone', phone && <span className="num">{phone}</span>],
                ]}
              />
            </Panel>
            <DealList deals={deals} withOrganization />
          </>
        }
        right={
          <Timeline
            entries={timeline}
            ifEmpty="Nothing has happened yet. Notes, calls and emails with them go here."
            action={<Button onPress={logActivity}>Log activity</Button>}
          />
        }
      />
    </>
  );
}

export const ContactPage = () => (
  <RecordPage section="contacts" one="contact" load={useContact}>
    {(contact) => <Contents contact={contact} />}
  </RecordPage>
);
