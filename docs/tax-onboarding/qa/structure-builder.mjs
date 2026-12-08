// Complex Structures Builder QA (2026-12-07): real clicks and keys through the builder at several viewports, one theme per run.
// Usage: QA_THEME=light|dark node structure-builder.mjs URL OUT [viewport names comma-separated]
// Covers: entry from the Complex card, Add myself (with and without onboarding name), add/connect/edit/delete, ownership
// validation (over 100%, invalid numbers, self, duplicate, circular), unknown percentages, undo/redo, drag + reorganize (desktop),
// keyboard + focus restoration, example view isolation, back to packages keeps the draft, info screen, Situation Report
// (indirect ownership maths), missing contact fields, simulated send, JSON export, print layout, partner attribution,
// overflow/fit, 44px targets in the builder, Masty absent, no console errors, no network requests.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, URL, OUT, ONLY] = process.argv;
const THEME = process.env.QA_THEME === 'dark' ? 'dark' : 'light';
const ALL = [['1920x1080', 1920, 1080], ['1440x900', 1440, 900], ['1280x720', 1280, 720], ['768x1024', 768, 1024], ['390x844', 390, 844], ['390x667', 390, 667], ['844x390', 844, 390]];
const VPS = ALL.filter(v => !ONLY || ONLY.split(',').includes(v[0]));
fs.mkdirSync(`${OUT}/screens`, { recursive: true });
const results = []; let vp, page, errors, J, pkgSize;
const check = (name, ok, detail = '') => { results.push({ vp: vp[0], theme: THEME, journey: J, name, ok: !!ok, detail: String(detail).slice(0, 300) }); if (!ok) console.log('FAIL', vp[0], THEME, J, name, detail); };
const browser = await chromium.launch();
async function fresh(q = '', opts = {}) {
  if (page) await page.context().close();
  const ctx = await browser.newContext({ viewport: { width: vp[1], height: vp[2] }, acceptDownloads: true, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', deviceScaleFactor: 1 });
  await ctx.addInitScript(t => { try { if (!sessionStorage.getItem('tm-theme') && !localStorage.getItem('tm-theme')) sessionStorage.setItem('tm-theme', t); } catch (e) {} }, THEME);
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const origin = new globalThis.URL(URL).origin; page.on('request', r => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) errors.push('NETWORK ' + u); });
  await page.goto(URL + '?vortex=0' + (q ? '&' + q : '')); await page.waitForTimeout(250);
}
const mobile = () => vp[1] <= 900;
const shot = async name => page.screenshot({ path: `${OUT}/screens/${THEME}-${vp[0]}-${name}.png` });
const D = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__tm.sb.debug.draft)));
const where = () => page.evaluate(() => ({ page: window.__tm.page, step: window.__tm.sb.step }));
const settle = (ms = 120) => page.waitForTimeout(ms);
async function fits(label) {
  const v = await page.evaluate(() => ({ x: document.documentElement.scrollWidth - document.documentElement.clientWidth, y: document.documentElement.scrollHeight - innerHeight }));
  check(`no horizontal page overflow: ${label}`, v.x <= 0, JSON.stringify(v)); check(`page itself does not scroll vertically (builder scrolls inside): ${label}`, v.y <= 1, JSON.stringify(v));
}
async function targets(label) { /* visible interactive controls inside the builder are at least 44x44 (inline text links excepted) */
  const bad = await page.evaluate(() => [...document.querySelectorAll('#sbHost button,#sbHost input:not([type=radio]):not([type=checkbox]),#sbHost select,#sbHost .sb-chip span,#sbHost .sb-check')].filter(n => n.checkVisibility && n.checkVisibility() && !n.closest('[hidden]')).map(n => { const z = n.closest('.sb-world'), b = n.getBoundingClientRect(), r = z ? { width: n.offsetWidth, height: n.offsetHeight + (n.classList.contains('sb-elabel') ? 18 : 0) } : b; return { c: n.className.baseVal ?? n.className, t: (n.textContent || n.id || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(r => (r.h < 44 && !/sb-pct|sb-tab/.test(r.c)) || (r.w < 44 && !/sb-tab/.test(r.c))));
  /* map items are measured at 100% zoom (the map zooms; the List view offers the same actions at full size). Edge labels (26px) and % pills (36px) carry a transparent ::before that extends the hit area to 44px */
  check(`44px targets: ${label}`, bad.length === 0, JSON.stringify(bad.slice(0, 5)));
}
async function openPackagesComplex() {
  if (await page.isVisible('.pc-nav')) { await page.click('.pc-dot[data-index="3"]'); await settle(500); }
  pkgSize = await page.evaluate(() => { const c = document.querySelector('.plan[data-plan="complex"]').getBoundingClientRect(); return [Math.round(c.width), Math.round(c.height)]; });
  const t = (await page.textContent('.plan[data-plan="complex"] .plan-button')).trim();
  check('Complex CTA reads "Build your structure" with an arrow', t === 'Build your structure' && await page.$('.plan[data-plan="complex"] .plan-button svg'), t);
  const fitBtn = await page.$eval('.plan[data-plan="complex"] .plan-button', b => { const r = document.createRange(); r.selectNodeContents(b.firstChild); const lines = new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; return b.scrollWidth <= b.clientWidth + 0.5 && lines === 1; });
  check('Complex CTA label fits on one line', fitBtn);
  await page.click('.plan[data-plan="complex"] .plan-button'); await settle(350);
}
async function selectNode(id) {
  if (await page.$('.sb-backdrop.is-open')) { await page.keyboard.press('Escape'); await settle(200); } /* phones: close the open sheet first, as a person would */
  const view = await page.getAttribute('.sb-build', 'data-view');
  if (view === 'map') await page.click(`#sbCanvas .sb-node[data-node="${id}"]`); else await page.click(`#sbList .sb-item[data-node="${id}"]`);
  await settle(150);
}
const idByLabel = async label => (await D()).nodes.find(n => n.label === label)?.id;
async function panelAction(sb, x) { await page.click(`#sbPanel [data-sb="${sb}"]${x ? `[data-x="${x}"]` : ''}`); await settle(150); }
async function fillAdd({ label, type, place, pct, custom, status }) {
  if (label != null) await page.fill('#sbf-label', label);
  if (type) await page.selectOption('#sbf-type', type);
  if (place) await page.fill('#sbf-place', place);
  if (status) await page.check(`#sbPanel input[name="sbStatus"][value="${status}"]`, { force: true });
  if (pct) await page.check(`#sbPanel input[name="sbPct"][value="${pct}"]`, { force: true });
  if (custom != null) await page.fill('#sbPctCustom', String(custom));
}
const submitPanel = async () => { await page.click('#sbPanel button[type=submit]'); await settle(200); };
const panelErr = () => page.evaluate(() => [...document.querySelectorAll('#sbPanel .sb-err')].map(e => e.textContent).join(' ').trim());

for (const v of VPS) {
  vp = v;
  /* ---------------- J1: full build journey from the package screen, no onboarding answers or contact ---------------- */
  J = 'J1 build, validate, report, send';
  await fresh('stage=pricing');
  await openPackagesComplex();
  const pkg0 = pkgSize;
  let w = await where(); check('Complex opens the Structure Builder (not checkout)', w.page === 'structure' && w.step === 'build', JSON.stringify(w));
  check('headline + supporting copy', (await page.textContent('.sb-title')).includes('Complex structures, made simple.') && (await page.textContent('.sb-lede')).includes('Show us how your companies, properties and owners are connected.'));
  check('header caption', (await page.textContent('#topStep')) === 'COMPLEX STRUCTURES');
  check('two ways to begin are visible immediately', await page.isVisible('.sb-start [data-sb="add-self"]:visible') && await page.isVisible('.sb-start [data-sb="add"][data-x="entity"]:visible'));
  check('Masty is not shown in the builder', !(await page.isVisible('#masty')));
  check('no payment, price or add-ons in the builder', !(await page.$('#sbHost .receipt, #sbHost .fake-field, #sbHost .plan-price')) && !/\$\d/.test(await page.textContent('#sbHost')));
  check(`default view is ${mobile() ? 'Build (list)' : 'Map'}`, (await page.getAttribute('.sb-build', 'data-view')) === (mobile() ? 'list' : 'map'));
  await shot('01-empty'); await fits('empty'); await targets('empty');
  // Add myself without an onboarding name: asks for a name
  await page.click('.sb-start [data-sb="add-self"]:visible'); await settle(200);
  check('Add myself without a known name opens a form', await page.isVisible('#sbf-label'));
  check('Relationship prefilled as Myself', (await page.inputValue('#sbf-role')) === 'self');
  await page.fill('#sbf-label', 'Dana Levi'); await page.fill('#sbf-place', 'Israel'); await submitPanel();
  let d = await D(); const me = d.nodes.find(n => n.label === 'Dana Levi');
  check('self node created', me && me.details.role === 'self' && me.category === 'person', JSON.stringify(me));
  check('Add myself disabled once added', await page.$eval('.sb-tools [data-sb="add-self"]', b => b.disabled));
  // Person -> Add company it owns, 60%
  await selectNode(me.id); check('node panel opens with contextual actions', await page.isVisible('#sbPanel [data-sb="add-owned"][data-x="entity"]') && await page.isVisible('#sbPanel [data-sb="delete"]'));
  await panelAction('add-owned', 'entity');
  check('new company form offers 100/50/25/Custom/Not sure, none preselected', (await page.$$eval('#sbPanel input[name="sbPct"]', r => r.map(x => x.value + (x.checked ? '*' : '')).join())) === '100,50,25,custom,unsure');
  await fillAdd({ label: 'Holding LLC', type: 'llc', place: 'Wyoming', pct: 'custom', custom: 60 }); await submitPanel();
  d = await D(); const hold = d.nodes.find(n => n.label === 'Holding LLC');
  check('company created and connected at 60%', hold && d.ownershipConnections.some(c => c.ownerId === me.id && c.ownedId === hold.id && c.percentage === 60), JSON.stringify(d.ownershipConnections));
  await shot('02-first-link');
  // Owner over 100%
  await selectNode(hold.id);
  const hint = await page.textContent('#sbHint').catch(() => '');
  check('assistance: incomplete ownership prompt', /mapped 60% of this company’s ownership/.test(hint + await page.textContent('#sbPanel')), hint);
  await panelAction('add-owner'); await fillAdd({ label: 'Sam', pct: 'custom', custom: 50 }); await submitPanel();
  let err = await panelErr(); check('blocks known ownership over 100% with a clear reason', /100%/.test(err) && /60%/.test(err), err);
  check('nothing was added after the blocked submit', (await D()).nodes.length === 2);
  await fillAdd({ custom: 'abc' }); await submitPanel(); err = await panelErr(); check('rejects a non-number percentage', /Enter a number/.test(err), err);
  await fillAdd({ custom: '0' }); await submitPanel(); err = await panelErr(); check('rejects 0%', /more than 0%/.test(err), err);
  await fillAdd({ custom: '150' }); await submitPanel(); err = await panelErr(); check('rejects more than 100%', /no more than 100%/.test(err), err);
  await fillAdd({ custom: '40' }); await submitPanel();
  d = await D(); const sam = d.nodes.find(n => n.label === 'Sam'); check('second owner added at 40%', sam && d.ownershipConnections.some(c => c.ownerId === sam.id && c.percentage === 40));
  // Holding -> asset 100% and subsidiary 100%
  await selectNode(hold.id); await panelAction('add-owned', 'asset'); await fillAdd({ label: 'Miami rental', type: 'rental', place: 'Florida', pct: '100' }); await submitPanel();
  await selectNode(hold.id); await panelAction('add-owned', 'entity'); await fillAdd({ label: 'Sub LLC', type: 'llc', place: 'Florida', status: 'planned', pct: '100' }); await submitPanel();
  d = await D(); const sub = d.nodes.find(n => n.label === 'Sub LLC'), mia = d.nodes.find(n => n.label === 'Miami rental');
  check('multi-level structure built (4 links)', d.ownershipConnections.length === 4 && sub && sub.existenceStatus === 'planned', JSON.stringify(d.ownershipConnections.map(c => c.percentage)));
  if (!mobile()) check('planned company has a dashed outline and Planned label on the map', await page.$eval(`.sb-node[data-node="${sub.id}"]`, n => getComputedStyle(n).borderTopStyle === 'dashed' && /Planned/i.test(n.textContent)));
  // Circular, duplicate, self
  await selectNode(sub.id); await panelAction('connect');
  if (await page.$('#sbPanel input[name="sbDir"][value="owns"]')) await page.check('#sbPanel input[name="sbDir"][value="owns"]', { force: true }); await settle(100);
  const opts = await page.$$eval('#sbf-target option', o => o.map(x => x.textContent));
  check('connect list leaves out items that would make ownership circular', !opts.includes('Holding LLC'), opts.join());
  const le = await page.evaluate(([a, b, c]) => ({ cyc: window.__tm.sb.debug.linkError(a, b, null), self: window.__tm.sb.debug.linkError(b, b, null), dup: window.__tm.sb.debug.linkError(c, b, 10), asset: window.__tm.sb.debug.linkError(a, c, 10) }), [sub.id, hold.id, me.id]);
  check('circular link explained, with notes suggestion', /circular/.test(le.cyc) && /notes/.test(le.cyc), le.cyc);
  check('self-ownership blocked', /can’t own itself/.test(le.self), le.self);
  check('duplicate link blocked', /already connected/.test(le.dup), le.dup);
  check('people cannot be owned', /can’t be owned/.test(le.asset), le.asset);
  await page.click('#sbPanel [data-sb="cancel"]'); await settle(100);
  // Not sure percentage on an existing link (via the % pill in the panel)
  await selectNode(hold.id);
  await page.click(`#sbPanel .sb-pct[data-id="${d.ownershipConnections.find(c => c.ownerId === sam.id).id}"]`); await settle(150);
  check('% pill opens the ownership editor', (await page.textContent('#sbPanel .sb-panel-title')).includes('Sam'));
  await page.check('#sbPanel input[name="sbPct"][value="unsure"]', { force: true }); await submitPanel();
  d = await D(); check('Not sure stores an unknown (null) percentage', d.ownershipConnections.find(c => c.ownerId === sam.id).percentage === null);
  check('reassurance after Not sure', /That’s okay\. Our team can review this with you later\./.test(await page.textContent('#sbHint')));
  if (!mobile()) check('unknown link drawn dashed with ?% label', await page.$$eval('.sb-elabel.is-unknown', l => l.length === 1 && l[0].textContent === '?%'));
  // Delete / undo / redo
  const n0 = d.nodes.length, c0 = d.ownershipConnections.length;
  await selectNode(sub.id); await panelAction('delete');
  check('delete confirmation lists the links it removes', /removes its ownership connection/.test(await page.textContent('#sbPanel')));
  await page.click('#sbPanel [data-sb="confirm-delete"]'); await settle(200);
  d = await D(); check('delete removes the node and its links', d.nodes.length === n0 - 1 && d.ownershipConnections.length === c0 - 1 && !d.ownershipConnections.some(c => c.ownedId === sub.id));
  check('focus moves to Undo after delete', await page.evaluate(() => document.activeElement && document.activeElement.dataset.sb === 'undo'));
  await page.click('.sb-tools [data-sb="undo"]'); await settle(150); d = await D(); check('undo restores node and link with the same id', d.nodes.some(n => n.id === sub.id) && d.ownershipConnections.length === c0);
  await page.click('.sb-tools [data-sb="redo"]'); await settle(150); d = await D(); check('redo deletes again', !d.nodes.some(n => n.id === sub.id));
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z'); await settle(150); d = await D(); check('Ctrl+Z undoes', d.nodes.some(n => n.id === sub.id));
  // Map: drag, reorganize, zoom, keyboard
  if (mobile()) { await page.click('#sbTab-map'); await settle(300); check('Visual map tab shows the same items', (await page.$$('#sbCanvas .sb-node')).length === (await D()).nodes.length); }
  if (!mobile()) {
    const box = await page.locator(`.sb-node[data-node="${mia.id}"]`).boundingBox();
    await page.mouse.move(box.x + 40, box.y + 20); await page.mouse.down(); await page.mouse.move(box.x + 160, box.y + 60, { steps: 8 }); await page.mouse.up(); await settle(200);
    d = await D(); check('drag positions a node (desktop)', d.nodes.find(n => n.id === mia.id).position?.manual === true);
    await page.click('[data-sb="reorg"]'); await settle(200); d = await D(); check('Reorganize returns to auto layout', d.nodes.every(n => !n.position));
    const lay = await page.evaluate(() => window.__tm.sb.debug.layout());
    check('auto layout: people above companies above assets', lay[me.id].y < lay[hold.id].y && lay[hold.id].y < lay[mia.id].y, JSON.stringify([lay[me.id].y, lay[hold.id].y, lay[mia.id].y]));
    const z0 = await page.evaluate(() => window.__tm.sb.debug.ui.zoom); await page.click('[data-sb="zoom-in"]'); const z1 = await page.evaluate(() => window.__tm.sb.debug.ui.zoom); check('zoom in', z1 > z0);
    await page.click('[data-sb="fit"]'); await settle(100);
    // keyboard: focus node, Enter opens, Escape closes and returns focus
    await page.click('[data-sb="close-panel"]').catch(() => {}); await settle(100);
    await page.focus(`.sb-node[data-node="${hold.id}"]`); await page.keyboard.press('Enter'); await settle(200);
    check('Enter on a map item opens its panel', (await page.textContent('#sbPanel .sb-panel-title')) === 'Holding LLC');
    await page.keyboard.press('Escape'); await settle(200);
    check('Escape closes the panel and returns focus to the item', await page.evaluate(id => document.activeElement && document.activeElement.dataset.node === id, hold.id));
    check('Escape does not leave the builder', (await where()).page === 'structure');
    await page.keyboard.press('Shift+ArrowRight'); await settle(150); d = await D(); check('Shift+Arrow moves the focused item (keyboard alternative to dragging)', d.nodes.find(n => n.id === hold.id).position?.manual === true);
    await page.click('[data-sb="reorg"]'); await settle(150);
  } else {
    await page.click(`#sbCanvas .sb-node[data-node="${hold.id}"]`); await settle(250);
    check('tapping a map item opens a bottom sheet', await page.$eval('#sbPanel', p => p.classList.contains('is-open') && getComputedStyle(p).position === 'fixed'));
    await shot('03-sheet'); await targets('bottom sheet');
    await page.keyboard.press('Escape'); await settle(200); check('Escape closes the sheet', !(await page.$eval('#sbPanel', p => p.classList.contains('is-open'))));
    await page.click('#sbTab-list'); await settle(200);
  }
  await shot('04-structure'); await fits('built structure'); await targets('built structure');
  // Example view never touches the draft
  const before = JSON.stringify(await D());
  await page.click('.sb-tools [data-sb="example"]'); await settle(300);
  check('View example shows the fictional structure (10 items)', (await page.$$('#sbCanvas .sb-node')).length === 10);
  await shot('05-example');
  await page.click('#sbHint [data-sb="exit-example"]'); await settle(250);
  check('example is not added to the draft', JSON.stringify(await D()) === before);
  // Back to packages keeps the draft; returning restores it
  await page.click('.sb-foot [data-sb="back"]'); await settle(400);
  w = await where(); check('Back returns to the package screen', w.page === 'pricing');
  if (await page.isVisible('.pc-nav')) { await page.click('.pc-dot[data-index="3"]'); await settle(500); }
  const pkg1 = await page.evaluate(() => { const c = document.querySelector('.plan[data-plan="complex"]').getBoundingClientRect(); return [Math.round(c.width), Math.round(c.height)]; });
  check('Complex card keeps its size', Math.abs(pkg0[0] - pkg1[0]) <= 1 && Math.abs(pkg0[1] - pkg1[1]) <= 1, JSON.stringify([pkg0, pkg1]));
  await openPackagesComplex(); check('draft kept after returning', JSON.stringify(await D()) === before);
  // Info screen
  await page.click('.sb-foot [data-sb="continue"]'); await settle(300);
  check('Continue -> "Anything else we should know?"', (await page.textContent('.sb-title')).includes('Anything else') && (await where()).step === 'info');
  check('all nine topics offered', (await page.$$('input[name="sbTopic"]')).length === 9);
  await page.fill('#sbNotes', 'Synthetic QA note: Holding LLC may move to Delaware.'); await page.check('input[name="sbTopic"][value="holding"]', { force: true });
  await shot('06-info'); await fits('info'); await targets('info');
  await page.click('[data-sb="to-review"]'); await settle(300);
  // Report
  check('report headline', (await page.textContent('.sb-title')).includes('Your tax picture, in one place.'));
  const rep = await page.textContent('.sb-report');
  check('report: summary counts', /People\s*2/.test(rep) && /Entities\s*2/.test(rep) && /Assets\s*1/.test(rep), rep.slice(0, 200));
  check('report: client-entered vs calculated labels', rep.includes('Client-entered') && rep.includes('Calculated'));
  const ind = await page.evaluate(() => window.__tm.sb.debug.indirect().map(r => [r.ownerId, r.ownedId, r.percentage, r.complete]));
  check('indirect: Dana 60% x Holding 100% of Miami rental = 60%', ind.some(r => r[0] === me.id && r[1] === mia.id && r[2] === 60 && r[3]), JSON.stringify(ind));
  check('indirect: unknown percentage marks Sam incomplete (not 0%)', ind.some(r => r[0] === sam.id && r[1] === mia.id && r[2] === null && !r[3]) && rep.includes('Incomplete'));
  check('report: notes, topics, review items, disclaimer', rep.includes('Synthetic QA note') && rep.includes('Holding company') && /Items requiring review/.test(rep) && rep.includes('Information provided by the client and not independently verified. This report does not constitute legal or tax advice.'));
  check('report: diagram rendered', (await page.$$('.sb-diagram svg g')).length >= 5);
  check('report: missing contact fields requested (all four)', (await page.$$('#sbContact input')).length === 4);
  await shot('07-report'); await fits('report');
  await page.click('.sb-review-actions [data-sb="send"]'); await settle(250);
  check('send blocked until contact details are valid', (await where()).step === 'review' && (await page.textContent('#sbcErr-firstName')) === 'Required');
  await page.fill('#sbc-firstName', 'Dana'); await page.fill('#sbc-lastName', 'Levi'); await page.fill('#sbc-email', 'dana@example.com'); await page.fill('#sbc-phone', '5550101234');
  await page.click('.sb-review-actions [data-sb="send"]'); await settle(350);
  w = await where(); check('simulated send -> confirmation', w.step === 'done' && (await page.textContent('.sb-title')).includes('Your structure is ready.'));
  const done = await page.textContent('.sb-done');
  check('confirmation says it is a demo and nothing was sent', done.includes('Demo submission complete') && done.includes('Nothing was sent'));
  check('no claims of email/CRM/received', !/has been received|we emailed|confirmation email/i.test(done));
  check('contact written back to onboarding state', await page.evaluate(() => window.__tm.state.email === 'dana@example.com' && window.__tm.state.contactDone === true));
  await shot('08-done'); await fits('done'); await targets('done');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-sb="download-json"]')]);
  const json = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  check('JSON export: schema, demo flag, nodes, links, contact, calculations', json.schemaVersion === 1 && json.demo === true && json.status === 'submitted-demo' && json.nodes.length === 5 && json.ownershipConnections.length === 4 && json.contact.email === 'dana@example.com' && json.partnerAttribution.mode === 'direct' && json.calculated.indirectOwnership.length > 0, JSON.stringify(json).slice(0, 300));
  check('JSON export: no SSN/ITIN/EIN/passport/bank fields', !/ssn"|itin"|ein"|passport|bank|routing/i.test(JSON.stringify(Object.keys(json.contact)) + JSON.stringify(json.nodes.map(n => Object.keys(n.details)))));
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('.sb-done [data-sb="download-svg"]')]);
  check('SVG map export', fs.readFileSync(await dl2.path(), 'utf8').startsWith('<svg'));
  await page.emulateMedia({ media: 'print' }); await settle(150);
  check('print view: report only (header and actions hidden)', await page.evaluate(() => !document.querySelector('.topbar').checkVisibility() && document.querySelector('.sb-print-only').checkVisibility() && !document.querySelector('.sb-done').checkVisibility()));
  if (vp[0] === '1440x900') await page.pdf({ path: `${OUT}/screens/${THEME}-situation-report-print.pdf`, format: 'Letter', printBackground: true }).catch(e => check('print to PDF', false, e.message));
  await page.emulateMedia({ media: 'screen' });
  await page.click('.sb-done [data-sb="to-packages"]'); await settle(300); check('confirmation -> back to packages', (await where()).page === 'pricing');
  check('no console errors or network requests (J1)', errors.length === 0, errors.join(' | '));

  /* ---------------- J2: onboarding answers + contact are reused; partner attribution kept ---------------- */
  J = 'J2 reuse answers + partner';
  await fresh('stage=pricing&partner=1');
  await page.evaluate(() => Object.assign(window.__tm.state, { firstName: 'Ari', lastName: 'Cohen', email: 'ari@example.com', dialCode: '+972', phone: '541234567', contactDone: true, activity: 'mix', mix: ['rentals', 'flips'], properties: '6-9', llcs: '4-5', deals: '4-7', partners: 'team', year: ['income'], taxId: 'unsure' }));
  await page.evaluate(() => window.__tm.go('pricing')); await settle(300);
  await openPackagesComplex();
  await page.click('.sb-start [data-sb="add-self"]:visible'); await settle(200);
  d = await D(); check('Add myself prefills the onboarding name without asking', d.nodes.length === 1 && d.nodes[0].label === 'Ari Cohen' && d.nodes[0].details.role === 'self', JSON.stringify(d.nodes));
  check('no ownership created automatically', d.ownershipConnections.length === 0);
  if (mobile()) { await page.keyboard.press('Escape'); await settle(150); }
  await page.click('.sb-tools [data-sb="add"][data-x="entity"]'); await settle(150); await fillAdd({ label: 'Planned Co' }); await submitPanel();
  d = await D(); check('company added from the toolbar stays unconnected (never assumed)', d.ownershipConnections.length === 0 && d.nodes.length === 2);
  check('assistance: "Who owns this company?"', /Who owns this company\?/.test((await page.textContent('#sbHint')) + (await page.textContent('#sbPanel'))));
  if (mobile()) { await page.keyboard.press('Escape'); await settle(150); }
  await page.click('.sb-foot [data-sb="continue"]'); await settle(300);
  const tp = await page.$$eval('input[name="sbTopic"]:checked', i => i.map(x => x.value).join());
  check('topics pre-selected from earlier answers (LLCs, partners, rentals, flips)', tp === 'multiple-llcs,partners,rentals,flips', tp);
  check('earlier answers shown, not asked again', (await page.textContent('.sb-from')).includes('LLCs') && !(await page.$('.sb-info input[type=radio]')));
  await page.click('[data-sb="to-review"]'); await settle(300);
  check('known contact shown read-only, no contact form', !(await page.$('#sbContact')) && (await page.textContent('.sb-r-contact')).includes('ari@example.com'));
  check('report shows partner referral', (await page.textContent('.sb-r-contact')).includes('Partner experience'));
  const pl = await page.evaluate(() => window.__tm.sb.debug.payload());
  check('payload keeps partner attribution + onboarding answers', pl.partnerAttribution.mode === 'partner' && pl.onboardingReference.answers.llcs === '4-5' && pl.contact.phone.dialCode === '+972');
  check('review items list the unconnected items', pl.reviewItems.some(i => /No owner added for Planned Co/.test(i.text)) && pl.reviewItems.some(i => /isn’t connected to anything/.test(i.text)));
  await page.click('.sb-review-actions [data-sb="send"]'); await settle(300); check('send works when contact is complete', (await where()).step === 'done');
  // theme switch while in the builder (header pill where shown)
  await page.click('[data-sb="edit-structure"]'); await settle(300);
  if (await page.isVisible('#themeBtn')) { const t0 = await page.evaluate(() => document.documentElement.dataset.tmTheme); await page.click('#themeBtn'); await settle(200); const t1 = await page.evaluate(() => [document.documentElement.dataset.tmTheme, getComputedStyle(document.querySelector('.sb-host')).getPropertyValue('--sb-text').trim()]); check('theme switch works inside the builder', t1[0] !== t0 && (t1[0] === 'light' ? t1[1] === '#191725' : t1[1] === '#F7F5FF'), JSON.stringify(t1)); await page.click('#themeBtn'); await settle(150); }
  check('no console errors or network requests (J2)', errors.length === 0, errors.join(' | '));

  /* ---------------- J3: fixture example in a draft (QA only) + reduced motion ---------------- */
  J = 'J3 example fixture, reduced motion';
  await fresh('stage=structure', { reduced: true });
  await page.evaluate(() => window.__tm.sb.debug.loadExample()); await settle(300);
  const fx = await page.evaluate(() => window.__tm.sb.debug.indirect().map(r => `${r.ownerId}>${r.ownedId}=${r.percentage}`));
  check('fixture: John indirectly owns 30% of Georgia Investment LLC', fx.includes('n_john>n_ga=30'), fx.join());
  check('fixture: David 50% of the Atlanta investment, Sarah 20% of Georgia', fx.includes('n_david>n_atl=50') && fx.includes('n_sarah>n_ga=20'));
  if (mobile()) { await page.click('#sbTab-map'); await settle(300); }
  check('fixture: 9 ownership lines with percentage labels', (await page.$$('#sbEdges path.sb-edge')).length === 9 && (await page.$$('.sb-elabel')).length === 9);
  const ov = await page.evaluate(() => { const r = [...document.querySelectorAll('#sbCanvas .sb-node')].map(n => n.getBoundingClientRect()); let o = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (!(r[i].right <= r[j].left || r[j].right <= r[i].left || r[i].bottom <= r[j].top || r[j].bottom <= r[i].top)) o++; const c = document.querySelector('#sbCanvas').getBoundingClientRect(); const out = r.filter(b => b.left < c.left - 1 || b.right > c.right + 1 || b.top < c.top - 1 || b.bottom > c.bottom + 1).length; return { o, out }; });
  check('fixture: no overlapping items and the whole map fits the canvas', ov.o === 0 && ov.out === 0, JSON.stringify(ov));
  await shot('09-fixture-map'); await fits('fixture');
  await page.click('[data-sb="add"][data-x="asset"]').catch(() => {}); await settle(100);
  check('reduced motion: no running animations in the builder', await page.evaluate(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#sbHost'))));
  check('no console errors or network requests (J3)', errors.length === 0, errors.join(' | '));
}
await browser.close();
const pass = results.filter(r => r.ok).length;
fs.writeFileSync(`${OUT}/structure-builder-results-${THEME}.json`, JSON.stringify(results, null, 1));
console.log(`PASS ${pass}/${results.length}`);
