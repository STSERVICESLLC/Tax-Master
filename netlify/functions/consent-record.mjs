/* Tax Master · consent records (Netlify Function, POST /api/consent).
   The cookie banner (site/assets/privacy/tm-privacy.js) posts one small record each time a visitor saves a cookie
   choice. Records are kept in Netlify Blobs, store "tm-consent-records", on Tax Master's own Netlify site only
   (never shared with The LLC Master or any other brand).

   What a record holds: an anonymous random id made in the visitor's browser, the choices (analytics, advertising),
   how they were made (accept all / reject all / custom), the policy version, page language and path, whether the
   browser sent Global Privacy Control, and the time. It holds NO IP address, name, email, user agent or tax data.

   Records are keyed records/YYYY-MM-DD/<received ISO time>-<random>.json so they can be listed by day.
   View or export them in Netlify: Project > Blobs > tm-consent-records. */
import { getStore } from '@netlify/blobs';

const STORE = 'tm-consent-records';
const ALLOWED_ORIGIN = /^https:\/\/((www\.)?taxmasterglobal\.(com|co|net)|[a-z0-9-]+(--[a-z0-9-]+)?\.netlify\.app)$|^http:\/\/localhost(:\d+)?$/i;
const METHODS = ['accept_all', 'reject_all', 'custom'];
const MAX_BYTES = 2048;

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** Strict whitelist: anything unexpected is rejected, never stored. Exported for tests. */
export function validate(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  if (b.v !== 1) return null;
  if (typeof b.id !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(b.id)) return null;
  if (typeof b.policyVersion !== 'string' || !/^[A-Za-z0-9._-]{1,40}$/.test(b.policyVersion)) return null;
  if (!METHODS.includes(b.method)) return null;
  const c = b.choices;
  if (!c || typeof c !== 'object' || typeof c.measurement !== 'boolean' || typeof c.marketing !== 'boolean') return null;
  const lang = ['en', 'he', 'es'].includes(b.lang) ? b.lang : 'en';
  const path = typeof b.path === 'string' && /^\/[A-Za-z0-9/._-]{0,120}$/.test(b.path) ? b.path : '/';
  const clientTime = typeof b.clientTime === 'string' && !Number.isNaN(Date.parse(b.clientTime)) ? new Date(b.clientTime).toISOString() : null;
  return {
    v: 1,
    id: b.id,
    policyVersion: b.policyVersion,
    method: b.method,
    choices: { necessary: true, measurement: c.measurement, marketing: c.marketing },
    gpc: b.gpc === true,
    lang,
    path,
    clientTime,
  };
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method' });
  const origin = req.headers.get('origin') || '';
  if (origin && !ALLOWED_ORIGIN.test(origin)) return json(403, { ok: false, error: 'origin' });
  const text = await req.text().catch(() => '');
  if (!text || text.length > MAX_BYTES) return json(400, { ok: false, error: 'body' });
  let body;
  try { body = JSON.parse(text); } catch { return json(400, { ok: false, error: 'body' }); }
  const rec = validate(body);
  if (!rec) return json(422, { ok: false, error: 'invalid' });
  const now = new Date();
  const record = { ...rec, receivedAt: now.toISOString(), site: 'taxmasterglobal' };
  const key = `records/${record.receivedAt.slice(0, 10)}/${record.receivedAt}-${crypto.randomUUID().slice(0, 8)}.json`;
  try {
    await getStore(STORE).setJSON(key, record);
    return json(201, { ok: true });
  } catch (e) {
    console.error('consent record store failed', e && e.message);
    return json(503, { ok: false, error: 'store' });
  }
};

export const config = { path: '/api/consent' };
