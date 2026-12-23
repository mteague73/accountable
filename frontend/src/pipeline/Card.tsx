import type { DraggableProvided, DraggableStateSnapshot } from '@hello-pangea/dnd';
import type { CSSProperties, Ref } from 'react';
import { Link } from 'react-router';
import type { Deal } from '../api/types';
import { formatDate, money, percent } from '../lib/format';
import { isLate } from '../lib/stages';
import { AlertTag } from '../ui/Tag';

type Props = {
  deal: Deal;
  today: string;
  provided: DraggableProvided;
  snapshot: DraggableStateSnapshot;
  /** Its place in a column that only draws the cards in view. */
  index?: number;
  style?: CSSProperties;
  ref?: Ref<HTMLAnchorElement>;
};

/**
 * A dropped card slides into place, and the totals change when it lands. The library takes up to 0.55
 * seconds for a long slide, which is longer than a drop should take to show.
 */
const quickly = (style: CSSProperties | undefined) =>
  style?.transition && { transition: String(style.transition).replaceAll(/[\d.]+s\b/g, '0.2s') };

const lateColor = (isDragging: boolean) =>
  isDragging ? 'text-error-raised' : 'text-error group-hover:text-error-raised';

/** A deal on the board. It's a link, so Enter or a click opens it, and Space picks it up. */
export function Card({ deal, today, provided, snapshot, index, style, ref }: Props) {
  const dragStyle = provided.draggableProps.style;
  return (
    <Link
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      // The drag and drop library calls everything that can be dragged a button.
      role={undefined}
      to={`/deals/${deal.id}`}
      ref={ref}
      data-index={index}
      style={{ ...dragStyle, ...(snapshot.isDropAnimating && quickly(dragStyle)), ...style }}
      className={`group mb-2 block rounded-xl px-2.5 py-3 text-ink hover:bg-raised hover:no-underline hover:shadow-card min-[1440px]:px-3.5 ${snapshot.isDragging ? 'bg-raised shadow-card' : 'bg-panel'}`}
    >
      <span className="block text-heading leading-tight font-semibold tracking-[-0.01em] wrap-anywhere">
        {deal.name}
      </span>
      <span className="mt-px block text-list leading-[1.35] wrap-anywhere text-muted">{deal.organization.name}</span>
      <span className="mt-[9px] flex items-center justify-between gap-1">
        <span className="num text-amount font-semibold tracking-[-0.03em]">{money(deal.value)}</span>
        <span className="num text-small">{percent(deal.probability)}</span>
      </span>
      <span className="mt-0.5 flex items-center justify-between gap-1">
        <span className={`num text-small ${isLate(deal, today) ? lateColor(snapshot.isDragging) : ''}`}>
          {formatDate(deal.close_date)}
        </span>
        {isLate(deal, today) && <AlertTag>Late</AlertTag>}
      </span>
    </Link>
  );
}
