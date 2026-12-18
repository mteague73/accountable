import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { WebLink } from './links';

it.each([
  ['acme.com', 'https://acme.com'],
  ['www.acme.com/about', 'https://www.acme.com/about'],
  ['http://acme.com', 'http://acme.com'],
  ['HTTPS://acme.com', 'HTTPS://acme.com'],
  ['acme.com:8080', 'https://acme.com:8080'],
])('%s opens %s in a new tab', (typed, address) => {
  render(<WebLink address={typed} />);
  const link = screen.getByRole('link', { name: typed });
  expect(link.getAttribute('href')).toBe(address);
  expect(link.getAttribute('target')).toBe('_blank');
  expect(link.getAttribute('rel')).toBe('noreferrer');
});

it.each(['javascript:alert(1)', 'JavaScript:alert(1)//acme.com', 'data:text/html,hello', 'ftp://acme.com', 'acme'])(
  '%s is never a link',
  (typed) => {
    render(<WebLink address={typed} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(typed)).toBeTruthy();
  },
);
