/* Tax Master client portal · design preview (Phase 1: shell + Home).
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

  const fresh = () => ({ tasks: D.tasks.map(t => ({ ...t, files: t.files ? [...t.files] : [] })), read: new Set() });
  let model = fresh();
  const ui = {
    page: 'home', year: '2026',
    theme: params.get('theme') || store('tm-portal-theme') || 'light',
    type: params.get('type') === 'funnel' ? 'funnel' : (store('tm-portal-type') || 'rubik'),
    taskTab: 'open', docEntity: 'all', docSearch: '', failNext: false
  };

  const STATUS = {
    required: { label: 'Required', icon: 'dot' },
    needs_changes: { label: 'Needs changes', icon: 'redo' },
    submitted: { label: 'Awaiting review', icon: 'clock' },
    approved: { label: 'Completed', icon: 'check' },
    in_review: { label: 'Under review', icon: 'clock' },
    received: { label: 'Received', icon: 'check' }
  };
  const statusPill = s => `<span class="status ${s}">${icon(STATUS[s].icon)}${STATUS[s].label}</span>`;
  const entityName = id => (D.entities.find(e => e.id === id) || {}).name || '';
  const yearInfo = () => D.years[ui.year];
  const yearTasks = () => model.tasks.filter(t => t.year === ui.year);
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
      <div class="account-card"><span class="avatar" aria-hidden="true">${D.client.initials}</span><div class="who"><strong>${D.client.fullName}</strong><span>${D.client.account}</span></div></div>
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
        <button class="icon-btn" data-act="theme" aria-label="Switch to ${ui.theme === 'dark' ? 'light' : 'dark'} theme" title="Switch to ${ui.theme === 'dark' ? 'light' : 'dark'} theme">${icon(ui.theme === 'dark' ? 'sun' : 'moon')}</button>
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
  const docRow = d => `<li><button class="row" data-act="doc" data-id="${d.id}" data-key="doc-${d.id}"><span class="tile">${icon('file')}</span>
      <span class="body"><span class="title">${esc(d.title)}</span><span class="sub">${esc(d.context)} · ${esc(d.date)}</span></span>
      <span class="end">${statusPill(d.status)}</span>${icon('chevron', 'chev')}</button></li>`;
  const reportRow = r => `<li><button class="row" data-act="report" data-id="${r.id}" data-key="report-${r.id}"><span class="tile">${icon('reports')}</span>
      <span class="body"><span class="title">${esc(r.title)}</span><span class="sub">${esc(r.context)}</span></span>
      <span class="end"><span class="status sample">Illustrative sample</span></span>${icon('chevron', 'chev')}</button></li>`;

  /* ---------- Home ---------- */
  function journeyCard() {
    const y = yearInfo(); const cur = y.stage; const s = D.stages[cur];
    return `<section class="journey" aria-labelledby="journey-title">
      <div class="j-head">
        <div class="eyebrow">Your tax season · <span class="mono">${ui.year}</span></div>
        <h2 id="journey-title">${s.current}</h2>
        <p class="explain">${s.explain}</p>
        <img class="j-masty" src="assets/masty/masty-03-greeting-peek-384.webp" srcset="assets/masty/masty-03-greeting-peek-384.webp 384w, assets/masty/masty-03-greeting-peek-768.webp 768w" sizes="150px" width="384" height="351" alt="" aria-hidden="true">
      </div>
      <ol class="stages" aria-label="Tax journey stages">${D.stages.map((st, i) => {
        const state = i < cur ? 'done' : i === cur ? 'current' : 'upcoming';
        return `<li class="stage ${state}" ${state === 'current' ? 'aria-current="step"' : ''}><span class="step" aria-hidden="true">${state === 'done' ? icon('check') : i + 1}</span><span>${st.label}</span><span class="sr-only">, ${state === 'done' ? 'complete' : state === 'current' ? 'current step' : 'upcoming'}</span>${state === 'current' ? '<span class="tag" aria-hidden="true">Current step</span>' : state === 'done' ? '<span class="tag" aria-hidden="true">Done</span>' : ''}</li>`;
      }).join('')}</ol>
      <button class="j-link" data-act="journey" data-key="journey">View tax journey ${icon('arrow')}</button>
    </section>`;
  }

  function tasksPanel() {
    const open = openTasks(); const sub = count('submitted'); const done = count('approved');
    const summary = `<span class="summary">${sub ? `<button data-nav="tasks" data-tab="submitted"><span class="mono">${sub}</span> awaiting review</button>` : ''}${done ? `<button data-nav="tasks" data-tab="approved"><span class="mono">${done}</span> completed</button>` : ''}</span>`;
    if (!open.length) {
      return `<section class="panel tasks-panel" aria-labelledby="attn-title">
        <div class="attn"><span class="attn-icon clear">${icon('check')}</span><div><h2 id="attn-title">Nothing needs you right now</h2><p>${sub ? 'Your team is reviewing what you sent. We’ll let you know if anything else is needed.' : 'You’re all caught up for this tax year.'}</p></div></div>
        <div class="clear-state"><img src="assets/masty/masty-05-thumbs-up-384.webp" srcset="assets/masty/masty-05-thumbs-up-384.webp 384w, assets/masty/masty-05-thumbs-up-768.webp 768w" sizes="96px" width="384" height="351" alt="" aria-hidden="true"><div><strong>${sub ? 'Submitted, awaiting review' : 'All clear'}</strong><p>${sub ? 'Submitting isn’t the same as approval. You’ll see a status change once your team has looked.' : 'New requests from your team will appear here.'}</p></div></div>
        <div class="panel-foot">${summary}${link('View all tasks', 'tasks')}</div></section>`;
    }
    const n = open.length;
    return `<section class="panel tasks-panel" aria-labelledby="attn-title">
      <div class="attn"><span class="attn-icon">${icon('alert')}</span><div><h2 id="attn-title"><span class="num">${n}</span> ${n === 1 ? 'task needs' : 'tasks need'} your attention</h2><p>Complete these to keep your ${ui.year} tax preparation moving.</p></div></div>
      <ul class="rows">${open.map(taskRow).join('')}</ul>
      <div class="panel-foot">${summary}${link('View all tasks', 'tasks')}</div></section>`;
  }

  function home() {
    const head = `<div class="page-head"><div><h1>Welcome back, <span class="accent">${D.client.firstName}.</span></h1><p>Here’s where things stand with your US taxes.</p></div>${yearPicker()}</div>`;
    if (!yearInfo().available) {
      return `${head}<section class="panel" style="padding:8px 24px"><div class="empty" style="padding:44px 8px"><strong>${ui.year} isn’t in your portal</strong>Records from before you joined Tax Master aren’t available here. Your team can help if you need something from ${ui.year}.<div style="margin-top:16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn secondary" data-act="support">${icon('support', 'sm')}Contact team</button><button class="btn ghost" data-act="year" data-year="2026">Go to 2026</button></div></div></section>`;
    }
    const ents = D.entities;
    const docs = D.documents.filter(d => d.year === ui.year).slice(0, 3);
    const reps = D.reports.filter(r => r.year === ui.year);
    return `${head}
      <div class="home-grid">${tasksPanel()}${journeyCard()}</div>
      <div class="below-grid">
        <section aria-labelledby="h-ent"><div class="section-head"><h2 id="h-ent">Your legal entities</h2>${link('View all', 'entities', 'aria-label="View all entities"')}</div>
          <div class="panel record-panel"><ul class="rows">${ents.map(entityRow).join('')}</ul></div></section>
        <section aria-labelledby="h-doc"><div class="section-head"><h2 id="h-doc">Recent documents</h2>${link('View all', 'documents', 'aria-label="View all documents"')}</div>
          <div class="panel record-panel">${docs.length ? `<ul class="rows">${docs.map(docRow).join('')}</ul>` : `<div class="empty"><strong>No documents for ${ui.year} yet</strong>Files you share and files from your team will appear here.</div>`}</div></section>
        <section aria-labelledby="h-rep"><div class="section-head"><h2 id="h-rep">Financial reports</h2>${link('View all', 'reports', 'aria-label="View all reports"')}</div>
          <div class="panel record-panel">${reps.length ? `<ul class="rows">${reps.map(reportRow).join('')}</ul>` : `<div class="empty"><strong>No reports for ${ui.year} yet</strong>Reports appear here once your team has prepared them.</div>`}</div></section>
        <section aria-labelledby="h-bill"><div class="section-head"><h2 id="h-bill">Billing</h2>${link('Open billing', 'billing')}</div>
          <div class="panel record-panel"><ul class="rows"><li><button class="row" data-nav="billing"><span class="tile">${icon('billing')}</span><span class="body"><span class="title">Nothing due right now</span><span class="sub">${D.billing.service} · last invoice <span class="mono">${D.billing.lastInvoice}</span></span></span><span class="end">${statusPill('approved').replace('Completed', 'Paid')}</span>${icon('chevron', 'chev')}</button></li></ul></div></section>
      </div>
      <div class="team-band"><div class="copy"><span class="tile">${icon('support')}</span><div><strong>Your tax team is here for you.</strong><p>Questions about a task or a document?</p></div></div><button class="btn secondary" data-act="support">${icon('support', 'sm')}Contact team</button></div>`;
  }

  /* ---------- Provisional secondary pages (layouts not yet reviewed) ---------- */
  const provisional = `<div class="provisional" role="note">${icon('info', 'sm')}<span>Provisional layout. Home is under review first; this page will be designed after Home is approved.</span></div>`;
  function simplePage() {
    const p = ui.page; let body = '';
    const head = `<div class="page-head"><div><h1>${LABEL[p]}</h1></div>${['tasks', 'documents', 'reports'].includes(p) ? yearPicker() : ''}</div>${provisional}`;
    if (!yearInfo().available && ['tasks', 'documents', 'reports'].includes(p)) return `${head}<div class="panel page-panel"><div class="empty"><strong>${ui.year} isn’t in your portal</strong>Records from before you joined Tax Master aren’t available here.</div></div>`;
    if (p === 'tasks') {
      const tabs = [['open', 'Open'], ['submitted', 'Awaiting review'], ['approved', 'Completed']];
      const list = ui.taskTab === 'open' ? openTasks() : yearTasks().filter(t => t.status === ui.taskTab);
      const n = k => k === 'open' ? openTasks().length : count(k);
      body = `<div class="tabs" role="group" aria-label="Task status">${tabs.map(([k, l]) => `<button class="tab" data-act="taskTab" data-tab="${k}" aria-pressed="${ui.taskTab === k}">${l}<span class="mono">${n(k)}</span></button>`).join('')}</div>
        <div class="panel page-panel">${list.length ? `<ul class="rows">${list.map(taskRow).join('')}</ul>` : `<div class="empty"><strong>Nothing here</strong>No ${tabs.find(t => t[0] === ui.taskTab)[1].toLowerCase()} tasks for ${ui.year}.</div>`}</div>`;
    } else if (p === 'entities') {
      body = `<div class="panel page-panel"><ul class="rows">${D.entities.map(entityRow).join('')}</ul></div>`;
    } else if (p === 'documents') {
      const q = ui.docSearch.trim().toLowerCase();
      const list = D.documents.filter(d => d.year === ui.year && (ui.docEntity === 'all' || d.entity === ui.docEntity) && (!q || `${d.title} ${d.context} ${d.category}`.toLowerCase().includes(q)));
      body = `<div class="tabs" role="group" aria-label="Filter by entity"><button class="tab" data-act="docEntity" data-entity="all" aria-pressed="${ui.docEntity === 'all'}">All</button>${D.entities.map(e => `<button class="tab" data-act="docEntity" data-entity="${e.id}" aria-pressed="${ui.docEntity === e.id}">${esc(e.name)}</button>`).join('')}</div>
        <label class="sr-only" for="doc-search">Search documents</label><input class="search" id="doc-search" data-key="doc-search" type="search" placeholder="Search documents" value="${esc(ui.docSearch)}" autocomplete="off">
        <div class="panel page-panel">${list.length ? `<ul class="rows">${list.map(docRow).join('')}</ul>` : `<div class="empty"><strong>No matching documents</strong>Try another entity or search.</div>`}</div>
        <div class="section-head" style="margin-top:28px;max-width:880px"><h2>Financial reports</h2>${link('Open reports', 'reports')}</div>
        <div class="panel page-panel">${D.reports.filter(r => r.year === ui.year).length ? `<ul class="rows">${D.reports.filter(r => r.year === ui.year).map(reportRow).join('')}</ul>` : `<div class="empty"><strong>No reports for ${ui.year} yet</strong></div>`}</div>`;
    } else if (p === 'reports') {
      const reps = D.reports.filter(r => r.year === ui.year);
      body = `<div class="panel page-panel">${reps.length ? `<ul class="rows">${reps.map(reportRow).join('')}</ul>` : `<div class="empty"><strong>No reports for ${ui.year} yet</strong>Reports appear here once your team has prepared them.</div>`}</div>`;
    } else if (p === 'billing') {
      body = `<div class="panel page-panel settings"><div class="setting"><div><strong>Nothing due right now</strong><p>${D.billing.service}. No live billing is connected in this preview, and no amounts are shown.</p></div></div><div class="setting"><div><strong>Last invoice <span class="mono">${D.billing.lastInvoice}</span></strong><p>Sample record</p></div>${statusPill('approved').replace('Completed', 'Paid')}</div></div>`;
    } else if (p === 'profile') {
      body = `<div class="panel page-panel settings">
        <div class="setting"><div><strong>${D.client.fullName}</strong><p>${D.client.account}</p></div><span class="avatar" aria-hidden="true">${D.client.initials}</span></div>
        <div class="setting"><div><strong id="ap-label">Appearance</strong><p>Light or dark theme for this device.</p></div><div class="seg" role="group" aria-labelledby="ap-label"><button data-act="setTheme" data-theme="light" aria-pressed="${ui.theme === 'light'}">Light</button><button data-act="setTheme" data-theme="dark" aria-pressed="${ui.theme === 'dark'}">Dark</button></div></div>
        <div class="setting"><div><strong>Billing</strong><p>Invoices and payment history.</p></div><button class="btn secondary" data-nav="billing">Open billing</button></div>
        <div class="setting"><div><strong>Security</strong><p>Sign-in and two-step verification aren’t connected in this preview.</p></div>${icon('lock')}</div>
        <div class="setting"><div><strong>Contact your tax team</strong><p>Questions about a task or a document.</p></div><button class="btn secondary" data-act="support">Contact team</button></div></div>`;
    }
    return head + body;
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
    if (opts.tab) ui.taskTab = opts.tab;
    if (opts.entity) ui.docEntity = opts.entity;
    if (!opts.fromHistory && location.hash !== '#/' + page) history.pushState({ page }, '', '#/' + page);
    render();
    window.scrollTo(0, 0);
    $('#main').focus({ preventScroll: true });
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
    t.status = 'submitted'; t.submittedOn = 'Dec 11'; if (files) t.files = files; if (note) t.note = note;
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

  function entitySheet(id) {
    const e = D.entities.find(x => x.id === id);
    const tasks = model.tasks.filter(t => t.year === ui.year && t.entity === id && t.status !== 'approved');
    return { eyebrow: e.type === 'Individual' ? 'Individual' : 'Legal entity', title: esc(e.name),
      body: `<dl class="kv"><div><dt>Display name</dt><dd>${esc(e.name)}</dd></div><div><dt>Legal name</dt><dd>${esc(e.legalName)}</dd></div><div><dt>Type</dt><dd>${e.type}</dd></div>${e.type !== 'Individual' ? `<div><dt>State of formation</dt><dd>${e.state}</dd></div>` : ''}</dl>
        ${e.properties.length ? `<div><div class="block-title">Properties</div><ul class="rows" style="margin-top:4px">${e.properties.map(p => `<li><div class="row" style="min-height:52px;cursor:default"><span class="tile">${icon('property')}</span><span class="body"><span class="title" style="font-weight:500">${esc(p)}</span></span></div></li>`).join('')}</ul></div>` : ''}
        <div><div class="block-title">${ui.year} tasks</div>${tasks.length ? `<ul class="rows" style="margin-top:4px">${tasks.map(taskRow).join('')}</ul>` : `<p class="muted" style="margin-top:6px">Nothing open for ${ui.year}.</p>`}</div>
        <p class="small muted">The full entity page (overview, details, properties, documents, reports) comes after Home approval.</p>`,
      foot: `<button class="btn primary" data-nav="documents" data-entity="${e.id}" data-autofocus>View documents</button><button class="btn secondary" data-act="close">Close</button>` };
  }

  function docSheet(id) {
    const d = D.documents.find(x => x.id === id);
    return { eyebrow: d.category, title: esc(d.title),
      body: `<dl class="kv"><div><dt>Status</dt><dd>${statusPill(d.status)}</dd></div><div><dt>Related to</dt><dd>${esc(d.context)}</dd></div><div><dt>Added</dt><dd>${d.date}</dd></div><div><dt>Tax year</dt><dd class="mono">${d.year}</dd></div><div><dt>Size</dt><dd class="mono">${d.size}</dd></div></dl>
        ${d.status === 'needs_changes' ? `<div class="note warn">${icon('redo')}<span>Your team asked for a complete copy. See the related task.</span></div>` : ''}
        <div class="note">${icon('info')}<span>Sample record only. There’s no file behind this row, so Preview and Download aren’t available in the design preview.</span></div>`,
      foot: `${d.status === 'needs_changes' ? `<button class="btn primary" data-act="task" data-id="t-closing" data-autofocus>Open the related task</button>` : ''}<button class="btn secondary" data-act="close" ${d.status === 'needs_changes' ? '' : 'data-autofocus'}>Close</button>` };
  }

  function reportSheet(id) {
    const r = D.reports.find(x => x.id === id);
    return { eyebrow: 'Financial report · Illustrative sample', title: esc(r.title),
      body: `<dl class="kv"><div><dt>Covers</dt><dd>${esc(r.context)}</dd></div><div><dt>Period</dt><dd>January 1 – December 31, <span class="mono">${r.year}</span></dd></div><div><dt>Pages</dt><dd class="mono">${r.pages}</dd></div></dl>
        <div class="note">${icon('info')}<span>This is an illustrative full-year sample, not a completed filing or an actual client financial statement. Figures in it are fictional.</span></div>`,
      foot: `<a class="btn primary" href="${r.file}" target="_blank" rel="noopener" data-autofocus>${icon('external', 'sm')}Preview PDF</a><a class="btn secondary" href="${r.file}" download>${icon('download', 'sm')}Download</a>` };
  }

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
          <p class="small muted" style="margin-top:8px">“Simulate your team’s review” accepts everything awaiting review in ${ui.year}. The tax journey still doesn’t move on its own.</p></div>
        <div><div class="block-title" id="type-label">Typeface</div>
          <div class="seg" role="group" aria-labelledby="type-label" style="margin-top:8px"><button data-act="type" data-type="rubik" aria-pressed="${ui.type === 'rubik'}">Rubik (live site)</button><button data-act="type" data-type="funnel" aria-pressed="${ui.type === 'funnel'}">Funnel Display + Geist</button></div></div>`,
      foot: `<button class="btn secondary" data-act="close" data-autofocus>Done</button>` };
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-nav],[data-act]');
    if (!el || el.tagName === 'INPUT' || el.tagName === 'A') return;
    if (el.dataset.nav) { navigate(el.dataset.nav, { tab: el.dataset.tab, entity: el.dataset.entity }); return; }
    const a = el.dataset.act, id = el.dataset.id;
    const inSheet = !!el.closest('#sheet');
    const from = inSheet ? opener : el;
    switch (a) {
      case 'theme': ui.theme = ui.theme === 'dark' ? 'light' : 'dark'; store('tm-portal-theme', ui.theme); render(); $('[data-act="theme"]').focus(); break;
      case 'setTheme': ui.theme = el.dataset.theme; store('tm-portal-theme', ui.theme); render(); break;
      case 'type': ui.type = el.dataset.type; store('tm-portal-type', ui.type); root.dataset.type = ui.type; paintSheet(); break;
      case 'close': closeSheet(); break;
      case 'year': ui.year = el.dataset.year; render(); break;
      case 'task': flow = {}; openSheet(() => taskSheet(id), from); break;
      case 'journey': openSheet(journeySheet, el); break;
      case 'entity': openSheet(() => entitySheet(id), el); break;
      case 'doc': openSheet(() => docSheet(id), el); break;
      case 'report': openSheet(() => reportSheet(id), el); break;
      case 'notifications': openSheet(notifSheet, el); break;
      case 'support': openSheet(supportSheet, inSheet ? opener : el); break;
      case 'preview': openSheet(previewSheet, el); break;
      case 'taskTab': ui.taskTab = el.dataset.tab; render(); break;
      case 'docEntity': ui.docEntity = el.dataset.entity; render(); break;
      case 'readAll': D.notifications.forEach(n => model.read.add(n.id)); render(); paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); break;
      case 'openNotif': { const n = D.notifications.find(x => x.id === id); model.read.add(n.id); render();
        if (n.target.type === 'task') { ui.year = model.tasks.find(t => t.id === n.target.id).year; render(); flow = {}; openSheet(() => taskSheet(n.target.id)); }
        else openSheet(() => reportSheet(n.target.id)); break; }
      case 'sendUpload': { const t = model.tasks.find(x => x.id === id); const files = (D.sampleFiles[t.id] || D.sampleFiles.default);
        flow.stage = 'uploading'; paintSheet();
        const bar = $('#prog'); requestAnimationFrame(() => { if (bar) bar.style.width = '100%'; });
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(() => {
          if (!dlg.open) return;
          if (ui.failNext) { ui.failNext = false; flow.stage = 'error'; paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); return; }
          submitTask(t, flow.picked.map(i => files[i].name));
        }, reduce ? 300 : 950); break; }
      case 'withdraw': { const t = model.tasks.find(x => x.id === id); t.status = 'required'; t.files = []; flow = {}; render(); paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); toast('Moved back to required in this preview. Pick the files again to resend.'); break; }
      case 'confirmFacts': submitTask(model.tasks.find(x => x.id === id), null, null); break;
      case 'startChange': flow.changing = true; paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); break;
      case 'cancelChange': flow.changing = false; paintSheet(); dlg.querySelector('[data-autofocus]')?.focus(); break;
      case 'sendChange': { const note = ($('#change-note') || {}).value || ''; if (!note.trim()) { $('#change-note').setAttribute('aria-invalid', 'true'); $('#change-note').focus(); toast('Add a short note about what changed first.'); return; } submitTask(model.tasks.find(x => x.id === id), null, note.trim()); break; }
      case 'markRead': submitTask(model.tasks.find(x => x.id === id), null, 'Marked the engagement letter as read (not a signature).'); break;
      case 'teamReview': { const subs = yearTasks().filter(t => t.status === 'submitted'); subs.forEach(t => { t.status = 'approved'; t.approvedOn = 'Dec 11'; }); render(); closeSheet(); toast(subs.length ? `Simulated: your team accepted ${subs.length} ${subs.length === 1 ? 'item' : 'items'} for ${ui.year}.` : `Nothing is awaiting review in ${ui.year}.`, subs.length ? 'ok' : 'info'); break; }
      case 'reset': model = fresh(); ui.failNext = false; render(); closeSheet(); toast('Sample data reset.'); break;
    }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'tax-year') { ui.year = el.value; render(); $('#tax-year').focus(); }
    if (el.dataset.act === 'pick') { const i = Number(el.dataset.i); flow.picked = flow.picked || []; flow.picked = el.checked ? [...new Set([...flow.picked, i])] : flow.picked.filter(x => x !== i); paintSheet(); const again = dlg.querySelector(`[data-act="pick"][data-i="${i}"]`); again && again.focus(); }
    if (el.dataset.act === 'ack') { flow.ack = el.checked; paintSheet(); dlg.querySelector('[data-act="ack"]').focus(); }
    if (el.dataset.act === 'failNext') { ui.failNext = el.checked; }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'doc-search') { ui.docSearch = e.target.value; render(); const s = $('#doc-search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    if (e.target.id === 'change-note') flow.note = e.target.value;
  });
  window.addEventListener('popstate', () => { const p = (location.hash.match(/^#\/(\w+)/) || [])[1]; navigate(PAGES.includes(p) ? p : 'home', { fromHistory: true }); });

  /* ---------- Boot ---------- */
  const initial = (location.hash.match(/^#\/(\w+)/) || [])[1];
  if (PAGES.includes(initial)) ui.page = initial;
  if (params.get('year') && D.years[params.get('year')]) ui.year = params.get('year');
  history.replaceState({ page: ui.page }, '', location.search + '#/' + ui.page);
  render();
})();
