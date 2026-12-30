// One session handed to another phone: held 5 minutes, then only a "done" mark so the sender can drop its copy.
const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const LINK_SECONDS = 300;
const DONE_SECONDS = 86_400;
const MAX_BYTES = 64_000;
const ID = /^[0-9a-f-]{36}$/;

const redis = async (...command) => {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  return (await res.json()).result;
};

const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(request) {
    const id = new URL(request.url).searchParams.get('id') ?? '';
    const { method } = request;

    if (method === 'POST' && !id) {
      const body = await request.text();
      if (body.length > MAX_BYTES) return reply({}, 413);
      try {
        if (typeof JSON.parse(body)?.id !== 'string') return reply({}, 400);
      } catch {
        return reply({}, 400);
      }
      const made = crypto.randomUUID();
      await redis('SET', `t:${made}`, body, 'EX', LINK_SECONDS);
      return reply({ id: made });
    }

    if (!ID.test(id)) return reply({}, 400);
    const key = `t:${id}`;
    // GET: look. POST: the other phone takes it. DELETE: the sender cancels.
    if (method === 'GET') {
      const value = await redis('GET', key);
      return value === null ? reply({}, 404) : value === 'done' ? reply({}, 410) : reply(JSON.parse(value));
    }
    if (method === 'POST') {
      // XX: a cancelled or expired link cannot be taken. GET: only the first taker wins.
      const old = await redis('SET', key, 'done', 'XX', 'GET', 'EX', DONE_SECONDS);
      return old === null ? reply({}, 404) : old === 'done' ? reply({}, 410) : reply({});
    }
    if (method === 'DELETE') {
      // "done" means the other phone got there first
      return (await redis('GETDEL', key)) === 'done' ? reply({}, 410) : reply({});
    }
    return reply({}, 405);
  },
};
