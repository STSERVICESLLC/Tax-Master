/* Tax Master · webinar registration relay (Netlify Function, POST /api/webinar-register).
   The webinar popup (site/assets/webinar/webinar.js) posts first/last name, email and an E.164 phone here; this function adds the
   registrant to the monday.com board "Regisretaion crm for Webinar". The monday API token never reaches the
   browser: it lives only in the Netlify environment variable MONDAY_API_TOKEN (Site configuration > Environment
   variables). Without it the function answers 503 and the popup offers the monday form instead.

   Optional env overrides: MONDAY_BOARD_ID, MONDAY_GROUP_ID. Column ids below match the board as of 2026-12-11 (First name = the former "F L name" column, Last name added). */
const BOARD = process.env.MONDAY_BOARD_ID || '18443661862';
const GROUP = process.env.MONDAY_GROUP_ID || 'topics';
const COL = { first: 'text_mm9x54vc', last: 'text_mm9ytqw8', phone: 'text_mm9xkx7n', email: 'text_mm9xvhbs', date: 'date_mm9x4fz9', status: 'color_mm9x1f2s', source: 'text_mm9xvpq4' };
const ALLOWED_ORIGIN = /^https:\/\/((www\.)?taxmasterglobal\.(com|co|net)|[a-z0-9-]+(--[a-z0-9-]+)?\.netlify\.app)$|^http:\/\/localhost(:\d+)?$/i;

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const slug = v => (typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$/.test(v) ? v : '');

export function validate(body) {
  /* the popup sends first + last name and the phone already checked per country (libphonenumber) in E.164;
     an older page may still send one "name" field */
  const first = clean(body.first, 60), last = clean(body.last, 60);
  const split = !!(body.first !== undefined || body.last !== undefined);
  const name = split ? `${first} ${last}`.trim() : clean(body.name, 100);
  const email = clean(body.email, 254).toLowerCase();
  const phone = clean(body.phone, 30).replace(/[\s().-]/g, '');
  const errors = [];
  if (split) { if (!first) errors.push('first'); if (!last) errors.push('last'); } else if (name.length < 2) errors.push('name');
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) errors.push('email');
  if (!/^\+[1-9]\d{6,14}$/.test(phone)) errors.push('phone');
  const lang = body.lang === 'he' ? 'he' : 'en';
  const parts = [`lang=${lang}`];
  const country = /^[A-Z]{2}$/.test(body.country || '') ? body.country : ''; if (country) parts.push(`country=${country}`);
  const event = slug(body.event); if (event) parts.push(`event=${event}`);
  const partner = slug(body.partner); if (partner) parts.push(`partner=${partner}`);
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) { const v = clean(body[k], 100); if (v) parts.push(`${k}=${v}`); }
  return { ok: !errors.length, errors, name, first: split ? first : name, last: split ? last : '', email, phone, source: parts.join(' · ').slice(0, 480) };
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { ok: false, error: 'method' });
  const origin = req.headers.get('origin') || '';
  if (origin && !ALLOWED_ORIGIN.test(origin)) return json(403, { ok: false, error: 'origin' });
  let body;
  try { body = await req.json(); } catch { return json(400, { ok: false, error: 'body' }); }
  if (!body || typeof body !== 'object') return json(400, { ok: false, error: 'body' });
  if (body.company) return json(200, { ok: true }); /* honeypot: bots fill the hidden field; pretend success */
  const v = validate(body);
  if (!v.ok) return json(422, { ok: false, error: 'invalid', fields: v.errors });
  const token = process.env.MONDAY_API_TOKEN;
  if (!token) return json(503, { ok: false, error: 'not_configured' });

  const values = {
    [COL.first]: v.first,
    [COL.last]: v.last,
    [COL.phone]: v.phone,
    [COL.email]: v.email,
    [COL.date]: { date: new Date().toISOString().slice(0, 10) },
    [COL.status]: { label: 'Registered' },
    [COL.source]: v.source,
  };
  const query = 'mutation ($board: ID!, $group: String, $name: String!, $vals: JSON!) { create_item (board_id: $board, group_id: $group, item_name: $name, column_values: $vals) { id } }';
  try {
    const r = await fetch('https://api.monday.com/v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token, 'API-Version': '2024-10' },
      body: JSON.stringify({ query, variables: { board: BOARD, group: GROUP, name: v.name, vals: JSON.stringify(values) } }),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || out.errors || out.error_message || !out.data?.create_item?.id) {
      console.error('monday create_item failed', r.status, JSON.stringify(out.errors || out.error_message || out).slice(0, 500));
      return json(502, { ok: false, error: 'upstream' });
    }
    return json(200, { ok: true });
  } catch (e) {
    console.error('monday request failed', e && e.message);
    return json(502, { ok: false, error: 'upstream' });
  }
};

export const config = { path: '/api/webinar-register' };
