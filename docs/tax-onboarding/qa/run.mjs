// Tax Master dark onboarding QA: 10 journeys x viewports, screenshots, Masty checks.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, URL, OUT] = process.argv;
fs.mkdirSync(OUT + '/screens', { recursive: true });
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
  { name: '390-short', width: 390, height: 667 },
];
const results = []; const transcript = [];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
let vp, page, errors;
function check(journey, name, ok, detail = '') { results.push({ vp: vp.name, journey, name, ok: !!ok, detail: String(detail).slice(0, 300) }); if (!ok) console.log('FAIL', vp.name, journey, name, detail); }
async function fresh(opts = {}) {
  if (page) await page.context().close();
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', deviceScaleFactor: vp.width < 800 ? 2 : 1 });
  if (opts.blockMasty) await ctx.route(/assets\/masty\//, r => r.abort());
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !opts.blockMasty) errors.push(m.text()); });
  const origin = URL.startsWith('http') ? new globalThis.URL(URL).origin : 'file:'; page.on('request', r => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) errors.push('NETWORK ' + r.url()); });
  const q0 = opts.query || ''; await page.goto(URL + q0 + (opts.vortex ? '' : (q0 ? '&' : '?') + 'vortex=0')); await page.waitForTimeout(150);
}
const st = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__tm.state)));
const where = () => page.evaluate(() => ({ page: window.__tm.page, q: window.__tm.question, path: window.__tm.path() }));
const mlog = () => page.evaluate(() => window.__masty.log.slice());
async function shot(name) { await page.screenshot({ path: `${OUT}/screens/${vp.name}-${name}.png` }); }
async function noOverflow(j, label) { const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); check(j, `no horizontal overflow: ${label}`, o <= 0, o); }
async function mastySafe(j, label) {
  const r = await page.evaluate(() => {
    const el = document.getElementById('masty'); if (el.hidden || !el.classList.contains('is-on')) return { visible: false };
    const sh = window.__masty.shape();
    const SEL = '#app button,#app input,#app select,#app a,#app .question-title,#app .answer,#app .plan-price,#app .plan-features,#app .field-error,#app .checkout,#app .done-summary,#backBtn,.progress-track';
    const FIG = '#app button:not(.answer),#app input,#app select,#app a,#app .question-title,#app .answer>*,#app .plan-price,#app .plan-features,#app .field-error,#app .checkout,#app .done-summary,#backBtn,.progress-track';
    const over = (sel, rs) => [...document.querySelectorAll(sel)].filter(n => { if (n.checkVisibility && !n.checkVisibility({ visibilityProperty: true })) return false; const b = n.getBoundingClientRect(); if (!b.width || !b.height || b.bottom <= 0 || b.top >= innerHeight) return false; return rs.some(m => m.bottom > m.top && !(b.right <= m.left || b.left >= m.right || b.bottom <= m.top || b.top >= m.bottom)); }).map(n => n.className || n.id);
    const hits = [...over(FIG, sh.fig), ...over(SEL, [sh.bubble])];
    const clickThrough = getComputedStyle(el.querySelector('.masty-figure')).pointerEvents === 'none';
    if (!clickThrough) hits.push('figure-blocks-clicks');
    return { visible: true, hits };
  });
  if (r.visible) check(j, `Masty covers no control or answer text, and clicks pass through him: ${label}`, r.hits.length === 0, r.hits.join(','));
  return r.visible;
}
async function titleCheck(j, label) {
  await page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#app')), null, { timeout: 2000 }).catch(() => {});
  const r = await page.evaluate(() => { const h = [...document.querySelectorAll('#app .question-title')].at(-1); /* the outgoing view can still be sliding out */ if (!h) return null; const m = h.querySelector('.t-main'), e = h.querySelector('.t-em'); const fs = parseFloat(getComputedStyle(h).fontSize); const eb = e && e.getBoundingClientRect(), hb = h.getBoundingClientRect(); return { two: !!(m && e), fs, clip: h.scrollWidth > h.clientWidth + 1 || (eb && (eb.right > innerWidth || eb.left < 0)), emBelow: !!(m && e && e.getBoundingClientRect().top >= m.getBoundingClientRect().bottom - 2), glow: e ? getComputedStyle(e).filter : '' }; });
  if (!r) return;
  const [lo, hi] = vp.width >= 1200 ? [56, 78] : vp.width >= 700 ? [42, 60] : [33, 46];
  check(j, `editorial two-level headline: ${label}`, r.two && r.emBelow, JSON.stringify(r));
  check(j, `headline size ${lo}-${hi}px: ${label}`, r.fs >= lo && r.fs <= hi, r.fs);
  check(j, `headline not clipped: ${label}`, !r.clip, JSON.stringify(r));
  check(j, `emphasis glow is a static soft drop-shadow: ${label}`, /drop-shadow/.test(r.glow), r.glow);
}
async function start() { await page.click('[data-action=start]'); await page.waitForTimeout(60); }
async function name(f = 'Dana', l = 'Rivera') { await page.fill('#firstName', f); await page.fill('#lastName', l); await page.click('#nameForm button[type=submit]'); await page.waitForTimeout(60); }
async function contact() { await page.fill('#email', 'dana.rivera@example.com'); await page.selectOption('#dialCode', '+44'); await page.fill('#phone', '7700 900123'); await page.click('#contactForm button[type=submit]'); await page.waitForTimeout(60); }
async function pick(v) { const q = (await where()).q; transcript.push({ vp: vp.name, q, a: v }); await page.click(`.answer[data-answer="${v}"]`); await page.waitForFunction(q0 => window.__tm.question !== q0 || window.__tm.page !== 'question', q, { timeout: 2000 }); }
async function skip() { const q = (await where()).q; transcript.push({ vp: vp.name, q, a: 'skip' }); await page.click('[data-action=skip]'); await page.waitForTimeout(40); }
async function multi(vals) { const q = (await where()).q; transcript.push({ vp: vp.name, q, a: vals.join('+') }); for (const v of vals) await page.click(`.answer[data-answer="${v}"]`); await page.waitForTimeout(250); await mastySafe('multi-select', `${q}: Continue stays clear once it appears`); await titleCheck('editorial', q); await page.click('[data-action=continue-multi]'); await page.waitForTimeout(40); }
async function plan(id) { await page.click(`[data-plan-pick="${id}"]`); await page.waitForTimeout(600); }
async function add(id, n) { for (let i = 0; i < n; i++) await page.click(`button[data-addon="${id}"][data-delta="1"]`); }
const totalText = () => page.textContent('#receiptTotal');
const priceNum = s => Number(String(s).replace(/[^0-9]/g, ''));
async function goBackHeader() { await page.click('#backBtn'); await page.waitForTimeout(80); }

