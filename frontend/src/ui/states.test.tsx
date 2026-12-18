import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { contact, fakeBackend, showScreen } from '../testing/app';

const CANT_REACH = "Can't reach Accountable. Check it's still running, then try again.";
const JOEL = contact(5, 'Joel Vance');

const section = (name: string) =>
  within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('link', { name });

beforeEach(() => {
  vi.stubGlobal('scrollTo', () => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('says it is loading only once that takes long enough to notice', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const reply = Promise.withResolvers<Response>();
  vi.stubGlobal('fetch', () => reply.promise);
  showScreen('/contacts');
  act(() => void vi.advanceTimersByTime(100));
  expect(screen.queryByText('Loading...')).toBeNull();
  act(() => void vi.advanceTimersByTime(900));
  expect(screen.getByText('Loading...')).toBeTruthy();

  reply.resolve(Response.json([JOEL]));
  expect(await screen.findByRole('link', { name: 'Joel Vance' })).toBeTruthy();
  expect(screen.queryByText('Loading...')).toBeNull();
});

it('says when a screen cannot be loaded, and loads it with "Try again"', async () => {
  let isRunning = false;
  fakeBackend({ 'GET /contacts': () => (isRunning ? { body: [JOEL] } : 'down') });
  const { user } = showScreen('/contacts');
  expect((await screen.findByRole('alert')).textContent).toContain(CANT_REACH);
  expect(screen.queryByRole('table')).toBeNull();
  // Nothing loaded isn't the same as nothing there yet.
  expect(screen.queryByText(/^The people you deal with/)).toBeNull();

  isRunning = true;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('link', { name: 'Joel Vance' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('keeps what was on the screen when loading it again fails', async () => {
  let isRunning = true;
  fakeBackend({
    'GET /contacts': () => (isRunning ? { body: [JOEL] } : 'down'),
    'GET /organizations': () => ({ body: [] }),
  });
  const { user } = showScreen('/contacts');
  await screen.findByRole('link', { name: 'Joel Vance' });

  isRunning = false;
  await user.click(section('Organizations'));
  await user.click(section('Contacts'));
  expect((await screen.findByRole('alert')).textContent).toContain(CANT_REACH);
  expect(screen.getByRole('link', { name: 'Joel Vance' })).toBeTruthy();

  isRunning = true;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  expect(screen.getByRole('link', { name: 'Joel Vance' })).toBeTruthy();
});
