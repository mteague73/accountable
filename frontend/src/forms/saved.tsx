import type { Linked } from '../api/types';
import { RecordLink } from '../ui/links';
import { tell } from '../ui/messages';

/** Confirms that a record was added or changed, with a link to it. */
export function tellSaved(kind: 'organizations' | 'contacts' | 'deals', record: Linked, isNew: boolean) {
  tell(
    <>
      {isNew ? 'Added' : 'Saved'} <RecordLink to={kind} record={record} />
    </>,
  );
}
