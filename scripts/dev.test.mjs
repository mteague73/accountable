import net from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { checkPorts, portInUse, ports } from './dev.mjs';

const servers = [];

function listen(host = '127.0.0.1') {
  return new Promise((resolve) => {
    const server = net.createServer().listen(0, host, () => resolve(server.address().port));
    servers.push(server);
  });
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
