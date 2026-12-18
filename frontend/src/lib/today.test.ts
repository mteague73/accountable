import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useToday } from './today';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));
});
afterEach(() => vi.useRealTimers());

it('changes at midnight, and again the next midnight', () => {
  const { result } = renderHook(useToday);
  expect(result.current).toBe('2026-12-31');
  act(() => void vi.advanceTimersByTime(31_000));
  expect(result.current).toBe('2027-01-01');
  act(() => void vi.advanceTimersByTime(24 * 60 * 60 * 1000));
  expect(result.current).toBe('2027-01-02');
});

it('checks again when the window is selected, as after the computer was asleep', () => {
  const { result } = renderHook(useToday);
  vi.setSystemTime(new Date(2027, 0, 4, 9, 0));
  act(() => void window.dispatchEvent(new Event('focus')));
  expect(result.current).toBe('2027-01-04');
});
