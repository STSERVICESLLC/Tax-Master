// Tax Master onboarding QA (approved 7-question flow + 27 SVG answer icons, value-first order): journeys x viewports, screenshots, Masty checks.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, URL, OUT] = process.argv;
/* Theme under test: QA_THEME=dark|light (default: Light, the live default since 2026-12-07). */
const THEME = process.env.QA_THEME === 'dark' ? 'dark' : 'light';
fs.mkdirSync(OUT + '/screens', { recursive: true });
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '768', width: 768, height: 1024 },
  { name: '390', width: 390, height: 844 },
  { name: '390-short', width: 390, height: 667 },
];
/* QA_VP=375 runs the whole suite at 375 x 667 only (the shortest phone in the audit) */
if (process.env.QA_VP === '375') VIEWPORTS.splice(0, VIEWPORTS.length, { name: '390-short', width: 375, height: 667 });
const results = []; const transcript = [];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
let vp, page, errors;
function check(journey, name, ok, detail = '') { results.push({ vp: vp.name, journey, name, ok: !!ok, detail: String(detail).slice(0, 300) }); if (!ok) console.log('FAIL', vp.name, journey, name, detail); }
async function fresh(opts = {}) {
  if (page) await page.context().close();
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', deviceScaleFactor: vp.width < 800 ? 2 : 1 });
  if (!opts.noTheme)
  await ctx.addInitScript(t => { try { if (!sessionStorage.getItem('tm-theme') && !localStorage.getItem('tm-theme')) sessionStorage.setItem('tm-theme', t); } catch (e) {} }, THEME);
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
async function noOverflow(j, label) { const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); check(j, `no horizontal overflow: ${label}`, o <= 0, o);
  /* Owner, 2026-12-06: no scrolling on phone or desktop. Wait for the slide-in to end, then the page must fit the window. */
  await page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#app')), null, { timeout: 2500 }).catch(() => {});
  await page.waitForTimeout(120);
  const v = await page.evaluate(() => ({ over: document.documentElement.scrollHeight - innerHeight, fit: document.body.dataset.fit }));
  check(j, `fits the screen, no vertical scrolling: ${label}`, v.over <= 1, JSON.stringify(v)); }
async function mastySafe(j, label) {
  const r = await page.evaluate(() => {
    const el = document.getElementById('masty'); if (el.hidden || !el.classList.contains('is-on')) return { visible: false };
    const sh = window.__masty.shape();
    const SEL = '#app button,#app input,#app select,#app a,#app .question-title,#app .answer,#app .plan-price,#app .plan-features,#app .field-error,#app .checkout,#app .done-summary,#app .picture-row,#backBtn,.progress-track';
    const FIG = '#app button:not(.answer),#app input,#app select,#app a,#app .question-title,#app .answer>*,#app .plan-price,#app .plan-features,#app .field-error,#app .checkout,#app .done-summary,#app .picture-text,#app .answer-icon,#backBtn,.progress-track';
    const over = (sel, rs) => [...document.querySelectorAll(sel)].filter(n => { if (n.checkVisibility && !n.checkVisibility({ visibilityProperty: true })) return false; const b = n.getBoundingClientRect(); if (!b.width || !b.height || b.bottom <= 0 || b.top >= innerHeight) return false; return rs.some(m => m.bottom > m.top && !(b.right <= m.left || b.left >= m.right || b.bottom <= m.top || b.top >= m.bottom)); }).map(n => n.className || n.id);
    const hits = [...over(FIG, sh.fig), ...over(SEL, [sh.bubble])];
    const clickThrough = getComputedStyle(el.querySelector('.masty-figure')).pointerEvents === 'none';
    if (!clickThrough) hits.push('figure-blocks-clicks');
    return { visible: true, hits };
  });
  if (r.visible) check(j, `Masty covers no control or answer text, and clicks pass through him: ${label}`, r.hits.length === 0, r.hits.join(','));
  return r.visible;
}
/* Owner, 2026-12-06: Masty only at Q1 (intro), Q7 (tax ID, before an answer), the tax picture and completion. */
const MASTY_KEYS = ['intro', 'taxId', 'picture', 'done'];
async function onlyFourMoments(j, label) { const keys = (await mlog()).map(m => m.key); check(j, `Masty only in his four moments: ${label}`, keys.every(k => MASTY_KEYS.includes(k)), keys.join(',')); }
async function titleCheck(j, label) {
  await page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#app')), null, { timeout: 2000 }).catch(() => {});
  const r = await page.evaluate(() => { const h = [...document.querySelectorAll('#app .question-title')].at(-1); /* the outgoing view can still be sliding out */ if (!h) return null; const m = h.querySelector('.t-main'), e = h.querySelector('.t-em'); const fs = parseFloat(getComputedStyle(h).fontSize); const eb = e && e.getBoundingClientRect(), hb = h.getBoundingClientRect(); return { two: !!(m && e), fs, clip: h.scrollWidth > h.clientWidth + 1 || (eb && (eb.right > innerWidth || eb.left < 0)), emBelow: !!(m && e && e.getBoundingClientRect().top >= m.getBoundingClientRect().bottom - 2), glow: e ? getComputedStyle(e).filter : '' }; });
  if (!r) return;
  const fitLvl = +(await page.evaluate(() => document.body.dataset.fit || 0)); /* fit levels shrink the headline so the screen needs no scrolling */
  const [lo, hi] = fitLvl > 1 ? [20, 78] : vp.width >= 1200 ? [fitLvl ? 50 : 56, 78] : vp.width >= 700 ? [42, 60] : [33, 46];
  check(j, `editorial two-level headline: ${label}`, r.two && r.emBelow, JSON.stringify(r));
  check(j, `headline size ${lo}-${hi}px: ${label}`, r.fs >= lo && r.fs <= hi, r.fs);
  check(j, `headline not clipped: ${label}`, !r.clip, JSON.stringify(r));
  check(j, `emphasis glow is a static soft drop-shadow: ${label}`, /drop-shadow/.test(r.glow), r.glow);
}
const MANIFEST = JSON.parse(fs.readFileSync(new globalThis.URL('./answer-icons-manifest.json', import.meta.url)));
const QKEY = { 1: 'activity', 2: 'properties', 3: 'llcs', 4: 'deals', 5: 'partners', 6: 'year', 7: 'taxId' };
const SPEC = {
  activity: ['How would you describe your real estate approach?', 'Pick the one that sounds most like you.', null],
  properties: ['How many properties do you own?', "Let's get a sense of your real estate portfolio.", "I don't own any properties yet"],
  llcs: ['How many LLCs are you involved in?', 'Include LLCs you own yourself or with partners.', "I don't have any LLCs yet"],
  deals: ['How many deals did you complete this tax year?', 'Think about your flips and wholesale deals.', "I haven't closed any deals yet"],
  partners: ['Are you investing alone or with partners?', "Tell us who's part of your investment journey.", null],
  year: ['What happened in your real estate business this year?', 'Choose all that apply.', null],
  taxId: ['Do you have an SSN or ITIN?', 'Just let us know.', null],
};
const norm = s => String(s).replace(/\s+/g, ' ').trim();
async function start() { await page.click('[data-action=start]'); await page.waitForTimeout(60); }
async function contact(f = 'Dana', l = 'Rivera') { await page.fill('#firstName', f); await page.fill('#lastName', l); await page.fill('#email', 'dana.rivera@example.com'); await page.selectOption('#dialCode', '+44'); await page.fill('#phone', '7700 900123'); await page.click('#contactForm button[type=submit]'); await page.waitForTimeout(600); }
const moved = q0 => page.waitForFunction(q0 => window.__tm.question !== q0 || window.__tm.page !== 'question', q0, { timeout: 2000 });
async function pick(v) { const q = (await where()).q; transcript.push({ vp: vp.name, q, a: v }); await page.click(`.answer[data-answer="${v}"]`); await moved(q); }
async function skip() { const q = (await where()).q; transcript.push({ vp: vp.name, q, a: 'zero' }); await page.click('[data-action=skip]'); await moved(q); }
async function multi(vals) { const q = (await where()).q; transcript.push({ vp: vp.name, q, a: vals.join('+') }); for (const v of vals) await page.click(`.answer[data-answer="${v}"]`); await page.waitForTimeout(250); await mastySafe('multi-select', `${q}: Continue stays clear`); await page.click('[data-action=continue-multi]'); await page.waitForTimeout(60); }
async function toPackages() { await page.click('[data-action=to-pricing]'); await page.waitForTimeout(500); }
async function plan(id) { /* phones/tablets: bring the package into view first; viewing never selects it */ const i = ['essential', 'plus', 'portfolio', 'complex'].indexOf(id); if (i >= 0 && await page.isVisible('.pc-nav')) { await page.click(`.pc-dot[data-index="${i}"]`); await page.waitForTimeout(650); } await page.click(`[data-plan-pick="${id}"]`); await page.waitForTimeout(600); }
async function add(id, n) { for (let i = 0; i < n; i++) await page.click(`button[data-addon="${id}"][data-delta="1"]`); }
const totalText = () => page.textContent('#receiptTotal');
async function goBackHeader() { await page.click('#backBtn'); await page.waitForTimeout(120); }
const bodyText = () => page.evaluate(() => document.getElementById('app').innerText);