for (vp of VIEWPORTS) {
  const short = vp.name === '390-short';
  // J1 rental basic + one add-on
  await fresh(); let J = 'J1 rental basic';
  await noOverflow(J, 'welcome'); await shot('01-welcome');
  await start(); await page.waitForTimeout(800); await shot('02-name-intro'); await mastySafe(J, 'intro');
  await name(); await page.waitForTimeout(800); await shot('03-contact-greeting'); await mastySafe(J, 'greeting');
  await contact(); await page.waitForTimeout(450); await shot('04-history'); await titleCheck(J, 'history (short)');
  await pick('yes'); await page.waitForTimeout(700); await shot('05-activity-reaction'); await titleCheck(J, 'investing (long)'); await mastySafe(J, 'activity peek'); await noOverflow(J, 'activity');
  await pick('rentals'); await page.waitForTimeout(650); await mastySafe(J, 'properties peek');
  await pick('1–2'); await pick('1–2'); await pick('solo'); await multi(['income']); await pick('ready'); await pick('ssn');
  let w = await where(); check(J, 'rental path skips mix and deals', !w.path.includes('mix') && !w.path.includes('deals'), w.path);
  check(J, 'ownership asked when LLCs exist', w.path.includes('ownership'));
  await pick('1'); await page.waitForTimeout(450);
  w = await where(); check(J, 'reaches pricing', w.page === 'pricing');
  await shot('06-pricing'); await noOverflow(J, 'pricing'); await mastySafe(J, 'pricing lightbulb');
  const prices = await page.$$eval('.plan-price', n => n.map(x => x.textContent.trim()));
  check(J, 'package prices exact', JSON.stringify(prices) === JSON.stringify(['$250', '$783', '$1,783', 'Contact us']), prices);
  const summ = await page.textContent('.price-summary'); check(J, 'pricing personalization line', summ.includes('Dana') && summ.includes('rental properties') && summ.includes('1–2 properties'), summ);
  await plan('basic'); await shot('07-checkout-open'); await noOverflow(J, 'checkout');
  check(J, 'checkout same page, only selected card', (await page.$$eval('.price-grid .plan', n => n.filter(x => getComputedStyle(x).display !== 'none').map(x => x.dataset.plan))).join() === 'basic');
  check(J, 'base total $783', (await totalText()) === '$783');
  await add('property', 1); check(J, 'one property add-on total $861', (await totalText()) === '$861', await totalText());
  const lines = await page.$$eval('.receipt-line', n => n.map(x => x.textContent)); check(J, 'itemized receipt', lines.length === 2 && lines[1].includes('× 1') && lines[1].includes('$78'), lines);
  await page.click('[data-action=finish-payment]'); await page.waitForTimeout(300);
  check(J, 'demo confirmation total', (await page.textContent('#doneTotal')) === '$861'); check(J, 'confirmation personalized', (await page.textContent('.done-content .step-label')).includes('DANA'));
  await page.waitForTimeout(600); check(J, 'celebrate pose on confirmation (corner or slot)', await page.evaluate(() => !!document.querySelector('#masty:not([hidden]) picture[data-pose=celebrate], .done-masty picture[data-pose=celebrate]'))); await mastySafe(J, 'done celebrate');
  await shot('09-done'); await noOverflow(J, 'done');
  check(J, 'no console errors or network requests', errors.length === 0, errors.join(' | '));
  if (short) { /* short height: only the core journey and a few screens */ }

  // J2 medium + multiple add-ons
  await fresh(); J = 'J2 medium multi add-on';
  await start(); await name('Ari', 'Cohen'); await contact(); await pick('no'); await pick('rentals'); await pick('6–9'); await pick('3–5'); await pick('partners'); await multi(['income', 'buy']); await pick('mostly'); await pick('itin'); await pick('2');
  await plan('medium'); await add('property', 2); await add('personal', 1); await add('entity', 1); await add('itin', 1);
  check(J, 'itemized total 1783+156+228+588+250=3005', (await totalText()) === '$3,005', await totalText());
  check(J, 'five receipt lines', (await page.$$('.receipt-line')).length === 5);
  await page.click('button[data-addon="itin"][data-delta="-1"]'); check(J, 'decrement recomputes $2,755', (await totalText()) === '$2,755');
  check(J, 'minus disabled at 0', await page.$eval('button[data-addon="itin"][data-delta="-1"]', b => b.disabled));
  const tgt = await page.$$eval('.stepper button', n => Math.min(...n.map(b => b.getBoundingClientRect().height))); check(J, 'stepper targets >= 44px', tgt >= 44, tgt);
  check(J, 'no errors', errors.length === 0, errors.join('|'));

  // J3 flips / wholesale
  await fresh(); J = 'J3 flips and wholesale';
  await start(); await name(); await contact(); await pick('yes'); await pick('flips');
  w = await where(); check(J, 'flips path includes deals, not mix', w.path.includes('deals') && !w.path.includes('mix'), w.path);
  await skip(); w = await where(); check(J, 'no properties skip -> deals', w.q === 'deals' && (await st()).properties === 'none');
  await pick('3–5'); await skip(); w = await where(); check(J, 'no LLC skips ownership', w.q === 'year' && !w.path.includes('ownership'), w.q);
  for (let i = 0; i < 4; i++) await goBackHeader();
  w = await where(); check(J, 'back to activity', w.q === 'activity');
  check(J, 'previous selection restored', await page.$eval('.answer[data-answer="flips"]', b => b.getAttribute('aria-pressed')) === 'true');
  await pick('wholesale'); w = await where(); check(J, 'wholesale also asks deals', w.path.includes('deals'));

  // J4 combination
  await fresh(); J = 'J4 combination';
  await start(); await name(); await contact(); await pick('yes'); await pick('mix');
  w = await where(); check(J, 'mix question shown', w.q === 'mix');
  check(J, 'continue disabled with nothing selected', await page.$eval('[data-action=continue-multi]', b => b.disabled));
  await multi(['rentals', 'wholesale']); w = await where(); check(J, 'mix -> properties, deals in path', w.q === 'properties' && w.path.includes('deals'), w.path);
  await pick('3–5'); await pick('1–2');
  await goBackHeader(); await goBackHeader(); await goBackHeader();
  w = await where(); check(J, 'back to mix', w.q === 'mix');
  const pressed = await page.$$eval('.answer', n => n.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.answer));
  check(J, 'multi-select retained', pressed.join() === 'rentals,wholesale', pressed);
  await page.click('.answer[data-answer="wholesale"]'); await page.click('[data-action=continue-multi]'); await page.waitForTimeout(40);
  const s4 = await st(); w = await where(); check(J, 'deselect wholesale removes deals + clears stale answer', !w.path.includes('deals') && s4.deals === null && s4.properties === '3–5', JSON.stringify({ deals: s4.deals, p: w.path }));

  // J5 none answers, no sensitive capture
  await fresh(); J = 'J5 none answers';
  await start(); await name(); await contact(); await pick('no'); await pick('rentals'); await skip(); await skip();
  w = await where(); check(J, 'no LLC -> no ownership, goes to year', w.q === 'year');
  await skip(); check(J, 'no activity stored as none', JSON.stringify((await st()).year) === '["none"]');
  await pick('notstarted'); await pick('neither'); await page.waitForTimeout(600);
  check(J, 'tax ID screen has no inputs', (await page.$$('#app input')).length === 0);
  const ml = await mlog(); check(J, 'reassuring reaction for no tax ID', ml.some(m => m.key === 'taxId' && m.pose === 'ok' && m.side === 'right'));
  await pick('unsure'); const s5 = await st(); check(J, 'none answers recorded honestly', s5.properties === 'none' && s5.llcs === 'none' && s5.taxId === 'neither' && s5.ownership === null);
  const html = await page.content(); check(J, 'no SSN/ITIN number field anywhere', !/name="(ssn|itin)"|id="(ssn|itin)"/i.test(html));

  // J6 complex
  await fresh({ query: '?stage=pricing' }); J = 'J6 complex';
  await plan('complex'); await shot('08-complex-quote'); await noOverflow(J, 'quote');
  const q = await page.textContent('.checkout'); check(J, 'custom quote, no invented $ total', q.includes('Custom quote') && !/\$\d/.test(q), q.slice(0, 120));
  await page.click('.checkout [data-action=back-to-plans]'); await page.waitForTimeout(500); w = await where(); check(J, 'compare packages returns to grid', w.page === 'pricing' && (await page.$$('.price-grid .plan')).length === 4);
  await plan('complex'); await page.click('[data-action=finish-quote]'); await page.waitForTimeout(200);
  check(J, 'quote confirmation', (await page.textContent('#doneTotal')) === 'Custom quote');
  await goBackHeader().catch(() => {});

  // J7 validation, keyboard
  await fresh(); J = 'J7 validation keyboard';
  await page.focus('[data-action=start]'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  await page.click('#nameForm button[type=submit]');
  check(J, 'blank -> Required x2', (await page.textContent('#err-firstName')) === 'Required' && (await page.textContent('#err-lastName')) === 'Required');
  check(J, 'aria-invalid set', (await page.getAttribute('#firstName', 'aria-invalid')) === 'true');
  check(J, 'focus moves to first invalid', await page.evaluate(() => document.activeElement.id) === 'firstName');
  await page.fill('#firstName', 'D'); await page.fill('#lastName', 'Rivera'); await page.click('#nameForm button[type=submit]');
  check(J, 'short name message', (await page.textContent('#err-firstName')) === 'Enter at least 2 characters');
  await page.fill('#firstName', '  Dana  '); await page.focus('#lastName'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  w = await where(); check(J, 'keyboard Enter submits name', w.q === 'contact');
  check(J, 'name trimmed + greeting', (await page.textContent('.question-desc')).startsWith('Nice to meet you, Dana.'));
  await page.fill('#email', 'bad@'); await page.fill('#phone', '123'); await page.click('#contactForm button[type=submit]');
  check(J, 'email + phone messages', (await page.textContent('#err-email')) === 'Enter a valid email' && (await page.textContent('#err-phone')) === 'Enter a valid phone number');
  await page.fill('#email', 'dana@example.com'); await page.fill('#phone', '555 123 4567'); await page.focus('#phone'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  w = await where(); check(J, 'contact -> history', w.q === 'history');
  await page.keyboard.press('Tab'); let tabbed = 0; for (let i = 0; i < 12 && tabbed === 0; i++) { const a = await page.evaluate(() => document.activeElement.dataset?.answer); if (a) tabbed = 1; else await page.keyboard.press('Tab'); }
  check(J, 'answers reachable by Tab', tabbed === 1);
  await page.keyboard.press('Space'); await page.waitForTimeout(400); w = await where(); check(J, 'Space selects + auto-advances', w.q === 'activity');
  const fv = await page.evaluate(() => { const b = document.querySelector('.answer'); b.focus(); const cs = getComputedStyle(b); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2; }); check(J, 'visible focus ring', fv);
  await goBackHeader(); await goBackHeader(); check(J, 'Back restores contact values', (await page.inputValue('#email')) === 'dana@example.com' && (await page.inputValue('#dialCode')) === '+1');

  // J8 change upstream answers, prices recompute
  await fresh(); J = 'J8 change upstream';
  await start(); await name(); await contact(); await pick('yes'); await pick('rentals'); await pick('3–5'); await pick('1–2');
  w = await where(); check(J, 'ownership asked', w.q === 'ownership'); await pick('company');
  await goBackHeader(); await goBackHeader(); w = await where(); check(J, 'back to llcs', w.q === 'llcs');
  await skip(); const s8 = await st(); check(J, 'switching to no LLC clears ownership', s8.ownership === null && (await where()).q === 'year');
  await goBackHeader(); await goBackHeader(); await goBackHeader(); w = await where(); check(J, 'back to activity', w.q === 'activity');
  await pick('flips'); w = await where(); check(J, 'flips after rentals -> properties then deals', w.q === 'properties' && w.path.includes('deals'));
  check(J, 'properties answer kept', await page.$eval('.answer[data-answer="3–5"]', b => b.getAttribute('aria-pressed')) === 'true');
  await pick('3–5'); await pick('6–9'); await pick('1–2'); await pick('solo'); await multi(['sold']); await pick('help'); await pick('ssn'); await pick('3+');
  await plan('basic'); await add('property', 2); check(J, 'basic + 2 property = $939', (await totalText()) === '$939');
  await page.click('.checkout [data-action=back-to-plans]'); await page.waitForTimeout(500); await plan('medium');
  check(J, 'add-on qty kept across package change: $1,939', (await totalText()) === '$1,939', await totalText());
  await goBackHeader(); await page.waitForTimeout(500); w = await where(); check(J, 'header Back from checkout -> plans', w.page === 'pricing');
  await goBackHeader(); w = await where(); check(J, 'Back from pricing -> returns', w.q === 'returns');
  check(J, 'no errors', errors.length === 0, errors.join('|'));

  // J9 Masty behaviours
  await fresh(); J = 'J9 Masty';
  await start(); await page.waitForTimeout(550);
  let lg = await mlog(); check(J, 'intro once after Start (open-arms)', lg.length === 1 && lg[0].key === 'intro' && lg[0].pose === 'open-arms', JSON.stringify(lg));
  check(J, 'name inputs usable during intro (no modal)', await page.evaluate(() => { const r = document.getElementById('firstName').getBoundingClientRect(); const e = document.elementFromPoint(r.left + 10, r.top + 10); return e && e.id === 'firstName'; }));
  await name('Noa', 'Levi'); await page.waitForTimeout(550); lg = await mlog();
  check(J, 'greeting peek with first name', lg.at(-1).key === 'greeting' && lg.at(-1).pose === 'greeting-peek');
  const gt = await page.textContent('#mastyLive'); check(J, 'greeting announced to screen readers', gt.includes('Noa'), gt);
  await contact(); await pick('yes'); await page.waitForTimeout(550);
  const vis = await page.evaluate(() => document.getElementById('masty').classList.contains('is-on'));
  const t0 = Date.now(); await pick('mix'); const dt = Date.now() - t0; check(J, 'answer works while Masty is showing (non-blocking)', dt < 1500, `${vis} ${dt}ms`);
  await multi(['flips']); await pick('1–2'); await pick('1–2'); await pick('1–2'); await pick('solo'); await multi(['income']); await pick('ready'); await pick('ssn'); await pick('1'); await page.waitForTimeout(500);
  lg = await mlog(); const keys = lg.map(m => m.key);
  check(J, 'some answers have no reaction (mix, deals, year, returns)', !keys.includes('mix') && !keys.includes('deals') && !keys.includes('year') && !keys.includes('returns'), keys);
  const pm = lg.find(m => m.key === 'pricing');
  check(J, 'before packages: lightbulb (right corner per right-only rule, or slot)', pm && ['left', 'right'].includes(pm.side) && pm.pose === 'lightbulb', JSON.stringify(pm));
  await mastySafe(J, 'pricing nothing over cards');
  check(J, 'never more than one Masty on screen', await page.evaluate(() => document.querySelectorAll('#masty:not([hidden]) picture, .masty-slot picture, .masty-inline.is-on picture').length <= 1));
  await page.click('.price-footer [data-action=toggle-masty]'); await page.waitForTimeout(250);
  check(J, 'hide toggle hides dock', await page.evaluate(() => document.getElementById('masty').hidden));
  check(J, 'hide persisted in session', await page.evaluate(() => sessionStorage.getItem('tmMastyHidden') === '1'));
  await page.reload(); await start(); await page.waitForTimeout(550); lg = await mlog();
  check(J, 'hidden state survives navigation/reload', lg[0]?.shown === false && lg[0]?.reason === 'hidden', JSON.stringify(lg));
  check(J, 'toggle reads Show Masty', (await page.textContent('#app [data-action=toggle-masty] >> visible=true')).includes('Show Masty'));
  await page.click('#app [data-action=toggle-masty] >> visible=true'); check(J, 'can turn Masty back on', await page.evaluate(() => !window.__masty.hidden));
  // Esc dismiss + close button
  await name(); await page.waitForTimeout(550);
  if (await page.evaluate(() => document.getElementById('masty').classList.contains('is-on'))) { await page.keyboard.press('Escape'); await page.waitForTimeout(420); check(J, 'Esc dismisses bubble without navigating', (await page.evaluate(() => document.getElementById('masty').hidden)) && (await where()).q === 'contact'); }
  // auto-dismiss
  await contact(); await pick('no'); await page.waitForTimeout(5300); check(J, 'reaction auto-dismisses', await page.evaluate(() => document.getElementById('masty').hidden));
  // missing images
  await fresh({ blockMasty: true }); await start(); await page.waitForTimeout(400);
  await page.waitForTimeout(300);
  const miss = await page.evaluate(() => { const inl = document.querySelector('.masty-inline.is-on'); return inl ? { missing: !!inl.querySelector('picture.is-missing'), bubble: getComputedStyle(inl).opacity } : { missing: !!document.querySelector('#masty picture.is-missing'), bubble: getComputedStyle(document.querySelector('.masty-bubble')).opacity }; });
  const introFit = (await mlog())[0]?.shown;
  if (introFit) check(J, 'missing image hidden, text still shown', miss.missing && miss.bubble === '1', JSON.stringify(miss));
  else check(J, 'short screen: intro kept off controls, announced to screen readers', (await page.textContent('#mastyLive')).includes('Masty'));
  check(J, 'no script errors with missing art', errors.filter(e => !e.startsWith('NETWORK')).length === 0, errors.join('|'));
  // reduced motion
  await fresh({ reduced: true }); await start(); await page.waitForTimeout(150);
  const rm = await page.evaluate(() => { const inl = document.querySelector('.masty-inline.is-on'); return inl ? { on: true, tf: getComputedStyle(inl).transform } : { on: document.getElementById('masty').classList.contains('is-on'), tf: getComputedStyle(document.querySelector('.masty-figure')).transform }; });
  if ((await mlog())[0]?.shown) check(J, 'reduced motion: static appearance', rm.on && rm.tf === 'none', JSON.stringify(rm));
  await name(); await contact(); await pick('yes'); check(J, 'reduced motion: auto-advance still works', (await where()).q === 'activity');

  // J11 Option 03: left/right reactions
  // J13 sound
  await fresh(); J = 'J13 sound';
  check(J, 'sound toggle visible in header, >= 44px', await page.$eval('#soundBtn', b => b.offsetParent !== null && b.getBoundingClientRect().height >= 44));
  check(J, 'nothing plays before the first interaction', await page.evaluate(() => window.__sound.state === 'none' && !window.__sound.playing));
  await start(); await page.waitForTimeout(300);
  check(J, 'audio unlocked after the first click, no background music', await page.evaluate(() => !window.__sound.playing && window.__sound.state === 'running'));
  await page.click('#soundBtn'); await page.waitForTimeout(100);
  check(J, 'toggle mutes everything and says so', await page.evaluate(() => !window.__sound.on && !window.__sound.playing && document.getElementById('soundBtn').getAttribute('aria-pressed') === 'false'));
  await page.reload(); await page.waitForTimeout(200);
  check(J, 'mute is remembered', await page.evaluate(() => !window.__sound.on));
  await page.evaluate(() => localStorage.removeItem('tmSound'));
  check(J, 'no console errors or network requests', errors.length === 0, errors.join(' | '));
  await noOverflow(J, 'header with sound toggle');

  // J12 bottom-left Back + right-only Masty (default)
  await fresh(); J = 'J12 bottom Back';
  await start(); await name(); await contact(); await pick('yes'); await page.waitForTimeout(700);
  check(J, 'bottom-left Back on questions', await page.isVisible('.muted-foot .foot-back'));
  const fb = await page.$eval('.muted-foot .foot-back', b => { const r = b.getBoundingClientRect(); return { h: r.height, x: r.left, w: innerWidth }; });
  check(J, 'bottom Back is >= 44px and on the left', fb.h >= 44 && fb.x < fb.w / 3, JSON.stringify(fb));
  await mastySafe(J, 'with bottom Back');
  const qa1 = (await where()).q; await page.click('.muted-foot .foot-back'); await page.waitForTimeout(150);
  check(J, 'bottom Back goes back like the header Back', (await where()).q === 'history' && qa1 === 'activity', qa1 + '->' + (await where()).q);
  check(J, 'answer kept after bottom Back', (await st()).history === 'yes');
  await pick('no'); await pick('flips'); await page.waitForTimeout(700);
  const sidesR = (await mlog()).filter(m => m.shown && !m.inline && !m.slot).map(m => m.side); check(J, 'Masty uses the right corner only', sidesR.every(x => x === 'right'), sidesR.join(','));
  check(J, 'no console errors', errors.length === 0, errors.join(' | '));

  await fresh({ query: '?sides=both' }); J = 'J11 Option 03 sides (left and right kept behind ?sides=both)';
  const expect = { intro: ['left', 'open-arms'], greeting: ['right', 'greeting-peek'], history: ['right', 'thumbs-up'], activity: ['left', 'thinking'], properties: ['right', 'ok'], llcs: ['left', 'reassuring'], ownership: ['right', 'checklist'], books: ['left', 'wave'], taxId: ['right', 'ok'] };
  const geo = async () => page.evaluate(() => { const el = document.getElementById('masty'); if (el.hidden || !el.classList.contains('is-on')) return null; const f = el.querySelector('.masty-figure').getBoundingClientRect(), b = el.querySelector('.masty-bubble').getBoundingClientRect(); const sh = window.__masty.shape().fig; return { side: el.dataset.side, fl: f.left, fr: f.right, bl: b.left, br: b.right, fw: Math.max(...sh.map(r => r.right)) - Math.min(...sh.map(r => r.left)), vw: innerWidth, fh: Math.min(innerHeight, f.bottom) - Math.max(0, f.top), vh: innerHeight, tail: getComputedStyle(el.querySelector('.masty-bubble'), '::after').left }; });
  const seen = [];
  const watch = async k => { const g = await geo(); if (!g) return; seen.push(k + ':' + g.side);
    check(J, `${k}: Masty on its corner (${g.side})`, g.side === 'right' ? g.fr >= g.vw - 30 : g.fl <= 30, JSON.stringify(g));
    check(J, `${k}: bubble toward the centre, tail at Masty`, g.side === 'right' ? (g.br <= g.fl + 12 && g.tail !== '-7px') : (g.bl >= g.fr - 12 && g.tail === '-7px'), JSON.stringify(g));
    check(J, `${k}: Masty about a third of the screen (desktop) / half on phones`, g.fw <= g.vw * (g.vw > 760 ? .335 : .52), g.fw); };
  await start(); await page.waitForTimeout(700); await watch('intro'); await mastySafe(J, 'intro');
  await name(); await page.waitForTimeout(700); await watch('greeting'); await mastySafe(J, 'greeting');
  await contact();
  for (const [k, a] of [['history', 'yes'], ['activity', 'rentals'], ['properties', '3–5'], ['llcs', '1–2'], ['ownership', 'solo']]) { await pick(a); await page.waitForTimeout(700); await watch(k); await mastySafe(J, k); await noOverflow(J, k); }
  // flicker / double: sample during a switch from one reaction to the next
  const samples = await page.evaluate(async () => { const out = []; document.querySelector('.answer[data-answer="income"]').click(); document.querySelector('[data-action=continue-multi]').click(); const t = performance.now(); while (performance.now() - t < 900) { await new Promise(r => requestAnimationFrame(r)); out.push(document.querySelectorAll('#masty:not([hidden]) picture, .masty-slot picture, .masty-inline.is-on picture').length); } return out; });
  check(J, 'no double Masty during a switch', Math.max(...samples) <= 1, samples.join(''));
  const flips = samples.reduce((n, v, i) => n + (i && v !== samples[i - 1] ? 1 : 0), 0); check(J, 'no flicker (at most one out and one in)', flips <= 2, samples.join(''));
  await pick('ready'); await page.waitForTimeout(700); await watch('books');
  lg = await mlog();
  for (const m of lg) if (expect[m.key]) check(J, `map: ${m.key} -> ${expect[m.key].join(' ')}`, m.side === expect[m.key][0] && m.pose === expect[m.key][1], m.side + ' ' + m.pose);
  const sides = lg.filter(m => m.variant === 'reaction').map(m => m.side); check(J, 'reaction sides alternate', sides.every((s, i) => !i || s !== sides[i - 1]), sides.join(','));
  // next question stays interactive and Back works while Masty is visible
  await pick('ssn'); await page.waitForTimeout(650);
  const up = await page.evaluate(() => document.getElementById('masty').classList.contains('is-on') || !!document.querySelector('.masty-inline.is-on'));
  const q0 = (await where()).q; await goBackHeader(); await page.waitForTimeout(150); const q1 = (await where()).q;
  check(J, 'Back works while Masty is visible', q1 !== q0 && q1 === 'taxId', `${up} ${q0}->${q1}`);
  check(J, 'Masty leaves when you go back', await page.evaluate(() => !document.getElementById('masty').classList.contains('is-on')));
  check(J, 'no console errors', errors.length === 0, errors.join(' | '));
  // reduced motion: no running animations on Masty
  await fresh({ reduced: true }); await start(); await page.waitForTimeout(150); await name(); await page.waitForTimeout(120);
  check(J, 'reduced motion: Masty appears without animation', await page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#masty,.masty-inline')).length === 0));

  // J10 co-brand + target sizes
  await fresh({ query: '?partner=1' }); J = 'J10 responsive + co-brand';
  check(J, 'partner placeholder visible', await page.isVisible('.partner-mark'));
  check(J, 'partner label', vp.width <= 760 || (await page.textContent('#partnerLabel')) === 'PARTNER EXPERIENCE');
  await noOverflow(J, 'partner welcome'); await shot('10-partner-welcome');
  await start(); await page.waitForTimeout(500); await noOverflow(J, 'partner name');
  const small = await page.$$eval('#app button, #backBtn', n => n.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.className || b.id)); check(J, 'buttons >= 44px tall on name screen', small.length === 0, small);
  await page.click('[data-action=mode-standard]').catch(() => {});
  await fresh({ query: '?stage=pricing' }); await page.waitForTimeout(500);
  const small2 = await page.$$eval('#app button', n => n.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.className)); check(J, 'pricing buttons >= 44px', small2.length === 0, small2);
  const logo = await page.$eval('.brand img', i => i.getBoundingClientRect().width); check(J, 'logo lockup >= 110px wide', logo >= 110, logo);
  // JV Vortex moment between the last question and the packages
  for (const mode of ['play', 'skip', 'reduced']) {
    await fresh({ vortex: true, reduced: mode === 'reduced' }); J = 'JV vortex ' + mode;
    await start(); await name(); await contact(); await pick('yes'); await pick('rentals'); await pick('1–2'); await pick('1–2'); await pick('solo'); await multi(['income']); await pick('ready'); await pick('ssn');
    const t0 = Date.now(); await page.click('.answer[data-answer="1"]'); await page.waitForFunction(() => window.__tm.page !== 'question', null, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(60);
    const v = await page.evaluate(() => { const o = document.querySelector('.vortex'), vid = o && o.querySelector('video'); return { on: !!o, kind: vid && vid.dataset.kind, page: window.__tm.page, focus: document.activeElement && document.activeElement.className, cover: o ? getComputedStyle(o).position + ' ' + Math.round(o.getBoundingClientRect().width) + 'x' + Math.round(o.getBoundingClientRect().height) : '' }; });
    check(J, 'packages page is ready underneath at once', v.page === 'pricing', v.page);
    if (mode === 'reduced') { check(J, 'reduced motion: no clip at all', !v.on, JSON.stringify(v)); continue; }
    check(J, 'clip overlay shown full screen', v.on && v.cover === `fixed ${vp.width}x${vp.height}`, JSON.stringify(v));
    check(J, 'right clip for the screen shape', v.kind === (vp.height > vp.width * 1.05 ? 'mobile' : 'desktop'), v.kind);
    check(J, 'Skip button has keyboard focus', v.focus === 'vortex-skip', v.focus);
    const sk = await page.$eval('.vortex-skip', b => { const r = b.getBoundingClientRect(); return { h: r.height, inView: r.top >= 0 && r.right <= innerWidth }; }); check(J, 'Skip is a 44px target in view', sk.h >= 44 && sk.inView, JSON.stringify(sk));
    let tEsc = 0; if (mode === 'skip') { tEsc = Date.now(); await page.keyboard.press('Escape'); }
    else { const t = await page.evaluate(() => new Promise(r => setTimeout(() => r(document.querySelector('.vortex video').currentTime), 700))); check(J, 'clip is actually playing', t > 0.2, t); }
    await page.waitForFunction(() => !document.querySelector('.vortex'), null, { timeout: 8000 }).catch(() => {});
    const dt = Date.now() - (mode === 'skip' ? tEsc : t0);
    check(J, mode === 'skip' ? 'Esc skips at once (<900ms)' : 'clip ends by itself within 4.5s of the answer', mode === 'skip' ? dt < 900 : dt < 4500, dt + 'ms');
    await page.waitForTimeout(700);
    const lg = await mlog(); const pm = lg.filter(m => m.key === 'pricing');
    check(J, 'Masty pricing moment comes after the clip, once', pm.length === 1, JSON.stringify(pm));
    await noOverflow(J, 'packages after clip'); await mastySafe(J, 'packages after clip');
    const st0 = await where(); check(J, 'still on packages after the clip', st0.page === 'pricing', JSON.stringify(st0));
    await plan('basic'); check(J, 'packages usable after clip', (await totalText()) === '$783', await totalText());
    if (mode === 'play') { await page.click('[data-action=back-to-plans]'); await page.waitForTimeout(400); await page.click('[data-action=foot-back]').catch(() => {}); await page.waitForTimeout(400); await pick('1'); await page.waitForTimeout(150); check(J, 'plays only once per visit', !(await page.$('.vortex'))); }
    check(J, 'no console errors', errors.length === 0, errors.join(' | '));
  }
}
await browser.close();
const pass = results.filter(r => r.ok).length;
fs.writeFileSync(OUT + '/results.json', JSON.stringify({ pass, total: results.length, results }, null, 1));
fs.writeFileSync(OUT + '/transcript.json', JSON.stringify(transcript, null, 1));
console.log(`PASS ${pass}/${results.length}`);
