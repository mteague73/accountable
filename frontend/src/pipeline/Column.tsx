import { Draggable, Droppable } from '@hello-pangea/dnd';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import type { Deal, Stage } from '../api/types';
import { totals } from '../lib/figures';
import { money } from '../lib/format';
import { STAGE_NAMES } from '../lib/stages';
import { STAGE_FILL } from '../ui/Tag';
import { Card } from './Card';

const TINT: Record<Stage, string> = {
  new: 'bg-new-tint',
  qualified: 'bg-qualified-tint',
  proposal: 'bg-proposal-tint',
  negotiation: 'bg-negotiation-tint',
  won: 'bg-won-tint',
  lost: 'bg-lost-tint',
};

const GAP = 8;
const MARGIN = 10;

/** The margin to the right of the cards, less what the scrollbar takes. On a Mac that's often nothing. */
const marginBeside = (scroller: HTMLElement | null) =>
  scroller ? Math.max(0, MARGIN - (scroller.offsetWidth - scroller.clientWidth)) : MARGIN;

/** The height of each card, kept for all six columns, so a card that moves needn't be measured again. */
export type Heights = Map<number, number>;

type Props = { stage: Stage; deals: Deal[]; today: string; heights: Heights; onAdd: () => void };

export function Column({ stage, deals, today, heights, onAdd }: Props) {
  const { count, value, expected } = totals(deals);
  const scroller = useRef<HTMLDivElement>(null);
  // Only the cards in view are drawn, because a column can have thousands.
  const virtual = useVirtualizer({
    count: deals.length,
    getScrollElement: () => scroller.current,
    getItemKey: (index) => deals[index]?.id ?? index,
    estimateSize: (index) => heights.get(deals[index]?.id ?? -1) ?? 118,
    measureElement: (element) => {
      const { offsetHeight } = element as HTMLElement;
      const id = deals[Number(element.getAttribute('data-index'))]?.id;
      if (id !== undefined) heights.set(id, offsetHeight);
      return offsetHeight;
    },
    overscan: 4,
    gap: GAP,
    paddingStart: 6,
    paddingEnd: 12,
  });

  return (
    <section
      aria-label={STAGE_NAMES[stage]}
      className={`flex min-h-0 flex-col overflow-hidden rounded-[18px] ${TINT[stage]}`}
    >
      <header className={`px-4 pt-[13px] pb-3.5 ${STAGE_FILL[stage]}`}>
        <div className="flex items-baseline justify-between">
          <h2 className="text-large">{STAGE_NAMES[stage]}</h2>
          <span className="num">
            {count.toLocaleString('en-US')}
            <span className="sr-only">{count === 1 ? ' deal' : ' deals'}</span>
          </span>
        </div>
        <p className="num text-column leading-[1.3] font-semibold tracking-[-0.04em]">{money(value)}</p>
        <p className="text-list">
          Expected <span className="num text-small">{money(expected)}</span>
        </p>
      </header>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Add deal in ${STAGE_NAMES[stage]}`}
        className="mx-2.5 mt-2.5 rounded-[10px] py-[7px] text-list font-semibold hover:bg-panel/60"
      >
        Add deal
      </button>
      <Droppable
        droppableId={stage}
        mode="virtual"
        renderClone={(provided, snapshot, { source }) => (
          <Card
            deal={deals[source.index]!}
            today={today}
            provided={provided}
            snapshot={snapshot}
            ref={provided.innerRef}
          />
        )}
      >
        {(provided, snapshot) => (
          <div
            ref={(element) => {
              scroller.current = element;
              provided.innerRef(element);
            }}
            {...provided.droppableProps}
            // Each card can be reached with the keyboard, which scrolls the column, so it needn't be itself.
            tabIndex={-1}
            className="cards relative min-h-0 flex-1 overflow-y-auto"
          >
            <div style={{ height: virtual.getTotalSize() + (snapshot.isUsingPlaceholder ? 118 + GAP : 0) }}>
              {virtual.getVirtualItems().map((item) => {
                const deal = deals[item.index]!;
                return (
                  <Draggable key={deal.id} draggableId={String(deal.id)} index={item.index}>
                    {(card, cardSnapshot) => (
                      <Card
                        deal={deal}
                        today={today}
                        provided={card}
                        snapshot={cardSnapshot}
                        index={item.index}
                        // `top` and not `transform`, which the drag and drop library uses itself.
                        style={{
                          position: 'absolute',
                          top: item.start,
                          left: MARGIN,
                          right: marginBeside(scroller.current),
                        }}
                        ref={(element) => {
                          card.innerRef(element);
                          virtual.measureElement(element);
                        }}
                      />
                    )}
                  </Draggable>
                );
              })}
            </div>
          </div>
        )}
      </Droppable>
    </section>
  );
}