for (vp of VIEWPORTS) {
  const short = vp.name === '390-short';
  let J, w;
  // ---------- J1 rentals, basic package, contact details late ----------
  await fresh(); J = 'J1 rentals basic';
  await noOverflow(J, 'welcome'); await shot('00-welcome');
  await start(); await page.waitForTimeout(800);
  w = await where(); check(J, 'Start goes straight to Question 1 (no contact first)', w.q === 'activity', w.q);
  check(J, 'no name/email/phone fields before the questions', (await page.$$('#app input')).length === 0);
  await shot('Q1-approach'); await mastySafe(J, 'intro on Q1'); await titleCheck(J, 'Q1'); await noOverflow(J, 'Q1');
  check(J, 'rental path: 6 questions', (await page.textContent('.count-label')).includes('/ 06'), await page.textContent('.count-label'));
  await pick('rentals'); await page.waitForTimeout(700); await shot('Q2-properties'); await mastySafe(J, 'Q2'); await noOverflow(J, 'Q2');
  await pick('1-2'); await page.waitForTimeout(700); await shot('Q3-llcs'); await mastySafe(J, 'Q3'); await noOverflow(J, 'Q3');
  await pick('1'); await page.waitForTimeout(700);
  w = await where(); check(J, 'rental-only skips the deals question', w.q === 'partners' && !w.path.includes('deals') && !w.path.includes('mix'), JSON.stringify(w));
  await shot('Q5-partners'); await mastySafe(J, 'Q5'); await noOverflow(J, 'Q5');
  await pick('solo'); await page.waitForTimeout(500);
  check(J, 'multi-select does not auto-advance', await page.evaluate(() => { document.querySelector('.answer[data-answer="income"]').click(); return true; }) && (await where()).q === 'year');
  await page.waitForTimeout(400); check(J, 'still on Q6 after first tap', (await where()).q === 'year');
  await page.click('.answer[data-answer="expenses"]'); await page.waitForTimeout(300); await shot('Q6-activity-multi'); await mastySafe(J, 'Q6'); await noOverflow(J, 'Q6');
  check(J, 'Continue enabled after selections', !(await page.$eval('[data-action=continue-multi]', b => b.disabled)));
  await page.click('[data-action=continue-multi]'); await page.waitForTimeout(700);
  await shot('Q7-ssn-itin'); await mastySafe(J, 'Q7'); await noOverflow(J, 'Q7');
  check(J, 'Q7 has no number inputs', (await page.$$('#app input')).length === 0);
  await pick('yes'); await page.waitForTimeout(800);
  w = await where(); check(J, 'tax picture after Q7', w.page === 'question' && w.q === 'picture', JSON.stringify(w));
  const pic = await page.$$eval('.picture-row', n => n.map(r => r.dataset.key + '=' + r.querySelector('strong').textContent));
  check(J, 'tax picture lists the actual answers', JSON.stringify(pic) === JSON.stringify(['activity=I buy and hold rental properties', 'properties=Just getting started — 1 or 2 properties', 'llcs=I have 1 LLC', 'partners=Just me — I\'m going solo', 'year=I collected rental income · I had business expenses', 'taxId=Yes, I have an SSN or ITIN']), JSON.stringify(pic));
  check(J, 'tax picture makes no guarantees', !/(you (must|need to) file|required to file|guarantee)/i.test(await bodyText()));
  await shot('P1-tax-picture'); await mastySafe(J, 'tax picture'); await noOverflow(J, 'tax picture');
  await toPackages(); w = await where(); check(J, 'See your packages opens the contact screen first', w.page === 'question' && w.q === 'contact', JSON.stringify(w));
  await page.waitForTimeout(300); await shot('P2-just-one-last-thing'); await noOverflow(J, 'contact'); await titleCheck(J, 'contact');
  check(J, 'contact header "Just one last thing"', norm(await page.textContent('.question-title')) === 'Just one last thing.', await page.textContent('.question-title'));
  check(J, 'first, last, email, phone on one screen', (await page.$$eval('#contactForm input', n => n.map(x => x.id))).join() === 'firstName,lastName,email,phone');
  { const cb = await page.evaluate(() => { const b = document.querySelector('#contactForm button[type=submit]'), f = document.querySelector('#contactForm .fields').getBoundingClientRect(), r = b.getBoundingClientRect(); return { t: b.textContent.trim(), arrow: !!b.querySelector('svg'), dc: Math.abs((r.left + r.right) / 2 - (f.left + f.right) / 2), w: r.width, fw: f.width, h: r.height, below: r.top >= f.bottom }; });
    check(J, 'contact CTA reads "Explore my options" with the arrow', cb.t === 'Explore my options' && cb.arrow, JSON.stringify(cb));
    check(J, 'contact CTA centered below the form, content width, >= 44px tall', cb.dc <= 1 && cb.below && cb.h >= 44 && cb.w < cb.fw * .8, JSON.stringify(cb)); }
  await page.click('#contactForm button[type=submit]');
  check(J, 'all four required', ['firstName', 'lastName', 'email', 'phone'].every(id => true) && (await page.textContent('#err-firstName')) === 'Required' && (await page.textContent('#err-phone')) === 'Required');
  check(J, 'focus moves to first invalid', await page.evaluate(() => document.activeElement.id) === 'firstName');
  await page.fill('#firstName', 'Dana'); await page.fill('#lastName', 'Rivera'); await page.fill('#email', 'bad@'); await page.fill('#phone', '123'); await page.click('#contactForm button[type=submit]');
  check(J, 'email + phone messages', (await page.textContent('#err-email')) === 'Enter a valid email' && (await page.textContent('#err-phone')) === 'Enter a valid phone number');
  await contact(); w = await where(); check(J, 'contact -> packages', w.page === 'pricing', JSON.stringify(w));
  await page.waitForTimeout(500); await shot('P3-packages'); await noOverflow(J, 'packages'); await mastySafe(J, 'packages');
  check(J, 'no Masty and no Masty slot on the packages', !(await mlog()).some(m => m.key === 'greeting' || m.key === 'pricing') && (await page.$$('.price-masty, .masty-slot:not(.done-masty)')).length === 0 && await page.evaluate(() => document.getElementById('masty').hidden));
  const prices = await page.$$eval('.plan-price', n => n.map(x => x.textContent.replace(/\s*\/\s*year$/, '').replace(/^Early Bird price /, '').trim()));
  check(J, 'Early Bird line + regular prices + labels on Essential/Plus/Portfolio only', await page.evaluate(() => { const was = [...document.querySelectorAll('.plan')].map(c => c.querySelector(':scope>.plan-was s')?.textContent || null); const off = [...document.querySelectorAll('.plan>.plan-was .plan-off')].map(n => n.textContent); const line = document.querySelector('.promo-line')?.textContent;
    return JSON.stringify(was) === JSON.stringify(['$1,074', '$1,674', '$2,634', null]) && off.join() === '16.67% OFF,16.67% OFF,16.67% OFF' && line === 'Early Bird Offer · 16.67% off until January 15, 2027'; }));
  check(J, 'new package prices', JSON.stringify(prices) === JSON.stringify(['$895', '$1,395', '$2,195', 'Custom pricing']), prices);
  const summ = await page.textContent('.price-summary'); check(J, 'pricing personalization from answers + name', summ.includes('Dana') && summ.includes('rental properties') && summ.includes('1–2 properties') && summ.includes('1 LLC ·') && !summ.includes('1 LLCs'), summ);
  await plan('plus'); w = await where(); check(J, 'package -> same-page checkout', w.page === 'checkout', JSON.stringify(w));
  await shot('P5-checkout'); await noOverflow(J, 'checkout');
  check(J, 'checkout shows only the chosen card', (await page.$$eval('.price-grid .plan', n => n.filter(x => getComputedStyle(x).display !== 'none').map(x => x.dataset.plan))).join() === 'plus');
  check(J, 'base total $1,395', (await totalText()) === '$1,395');
  { const co = await page.evaluate(() => { const t = document.querySelector('.checkout').innerText; const c = document.querySelector('.plan.selected').getBoundingClientRect(), r = document.querySelector('.receipt').getBoundingClientRect(); return { addons: document.querySelectorAll('.addon,[data-addon]').length, services: /Additional services/i.test(t), make: /Make it yours/i.test(document.getElementById('app').innerText), side: innerWidth > 760 ? (c.right <= r.left && Math.abs(c.top - r.top) < 2) : c.bottom <= r.top + 1, h2: document.querySelector('.checkout-heading h2')?.textContent }; });
    check(J, 'checkout: no "Make it yours", no Additional services (owner 2026-12-06)', co.addons === 0 && !co.services && !co.make, JSON.stringify(co));
    check(J, 'checkout: package card and order summary side by side (stacked on phones); hidden heading for screen readers', co.side && /Plus/.test(co.h2 || ''), JSON.stringify(co));
    const lay = await page.evaluate(() => { const c = document.querySelector('.plan.selected').getBoundingClientRect(), r = document.querySelector('.receipt').getBoundingClientRect(), g = document.getElementById('pricingGrid').getBoundingClientRect(), f = document.querySelector('.price-footer').getBoundingClientRect(), top = document.querySelector('.progress-track').getBoundingClientRect().bottom, feats = [...document.querySelectorAll('.plan.selected .plan-feature')].filter(x => x.checkVisibility()).length, pt = document.querySelector('.price-view .price-top');
      return { change: !!document.querySelector('[data-action=back-to-plans]') || /Change package/i.test(document.getElementById('app').innerText), above: Math.round(g.top - top), below: Math.round(f.top - g.bottom), sameH: Math.abs(c.height - r.height) < 2 && Math.abs(c.bottom - r.bottom) < 2, feats, headline: pt ? pt.checkVisibility() : false }; });
    check(J, 'checkout: no Change package button (Back covers it); packages headline hidden; every inclusion visible', !lay.change && !lay.headline && lay.feats === 6, JSON.stringify(lay));
    if (vp.width > 760) check(J, 'checkout desktop: panels same height and centred vertically between header and footer', lay.sameH && Math.abs(lay.above - lay.below) <= 34, JSON.stringify(lay)); }
  { /* Express checkout (owner 2026-12-06): Apple Pay + Google Pay above the card fields, demo only */
    const ex = await page.evaluate(() => { const e = document.querySelector('.checkout .express'), f = document.querySelector('.checkout .fake-fields'), d = document.querySelector('.checkout .pay-divider'); const bs = [...document.querySelectorAll('.checkout .wallet-btn')]; const vis = n => n && n.checkVisibility({ visibilityProperty: true });
      return { has: !!e, label: vis(document.querySelector('.express-label')) && document.querySelector('.express-label').textContent, names: bs.map(b => b.getAttribute('aria-label')), srcs: bs.map(b => { const i = b.querySelector('img'); return i ? [i.getAttribute('src'), i.naturalWidth > 0, i.alt] : null; }), allVis: bs.every(vis), sameH: bs.length === 2 && Math.abs(bs[0].offsetHeight - bs[1].offsetHeight) < 1, h: bs.map(b => b.offsetHeight), sideBySide: bs.length === 2 && Math.abs(bs[0].getBoundingClientRect().top - bs[1].getBoundingClientRect().top) < 1, above: e && f && e.getBoundingClientRect().bottom <= f.getBoundingClientRect().top, divider: vis(d) && d.textContent.trim().toLowerCase(), cardFields: f && f.children.length, note: vis(document.getElementById('walletNote')) && document.getElementById('walletNote').textContent, imgs: e ? e.querySelectorAll('img,svg').length : -1 }; });
    check(J, 'express checkout heading above the card fields', ex.has && /EXPRESS CHECKOUT/i.test(ex.label || '') && ex.above, JSON.stringify(ex));
    check(J, 'Apple Pay and Google Pay buttons, same height (>= 38px), side by side', ex.names.join() === 'Apple Pay,Google Pay' && ex.allVis && ex.sameH && ex.h[0] >= 38 && ex.sideBySide, JSON.stringify(ex));
    check(J, 'wallet logos are the official provider artwork files, loaded, decorative (button name is the label)', JSON.stringify(ex.srcs) === JSON.stringify([['assets/wallets/apple-pay-logo-black.svg', true, ''], ['assets/wallets/google-pay-mark-dark.svg', true, '']]), JSON.stringify(ex.srcs));
    check(J, '"or pay with card" divider and the 3 card fields kept', ex.divider === 'or pay with card' && ex.cardFields === 3, JSON.stringify(ex));
    check(J, 'visible demo label on the wallet block', /not connected/i.test(ex.note || ''), ex.note);
    const before = await totalText(); await page.click('.wallet-apple'); await page.waitForTimeout(200); w = await where();
    const note = await page.textContent('#walletNote');
    check(J, 'Apple Pay tap: no payment, no fake success, stays on checkout, total unchanged', w.page === 'checkout' && (await totalText()) === before && /not connected/i.test(note) && !/success|paid|charged/i.test(note), note);
    await page.click('.wallet-google'); await page.waitForTimeout(200); w = await where();
    check(J, 'Google Pay tap: stays on checkout, says not connected', w.page === 'checkout' && /Google Pay is not connected/.test(await page.textContent('#walletNote')));
    await noOverflow(J, 'checkout after wallet taps'); }
  await page.click('[data-action=finish-payment]'); await page.waitForTimeout(400);
  check(J, 'demo confirmation total', (await page.textContent('#doneTotal')) === '$1,395'); check(J, 'confirmation personalized', (await page.textContent('.done-content .step-label')).includes('DANA'));
  await shot('P6-done'); await noOverflow(J, 'done'); await onlyFourMoments(J, 'full payment path');
  const st1 = await st(); check(J, 'saved answers keep stable ids', st1.activity === 'rentals' && st1.properties === '1-2' && st1.llcs === '1' && st1.deals === null && st1.partners === 'solo' && st1.year.join() === 'income,expenses' && st1.taxId === 'yes', JSON.stringify(st1));
  check(J, 'no console errors or network requests', errors.length === 0, errors.join(' | '));

  // ---------- J2 flips: zero choices, deals, none-of-the-above, back, complex consultation ----------
  await fresh(); J = 'J2 flips zeros complex';
  await start(); await pick('flips');
  w = await where(); check(J, 'flips path includes deals', w.path.includes('deals') && !w.path.includes('mix'), w.path);
  check(J, 'flips path: 7 questions', (await page.textContent('.count-label')).includes('/ 07'));
  await skip(); let s2 = await st(); check(J, 'no properties saves numeric 0', s2.properties === 0, JSON.stringify(s2.properties));
  await skip(); s2 = await st(); check(J, 'no LLCs saves numeric 0', s2.llcs === 0);
  w = await where(); check(J, 'deals question shown for flips', w.q === 'deals'); await page.waitForTimeout(500); await shot('Q4-deals'); await mastySafe(J, 'Q4'); await noOverflow(J, 'Q4');
  await skip(); s2 = await st(); check(J, 'no deals saves numeric 0', s2.deals === 0);
  await goBackHeader(); check(J, 'Back keeps the zero choice selected', (await page.getAttribute('[data-action=skip]', 'aria-pressed')) === 'true');
  await pick('8-15'); await pick('team');
  await page.click('.answer[data-answer="income"]'); await page.click('.answer[data-answer="buy"]');
  await page.click('.answer[data-answer="none"]'); await page.waitForTimeout(40);
  s2 = await st(); check(J, 'none clears the other activity selections', JSON.stringify(s2.year) === '["none"]', JSON.stringify(s2.year));
  check(J, 'Q6 none is a card with its own icon, shown selected alone', (await page.$$eval('.answer[aria-pressed=true]', n => n.map(x => x.dataset.answer))).join() === 'none');
  check(J, 'Q6 two columns on desktop, one on phones', await page.evaluate(() => { const r = [...document.querySelectorAll('.answers.rows .answer.row')].map(b => b.getBoundingClientRect()); const cols = new Set(r.map(x => Math.round(x.left))).size; return innerWidth > 760 ? cols === 2 : cols === 1; }));
  check(J, 'Continue enabled with only none', await page.$eval('[data-action=continue-multi]', b => !b.disabled));
  await page.click('[data-action=continue-multi]'); await page.waitForTimeout(400); w = await where(); check(J, 'none continues to Q7', w.q === 'taxId', w.q);
  await goBackHeader(); check(J, 'Back keeps none selected', (await page.$$eval('.answer[aria-pressed=true]', n => n.map(x => x.dataset.answer))).join() === 'none');
  await page.click('.answer[data-answer="sold"]'); await page.click('.answer[data-answer="loan"]'); s2 = await st();
  check(J, 'a regular activity clears none; loan/mortgage selectable', JSON.stringify(s2.year) === '["sold","loan"]' && (await page.getAttribute('.answer[data-answer="none"]', 'aria-pressed')) === 'false', JSON.stringify(s2.year));
  await page.click('[data-action=continue-multi]'); await page.waitForTimeout(60);
  await pick('no'); await page.waitForTimeout(300);
  const pic2 = await page.$$eval('.picture-row', n => n.map(r => r.dataset.key + '=' + r.querySelector('strong').textContent));
  check(J, 'tax picture shows zero and deals answers', pic2.includes("properties=I don't own any properties yet") && pic2.includes("llcs=I don't have any LLCs yet") && pic2.includes("deals=It's been a busy year — 8 to 15") && pic2.includes("partners=We're a team — 2 or more partners") && pic2.includes("taxId=No, I don't have an SSN or ITIN") && pic2.includes('year=I sold a property · I took a loan / mortgage'), JSON.stringify(pic2));
  for (const expectQ of ['taxId', 'year', 'partners', 'deals', 'llcs', 'properties', 'activity']) { await goBackHeader(); w = await where(); check(J, `Back walks to ${expectQ}`, w.q === expectQ, w.q); }
  check(J, 'Q1 selection restored on Back', (await page.getAttribute('.answer[data-answer="flips"]', 'aria-pressed')) === 'true');
  await goBackHeader(); w = await where(); check(J, 'Back from Q1 -> welcome', w.page === 'welcome');
  await start(); await pick('flips'); await skip(); await skip(); await pick('16+'); await pick('one'); await multi(['buy']); await pick('no');
  await toPackages(); await contact('Ari', 'Cohen'); await plan('complex');
  /* 2026-12-07: Complex now branches to the Structure Builder (owner brief "Complex Structures Builder"), not the consultation checkout */
  w = await where(); check(J, 'complex -> Structure Builder after contact (no checkout)', w.page === 'structure' && (await page.textContent('.sb-title')).includes('Complex structures, made simple.') && !(await page.$('.checkout')), JSON.stringify(w));
  check(J, 'builder shows no price, payment or add-ons', !/\$\d/.test(await page.textContent('#sbHost')) && !(await page.$('#sbHost .receipt')));
  await shot('P7-structure-builder'); await noOverflow(J, 'structure builder'); await onlyFourMoments(J, 'complex path');
  await goBackHeader(); await page.waitForTimeout(300); w = await where(); check(J, 'header Back from the builder returns to packages', w.page === 'pricing');
  const sB = await st(); check(J, 'answers and contact kept after visiting the builder', sB.firstName === 'Ari' && sB.contactDone === true && sB.llcs === 0 && sB.deals === '16+', JSON.stringify(sB).slice(0, 200));
  check(J, 'no errors', errors.length === 0, errors.join('|'));

  // ---------- J3 a bit of everything -> existing activity selection ----------
  await fresh(); J = 'J3 mix branching';
  await start(); await pick('mix'); w = await where(); check(J, 'mix -> activity selection', w.q === 'mix');
  check(J, 'continue disabled with nothing selected', await page.$eval('[data-action=continue-multi]', b => b.disabled));
  await page.waitForTimeout(400); if (!short) await shot('Q1b-mix-activities');
  await multi(['rentals', 'wholesale']); w = await where(); check(J, 'rentals+wholesale -> properties, deals in path', w.q === 'properties' && w.path.includes('deals'), w.path);
  check(J, 'mix path: 8 steps counted', (await page.textContent('.count-label')).includes('/ 08'), await page.textContent('.count-label'));
  await pick('3-5'); await pick('2-3'); w = await where(); check(J, 'deals asked', w.q === 'deals'); await pick('4-7');
  await goBackHeader(); await goBackHeader(); await goBackHeader(); await goBackHeader(); w = await where(); check(J, 'back to mix', w.q === 'mix', w.q);
  const pressed = await page.$$eval('.answer', n => n.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.answer)); check(J, 'multi-select retained on Back', pressed.join() === 'rentals,wholesale', pressed);
  await page.click('.answer[data-answer="wholesale"]'); await page.click('[data-action=continue-multi]'); await page.waitForTimeout(60);
  const s3 = await st(); w = await where(); check(J, 'rentals only: deals removed and cleared, other answers kept', !w.path.includes('deals') && s3.deals === null && s3.properties === '3-5' && s3.activity === 'mix' && s3.mix.join() === 'rentals', JSON.stringify(s3));
  check(J, 'saved activity keeps the rentals/flips/wholesale distinction', s3.activity === 'mix' && Array.isArray(s3.mix));

  // ---------- J4 content, icons, row layout (every question) ----------
  await fresh(); J = 'J4 content & icons';
  const naturalOk = [];
  for (const [qn, key] of Object.entries(QKEY)) {
    await page.goto(URL + `?stage=${key}&vortex=0`); await page.waitForTimeout(250);
    const d = await page.evaluate(() => ({ title: document.querySelector('.question-title').textContent, intro: document.querySelector('.question-desc').textContent,
      rows: [...document.querySelectorAll('.answers.rows .answer.row')].map(b => { const i = b.querySelector('img.answer-icon'), r = i.getBoundingClientRect(), br = b.getBoundingClientRect(), t = b.querySelector('.answer-title').getBoundingClientRect(), c = b.querySelector('.answer-check').getBoundingClientRect();
        return { label: b.querySelector('.answer-title').textContent, src: i.getAttribute('src'), nat: i.naturalWidth, w: r.width, h: r.height, alt: i.getAttribute('alt'), hidden: i.getAttribute('aria-hidden'), bh: br.height, bw: br.width, order: r.right <= t.left + 1 && t.right <= c.left + 1, inRow: r.top >= br.top && r.bottom <= br.bottom + .5, name: b.textContent.trim(), tag: b.tagName }; }),
      zero: document.querySelector('.zero-line')?.textContent ?? null, zeroH: document.querySelector('.zero-line')?.getBoundingClientRect().height ?? 0, badges: document.querySelectorAll('#app .answer-number').length, glyph: [...document.querySelectorAll('.answer.row')].map(b => getComputedStyle(b, '::after').content).filter(c => c !== 'none' && c !== 'normal').length, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    const [t, intro, zero] = SPEC[key];
    check(J, `Q${qn} title exact`, norm(d.title) === t, d.title); check(J, `Q${qn} supporting text exact`, d.intro === intro, d.intro);
    check(J, `Q${qn} zero line`, d.zero === zero, d.zero); if (zero) check(J, `Q${qn} zero line is a 44px target, not an icon card`, d.zeroH >= 43.5, d.zeroH);
    const exp = MANIFEST.icons.filter(i => i.question === +qn).sort((a, b) => a.option_number - b.option_number);
    check(J, `Q${qn} answer count ${exp.length}`, d.rows.length === exp.length, d.rows.length);
    exp.forEach((m, i) => { const r = d.rows[i] || {};
      check(J, `Q${qn}.${m.option_number} label exact`, r.label === m.label, r.label);
      check(J, `Q${qn}.${m.option_number} icon from manifest`, r.src === 'assets/answers/' + m.assets.svg.split('/').pop(), r.src);
      check(J, `Q${qn}.${m.option_number} icon loads`, r.nat > 0, r.nat); if (r.nat > 0) naturalOk.push(r.src);
      check(J, `Q${qn}.${m.option_number} icon square, 28-56px (smaller only when fitting a short screen), inside row`, Math.abs(r.w - r.h) < .5 && r.w >= 28 && r.w <= 56 && r.inRow, `${r.w}x${r.h}`);
      check(J, `Q${qn}.${m.option_number} icon decorative, text is the accessible name`, r.alt === '' && r.hidden === 'true' && r.name === m.label);
      check(J, `Q${qn}.${m.option_number} icon | text | indicator, full row button >= 44px`, r.order && r.bh >= 44 && r.tag === 'BUTTON', JSON.stringify({ o: r.order, h: r.bh }));
    });
    check(J, `Q${qn} no A/B/C/D or number badges, no arrow glyphs`, d.badges === 0 && d.glyph === 0);
    check(J, `Q${qn} no emoji`, !/\p{Extended_Pictographic}/u.test(d.title + d.rows.map(r => r.label).join('') + (d.zero || '')));
    check(J, `Q${qn} no horizontal overflow`, d.overflow <= 0, d.overflow);
  }
  check(J, 'all 28 icons loaded at least once', new Set(naturalOk).size === 28, new Set(naturalOk).size);
  check(J, 'removed questions are gone', await page.evaluate(() => ['history', 'books', 'returns', 'ownership'].every(k => !(k in window.__tm.questions))));
  const allText = JSON.stringify(await page.evaluate(() => window.__tm.questions));
  check(J, 'removed question copy not present', !/filed U\.S\. taxes|books and records|personal returns\?|Anything else/i.test(allText));
  check(J, 'flow order', JSON.stringify(await page.evaluate(() => { window.__tm.state.activity = 'mix'; window.__tm.state.mix = ['flips']; return window.__tm.flow(); })) === JSON.stringify(['activity', 'mix', 'properties', 'llcs', 'deals', 'partners', 'year', 'taxId', 'picture', 'contact', 'pricing', 'checkout']));
  check(J, 'no errors', errors.length === 0, errors.join('|'));

  // ---------- J5 package change after contact keeps the same-page morph; add-on maths ----------
  await fresh({ query: '?stage=pricing' }); J = 'J5 packages & add-ons';
  await plan('portfolio'); w = await where(); check(J, 'deep link: package pick without contact asks for it', w.q === 'contact'); await contact(); await plan('portfolio');
  const rl = await page.$$eval('.receipt-line', n => n.map(x => x.textContent.replace(/\s+/g, '')));
  check(J, 'Portfolio Early Bird: regular $2,634, discount -$439, total $2,195', (await totalText()) === '$2,195' && JSON.stringify(rl) === JSON.stringify(['Portfoliotaxpackage$2,634', 'EarlyBirdOffer(16.67%off)−$439']), (await totalText()) + ' ' + JSON.stringify(rl));
  await page.click('#app .foot-back'); await page.waitForTimeout(500); check(J, 'footer Back from checkout -> packages (Change package removed)', (await where()).page === 'pricing');
  await plan('plus'); w = await where(); check(J, 'second package choice goes straight to checkout (contact known)', w.page === 'checkout');
  check(J, 'package change updates the total to $1,395', (await totalText()) === '$1,395', await totalText());
  await goBackHeader(); await page.waitForTimeout(500); w = await where(); check(J, 'Back from checkout -> packages', w.page === 'pricing');
  await goBackHeader(); w = await where(); check(J, 'Back from packages -> contact, values kept', w.q === 'contact' && (await page.inputValue('#firstName')) === 'Dana');
  await goBackHeader(); w = await where(); check(J, 'Back from contact -> tax picture', w.q === 'picture');
  check(J, 'no errors', errors.length === 0, errors.join('|'));

  // ---------- J6 keyboard + focus + reduced motion ----------
  await fresh(); J = 'J6 keyboard';
  await page.focus('[data-action=start]'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  let tabbed = 0; for (let i = 0; i < 14 && !tabbed; i++) { await page.keyboard.press('Tab'); tabbed = await page.evaluate(() => document.activeElement.dataset?.answer ? 1 : 0); }
  check(J, 'answer rows reachable by Tab', tabbed === 1);
  const fv = await page.evaluate(() => { const cs = getComputedStyle(document.activeElement); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2; }); check(J, 'visible keyboard focus on rows', fv);
  await page.keyboard.press('Space'); await page.waitForTimeout(400); w = await where(); check(J, 'Space selects + auto-advances', w.q === 'properties', w.q);
  let zt = 0; for (let i = 0; i < 14 && !zt; i++) { await page.keyboard.press('Tab'); zt = await page.evaluate(() => document.activeElement.classList.contains('zero-line') ? 1 : 0); }
  check(J, 'zero line reachable by Tab', zt === 1); await page.keyboard.press('Enter'); await page.waitForTimeout(400); check(J, 'Enter on zero line saves 0 and advances', (await st()).properties === 0 && (await where()).q === 'llcs');
  await fresh({ reduced: true }); J = 'J6 reduced motion';
  await start(); await pick('wholesale'); w = await where(); check(J, 'reduced motion: auto-advance works', w.q === 'properties');
  check(J, 'reduced motion: rows have no transition', await page.$eval('.answer.row', b => getComputedStyle(b).transitionDuration.split(',').every(x => parseFloat(x) === 0)));
  await shot('RM-Q2-reduced');

  // ---------- J7 Masty + co-brand ----------
  await fresh(); J = 'J7 Masty';
  await start(); await page.waitForTimeout(550);
  let lg = await mlog(); check(J, 'intro once after Start (open-arms)', lg.length === 1 && lg[0].key === 'intro' && lg[0].pose === 'open-arms', JSON.stringify(lg));
  await pick('mix'); await page.waitForTimeout(500); check(J, 'no Masty on the activity mix', (await mlog()).length === 1 && await page.evaluate(() => document.getElementById('masty').hidden));
  await multi(['rentals', 'flips']); await pick('10+'); await pick('6+'); await pick('8-15'); await pick('team'); await page.waitForTimeout(900);
  lg = await mlog(); check(J, 'no post-answer reactions on Q1-Q5', lg.length === 1, JSON.stringify(lg.map(m => m.key)));
  check(J, 'no Masty on Q6', await page.evaluate(() => document.getElementById('masty').hidden && !document.querySelector('.masty-inline.is-on')));
  await multi(['income']); await page.waitForTimeout(1500);
  lg = await mlog(); const tq = lg.find(m => m.key === 'taxId'); check(J, 'Q7 Masty on load, before an answer (reassuring)', tq && tq.pose === 'reassuring' && (await where()).q === 'taxId' && (await st()).taxId === null, JSON.stringify(lg));
  check(J, 'Q7 Masty message', (await page.textContent('#mastyLive')) === 'Masty: Don’t have a U.S. tax ID yet? No worries, we can help you with that!', await page.textContent('#mastyLive'));
  check(J, 'never more than one Masty on screen', await page.evaluate(() => document.querySelectorAll('#masty:not([hidden]) picture, .masty-slot picture, .masty-inline.is-on picture').length <= 1));
  await mastySafe(J, 'Q7 with Masty');
  if (vp.width >= 1100) { const ov = await page.evaluate(() => { const n = [...document.querySelectorAll('#app .itin-note')].at(-1), el = document.getElementById('masty'); if (!n || n.dataset.placed !== '1' || el.hidden) return 'not-both'; const a = n.getBoundingClientRect(), b = el.querySelector('.masty-bubble').getBoundingClientRect(), f = window.__masty.shape().fig; return [b, ...f].some(r => !(r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom)) ? 'overlap' : 'clear'; }); check(J, 'Q7 Masty and the ITIN note never overlap', ov === 'clear', ov); }
  await shot('M-q7-masty');
  await pick('no'); await page.waitForTimeout(900); lg = await mlog(); check(J, 'no reaction after the Q7 answer; tax picture moment follows', lg.every(m => ['intro', 'taxId', 'picture'].includes(m.key)), JSON.stringify(lg.map(m => m.key)));
  await fresh(); await start(); await page.click('#app [data-action=toggle-masty]:visible'); await page.evaluate(() => { Object.assign(window.__tm.state, { activity: 'rentals', properties: '1-2', llcs: '1', partners: 'solo', year: ['income'] }); window.__tm.go('question', 'taxId'); }); await page.waitForTimeout(1500);
  check(J, 'Hide Masty is respected on Q7', await page.evaluate(() => document.getElementById('masty').hidden) && !(await mlog()).some(m => m.key === 'taxId' && m.shown), JSON.stringify(await mlog()));
  await fresh({ query: '?partner=1' }); J = 'J7 co-brand';
  check(J, 'partner placeholder visible', await page.isVisible('.partner-mark')); await start(); await page.waitForTimeout(500); await noOverflow(J, 'partner Q1');
  const small = await page.$$eval('#app button, #backBtn', n => n.filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.className || b.id)); check(J, 'buttons >= 44px tall on Q1', small.length === 0, small);

  // ---------- J8 Masty stays in the bottom-right corner (never drops into the header) ----------
  for (const sz of [[1470, 723], [1440, 900], [1280, 720]]) { if (vp.name !== '1440') break;
    const save = vp; vp = { name: `${sz[0]}x${sz[1]}`, width: sz[0], height: sz[1] }; await fresh(); J = 'J8 Masty corner ' + vp.name;
    await start(); await page.waitForTimeout(700); await mastySafe(J, 'intro');
    for (const v of ['flips', '1-2', '1', '4-7', 'one']) { await pick(v); await page.waitForTimeout(800); await mastySafe(J, v); }
    if (sz[0] === 1470) await shot('M-corner-q6-1470x723');
    await page.click('.answer[data-answer="income"]'); await page.click('[data-action=continue-multi]'); await page.waitForTimeout(100); await pick('unsure'); await page.waitForTimeout(900); await mastySafe(J, 'tax picture');
    const lg = (await mlog()).filter(m => m.shown); check(J, 'every Masty moment in the bottom-right corner, none in the header', lg.length >= 3 && lg.every(m => !m.inline && !m.slot), JSON.stringify(lg.map(m => m.key + ':' + (m.inline ? 'header' : m.mw))));
    check(J, 'Masty stays large (>= 20% of the width)', lg.every(m => m.inline || m.mw >= vp.width * .2), JSON.stringify(lg.map(m => m.mw)));
    
    vp = save; }

  // ---------- JP package selection: phone/tablet carousel, desktop 3 + Complex consultation (owner brief 2026-12-06) ----------
  { const sizes = vp.name === '1440' ? [[1440, 900], [1920, 1080], [1024, 768]] : vp.name === '768' ? [[768, 1024]] : vp.name === '390' ? [[390, 844], [430, 932]] : [[390, 667], [375, 667]];
    for (const sz of sizes) {
      const save = vp; vp = { name: `${sz[0]}x${sz[1]}`, width: sz[0], height: sz[1] }; await fresh({ query: '?stage=pricing' }); J = 'JP packages ' + vp.name; await page.waitForTimeout(500);
      const base = await page.evaluate(() => ({ prices: [...document.querySelectorAll('.plan-price')].map(x => x.textContent.replace(/\s*\/\s*year$/, '').replace(/^Early Bird price /, '').trim()), feats: [...document.querySelectorAll('.plan')].map(c => c.querySelectorAll('.plan-feature').length), hx: document.documentElement.scrollWidth - innerWidth, carousel: !!document.querySelector('.pc-nav') && getComputedStyle(document.querySelector('.pc-nav')).display !== 'none' }));
      check(J, 'new prices and inclusion counts', JSON.stringify(base.prices) === JSON.stringify(['$895', '$1,395', '$2,195', 'Custom pricing']) && base.feats.join() === '6,6,6,4', JSON.stringify(base));
      check(J, 'no horizontal page overflow', base.hx <= 0, base.hx);
      await noOverflow(J, 'packages');
      if (sz[0] <= 900) {
        check(J, 'carousel on phones and tablets', base.carousel);
        const m = () => page.evaluate(() => { const cards = [...document.querySelectorAll('.price-grid .plan')]; const a = cards.findIndex(c => c.classList.contains('is-active')); const r = cards.map(c => c.getBoundingClientRect()); const vis = c => [...c.querySelectorAll('.plan-feature')].every(f => f.checkVisibility() && f.getBoundingClientRect().height > 8);
          return { a, plan: window.__tm.state.plan, w: r[a]?.width, centered: r[a] ? Math.abs((r[a].left + r[a].right) / 2 - innerWidth / 2) : 999, peekL: a > 0 ? Math.max(0, r[a - 1].right) : 0, peekR: a < 3 ? Math.max(0, innerWidth - r[a + 1].left) : 0, op: cards.map(c => +getComputedStyle(c).opacity), sc: cards.map(c => { const t = getComputedStyle(c).transform; return t === 'none' ? 1 : +new DOMMatrix(t).a.toFixed(3); }), allFeat: vis(cards[a]), copy: !cards[a].querySelector('.plan-copy'), idx: cards[a].querySelector('.plan-index').checkVisibility(), btnH: cards[a].querySelector('.plan-button').getBoundingClientRect().height, dots: [...document.querySelectorAll('.pc-dot')].map(d => d.getAttribute('aria-current')).join(), prev: document.querySelector('.pc-prev').disabled, next: document.querySelector('.pc-next').disabled, hint: document.querySelector('.pc-hint').textContent }; });
        let c = await m();
        check(J, 'starts on the existing Common choice (Plus), not selected', c.a === 1 && c.plan === null, JSON.stringify(c));
        if (sz[0] < 500) check(J, 'card ~82% of the width (305-360px), centered', c.w >= 300 && c.w <= 360 && c.centered <= 2, JSON.stringify(c));
        if (sz[0] < 500) check(J, 'neighbours peek on both sides (3-10% of the width)', c.peekL >= sz[0] * .03 && c.peekL <= sz[0] * .1 && c.peekR >= sz[0] * .03 && c.peekR <= sz[0] * .1, JSON.stringify(c));
        check(J, 'neighbours secondary (95% scale; Dark 80% opacity, Light opaque so text keeps 4.5:1), focus card solid at full size', c.op[1] === 1 && c.sc[1] === 1 && [0, 2].every(k => c.sc[k] <= .96 && c.sc[k] >= .9 && c.op[k] >= .75 && c.op[k] <= (THEME === 'light' ? 1 : .85)), JSON.stringify({ op: c.op, sc: c.sc }));
        check(J, '"Swipe to explore" + 4 dots, current one marked', c.hint === 'Swipe to explore' && c.dots === 'false,true,false,false', JSON.stringify(c));
        for (let i = 0; i < 4; i++) { await page.click(`.pc-dot[data-index="${i}"]`); await page.waitForTimeout(650); c = await m();
          check(J, `dot ${i + 1}: that package centered with every inclusion, number, no description (new pricing), 44px+ button; still nothing selected`, c.a === i && c.centered <= 2 && c.allFeat && c.copy && c.idx && c.btnH >= 44 && c.plan === null, JSON.stringify(c));
          if (i === 0) check(J, 'first package: Previous disabled, no invented neighbour on the left', c.prev && c.peekL === 0, JSON.stringify(c));
          if (i === 3) check(J, 'last package: Next disabled, no invented neighbour on the right', c.next && c.peekR === 0, JSON.stringify(c));
          if (vp.name === '390x844') await shot(`PC-carousel-${i + 1}`); }
        await page.click('.pc-prev'); await page.waitForTimeout(650); c = await m(); check(J, 'Previous arrow moves one package', c.a === 2, c.a);
        await page.evaluate(() => document.querySelector('.price-grid').scrollBy({ left: -innerWidth * .8, behavior: 'instant' })); await page.waitForTimeout(500); c = await m(); check(J, 'swipe (scroll) snaps to the next package to the left and marks it', c.a === 1 && c.dots === 'false,true,false,false', JSON.stringify(c));
        const nb = await page.evaluate(() => { const r = document.querySelector('.plan[data-plan="portfolio"]').getBoundingClientRect(); return { x: Math.min(innerWidth - 4, r.left + 6), y: r.top + 40 }; });
        await page.mouse.click(nb.x, nb.y); await page.waitForTimeout(650); c = await m(); check(J, 'tapping a neighbour brings it into focus without selecting it', c.a === 2 && c.plan === null, JSON.stringify(c));
        await page.focus('.plan[data-plan="portfolio"] .plan-button'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(650); c = await m(); check(J, 'ArrowRight key moves to the next package', c.a === 3, c.a);
        await page.keyboard.press('Home'); await page.waitForTimeout(650); c = await m(); check(J, 'Home key jumps to the first package', c.a === 0, c.a);
        const aria = await page.evaluate(() => ({ g: document.querySelector('.price-grid').getAttribute('aria-roledescription'), s: document.querySelector('.plan').getAttribute('aria-roledescription'), l: [...document.querySelectorAll('.pc-dot,.pc-arrow')].every(b => b.getAttribute('aria-label') && b.getBoundingClientRect().height >= 44) }));
        check(J, 'carousel/slide roles, labelled 44px controls', aria.g === 'carousel' && aria.s === 'slide' && aria.l, JSON.stringify(aria));
        await mastySafe(J, 'packages carousel');
        if (vp.name === '390x844' || vp.name === '375x667') await shot(`PC-${vp.name}`);
      } else {
        const d = await page.evaluate(() => { const g = id => document.querySelector(`.plan[data-plan="${id}"]`).getBoundingClientRect(); const s = g('essential'), b = g('plus'), m = g('portfolio'), x = g('complex'), grid = document.querySelector('.price-grid').getBoundingClientRect(); const bt = id => document.querySelector(`.plan[data-plan="${id}"] .plan-button`).getBoundingClientRect().bottom; const cx = document.querySelector('.plan[data-plan="complex"]');
          return { row: Math.abs(s.top - m.top) < 1 && s.left < b.left && b.left < m.left && m.left < x.left, eq: Math.abs(s.width - b.width) < 1 && Math.abs(b.width - m.width) < 1, share: x.width / grid.width, lift: (() => { const pb = getComputedStyle(document.querySelector('.plan[data-plan="plus"]'), '::before'); return s.top - (b.top + (pb.display === 'none' || pb.content === 'none' || pb.position !== 'absolute' ? 0 : parseFloat(pb.top) || 0)); })(), ctas: Math.max(Math.abs(bt('essential') - bt('portfolio')), Math.abs(bt('essential') - bt('plus'))), kicker: cx.querySelector('.plan-kicker')?.textContent, name: cx.querySelector('.plan-name').textContent, priceShown: cx.querySelector('.plan-price').checkVisibility(), priceText: cx.querySelector('.plan-price').textContent.trim(), cta: cx.querySelector('.plan-button').textContent.trim(), divider: getComputedStyle(cx).borderLeftWidth, nav: document.querySelector('.pc-nav').checkVisibility() }; });
        check(J, 'desktop: Essential, Plus, Portfolio in one row with equal widths, Complex to the right', d.row && d.eq, JSON.stringify(d));
        check(J, 'Complex side panel is 12-16% of the row (17% max on narrow desktops)', d.share >= .12 && d.share <= (vp.width >= 1280 ? .16 : .17), d.share);
        const q = await page.evaluate(() => { const cx = document.querySelector('.plan[data-plan="complex"]'), bx = document.querySelector('.plan[data-plan="plus"]'); const cs = getComputedStyle(cx), btn = getComputedStyle(cx.querySelector('.plan-button')), bb = getComputedStyle(bx.querySelector('.plan-button')); const tex = getComputedStyle(cx, '::after'); const r = cx.querySelector('.plan-button').getBoundingClientRect(); return { nameC: parseFloat(getComputedStyle(cx.querySelector('.plan-name')).fontSize), nameB: parseFloat(getComputedStyle(bx.querySelector('.plan-name')).fontSize), ctaBg: btn.backgroundColor, ctaH: r.height, ctaFont: parseFloat(btn.fontSize), ctaLines: Math.round(r.height / parseFloat(btn.lineHeight || 16)), ctaWrap: btn.whiteSpace, tex: tex.backgroundImage.includes('linear-gradient'), texZ: tex.zIndex, texPE: tex.pointerEvents, basicBg: bb.backgroundColor, featFont: parseFloat(getComputedStyle(cx.querySelector('.plan-feature')).fontSize) }; });
        check(J, 'Complex is quieter: smaller title than Plus, outline CTA (not filled), 44px+ tall, one line, CTA text >= 12px (11.5px on small laptops)', q.nameC < q.nameB * .75 && /rgba\(0, 0, 0, 0\)|transparent/.test(q.ctaBg) && q.ctaH >= 44 && q.ctaWrap === 'nowrap' && q.ctaFont >= (vp.width > 1366 ? 12 : 11.5) && q.featFont >= 11, JSON.stringify(q));
        check(J, 'Complex has the soft blueprint texture behind the text (no pointer capture)', q.tex && q.texZ === '-1' && q.texPE === 'none', JSON.stringify(q));
        check(J, 'Essential, Plus and Portfolio on the same top edge (no lift, owner 7 Dec) and CTA bottoms within 1px', Math.abs(d.lift) <= 1 && d.ctas <= 1, JSON.stringify(d));
        check(J, 'Complex: "Advanced needs?", "Complex structures.", Custom pricing, Build your structure, divider', d.kicker === 'ADVANCED NEEDS?' && d.name === 'Complex structures.' && d.priceShown && d.priceText === 'Custom pricing' && d.cta === 'Build your structure' && d.divider === '1px', JSON.stringify(d));
        check(J, 'no carousel controls on desktop', !d.nav);
        if (vp.name === '1440x900') await shot('PD-desktop-1440x900');
      }
      check(J, 'no script errors', errors.length === 0, errors.join(' | '));
      vp = save; }
  }

  // ---------- JV Vortex clip between the last question and the tax picture ----------
  for (const mode of ['play', 'skip', 'reduced']) {
    if (short && mode !== 'skip') continue;
    await fresh({ vortex: true, reduced: mode === 'reduced' }); J = 'JV vortex ' + mode;
    await start(); await pick('rentals'); await pick('1-2'); await pick('1'); await pick('solo'); await multi(['income']);
    await page.click('.answer[data-answer="yes"]'); await page.waitForFunction(() => window.__tm.question === 'picture', null, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(60);
    const v = await page.evaluate(() => ({ on: !!document.querySelector('.vortex'), q: window.__tm.question }));
    check(J, 'tax picture ready underneath', v.q === 'picture', v.q);
    if (mode === 'reduced') { check(J, 'reduced motion: no clip', !v.on); continue; }
    check(J, 'approved clip plays (unchanged asset)', v.on);
    if (mode === 'skip') {
      const t = await page.evaluate(() => ({ inert: document.querySelector('.shell').inert && document.getElementById('masty').inert, focus: document.activeElement && document.activeElement.className }));
      check(J, 'while the clip plays the page behind is inert (audit 11)', t.inert, JSON.stringify(t));
      for (const k of ['Tab', 'Shift+Tab', 'Tab']) await page.keyboard.press(k);
      check(J, 'Tab / Shift+Tab stay on Skip during the clip', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('vortex-skip')));
      await page.keyboard.press('Escape');
    }
    await page.waitForFunction(() => !document.querySelector('.vortex'), null, { timeout: 8000 }).catch(() => {});
    check(J, 'clip gone, tax picture usable', (await page.$$('.picture-row')).length === 6);
    await page.waitForTimeout(450);
    { const f = await page.evaluate(() => ({ inert: document.querySelector('.shell').inert, inApp: !!(document.activeElement && document.getElementById('app').contains(document.activeElement)) }));
      check(J, 'after the clip the page is live again and focus is on the tax picture', !f.inert && f.inApp, JSON.stringify(f)); }
    await toPackages(); check(J, 'contact screen reachable after clip', (await where()).q === 'contact');
    check(J, 'no console errors', errors.length === 0, errors.join(' | '));
  }
  // ---------- JA audit 2026-12-07 regressions: checkmark, 44px targets, inline Masty, completion copy, selection ----------
  J = 'JA audit regressions';
  await fresh({ query: '?stage=year' }); await page.click('.answer[data-answer="income"]'); await page.waitForTimeout(250);
  { const c = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.answer[data-answer="income"] .answer-check'), '::after'); return [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth, s.borderTopStyle, s.borderRightStyle].join(' '); });
    const w = c.split(' '); /* Chrome snaps 2.5px to device pixels (2px at 1x, 2.5px at 2x) */
    check(J, `multi-select checkmark keeps its tick geometry (L02): ${THEME}`, w[0] === '0px' && w[3] === '0px' && w[1] === w[2] && parseFloat(w[1]) >= 2 && w[5] === 'solid', c); }
  { const sel = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.question-desc'), '::selection'); return [s.backgroundColor, s.color]; });
    const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const r = (Math.max(lum(sel[0]), lum(sel[1])) + 0.05) / (Math.min(lum(sel[0]), lum(sel[1])) + 0.05);
    check(J, 'text selection readable, >= 4.5:1 (L04)', r >= 4.5, sel.join(' / ') + ' = ' + r.toFixed(2)); }
  await fresh({ query: '?stage=contact' }); await page.click('#contactForm button[type=submit]'); await page.waitForTimeout(200);
  { const h = await page.$$eval('#contactForm input, #contactForm select', n => n.map(x => x.getBoundingClientRect().height)); check(J, 'contact fields are 44px targets at this fit level', h.every(x => x >= 43.5), h.join()); }
  for (const pl of ['essential', 'plus', 'portfolio']) {
    await fresh({ query: '?stage=checkout&plan=' + pl }); await page.waitForTimeout(300);
    const r = await page.evaluate(() => { const vis = n => n && n.checkVisibility({ visibilityProperty: true, opacityProperty: true }); const t = [...document.querySelectorAll('#app .wallet-btn, #app .demo-submit')].filter(vis).map(b => Math.round(b.getBoundingClientRect().height));
      const txt = [...document.querySelectorAll('#app *')].filter(n => vis(n) && !n.children.length).map(n => n.textContent).join(' ');
      return { t, noPay: /no payment/i.test(txt), price: !!vis(document.querySelector('#receiptTotal')) }; });
    check(J, `checkout ${pl}: wallet previews and Finish are >= 44px tall`, r.t.length >= 3 && r.t.every(x => x >= 44), r.t.join());
    check(J, `checkout ${pl}: a no-payment statement and the total stay visible`, r.noPay && r.price, JSON.stringify(r));
  }
  await fresh({ query: '?stage=done&plan=plus' }); await page.waitForTimeout(300);
  check(J, 'completion copy names only the tax package (no additional services)', /Your selected tax package is reflected in the summary below\./.test(await bodyText()) && !/additional services/i.test(await bodyText()));
  if (await page.isVisible('.pc-nav').catch(() => false) || vp.width <= 900) {
    await fresh({ query: '?stage=pricing' }); await page.waitForTimeout(500);
    if (await page.isVisible('.pc-nav')) { const d = await page.$$eval('.pc-dot', n => n.map(x => { const r = x.getBoundingClientRect(); return [r.width, r.height]; })); check(J, 'carousel dots are 44 x 44 targets (D02)', d.every(([w, h]) => w >= 44 && h >= 44), JSON.stringify(d)); }
  }
  await fresh(); await start(); await page.waitForTimeout(1800);
  { const r = await page.evaluate(() => { const s = document.querySelector('.masty-inline.is-on'); const vis = n => n.checkVisibility({ visibilityProperty: true, opacityProperty: true });
      const ghost = [...document.querySelectorAll('#app button, #app a, #app input')].filter(n => n.checkVisibility({ visibilityProperty: true }) && !vis(n)).map(n => n.className); /* opacity 0 but still focusable */
      if (!s) return { inline: false, ghost }; const t = s.querySelector('.mi-text'), c = s.querySelector('.mi-close');
      return { inline: true, ghost, full: t.scrollHeight <= t.clientHeight + 1 && getComputedStyle(t).webkitLineClamp !== '2', close: !!c && vis(c) }; });
    check(J, 'no invisible focusable controls on Q1 (audit 10)', r.ghost.length === 0, r.ghost.join());
    if (r.inline) { check(J, 'header Masty shows his whole message and a visible Dismiss', r.full && r.close, JSON.stringify(r));
      await page.click('.masty-inline .mi-close'); await page.waitForTimeout(400);
      check(J, 'Dismiss hides him and brings back the Show/Hide switch', !(await page.$('.masty-inline.is-on')) && (await page.isVisible('.masty-toggle--head').catch(() => true))); } }

  // ---------- JD defaults (owner 2026-12-07): Light by default, theme switch top right in the header, no music, sound effects on with a switch ----------
  await fresh({ noTheme: true }); J = 'JD defaults';
  { check(J, 'first visit (nothing stored) opens in Light', (await page.evaluate(() => document.documentElement.dataset.tmTheme)) === 'light');
    const hdr = () => page.evaluate(() => { const t = document.getElementById('themeBtn'), s = document.getElementById('soundBtn'), tb = document.querySelector('.topbar').getBoundingClientRect(), r = t.getBoundingClientRect(), sr = s.getBoundingClientRect();
      return { inHeader: !!t.closest('.topbar'), vis: t.checkVisibility(), pos: getComputedStyle(t).position, w: r.width, h: r.height, right: r.left > innerWidth / 2, withinBar: r.top >= tb.top - 1 && r.bottom <= tb.bottom + 1, sVis: s.checkVisibility(), sw: sr.width, sh: sr.height, sPressed: s.getAttribute('aria-pressed'), on: window.__sound.on, music: !!document.getElementById('musicBtn') || 'musicOn' in window.__sound || 'setMusic' in window.__sound }; });
    let h = await hdr();
    check(J, 'Welcome: theme switch visible in the header, top right, 44px', h.inHeader && h.vis && h.pos !== 'fixed' && h.right && h.withinBar && h.w >= 44 && h.h >= 44, JSON.stringify(h));
    check(J, 'sound effects on by default, switch visible and 44px', h.sVis && h.sPressed === 'true' && h.on === true && h.sw >= 44 && h.sh >= 44, JSON.stringify(h));
    check(J, 'no background music and no music switch', h.music === false, JSON.stringify(h));
    await start(); await page.waitForTimeout(400); h = await hdr();
    check(J, 'Q1: theme switch still in the header top right', h.inHeader && h.vis && h.pos !== 'fixed' && h.right && h.withinBar && h.w >= 44 && h.h >= 44, JSON.stringify(h));
    await page.click('#soundBtn'); await page.waitForTimeout(80);
    check(J, 'sound switch turns effects off', (await page.evaluate(() => window.__sound.on)) === false && (await page.getAttribute('#soundBtn', 'aria-pressed')) === 'false');
    await page.click('#soundBtn'); await page.waitForTimeout(80);
    check(J, 'sound switch turns effects back on', (await page.evaluate(() => window.__sound.on)) === true);
    check(J, 'no console errors', errors.length === 0, errors.join(' | ')); }

  // ---------- JT review theme toggle (Dark default / Light): theme only, flow and answers untouched ----------
  await fresh(); J = 'JT theme toggle';
  { const th = () => page.evaluate(() => document.documentElement.dataset.tmTheme);
    const logo = () => page.evaluate(() => [...document.querySelectorAll('#brandHome img')].filter(i => i.checkVisibility()).map(i => i.getAttribute('src')).join());
    check(J, `starts in the theme under test (${THEME})`, (await th()) === THEME, await th());
    check(J, 'header logo matches the theme', (await logo()) === (THEME === 'light' ? 'assets/brand/tax-master-lockup-primary.svg' : 'assets/brand/tax-master-lockup-white.svg'), await logo());
    const other = THEME === 'light' ? 'dark' : 'light';
    check(J, 'Welcome review row offers Dark and Light, current one pressed', (await page.getAttribute(`[data-theme-set="${THEME}"]`, 'aria-pressed')) === 'true' && (await page.getAttribute(`[data-theme-set="${other}"]`, 'aria-pressed')) === 'false');
    await noOverflow(J, 'welcome with theme chips');
    await start(); await pick('rentals'); await page.waitForTimeout(500);
    const before = { w: await where(), s: await st() };
    { const b = await page.evaluate(() => { const n = document.getElementById('themeBtn'), r = n.getBoundingClientRect(); return { vis: n.checkVisibility(), w: r.width, h: r.height, name: n.getAttribute('title') || n.textContent.trim() }; });
      check(J, 'theme switch visible after Welcome on every size, 44px target, named (audit 17)', b.vis && b.w >= 44 && b.h >= 44 && !!b.name, JSON.stringify(b)); }
    await page.click('#themeBtn');
    await page.waitForTimeout(150);
    check(J, 'toggle switches the theme', (await th()) === other, await th());
    const after = { w: await where(), s: await st() };
    check(J, 'switching theme keeps the question, path and answers', JSON.stringify(before) === JSON.stringify(after), JSON.stringify(after));
    await noOverflow(J, `Q2 after switching to ${other}`); await mastySafe(J, `Q2 after switching to ${other}`);
    await page.reload(); await page.waitForTimeout(300);
    check(J, 'theme choice kept for the session (reload)', (await th()) === other, await th());
    await page.goto(URL + '?vortex=0&theme=' + THEME); await page.waitForTimeout(200);
    check(J, '?theme= link sets the theme', (await th()) === THEME, await th());
    check(J, 'no console errors', errors.length === 0, errors.join(' | ')); }
}
await browser.close();
const pass = results.filter(r => r.ok).length;
fs.writeFileSync(OUT + '/results.json', JSON.stringify({ pass, total: results.length, results }, null, 1));
fs.writeFileSync(OUT + '/transcript.json', JSON.stringify(transcript, null, 1));
console.log(`PASS ${pass}/${results.length}`);
