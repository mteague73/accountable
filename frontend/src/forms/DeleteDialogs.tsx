import {
  useContactDeletePreview,
  useDealDeletePreview,
  useDelete,
  useOrganizationDeletePreview,
  type RecordKind,
} from '../api/queries';
import type { Activity, Linked } from '../api/types';
import { counted } from '../lib/format';
import { Button } from '../ui/Button';
import { DialogButtons, DialogFrame, SaveProblem, useStartingButton } from '../ui/Dialog';
import { RecordLink } from '../ui/links';
import { tell } from '../ui/messages';

type ConfirmProps = {
  kind: RecordKind;
  id: number;
  title: string;
  /** "Delete contact", not "OK". */
  buttonLabel: string;
  /** What will happen, one sentence each. Undefined while that's being worked out. */
  effects: string[] | undefined;
  problem?: unknown;
  doneText: string;
  close: () => void;
  onDeleted?: (() => void) | undefined;
};

function ConfirmDelete({ kind, id, title, buttonLabel, effects, problem, doneText, close, onDeleted }: ConfirmProps) {
  const remove = useDelete(kind);
  const error = remove.error ?? problem;
  const confirm = () =>
    remove.mutate(id, {
      onSuccess: () => {
        close();
        tell(doneText);
        onDeleted?.();
      },
    });

  return (
    <DialogFrame title={title} role="alertdialog" width="w-[500px]" onClose={close}>
      <div className="grid min-h-[3lh] content-start gap-1.5">
        {effects?.map((effect) => (
          <p key={effect}>{effect}</p>
        ))}
        {effects && <p>This can't be undone.</p>}
      </div>
      {error != null && <SaveProblem error={error} />}
      <DialogButtons>
        <Button slot="close" ref={useStartingButton()}>
          Cancel
        </Button>
        <Button look="danger" onPress={confirm} isDisabled={!effects} isPending={remove.isPending}>
          {buttonLabel}
        </Button>
      </DialogButtons>
    </DialogFrame>
  );
}

type Props = { record: Linked; close: () => void; onDeleted?: () => void };

const activities = (count: number) => counted(count, 'activity', 'activities');

/** Only the sentences that are true for this record. */
const sentences = (...lines: (string | false)[]) => lines.filter((line) => line !== false);

export function DeleteOrganization({ record, close, onDeleted }: Props) {
  const { data, error } = useOrganizationDeletePreview(record.id);
  if (data && data.deals.length > 0) {
    const deals = data.deals.length === 1 ? 'a deal' : counted(data.deals.length, 'deal');
    return (
      <DialogFrame title={`${record.name} can't be deleted yet`} width="w-[500px]" onClose={close}>
        <p>{`It still has ${deals}. Move ${data.deals.length === 1 ? 'it' : 'them'} to another organization or delete ${data.deals.length === 1 ? 'it' : 'them'} first.`}</p>
        <ul className="grid max-h-60 gap-1.5 overflow-y-auto">
          {data.deals.map((deal) => (
            <li key={deal.id}>
              <RecordLink to="deals" record={deal} />
            </li>
          ))}
        </ul>
        <DialogButtons>
          <Button slot="close" look="main">
            Close
          </Button>
        </DialogButtons>
      </DialogFrame>
    );
  }
  return (
    <ConfirmDelete
      kind="organizations"
      id={record.id}
      title={`Delete ${record.name}?`}
      buttonLabel="Delete organization"
      problem={error}
      effects={
        data &&
        sentences(
          data.contacts > 0
            ? `Its ${counted(data.contacts, 'contact')} will stay, with no organization.`
            : 'It has no contacts and no deals.',
        )
      }
      doneText={`Deleted ${record.name}`}
      close={close}
      onDeleted={onDeleted}
    />
  );
}

export function DeleteContact({ record, close, onDeleted }: Props) {
  const { data, error } = useContactDeletePreview(record.id);
  return (
    <ConfirmDelete
      kind="contacts"
      id={record.id}
      title={`Delete ${record.name}?`}
      buttonLabel="Delete contact"
      problem={error}
      effects={
        data &&
        sentences(
          data.deals > 0 && `${counted(data.deals, 'deal')} will stay, with no main contact.`,
          data.activities_deleted > 0 && `${activities(data.activities_deleted)} linked only to them will be deleted.`,
          data.activities_kept > 0 &&
            `${activities(data.activities_kept)} also linked to a deal will stay on the deal.`,
          data.deals + data.activities_deleted + data.activities_kept === 0 && 'They have no deals and no activities.',
        )
      }
      doneText={`Deleted ${record.name}`}
      close={close}
      onDeleted={onDeleted}
    />
  );
}

export function DeleteDeal({ record, close, onDeleted }: Props) {
  const { data, error } = useDealDeletePreview(record.id);
  return (
    <ConfirmDelete
      kind="deals"
      id={record.id}
      title={`Delete ${record.name}?`}
      buttonLabel="Delete deal"
      problem={error}
      effects={
        data &&
        sentences(
          data.stage_changes > 0 && `Its ${counted(data.stage_changes, 'stage change')} will be deleted.`,
          data.activities_deleted > 0 && `${activities(data.activities_deleted)} linked only to it will be deleted.`,
          data.activities_kept > 0 &&
            `${activities(data.activities_kept)} also linked to a contact will stay on the contact.`,
          data.stage_changes + data.activities_deleted + data.activities_kept === 0 && 'It has no history.',
        )
      }
      doneText={`Deleted ${record.name}`}
      close={close}
      onDeleted={onDeleted}
    />
  );
}

export function DeleteActivity({ activity, close }: { activity: Activity; close: () => void }) {
  return (
    <ConfirmDelete
      kind="activities"
      id={activity.id}
      title={`Delete this ${activity.type}?`}
      buttonLabel="Delete activity"
      effects={sentences(
        `"${activity.description}"`,
        activity.follow_up_date !== null && 'Its follow-up will be deleted too.',
      )}
      doneText="Activity deleted"
      close={close}
    />
  );
}
