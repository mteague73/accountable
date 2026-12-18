import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from './fixtures';
import { row, tableCount } from './steps';

// The backend's own tests are in `test_security.py`. This goes through Vite, as the app does.

test("a page on another port of this computer can't read or change anything", async ({ page, app, expectProblems }) => {
  // The other page itself, and what Chrome writes in the console for each request it blocks.
  expectProblems(/^Asked for http:\/\/127\.0\.0\.1:/, /blocked by CORS policy/, /Failed to load resource/);
  const other = createServer((_request, reply) => {
    reply.setHeader('Content-Type', 'text/html');
    reply.end('<title>Another page</title>');
  });
  await new Promise<void>((resolve) => other.listen(0, '127.0.0.1', resolve));
  try {
    await page.goto(`http://127.0.0.1:${(other.address() as AddressInfo).port}/`);
    const attempts = await page.evaluate(async (api) => {
      const attempt = (method: string, path: string, body?: string) =>
        fetch(`${api}${path}`, { method, body, headers: body ? { 'Content-Type': 'application/json' } : {} }).then(
          (reply) => `answered ${reply.status}`,
          () => 'blocked',
        );
      return {
        read: await attempt('GET', '/contacts'),
        add: await attempt('POST', '/contacts', '{"name": "Planted"}'),
        edit: await attempt('PATCH', '/contacts/1', '{"name": "Planted"}'),
        remove: await attempt('DELETE', '/contacts/2'),
      };
    }, `${app.url}/api`);
    expect(attempts).toEqual({ read: 'blocked', add: 'blocked', edit: 'blocked', remove: 'blocked' });
  } finally {
    other.close();
  }

  await page.goto('/contacts');
  await tableCount(page, '50 contacts');
  await expect(row(page, 'Planted')).toHaveCount(0);
});
