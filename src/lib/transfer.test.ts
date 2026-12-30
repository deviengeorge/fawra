import { beforeEach, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
// just enough of Upstash's REST protocol for the four commands used
const redis = async (_url: string, init: { body: string }) => {
  const [command, key, value, ...flags] = JSON.parse(init.body) as string[];
  const old = store.get(key) ?? null;
  if (command === 'SET' && (!flags.includes('XX') || old !== null)) store.set(key, value);
  if (command === 'GETDEL') store.delete(key);
  return Response.json({ result: command === 'SET' && !flags.includes('GET') ? 'OK' : old });
};

beforeEach(() => vi.stubGlobal('fetch', redis));

const ask = async (method: string, id = '', body?: string) => {
  // @ts-expect-error plain JS: Vercel runs it, no types
  const { default: api } = await import('../../api/transfer.js');
  return api.fetch(new Request(`http://x/api/transfer${id && `?id=${id}`}`, { method, body }));
};
const make = async () => ((await (await ask('POST', '', '{"id":"s1"}')).json()) as { id: string }).id;

it('hands a session over once, then only says it is done', async () => {
  const id = await make();
  expect(await (await ask('GET', id)).json()).toEqual({ id: 's1' });
  expect((await ask('POST', id)).status).toBe(200);
  expect((await ask('POST', id)).status).toBe(410);
  expect((await ask('GET', id)).status).toBe(410);
  expect((await ask('DELETE', id)).status).toBe(410); // too late to cancel
});

it('cannot be taken after a cancel', async () => {
  const id = await make();
  expect((await ask('DELETE', id)).status).toBe(200);
  expect((await ask('POST', id)).status).toBe(404);
});

it('refuses junk and oversized bodies', async () => {
  expect((await ask('POST', '', 'nope')).status).toBe(400);
  expect((await ask('POST', '', 'x'.repeat(70_000))).status).toBe(413);
  expect((await ask('GET', 'bad')).status).toBe(400);
});

it('finds the id in a pasted message, and nothing in other text', async () => {
  const { idIn } = await import('./transfer');
  const id = '11111111-2222-3333-4444-55555555abcd';
  expect(idIn(`take it https://fowra.vercel.app/app/?transfer=${id.toUpperCase()} now`)).toBe(id);
  expect(idIn('https://fowra.vercel.app/app/')).toBeUndefined();
});
