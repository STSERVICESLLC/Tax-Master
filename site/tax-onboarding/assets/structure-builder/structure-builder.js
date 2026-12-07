/* Tax Master: Complex Structures Builder (UI-only prototype, 2026-12-07).
   Reached from the Complex card on the package screen ("Build your structure").
   Customers map people, entities and assets and the ownership between them, add notes,
   review a Situation Report and make a SIMULATED submission. Nothing is sent anywhere:
   the structure lives in this tab's memory only (no localStorage / sessionStorage / network).
   The onboarding page mounts it with TMStructureBuilder.init({...}) and go('structure'). */
(() => {
'use strict';

/* ---------------------------------------------------------------- helpers */
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => matchMedia('(max-width:900px)').matches;
const fmt = n => { const r = Math.round(n * 100) / 100; return Number.isInteger(r) ? String(r) : String(r); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EPS = 0.0001;

const SCHEMA_VERSION = 1;
const ENTITY_TYPES = [['llc', 'LLC'], ['corporation', 'Corporation'], ['lp', 'Limited partnership'], ['trust', 'Trust'], ['foreign', 'Foreign entity'], ['other', 'Other'], ['unsure', 'Not sure']];
const ASSET_TYPES = [['rental', 'Rental property'], ['flip', 'Fix-and-flip property'], ['land', 'Land'], ['business', 'Business asset'], ['investment', 'Investment'], ['other', 'Other']];
const PERSON_ROLES = [['self', 'Myself'], ['partner', 'Business partner'], ['family', 'Family member'], ['investor', 'Other investor'], ['other', 'Other']];
const STATUS = [['existing', 'Existing'], ['planned', 'Planned'], ['unsure', 'Not sure']];
const TOPICS = [['multiple-llcs', 'Multiple LLCs'], ['holding', 'Holding company'], ['partners', 'Business partners'], ['rentals', 'Rental properties'], ['flips', 'Fix and flips'], ['international', 'International ownership'], ['previous-filings', 'Previous tax filings'], ['other', 'Other'], ['unsure', 'Not sure']];
const PLACES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming', 'United States', 'Canada', 'Mexico', 'United Kingdom', 'Israel', 'Germany', 'France', 'Australia', 'India', 'United Arab Emirates', 'Brazil', 'South Africa'];
const typeLabel = (list, v) => (list.find(x => x[0] === v) || [, ''])[1];
const CAT_WORD = { person: 'person', entity: 'company', asset: 'asset' };
const DISCLAIMER = 'Information provided by the client and not independently verified. This report does not constitute legal or tax advice.';

/* Fictional demonstration structure (brief section 9). Shown only through "View example"; never copied into a draft
   except by the QA hook TMStructureBuilder.debug.loadExample(). */
const EXAMPLE = {
  nodes: [
    { id: 'x_john', category: 'person', label: 'John', details: { role: 'investor', country: 'United States', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_sarah', category: 'person', label: 'Sarah', details: { role: 'partner', country: 'United States', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_david', category: 'person', label: 'David', details: { role: 'investor', country: '', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_wyo', category: 'entity', label: 'Wyoming Holdings LLC', details: { entityType: 'llc', jurisdiction: 'Wyoming', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_fl', category: 'entity', label: 'Florida Property LLC', details: { entityType: 'llc', jurisdiction: 'Florida', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_tx', category: 'entity', label: 'Texas Property LLC', details: { entityType: 'llc', jurisdiction: 'Texas', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_ga', category: 'entity', label: 'Georgia Investment LLC', details: { entityType: 'llc', jurisdiction: 'Georgia', notes: '' }, existenceStatus: 'planned', position: null },
    { id: 'x_orl', category: 'asset', label: 'Orlando rental', details: { assetType: 'rental', jurisdiction: 'Florida', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_aus', category: 'asset', label: 'Austin rental', details: { assetType: 'rental', jurisdiction: 'Texas', notes: '' }, existenceStatus: 'existing', position: null },
    { id: 'x_atl', category: 'asset', label: 'Atlanta property investment', details: { assetType: 'investment', jurisdiction: 'Georgia', notes: '' }, existenceStatus: 'planned', position: null },
  ],
  ownershipConnections: [
    { id: 'xc1', ownerId: 'x_john', ownedId: 'x_wyo', percentage: 60, notes: '' },
    { id: 'xc2', ownerId: 'x_sarah', ownedId: 'x_wyo', percentage: 40, notes: '' },
    { id: 'xc3', ownerId: 'x_wyo', ownedId: 'x_fl', percentage: 100, notes: '' },
    { id: 'xc4', ownerId: 'x_wyo', ownedId: 'x_tx', percentage: 100, notes: '' },
    { id: 'xc5', ownerId: 'x_wyo', ownedId: 'x_ga', percentage: 50, notes: '' },
    { id: 'xc6', ownerId: 'x_david', ownedId: 'x_ga', percentage: 50, notes: '' },
    { id: 'xc7', ownerId: 'x_fl', ownedId: 'x_orl', percentage: 100, notes: '' },
    { id: 'xc8', ownerId: 'x_tx', ownedId: 'x_aus', percentage: 100, notes: '' },
    { id: 'xc9', ownerId: 'x_ga', ownedId: 'x_atl', percentage: 100, notes: '' },
  ],
};

/* ---------------------------------------------------------------- icons (inline SVG, stroke = currentColor) */
const P = {
  person: '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-3.9 3.7-6 7.2-6s6.3 2.1 7.2 6"/>',
  entity: '<path d="M3.5 20.5h17M5.5 20.5V9.5L12 4.5l6.5 5v11"/><path d="M9.5 20.5v-4.5h5v4.5M9 11.5h1.5M13.5 11.5H15"/>',
  rental: '<path d="M3.5 11.5 12 4.5l8.5 7"/><path d="M6 10v10.5h12V10"/><path d="M10 20.5V15h4v5.5"/>',
  flip: '<path d="M3.5 11.5 12 4.5l8.5 7"/><path d="M6 10v10.5h12V10"/><path d="M9 15.5h6m-2.2-2.2L15 15.5l-2.2 2.2"/>',
  land: '<path d="M3 19.5h18"/><path d="m4.5 19.5 5-7.5 3.5 4.5 2.2-2.8 4.3 5.8"/><circle cx="16.5" cy="7.5" r="1.6"/>',
  business: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5v-2h6v2M3.5 12.5h17"/>',
  investment: '<path d="M4 4v16h16"/><path d="m7.5 15 3.5-4 3 2.5 5-6"/><path d="M15.5 7.5H19V11"/>',
  other: '<path d="M12 3.5 19.5 7.5v9L12 20.5 4.5 16.5v-9z"/><path d="M4.5 7.5 12 11.5l7.5-4M12 11.5v9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M9 7 4.5 11.5 9 16"/><path d="M4.5 11.5H14a5.5 5.5 0 0 1 0 11h-2"/>',
  redo: '<path d="m15 7 4.5 4.5L15 16"/><path d="M19.5 11.5H10a5.5 5.5 0 0 0 0 11h2"/>',
  zin: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3M11 8v6M8 11h6"/>',
  zout: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3M8 11h6"/>',
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  reorg: '<rect x="9" y="3.5" width="6" height="4.5" rx="1"/><rect x="3.5" y="16" width="6" height="4.5" rx="1"/><rect x="14.5" y="16" width="6" height="4.5" rx="1"/><path d="M12 8v4M6.5 16v-4h11v4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  down: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>',
  print: '<path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8" rx="1.5"/><path d="M7 13.5h10v7H7z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const ico = (k, cls = '') => `<svg class="sb-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P[k] || P.other}</svg>`;
const nodeIcon = n => n.category === 'person' ? 'person' : n.category === 'entity' ? 'entity' : (n.details.assetType && P[n.details.assetType] ? n.details.assetType : 'other');

/* ---------------------------------------------------------------- state */
let ctx = null, host = null;
const freshDraft = () => ({ schemaVersion: SCHEMA_VERSION, nodes: [], ownershipConnections: [], notes: '', topics: [], topicsTouched: false, status: 'draft' });
let draft = freshDraft(), past = [], future = [], seq = 0;
const ui = { step: 'build', view: null, panel: null, opener: null, hint: null, example: false, zoom: 1, px: 0, py: 0, auto: true, fresh: new Set(), L: null, mobile: null, contactErr: {}, submitted: null };

const G = () => ui.example ? EXAMPLE : draft;
const N = (id, g = G()) => g.nodes.find(n => n.id === id);
const ins = (id, g = G()) => g.ownershipConnections.filter(c => c.ownedId === id);
const outs = (id, g = G()) => g.ownershipConnections.filter(c => c.ownerId === id);
const C = (id, g = G()) => g.ownershipConnections.find(c => c.id === id);
function reaches(from, to, g = G()) { const seen = new Set(), st = [from]; while (st.length) { const x = st.pop(); if (x === to) return true; if (seen.has(x)) continue; seen.add(x); for (const c of outs(x, g)) st.push(c.ownedId); } return false; }
const newId = cat => `${cat[0]}_${Date.now().toString(36).slice(-5)}${(++seq).toString(36)}`;
const snap = () => JSON.stringify({ nodes: draft.nodes, ownershipConnections: draft.ownershipConnections });
function restore(s) { const o = JSON.parse(s); draft.nodes = o.nodes; draft.ownershipConnections = o.ownershipConnections; }
function commit(fn) { past.push(snap()); if (past.length > 200) past.shift(); future = []; ui.hint = null; fn(); }
function announce(t) { const l = document.getElementById('sbLive'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); } }

function defaultLabel(cat, assetType) {
  const n = draft.nodes.filter(x => x.category === cat).length + 1;
  if (cat === 'person') return `Person ${n}`;
  if (cat === 'entity') return `Company ${n}`;
  return (['rental', 'flip', 'land'].includes(assetType) ? 'Property ' : 'Asset ') + n;
}
const isProperty = n => n && n.category === 'asset' && ['rental', 'flip', 'land'].includes(n.details.assetType);
const placeText = v => v === 'unsure' ? 'Not sure' : (v || '');
function kindText(n) {
  if (n.category === 'person') return typeLabel(PERSON_ROLES, n.details.role) || 'Person';
  if (n.category === 'entity') return typeLabel(ENTITY_TYPES, n.details.entityType) || 'Entity type not set';
  return typeLabel(ASSET_TYPES, n.details.assetType) || 'Asset';
}
function whereText(n) { return n.category === 'person' ? placeText(n.details.country) : placeText(n.details.jurisdiction); }

/* ---------------------------------------------------------------- validation */
function parsePct(raw) {
  const s = String(raw ?? '').replace(/[%\s,]/g, '');
  if (!s) return { err: 'Enter a percentage, or choose Not sure.' };
  if (!/^\d+(\.\d+)?$/.test(s)) return { err: 'Enter a number between 0.01 and 100, for example 33.33.' };
  const v = Number(s);
  if (!(v > 0) || v > 100) return { err: 'Ownership must be more than 0% and no more than 100%.' };
  if (Math.round(v * 100) / 100 !== v) return { err: 'Use at most two decimal places, for example 33.33.' };
  return { v };
}
/* Returns a human-readable reason the link can't be made, or '' when it is valid. */
function linkError(ownerId, ownedId, pct, exceptId = null, g = draft) {
  const A = N(ownerId, g), B = N(ownedId, g);
  if (!A || !B) return 'Choose the item to connect.';
  if (ownerId === ownedId) return `${B.label} can’t own itself.`;
  if (A.category === 'asset') return `${A.label} is an asset, and assets can’t own other items. Connect it to the person or company that owns it instead.`;
  if (B.category === 'person') return `${B.label} is a person. In this map people own companies and assets, but can’t be owned.`;
  if (g.ownershipConnections.some(c => c.id !== exceptId && c.ownerId === ownerId && c.ownedId === ownedId)) return `${A.label} is already connected as an owner of ${B.label}. Edit that connection instead.`;
  if (reaches(ownedId, ownerId, g)) return `That would make the ownership circular: ${B.label} already owns ${A.label}, directly or through other companies. If your structure really works this way, describe it in the notes on the next step and our team will review it with you.`;
  if (pct != null) {
    const known = ins(ownedId, g).filter(c => c.id !== exceptId && c.percentage != null).reduce((s, c) => s + c.percentage, 0);
    if (known + pct > 100 + EPS) return `Known ownership of ${B.label} would add up to ${fmt(known + pct)}%. One item can’t be owned more than 100%: ${fmt(known)}% is already assigned, so ${fmt(Math.max(0, 100 - known))}% is the most you can add.`;
  }
  return '';
}

/* Non-blocking items for the Tax Master team. level: 'missing' | 'unknown' | 'info' */
function reviewItems(g = draft) {
  const out = [], add = (nodeId, level, text) => out.push({ nodeId, level, text });
  for (const n of g.nodes) {
    const owners = ins(n.id, g), owned = outs(n.id, g);
    if (n.category !== 'person') {
      if (!owners.length) add(n.id, 'missing', n.category === 'asset' ? `${n.label} isn’t connected to an owner yet.` : `No owner added for ${n.label} yet.`);
      else {
        const unknown = owners.filter(c => c.percentage == null).length, known = owners.reduce((s, c) => s + (c.percentage || 0), 0);
        if (unknown) add(n.id, 'unknown', `${unknown === 1 ? 'One ownership percentage' : unknown + ' ownership percentages'} not set for ${n.label}.`);
        else if (known < 100 - EPS) add(n.id, 'unknown', `${fmt(known)}% of ${n.label}’s ownership is mapped.`);
      }
      if (n.category === 'entity' && (!n.details.entityType || n.details.entityType === 'unsure')) add(n.id, 'unknown', `Entity type not specified for ${n.label}.`);
      if (!n.details.jurisdiction || n.details.jurisdiction === 'unsure') add(n.id, 'unknown', n.category === 'entity' ? `State or country of formation not specified for ${n.label}.` : `Location not specified for ${n.label}.`);
    } else if (!owned.length && g.nodes.length > 1) add(n.id, 'missing', `${n.label} isn’t connected to anything yet.`);
    if (n.existenceStatus === 'planned') add(n.id, 'info', `${n.label} is planned.`);
    if (n.existenceStatus === 'unsure') add(n.id, 'unknown', `Not sure whether ${n.label} exists yet.`);
  }
  return out;
}

/* Calculated indirect ownership: multiply client-entered percentages along each path of 2+ links, sum distinct paths.
   Any unknown percentage on a path marks the result incomplete (never treated as 0). */
function indirectOwnership(g = draft) {
  const people = g.nodes.filter(n => n.category === 'person');
  const roots = people.length ? people : g.nodes.filter(n => n.category === 'entity' && !ins(n.id, g).length);
  const rows = [];
  for (const r of roots) {
    const acc = new Map(); let count = 0;
    const walk = (id, prod, incomplete, chain) => {
      if (count > 400) return;
      for (const c of outs(id, g)) {
        if (chain.includes(c.ownedId)) continue;
        const p = c.percentage, inc = incomplete || p == null, np = p == null ? prod : prod * p / 100, ch = [...chain, c.ownedId];
        if (ch.length >= 3) { count++; const a = acc.get(c.ownedId) || { sum: 0, incomplete: false, paths: [] }; a.sum += np; a.incomplete = a.incomplete || inc; a.paths.push(ch); acc.set(c.ownedId, a); }
        walk(c.ownedId, np, inc, ch);
      }
    };
    walk(r.id, 100, false, [r.id]);
    for (const [target, a] of acc) {
      const direct = g.ownershipConnections.find(c => c.ownerId === r.id && c.ownedId === target);
      rows.push({ ownerId: r.id, ownedId: target, percentage: a.incomplete ? null : Math.round(a.sum * 100) / 100, complete: !a.incomplete, paths: a.paths, direct: direct ? direct.percentage : undefined });
    }
  }
  return rows;
}

function summary(g = draft) {
  const by = c => g.nodes.filter(n => n.category === c).length;
  const places = new Set(g.nodes.filter(n => n.category !== 'person').map(n => String(n.details.jurisdiction || '').trim().toLowerCase()).filter(v => v && v !== 'unsure'));
  const st = s => g.nodes.filter(n => n.category !== 'person' && n.existenceStatus === s).length;
  return { people: by('person'), entities: by('entity'), assets: by('asset'), jurisdictions: places.size, existing: st('existing'), planned: st('planned'), notSure: st('unsure'), connections: g.ownershipConnections.length };
}

/* ---------------------------------------------------------------- layout (top to bottom: people, entities, subsidiaries, assets) */
const W = 228, H = { person: 66, entity: 84, asset: 70 }, GX = 44, ROW = 172;
function layout(g) {
  const byId = new Map(g.nodes.map(n => [n.id, n])), rank = new Map(), visiting = new Set();
  const r = id => {
    if (rank.has(id)) return rank.get(id);
    const n = byId.get(id); if (n.category === 'person') { rank.set(id, 0); return 0; }
    if (visiting.has(id)) return 1; visiting.add(id);
    let k = 1; for (const c of ins(id, g)) if (byId.has(c.ownerId) && byId.get(c.ownerId).category !== 'asset') k = Math.max(k, r(c.ownerId) + 1);
    visiting.delete(id); rank.set(id, k); return k;
  };
  g.nodes.forEach(n => { if (n.category !== 'asset') r(n.id); });
  let maxE = 0; g.nodes.forEach(n => { if (n.category === 'entity') maxE = Math.max(maxE, rank.get(n.id)); });
  /* assets sit one row below their lowest owner (so a holding company's own property is not drawn behind its subsidiary); unowned assets go to the bottom row */
  g.nodes.forEach(n => { if (n.category !== 'asset') return; const own = ins(n.id, g).filter(c => rank.has(c.ownerId)); rank.set(n.id, own.length ? Math.max(...own.map(c => rank.get(c.ownerId))) + 1 : maxE + 1); });
  const levels = [...new Set(rank.values())].sort((a, b) => a - b), rows = levels.map(l => g.nodes.filter(n => rank.get(n.id) === l).map(n => n.id));
  const X = new Map();
  rows.forEach(row => { const w = row.length * W + (row.length - 1) * GX; row.forEach((id, i) => X.set(id, -w / 2 + W / 2 + i * (W + GX))); });
  const nb = (id, dir) => (dir < 0 ? ins(id, g).map(c => c.ownerId) : outs(id, g).map(c => c.ownedId)).filter(x => X.has(x));
  const arrange = (k, dir) => {
    const row = rows[k], want = new Map(row.map(id => { const ns = nb(id, dir); return [id, ns.length ? ns.reduce((s, x) => s + X.get(x), 0) / ns.length : X.get(id)]; }));
    row.sort((a, b) => want.get(a) - want.get(b));
    const xs = row.map(id => want.get(id)); for (let i = 1; i < xs.length; i++) xs[i] = Math.max(xs[i], xs[i - 1] + W + GX);
    const shift = row.reduce((s, id, i) => s + (want.get(id) - xs[i]), 0) / (row.length || 1);
    row.forEach((id, i) => X.set(id, xs[i] + shift));
  };
  for (let it = 0; it < 6; it++) { for (let k = 1; k < rows.length; k++) arrange(k, -1); for (let k = rows.length - 2; k >= 0; k--) arrange(k, 1); }
  for (let k = 1; k < rows.length; k++) arrange(k, -1);
  const pos = {};
  rows.forEach((row, k) => row.forEach(id => { const n = byId.get(id), h = H[n.category]; pos[id] = { x: Math.round(X.get(id) - W / 2), y: Math.round(k * ROW + (84 - h) / 2), w: W, h }; }));
  for (const n of g.nodes) if (n.position && n.position.manual) pos[n.id] = { ...pos[n.id], x: n.position.x, y: n.position.y };
  return pos;
}
function edgeGeo(g, pos) {
  const ports = new Map();
  const spread = (list, side) => { list.forEach((c, i) => { const k = side === 'out' ? c.id + 'o' : c.id + 'i'; ports.set(k, (i - (list.length - 1) / 2) * Math.min(18, 120 / Math.max(1, list.length))); }); };
  for (const n of g.nodes) {
    if (!pos[n.id]) continue;
    spread(outs(n.id, g).filter(c => pos[c.ownedId]).sort((a, b) => pos[a.ownedId].x - pos[b.ownedId].x), 'out');
    spread(ins(n.id, g).filter(c => pos[c.ownerId]).sort((a, b) => pos[a.ownerId].x - pos[b.ownerId].x), 'in');
  }
  return g.ownershipConnections.filter(c => pos[c.ownerId] && pos[c.ownedId]).map(c => {
    const s = pos[c.ownerId], t = pos[c.ownedId];
    const sx = s.x + s.w / 2 + (ports.get(c.id + 'o') || 0), sy = s.y + s.h, ex = t.x + t.w / 2 + (ports.get(c.id + 'i') || 0), ey = t.y;
    const dy = Math.max(46, Math.abs(ey - sy) * .5);
    const d = `M${sx} ${sy} C${sx} ${sy + dy} ${ex} ${ey - dy} ${ex} ${ey - 7}`;
    const tt = .5, m = 1 - tt, ly = m * m * m * sy + 3 * m * m * tt * (sy + dy) + 3 * m * tt * tt * (ey - dy) + tt * tt * tt * ey, lx = m * m * m * sx + 3 * m * m * tt * sx + 3 * m * tt * tt * ex + tt * tt * tt * ex;
    return { c, d, head: `M${ex - 4.5} ${ey - 8} L${ex} ${ey} L${ex + 4.5} ${ey - 8}Z`, lx, ly, sx, sy, ex, ey };
  });
}
function bbox(pos) { const v = Object.values(pos); if (!v.length) return null; const x0 = Math.min(...v.map(p => p.x)), y0 = Math.min(...v.map(p => p.y)), x1 = Math.max(...v.map(p => p.x + p.w)), y1 = Math.max(...v.map(p => p.y + p.h)); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }

/* ---------------------------------------------------------------- assistance (short, optional prompts; never a questionnaire) */
function assist() {
  if (ui.example) return { text: 'You’re viewing a fictional example. It isn’t part of your structure.', actions: [['exit-example', 'Back to my structure']] };
  if (ui.hint) return ui.hint;
  const id = selectedId(), n = id && N(id);
  if (!n) return null;
  const owners = ins(n.id);
  if (n.category === 'entity' && !owners.length) return { text: 'Who owns this company?', actions: [['add-owner', 'Add owner', n.id], ['connect', 'Connect existing', n.id]] };
  if (n.category === 'asset' && !owners.length) return { text: isProperty(n) ? 'Is this property owned by you or one of your companies?' : 'Is this asset owned by you or one of your companies?', actions: [['connect', 'Choose owner', n.id], ['add-owner', 'Add owner', n.id]] };
  if (n.category !== 'person' && owners.every(c => c.percentage != null)) {
    const known = owners.reduce((s, c) => s + c.percentage, 0);
    if (known < 100 - EPS) return { text: `You’ve mapped ${fmt(known)}% of this ${n.category === 'entity' ? 'company' : 'asset'}’s ownership. Would you like to add another owner?`, actions: [['add-owner', 'Add owner', n.id], ['connect', 'Connect existing', n.id]] };
  }
  if (n.category === 'person' && !outs(n.id).length) return { text: `What does ${n.label} own?`, actions: [['add-owned', 'Add company', n.id, 'entity'], ['add-owned', 'Add asset', n.id, 'asset']] };
  return null;
}
const selectedId = () => ui.panel && ['node', 'edit', 'connect', 'delete'].includes(ui.panel.mode) ? ui.panel.id : ui.panel && ui.panel.mode === 'add' && ui.panel.rel ? ui.panel.rel.id : null;

/* ---------------------------------------------------------------- shared markup */
const btn = (action, label, { icon = '', cls = 'sb-btn', id = '', extra = '', attrs = '' } = {}) => `<button type="button" class="${cls}" data-sb="${action}"${id ? ` data-id="${E(id)}"` : ''}${extra ? ` data-x="${E(extra)}"` : ''} ${attrs}>${icon ? ico(icon) : ''}<span>${label}</span></button>`;
function statusTag(n) { if (n.category === 'person') return ''; return n.existenceStatus === 'planned' ? '<span class="sb-tag is-planned">Planned</span>' : n.existenceStatus === 'unsure' ? '<span class="sb-tag is-unsure">Status not sure</span>' : ''; }
function nodeAria(n, g = G()) {
  const owners = ins(n.id, g).map(c => `${N(c.ownerId, g)?.label} ${c.percentage == null ? 'percentage not set' : fmt(c.percentage) + '%'}`), owned = outs(n.id, g).map(c => `${N(c.ownedId, g)?.label} ${c.percentage == null ? 'percentage not set' : fmt(c.percentage) + '%'}`);
  return [n.label, kindText(n), whereText(n), n.category !== 'person' ? typeLabel(STATUS, n.existenceStatus) : '', owners.length ? 'Owned by ' + owners.join(', ') : (n.category !== 'person' ? 'No owner yet' : ''), owned.length ? 'Owns ' + owned.join(', ') : ''].filter(Boolean).join('. ');
}
const pctText = p => p == null ? 'Not set' : fmt(p) + '%';

/* ---------------------------------------------------------------- BUILD step */
function renderBuild() {
  const mob = isMobile(); ui.mobile = mob; if (!ui.view) ui.view = mob ? 'list' : 'map';
  const views = mob ? [['list', 'Build'], ['map', 'Visual map']] : [['map', 'Map'], ['list', 'List']];
  return `<section class="sb-view sb-build" data-step="build" data-view="${ui.view}">
  <header class="sb-head">
    <div class="sb-head-text"><p class="sb-eyebrow">Complex structures · Custom pricing</p><h1 class="sb-title" tabindex="-1">Complex structures, <em>made simple.</em></h1></div>
    <p class="sb-lede">Show us how your companies, properties and owners are connected. We’ll review your situation and help you with the next step.</p>
  </header>
  <div class="sb-bar">
    <div class="sb-tabs" role="tablist" aria-label="Builder view">${views.map(([v, l]) => `<button type="button" role="tab" class="sb-tab" data-sb="view" data-x="${v}" id="sbTab-${v}" aria-controls="sbPane-${v}" aria-selected="${ui.view === v}" tabindex="${ui.view === v ? 0 : -1}">${l}</button>`).join('')}</div>
    <div class="sb-tools" role="toolbar" aria-label="Add items and history">
      ${btn('add-self', 'Add myself', { icon: 'person', cls: 'sb-tool sb-tool--self' })}
      ${btn('add', 'Person', { icon: 'plus', cls: 'sb-tool', extra: 'person', attrs: 'aria-label="Add a person"' })}
      ${btn('add', 'Company', { icon: 'plus', cls: 'sb-tool', extra: 'entity', attrs: 'aria-label="Add a company"' })}
      ${btn('add', 'Asset', { icon: 'plus', cls: 'sb-tool', extra: 'asset', attrs: 'aria-label="Add an asset or property"' })}
      <span class="sb-sep" aria-hidden="true"></span>
      ${btn('undo', 'Undo', { icon: 'undo', cls: 'sb-tool sb-tool--icon', attrs: 'aria-label="Undo" title="Undo (Ctrl+Z)"' })}
      ${btn('redo', 'Redo', { icon: 'redo', cls: 'sb-tool sb-tool--icon', attrs: 'aria-label="Redo" title="Redo (Ctrl+Shift+Z)"' })}
      <span class="sb-sep" aria-hidden="true"></span>
      ${btn('example', 'View example', { icon: 'eye', cls: 'sb-tool sb-tool--ghost', attrs: 'aria-pressed="false"' })}
    </div>
  </div>
  <div class="sb-work">
    <div class="sb-main">
      <div class="sb-hint" id="sbHint" aria-live="polite"></div>
      <div class="sb-pane sb-pane--map" id="sbPane-map" role="tabpanel" aria-labelledby="sbTab-map" ${ui.view === 'map' ? '' : 'hidden'}>
        <div class="sb-canvas" id="sbCanvas" role="region" aria-label="Ownership map" aria-describedby="sbCanvasHelp">
          <div class="sb-world" id="sbWorld"><svg class="sb-edges" id="sbEdges" aria-hidden="true" focusable="false" viewBox="-6000 -6000 12000 12000" width="12000" height="12000"></svg><div class="sb-labels" id="sbLabels"></div><div class="sb-nodes" id="sbNodes"></div></div>
          <div class="sb-empty" id="sbEmpty"></div>
          <div class="sb-zoom" role="group" aria-label="Map controls">
            ${btn('zoom-in', 'Zoom in', { icon: 'zin', cls: 'sb-zbtn', attrs: 'aria-label="Zoom in" title="Zoom in"' })}
            ${btn('zoom-out', 'Zoom out', { icon: 'zout', cls: 'sb-zbtn', attrs: 'aria-label="Zoom out" title="Zoom out"' })}
            ${btn('fit', 'Fit to screen', { icon: 'fit', cls: 'sb-zbtn', attrs: 'aria-label="Fit to screen" title="Fit to screen"' })}
            ${btn('reorg', 'Reorganize', { icon: 'reorg', cls: 'sb-zbtn', attrs: 'aria-label="Reorganize structure" title="Reorganize structure"' })}
          </div>
          <p class="sr-only" id="sbCanvasHelp">Each item is a button: press Enter to edit it or add connections. Hold Shift and use the arrow keys to move a selected item. Percentages on the lines are buttons that edit that ownership. The List view shows the same structure as text.</p>
        </div>
      </div>
      <div class="sb-pane sb-pane--list" id="sbPane-list" role="tabpanel" aria-labelledby="sbTab-list" ${ui.view === 'list' ? '' : 'hidden'}><div class="sb-list" id="sbList"></div></div>
    </div>
    <div class="sb-backdrop" id="sbBackdrop" data-sb="close-panel" aria-hidden="true"></div>
    <aside class="sb-panel" id="sbPanel" aria-label="Item details"></aside>
  </div>
  <footer class="sb-foot">
    <button type="button" class="sb-back" data-sb="back">${ico('back')}<span>Back</span></button>
    <p class="sb-foot-note" id="sbFootNote"></p>
    <button type="button" class="sb-cta" data-sb="continue">${'<span>Continue</span>'}${ico('arrow')}</button>
  </footer>
  <datalist id="sbPlaces">${PLACES.map(p => `<option value="${E(p)}">`).join('')}</datalist>
</section>`;
}

function refresh({ panel = false } = {}) {
  if (!host || ui.step !== 'build' || !host.querySelector('.sb-build')) return;
  const a = document.activeElement, key = a && host.contains(a) ? (a.dataset.node ? `[data-node="${a.dataset.node}"]` : a.dataset.conn ? `[data-conn="${a.dataset.conn}"]` : null) : null, zone = a && a.closest && (a.closest('#sbCanvas') ? '#sbCanvas' : a.closest('#sbList') ? '#sbList' : null);
  renderCanvas(); renderList(); renderHint(); renderToolbar(); renderFoot();
  if (panel) renderPanel();
  if (key && zone) { const t = host.querySelector(`${zone} ${key}`); if (t) t.focus({ preventScroll: true }); }
  ctx && ctx.header();
}

function renderToolbar() {
  const has = id => host.querySelector(`[data-sb="${id}"]`);
  const self = draft.nodes.some(n => n.details.role === 'self');
  host.querySelectorAll('.sb-tools [data-sb="add"],.sb-tools [data-sb="add-self"]').forEach(b => { b.disabled = ui.example || (b.dataset.sb === 'add-self' && self); });
  if (has('add-self')) has('add-self').title = self ? 'You’re already on the map' : 'Add yourself to the map';
  has('undo').disabled = ui.example || !past.length; has('redo').disabled = ui.example || !future.length;
  const ex = has('example'); ex.setAttribute('aria-pressed', String(ui.example)); ex.querySelector('span').textContent = ui.example ? 'Exit example' : 'View example';
  host.querySelector('.sb-build').classList.toggle('is-example', ui.example); host.querySelector('.sb-build').classList.toggle('has-items', G().nodes.length > 0);
}
function renderHint() {
  const el = host.querySelector('#sbHint'), h = assist();
  el.classList.toggle('is-on', !!h); el.classList.toggle('is-example', ui.example);
  el.innerHTML = h ? `<span class="sb-hint-ico">${ico('info')}</span><p>${E(h.text)}</p>${(h.actions || []).map(([a, l, id, x]) => btn(a, l, { cls: 'sb-link', id: id || '', extra: x || '' })).join('')}` : '';
}
function renderFoot() {
  const s = summary(), items = reviewItems().filter(i => i.level !== 'info').length, total = draft.nodes.length;
  const parts = [`${s.people} ${s.people === 1 ? 'person' : 'people'}`, `${s.entities} ${s.entities === 1 ? 'company' : 'companies'}`, `${s.assets} ${s.assets === 1 ? 'asset' : 'assets'}`];
  host.querySelector('#sbFootNote').textContent = total ? parts.join(' · ') + (items ? ` · ${items} to review later` : '') : 'Add at least one person, company or asset to continue.';
  const c = host.querySelector('[data-sb="continue"]'); c.disabled = !total || ui.example;
}

/* --- canvas */
function renderCanvas() {
  const g = G(), pos = layout(g); ui.L = pos;
  const sel = selectedId(), related = new Set(); if (sel) { related.add(sel); g.ownershipConnections.forEach(c => { if (c.ownerId === sel || c.ownedId === sel) { related.add(c.ownerId); related.add(c.ownedId); } }); }
  const empty = host.querySelector('#sbEmpty');
  empty.innerHTML = !g.nodes.length ? emptyState() : ''; empty.hidden = !!g.nodes.length;
  host.querySelector('#sbNodes').innerHTML = g.nodes.map(n => { const p = pos[n.id]; return `<button type="button" class="sb-node sb-node--${n.category} is-${n.existenceStatus}${sel === n.id ? ' is-selected' : ''}${sel && !related.has(n.id) ? ' is-dim' : ''}" data-node="${n.id}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px" aria-label="${E(nodeAria(n, g))}"${sel === n.id ? ' aria-current="true"' : ''}><span class="sb-node-ico">${ico(nodeIcon(n))}</span><span class="sb-node-body"><span class="sb-node-kind">${E(kindText(n))}${n.category === 'entity' && whereText(n) ? ' · ' + E(whereText(n)) : ''}</span><span class="sb-node-name">${E(n.label)}</span>${n.category !== 'entity' && whereText(n) ? `<span class="sb-node-meta">${E(whereText(n))}</span>` : ''}</span>${statusTag(n)}</button>`; }).join('');
  renderEdges(pos, sel);
  const cv = host.querySelector('#sbCanvas');
  if (ui.auto) fit(); else applyTransform();
  cv.classList.toggle('is-empty', !g.nodes.length);
  if (ui.fresh.size && !reduce()) for (const id of ui.fresh) { const p = host.querySelector(`#sbEdges path.sb-edge[data-conn="${id}"]`); if (p && p.getTotalLength) { const L = p.getTotalLength(); p.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }); const l = host.querySelector(`.sb-elabel[data-conn="${id}"]`); if (l) l.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 320, delay: 300, easing: 'ease-out', fill: 'backwards' }); } }
  ui.fresh.clear();
}
function renderEdges(pos, sel = selectedId()) {
  const g = G(), geo = edgeGeo(g, pos);
  host.querySelector('#sbEdges').innerHTML = geo.map(e => { const on = sel && (e.c.ownerId === sel || e.c.ownedId === sel); const cls = `${e.c.percentage == null ? ' is-unknown' : ''}${on ? ' is-related' : ''}${sel && !on ? ' is-dim' : ''}`; return `<path class="sb-edge${cls}" data-conn="${e.c.id}" d="${e.d}"/><path class="sb-arrowhead${cls}" d="${e.head}"/>`; }).join('');
  host.querySelector('#sbLabels').innerHTML = geo.map(e => { const A = N(e.c.ownerId, g), B = N(e.c.ownedId, g), on = sel && (e.c.ownerId === sel || e.c.ownedId === sel); return `<button type="button" class="sb-elabel${e.c.percentage == null ? ' is-unknown' : ''}${on ? ' is-related' : ''}${sel && !on ? ' is-dim' : ''}" data-conn="${e.c.id}" style="left:${Math.round(e.lx)}px;top:${Math.round(e.ly)}px" aria-label="Edit ownership: ${E(A.label)} owns ${e.c.percentage == null ? 'an unknown share' : fmt(e.c.percentage) + '%'} of ${E(B.label)}"${ui.example ? ' tabindex="-1"' : ''}>${e.c.percentage == null ? '?%' : fmt(e.c.percentage) + '%'}</button>`; }).join('');
}
function emptyState() {
  return `<div class="sb-start"><p class="sb-start-k">Start with</p><div class="sb-start-row">
  <button type="button" class="sb-start-btn" data-sb="add-self">${ico('person')}<span><strong>Add myself</strong><small>${ctxName() ? E(ctxName()) : 'You, as an owner'}</small></span></button>
  <button type="button" class="sb-start-btn" data-sb="add" data-x="entity">${ico('entity')}<span><strong>Add a company</strong><small>An LLC, corporation, trust…</small></span></button></div>
  <button type="button" class="sb-link sb-start-ex" data-sb="example">${ico('eye')}<span>Or view an example structure</span></button></div>`;
}
function applyTransform() {
  const w = host && host.querySelector('#sbWorld'), cv = host && host.querySelector('#sbCanvas'); if (!w) return;
  w.style.setProperty('--sb-t', `translate(${ui.px}px,${ui.py}px) scale(${ui.zoom})`);
  const s = 22 * ui.zoom; cv.style.backgroundSize = `${s}px ${s}px`; cv.style.backgroundPosition = `${ui.px}px ${ui.py}px`;
}
function fit() {
  const cv = host && host.querySelector('#sbCanvas'); if (!cv) return;
  const r = cv.getBoundingClientRect(), b = bbox(ui.L || {}); if (!r.width || !r.height) return;
  if (!b) { ui.zoom = 1; ui.px = r.width / 2; ui.py = r.height / 2; applyTransform(); return; }
  const pad = r.width < 500 ? 22 : 48, padTop = pad + 6, padB = pad + (r.width < 500 || r.height < 420 ? 50 : 10);
  ui.zoom = clamp(Math.min((r.width - pad * 2) / b.w, (r.height - padTop - padB) / b.h), .12, 1.05);
  ui.px = r.width / 2 - (b.x + b.w / 2) * ui.zoom; ui.py = padTop + (r.height - padTop - padB) / 2 - (b.y + b.h / 2) * ui.zoom;
  applyTransform();
}
function zoomAt(f, cx, cy) {
  const cv = host.querySelector('#sbCanvas'), r = cv.getBoundingClientRect(); if (cx == null) { cx = r.width / 2; cy = r.height / 2; }
  const z0 = ui.zoom, z1 = clamp(z0 * f, .12, 2.2); ui.px = cx - (cx - ui.px) * (z1 / z0); ui.py = cy - (cy - ui.py) * (z1 / z0); ui.zoom = z1; ui.auto = false; applyTransform();
}
function reveal(id) { /* keep a newly created item on screen when the user has panned away */
  if (ui.auto || !ui.L || !ui.L[id]) return; const cv = host.querySelector('#sbCanvas'), r = cv.getBoundingClientRect(), p = ui.L[id];
  const x = p.x * ui.zoom + ui.px, y = p.y * ui.zoom + ui.py; if (x < 0 || y < 0 || x + p.w * ui.zoom > r.width || y + p.h * ui.zoom > r.height) { ui.px = r.width / 2 - (p.x + p.w / 2) * ui.zoom; ui.py = r.height / 2 - (p.y + p.h / 2) * ui.zoom; applyTransform(); }
}

/* --- list (mobile Build view, desktop List view): same data as the map */
function renderList() {
  const g = G(), el = host.querySelector('#sbList');
  if (!g.nodes.length) { el.innerHTML = `<div class="sb-list-empty">${emptyState()}</div>`; return; }
  const group = (cat, title, addLabel) => {
    const list = g.nodes.filter(n => n.category === cat);
    return `<section class="sb-group" aria-labelledby="sbG-${cat}"><div class="sb-group-head"><h2 id="sbG-${cat}">${title} <span class="sb-count">${list.length}</span></h2>${ui.example ? '' : btn('add', addLabel, { icon: 'plus', cls: 'sb-link', extra: cat })}</div>
    ${list.length ? `<ul class="sb-items">${list.map(n => { const o = ins(n.id, g), w = outs(n.id, g); return `<li><button type="button" class="sb-item sb-item--${cat} is-${n.existenceStatus}" data-node="${n.id}" aria-label="${E(nodeAria(n, g))}"><span class="sb-node-ico">${ico(nodeIcon(n))}</span><span class="sb-item-body"><span class="sb-item-top"><strong>${E(n.label)}</strong>${statusTag(n)}</span><span class="sb-item-meta">${E([kindText(n), whereText(n)].filter(Boolean).join(' · '))}</span>${o.length ? `<span class="sb-rel"><span>Owned by</span> ${o.map(c => `${E(N(c.ownerId, g).label)} <b class="${c.percentage == null ? 'is-unknown' : ''}">${pctText(c.percentage)}</b>`).join(', ')}</span>` : cat !== 'person' ? '<span class="sb-rel is-missing">No owner yet</span>' : ''}${w.length ? `<span class="sb-rel"><span>Owns</span> ${w.map(c => `${E(N(c.ownedId, g).label)} <b class="${c.percentage == null ? 'is-unknown' : ''}">${pctText(c.percentage)}</b>`).join(', ')}</span>` : ''}</span><span class="sb-item-go" aria-hidden="true">${ico('arrow')}</span></button></li>`; }).join('')}</ul>` : `<p class="sb-none">None yet.</p>`}</section>`;
  };
  el.innerHTML = group('person', 'People', 'Add person') + group('entity', 'Companies', 'Add company') + group('asset', 'Assets', 'Add asset');
}

/* --- contextual panel (desktop side panel, mobile bottom sheet) */
function openPanel(p, opener) {
  ui.panel = p; if (opener !== undefined) ui.opener = opener;
  refresh({ panel: true });
  requestAnimationFrame(() => { const pn = host && host.querySelector('#sbPanel'); if (!pn) return; const f = pn.querySelector('[data-autofocus]') || pn.querySelector('.sb-panel-title'); if (f) f.focus({ preventScroll: true }); pn.scrollTop = 0; });
  if (p && p.id) reveal(p.id);
}
function closePanel() {
  const op = ui.opener; ui.panel = null; ui.opener = null; refresh({ panel: true });
  requestAnimationFrame(() => { let t = op && host && host.querySelector(op); if (t && !t.offsetParent && /data-node/.test(op)) t = host.querySelector((ui.view === 'map' ? '#sbCanvas ' : '#sbList ') + op); if (t && t.offsetParent) t.focus({ preventScroll: true }); });
}
function renderPanel() {
  const pn = host.querySelector('#sbPanel'), bd = host.querySelector('#sbBackdrop'), p = ui.panel, mob = isMobile();
  const open = !!p && !(p.mode === 'summary');
  pn.classList.toggle('is-open', open); bd.classList.toggle('is-open', open && mob);
  host.querySelector('.sb-build').classList.toggle('has-sheet', open && mob); document.body.classList.toggle('sb-sheet-open', open && mob);
  if (mob) { pn.setAttribute('role', open ? 'dialog' : 'region'); if (open) pn.setAttribute('aria-modal', 'true'); else pn.removeAttribute('aria-modal'); pn.hidden = !open; }
  else { pn.setAttribute('role', 'complementary'); pn.removeAttribute('aria-modal'); pn.hidden = false; }
  const close = `<button type="button" class="sb-x" data-sb="close-panel" aria-label="Close panel">${ico('close')}</button>`;
  if (ui.example && !p) { pn.innerHTML = exampleInfo(); return; }
  if (!p) { pn.innerHTML = mob ? '' : summaryPanel(); return; }
  const n = p.id ? N(p.id) : null;
  let html = '';
  if (p.mode === 'node' && n) html = nodePanel(n);
  else if (p.mode === 'edit' && n) html = formPanel({ mode: 'edit', node: n });
  else if (p.mode === 'add') html = formPanel(p);
  else if (p.mode === 'connect' && n) html = connectPanel(n, p);
  else if (p.mode === 'conn') { const c = C(p.id); html = c ? connPanel(c) : ''; }
  else if (p.mode === 'delete' && n) html = deletePanel(n);
  if (!html) { ui.panel = null; pn.innerHTML = mob ? '' : summaryPanel(); pn.classList.remove('is-open'); bd.classList.remove('is-open'); if (mob) pn.hidden = true; return; }
  pn.innerHTML = `<div class="sb-panel-in">${mob ? '<span class="sb-grip" aria-hidden="true"></span>' : ''}${close}${html}</div>`;
  pn.setAttribute('aria-label', pn.querySelector('.sb-panel-title')?.textContent || 'Item details');
  wirePanel(pn);
}
function exampleInfo() {
  const s = summary(EXAMPLE);
  return `<div class="sb-panel-in"><p class="sb-eyebrow">Example · fictional</p><h2 class="sb-panel-title" tabindex="-1">How a finished map looks</h2>
  <p class="sb-p">John owns 60% and Sarah 40% of Wyoming Holdings LLC, which owns two property LLCs outright and half of a planned Georgia company. David owns the other half.</p>
  <dl class="sb-stats">${stat('People', s.people)}${stat('Companies', s.entities)}${stat('Assets', s.assets)}${stat('Planned', s.planned)}</dl>
  <p class="sb-p sb-muted">Dashed outlines mark planned items. Nothing from this example is added to your structure.</p>
  ${btn('exit-example', 'Back to my structure', { icon: 'back', cls: 'sb-btn sb-btn--primary' })}</div>`;
}
const stat = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
function summaryPanel() {
  const s = summary(), items = reviewItems();
  if (!draft.nodes.length) return `<div class="sb-panel-in sb-sum"><p class="sb-eyebrow">Your structure</p><h2 class="sb-panel-title" tabindex="-1">Start with you or a company</h2><p class="sb-p">Add the people, companies and properties involved, then connect who owns what. Rough is fine: you can mark anything as Not sure.</p><ol class="sb-steps"><li>Add an owner or a company.</li><li>Select it to add what it owns, or who owns it.</li><li>Set ownership percentages if you know them.</li></ol></div>`;
  const list = items.filter(i => i.level !== 'info');
  return `<div class="sb-panel-in sb-sum"><p class="sb-eyebrow">Your structure</p><h2 class="sb-panel-title" tabindex="-1">Summary</h2>
  <dl class="sb-stats">${stat('People', s.people)}${stat('Companies', s.entities)}${stat('Assets', s.assets)}${stat('Jurisdictions', s.jurisdictions)}</dl>
  <p class="sb-p sb-muted sb-mono-line">${s.existing} existing · ${s.planned} planned${s.notSure ? ` · ${s.notSure} not sure` : ''}</p>
  <h3 class="sb-h3">To review later <span class="sb-count">${list.length}</span></h3>
  ${list.length ? `<ul class="sb-review">${list.slice(0, 7).map(i => `<li><button type="button" class="sb-review-btn" data-sb="select" data-id="${i.nodeId}"><span class="sb-dot is-${i.level}" aria-hidden="true"></span><span>${E(i.text)}</span></button></li>`).join('')}${list.length > 7 ? `<li class="sb-muted sb-more">+ ${list.length - 7} more in your report</li>` : ''}</ul><p class="sb-p sb-muted">That’s okay. You can continue with gaps; our team reviews them with you.</p>` : '<p class="sb-p sb-muted">Nothing outstanding. Select any item to change it.</p>'}
  <p class="sb-tip">Select an item to add owners, companies or assets it owns. Drag items to move them, or use Shift + arrow keys.</p></div>`;
}
function relRows(list, g, dirOwner) {
  if (!list.length) return '';
  return `<ul class="sb-rels">${list.map(c => { const other = N(dirOwner ? c.ownerId : c.ownedId, g); return `<li><span class="sb-rel-ico">${ico(nodeIcon(other))}</span><span class="sb-rel-name">${E(other.label)}</span><button type="button" class="sb-pct${c.percentage == null ? ' is-unknown' : ''}" data-sb="edit-conn" data-id="${c.id}" aria-label="Edit ownership: ${E(N(c.ownerId, g).label)} owns ${c.percentage == null ? 'an unknown share' : fmt(c.percentage) + '%'} of ${E(N(c.ownedId, g).label)}">${pctText(c.percentage)}</button></li>`; }).join('')}</ul>`;
}
function nodePanel(n) {
  const o = ins(n.id), w = outs(n.id), h = assist();
  const acts = [];
  if (n.category !== 'person') acts.push(['add-owner', 'Add owner', 'person']);
  if (n.category !== 'asset') { acts.push(['add-owned', 'Add company it owns', 'entity', 'entity']); acts.push(['add-owned', 'Add asset it owns', 'rental', 'asset']); }
  acts.push(['connect', n.category === 'asset' ? 'Connect existing owner' : 'Connect existing item', 'link']);
  acts.push(['edit', 'Edit details', 'edit']);
  const known = o.reduce((s, c) => s + (c.percentage || 0), 0), unknown = o.filter(c => c.percentage == null).length;
  return `<div class="sb-node-head"><span class="sb-node-ico sb-node-ico--lg">${ico(nodeIcon(n))}</span><div><p class="sb-eyebrow">${E(kindText(n))}</p><h2 class="sb-panel-title" tabindex="-1">${E(n.label)}</h2><p class="sb-p sb-muted">${E([whereText(n), n.category !== 'person' ? typeLabel(STATUS, n.existenceStatus) : ''].filter(Boolean).join(' · ') || 'No details yet')}</p></div></div>
  ${h && h.text ? `<div class="sb-prompt"><p>${E(h.text)}</p></div>` : ''}
  <div class="sb-actions-grid">${acts.map(([a, l, i, x]) => btn(a, l, { icon: i, cls: 'sb-act', id: n.id, extra: x || '', attrs: a === 'add-owner' || a === 'add-owned' || a === 'connect' ? '' : '' })).join('')}${btn('delete', 'Delete', { icon: 'trash', cls: 'sb-act sb-act--danger', id: n.id })}</div>
  ${n.category !== 'person' ? `<h3 class="sb-h3">Owned by ${o.length ? `<span class="sb-count">${unknown ? 'some % unknown' : fmt(known) + '% mapped'}</span>` : ''}</h3>${o.length ? relRows(o, G(), true) : '<p class="sb-p sb-muted">No owner yet.</p>'}` : ''}
  ${n.category !== 'asset' ? `<h3 class="sb-h3">Owns</h3>${w.length ? relRows(w, G(), false) : '<p class="sb-p sb-muted">Nothing yet.</p>'}` : ''}
  ${n.details.notes ? `<h3 class="sb-h3">Notes</h3><p class="sb-p">${E(n.details.notes)}</p>` : ''}`;
}

/* Percentage control: chips 100 / 50 / 25 / Custom / Not sure (none preselected for a new link: nothing is assumed). */
function pctField(cur, isNew, errId = 'sbErr-pct') {
  const preset = cur != null && [100, 50, 25].includes(cur) ? String(cur) : cur != null ? 'custom' : isNew ? '' : 'unsure';
  const opt = (v, l) => `<label class="sb-chip"><input type="radio" name="sbPct" value="${v}" ${preset === v ? 'checked' : ''}><span>${l}</span></label>`;
  return `<fieldset class="sb-field sb-pctset" aria-describedby="${errId} sbPctHelp"><legend>Ownership percentage</legend><div class="sb-chips">${opt('100', '100%')}${opt('50', '50%')}${opt('25', '25%')}${opt('custom', 'Custom')}${opt('unsure', 'Not sure')}</div>
  <div class="sb-custom" ${preset === 'custom' ? '' : 'hidden'}><label for="sbPctCustom" class="sr-only">Custom percentage</label><input id="sbPctCustom" class="sb-input sb-input--pct" inputmode="decimal" autocomplete="off" placeholder="e.g. 33.33" value="${preset === 'custom' ? E(fmt(cur)) : ''}"><span class="sb-suffix" aria-hidden="true">%</span></div>
  <p class="sb-help" id="sbPctHelp">Optional. Choose Not sure if you don’t know it yet.</p><p class="sb-err" id="${errId}" role="alert"></p></fieldset>`;
}
function readPct(pn) {
  const r = pn.querySelector('input[name="sbPct"]:checked'); if (!r || r.value === 'unsure') return { v: null, unsure: !!r };
  if (r.value === 'custom') return parsePct(pn.querySelector('#sbPctCustom').value);
  return { v: Number(r.value) };
}
function placeField(id, label, val, help) {
  const unsure = val === 'unsure';
  return `<div class="sb-field"><label for="${id}">${label}</label><input id="${id}" class="sb-input" list="sbPlaces" autocomplete="off" value="${unsure ? '' : E(val || '')}" ${unsure ? 'disabled' : ''} placeholder="Start typing, or leave blank"><label class="sb-check"><input type="checkbox" data-unsure-for="${id}" ${unsure ? 'checked' : ''}><span>Not sure</span></label>${help ? `<p class="sb-help">${help}</p>` : ''}</div>`;
}
function selectField(id, label, list, val, blank) { return `<div class="sb-field"><label for="${id}">${label}</label><select id="${id}" class="sb-input">${blank ? `<option value="">${blank}</option>` : ''}${list.map(([v, l]) => `<option value="${v}" ${val === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`; }
function statusField(val) { return `<fieldset class="sb-field"><legend>Status</legend><div class="sb-chips">${STATUS.map(([v, l]) => `<label class="sb-chip"><input type="radio" name="sbStatus" value="${v}" ${val === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`; }
function formPanel(p) {
  const edit = p.mode === 'edit', n = edit ? p.node : null, rel = p.rel || null, other = rel ? N(rel.id) : null;
  const cat = edit ? n.category : p.category, d = n ? n.details : {};
  let title = edit ? `Edit ${n.label}` : rel && rel.as === 'owner' ? `Add an owner of ${other.label}` : rel ? `Add ${cat === 'entity' ? 'a company' : 'an asset'} ${other.label} owns` : `Add ${cat === 'person' ? 'a person' : cat === 'entity' ? 'a company' : 'an asset'}`;
  const catSwitch = rel && rel.as === 'owner' && !edit ? `<fieldset class="sb-field"><legend>The owner is</legend><div class="sb-chips">${[['person', 'A person'], ['entity', 'A company']].map(([v, l]) => `<label class="sb-chip"><input type="radio" name="sbCat" value="${v}" ${cat === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>` : '';
  const labelHint = cat === 'person' ? 'e.g. Sarah, or “My brother”' : cat === 'entity' ? 'e.g. Holding LLC, or “New company”' : 'e.g. Orlando rental';
  const nameVal = edit ? n.label : (p.name || '');
  let fields = `<div class="sb-field"><label for="sbf-label">${cat === 'person' ? 'Name or label' : cat === 'entity' ? 'Company name or temporary label' : 'Asset name or label'}</label><input id="sbf-label" class="sb-input" autocomplete="off" maxlength="80" value="${E(nameVal)}" placeholder="${labelHint}" data-autofocus aria-describedby="sbErr-label"><p class="sb-err" id="sbErr-label" role="alert"></p>${cat !== 'person' ? '<p class="sb-help">An official legal name isn’t needed.</p>' : ''}</div>`;
  if (cat === 'person') fields += selectField('sbf-role', 'Relationship', PERSON_ROLES.filter(r => r[0] !== 'self' || d.role === 'self' || p.self), d.role || (p.self ? 'self' : ''), 'Choose (optional)') + placeField('sbf-place', 'Country of residence', d.country, 'If known.');
  else if (cat === 'entity') fields += selectField('sbf-type', 'Entity type', ENTITY_TYPES, d.entityType || '', 'Choose (optional)') + placeField('sbf-place', 'State or country of formation', d.jurisdiction) + statusField(n ? n.existenceStatus : 'existing');
  else fields += selectField('sbf-type', 'Asset type', ASSET_TYPES, d.assetType || (p.assetType || ''), 'Choose (optional)') + placeField('sbf-place', 'State or country', d.jurisdiction, 'No address needed.') + statusField(n ? n.existenceStatus : 'existing');
  const pct = rel ? pctField(null, true) : '';
  fields += `<div class="sb-field"><label for="sbf-notes">Notes <span class="sb-opt">(optional)</span></label><textarea id="sbf-notes" class="sb-input sb-textarea" rows="2" maxlength="600">${E(d.notes || '')}</textarea></div>`;
  return `<p class="sb-eyebrow">${edit ? 'Edit details' : 'New ' + CAT_WORD[cat]}</p><h2 class="sb-panel-title" tabindex="-1">${E(title)}</h2>
  <form class="sb-form" data-form="${edit ? 'edit' : 'add'}" novalidate>${catSwitch}${fields}${pct}<p class="sb-err sb-err--form" id="sbErr-form" role="alert"></p>
  <div class="sb-form-actions"><button type="submit" class="sb-btn sb-btn--primary">${edit ? 'Save changes' : `Add ${CAT_WORD[cat]}`}</button>${btn('cancel', 'Cancel', { cls: 'sb-btn sb-btn--ghost' })}</div></form>`;
}
function candidates(n, dir) { /* dir 'owns': items n could own; 'ownedBy': items that could own n */
  return draft.nodes.filter(x => x.id !== n.id && (dir === 'owns' ? x.category !== 'person' : x.category !== 'asset') && !linkError(dir === 'owns' ? n.id : x.id, dir === 'owns' ? x.id : n.id, null));
}
function connectPanel(n, p) {
  const dirs = n.category === 'person' ? ['owns'] : n.category === 'asset' ? ['ownedBy'] : ['ownedBy', 'owns'];
  const dir = dirs.includes(p.dir) ? p.dir : dirs[0], list = candidates(n, dir);
  const sw = dirs.length > 1 ? `<fieldset class="sb-field"><legend>Connection</legend><div class="sb-chips">${dirs.map(v => `<label class="sb-chip"><input type="radio" name="sbDir" value="${v}" ${dir === v ? 'checked' : ''}><span>${v === 'owns' ? `${E(n.label)} owns…` : `…owns ${E(n.label)}`}</span></label>`).join('')}</div></fieldset>` : '';
  return `<p class="sb-eyebrow">Connect existing item</p><h2 class="sb-panel-title" tabindex="-1">${dir === 'owns' ? `What does ${E(n.label)} own?` : `Who owns ${E(n.label)}?`}</h2>
  <form class="sb-form" data-form="connect" novalidate>${sw}
  ${list.length ? `<div class="sb-field"><label for="sbf-target">${dir === 'owns' ? 'Owned item' : 'Owner'}</label><select id="sbf-target" class="sb-input" data-autofocus aria-describedby="sbErr-form"><option value="">Choose…</option>${['person', 'entity', 'asset'].map(c => { const l = list.filter(x => x.category === c); return l.length ? `<optgroup label="${c === 'person' ? 'People' : c === 'entity' ? 'Companies' : 'Assets'}">${l.map(x => `<option value="${x.id}">${E(x.label)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div>${pctField(null, true)}
  <div class="sb-field"><label for="sbf-notes">Relationship notes <span class="sb-opt">(optional)</span></label><textarea id="sbf-notes" class="sb-input sb-textarea" rows="2" maxlength="600"></textarea></div>`
    : `<p class="sb-p sb-muted">There’s nothing on the map that can be connected this way yet. ${dir === 'owns' ? 'Add a company or asset first.' : 'Add a person or company first.'}</p>`}
  <p class="sb-err sb-err--form" id="sbErr-form" role="alert"></p>
  <div class="sb-form-actions">${list.length ? '<button type="submit" class="sb-btn sb-btn--primary">Connect</button>' : ''}${btn(dir === 'owns' ? 'add-owned-from-connect' : 'add-owner', dir === 'owns' ? 'Add new instead' : 'Add new owner', { cls: 'sb-btn sb-btn--ghost', id: n.id })}${btn('cancel', 'Cancel', { cls: 'sb-btn sb-btn--ghost' })}</div></form>`;
}
function connPanel(c) {
  const A = N(c.ownerId), B = N(c.ownedId);
  return `<p class="sb-eyebrow">Ownership</p><h2 class="sb-panel-title" tabindex="-1">${E(A.label)} <span class="sb-arrow" aria-label="owns">→</span> ${E(B.label)}</h2>
  <form class="sb-form" data-form="conn" novalidate>${pctField(c.percentage, false)}
  <div class="sb-field"><label for="sbf-notes">Relationship notes <span class="sb-opt">(optional)</span></label><textarea id="sbf-notes" class="sb-input sb-textarea" rows="2" maxlength="600">${E(c.notes || '')}</textarea></div>
  <p class="sb-err sb-err--form" id="sbErr-form" role="alert"></p>
  <div class="sb-form-actions"><button type="submit" class="sb-btn sb-btn--primary">Save</button>${btn('remove-conn', 'Remove connection', { cls: 'sb-btn sb-btn--danger', id: c.id })}${btn('cancel', 'Cancel', { cls: 'sb-btn sb-btn--ghost' })}</div></form>`;
}
function deletePanel(n) {
  const links = [...ins(n.id), ...outs(n.id)];
  return `<p class="sb-eyebrow">Delete</p><h2 class="sb-panel-title" tabindex="-1">Delete ${E(n.label)}?</h2>
  ${links.length ? `<p class="sb-p">This also removes ${links.length === 1 ? 'its ownership connection' : `its ${links.length} ownership connections`}:</p><ul class="sb-p sb-bul">${links.map(c => `<li>${E(N(c.ownerId).label)} → ${E(N(c.ownedId).label)} (${pctText(c.percentage)})</li>`).join('')}</ul>` : '<p class="sb-p">It has no connections.</p>'}
  <p class="sb-p sb-muted">You can undo this.</p>
  <div class="sb-form-actions">${btn('confirm-delete', 'Delete', { cls: 'sb-btn sb-btn--danger', id: n.id, attrs: 'data-autofocus' })}${btn('cancel', 'Cancel', { cls: 'sb-btn sb-btn--ghost' })}</div>`;
}
function wirePanel(pn) {
  pn.querySelectorAll('input[name="sbPct"]').forEach(r => r.addEventListener('change', () => { const c = pn.querySelector('.sb-custom'); c.hidden = r.value !== 'custom' || !r.checked; if (!c.hidden) pn.querySelector('#sbPctCustom').focus(); pn.querySelector('.sb-pctset .sb-err').textContent = ''; }));
  pn.querySelectorAll('[data-unsure-for]').forEach(cb => cb.addEventListener('change', () => { const i = pn.querySelector('#' + cb.dataset.unsureFor); i.disabled = cb.checked; if (cb.checked) i.value = ''; else i.focus(); }));
  pn.querySelectorAll('input[name="sbCat"]').forEach(r => r.addEventListener('change', () => { ui.panel = { ...ui.panel, category: r.value, name: pn.querySelector('#sbf-label').value }; renderPanel(); pn.querySelector(`input[name="sbCat"][value="${r.value}"]`)?.focus(); }));
  pn.querySelectorAll('input[name="sbDir"]').forEach(r => r.addEventListener('change', () => { ui.panel = { ...ui.panel, dir: r.value }; renderPanel(); pn.querySelector(`input[name="sbDir"][value="${r.value}"]`)?.focus(); }));
  const f = pn.querySelector('form'); if (f) f.addEventListener('submit', e => { e.preventDefault(); submitPanel(f); });
}
function formErr(pn, msg, focusSel) { const el = pn.querySelector('#sbErr-form'); if (el) el.textContent = msg; const t = focusSel && pn.querySelector(focusSel); if (t) t.focus(); }
function readDetails(pn, cat) {
  const v = id => (pn.querySelector(id)?.value || '').trim(), uns = !!pn.querySelector('[data-unsure-for="sbf-place"]')?.checked, place = uns ? 'unsure' : v('#sbf-place'), notes = v('#sbf-notes');
  const st = pn.querySelector('input[name="sbStatus"]:checked')?.value || 'existing';
  if (cat === 'person') return { details: { role: v('#sbf-role'), country: place, notes }, existenceStatus: 'existing' };
  if (cat === 'entity') return { details: { entityType: v('#sbf-type'), jurisdiction: place, notes }, existenceStatus: st };
  return { details: { assetType: v('#sbf-type'), jurisdiction: place, notes }, existenceStatus: st };
}
function submitPanel(f) {
  const pn = host.querySelector('#sbPanel'), p = ui.panel, kind = f.dataset.form;
  pn.querySelectorAll('.sb-err').forEach(e => { e.textContent = ''; });
  if (kind === 'add' || kind === 'edit') {
    const cat = kind === 'edit' ? N(p.id).category : (pn.querySelector('input[name="sbCat"]:checked')?.value || p.category);
    const det = readDetails(pn, cat); let label = (pn.querySelector('#sbf-label').value || '').trim().replace(/\s+/g, ' ');
    if (kind === 'edit') {
      if (!label) { pn.querySelector('#sbErr-label').textContent = 'Enter a name or a short label, for example “New company”.'; pn.querySelector('#sbf-label').focus(); return; }
      const n = N(p.id); commit(() => { n.label = label; n.details = { ...n.details, ...det.details }; n.existenceStatus = n.category === 'person' ? 'existing' : det.existenceStatus; });
      announce(`${label} updated.`); ui.panel = { mode: 'node', id: n.id }; refresh({ panel: true }); focusPanelTitle(); return;
    }
    if (!label) label = defaultLabel(cat, det.details.assetType);
    const rel = p.rel; let pct = null, unsure = false;
    if (rel) { const r = readPct(pn); if (r.err) { pn.querySelector('.sb-pctset .sb-err').textContent = r.err; (pn.querySelector('#sbPctCustom:not([hidden])') || pn.querySelector('input[name="sbPct"]')).focus(); return; } pct = r.v; unsure = r.unsure; }
    const id = newId(cat), node = { id, category: cat, label, details: { ...det.details, ...(p.self ? { role: 'self' } : {}) }, existenceStatus: det.existenceStatus, position: null };
    if (rel) { const owner = rel.as === 'owner' ? id : rel.id, owned = rel.as === 'owner' ? rel.id : id; const err = linkError(owner, owned, pct, null, { nodes: [...draft.nodes, node], ownershipConnections: draft.ownershipConnections }); if (err) { formErr(pn, err, '#sbPctCustom'); return; } }
    let cid = null;
    commit(() => { draft.nodes.push(node); if (rel) { cid = newId('conn'); draft.ownershipConnections.push({ id: cid, ownerId: rel.as === 'owner' ? id : rel.id, ownedId: rel.as === 'owner' ? rel.id : id, percentage: pct, notes: '' }); } });
    if (cid) ui.fresh.add(cid);
    if (unsure) ui.hint = { text: 'That’s okay. Our team can review this with you later.' };
    announce(`${label} added${rel ? ' and connected' : ''}.`);
    if (ui.mobile && rel) { ui.panel = { mode: 'node', id: rel.id }; ui.opener = `[data-node="${rel.id}"]`; } else ui.panel = { mode: 'node', id };
    if (!ui.panel || ui.panel.id === id) ui.opener = `[data-node="${id}"]`;
    refresh({ panel: true }); focusPanelTitle(); reveal(id); return;
  }
  if (kind === 'connect') {
    const n = N(p.id), dir = pn.querySelector('input[name="sbDir"]:checked')?.value || (n.category === 'asset' ? 'ownedBy' : n.category === 'person' ? 'owns' : p.dir || 'ownedBy'), t = pn.querySelector('#sbf-target').value;
    if (!t) { formErr(pn, 'Choose an item to connect.', '#sbf-target'); return; }
    const r = readPct(pn); if (r.err) { pn.querySelector('.sb-pctset .sb-err').textContent = r.err; pn.querySelector('#sbPctCustom').focus(); return; }
    const owner = dir === 'owns' ? n.id : t, owned = dir === 'owns' ? t : n.id, err = linkError(owner, owned, r.v);
    if (err) { formErr(pn, err, '#sbf-target'); return; }
    const cid = newId('conn'); commit(() => draft.ownershipConnections.push({ id: cid, ownerId: owner, ownedId: owned, percentage: r.v, notes: (pn.querySelector('#sbf-notes').value || '').trim() }));
    ui.fresh.add(cid); if (r.unsure) ui.hint = { text: 'That’s okay. Our team can review this with you later.' };
    announce(`${N(owner).label} now owns ${r.v == null ? 'an unknown share' : fmt(r.v) + '%'} of ${N(owned).label}.`);
    ui.panel = { mode: 'node', id: n.id }; refresh({ panel: true }); focusPanelTitle(); return;
  }
  if (kind === 'conn') {
    const c = C(p.id), r = readPct(pn); if (r.err) { pn.querySelector('.sb-pctset .sb-err').textContent = r.err; pn.querySelector('#sbPctCustom').focus(); return; }
    const err = linkError(c.ownerId, c.ownedId, r.v, c.id); if (err) { formErr(pn, err, '#sbPctCustom'); return; }
    commit(() => { c.percentage = r.v; c.notes = (pn.querySelector('#sbf-notes').value || '').trim(); });
    if (r.unsure) ui.hint = { text: 'That’s okay. Our team can review this with you later.' };
    announce('Ownership updated.');
    const back = p.from || c.ownedId; ui.panel = { mode: 'node', id: back }; refresh({ panel: true }); focusPanelTitle();
  }
}
function focusPanelTitle() { requestAnimationFrame(() => { const t = host && host.querySelector('#sbPanel .sb-panel-title'); if (t) t.focus({ preventScroll: true }); }); }
function cleanSel() { if (ui.panel && ui.panel.id && !N(ui.panel.id) && !C(ui.panel.id)) ui.panel = null; if (ui.panel && ui.panel.rel && !N(ui.panel.rel.id)) ui.panel = null; }

/* ---------------------------------------------------------------- actions */
function ctxName() { const s = ctx && ctx.state; return s ? [s.firstName, s.lastName].map(x => String(x || '').trim()).filter(Boolean).join(' ') : ''; }
function addSelf(opener) {
  if (draft.nodes.some(n => n.details.role === 'self')) { const s = draft.nodes.find(n => n.details.role === 'self'); openPanel({ mode: 'node', id: s.id }, `[data-node="${s.id}"]`); return; }
  const name = ctxName();
  if (name) { const id = newId('person'); commit(() => draft.nodes.push({ id, category: 'person', label: name, details: { role: 'self', country: '', notes: '' }, existenceStatus: 'existing', position: null })); announce(`${name} added.`); openPanel({ mode: 'node', id }, `[data-node="${id}"]`); return; }
  openPanel({ mode: 'add', category: 'person', self: true }, opener);
}
function act(b) {
  const a = b.dataset.sb, id = b.dataset.id, x = b.dataset.x, opener = b.dataset.node ? `[data-node="${b.dataset.node}"]` : id ? `[data-sb="${a}"][data-id="${id}"]` : `[data-sb="${a}"]${x ? `[data-x="${x}"]` : ''}`;
  const keepOpener = ui.panel ? ui.opener : opener;
  switch (a) {
    case 'view': ui.view = x; mountStep(); requestAnimationFrame(() => host.querySelector(`#sbTab-${x}`)?.focus()); break;
    case 'add-self': if (ui.example) exitExample(); addSelf(opener); break;
    case 'add': if (ui.example) exitExample(); openPanel({ mode: 'add', category: x }, opener); break;
    case 'add-owner': openPanel({ mode: 'add', category: 'person', rel: { as: 'owner', id } }, keepOpener); break;
    case 'add-owned': openPanel({ mode: 'add', category: x, rel: { as: 'owned', id } }, keepOpener); break;
    case 'add-owned-from-connect': openPanel({ mode: 'add', category: 'entity', rel: { as: 'owned', id } }, keepOpener); break;
    case 'connect': openPanel({ mode: 'connect', id, dir: N(id) && N(id).category === 'person' ? 'owns' : 'ownedBy' }, keepOpener); break;
    case 'edit': openPanel({ mode: 'edit', id }, keepOpener); break;
    case 'delete': openPanel({ mode: 'delete', id }, keepOpener); break;
    case 'confirm-delete': { const n = N(id); if (!n) break; commit(() => { draft.ownershipConnections = draft.ownershipConnections.filter(c => c.ownerId !== id && c.ownedId !== id); draft.nodes = draft.nodes.filter(m => m.id !== id); }); announce(`${n.label} deleted. Press Undo to bring it back.`); ui.panel = null; ui.opener = null; refresh({ panel: true }); requestAnimationFrame(() => host.querySelector('[data-sb="undo"]')?.focus()); break; }
    case 'edit-conn': openPanel({ mode: 'conn', id, from: ui.panel && ui.panel.id }, keepOpener); break;
    case 'remove-conn': { const c = C(id); if (!c) break; const back = ui.panel.from || c.ownedId; commit(() => { draft.ownershipConnections = draft.ownershipConnections.filter(k => k.id !== id); }); announce('Connection removed.'); ui.panel = N(back) ? { mode: 'node', id: back } : null; refresh({ panel: true }); focusPanelTitle(); break; }
    case 'select': openPanel({ mode: 'node', id }, `[data-node="${id}"]`); break;
    case 'cancel': { const p = ui.panel; if (p && (p.mode === 'edit' || p.mode === 'connect' || p.mode === 'delete')) { ui.panel = { mode: 'node', id: p.id }; refresh({ panel: true }); focusPanelTitle(); } else if (p && p.mode === 'conn' && p.from && N(p.from)) { ui.panel = { mode: 'node', id: p.from }; refresh({ panel: true }); focusPanelTitle(); } else if (p && p.mode === 'add' && p.rel && N(p.rel.id)) { ui.panel = { mode: 'node', id: p.rel.id }; refresh({ panel: true }); focusPanelTitle(); } else closePanel(); break; }
    case 'close-panel': closePanel(); break;
    case 'undo': if (past.length) { future.push(snap()); restore(past.pop()); cleanSel(); ui.hint = null; announce('Undone.'); refresh({ panel: true }); } break;
    case 'redo': if (future.length) { past.push(snap()); restore(future.pop()); cleanSel(); ui.hint = null; announce('Redone.'); refresh({ panel: true }); } break;
    case 'zoom-in': zoomAt(1.2); break;
    case 'zoom-out': zoomAt(1 / 1.2); break;
    case 'fit': ui.auto = true; fit(); break;
    case 'reorg': if (ui.example) { ui.auto = true; fit(); break; } if (draft.nodes.some(n => n.position)) commit(() => draft.nodes.forEach(n => { n.position = null; })); ui.auto = true; announce('Structure reorganized from top to bottom.'); refresh(); break;
    case 'example': if (ui.example) exitExample(); else { ui.example = true; ui.panel = null; ui.auto = true; if (isMobile()) { ui.view = 'map'; mountStep(); } else refresh({ panel: true }); announce('Showing a fictional example structure. It is not added to your structure.'); } break;
    case 'exit-example': exitExample(); break;
    case 'back': back(); break;
    case 'continue': if (draft.nodes.length && !ui.example) setStep('info'); break;
    /* later steps */
    case 'to-review': saveInfo(); setStep('review'); break;
    case 'edit-structure': saveInfo(); setStep('build'); break;
    case 'send': send(); break;
    case 'download-json': download('tax-master-situation-report-DEMO.json', JSON.stringify(buildPayload(), null, 2), 'application/json'); break;
    case 'download-svg': download('tax-master-ownership-map-DEMO.svg', diagramSVG(draft, { export: true }), 'image/svg+xml'); break;
    case 'print': window.print(); break;
    case 'to-packages': ctx.exit(); break;
  }
}
function exitExample() { ui.example = false; ui.panel = null; ui.auto = true; if (isMobile()) mountStep(); else refresh({ panel: true }); announce('Back to your structure.'); }

/* ---------------------------------------------------------------- canvas pointer + keyboard */
let drag = null, pointers = new Map(), suppress = 0;
function wireCanvas() {
  const cv = host.querySelector('#sbCanvas'); if (!cv) return;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('.sb-zoom,.sb-elabel,.sb-empty')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = cv.getBoundingClientRect();
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: ui.zoom, px0: ui.px, py0: ui.py, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top }; return; }
    const nd = e.target.closest('.sb-node');
    if (nd && !ui.example) { const p = ui.L[nd.dataset.node]; drag = { kind: 'node', id: nd.dataset.node, el: nd, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false }; }
    else drag = { kind: 'pan', node: nd ? nd.dataset.node : null, sx: e.clientX, sy: e.clientY, px0: ui.px, py0: ui.py, moved: false };
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  });
  cv.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId) || !drag) return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag.kind === 'pinch' && pointers.size >= 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), z1 = clamp(drag.z0 * d / (drag.d0 || 1), .12, 2.2); ui.px = drag.mx - (drag.mx - drag.px0) * (z1 / drag.z0); ui.py = drag.my - (drag.my - drag.py0) * (z1 / drag.z0); ui.zoom = z1; ui.auto = false; applyTransform(); return; }
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true;
    if (drag.kind === 'node') { const p = ui.L[drag.id]; p.x = Math.round(drag.ox + dx / ui.zoom); p.y = Math.round(drag.oy + dy / ui.zoom); drag.el.style.left = p.x + 'px'; drag.el.style.top = p.y + 'px'; drag.el.classList.add('is-dragging'); renderEdges(ui.L); }
    else if (drag.kind === 'pan') { ui.px = drag.px0 + dx; ui.py = drag.py0 + dy; ui.auto = false; applyTransform(); cv.classList.add('is-panning'); }
  });
  const end = e => {
    if (!pointers.has(e.pointerId)) return; pointers.delete(e.pointerId);
    const d = drag; if (pointers.size) { if (d && d.kind === 'pinch') drag = null; return; } drag = null; cv.classList.remove('is-panning');
    if (!d || e.type === 'pointercancel') { if (d && d.kind === 'node') refresh(); return; }
    if (d.kind === 'node' && d.moved) { const p = ui.L[d.id], n = N(d.id); commit(() => { n.position = { x: p.x, y: p.y, manual: true }; }); ui.auto = false; suppress = performance.now(); refresh(); return; }
    if ((d.kind === 'node' || d.kind === 'pan') && !d.moved) { const id = d.kind === 'node' ? d.id : d.node; suppress = performance.now(); if (id && !ui.example) openPanel({ mode: 'node', id }, `[data-node="${id}"]`); else if (!id && ui.panel && !isMobile()) closePanel(); }
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * .0035), e.clientX - r.left, e.clientY - r.top); else { ui.px -= e.deltaX; ui.py -= e.deltaY; ui.auto = false; applyTransform(); } }, { passive: false });
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (ui.auto) fit(); else applyTransform(); }); ro.observe(cv); host._ro = ro; }
}
function onKey(e) {
  if (!host || ui.step !== 'build') return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
  if ((e.ctrlKey || e.metaKey) && !typing && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) { e.preventDefault(); act({ dataset: { sb: (e.key === 'y' || e.shiftKey) ? 'redo' : 'undo' } }); return; }
  const nd = t && t.closest && t.closest('.sb-node');
  if (nd && !ui.example && e.shiftKey && e.key.startsWith('Arrow')) { e.preventDefault(); const id = nd.dataset.node, p = ui.L[id], n = N(id), s = 20; const nx = p.x + (e.key === 'ArrowLeft' ? -s : e.key === 'ArrowRight' ? s : 0), ny = p.y + (e.key === 'ArrowUp' ? -s : e.key === 'ArrowDown' ? s : 0); commit(() => { n.position = { x: nx, y: ny, manual: true }; }); ui.auto = false; refresh(); return; }
  if (nd && !ui.example && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); openPanel({ mode: 'delete', id: nd.dataset.node }, `[data-node="${nd.dataset.node}"]`); return; }
  if (t && t.getAttribute && t.getAttribute('role') === 'tab' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const tabs = [...host.querySelectorAll('.sb-tab')], i = tabs.indexOf(t), nx = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; act(nx); }
  if (e.key === 'Tab' && ui.panel && isMobile()) { const pn = host.querySelector('#sbPanel'); const f = [...pn.querySelectorAll('button,input,select,textarea,[tabindex="-1"].sb-panel-title')].filter(x => !x.disabled && x.offsetParent); if (f.length) { const first = f[0], last = f[f.length - 1]; if (!pn.contains(document.activeElement)) { e.preventDefault(); first.focus(); } else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } }
}

