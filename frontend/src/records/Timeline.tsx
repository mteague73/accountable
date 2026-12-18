import type { ReactNode } from 'react';
import { messageOf } from '../api/client';
import { useSaveActivity } from '../api/queries';
import type { Activity, StageChange, TimelineEntry } from '../api/types';
import { ActivityForm } from '../forms/ActivityForm';
import { DeleteActivity } from '../forms/DeleteDialogs';
import { formatDate, formatDateTime } from '../lib/format';
import { ACTIVITY_TYPE_NAMES, movedText } from '../lib/stages';
import { useToday } from '../lib/today';
import { Button } from '../ui/Button';
import { useDialog } from '../ui/Dialog';
import { CheckField } from '../ui/fields';
import { RecordLink } from '../ui/links';
import { tell } from '../ui/messages';
import { Panel } from '../ui/Panel';
import { Empty } from '../ui/states';
import { AlertTag } from '../ui/Tag';

/** When it happened, and what it's linked to. */
const Facts = ({ entry }: { entry: TimelineEntry }) => (
  <p className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-list">
    <time dateTime={entry.happened_at} className="num text-small text-muted">
      {formatDateTime(entry.happened_at)}
    </time>
    {entry.kind === 'activity' && entry.contact && <RecordLink to="contacts" record={entry.contact} />}
    {entry.deal && <RecordLink to="deals" record={entry.deal} />}
  </p>
);

function FollowUp({ activity }: { activity: Activity & { follow_up_date: string } }) {
  const save = useSaveActivity();
  const today = useToday();
  const mark = (follow_up_done: boolean) =>
    save.mutate(
      { id: activity.id, fields: { follow_up_done } },
      { onError: (error) => tell(messageOf(error), { problem: true }) },
    );
  const isOverdue = !activity.follow_up_done && activity.follow_up_date < today;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-list">
      <span>
        Follow-up <span className={`num ${isOverdue ? 'text-alert' : ''}`}>{formatDate(activity.follow_up_date)}</span>
      </span>
      {isOverdue && <AlertTag>Overdue</AlertTag>}
      <CheckField
        label="Done"
        describedAs={`Done: ${activity.description}`}
        value={activity.follow_up_done}
        onChange={mark}
      />
    </div>
  );
}

const hasFollowUp = (activity: Activity): activity is Activity & { follow_up_date: string } =>
  activity.follow_up_date !== null;

function ActivityEntry({ activity }: { activity: Activity }) {
  const openDialog = useDialog();
  const { description } = activity;
  return (
    <>
      <div className="min-w-0">
        <p className="wrap-anywhere whitespace-pre-line">{description}</p>
        <Facts entry={activity} />
        {hasFollowUp(activity) && <FollowUp activity={activity} />}
      </div>
      <div className="-mt-0.5 -mr-2 flex self-start">
        <Button
          look="plain"
          size="small"
          aria-label={`Edit: ${description}`}
          onPress={() => openDialog((close) => <ActivityForm activity={activity} close={close} />)}
        >
          Edit
        </Button>
        <Button
          look="plain"
          size="small"
          aria-label={`Delete: ${description}`}
          onPress={() => openDialog((close) => <DeleteActivity activity={activity} close={close} />)}
        >
          Delete
        </Button>
      </div>
    </>
  );
}

const StageEntry = ({ change }: { change: StageChange }) => (
  <div className="min-w-0">
    <p>{movedText(change)}</p>
    <Facts entry={change} />
  </div>
);

/** Everything that has happened, newest first. */
export function Timeline({
  entries,
  ifEmpty,
  action,
}: {
  entries: TimelineEntry[];
  ifEmpty: string;
  action?: ReactNode;
}) {
  return (
    <Panel title="Timeline">
      {entries.length === 0 && <Empty action={action}>{ifEmpty}</Empty>}
      <ol className="mt-3 grid gap-4 empty:hidden">
        {entries.map((entry) => (
          <li key={`${entry.kind} ${entry.id}`} className="grid grid-cols-[48px_minmax(0,1fr)_auto] gap-x-3">
            <span className="font-semibold">
              {entry.kind === 'activity' ? ACTIVITY_TYPE_NAMES[entry.type] : 'Stage'}
            </span>
            {entry.kind === 'activity' ? <ActivityEntry activity={entry} /> : <StageEntry change={entry} />}
          </li>
        ))}
      </ol>
    </Panel>
  );
}
