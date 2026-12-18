import type { Deal } from '../api/types';
import { formatDate } from '../lib/format';
import { isOpen, STAGE_NAMES } from '../lib/stages';
import { useDialog } from '../ui/Dialog';
import { tell } from '../ui/messages';
import { DealForm } from './DealForm';

/**
 * Says that a deal has moved. Won and Lost also change its close date, so the message gives the old
 * date and the new one, with a button to change it.
 */
export function useTellMoved() {
  const openDialog = useDialog();
  return (before: Deal, after: Deal) => {
    const moved = `Moved to ${STAGE_NAMES[after.stage]}`;
    if (isOpen(after.stage)) return tell(moved);
    const dates = `Close date changed from ${formatDate(before.close_date)} to ${formatDate(after.close_date)}.`;
    tell(before.close_date === after.close_date ? moved : `${moved}. ${dates}`, {
      action: { label: 'Edit', run: () => openDialog((close) => <DealForm deal={after} close={close} />) },
    });
  };
}