/* ---------------------------------------------------------------- INFO step */
function answersRows() { try { return (ctx && ctx.answers && ctx.answers()) || []; } catch (_) { return []; } }
function suggestedTopics() {
  const s = ctx ? ctx.state : {}, t = [];
  if (['2-3', '4-5', '6+'].includes(s.llcs)) t.push('multiple-llcs');
  if (s.partners === 'one' || s.partners === 'team') t.push('partners');
  if (s.activity === 'rentals' || (s.activity === 'mix' && (s.mix || []).includes('rentals'))) t.push('rentals');
  if (s.activity === 'flips' || (s.activity === 'mix' && (s.mix || []).includes('flips'))) t.push('flips');
  return t;
}
function renderInfo() {
  if (!draft.topicsTouched) { draft.topics = suggestedTopics(); }
  const pre = !draft.topicsTouched && draft.topics.length, rows = answersRows();
  return `<section class="sb-view sb-doc" data-step="info"><div class="sb-scroll"><div class="sb-doc-in sb-info">
  <p class="sb-eyebrow">Complex structures · Step 2 of 3</p><h1 class="sb-title" tabindex="-1">Anything else <em>we should know?</em></h1>
  <p class="sb-lede">Tell us a little more about your structure or what you need help with.</p>
  <div class="sb-field sb-field--wide"><label for="sbNotes">Your notes <span class="sb-opt">(optional)</span></label><textarea id="sbNotes" class="sb-input sb-textarea sb-textarea--lg" rows="6" maxlength="4000" placeholder="For example: we plan to move the Atlanta investment into a new LLC next year, or one of the companies is owned in a circular way.">${E(draft.notes)}</textarea></div>
  <fieldset class="sb-field sb-field--wide sb-topics"><legend>Topics <span class="sb-opt">(optional)</span></legend><div class="sb-chips sb-chips--wrap">${TOPICS.map(([v, l]) => `<label class="sb-chip"><input type="checkbox" name="sbTopic" value="${v}" ${draft.topics.includes(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>${pre ? '<p class="sb-help">Some topics are pre-selected from your earlier answers. Change anything you like.</p>' : ''}</fieldset>
  ${rows.length ? `<section class="sb-from" aria-labelledby="sbFromH"><h2 id="sbFromH" class="sb-h3">Already from your answers</h2><p class="sb-help">We won’t ask these again.</p><dl class="sb-kv">${rows.map(r => `<div><dt>${E(r.label)}</dt><dd>${E(r.value)}</dd></div>`).join('')}</dl></section>` : ''}
  </div></div>
  <footer class="sb-foot"><button type="button" class="sb-back" data-sb="back">${ico('back')}<span>Back</span></button><p class="sb-foot-note">Step 2 of 3 · Nothing here is required</p><button type="button" class="sb-cta" data-sb="to-review"><span>Review report</span>${ico('arrow')}</button></footer></section>`;
}
function saveInfo() {
  if (!host) return; const t = host.querySelector('#sbNotes'); if (!t) return;
  draft.notes = t.value.trim(); const sel = [...host.querySelectorAll('input[name="sbTopic"]:checked')].map(i => i.value);
  if (sel.join() !== draft.topics.join()) draft.topicsTouched = true; draft.topics = sel; draft.topicsTouched = true;
}

/* ---------------------------------------------------------------- REVIEW step: Situation Report */
const CONTACT = [['firstName', 'First name', 'given-name', 'text'], ['lastName', 'Last name', 'family-name', 'text'], ['email', 'Email', 'email', 'email'], ['phone', 'Phone number', 'tel-national', 'tel']];
function contactErr(id, v) { v = String(v || '').trim(); if (!v) return 'Required'; if ((id === 'firstName' || id === 'lastName') && v.length < 2) return 'Enter at least 2 characters'; if (id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter a valid email'; if (id === 'phone' && v.replace(/\D/g, '').length < 7) return 'Enter a valid phone number'; return ''; }
function missingContact() { const s = ctx.state; return CONTACT.filter(([id]) => contactErr(id, s[id])); }
function contactBlock(printOnly) {
  const s = ctx.state, miss = printOnly ? [] : (ui.missing || (ui.missing = missingContact().map(c => c[0])));
  const known = CONTACT.filter(([id]) => !miss.includes(id) && String(s[id] || '').trim());
  const val = id => id === 'phone' ? `${s.dialCode || ''} ${s.phone}`.trim() : s[id];
  return `<section class="sb-card sb-r-contact" aria-labelledby="sbR-contact"><h2 class="sb-h2" id="sbR-contact">Client information</h2>
  ${known.length ? `<dl class="sb-kv">${known.map(([id, l]) => `<div><dt>${l}</dt><dd>${E(val(id))}</dd></div>`).join('')}<div><dt>Referral</dt><dd>${ctx.partner() ? 'Partner experience (co-branded)' : 'Direct'}</dd></div></dl>` : ''}
  ${miss.length ? `<form class="sb-contact" id="sbContact" novalidate><p class="sb-p">${known.length ? 'We just need' : 'So we can contact you, we need'} ${miss.length === 1 ? 'one more detail' : 'a few details'}:</p><div class="sb-contact-grid">${CONTACT.filter(([id]) => miss.includes(id)).map(([id, l, ac, type]) => id === 'phone' ? `<div class="sb-field"><label for="sbc-phone">${l}</label><div class="sb-phone"><select id="sbc-dial" class="sb-input" aria-label="Country calling code">${(ctx.dialCodes || [['+1', 'US / CA +1']]).map(([v, t]) => `<option value="${v}" ${s.dialCode === v ? 'selected' : ''}>${t}</option>`).join('')}</select><input id="sbc-phone" class="sb-input" type="tel" autocomplete="tel-national" value="${E(s.phone)}" aria-describedby="sbcErr-phone"></div><p class="sb-err" id="sbcErr-phone" role="alert">${E(ui.contactErr.phone || '')}</p></div>` : `<div class="sb-field"><label for="sbc-${id}">${l}</label><input id="sbc-${id}" class="sb-input" type="${type}" autocomplete="${ac}" value="${E(s[id])}" aria-describedby="sbcErr-${id}" aria-invalid="${ui.contactErr[id] ? 'true' : 'false'}"><p class="sb-err" id="sbcErr-${id}" role="alert">${E(ui.contactErr[id] || '')}</p></div>`).join('')}</div></form>` : ''}
  </section>`;
}
function reportHTML({ printOnly = false } = {}) {
  const s = summary(), items = reviewItems(), ind = indirectOwnership(), g = draft;
  const nodesOf = c => g.nodes.filter(n => n.category === c);
  const table = (cat, cols) => { const l = nodesOf(cat); if (!l.length) return ''; return `<h3 class="sb-h3">${cat === 'person' ? 'People' : cat === 'entity' ? 'Companies' : 'Assets'}</h3><div class="sb-table-wrap"><table class="sb-table"><thead><tr>${cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${l.map(n => `<tr>${cols.map((c, i) => i ? `<td>${c[1](n)}</td>` : `<th scope="row">${c[1](n)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
  const nn = n => E(n.label), st = n => E(typeLabel(STATUS, n.existenceStatus)), wh = n => E(whereText(n) || 'Not specified'), notes = n => E(n.details.notes || '—');
  const direct = g.ownershipConnections.map(c => `<tr><th scope="row">${E(N(c.ownerId, g).label)}</th><td>${E(N(c.ownedId, g).label)}</td><td class="sb-num${c.percentage == null ? ' is-unknown' : ''}">${pctText(c.percentage)}</td><td>${E(c.notes || '—')}</td></tr>`).join('');
  const indRows = ind.map(r => `<tr><th scope="row">${E(N(r.ownerId, g).label)}</th><td>${E(N(r.ownedId, g).label)}</td><td class="sb-num${r.complete ? '' : ' is-unknown'}">${r.complete ? fmt(r.percentage) + '%' : 'Incomplete'}</td><td>${r.paths.map(p => p.slice(1, -1).map(id => E(N(id, g).label)).join(' → ')).join('; ')}${r.direct !== undefined ? `<br><small>Plus ${r.direct == null ? 'an unknown share' : fmt(r.direct) + '%'} held directly (client-entered).</small>` : ''}</td></tr>`).join('');
  const topics = draft.topics.map(v => typeLabel(TOPICS, v)).filter(Boolean), rows = answersRows(), open = items.filter(i => i.level !== 'info'), planned = items.filter(i => i.level === 'info');
  return `<article class="sb-report" aria-labelledby="sbReportTitle">
  ${printOnly ? `<header class="sb-print-head"><p class="sb-eyebrow">Tax Master · Situation Report · Demo</p><h1 id="sbReportTitle">Your tax picture, in one place.</h1><p class="sb-p">Generated ${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}. Prototype: this report was not sent to Tax Master.</p></header>` : ''}
  ${contactBlock(printOnly)}
  <section class="sb-card" aria-labelledby="sbR-sum"><h2 class="sb-h2" id="sbR-sum">Structure summary</h2><dl class="sb-stats sb-stats--wide">${stat('People', s.people)}${stat('Entities', s.entities)}${stat('Assets', s.assets)}${stat('Jurisdictions', s.jurisdictions)}${stat('Existing', s.existing)}${stat('Planned', s.planned)}${s.notSure ? stat('Status not sure', s.notSure) : ''}</dl></section>
  <section class="sb-card sb-r-map" aria-labelledby="sbR-map"><div class="sb-card-head"><h2 class="sb-h2" id="sbR-map">Ownership map</h2>${printOnly ? '' : btn('download-svg', 'Download map (SVG)', { icon: 'down', cls: 'sb-link' })}</div><div class="sb-diagram" role="img" aria-label="Ownership map. The same information is listed in Ownership details below.">${diagramSVG(g)}</div><p class="sb-help">Solid outlines are existing items, dashed outlines are planned, dotted outlines are not sure. Arrows point from owner to owned item.</p></section>
  <section class="sb-card" aria-labelledby="sbR-det"><h2 class="sb-h2" id="sbR-det">Ownership details</h2>
  ${table('person', [['Name', nn], ['Relationship', n => E(typeLabel(PERSON_ROLES, n.details.role) || '—')], ['Country of residence', n => E(placeText(n.details.country) || 'Not specified')], ['Notes', notes]])}
  ${table('entity', [['Company', nn], ['Type', n => E(typeLabel(ENTITY_TYPES, n.details.entityType) || 'Not specified')], ['Formed in', wh], ['Status', st], ['Notes', notes]])}
  ${table('asset', [['Asset', nn], ['Type', n => E(typeLabel(ASSET_TYPES, n.details.assetType) || 'Not specified')], ['Location', wh], ['Status', st], ['Notes', notes]])}
  <h3 class="sb-h3">Direct ownership <span class="sb-badge">Client-entered</span></h3>${direct ? `<div class="sb-table-wrap"><table class="sb-table"><thead><tr><th scope="col">Owner</th><th scope="col">Owns</th><th scope="col">Percentage</th><th scope="col">Notes</th></tr></thead><tbody>${direct}</tbody></table></div>` : '<p class="sb-p sb-muted">No ownership connections yet.</p>'}
  <h3 class="sb-h3">Indirect ownership <span class="sb-badge sb-badge--calc">Calculated</span></h3>
  ${indRows ? `<div class="sb-table-wrap"><table class="sb-table"><thead><tr><th scope="col">Owner</th><th scope="col">Indirectly owns</th><th scope="col">Calculated</th><th scope="col">Through</th></tr></thead><tbody>${indRows}</tbody></table></div>` : '<p class="sb-p sb-muted">No indirect ownership paths in this structure.</p>'}
  <p class="sb-help">Calculated by multiplying the client-entered percentages along each ownership path and adding up separate paths. Where a percentage on a path is unknown, the result is marked Incomplete instead of assuming 0%. This is arithmetic on the information provided, not a legal or beneficial ownership determination.</p></section>
  <section class="sb-card" aria-labelledby="sbR-notes"><h2 class="sb-h2" id="sbR-notes">Client notes</h2>${draft.notes ? `<p class="sb-p sb-pre">${E(draft.notes)}</p>` : '<p class="sb-p sb-muted">No additional notes.</p>'}${topics.length ? `<p class="sb-p"><strong>Topics:</strong> ${topics.map(E).join(', ')}</p>` : ''}${rows.length ? `<h3 class="sb-h3">From the onboarding answers</h3><dl class="sb-kv">${rows.map(r => `<div><dt>${E(r.label)}</dt><dd>${E(r.value)}</dd></div>`).join('')}</dl>` : ''}</section>
  <section class="sb-card" aria-labelledby="sbR-rev"><h2 class="sb-h2" id="sbR-rev">Items requiring review <span class="sb-count">${open.length}</span></h2>${open.length ? `<ul class="sb-review sb-review--static">${open.map(i => `<li><span class="sb-dot is-${i.level}" aria-hidden="true"></span><span>${E(i.text)}</span></li>`).join('')}</ul>` : '<p class="sb-p sb-muted">No unresolved items.</p>'}${planned.length ? `<p class="sb-p sb-muted">Planned: ${planned.map(i => E(N(i.nodeId, g).label)).join(', ')}.</p>` : ''}</section>
  <p class="sb-disclaimer">${DISCLAIMER}</p></article>`;
}
function renderReview() {
  ui.missing = null;
  return `<section class="sb-view sb-doc" data-step="review"><div class="sb-scroll"><div class="sb-doc-in">
  <p class="sb-eyebrow">Situation Report · Step 3 of 3</p><h1 class="sb-title" tabindex="-1" id="sbReportTitle">Your tax picture, <em>in one place.</em></h1>
  <p class="sb-lede">Check everything looks right. Our team uses this to understand your situation before preparing a custom proposal.</p>
  ${reportHTML()}
  <div class="sb-review-actions">${btn('edit-structure', 'Edit structure', { icon: 'edit', cls: 'sb-btn sb-btn--ghost' })}<button type="button" class="sb-cta" data-sb="send"><span>Send to Tax Master</span>${ico('arrow')}</button></div>
  <p class="sb-help sb-center">Prototype: sending is simulated. Nothing leaves this browser.</p>
  </div></div>
  <footer class="sb-foot"><button type="button" class="sb-back" data-sb="back">${ico('back')}<span>Back</span></button><p class="sb-foot-note">No payment · No automatic price · Custom proposal after review</p><button type="button" class="sb-cta" data-sb="send"><span>Send to Tax Master</span>${ico('arrow')}</button></footer></section>`;
}
function readContact() {
  if (!host) return; const s = ctx.state;
  for (const [id] of CONTACT) { const i = host.querySelector('#sbc-' + id); if (i) s[id] = i.value.trim().replace(/\s+/g, ' '); }
  const d = host.querySelector('#sbc-dial'); if (d) s.dialCode = d.value;
}
async function send() {
  readContact(); const miss = missingContact();
  if (miss.length) {
    ui.contactErr = {}; for (const [id] of miss) ui.contactErr[id] = contactErr(id, ctx.state[id]);
    const ids = new Set([...(ui.missing || []), ...miss.map(m => m[0])]); ui.missing = [...ids];
    const sc = host.querySelector('.sb-scroll'), top = sc ? sc.scrollTop : 0;
    host.querySelector('.sb-r-contact').outerHTML = contactBlock(false); if (sc) sc.scrollTop = top;
    const f = host.querySelector(`#sbc-${miss[0][0]}`); if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' }); }
    announce('Please complete your contact details before sending.'); return;
  }
  ctx.state.contactDone = true;
  const payload = buildPayload();
  const res = await SubmissionAdapter.submit(payload);
  draft.status = res && res.demo ? 'submitted-demo' : 'submitted'; ui.submitted = { at: new Date().toISOString(), result: res };
  setStep('done');
}

/* ---------------------------------------------------------------- DONE step */
function renderDone() {
  return `<section class="sb-view sb-doc" data-step="done"><div class="sb-scroll"><div class="sb-doc-in sb-done">
  <span class="sb-done-mark" aria-hidden="true">${ico('check')}</span>
  <p class="sb-eyebrow">Demo submission complete</p><h1 class="sb-title" tabindex="-1">Your structure <em>is ready.</em></h1>
  <p class="sb-lede">Demo submission complete. In the live experience, Tax Master will receive your Situation Report and contact you directly.</p>
  <p class="sb-demo-note"><strong>Nothing was sent.</strong> This prototype has no email, CRM or server connection, and no information has left this browser.</p>
  <div class="sb-done-actions">${btn('download-json', 'Download report (JSON)', { icon: 'down', cls: 'sb-btn sb-btn--ghost' })}${btn('print', 'Print or save as PDF', { icon: 'print', cls: 'sb-btn sb-btn--ghost' })}${btn('download-svg', 'Download map (SVG)', { icon: 'down', cls: 'sb-btn sb-btn--ghost' })}</div>
  <div class="sb-done-actions">${btn('edit-structure', 'Edit structure', { icon: 'edit', cls: 'sb-link' })}${btn('to-packages', 'Back to packages', { icon: 'back', cls: 'sb-link' })}</div>
  </div><div class="sb-print-only">${reportHTML({ printOnly: true })}</div></div></section>`;
}

/* ---------------------------------------------------------------- diagram SVG (report + export) */
function diagramSVG(g, { export: ex = false } = {}) {
  const pos = layout(g), b = bbox(pos);
  if (!b) return '<p class="sb-p sb-muted">No items on the map.</p>';
  const pad = 28, vb = `${b.x - pad} ${b.y - pad} ${b.w + pad * 2} ${b.h + pad * 2}`, geo = edgeGeo(g, pos);
  const C0 = ex ? { bg: '#FFFFFF', node: '#FFFFFF', ent: '#FBFAFF', border: '#BDB3DC', text: '#191725', muted: '#59536F', line: '#6B4DFF', label: '#FFFFFF', labelText: '#3B27B0', unk: '#59536F' } : null;
  const sty = (prop, v, varName) => ex ? `${prop}="${v}"` : `style="${prop}:var(${varName})"`;
  const trunc = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const nodes = g.nodes.map(n => { const p = pos[n.id], dash = n.category === 'person' ? '' : n.existenceStatus === 'planned' ? ' stroke-dasharray="6 4"' : n.existenceStatus === 'unsure' ? ' stroke-dasharray="1.5 3.5"' : '';
    const kind = trunc(`${kindText(n)}${whereText(n) ? ' · ' + whereText(n) : ''}`.toUpperCase(), 30);
    return `<g><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${n.category === 'person' ? 33 : n.category === 'entity' ? 4 : 12}" ${ex ? `fill="${n.category === 'entity' ? C0.ent : C0.node}" stroke="${C0.border}"` : `style="fill:var(${n.category === 'entity' ? '--sb-node-ent' : '--sb-node'});stroke:var(--sb-node-border)"`} stroke-width="1.2"${dash}/>
    <text x="${p.x + 16}" y="${p.y + p.h / 2 - 7}" font-family="Geist Mono, monospace" font-size="9.5" letter-spacing=".6" ${sty('fill', C0 && C0.muted, '--sb-muted')}>${E(kind)}</text>
    <text x="${p.x + 16}" y="${p.y + p.h / 2 + 12}" font-family="Geist, Arial, sans-serif" font-size="14" font-weight="600" ${sty('fill', C0 && C0.text, '--sb-text')}>${E(trunc(n.label, 26))}</text>
    ${n.existenceStatus === 'planned' && n.category !== 'person' ? `<text x="${p.x + p.w - 12}" y="${p.y + 16}" text-anchor="end" font-family="Geist Mono, monospace" font-size="9" letter-spacing=".6" ${sty('fill', C0 && C0.line, '--sb-accent')}>PLANNED</text>` : ''}</g>`; }).join('');
  const edges = geo.map(e => `<path d="${e.d}" fill="none" stroke-width="1.4" ${ex ? `stroke="${e.c.percentage == null ? C0.unk : C0.line}"` : `style="stroke:var(${e.c.percentage == null ? '--sb-muted' : '--sb-line'})"`}${e.c.percentage == null ? ' stroke-dasharray="4 3"' : ''}/><path d="${e.head}" ${ex ? `fill="${e.c.percentage == null ? C0.unk : C0.line}"` : `style="fill:var(${e.c.percentage == null ? '--sb-muted' : '--sb-line'})"`}/>`).join('');
  const labels = geo.map(e => { const t = pctText(e.c.percentage), w = t.length * 7 + 14; return `<g><rect x="${e.lx - w / 2}" y="${e.ly - 10}" width="${w}" height="20" rx="10" ${ex ? `fill="${C0.label}" stroke="${C0.line}"` : 'style="fill:var(--sb-label-bg);stroke:var(--sb-line)"'} stroke-width="1"/><text x="${e.lx}" y="${e.ly + 4}" text-anchor="middle" font-family="Geist Mono, monospace" font-size="11" font-weight="600" ${sty('fill', C0 && C0.labelText, '--sb-label-text')}>${E(t)}</text></g>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="sb-dsvg" viewBox="${vb}" width="${Math.round(b.w + pad * 2)}" height="${Math.round(b.h + pad * 2)}" role="presentation"${ex ? ' style="background:#FFFFFF"' : ''}>${ex ? `<rect x="${b.x - pad}" y="${b.y - pad}" width="${b.w + pad * 2}" height="${b.h + pad * 2}" fill="#FFFFFF"/>` : ''}${edges}${nodes}${labels}</svg>`;
}

/* ---------------------------------------------------------------- payload + submission adapter */
function buildPayload() {
  const s = ctx ? ctx.state : {}, g = draft;
  return {
    schemaVersion: SCHEMA_VERSION, kind: 'tax-master.situation-report', generatedAt: new Date().toISOString(),
    demo: true, submission: { status: draft.status === 'draft' ? 'not-submitted' : 'simulated', note: 'UI-only prototype: nothing was sent to Tax Master.' },
    onboardingReference: { selectedPackage: 'complex', answers: { activity: s.activity ?? null, mix: s.mix || [], properties: s.properties ?? null, llcs: s.llcs ?? null, deals: s.deals ?? null, partners: s.partners ?? null, year: s.year || [], taxId: s.taxId ?? null } },
    contact: { firstName: s.firstName || '', lastName: s.lastName || '', email: s.email || '', phone: { dialCode: s.dialCode || '', number: s.phone || '' } },
    partnerAttribution: { mode: ctx && ctx.partner() ? 'partner' : 'direct', source: ctx && ctx.partner() ? 'url parameter partner=1 (demo co-brand)' : null },
    nodes: g.nodes.map(n => ({ id: n.id, category: n.category, label: n.label, details: { ...n.details }, existenceStatus: n.category === 'person' ? null : n.existenceStatus, position: n.position ? { x: n.position.x, y: n.position.y } : null })),
    ownershipConnections: g.ownershipConnections.map(c => ({ id: c.id, ownerId: c.ownerId, ownedId: c.ownedId, percentage: c.percentage, notes: c.notes || '' })),
    calculated: { indirectOwnership: indirectOwnership(g).map(r => ({ ownerId: r.ownerId, ownedId: r.ownedId, percentage: r.percentage, complete: r.complete, paths: r.paths })), note: 'Multiplies client-entered percentages along each path and sums distinct paths. Not a legal or beneficial ownership determination.' },
    summary: summary(g), notes: draft.notes, topics: draft.topics.slice(), reviewItems: reviewItems(g), disclaimer: DISCLAIMER, status: draft.status,
  };
}
/* The only place a real submission would be wired in, once infrastructure is separately approved.
   See docs/tax-onboarding/STRUCTURE_BUILDER.md ("Future real submission"). It must stay network-free in this prototype. */
const SubmissionAdapter = { mode: 'demo', async submit(payload) { return { ok: true, demo: true, reference: null, receivedAt: null, bytes: JSON.stringify(payload).length }; } };

function download(name, text, type) {
  const blob = new Blob([text], { type }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  announce(`${name} downloaded.`);
}

/* ---------------------------------------------------------------- step routing + mount */
function setStep(s) { ui.step = s; mountStep(); ctx && ctx.header(); if (host) { const sc = host.querySelector('.sb-scroll'); if (sc) sc.scrollTop = 0; } }
function mountStep() {
  if (!host) return; if (host._ro) { host._ro.disconnect(); host._ro = null; }
  ui.mobile = isMobile();
  host.innerHTML = (ui.step === 'build' ? renderBuild() : ui.step === 'info' ? renderInfo() : ui.step === 'review' ? renderReview() : renderDone()) + '<div class="sr-only" id="sbLive" aria-live="polite" aria-atomic="true"></div>';
  if (ui.step === 'build') { wireCanvas(); ui.auto = ui.auto || !draft.nodes.some(n => n.position); refresh({ panel: true }); requestAnimationFrame(() => { if (ui.auto) fit(); }); }
  if (ui.step === 'review') host.addEventListener('input', onContactInput);
  requestAnimationFrame(() => { const h = host && host.querySelector('.sb-title'); if (h && !(document.activeElement && host.contains(document.activeElement) && document.activeElement !== document.body)) h.focus({ preventScroll: true }); });
}
function onContactInput(e) { const id = (e.target.id || '').replace('sbc-', ''); if (!CONTACT.some(c => c[0] === id)) return; ctx.state[id] = e.target.value; const er = host.querySelector('#sbcErr-' + id); if (er && er.textContent) { er.textContent = ''; e.target.setAttribute('aria-invalid', 'false'); delete ui.contactErr[id]; } }
function back() {
  if (ui.step === 'build') { if (ui.example) { exitExample(); return true; } ctx.exit(); return true; }
  if (ui.step === 'info') { saveInfo(); setStep('build'); return true; }
  if (ui.step === 'review') { readContact(); setStep('info'); return true; }
  if (ui.step === 'done') { setStep('review'); return true; }
  return false;
}
let lastMobile = null, rT = 0;
function onResize() { clearTimeout(rT); rT = setTimeout(() => { if (!host || !host.isConnected) return; const m = isMobile(); if (lastMobile !== null && m !== lastMobile && ui.step === 'build') { ui.view = m ? (ui.view === 'map' ? 'map' : 'list') : 'map'; if (ui.panel && m) ui.panel = ui.panel; mountStep(); } lastMobile = m; }, 120); }

const API = {
  init(c) { ctx = c; document.addEventListener('keydown', onKey); addEventListener('resize', onResize); },
  mount(el) { host = el; lastMobile = isMobile(); host.addEventListener('click', e => { const b = e.target.closest('[data-sb],.sb-node,.sb-item,.sb-elabel'); if (!b || !host.contains(b) || b.disabled) return; if (b.classList.contains('sb-node')) { if (performance.now() - suppress < 400 || e.detail !== 0) return; openPanel({ mode: 'node', id: b.dataset.node }, `[data-node="${b.dataset.node}"]`); return; } if (b.classList.contains('sb-item')) { if (!ui.example) openPanel({ mode: 'node', id: b.dataset.node }, `#sbList [data-node="${b.dataset.node}"]`); return; } if (b.classList.contains('sb-elabel')) { if (!ui.example) openPanel({ mode: 'conn', id: b.dataset.conn }, `[data-conn="${b.dataset.conn}"]`); return; } act(b); }); mountStep(); },
  unmount() { if (host && host._ro) host._ro.disconnect(); host = null; document.body.classList.remove('sb-sheet-open'); },
  back() { return back(); },
  /* Escape: close the open panel or example first; never leave the builder by accident. */
  escape() { if (!host) return false; if (ui.step === 'build') { if (ui.panel) { closePanel(); return true; } if (ui.example) { exitExample(); return true; } } return true; },
  caption() { return ui.step === 'build' ? 'COMPLEX STRUCTURES' : ui.step === 'info' ? 'ANYTHING ELSE?' : ui.step === 'review' ? 'SITUATION REPORT' : 'REPORT READY'; },
  progress() { return ui.step === 'build' ? 88 : ui.step === 'info' ? 93 : ui.step === 'review' ? 97 : 100; },
  get step() { return ui.step; },
  reset() { draft = freshDraft(); past = []; future = []; Object.assign(ui, { step: 'build', view: null, panel: null, opener: null, hint: null, example: false, auto: true, missing: null, contactErr: {}, submitted: null }); },
  adapter: SubmissionAdapter,
  debug: {
    get draft() { return draft; }, get ui() { return ui; }, payload: buildPayload, reviewItems: () => reviewItems(), indirect: () => indirectOwnership(), linkError: (a, b, p) => linkError(a, b, p), summary: () => summary(),
    loadExample() { commit(() => { const c = JSON.parse(JSON.stringify(EXAMPLE)); draft.nodes = c.nodes.map(n => ({ ...n, id: n.id.replace('x_', 'n_') })); draft.ownershipConnections = c.ownershipConnections.map(k => ({ ...k, id: k.id.replace('xc', 'c'), ownerId: k.ownerId.replace('x_', 'n_'), ownedId: k.ownedId.replace('x_', 'n_') })); }); ui.auto = true; refresh({ panel: true }); },
    setStep, layout: () => layout(draft), example: EXAMPLE,
  },
};
window.TMStructureBuilder = API;
})();
