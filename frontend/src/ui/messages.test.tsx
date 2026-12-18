import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { show } from '../testing/app';
import { Messages, tell } from './messages';

const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));
const say = (...message: Parameters<typeof tell>) => act(() => tell(...message));
const message = (text: string) => within(screen.getByText(text).closest<HTMLElement>('[role=alertdialog]')!);
const isShown = (text: string) => screen.queryByText(text) !== null;

function showMessages() {
  return show(
    <>
      <button type="button">On the page</button>
      <Messages />
    </>,
  ).user;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  // The messages are kept for the whole app, so they're left to run out before the next test.
  for (let turn = 0; turn < 3; turn++) wait(20);
  vi.useRealTimers();
});

it('shows a short confirmation for 5 seconds', () => {
  showMessages();
  say('Deleted Joel Vance');
  wait(4);
  expect(isShown('Deleted Joel Vance')).toBe(true);
  wait(2);
  expect(isShown('Deleted Joel Vance')).toBe(false);
});

it.each([
  ['a link', <a href="/contacts/5">Joel Vance</a>, {}, 'Joel Vance'],
  ['a button', 'Marked done', { action: { label: 'Undo', run: () => {} } }, 'Marked done'],
  ['a problem', "Couldn't move the deal", { problem: true }, "Couldn't move the deal"],
])('shows a message with %s for 10 seconds', (_what, content, options, text) => {
  showMessages();
  say(content, options);
  wait(9);
  expect(isShown(text)).toBe(true);
  wait(2);
  expect(isShown(text)).toBe(false);
});

it('keeps a message while it is pointed at', async () => {
  const user = showMessages();
  say('Deleted Joel Vance');
  await user.hover(screen.getByText('Deleted Joel Vance'));
  wait(60);
  expect(isShown('Deleted Joel Vance')).toBe(true);
  await user.unhover(screen.getByText('Deleted Joel Vance'));
  wait(6);
  expect(isShown('Deleted Joel Vance')).toBe(false);
});

it('is reached with F6, and stays while it is selected', async () => {
  const user = showMessages();
  await user.click(screen.getByRole('button', { name: 'On the page' }));
  say('Deleted Joel Vance');
  await user.keyboard('{F6}');
  expect(screen.getByRole('region').contains(document.activeElement)).toBe(true);
  wait(60);
  expect(isShown('Deleted Joel Vance')).toBe(true);

  await user.click(message('Deleted Joel Vance').getByRole('button', { name: 'Close' }));
  expect(isShown('Deleted Joel Vance')).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'On the page' }));
});

it('replaces one confirmation with the next, and keeps messages that need an answer', () => {
  showMessages();
  say('Moved to Won', { action: { label: 'Edit', run: () => {} } });
  say('Deleted Joel Vance');
  say('Deleted Iris Vale');
  expect(['Moved to Won', 'Deleted Joel Vance', 'Deleted Iris Vale'].map(isShown)).toEqual([true, false, true]);
});

it('shows three at most, and the one left out when another is closed', async () => {
  const user = showMessages();
  const problems = ['First problem', 'Second problem', 'Third problem', 'Fourth problem'];
  for (const problem of problems) say(problem, { problem: true });
  expect(problems.map(isShown)).toEqual([false, true, true, true]);

  await user.click(message('Third problem').getByRole('button', { name: 'Close' }));
  expect(problems.map(isShown)).toEqual([true, true, false, true]);
});

it('does what its button says, once, and closes', async () => {
  const undo = vi.fn();
  const user = showMessages();
  say('Marked done', { action: { label: 'Undo', run: undo } });
  await user.click(message('Marked done').getByRole('button', { name: 'Undo' }));
  expect(undo).toHaveBeenCalledOnce();
  expect(isShown('Marked done')).toBe(false);
});
