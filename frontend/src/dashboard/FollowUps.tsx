import { useRef } from 'react';
import { messageOf } from '../api/client';
import { useSaveActivity } from '../api/queries';
import type { Activity, Dashboard } from '../api/types';
import { formatDate } from '../lib/format';
import { Button } from '../ui/Button';
import { RecordLink } from '../ui/links';
import { tell } from '../ui/messages';
import { Panel } from '../ui/Panel';
import { AlertTag } from '../ui/Tag';

type Props = { followUps: Dashboard['follow_ups'] };

export function FollowUps({ followUps: { overdue, upcoming } }: Props) {
  const save = useSaveActivity();
  const list = useRef<HTMLDivElement>(null);

  // Waits for the save itself. What's given to `mutate` isn't called once the dashboard has gone, and Undo
  // can be pressed on any screen.
  const mark = async (activity: Activity, follow_up_done: boolean) => {
    try {
      await save.mutateAsync({ id: activity.id, fields: { follow_up_done } });
    } catch (error) {
      tell(messageOf(error), { problem: true });
      return;
    }
    if (!follow_up_done) return;
    // Its button is about to go, so the keyboard stays with the list.
    list.current?.focus();
    tell(`Marked done: ${activity.description}`, { action: { label: 'Undo', run: () => void mark(activity, false) } });
  };

  const items = (activities: Activity[], isOverdue: boolean) => (
    <ul>
      {activities.map((activity) => (
        <li key={activity.id} className="py-[5px]">
          <div className="flex items-start justify-between gap-2.5">
            <p className="text-list leading-[1.35] font-medium wrap-anywhere">{activity.description}</p>
            <Button size="small" aria-label={`Done: ${activity.description}`} onPress={() => void mark(activity, true)}>
              Done
            </Button>
          </div>
          <div className="flex items-start justify-between gap-2.5 text-small leading-5">
            {/* Links that wrap are 24 pixels apart, so each is easy to hit (WCAG 2.2 target size). */}
            <span className="flex flex-wrap gap-x-2.5 gap-y-1 wrap-anywhere">
              {activity.contact && <RecordLink to="contacts" record={activity.contact} />}
              {activity.deal && <RecordLink to="deals" record={activity.deal} />}
            </span>
            <span className={`num ${isOverdue ? 'text-error' : 'text-muted'}`}>
              {formatDate(activity.follow_up_date!)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );

  const heading = 'mt-2 mb-px flex items-center gap-2 text-list';
  const count = (activities: Activity[]) => (
    <span className="num text-small font-normal text-muted">{activities.length}</span>
  );
  return (
    <Panel title="Follow-ups" className="flex min-h-0 flex-col">
      {/* Each item can be reached with the keyboard, which scrolls the list, so it needn't be itself. */}
      <div ref={list} tabIndex={-1} role="group" aria-label="Follow-ups" className="scroller">
        {overdue.length + upcoming.length === 0 && (
          <p className="mt-2 text-list text-muted">
            Nothing to follow up in the next 7 days. Add a follow-up date when you log an activity, and it shows here.
          </p>
        )}
        {overdue.length > 0 && (
          <>
            <h3 className={heading}>
              <AlertTag>Overdue</AlertTag>
              {count(overdue)}
            </h3>
            {items(overdue, true)}
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <h3 className={heading}>Next 7 days {count(upcoming)}</h3>
            {items(upcoming, false)}
          </>
        )}
      </div>
    </Panel>
  );
}
