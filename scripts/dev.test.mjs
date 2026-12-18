import http from 'node:http';
import net from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { checkPorts, portInUse, ports, waitFor, warmUp } from './dev.mjs';

const servers = [];

function listen(host = '127.0.0.1') {
  return new Promise((resolve) => {
    const server = net.createServer().listen(0, host, () => resolve(server.address().port));
    servers.push(server);
  });
}

/** Starts a website that answers each address with what's given, and returns where it is. */
async function website(answer) {
  const server = http.createServer((request, reply) => answer(request.url, reply));
  servers.push(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

/** A port that was free a moment ago. */
async function freePort() {
  const port = await listen();
  await new Promise((resolve) => servers.pop().close(resolve));
  return port;
}

afterEach(() => Promise.all(servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve)))));

describe('ports', () => {
  it("uses the spec's ports unless told otherwise", () => {
    expect(ports({})).toEqual({ api: 8000, web: 5173 });
    expect(ports({ ACCOUNTABLE_API_PORT: '8101', ACCOUNTABLE_WEB_PORT: '5201' })).toEqual({ api: 8101, web: 5201 });
  });
});

describe('checkPorts', () => {
  it('notices a port in use on either of the addresses "localhost" can mean', async () => {
    expect(await portInUse(await listen('127.0.0.1'))).toBe(true);
    expect(await portInUse(await listen('::1'))).toBe(true);
    expect(await portInUse(await freePort())).toBe(false);
  });

  it('says nothing when both are free', async () => {
    await expect(checkPorts({ api: await freePort(), web: await freePort() })).resolves.toBeUndefined();
  });

  it('names the port that is in use', async () => {
    const api = await listen();
    await expect(checkPorts({ api, web: await freePort() })).rejects.toThrow(`Port ${api} is already in use`);
  });

  it('names both when both are', async () => {
    const [api, web] = [await listen(), await listen()];
    await expect(checkPorts({ api, web })).rejects.toThrow(`Ports ${web} and ${api} are already in use`);
  });
});

describe('waitFor', () => {
  it('keeps trying until the address answers properly', async () => {
    const statuses = [500, 503, 200];
    const site = await website((_path, reply) => reply.writeHead(statuses.shift()).end());
    expect(await waitFor(site, () => true)).toBe(true);
    expect(statuses).toEqual([]);
  });

  it('gives up when the app has stopped', async () => {
    const nothingThere = `http://127.0.0.1:${await freePort()}`;
    let tries = 0;
    expect(await waitFor(nothingThere, () => ++tries < 3)).toBe(false);
  });
});

describe('warmUp', () => {
  it('asks for the page and everything it loads, once each', async () => {
    const pages = {
      '/': ['text/html', '<script type="module" src="/main.js"></script>'],
      '/main.js': ['text/javascript', 'import "/a.js"; import { b } from "/b.js";'],
      '/a.js': ['text/javascript', 'export { b } from "/b.js"; import "/icon.svg";'],
      '/b.js': ['text/javascript', 'export const b = 1;'],
      '/icon.svg': ['image/svg+xml', '<image src="/not-a-page.js" />'],
    };
    const asked = [];
    const site = await website((path, reply) => {
      asked.push(path);
      const [type, text] = pages[path];
      reply.writeHead(200, { 'Content-Type': type }).end(text);
    });
    await warmUp(site);
    expect(asked.sort()).toEqual(Object.keys(pages).sort());
  });
});
