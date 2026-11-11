// Cloud mirror for the stall. The laptop pushes one day's orders at a time;
// the summary page in ./public reads them back. Both need the shop key.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

function keyMatches(req, env) {
  const enc = new TextEncoder();
  const given = enc.encode(req.headers.get('Authorization') || '');
  const want = enc.encode(`Bearer ${env.SHOP_KEY}`);
  return !!env.SHOP_KEY && given.length === want.length && crypto.subtle.timingSafeEqual(given, want);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!keyMatches(req, env)) return json({ error: 'unauthorized' }, 401);

    if (url.pathname === '/api/sync' && req.method === 'POST') {
      const body = await req.json().catch(() => null);
      if (!body || !DAY.test(body.day) || !Array.isArray(body.orders) || body.orders.length > 2000)
        return json({ error: 'bad request' }, 400);
      // Replace the whole day in one transaction, so deletions on the laptop carry over.
      // Only the listed fields are read: a name or note in the payload is dropped here.
      await env.DB.batch([
        env.DB.prepare('DELETE FROM orders WHERE day = ?1').bind(body.day),
        env.DB.prepare(`INSERT INTO orders (day, id, q, t, type, spice, price, sauce, pay, status)
          SELECT ?1, json_extract(value, '$.id'), json_extract(value, '$.q'), json_extract(value, '$.t'),
                 json_extract(value, '$.type'), json_extract(value, '$.spice'), json_extract(value, '$.price'),
                 json_extract(value, '$.sauce'), json_extract(value, '$.pay'), json_extract(value, '$.status')
          FROM json_each(?2)`).bind(body.day, JSON.stringify(body.orders)),
      ]);
      return json({ ok: true, count: body.orders.length });
    }

    if (url.pathname === '/api/stats' && req.method === 'GET') {
      const from = url.searchParams.get('from');
      if (!DAY.test(from || '')) return json({ error: 'bad request' }, 400);
      const { results } = await env.DB.prepare(
        'SELECT day, q, t, type, spice, price, sauce, pay, status FROM orders WHERE day >= ?1 ORDER BY day, t'
      ).bind(from).all();
      return json({ orders: results });
    }

    return json({ error: 'not found' }, 404);
  },
};
