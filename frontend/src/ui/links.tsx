import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Linked } from '../api/types';

type Section = 'organizations' | 'contacts' | 'deals';

/** The name of a record, which opens its page. */
export function RecordLink({ to, record, className }: { to: Section; record: Linked; className?: string }) {
  return (
    <Link to={`/${to}/${record.id}`} className={className}>
      {record.name}
    </Link>
  );
}

/** The full address of a website, or null if it isn't one. "acme.com" is https://acme.com. */
export function webAddress(typed: string): string | null {
  const address = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
  if (!/^https?:\/\/[^\s./?#:@]+(\.[^\s./?#:@]+)+(:\d+)?([/?#]\S*)?$/i.test(address)) return null;
  return address;
}

/** A website as a link that opens in a new tab. Anything that isn't a web address is only text. */
export function WebLink({ address }: { address: string }): ReactNode {
  const href = webAddress(address);
  if (href === null) return address;
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {address}
    </a>
  );
}

export const EmailLink = ({ address }: { address: string }) => <a href={`mailto:${address}`}>{address}</a>;
