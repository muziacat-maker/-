import { put, list, del } from '@vercel/blob';
const ok = r => !process.env.SITE_CODE || r.headers['x-code'] === process.env.SITE_CODE;
const all = async () => {
  const { blobs } = await list({ prefix: 'posts/', limit: 1000 });
  const ps = await Promise.all(blobs.map(b => fetch(b.url).then(r => r.json()).catch(() => null)));
  return ps.filter(Boolean).sort((a, b) => b.ts - a.ts);
};
export default async function handler(req, res) {
  if (!ok(req)) return res.status(401).json({ error: 'code' });
  try {
    if (req.method === 'GET') { res.setHeader('Cache-Control', 'no-store'); return res.json(await all()); }
    const b = req.body || {};
    if (req.method === 'POST') {
      const files = (b.files || []).filter(f => f && typeof f.url === 'string' && f.url.includes('.blob.vercel-storage.com/'))
        .slice(0, 100).map(f => ({ url: f.url, n: String(f.n).slice(0, 200), t: f.t, s: +f.s || 0 }));
      if (!files.length) return res.status(400).json({ error: 'no files' });
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const p = { id, ts: Date.now(), name: String(b.name || 'Аноним').slice(0, 40), note: String(b.note || '').slice(0, 200), uid: String(b.uid || '').slice(0, 60), files };
      await put('posts/' + id + '.json', JSON.stringify(p), { access: 'public', contentType: 'application/json', addRandomSuffix: false });
      return res.json(p);
    }
    if (req.method === 'DELETE') {
      const p = (await all()).find(x => x.id === b.id);
      if (p) {
        const j = (await list({ prefix: 'posts/' + p.id + '.json' })).blobs.map(x => x.url);
        await del([...p.files.map(f => f.url), ...j]);
      }
      return res.json({ ok: true });
    }
    res.status(405).end();
  } catch (e) { res.status(500).json({ error: e.message }); }
}
