import { DragDropContext, type DropResult, type ResponderProvided } from '@hello-pangea/dnd';
import { useMemo, useState } from 'react';
import { useDeals } from '../api/queries';
import type { Deal, Stage } from '../api/types';
import { DealForm } from '../forms/DealForm';
import { openTotals } from '../lib/figures';
import { money } from '../lib/format';
import { STAGE_NAMES, STAGES } from '../lib/stages';
import { useToday } from '../lib/today';
import { Button } from '../ui/Button';
import { useDialog } from '../ui/Dialog';
import { Empty, Loaded } from '../ui/states';
import { Column, type Heights } from './Column';
import { inColumn, moveFor } from './moves';
import { useMoves } from './useMoves';

const HOW_TO_MOVE =
  'Press Space to pick up this deal. Then use the arrow keys to move it, and Space to drop it or Esc to cancel. ' +
  'Press Enter to open the deal.';

type Place = { droppableId: string; index: number };

const Figure = ({ name, value }: { name: string; value: number }) => (
  <dl className="col-span-2">
    <dt className="text-heading">{name}</dt>
    <dd className="num text-total leading-[1.15] font-semibold tracking-[-0.045em]">{money(value)}</dd>
  </dl>
);

function Board({ loaded }: { loaded: Deal[] }) {
  const today = useToday();
  const openDialog = useDialog();
  const { deals: latest, add } = useMoves(loaded, today);
  // While a card is being dragged the board holds still, so nothing shifts underneath it.
  const [held, setHeld] = useState<Deal[] | null>(null);
  const deals = held ?? latest;
  const [heights] = useState<Heights>(() => new Map());
  const columns = useMemo(() => STAGES.map((stage) => [stage, inColumn(deals, stage)] as const), [deals]);

  const named = (id: string) => deals.find((deal) => deal.id === Number(id))?.name ?? 'The deal';
  const placed = (id: string, { droppableId, index }: Place) => {
    const stage = droppableId as Stage;
    const others = inColumn(deals, stage).filter((deal) => deal.id !== Number(id)).length;
    return `number ${index + 1} of ${others + 1} in ${STAGE_NAMES[stage]}`;
  };

  const drop = ({ draggableId, destination, source, reason }: DropResult, { announce }: ResponderProvided) => {
    setHeld(null);
    const id = Number(draggableId);
    const before = deals.find((deal) => deal.id === id);
    if (!before || !destination || reason === 'CANCEL') {
      announce(`Canceled. ${named(draggableId)} is back at ${placed(draggableId, source)}.`);
      return;
    }
    announce(`Dropped. ${before.name} is ${placed(draggableId, destination)}.`);
    const move = moveFor(deals, id, destination.droppableId as Stage, destination.index);
    if (move) add(move, before);
  };

  const { value, expected } = openTotals(deals);
  return (
    <div className="min-w-[1128px]">
      <div className="mb-4 grid grid-cols-6 items-end gap-3">
        <h1 className="col-span-2 text-title leading-[1.1] tracking-[-0.035em]">Pipeline</h1>
        <Figure name="Open pipeline" value={value} />
        <Figure name="Expected revenue" value={expected} />
      </div>
      {deals.length === 0 ? (
        <div className="rounded-panel bg-panel">
          <Empty
            action={
              <Button look="main" onPress={() => openDialog((close) => <DealForm close={close} />)}>
                Add deal
              </Button>
            }
          >
            Your deals go here as cards, in a column for each stage from New to Won or Lost.
          </Empty>
        </div>
      ) : (
        <DragDropContext
          dragHandleUsageInstructions={HOW_TO_MOVE}
          onBeforeCapture={() => setHeld(deals)}
          onDragStart={({ draggableId, source }, { announce }) =>
            announce(`Picked up ${named(draggableId)}, ${placed(draggableId, source)}.`)
          }
          onDragUpdate={({ draggableId, destination }, { announce }) =>
            announce(destination ? `Now ${placed(draggableId, destination)}.` : 'Not over a column.')
          }
          onDragEnd={drop}
        >
          <div className="grid h-[calc(100vh-112px)] min-h-[480px] grid-cols-[repeat(6,minmax(178px,1fr))] gap-3">
            {columns.map(([stage, cards]) => (
              <Column
                key={stage}
                stage={stage}
                deals={cards}
                today={today}
                heights={heights}
                onAdd={() => openDialog((close) => <DealForm stage={stage} close={close} />)}
              />
            ))}
          </div>
        </DragDropContext>
      )}
    </div>
  );
}

export const PipelinePage = () => (
  <>
    <title>Pipeline · Accountable</title>
    <Loaded query={useDeals()}>{(deals) => <Board loaded={deals} />}</Loaded>
  </>
);
