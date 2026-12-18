import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { messageOf, request } from '../api/client';
import { DEALS_KEY } from '../api/queries';
import type { Deal } from '../api/types';
import { useTellMoved } from '../forms/moved';
import { isOpen } from '../lib/stages';
import { tell } from '../ui/messages';
import { applyMove, type Move } from './moves';

// Moves are sent one at a time, in the order they were made, even if the board is closed meanwhile.
let lastSent: Promise<void> = Promise.resolve();

/**
 * The deals with every move on top that isn't saved yet, so a card lands as soon as it's dropped. If a
 * move can't be saved it's taken off again, and the card goes back.
 */
export function useMoves(loaded: Deal[], today: string) {
  const client = useQueryClient();
  const tellMoved = useTellMoved();
  const [waiting, setWaiting] = useState<Move[]>([]);

  const save = async (move: Move, before: Deal) => {
    const { id, ...place } = move;
    try {
      const saved = await request<Deal>('POST', `/deals/${id}/move`, place);
      // A list that was asked for before the move was saved would put the card back for a moment.
      await client.cancelQueries({ queryKey: DEALS_KEY });
      client.setQueryData<Deal[]>(
        DEALS_KEY,
        (deals) => deals && applyMove(deals, move, today).map((deal) => (deal.id === id ? saved : deal)),
      );
      if (saved.stage !== before.stage && !isOpen(saved.stage)) tellMoved(before, saved);
    } catch (error) {
      tell(`${before.name} couldn't be moved. ${messageOf(error)}`, { problem: true });
    }
    setWaiting((moves) => moves.filter((each) => each !== move));
  };

  const add = (move: Move, before: Deal) => {
    setWaiting((moves) => [...moves, move]);
    const sent = lastSent.then(() => save(move, before));
    lastSent = sent;
    // Other screens' data is out of date now. Waiting for the last move avoids reloading after each.
    void sent.then(() => {
      if (lastSent === sent) void client.invalidateQueries();
    });
  };

  const deals = useMemo(
    () => waiting.reduce((list, move) => applyMove(list, move, today), loaded),
    [loaded, waiting, today],
  );
  return { deals, add };
}
