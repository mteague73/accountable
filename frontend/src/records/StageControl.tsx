import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { messageOf } from '../api/client';
import { useSaveDeal } from '../api/queries';
import type { Deal, Stage } from '../api/types';
import { useTellMoved } from '../forms/moved';
import { STAGE_NAMES, STAGES } from '../lib/stages';
import { tell } from '../ui/messages';
import { STAGE_FILL } from '../ui/Tag';

/** The six stages in order, with the deal's own filled in. Choosing another moves the deal there. */
export function StageControl({ deal }: { deal: Deal }) {
  const save = useSaveDeal();
  const tellMoved = useTellMoved();
  const move = (stage: Stage) =>
    save.mutate(
      { id: deal.id, fields: { stage } },
      {
        onSuccess: (moved) => tellMoved(deal, moved),
        onError: (error) => tell(messageOf(error), { problem: true }),
      },
    );
  return (
    <ToggleButtonGroup
      aria-label="Stage"
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[deal.stage]}
      // Not switched off while saving, which would take the keyboard away from the button.
      onSelectionChange={([chosen]) => !save.isPending && chosen !== deal.stage && move(chosen as Stage)}
      className="mt-3 grid grid-cols-3 gap-1.5"
    >
      {STAGES.map((stage) => (
        <ToggleButton
          key={stage}
          id={stage}
          className={({ isSelected }) =>
            `rounded-lg px-2 py-2 text-list font-semibold ${isSelected ? STAGE_FILL[stage] : 'bg-page hover:bg-hover'}`
          }
        >
          {STAGE_NAMES[stage]}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
