import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, CANT_REACH, request } from './client';

const answer = (status: number, body: BodyInit | null, type = 'application/json') =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body, { status, headers: { 'Content-Type': type } })),
  );

async function failure(): Promise<ApiError> {
  const error = await request('PATCH', '/deals/1', { name: 'A' }).catch((caught: unknown) => caught);
  if (!(error instanceof ApiError)) throw new Error('It should have failed');
  return error;
}

afterEach(() => vi.unstubAllGlobals());

it('sends JSON and returns what comes back', async () => {
  answer(200, '{"id": 1}');
  await expect(request('PATCH', '/deals/1', { name: 'A' })).resolves.toEqual({ id: 1 });
  expect(fetch).toHaveBeenCalledWith('/api/deals/1', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: '{"name":"A"}',
  });
});

it('expects nothing back from a delete', async () => {
  answer(204, null);
  await expect(request('DELETE', '/deals/1')).resolves.toBeNull();
});

it('knows when a record has gone', async () => {
  answer(404, '{"message": "This deal no longer exists."}');
  const error = await failure();
  expect([error.message, error.isGone]).toEqual(['This deal no longer exists.', true]);
});

it('passes on the deals that stop a delete', async () => {
  answer(409, '{"message": "Acme still has deals.", "deals": [{"id": 3, "name": "Phones"}]}');
  const error = await failure();
  expect([error.message, error.deals, error.isGone]).toEqual([
    'Acme still has deals.',
    [{ id: 3, name: 'Phones' }],
    false,
  ]);
});

it('passes on what is wrong with each field', async () => {
  answer(422, '{"errors": {"close_date": "Enter a close date."}}');
  const error = await failure();
  expect(error.errors).toEqual({ close_date: 'Enter a close date.' });
  expect(error.message).toBe('Check the highlighted fields, then save again.');
});

it('says so when nothing answers', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
  );
  expect((await failure()).message).toBe(CANT_REACH);
});

it.each([
  [500, '', 'text/plain'],
  [502, '<h1>Bad gateway</h1>', 'text/html'],
  [500, 'Internal Server Error', 'text/plain'],
])('says the same when the backend is down and Vite answers with a %i', async (status, body, type) => {
  answer(status, body, type);
  const error = await failure();
  expect([error.message, error.status]).toEqual([CANT_REACH, undefined]);
});
