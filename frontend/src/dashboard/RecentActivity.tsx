import type { TimelineEntry } from '../api/types';
import { formatDateTime } from '../lib/format';
import { ACTIVITY_TYPE_NAMES, movedText } from '../lib/stages';
import { RecordLink } from '../ui/links';
import { Panel } from '../ui/Panel';

export const RecentActivity = ({ entries }: { entries: TimelineEntry[] }) => (
  <Panel title="Recent activity" className="flex min-h-0 flex-col">
    <div tabIndex={0} role="group" aria-label="Recent activity" className="scroller">
      {entries.length === 0 && (
        <p className="mt-2 text-list text-muted">Notes, calls, emails and stage changes show here as they happen.</p>
      )}
      <ul>
        {entries.map((entry) => (
          <li key={`${entry.kind} ${entry.id}`} className="pt-1.5 pb-[3px] text-list leading-[1.35]">
            <p className="wrap-anywhere">{entry.kind === 'activity' ? entry.description : movedText(entry)}</p>
            <div className="flex flex-wrap gap-x-2.5 text-small leading-6 text-muted">
              <span>{entry.kind === 'activity' ? ACTIVITY_TYPE_NAMES[entry.type] : 'Stage change'}</span>
              {entry.kind === 'activity' && entry.contact && <RecordLink to="contacts" record={entry.contact} />}
              {entry.deal && <RecordLink to="deals" record={entry.deal} />}
              <time dateTime={entry.happened_at} className="num">
                {formatDateTime(entry.happened_at)}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </Panel>
);
