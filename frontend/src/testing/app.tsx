import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { makeQueryClient } from '../api/queries';
import type { Contact, Deal, Organization } from '../api/types';
import { DialogHost, useDialog } from '../ui/Dialog';
import { Messages } from '../ui/messages';

// What component tests need: the app's providers, and a stand-in for the backend.

export const organization = (id: number, name: string, changes: Partial<Organization> = {}): Organization => ({
  id,
  name,
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  deal_count: 0,
  open_pipeline: 0,
  ...changes,
});

export const contact = (id: number, name: string, changes: Partial<Contact> = {}): Contact => ({
  id,
  name,
  email: null,
  phone: null,
  job_title: null,
  status: 'lead',
  organization: null,
  ...changes,
});

export const deal = (id: number, name: string, changes: Partial<Deal> = {}): Deal => ({
  id,
  name,
  organization: { id: 1, name: 'Vantor Energy' },
  contact: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  close_date: '2027-01-15',
  ...changes,
});

export type Sent = { request: string; body: unknown };
type Reply = { status?: number; body: unknown };

/** Answers each request, such as "GET /deals", and records what else was sent. */
export function fakeBackend(replies: Record<string, (body: unknown) => Reply | 'down'>) {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', async (url: string, { method = 'GET', body }: RequestInit = {}) => {
    const request = `${method} ${url.replace('/api', '')}`;
    const fields = typeof body === 'string' ? JSON.parse(body) : undefined;
    if (method !== 'GET') sent.push({ request, body: fields });
    const reply = replies[request];
    if (!reply) throw new Error(`The test doesn't answer ${request}`);
    const answer = reply(fields);
    if (answer === 'down') return new Response('', { status: 500 });
    return new Response(JSON.stringify(answer.body), {
      status: answer.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  return sent;
}

function Opener({ children }: { children: (close: () => void) => ReactNode }) {
  const openDialog = useDialog();
  return (
    <button type="button" onClick={() => openDialog(children)}>
      Open
    </button>
  );
}

/** Shows something inside the app's providers. */
export function show(children: ReactNode, address = '/') {
  const router = createMemoryRouter([{ path: '*', element: children }], { initialEntries: [address] });
  render(
    <I18nProvider locale="en-US">
      <QueryClientProvider client={makeQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>,
  );
  return { user: userEvent.setup(), router };
}

/** Opens a dialog over an otherwise empty page. */
export async function showDialog(dialog: (close: () => void) => ReactNode) {
  const { user } = show(
    <>
      <DialogHost>
        <Opener>{dialog}</Opener>
      </DialogHost>
      <Messages />
    </>,
  );
  await user.click(document.querySelector('button')!);
  return user;
}
