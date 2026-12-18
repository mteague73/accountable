import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

// What a table shows is kept in the address, so going back to it, refreshing and bookmarks all bring
// back the same view. It replaces the current address, so Back doesn't step through each letter typed.

export type Sort = { id: string; desc: boolean };

const readSort = (text: string | null): Sort | null =>
  text ? { id: text.replace(/^-/, ''), desc: text.startsWith('-') } : null;
const writeSort = ({ id, desc }: Sort) => (desc ? `-${id}` : id);

export function useTableView(startSort: Sort) {
  const [params, setParams] = useSearchParams();

  const update = (changes: Record<string, string>) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        // Any change but turning the page goes back to the first one.
        next.delete('page');
        for (const [name, value] of Object.entries(changes)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  // The address changes a moment after a key is pressed, so the box keeps its own copy of what was
  // typed. It only takes it from the address when something else changed it, such as the menu.
  const inAddress = params.get('search') ?? '';
  const [typed, setTyped] = useState(inAddress);
  const lastTyped = useRef(inAddress);
  useEffect(() => {
    if (inAddress !== lastTyped.current) {
      lastTyped.current = inAddress;
      setTyped(inAddress);
    }
  }, [inAddress]);

  return {
    search: typed,
    status: params.get('status') ?? '',
    sort: readSort(params.get('sort')) ?? startSort,
    page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
    setSearch: (search: string) => {
      lastTyped.current = search;
      setTyped(search);
      update({ search });
    },
    setStatus: (status: string) => update({ status }),
    setSort: (sort: Sort) => update({ sort: writeSort(sort) }),
    setPage: (page: number) => update({ page: page > 1 ? String(page) : '' }),
    clear: () => {
      lastTyped.current = '';
      setTyped('');
      update({ search: '', status: '' });
    },
  };
}

export type TableView = ReturnType<typeof useTableView>;
