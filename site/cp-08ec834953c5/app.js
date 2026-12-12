/* Tax Master client portal · design preview (all client pages).
   Local in-memory state only. No network calls, no uploads, no messages, no payments. */
(function () {
  'use strict';
  const D = window.TM_DATA;
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);

  /* ---------- Icons (stroke, 24px grid) ---------- */
  const P = {
    home: '<path d="m3 10.2 9-7 9 7V20a1 1 0 0 1-1 1h-5v-6.5H9V21H4a1 1 0 0 1-1-1z"/>',
    tasks: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 4V2.5h6V4M8 10l1.5 1.5L12 9m2 1.5h3M8 16l1.5 1.5L12 15m2 1.5h3"/>',
    entities: '<rect x="4" y="3" width="11" height="18" rx="1"/><path d="M15 9h5v12H2m6-14h3M8 11h3m-3 4h3m-3 6v-3h3v3"/>',
    documents: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/>',
    reports: '<path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/>',
    billing: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1.5A5.5 5.5 0 0 1 9.5 14h5a5.5 5.5 0 0 1 5.5 5.5V21"/>',
    support: '<path d="M4 13v-2a8 8 0 0 1 16 0v2"/><path d="M4 13a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2zM17 18c0 1.7-1.8 3-5 3"/>',
    bell: '<path d="M18 9a6 6 0 0 0-12 0c0 6.5-2.5 7.5-2.5 8.5h17c0-1-2.5-2-2.5-8.5M10 20.5a2 2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>', back: '<path d="m15 18-6-6 6-6"/>', arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6m-6 4h6"/>', upload: '<path d="M12 15V4m-4 4 4-4 4 4M4 15v5h16v-5"/>',
    confirm: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m8 12 2.5 2.5L16 9"/>', letter: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 9h6m-6 4h6m-6 4h3"/>',
    alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4m0 3h.01"/>', check: '<path d="m5 12.5 4.5 4.5L19 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', redo: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3"/>', dot: '<circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
    download: '<path d="M12 4v11m-4-4 4 4 4-4M4 16v4h16v-4"/>', external: '<path d="M14 4h6v6m0-6-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    property: '<path d="m3 11 9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5"/>', sliders: '<path d="M4 6h10m4 0h2M4 12h4m4 0h8M4 18h12m4 0h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    individual: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>'
  };
  const icon = (n, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[n] || P.file}</svg>`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- State ---------- */
  const PAGES = ['home', 'tasks', 'entities', 'documents', 'reports', 'billing', 'profile'];
  const LABEL = { home: 'Home', tasks: 'Tasks', entities: 'Legal Entities', documents: 'Documents', reports: 'Financial Reports', billing: 'Billing', profile: 'Profile' };
  const SHORT = { home: 'Home', tasks: 'Tasks', entities: 'Entities', documents: 'Documents', reports: 'Reports', billing: 'Billing', profile: 'Profile' };
  const SIDE = ['home', 'tasks', 'entities', 'documents', 'reports', 'billing'];
  const MOBILE = ['profile', 'tasks', 'home', 'entities', 'documents'];
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const params = new URLSearchParams(location.search);

  const fresh = () => ({ documents: D.documents.map(d => ({...d, engagementYear: d.year, year: d.id === 'd-prior' ? '2025' : d.year, source: 'client', file: 'assets/samples/'+d.id+'.pdf', preview: 'assets/samples/'+d.id+'.png', taskId: ({'d-closing':'t-closing','d-1099':'t-1099','d-prior':'t-prior','d25-int':'t25-1099'})[d.id] || null})), tasks: D.tasks.map(t => ({ ...t, files: t.files ? [...t.files] : [] })), read: new Set() });
  let model = fresh();
  const ui = {
    page: 'home', year: '2026',
    theme: params.get('theme') || store('tm-portal-theme') || 'light',
    type: 'rubik', themePreference: store('tm-portal-appearance') || (params.get('theme') || store('tm-portal-theme') || 'light'), entityId: null, entityTab: 'overview', propertyIndex: null, docSource: 'all', entityScroll: 0,
    taskTab: 'open', docEntity: 'all', docSearch: '', docYear: null, entOpen: false, entQ: '', entActive: 0, entSearch: '', size: 2, failNext: false
  };

  if (ui.themePreference === 'system' && !params.get('theme')) ui.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const savedYear = store('tm-portal-year'); if (savedYear && D.years[savedYear]) ui.year = savedYear;

  /* ---------- Entities and documents (sample portfolio size is a preview control) ---------- */
  const GEN_A = ['Harborview', 'Silver Pine', 'Northgate', 'Bayfront', 'Maple Crest', 'Coral Ridge', 'Westbrook', 'Lakeshore', 'Ironwood', 'Summit Park', 'Brightwater', 'Oak Hollow', 'Riverside', 'Granite Bay', 'Sunset Terrace', 'Cypress Point'];
  const GEN_B = [['Multifamily Partners Holdings', 'LLC'], ['Property Management', 'Inc.'], ['Real Estate Fund', 'LP'], ['Family', 'Trust'], ['Rentals', 'LLC'], ['Capital Group', 'Corp.'], ['Commercial Ventures', 'LLC'], ['Residential Holdings Series A', 'LLC']];
  const TYPE_OF = { 'LLC': 'LLC', 'Inc.': 'Corporation', 'Corp.': 'Corporation', 'LP': 'Partnership', 'Trust': 'Trust' };
  const STATES = ['Florida', 'Delaware', 'Wyoming', 'Texas', 'New York', 'Georgia', 'Nevada'];
  function ents() {
    const base = D.entities.filter(e => e.type === 'Individual' || (ui.size >= 2 ? true : e.id === 'jcre'));
    const extra = [];
    for (let i = 0; i < Math.max(0, ui.size - 2); i++) {
      const a = GEN_A[i % GEN_A.length], b = GEN_B[(i * 3) % GEN_B.length];
      const name = `${a} ${b[0]}${i >= GEN_A.length ? ' ' + (Math.floor(i / GEN_A.length) + 1) : ''} ${b[1]}`;
      extra.push({ id: 'g' + i, name, legalName: name, type: TYPE_OF[b[1]], state: STATES[i % STATES.length], properties: b[1] === 'Trust' ? [] : ['Sample property ' + (i + 1)] });
    }
    return [...base, ...extra];
  }
  const entIds = () => new Set(ents().map(e => e.id));
  function docs() {
    const ids = entIds();
    const extra = ents().filter(e => e.id.startsWith('g')).map((e, i) => ({ id: 'dg' + i, year: i % 3 === 2 ? '2025' : '2026', entity: e.id, title: `${['Operating agreement', 'Bank statement - November', 'Formation certificate', 'Property tax bill'][i % 4]} – ${e.name}.pdf`, context: e.name, date: `Dec ${1 + (i % 9)}`, category: ['Company document', 'Bank statement', 'Company document', 'Property document'][i % 4], status: 'received', file: null, size: `${120 + i * 7} KB` }));
    return [...model.documents.filter(d => ids.has(d.entity)), ...D.reports.map(r=>({...r, id:'d-'+r.id, title:r.title+'.pdf', category:'Financial report', status:'received', source:'team', date:'Sample', size:'PDF', engagementYear:r.year, preview:'assets/reports/'+r.id+'.png'})).filter(d=>ids.has(d.entity)), ...extra.map(d=>({...d,source:'client',engagementYear:d.year,file:'assets/samples/generic.pdf',preview:'assets/samples/generic.png'}))];
  }
  const ENT_GROUPS = [['Persons', [['Individual taxpayers', ['Individual']]]], ['Legal entities', [['LLCs', ['LLC']], ['Corporations', ['Corporation']], ['Other legal entities', ['Partnership', 'Trust']]]]];

  const STATUS = {
    required: { label: 'Required', icon: 'dot' },
    needs_changes: { label: 'Needs changes', icon: 'redo' },
    submitted: { label: 'Awaiting review', icon: 'clock' },
    approved: { label: 'Completed', icon: 'check' },
    in_review: { label: 'Under review', icon: 'clock' },
    received: { label: 'Received', icon: 'check' }, superseded: {label:'Replaced',icon:'redo'}, withdrawn:{label:'Withdrawn',icon:'redo'}
  };
  const statusPill = s => `<span class="status ${s}">${icon(STATUS[s].icon)}${STATUS[s].label}</span>`;
  const entityName = id => (ents().find(e => e.id === id) || D.entities.find(e => e.id === id) || {}).name || '';
  const yearInfo = () => D.years[ui.year];
  const yearTasks = () => { const ids = entIds(); return model.tasks.filter(t => t.year === ui.year && ids.has(t.entity)); };
  const openTasks = () => yearTasks().filter(t => t.status === 'required' || t.status === 'needs_changes')
    .sort((a, b) => (a.status === 'needs_changes' ? -1 : 0) - (b.status === 'needs_changes' ? -1 : 0));
  const count = s => yearTasks().filter(t => t.status === s).length;
  const unread = () => D.notifications.filter(n => !model.read.has(n.id)).length;

  /* ---------- Shell ---------- */
  const logos = `<img class="lockup logo-light" src="assets/brand/lockup-primary.svg" alt="Tax Master" width="166" height="38"><img class="lockup logo-dark" src="assets/brand/lockup-white.svg" alt="Tax Master" width="166" height="38">`;
  const railMarks = `<img class="rail-mark light" src="assets/brand/mark-violet.svg" alt="Tax Master" width="36" height="28" style="display:none"><img class="rail-mark dark" src="assets/brand/mark-white.svg" alt="Tax Master" width="36" height="28" style="display:none">`;

  function sidebar() {
    const n = openTasks().length;
    return `<aside class="sidebar" aria-label="Portal">
      <div class="brand">${logos}${railMarks}<span class="brand-sub">Client portal</span></div>
      <div class="nav-label" id="nav-label">Your workspace</div>
      <nav class="side-nav" aria-labelledby="nav-label">${SIDE.map(p => `<button class="nav-item" data-nav="${p}" ${ui.page === p ? 'aria-current="page"' : ''}>${icon(p)}<span class="full">${LABEL[p]}</span><span class="rail-label" aria-hidden="true">${SHORT[p]}</span>${p === 'tasks' && n ? `<span class="nav-count" aria-label="${n} open">${n}</span>` : ''}</button>`).join('')}</nav>
      <div class="side-bottom">
        <button class="nav-item" data-act="support">${icon('support')}<span class="full">Contact team</span><span class="rail-label" aria-hidden="true">Contact</span></button>
        <button class="preview-chip" data-act="preview" aria-label="Design preview with sample data. Open preview controls"><span class="dot" aria-hidden="true"></span>Design preview · Sample data</button>
        <button class="profile-link" data-nav="profile" ${ui.page === 'profile' ? 'aria-current="page"' : ''}><span class="avatar" aria-hidden="true">${D.client.initials}</span><span class="who"><strong>${D.client.fullName}</strong><span>Profile</span></span><span class="chev">${icon('chevron', 'sm')}</span></button>
      </div>
    </aside>`;
  }

  function topbar() {
    const child = ui.page !== 'home';
    const backTo = ui.page === 'billing' ? 'profile' : ui.page === 'reports' ? 'documents' : 'home';
    const showBack = ['billing', 'reports'].includes(ui.page);
    return `<header class="topbar ${showBack ? 'has-back' : ''}">
      <div class="crumbs">${child ? `<button class="link-btn" style="color:var(--muted);font-weight:500" data-nav="home">Client portal</button>` : '<span>Client portal</span>'} ${icon('chevron', 'sm')} <strong aria-current="page">${LABEL[ui.page]}</strong></div>
      ${showBack ? `<button class="mobile-back" data-nav="${backTo}">${icon('back', 'sm')}${LABEL[backTo]}</button>` : ''}
      <div class="mobile-brand"><img class="logo-light" src="assets/brand/lockup-primary.svg" alt="Tax Master" width="138" height="32"><img class="logo-dark" src="assets/brand/lockup-white.svg" alt="Tax Master" width="138" height="32"><button class="m-preview" data-act="preview" aria-label="Design preview with sample data. Open preview controls"><span class="pill"><span class="dot" aria-hidden="true"></span>Preview</span></button></div>
      <div class="utility">
        <button class="icon-btn" data-act="notifications" aria-label="Notifications${unread() ? `, ${unread()} unread` : ''}" title="Notifications">${icon('bell')}${unread() ? '<span class="bell-dot" aria-hidden="true"></span>' : ''}</button>
      </div>
    </header>`;
  }

  function mobileNav() {
    const n = openTasks().length;
    const active = p => ui.page === p || (p === 'profile' && ui.page === 'billing') || (p === 'documents' && ui.page === 'reports');
    return `<nav class="mobile-nav" aria-label="Main">${MOBILE.map(p => `<button class="m-tab ${p}" data-nav="${p}" ${active(p) ? 'aria-current="page"' : ''}><span class="glyph">${icon(p, 'lg')}${p === 'tasks' && n ? `<span class="badge" aria-hidden="true">${n}</span>` : ''}</span><span>${SHORT[p]}</span>${p === 'tasks' && n ? `<span class="sr-only">, ${n} open</span>` : ''}</button>`).join('')}</nav>`;
  }

  /* ---------- Shared pieces ---------- */
  const yearNote = () => `<p class="year-note">Tax year <span class="mono">${ui.year}</span></p>`;
  const yearPicker = () => `<div class="year-picker"><label for="tax-year">Tax year</label><span class="select-wrap"><select id="tax-year" data-key="year">${Object.keys(D.years).map(y => `<option value="${y}" ${ui.year === y ? 'selected' : ''}>${y}</option>`).join('')}</select>${icon('chevron')}</span></div>`;
  const link = (text, page, extra = '') => `<button class="link-btn" data-nav="${page}" ${extra}>${text}${icon('arrow', 'sm')}</button>`;
  const kindIcon = t => t.status === 'approved' ? 'check' : t.kind === 'confirm' ? 'confirm' : t.kind === 'letter' ? 'letter' : 'upload';

  const taskRow = t => `<li><button class="row" data-act="task" data-id="${t.id}" data-key="task-${t.id}">
      <span class="tile">${icon(kindIcon(t))}</span>
      <span class="body"><span class="title">${esc(t.title)}</span><span class="sub">${esc(entityName(t.entity))} · ${esc(t.context)}</span></span>
      <span class="end">${statusPill(t.status)}</span>${icon('chevron', 'chev')}</button></li>`;
  const entityRow = e => {
    const open = model.tasks.filter(t => t.year === ui.year && t.entity === e.id && (t.status === 'required' || t.status === 'needs_changes')).length;
    const sub = e.type === 'Individual' ? 'Individual · Personal return' : `${e.type} · ${e.state} · ${e.properties.length} ${e.properties.length === 1 ? 'property' : 'properties'}`;
    return `<li><button class="row" data-act="entity" data-id="${e.id}" data-key="entity-${e.id}"><span class="tile">${icon(e.type === 'Individual' ? 'individual' : 'entities')}</span>
      <span class="body"><span class="title">${esc(e.name)}</span><span class="sub">${esc(sub)}</span></span>
      <span class="end">${open ? `<span class="meta-tag"><span class="mono">${open}</span> open ${open === 1 ? 'task' : 'tasks'}</span>` : `<span class="meta-tag">Nothing open</span>`}</span>${icon('chevron', 'chev')}</button></li>`;
  };
  const docRow = (d, showYear) => `<li><button class="row" data-act="doc" data-id="${d.id}" data-key="doc-${d.id}"><span class="tile">${icon('file')}</span>
      <span class="body"><span class="title">${esc(d.title)}</span><span class="sub">${esc(d.context)} · ${esc(d.date)}${showYear ? ` · Tax year <span class="mono">${d.year}</span>` : ''}${d.engagementYear && d.engagementYear!==d.year ? ` · ${d.engagementYear} engagement` : ''}</span></span>
      <span class="end">${statusPill(d.status)}</span>${icon('chevron', 'chev')}</button></li>`;
  const reportRow = r => `<li><button class="row" data-act="report" data-id="${r.id}" data-key="report-${r.id}"><span class="tile">${icon('reports')}</span>
      <span class="body"><span class="title">${esc(r.title)}</span><span class="sub">${esc(r.context)}</span></span>
      <span class="end"><span class="status sample">Illustrative sample</span></span>${icon('chevron', 'chev')}</button></li>`;

  /* ---------- Home ---------- */
  /* Home IS the tax journey. One surface, one next action. */
  const ACTION = t => t.status === 'needs_changes' ? 'Upload a replacement' : t.kind === 'confirm' ? 'Review details' : t.kind === 'letter' ? 'Read the letter' : 'Upload files';
  function home() {
    const y=yearInfo();
    const head=`<div class="page-head journey-page-head"><div><p class="journey-greeting">Welcome back, ${esc(D.client.firstName)}.</p><h1>Your tax journey.</h1></div></div>`;
    if(!y.available)return head+`<section class="journey journey-page unavailable"><div class="empty"><strong>${ui.year} isn’t in your portal</strong>Records from before you joined Tax Master aren’t available here.<div class="panel-foot"><button class="btn secondary" data-act="support">Contact team</button><button class="btn ghost" data-nav="profile" data-focus="pref-year">Change tax year</button></div></div></section>`;
    const cur=y.stage, stage=D.stages[cur], open=openTasks(), t=open[0], sub=count('submitted');
    const action=t?`<div class="journey-action"><div class="ja-kicker"><span class="eyebrow">Your next action</span><button class="link-btn" data-nav="tasks" data-tab="open">${open.length} open ${open.length===1?'task':'tasks'} ${icon('arrow','sm')}</button></div><div class="ja-content"><div class="ja-copy">${statusPill(t.status)}<h3>${esc(t.title)}</h3><p class="ja-context">${esc(entityName(t.entity))} · ${esc(t.context)}</p><p>${esc(t.status==='needs_changes'?t.feedback:t.reason)}</p></div><button class="btn primary" data-act="task" data-id="${t.id}" data-key="next-action">${icon(t.kind==='upload'?'upload':'arrow','sm')}${ACTION(t)}</button></div></div>`:`<div class="journey-action clear-action"><div class="ja-kicker"><span class="eyebrow">Your next action</span>${link('View tasks','tasks')}</div><h3>Nothing needs you right now.</h3><p>${sub?`Your team is reviewing ${sub} ${sub===1?'item':'items'} you sent. You’ll see an update after review.`:'You’re all caught up for this tax year. New requests will appear here.'}</p></div>`;
    return head+`<section class="journey journey-page" aria-labelledby="journey-title"><div class="j-head"><div class="eyebrow">Your tax season · <span class="mono">${ui.year}</span></div><h2 id="journey-title">${esc(stage.current)}</h2><p class="explain">${esc(stage.explain)}</p><img class="j-masty" src="assets/masty/masty-03-greeting-peek-768.webp" width="768" height="702" alt="" aria-hidden="true"></div><ol class="journey-timeline" aria-label="Tax journey stages">${D.stages.map((st,i)=>{const state=i<cur?'done':i===cur?'current':'upcoming';return `<li class="timeline-stage ${state}" ${state==='current'?'aria-current="step"':''}><span class="journey-step" aria-hidden="true">${state==='done'?icon('check','sm'):i+1}</span><div class="timeline-body"><div class="timeline-label"><h3>${esc(st.label)}</h3><span class="timeline-status">${state==='current'?'Current step':state==='done'?'Completed':'Upcoming'}</span></div><p class="timeline-detail">${esc(st.detail)}</p>${state==='current'?action:''}</div></li>`;}).join('')}</ol><div class="journey-end"><span>${icon('info','sm')} Your tax team confirms each stage.</span><button class="link-btn" data-act="support">Contact your team ${icon('arrow','sm')}</button></div></section>`;
  }

  /* ---------- Shared filter toolbar (one pattern for every page that needs filtering) ---------- */
  const docYear = () => ui.docYear || ui.year;
  const entLabel = () => ui.docEntity === 'all' ? 'All entities' : entityName(ui.docEntity);
  function entOptions() {
    const q = ui.entQ.trim().toLowerCase(); const list = ents();
    const opts = []; let html = '';
    const opt = (id, label, sub) => { opts.push(id); const sel = ui.docEntity === id; return `<li role="option" id="eo-${id}" data-ent="${id}" aria-selected="${sel}" class="ent-opt${opts.length - 1 === ui.entActive ? ' active' : ''}"><span class="eo-name">${esc(label)}</span>${sub ? `<span class="eo-sub">${esc(sub)}</span>` : ''}${sel ? icon('check', 'sm') : ''}</li>`; };
    if (!q) html += opt('all', 'All entities', `${list.length} total`);
    ENT_GROUPS.forEach(([g, subs]) => {
      let gh = '';
      subs.forEach(([label, types]) => {
        const m = list.filter(e => types.includes(e.type) && (!q || e.name.toLowerCase().includes(q)));
        if (m.length) gh += `<li role="presentation" class="ent-sub">${label}</li>` + m.map(e => opt(e.id, e.name, e.type === 'Individual' ? 'Personal return' : `${e.type} · ${e.state}`)).join('');
      });
      if (gh) html += `<li role="presentation" class="ent-grp">${g}</li>` + gh;
    });
    if (!opts.length) html = `<li role="presentation" class="ent-none">No entities match “${esc(ui.entQ)}”</li>`;
    return { html, opts };
  }
  function entPopover() {
    if (!ui.entOpen) return '';
    const { html, opts } = entOptions();
    return `<div class="ent-scrim" data-act="entClose" aria-hidden="true"></div><div class="ent-pop" role="dialog" aria-label="Choose an entity">
      <div class="ent-pop-head"><strong>Choose an entity</strong><button class="icon-btn" data-act="entClose" aria-label="Close">${icon('close')}</button></div>
      <div class="ent-q-wrap">${icon('search', 'sm')}<input id="ent-q" type="search" role="combobox" aria-expanded="true" aria-controls="ent-list" aria-autocomplete="list" aria-label="Search entities" placeholder="Search entities" autocomplete="off" value="${esc(ui.entQ)}" ${opts[ui.entActive] ? `aria-activedescendant="eo-${opts[ui.entActive]}"` : ''}></div>
      <ul id="ent-list" role="listbox" aria-label="Entities">${html}</ul></div>`;
  }
  function paintEntList() {
    const { html, opts } = entOptions(); const ul = $('#ent-list'), q = $('#ent-q'); if (!ul) return opts;
    ul.innerHTML = html;
    if (opts[ui.entActive]) { q.setAttribute('aria-activedescendant', 'eo-' + opts[ui.entActive]); const a = $('#eo-' + CSS.escape(opts[ui.entActive])); a && a.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
    return opts;
  }
  const filtersActive = () => ui.docSearch.trim() || ui.docEntity !== 'all' || ui.docYear || ui.docSource !== 'all';
  function docToolbar(n) {
    const years = Object.keys(D.years).sort((a,b)=>b-a);
    return `<div class="toolbar" role="search" aria-label="Filter documents">
      <div class="tb-search">${icon('search', 'sm')}<label class="sr-only" for="doc-search">Search documents</label><input id="doc-search" data-key="doc-search" type="search" placeholder="Search documents" value="${esc(ui.docSearch)}" autocomplete="off"></div>
      <div class="tb-ent"><button class="tb-field" id="ent-btn" data-act="entToggle" data-key="ent-btn" aria-haspopup="dialog" aria-expanded="${ui.entOpen}"><span class="tb-k">Entity</span><span class="tb-v">${esc(entLabel())}</span>${icon('chevron', 'sm tb-chev')}</button>${entPopover()}</div>
      <label class="tb-field tb-year"><span class="tb-k">Tax year</span><select id="doc-year" data-key="doc-year"><option value="all" ${docYear() === 'all' ? 'selected' : ''}>All years</option>${years.map(y => `<option value="${y}" ${docYear() === y ? 'selected' : ''}>${y}</option>`).join('')}</select>${icon('chevron', 'sm tb-chev')}</label>
    </div>
    <div class="tb-meta" aria-live="polite"><span><span class="mono">${n}</span> ${n === 1 ? 'document' : 'documents'}${ui.docEntity !== 'all' ? ` · ${esc(entLabel())}` : ''}</span>${filtersActive() ? `<button class="inline-link" data-act="resetFilters">Reset filters</button>` : ''}</div>`;
  }


  /* Full secondary client pages. All workflows remain simulated. */
  const taskAction = t => ['submitted','approved'].includes(t.status) ? 'View' : t.kind==='upload'?'Upload':t.kind==='letter'?'Read':'Review';
  const taskGroups = list => {
    const ids=[...new Set(list.map(t=>t.entity))];
    return ids.map(id=>`<section class="group-block"><div class="group-head"><h2>${esc(entityName(id))}</h2><span class="small muted">${list.filter(t=>t.entity===id).length} ${list.filter(t=>t.entity===id).length===1?'task':'tasks'}</span></div><div class="panel page-panel action-list">${list.filter(t=>t.entity===id).map(t=>`<article class="action-row"><div class="action-copy"><div class="action-meta">${statusPill(t.status)}</div><h3>${esc(t.title)}</h3><p>${esc(t.context)}</p>${t.status==='needs_changes'?`<p class="correction">${esc(t.feedback)}</p>`:''}</div><button class="btn ${t.status==='needs_changes'?'primary':'secondary'} action-button" data-act="task" data-id="${t.id}" data-key="task-${t.id}" aria-label="${taskAction(t)}: ${esc(t.title)}">${taskAction(t)}${icon(t.kind==='upload'&&!['submitted','approved'].includes(t.status)?'upload':'chevron','sm')}</button></article>`).join('')}</div></section>`).join('');
  };
  const empty = (title,desc)=>`<div class="empty"><strong>${title}</strong>${desc}</div>`;
  const tabstrip = (items,act,active)=>`<div class="tabs line-tabs" role="group" aria-label="View">${items.map(([id,label,num])=>`<button class="tab" data-act="${act}" data-tab="${id}" data-key="${act}-${id}" aria-pressed="${active===id}">${label}${num===undefined?'':` <span class="mono">${num}</span>`}</button>`).join('')}</div>`;
  const group = (name,html)=>`<section class="group-block"><div class="group-head"><h2>${name}</h2></div><div class="panel page-panel">${html}</div></section>`;
  const entityLink = e=>`<li><button class="row" data-act="entity" data-id="${e.id}" data-key="entity-${e.id}"><span class="tile">${icon(e.type==='Individual'?'individual':'entities')}</span><span class="body"><span class="title">${esc(e.name)}</span><span class="sub">${e.type==='Individual'?'Personal tax account':`${esc(e.type)} · ${esc(e.state)} · ${e.properties.length} ${e.properties.length===1?'property':'properties'}`}</span></span>${icon('chevron','chev')}</button></li>`;
  function entityDetail(){
    const e=ents().find(x=>x.id===ui.entityId); if(!e){ui.entityId=null;return simplePage();}
    const relevant=yearTasks().filter(t=>t.entity===e.id); const open=relevant.filter(t=>['required','needs_changes'].includes(t.status));
    const tabs=[['overview','Overview'],...(e.type==='Individual'?[]:[['properties','Properties'],['ownership','Ownership']]),['documents','Documents'],['reports','Reports']];
    if(ui.propertyIndex!==null){const property=e.properties[ui.propertyIndex];if(!property){ui.propertyIndex=null;return entityDetail();}const r=D.reports.find(x=>x.id==='r-property'&&x.entity===e.id&&ui.propertyIndex===0&&x.year===ui.year);return `<button class="back-link" data-act="entityBackProperty">${icon('back','sm')}${esc(e.name)}</button><div class="page-head"><div><h1>${esc(property)}</h1><p>Property · ${esc(e.name)}</p></div></div>${group('Property details',`<dl class="detail-kv"><div><dt>Address</dt><dd>${esc(property)}</dd></div><div><dt>Legal entity</dt><dd>${esc(e.name)}</dd></div><div><dt>Tax year view</dt><dd>${ui.year}</dd></div></dl>`)}${group('Related report',r?`<ul class="rows">${reportRow(r)}</ul>`:empty('No property report','Your team will publish it when available.'))}${group('Related requests',open.filter(t=>t.context.includes(property.split(',')[0])).length?`<ul class="rows">${open.filter(t=>t.context.includes(property.split(',')[0])).map(taskRow).join('')}</ul>`:empty('No open property requests','Check the entity’s documents for other files.'))}`;}
    let body='';
    if(ui.entityTab==='properties') body=group('Associated properties',e.properties.length?`<ul class="rows">${e.properties.map((p,i)=>`<li><button class="row" data-act="property" data-index="${i}" data-key="property-${i}"><span class="tile">${icon('property')}</span><span class="body"><span class="title">${esc(p)}</span></span>${icon('chevron','chev')}</button></li>`).join('')}</ul>`:empty('No properties','No properties have been linked in this sample.'));
    else if(ui.entityTab==='ownership'){const t=model.tasks.find(x=>x.entity===e.id&&x.kind==='confirm'&&x.facts);body=group('Ownership details',t?`<dl class="detail-kv">${t.facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="panel-foot"><button class="btn secondary" data-act="task" data-id="${t.id}">${taskAction(t)} ownership</button></div>`:empty('Ownership details not available','Your team will confirm ownership from the underlying records.'));}
    else if(ui.entityTab==='documents'){const list=docs().filter(d=>d.entity===e.id&&d.year===ui.year);body=group('Documents · '+ui.year,list.length?`<ul class="rows">${list.map(d=>docRow(d,true)).join('')}</ul>`:empty('No documents for this year','Files will appear here when available.'))+`<button class="btn secondary" data-nav="documents" data-entity="${e.id}">Open document library ${icon('arrow','sm')}</button>`;}
    else if(ui.entityTab==='reports'){const list=D.reports.filter(r=>r.entity===e.id&&r.year===ui.year);body=group('Financial reports · '+ui.year,list.length?`<ul class="rows">${list.map(reportRow).join('')}</ul>`:empty('No reports for this year','Published reports will appear here.'));}
    else body=`<div class="entity-summary"><div><span class="small muted">${e.type==='Individual'?'Account':'Properties'}</span><strong>${e.type==='Individual'?'Personal':e.properties.length}</strong></div><div><span class="small muted">Action required · ${ui.year}</span><strong>${open.length}</strong></div></div>${group('Details',`<dl class="detail-kv"><div><dt>Legal name</dt><dd>${esc(e.legalName)}</dd></div><div><dt>Type</dt><dd>${esc(e.type)}</dd></div>${e.type==='Individual'?'':`<div><dt>State of formation</dt><dd>${esc(e.state)}</dd></div>`}<div><dt>Preparation stage</dt><dd>Entity-level status not confirmed in preview</dd></div></dl>`)}${group('Action required',open.length?`<ul class="rows">${open.map(taskRow).join('')}</ul>`:empty('Nothing needs you here','New requests will appear here.'))}`;
    return `<button class="back-link" data-act="entityBack">${icon('back','sm')}All entities</button><div class="page-head"><div><h1>${esc(e.name)}</h1><p>${esc(e.type)}${e.type==='Individual'?'':' · '+esc(e.state)}</p></div></div>${tabstrip(tabs,'entityTab',ui.entityTab)}${body}`;
  }
  function simplePage(){
    const p=ui.page; const scoped=['tasks','reports'].includes(p);
    const head=`<div class="page-head"><div><h1>${LABEL[p]}</h1>${scoped?yearNote():''}</div>${p==='documents'?`<button class="btn primary" data-act="generalUpload">${icon('upload','sm')}Upload documents</button>`:''}</div>`;
    if(scoped&&!yearInfo().available)return head+`<div class="panel page-panel">${empty(ui.year+' isn’t in your portal','Records from before you joined Tax Master aren’t available here.')}</div>`;
    if(p==='tasks'){
      const list=ui.taskTab==='open'?openTasks():yearTasks().filter(t=>t.status===ui.taskTab);
      return head+tabstrip([['open','Action required',openTasks().length],['submitted','In review',count('submitted')],['approved','Completed',count('approved')]],'taskTab',ui.taskTab)+(list.length?taskGroups(list):`<div class="panel page-panel">${empty(ui.taskTab==='open'?'You’re all caught up':'Nothing here yet',ui.taskTab==='open'?'New requests from your team will appear here.':'No tasks in this state for the selected year.')}</div>`);
    }
    if(p==='entities'){
      if(ui.entityId)return entityDetail();
      const q=ui.entSearch.trim().toLowerCase();const list=ents().filter(e=>`${e.name} ${e.type} ${e.state}`.toLowerCase().includes(q));const people=list.filter(e=>e.type==='Individual'),companies=list.filter(e=>e.type!=='Individual');
      return head+`<div class="toolbar toolbar-one" role="search"><div class="tb-search">${icon('search','sm')}<label class="sr-only" for="ent-search">Search entities</label><input id="ent-search" data-key="ent-search" type="search" placeholder="Search people or companies" value="${esc(ui.entSearch)}" autocomplete="off"></div></div><div class="tb-meta">${list.length} of ${ents().length} records</div>`+(companies.length?group('Legal entities',`<ul class="rows">${companies.map(entityLink).join('')}</ul>`):'')+(people.length?group('Persons',`<ul class="rows">${people.map(entityLink).join('')}</ul>`):'')+(!list.length?`<div class="panel page-panel">${empty('No matches','Try another name.')}</div>`:'');
    }
    if(p==='documents'){
      const q=ui.docSearch.trim().toLowerCase(),y=docYear();const list=docs().filter(d=>(y==='all'||d.year===y)&&(ui.docEntity==='all'||d.entity===ui.docEntity)&&(ui.docSource==='all'||d.source===ui.docSource)&&(!q||`${d.title} ${d.context} ${d.category} ${entityName(d.entity)}`.toLowerCase().includes(q)));
      return head+tabstrip([['all','All documents'],['client','My uploads'],['team','From Tax Master']],'docSource',ui.docSource)+docToolbar(list.length)+`<div class="panel page-panel document-list">${list.length?`<ul class="rows">${list.map(d=>docRow(d,true)).join('')}</ul>`:empty('No matching documents','Try another search or reset your filters.<div class="panel-foot"><button class="btn secondary" data-act="resetFilters">Reset filters</button></div>')}</div><button class="report-library-link" data-nav="reports">${icon('reports')}<span>Financial report library</span>${icon('arrow','sm')}</button>`;
    }
    if(p==='reports'){
      const rs=D.reports.filter(r=>r.year===ui.year&&entIds().has(r.entity));const portfolio=rs.find(r=>r.id==='r-portfolio');const properties=rs.filter(r=>r.id!=='r-portfolio');
      const cover=r=>`<article class="report-feature ${r.id==='r-portfolio'?'portfolio-feature':''}"><button class="report-art" data-act="report" data-id="${r.id}" aria-label="Open ${esc(r.title)}"><img src="assets/reports/${r.id}.png" alt="${esc(r.title)} cover"></button><div class="report-copy"><span class="eyebrow">${r.year} · Year in Review</span><h2>${r.id==='r-portfolio'?'Your portfolio, understood.':'Your property, understood.'}</h2><p>${esc(r.context)}</p><span class="small muted">${r.pages} pages · Illustrative sample</span><div class="report-actions"><button class="btn primary" data-act="report" data-id="${r.id}">View report ${icon('arrow','sm')}</button><a class="btn secondary" href="${r.file}" download aria-label="Download ${esc(r.title)}">${icon('download','sm')}PDF</a></div></div></article>`;
      return head+(rs.length?`${portfolio?cover(portfolio):''}${properties.length?`<div class="group-head report-heading"><h2>Property reports</h2></div>${properties.map(cover).join('')}`:''}`:`<div class="panel page-panel">${empty('No reports for '+ui.year,'Published reports will appear here.')}</div>`)+group('Accounting statements',empty('Not published separately','The sample Year in Review PDFs contain supporting accounting statements.'))+group('Tax returns',`<p class="section-copy">Filed tax returns are separate from financial reports. No filed current-year return is available in this preview.</p><div class="panel-foot"><button class="btn secondary" data-nav="documents">Open documents ${icon('arrow','sm')}</button></div>`);
    }
    if(p==='billing')return head+`<div class="billing-summary"><span class="eyebrow">Account balance · Sample</span><h2>Nothing due right now.</h2><p>No outstanding invoice in this fictional account.</p></div>${group('Service package',`<div class="setting"><div><strong>${esc(D.billing.service)}</strong><p>Package and fee details not provided for this sample.</p></div><span class="small muted">Sample engagement</span></div>`)}${group('Invoice history',`<div class="setting"><div><strong>Invoice <span class="mono">${D.billing.lastInvoice}</span></strong><p>Personal tax services · sample</p></div><button class="btn secondary" data-act="invoice">View invoice</button></div>`)}${group('Payment methods',`<div class="setting"><div><strong>No payment method connected</strong><p>Payment setup is not available in this UI preview.</p></div>${icon('lock')}</div>`)}`;
    if(p==='profile'){
      const years=Object.keys(D.years).sort((a,b)=>b-a);
      return head+`<div class="settings-stack"><section aria-label="Personal information"><div class="profile-identity"><span class="avatar">${D.client.initials}</span><div><h2>${esc(D.client.fullName)}</h2><p class="muted">${esc(D.client.account)}</p></div></div><h2 class="settings-h">Personal information</h2><div class="panel page-panel settings"><div class="setting"><div><strong>Full name</strong><p>${esc(D.client.fullName)}</p></div><button class="btn secondary" data-act="profileDetails">View details</button></div></div></section><section><h2 class="settings-h">Preferences</h2><div class="panel page-panel settings"><div class="setting"><div><label for="pref-year"><strong>Tax year view</strong></label><p>Default tax year across your portal.</p></div><span class="select-wrap"><select id="pref-year" data-key="pref-year">${years.map(y=>`<option value="${y}" ${ui.year===y?'selected':''}>${y}${D.years[y].available?'':' (not in portal)'}</option>`).join('')}</select>${icon('chevron')}</span></div><div class="setting"><div><strong id="ap-label">Appearance</strong><p>Choose your preferred theme.</p></div><div class="seg" role="group" aria-labelledby="ap-label">${['light','dark','system'].map(t=>`<button data-act="setTheme" data-theme="${t}" data-key="theme-${t}" aria-pressed="${ui.themePreference===t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div></div></div></section><section><h2 class="settings-h">Billing</h2><div class="panel page-panel settings"><div class="setting"><div><strong>Invoices & payments</strong><p>Service and billing history.</p></div><button class="btn secondary" data-nav="billing">Open billing</button></div></div></section><section><h2 class="settings-h">Security & support</h2><div class="panel page-panel settings"><div class="setting"><div><strong>Account security</strong><p>Sign-in and two-step verification are not connected.</p></div>${icon('lock')}</div><div class="setting"><div><strong>Contact your tax team</strong><p>Get help with documents or requests.</p></div><button class="btn secondary" data-act="support">Contact team</button></div></div></section></div>`;
    }
    return head;
  }

  /* ---------- Render ---------- */
  function render() {
    root.dataset.theme = ui.theme; root.dataset.type = ui.type;
    const focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    $('#app').innerHTML = `${sidebar()}<div class="shell">${topbar()}<main class="main" id="main" tabindex="-1" data-page="${ui.page}">${ui.page === 'home' ? home() : simplePage()}</main></div>${mobileNav()}`;
    document.title = `${LABEL[ui.page]} · Tax Master client portal (design preview)`;
    if (focusKey) { const el = document.querySelector(`[data-key="${focusKey}"]`); if (el) el.focus({ preventScroll: true }); }
  }

  function navigate(page, opts = {}) {
    if (!PAGES.includes(page)) page = 'home';
    closeSheet(true);
    ui.page = page;
    if (page !== 'entities' || !opts.detail) {ui.entityId=null;ui.entityTab='overview';ui.propertyIndex=null;}
    if (opts.detail) {ui.entityId=opts.detail;ui.entityTab=opts.entityTab||'overview';ui.propertyIndex=opts.propertyIndex??null;}
    if (opts.tab) ui.taskTab = opts.tab;
    if (opts.entity) { ui.docEntity = opts.entity; ui.docYear = null; ui.docSearch = ''; ui.docSource='all'; }
    ui.entOpen = false;
    const route='#'+page+(ui.entityId?'/'+ui.entityId+'/'+ui.entityTab+(ui.propertyIndex!==null?'/'+ui.propertyIndex:''):'');
    if (!opts.fromHistory && location.hash !== route) history.pushState({ page }, '', route);
    render();
    window.scrollTo(0, opts.restore ? ui.entityScroll : 0);
    const f = opts.focus && document.getElementById(opts.focus); (f || $('#main')).focus({ preventScroll: true });
  }

  /* ---------- Overlay (drawer on desktop, bottom sheet on mobile) ---------- */
  const dlg = $('#sheet');
  let opener = null; let sheetFn = null;
  function openSheet(fn, from) {
    sheetFn = fn; if (from) opener = from;
    paintSheet();
    if (!dlg.open) dlg.showModal();
    const first = dlg.querySelector('[data-autofocus]') || dlg.querySelector('.sheet-head button');
    if (first) first.focus();
  }
  function paintSheet() {
    const s = sheetFn();
    dlg.setAttribute('aria-labelledby', 'sheet-title');
    dlg.innerHTML = `<div class="sheet"><span class="handle" aria-hidden="true"></span>
      <div class="sheet-head"><div><div class="eyebrow">${s.eyebrow || 'Client portal'}</div><h2 id="sheet-title">${s.title}</h2></div><button class="icon-btn" data-act="close" aria-label="Close">${icon('close')}</button></div>
      <div class="sheet-body">${s.body}</div>${s.foot ? `<div class="sheet-foot">${s.foot}</div>` : ''}</div>`;
  }
  function closeSheet(silent) { if (dlg.open) { dlg.close(); } if (silent) opener = null; }
  dlg.addEventListener('close', () => { sheetFn = null; flow = {}; if (opener && opener.isConnected) opener.focus(); else if (opener && opener.dataset) { const el = (opener.dataset.key && document.querySelector(`[data-key="${opener.dataset.key}"]`)) || document.querySelector('.tasks-panel .row, .tasks-panel .link-btn') || $('#main'); if (el) el.focus(); } opener = null; });
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });

  let toastT;
  function toast(msg, kind = 'info') {
    const t = $('#toast'); t.innerHTML = `${icon(kind === 'ok' ? 'check' : 'info')}<span>${msg}</span>`; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200);
  }
  const SIM = `<div class="note">${icon('info')}<span>Design preview. Nothing is uploaded, sent, signed or stored. Actions here only change this page.</span></div>`;

  /* Task flow state lives only while the sheet is open. */
  let flow = {};
  function taskSheet(id) {
    const t = model.tasks.find(x => x.id === id);
    const kv = `<dl class="kv"><div><dt>Status</dt><dd>${statusPill(t.status)}</dd></div><div><dt>Entity</dt><dd>${esc(entityName(t.entity))}</dd></div><div><dt>Tax year</dt><dd class="mono">${t.year}</dd></div>${t.submittedOn ? `<div><dt>Submitted</dt><dd>${t.submittedOn}</dd></div>` : ''}${t.approvedOn ? `<div><dt>Completed</dt><dd>${t.approvedOn}</dd></div>` : ''}</dl>`;
    const why = `<p class="lead">${esc(t.reason)}</p>`;
    let body = '', foot = '';

    if (t.status === 'approved') {
      body = `${why}<div class="note ok">${icon('check')}<span>Your team reviewed and accepted this on ${t.approvedOn}.</span></div>${kv}${t.files.length ? `<div><div class="block-title">Submitted</div><p style="margin-top:6px">${t.files.map(esc).join('<br>')}</p></div>` : ''}`;
      foot = `<button class="btn secondary" data-act="close" data-autofocus>Close</button>`;
    } else if (t.status === 'submitted') {
      body = `${why}<div class="note review">${icon('clock')}<span>Sent ${t.submittedOn}. Your team hasn’t reviewed it yet. Submitting isn’t approval.</span></div>${kv}${t.files.length ? `<div><div class="block-title">What you sent</div><p style="margin-top:6px">${t.files.map(esc).join('<br>')}</p></div>` : (t.note ? `<div><div class="block-title">Your note</div><p style="margin-top:6px">${esc(t.note)}</p></div>` : '')}${SIM}`;
      foot = `<button class="btn secondary" data-act="close" data-autofocus>Close</button>${t.kind === 'upload' ? `<button class="btn ghost" data-act="withdraw" data-id="${t.id}">Replace what I sent</button>` : ''}`;
    } else if (flow.stage === 'uploading') {
      body = `<p class="lead">Sending ${flow.picked.length} ${flow.picked.length === 1 ? 'file' : 'files'}…</p><div class="progress" role="progressbar" aria-label="Simulated upload" aria-valuemin="0" aria-valuemax="100"><span id="prog"></span></div><p class="small muted">Simulated. Nothing leaves this page.</p>`;
    } else if (flow.stage === 'error') {
      body = `<div class="note warn" role="alert">${icon('alert')}<span><strong>The upload didn’t finish.</strong> Nothing was sent. Your files are still selected, so you can try again.</span></div><p class="small muted">This error was simulated from the preview controls.</p>`;
      foot = `<button class="btn primary" data-act="sendUpload" data-id="${t.id}" data-autofocus>${icon('redo', 'sm')}Try again</button><button class="btn secondary" data-act="close">Cancel</button>`;
    } else if (t.kind === 'upload') {
      const files = D.sampleFiles[t.id] || D.sampleFiles.default; flow.picked = flow.picked || [];
      body = `${why}${t.status === 'needs_changes' ? `<div class="note warn">${icon('redo')}<span><strong>Your team asked for changes.</strong> ${esc(t.feedback)}</span></div>` : ''}
        <div><div class="block-title">What to do</div><p style="margin-top:6px">${esc(t.action)}</p></div>
        <fieldset class="picker"><legend>Simulated file picker · sample files only</legend>${files.map((f, i) => `<label class="pick"><input type="checkbox" data-act="pick" data-i="${i}" ${flow.picked.includes(i) ? 'checked' : ''} ${i === 0 ? 'data-autofocus' : ''}>${icon('file')}<span class="name">${esc(f.name)}</span><span class="mono small muted">${f.size}</span></label>`).join('')}</fieldset>
        ${kv}${SIM}`;
      foot = `<button class="btn primary" data-act="sendUpload" data-id="${t.id}" ${flow.picked.length ? '' : 'disabled'}>${icon('upload', 'sm')}Send ${flow.picked.length > 1 ? flow.picked.length + ' files' : 'for review'}</button><button class="btn secondary" data-act="close">Cancel</button>`;
    } else if (t.kind === 'confirm') {
      body = `${why}<div><div class="block-title">On file for ${esc(entityName(t.entity))}</div><dl class="kv" style="margin-top:8px">${t.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
        ${flow.changing ? `<div><label class="block-title" for="change-note">What changed?</label><textarea class="textarea" id="change-note" style="margin-top:8px" data-autofocus placeholder="For example: a member joined in March.">${esc(flow.note || '')}</textarea></div>` : ''}${SIM}`;
      foot = flow.changing
        ? `<button class="btn primary" data-act="sendChange" data-id="${t.id}">Send to your team</button><button class="btn secondary" data-act="cancelChange">Back</button>`
        : `<button class="btn primary" data-act="confirmFacts" data-id="${t.id}" data-autofocus>${icon('check', 'sm')}These details are correct</button><button class="btn secondary" data-act="startChange">Something changed</button>`;
    } else if (t.kind === 'letter') {
      body = `${why}<div class="letter" tabindex="0" role="region" aria-label="Engagement letter, sample text"><p><strong>Sample engagement letter · ${t.year}</strong></p><p>This sample shows where the engagement letter will appear. It is placeholder text, not a contract, and it doesn’t describe real services, fees or terms.</p><p>The real letter will explain what your tax team prepares, what you provide, and how you both work together during the season.</p><p>Signing will happen through an approved e-signature service once it is connected. Nothing on this page creates a signature.</p></div>
        <label class="check"><input type="checkbox" data-act="ack" ${flow.ack ? 'checked' : ''} data-autofocus><span>I’ve read the engagement letter.<span class="small muted" style="display:block">This only records that you read it. It isn’t a signature.</span></span></label>${SIM}`;
      foot = `<button class="btn primary" data-act="markRead" data-id="${t.id}" ${flow.ack ? '' : 'disabled'}>Mark as reviewed</button><button class="btn secondary" data-act="close">Cancel</button>`;
    }
    return { eyebrow: `Task · ${t.status === 'needs_changes' ? 'Needs changes' : STATUS[t.status].label}`, title: esc(t.title), body, foot };
  }

  function submitTask(t, files, note) {
    t.status = 'submitted'; t.submittedOn = 'Dec 11'; if (files) {t.files = files; model.documents.filter(d=>d.taskId===t.id&&d.status==='needs_changes').forEach(d=>{d.status='superseded';}); files.forEach((name,i)=>{model.documents.push({id:'sim-'+Date.now()+'-'+i,year:t.id==='t-prior'?'2025':t.year,engagementYear:t.year,entity:t.entity,title:name,context:entityName(t.entity),date:'Dec 11',category:'Task submission',status:'in_review',source:'client',taskId:t.id,size:'Sample PDF',file:'assets/samples/generic.pdf',preview:'assets/samples/generic.png'});});} if (note) t.note = note;
    closeSheet(); render();
    const row = document.querySelector('[data-key="task-' + t.id + '"]');
    toast(`Marked as sent for review in this preview. Your team reviews it next. The tax journey stays at “${D.stages[D.years[t.year].stage].label}”.`, 'ok');
    if (row) row.classList.add('pulse');
  }

  function journeySheet() {
    const cur = yearInfo().stage; const open = openTasks().length;
    return { eyebrow: `Tax journey · ${ui.year}`, title: D.stages[cur].current,
      body: `<ol class="stage-list">${D.stages.map((s, i) => { const st = i < cur ? 'done' : i === cur ? 'current' : 'upcoming';
        return `<li class="${st}" ${st === 'current' ? 'aria-current="step"' : ''}><span class="step" aria-hidden="true">${st === 'done' ? icon('check', 'sm') : i + 1}</span><strong>${s.label} ${st === 'done' ? '<span class="status approved">' + icon('check') + 'Done</span>' : st === 'current' ? '<span class="status submitted">' + icon('dot') + 'Current step</span>' : '<span class="status plain">Upcoming</span>'}</strong><p>${s.detail}</p></li>`; }).join('')}</ol>
        ${cur === 0 ? `<div class="note ${open ? '' : 'ok'}">${icon(open ? 'info' : 'check')}<span>${open ? `<strong>${open} ${open === 1 ? 'task is' : 'tasks are'} waiting on you.</strong> This stage moves forward after your team has reviewed what it needs, not when a file is sent.` : 'Nothing is waiting on you. Your team moves to the next stage after reviewing what you sent.'}</span></div>` : ''}
        <div class="note">${icon('info')}<span>Stages are illustrative while the workflow is confirmed. Your team will confirm timing with you; no dates are promised here.</span></div>`,
      foot: open ? `<button class="btn primary" data-nav="tasks" data-tab="open" data-autofocus>See open tasks</button><button class="btn secondary" data-act="close">Close</button>` : `<button class="btn secondary" data-act="close" data-autofocus>Close</button>` };
  }


  function docSheet(id) {
    const d=docs().find(x=>x.id===id); if(!d)return {title:'Document unavailable',body:SIM,foot:'<button class="btn secondary" data-act="close">Close</button>'};
    return {eyebrow:d.category+' · Sample',title:esc(d.title),body:`${d.preview?`<div class="pdf-preview"><img src="${d.preview}" alt="Fictional sample document preview"></div>`:''}<dl class="kv"><div><dt>Status</dt><dd>${statusPill(d.status)}</dd></div><div><dt>Related to</dt><dd>${esc(entityName(d.entity))}</dd></div>${d.property?`<div><dt>Property</dt><dd>${esc(d.property)}</dd></div>`:''}<div><dt>Document tax year</dt><dd>${d.year}</dd></div>${d.engagementYear!==d.year?`<div><dt>Engagement year</dt><dd>${d.engagementYear}</dd></div>`:''}<div><dt>Added</dt><dd>${esc(d.date)}</dd></div><div><dt>Source</dt><dd>${d.source==='team'?'Tax Master':'My uploads'}</dd></div></dl>${d.taskId?`<button class="btn secondary" data-act="task" data-id="${d.taskId}">View related task ${icon('arrow','sm')}</button>`:''}<div class="note">${icon('info')}<span>Fictional preview fixture only. This is not an actual statement, return or client document.</span></div>`,foot:`${d.file?`<a class="btn primary" href="${d.file}" target="_blank" rel="noopener" data-autofocus>${icon('external','sm')}Open PDF</a><a class="btn secondary" href="${d.file}" download>${icon('download','sm')}Download PDF</a>`:''}<button class="btn ghost" data-act="close">Close</button>`};
  }
  function reportSheet(id){const r=D.reports.find(x=>x.id===id);return {eyebrow:'Financial report · Illustrative sample',title:esc(r.title),body:`<div class="pdf-preview"><img src="assets/reports/${r.id}.png" alt="${esc(r.title)} cover"></div><dl class="kv"><div><dt>Covers</dt><dd>${esc(r.context)}</dd></div><div><dt>Period</dt><dd>January 1 – December 31, ${r.year}</dd></div><div><dt>Pages</dt><dd>${r.pages}</dd></div></dl><div class="note">${icon('info')}<span>Full-year fictional sample, not an actual client financial statement or filed return.</span></div>`,foot:`<a class="btn primary" href="${r.file}" target="_blank" rel="noopener" data-autofocus>${icon('external','sm')}Open full PDF</a><a class="btn secondary" href="${r.file}" download>${icon('download','sm')}Download PDF</a>`};}
  function generalUploadSheet(){const e=ents().find(x=>x.id===flow.entity)||ents()[0];return {eyebrow:'Documents · Simulation',title:'Upload documents',body:`<p>Select the destination for a fictional sample PDF. No device files will be read or uploaded.</p><div class="upload-form"><label>Person or legal entity<select id="up-entity">${ents().map(x=>`<option value="${x.id}" ${flow.entity===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label><label>Tax year<select id="up-year">${Object.keys(D.years).filter(y=>D.years[y].available).sort((a,b)=>b-a).map(y=>`<option ${flow.year===y?'selected':''}>${y}</option>`).join('')}</select></label><label>Property (optional)<select id="up-property"><option value="">No specific property</option>${e.properties.map(p=>`<option ${flow.property===p?'selected':''}>${esc(p)}</option>`).join('')}</select></label><label>Category<select id="up-category">${['Bank statement','Property document','Company document','Tax form','Other'].map(c=>`<option ${flow.category===c?'selected':''}>${c}</option>`).join('')}</select></label><label>Sample file<select id="up-file">${['Sample document.pdf','November bank statement.pdf','Sample closing statement.pdf'].map(f=>`<option ${flow.file===f?'selected':''}>${f}</option>`).join('')}</select></label></div>${flow.error?`<div class="note warn" role="alert">${icon('alert')}<span>Simulated upload failed. Your selections are retained. Try again.</span></div>`:''}${SIM}`,foot:`<button class="btn primary" data-act="generalSend">${icon('upload','sm')}${flow.error?'Try again':'Send sample for review'}</button><button class="btn secondary" data-act="close">Cancel</button>`};}
  function generalSend(){if(ui.failNext){ui.failNext=false;flow.error=true;paintSheet();return;}const duplicate=model.documents.some(d=>d.entity===flow.entity&&d.year===flow.year&&d.title===flow.file&&d.status!=='withdrawn');if(duplicate){toast('A sample with that name already exists for this entity and year. Choose another sample.');return;}model.documents.push({id:'general-'+Date.now(),year:flow.year,engagementYear:ui.year,entity:flow.entity,property:flow.property,title:flow.file,context:entityName(flow.entity),category:flow.category,status:'in_review',source:'client',date:'Dec 11',size:'Sample PDF',file:'assets/samples/generic.pdf',preview:'assets/samples/generic.png'});ui.docYear=flow.year===ui.year?null:flow.year;ui.docEntity=flow.entity;ui.docSource='client';ui.docSearch='';navigate('documents');toast('Sample added for review. No actual upload occurred.','ok');}
  function invoiceSheet(){return {eyebrow:'Billing · Sample',title:'Invoice '+D.billing.lastInvoice,body:`<dl class="kv"><div><dt>Service</dt><dd>${esc(D.billing.service)}</dd></div><div><dt>Status</dt><dd>${esc(D.billing.lastStatus)} (sample)</dd></div><div><dt>Amount</dt><dd>Not provided</dd></div></dl><div class="note">${icon('info')}<span>No real invoice or payment is connected. Download and payment are unavailable.</span></div>`,foot:'<button class="btn secondary" data-act="close">Close</button>'};}
  function profileDetailsSheet(){return {eyebrow:'Personal information',title:esc(D.client.fullName),body:`<dl class="kv"><div><dt>First name</dt><dd>${esc(D.client.firstName)}</dd></div><div><dt>Full name</dt><dd>${esc(D.client.fullName)}</dd></div><div><dt>Contact details</dt><dd>Not supplied in this sample</dd></div></dl>${SIM}`,foot:'<button class="btn secondary" data-act="close">Close</button>'};}

  function notifSheet() {
    return { eyebrow: 'Updates', title: 'Notifications',
      body: `<div>${D.notifications.map(n => `<button class="notif ${model.read.has(n.id) ? 'read' : ''}" data-act="openNotif" data-id="${n.id}"><span class="dot" aria-hidden="true"></span><span><span>${esc(n.text)}</span><span class="when">${n.when}${model.read.has(n.id) ? '' : ' · <span class="sr-only">unread</span>'}</span></span></button>`).join('')}</div>`,
      foot: unread() ? `<button class="btn secondary" data-act="readAll" data-autofocus>Mark all as read</button>` : `<button class="btn secondary" data-act="close" data-autofocus>Close</button>` };
  }

  function supportSheet() {
    return { eyebrow: 'Support', title: 'Contact your tax team',
      body: `<p class="lead">Your tax team can help with a task, a document or anything about your ${ui.year} season.</p>
        <div class="note">${icon('info')}<span>Secure messaging isn’t connected in this design preview. Nothing typed here would be sent, so there’s no message box yet.</span></div>
        <p class="small muted">In the real portal this is where you’ll reach your assigned team, with any open task linked to your message.</p>`,
      foot: `<button class="btn secondary" data-act="close" data-autofocus>Close</button>` };
  }

  function previewSheet() {
    return { eyebrow: 'Design preview only', title: 'Preview controls',
      body: `<p class="muted">These controls exist only for reviewing the design. Clients would never see them.</p>
        <div><div class="block-title">Scenarios</div>
          <div class="toggle-row"><label for="fail-next">Make the next upload fail</label><input class="switch" type="checkbox" id="fail-next" data-act="failNext" ${ui.failNext ? 'checked' : ''}></div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px"><button class="btn secondary" data-act="teamReview">Simulate your team’s review</button><button class="btn ghost" data-act="reset">Reset sample data</button></div>
          <div style="margin-top:16px"><div class="block-title" id="size-l">Sample portfolio</div><div class="seg" role="group" aria-labelledby="size-l" style="margin-top:8px">${[1, 2, 5, 50].map(n => `<button data-act="size" data-size="${n}" aria-pressed="${ui.size === n}">${n} ${n === 1 ? 'entity' : 'entities'}</button>`).join('')}</div><p class="small muted" style="margin-top:6px">Legal entities, plus the personal return. Extra ones use generated names.</p></div>
          <p class="small muted" style="margin-top:8px">“Simulate your team’s review” accepts everything awaiting review in ${ui.year}. The tax journey still doesn’t move on its own.</p></div>
`,
      foot: `<button class="btn secondary" data-act="close" data-autofocus>Done</button>` };
  }

  /* ---------- Events ---------- */
  function closeEnt(focusBtn) { ui.entOpen = false; ui.entQ = ''; render(); if (focusBtn) $('#ent-btn')?.focus(); }
  function pickEnt(id) { ui.docEntity = id; closeEnt(true); }
  document.addEventListener('click', e => {
    const opt = e.target.closest('[data-ent]'); if (opt) { pickEnt(opt.dataset.ent); return; }
    if (ui.entOpen && !e.target.closest('.ent-pop') && !e.target.closest('#ent-btn')) { closeEnt(false); if (e.target.closest('.ent-scrim')) { $('#ent-btn')?.focus(); return; } }
    const el = e.target.closest('[data-nav],[data-act]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'A') return;
    if (el.dataset.nav) { navigate(el.dataset.nav, { tab: el.dataset.tab, entity: el.dataset.entity, focus: el.dataset.focus }); return; }
    const a = el.dataset.act, id = el.dataset.id;
    const inSheet = !!el.closest('#sheet');
    const from = inSheet ? opener : el;
    switch (a) {
      case 'theme': ui.theme = ui.theme === 'dark' ? 'light' : 'dark'; ui.themePreference=ui.theme; store('tm-portal-appearance',ui.theme); store('tm-portal-theme', ui.theme); render(); $('[data-act="theme"]')?.focus(); break;
      case 'setTheme': ui.themePreference=el.dataset.theme; ui.theme=ui.themePreference==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):ui.themePreference; store('tm-portal-appearance',ui.themePreference); store('tm-portal-theme',ui.theme); render(); $(`[data-act="setTheme"][data-theme="${ui.themePreference}"]`)?.focus(); break;
      case 'type': break;
      case 'close': closeSheet(); break;
      case 'entToggle': if (ui.entOpen) { closeEnt(true); break; } ui.entOpen = true; ui.entQ = ''; { const o = entOptions().opts; ui.entActive = Math.max(0, o.indexOf(ui.docEntity)); } render(); $('#ent-q')?.focus(); paintEntList(); break;
      case 'entClose': closeEnt(true); break;
      case 'resetFilters': ui.docSearch = ''; ui.docEntity = 'all'; ui.docYear = null; ui.docSource='all'; render(); $('#doc-search')?.focus(); break;
      case 'size': ui.size = Number(el.dataset.size); if (!entIds().has(ui.docEntity)) ui.docEntity = 'all'; render(); paintSheet(); dlg.querySelector(`[data-act="size"][data-size="${ui.size}"]`)?.focus(); break;
      case 'task': flow = {}; openSheet(() => taskSheet(id), from); break;
      case 'journey': openSheet(journeySheet, el); break;
      case 'entity': ui.entityScroll=window.scrollY; navigate('entities',{detail:id}); break;
      case 'entityTab': navigate('entities',{detail:ui.entityId,entityTab:el.dataset.tab}); document.querySelector('[data-key="entityTab-'+ui.entityTab+'"]')?.focus({preventScroll:true}); break;
      case 'entityBack': {const old=ui.entityId;navigate('entities',{restore:true});document.querySelector('[data-key="entity-'+old+'"]')?.focus({preventScroll:true});break;}
      case 'property': navigate('entities',{detail:ui.entityId,entityTab:'properties',propertyIndex:Number(el.dataset.index)});break;
      case 'entityBackProperty': {const pi=ui.propertyIndex;navigate('entities',{detail:ui.entityId,entityTab:'properties'});document.querySelector('[data-key="property-'+pi+'"]')?.focus({preventScroll:true});break;}
      case 'docSource': ui.docSource=el.dataset.tab;render();break;
      case 'generalUpload': flow={entity:ui.docEntity==='all'?ents()[0].id:ui.docEntity,year:D.years[docYear()]?.available?docYear():(D.years[ui.year].available?ui.year:'2026'),category:'Bank statement',property:'',file:'Sample document.pdf'};openSheet(generalUploadSheet,el);break;
      case 'generalSend': generalSend();break;
      case 'invoice': openSheet(invoiceSheet,el);break;
      case 'profileDetails': openSheet(profileDetailsSheet,el);break;
      case 'doc': openSheet(() => docSheet(id), el); break;
      case 'report': openSheet(() => reportSheet(id), el); break;
      case 'notifications': openSheet(notifSheet, el); break;
      case 'support': openSheet(supportSheet, inSheet ? opener : el); break;
      case 'preview': openSheet(previewSheet, el); break;
      case 'taskTab': ui.taskTab = el.dataset.tab; render(); break;
      case 'docEntity': ui.docEntity = el.dataset.entity; render(); break;
      case 'readAll': D.notifications.forEach(n => model.read.add(n.id)); render(); paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); break;
      case 'openNotif': { const n = D.notifications.find(x => x.id === id); model.read.add(n.id); render();
        if (n.target.type === 'task') { flow = {}; openSheet(() => taskSheet(n.target.id)); }
        else openSheet(() => reportSheet(n.target.id)); break; }
      case 'sendUpload': { const t = model.tasks.find(x => x.id === id); const files = (D.sampleFiles[t.id] || D.sampleFiles.default);
        const activeFlow=flow; flow.stage = 'uploading'; paintSheet();
        const bar = $('#prog'); requestAnimationFrame(() => { if (bar) bar.style.width = '100%'; });
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => {
          if (!dlg.open || flow!==activeFlow || flow.stage!=='uploading') return;
          if (ui.failNext) { ui.failNext = false; flow.stage = 'error'; paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); return; }
          submitTask(t, flow.picked.map(i => files[i].name));
        }, reduce ? 300 : 950); break; }
      case 'withdraw': { const t = model.tasks.find(x => x.id === id); t.status = 'required'; t.files = []; model.documents.filter(d=>d.taskId===t.id&&d.status==='in_review').forEach(d=>d.status='withdrawn'); flow = {}; render(); paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); toast('Moved back to required in this preview. Pick the files again to resend.'); break; }
      case 'confirmFacts': submitTask(model.tasks.find(x => x.id === id), null, null); break;
      case 'startChange': flow.changing = true; paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); break;
      case 'cancelChange': flow.changing = false; paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); break;
      case 'sendChange': { const note = ($('#change-note') || {}).value || ''; if (!note.trim()) { $('#change-note').setAttribute('aria-invalid', 'true'); $('#change-note').focus(); toast('Add a short note about what changed first.'); return; } submitTask(model.tasks.find(x => x.id === id), null, note.trim()); break; }
      case 'markRead': submitTask(model.tasks.find(x => x.id === id), null, 'Marked the engagement letter as read (not a signature).'); break;
      case 'teamReview': { const subs = yearTasks().filter(t => t.status === 'submitted'); subs.forEach(t => { t.status = 'approved'; t.approvedOn = 'Dec 11'; model.documents.filter(d=>d.taskId===t.id&&d.status==='in_review').forEach(d=>d.status='received'); }); render(); closeSheet(); toast(subs.length ? `Simulated: your team accepted ${subs.length} ${subs.length === 1 ? 'item' : 'items'} for ${ui.year}.` : `Nothing is awaiting review in ${ui.year}.`, subs.length ? 'ok' : 'info'); break; }
      case 'reset': model = fresh(); ui.failNext = false; render(); closeSheet(); toast('Sample data reset.'); break;
    }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id.startsWith('up-')) {const k=el.id.slice(3);flow[k]=el.value;if(k==='entity'){flow.property='';paintSheet();$('#up-entity')?.focus();}return;}
    if (el.id === 'pref-year') { ui.year = el.value; ui.docYear=null; store('tm-portal-year', ui.year); render(); $('#pref-year').focus(); toast(`Tax year view set to ${ui.year}. Pages across your portal now show ${ui.year}.`, 'ok'); }
    if (el.id === 'doc-year') { ui.docYear = el.value === ui.year ? null : el.value; render(); $('#doc-year').focus(); }
    if (el.dataset.act === 'pick') { const i = Number(el.dataset.i); flow.picked = flow.picked || []; flow.picked = el.checked ? [...new Set([...flow.picked, i])] : flow.picked.filter(x => x !== i); paintSheet(); const again = dlg.querySelector(`[data-act="pick"][data-i="${i}"]`); again && again.focus(); }
    if (el.dataset.act === 'ack') { flow.ack = el.checked; paintSheet(); dlg.querySelector('[data-act="ack"]').focus(); }
    if (el.dataset.act === 'failNext') { ui.failNext = el.checked; }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'doc-search') { ui.docSearch = e.target.value; render(); const s = $('#doc-search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    if (e.target.id === 'change-note') flow.note = e.target.value;
    if (e.target.id === 'ent-q') { ui.entQ = e.target.value; ui.entActive = 0; paintEntList(); }
    if (e.target.id === 'ent-search') { ui.entSearch = e.target.value; render(); const s = $('#ent-search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  });
  document.addEventListener('keydown', e => {
    if (!ui.entOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeEnt(true); return; }
    if (e.target.id !== 'ent-q') return;
    const opts = entOptions().opts;
    if (e.key === 'ArrowDown') { e.preventDefault(); ui.entActive = Math.min(opts.length - 1, ui.entActive + 1); paintEntList(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ui.entActive = Math.max(0, ui.entActive - 1); paintEntList(); }
    else if (e.key === 'Home') { e.preventDefault(); ui.entActive = 0; paintEntList(); }
    else if (e.key === 'End') { e.preventDefault(); ui.entActive = opts.length - 1; paintEntList(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (opts[ui.entActive]) pickEnt(opts[ui.entActive]); }
  });
  document.addEventListener('focusout', e => {
    if (!ui.entOpen || !e.target.closest || !e.target.closest('.tb-ent')) return;
    setTimeout(() => { if (ui.entOpen && !document.activeElement.closest('.tb-ent') && document.activeElement !== document.body) closeEnt(false); }, 0);
  });

  function routeFromHash(){const [p,id,tab,prop]=location.hash.replace(/^#\/?/,'').split('/');const page=PAGES.includes(p)?p:'home';return {page,opts:{fromHistory:true,detail:page==='entities'&&id?id:null,entityTab:tab,propertyIndex:prop!==undefined&&/^\d+$/.test(prop)?Number(prop):null}};}
  window.addEventListener('popstate',()=>{const r=routeFromHash();navigate(r.page,r.opts);});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',e=>{if(ui.themePreference==='system'){ui.theme=e.matches?'dark':'light';render();}});
  const initial=routeFromHash();
  if(params.get('year')&&D.years[params.get('year')])ui.year=params.get('year');
  navigate(initial.page,initial.opts);

})();
