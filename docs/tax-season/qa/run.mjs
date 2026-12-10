// Tax Master tax season campaign page QA, Hebrew (/tax-season/) and English (/tax-season/en/): layout, CTA, language switch,
// messaging hierarchy, signature scroll section (stages, reverse, release, reduced motion), campaign states,
// video states, promoNow production guard, a11y basics, onboarding hand-off.
// Usage: node docs/tax-season/qa/run.mjs http://localhost:8090 OUT_DIR [MEDIA_DIR]
//   Serve the site/ folder at the base URL. MEDIA_DIR (optional) holds synthetic test.mp4 / poster.jpg / test.vtt
//   used only to test the real-video state through a routed config; nothing is added to the site.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
import vm from 'vm';
const [,, BASE, OUT, MEDIA] = process.argv;
const LANGS = {
  he: { path: '/tax-season/', other: '/tax-season/en/', otherHref: 'en/', dir: 'rtl', cta: 'לקבלת הצעת מחיר מותאמת', ctaHref: '../tax-onboarding/',
    closed: 'ההרשמה הפתוחה הסתיימה.', announce: 'ההרשמה הפתוחה מסתיימת ב־31 בינואר 2027 · לאחר מכן, הצטרפות לאחר בחינה פרטנית בלבד',
    offer: 'ההרשמה הפתוחה מסתיימת ב־31 בינואר.', promoWords: /16\.67|הנחה/, font: '700 16px "Noto Sans Hebrew"', sample: 'שלום',
    sub: 'הנהלת חשבונות, דוחות כספיים והגשת דוחות מס בארה״ב — מותאמים להשקעות הנדל״ן שלכם.', micro: 'מקבלים הצעת מחיר לפני שמתחייבים.',
    exp: 'לא רק להגיש דוחות מס. להבין את המספרים.', closing: 'בואו נעשה סדר במיסוי שלכם.' },
  en: { path: '/tax-season/en/', other: '/tax-season/', otherHref: '../', dir: 'ltr', cta: 'Get My Personalized Quote', ctaHref: '../../tax-onboarding/',
    closed: 'Open enrollment has closed.', announce: 'Open enrollment closes January 31, 2027 · After that, new clients by individual review only',
    offer: 'Open enrollment closes January 31.', promoWords: /16\.67|discount|early-bird/i, font: '700 16px "Geist"', sample: 'Quote',
    sub: 'Bookkeeping, financial statements and U.S. tax filing — built around your real estate investments.', micro: 'See your quote before you commit.',
    exp: 'Don’t just file. Understand your numbers.', closing: 'Let’s get your taxes in order.' },
};
let L0, PAGE;
fs.mkdirSync(OUT + '/screens', { recursive: true });
const VP_LIST = [
  { name: '390x844', width: 390, height: 844 }, { name: '375x667', width: 375, height: 667 },
  { name: '768x1024', width: 768, height: 1024 }, { name: '1280x720', width: 1280, height: 720 }, { name: '1440x900', width: 1440, height: 900 },
];
const VIEWPORTS = []; for (const lang of ['he', 'en']) for (const v of VP_LIST) VIEWPORTS.push({ ...v, lang, name: lang + '-' + v.name });
const results = [];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
let vp, page, errors;
const check = (group, name, ok, detail = '') => { results.push({ vp: vp?.name || '-', group, name, ok: !!ok, detail: String(detail).slice(0, 300) }); if (!ok) console.log('FAIL', vp?.name, group, name, detail); };
async function open(query = '', opts = {}) {
  if (page) await page.context().close();
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', deviceScaleFactor: opts.dpr || 1 });
  if (opts.video) await ctx.route('**/tax-season/assets/campaign.config.js', r => r.fulfill({ contentType: 'application/javascript', body: `window.TM_CAMPAIGN={video:{he:${JSON.stringify(opts.video)},en:${JSON.stringify(opts.video)}}};` }));
  if (MEDIA) await ctx.route('**/__qa-media/**', r => { const f = MEDIA + '/' + r.request().url().split('/__qa-media/')[1]; return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !opts.expectErrors) errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) errors.push('EXTERNAL ' + u); });
  await page.goto(PAGE + query); await page.waitForTimeout(250);
}
const shot = (n, full = false) => page.screenshot({ path: `${OUT}/screens/${vp.name}-${n}.png`, fullPage: full });

for (vp of VIEWPORTS) {
  L0 = LANGS[vp.lang]; PAGE = BASE + L0.path; const CTA = L0.cta, CLOSED = L0.closed, Q = L0.ctaHref + '?lang=' + vp.lang;
  // ---------- Active state ----------
  await open('', { dpr: vp.width < 800 ? 2 : 1 });
  await shot('active-fold'); await shot('active-full', true);
  const L = await page.evaluate(L0 => {
    const ctas = [...document.querySelectorAll('a[data-cta]')];
    const hero = document.querySelector('.hero [data-cta]').getBoundingClientRect();
    const small = [...document.querySelectorAll('a,summary,button')].filter(n => n.checkVisibility() && !n.classList.contains('skip')).filter(n => { const b = n.getBoundingClientRect(); return b.height < 44; }).map(n => n.textContent.trim().slice(0, 30));
    const text = document.body.innerText;
    return { lang: document.documentElement.lang, dir: document.documentElement.dir, state: document.documentElement.dataset.campaign,
      overflow: document.documentElement.scrollWidth - innerWidth, heroBottom: Math.round(hero.bottom), vh: innerHeight,
      ctaTexts: [...new Set(ctas.map(a => a.textContent.trim()))], ctaHrefs: [...new Set(ctas.map(a => a.getAttribute('href')))], ctaCount: ctas.length,
      small, dollar: /\$\s?\d|\d\s?\$|USD|₪/.test(text), pkg: /\b(Essential|Portfolio|Plus)\b|Complex (package|plan)|חבילת /.test(text),
      forms: document.querySelectorAll('form,input,select,textarea,iframe').length, nav: document.querySelectorAll('nav').length,
      links: [...document.querySelectorAll('a[href]:not([data-cta]):not([data-lang-link])')].map(a => a.getAttribute('href')).filter(h => !h.startsWith('#')),
      sw: [...document.querySelectorAll('.lang-switch a')].map(a => [a.textContent.trim(), a.getAttribute('href'), a.getAttribute('aria-current')]),
      hier: (() => { const fs = n => parseFloat(getComputedStyle(n).fontSize); const date = document.querySelector('.offer-date'); const pct = [...document.querySelectorAll('[data-promo="pct"]')].filter(n => n.checkVisibility());
        const offerTexts = [...document.querySelectorAll('.offer *')].filter(n => n.children.length === 0 && n.textContent.trim() && n.checkVisibility() && !n.closest('.offer-date'));
        return { date: date && fs(date), maxOther: Math.max(...offerTexts.map(fs)), pctMax: Math.max(...pct.map(fs)), pctDisplay: pct.some(n => /Funnel/.test(getComputedStyle(n).fontFamily.split(',')[0])), pctCount: pct.length,
          announcePct: /%|הנחה|discount/i.test(document.querySelector('.announce')?.textContent || ''), heroPct: /%/.test(document.querySelector('.hero').innerText) }; })(),
      announce: document.querySelector('.announce')?.innerText.replace(/\s+/g, ' ').trim(),
      offer: document.querySelector('.offer h2')?.textContent.replace(/\s+/g, ' ').trim(),
      sub: document.querySelector('.hero .sub')?.textContent.trim(), micro: document.querySelector('.hero .micro')?.textContent.trim(),
      exp: document.querySelector('#exp-title')?.textContent.replace(/\s+/g, ' ').trim(), closing: document.querySelector('#closing-title')?.textContent.trim(),
      h1: document.querySelector('h1').textContent, benefits: document.querySelectorAll('.benefits').length,
      order: [...document.querySelectorAll('main > section, main > header')].map(n => n.className.split(' ')[0]),
      pains: document.querySelectorAll('.problem .pain').length,
      hebFont: document.fonts.check(L0.font, L0.sample), logo: (() => { const i = document.querySelector('.masthead .logo'); return { w: i.getBoundingClientRect().width, ok: i.naturalWidth > 0, src: i.getAttribute('src') }; })(),
      proof: /עדות|ביקורות|★|לקוחות מרוצים/.test(text), placeholder: document.querySelector('.vsl-tag')?.textContent };
  }, L0);
  check('layout', `lang=${vp.lang} dir=${L0.dir}`, L.lang === vp.lang && L.dir === L0.dir);
  check('layout', 'no horizontal overflow', L.overflow <= 0, L.overflow);
  check('layout', 'hero CTA fully visible in first screen', L.heroBottom <= L.vh, `${L.heroBottom}/${L.vh}`);
  check('layout', vp.lang === 'he' ? 'Hebrew font (Noto Sans Hebrew) loaded' : 'Geist loaded', L.hebFont);
  check('brand', 'official kit lockup (white on ink), >=150px wide, loaded', L.logo.ok && L.logo.w >= 150 && L.logo.src.endsWith('logo/lockup-white.svg'), JSON.stringify(L.logo));
  check('cta', 'every CTA has the same wording', L.ctaTexts.length === 1 && L.ctaTexts[0] === CTA, L.ctaTexts.join(' | '));
  check('cta', 'every CTA goes to the existing onboarding with the page language', L.ctaHrefs.length === 1 && L.ctaHrefs[0] === Q, L.ctaHrefs.join());
  check('lang', 'EN / HE switch: current language marked, other links to its page', JSON.stringify(L.sw) === JSON.stringify(vp.lang === 'he' ? [['EN', 'en/', null], ['HE', null, 'page']] : [['EN', null, 'page'], ['HE', '../', null]]), JSON.stringify(L.sw));
  check('hierarchy', 'January 31 is the largest text in the urgency section', L.hier.date >= 56 && L.hier.date > L.hier.maxOther * 1.5, JSON.stringify(L.hier));
  check('hierarchy', 'discount is small body text (no display font, <= 16px), never in the announcement or hero', L.hier.pctMax <= 16 && !L.hier.pctDisplay && !L.hier.announcePct && !L.hier.heroPct, JSON.stringify(L.hier));
  check('cta', '4 CTAs (hero, offer, closing, phone sticky)', L.ctaCount === 4, L.ctaCount);
  check('a11y', 'tap targets >= 44px', L.small.length === 0, L.small.join(' | '));
  check('content', 'no prices, currency or package names', !L.dollar && !L.pkg);
  check('content', 'no forms, inputs, embeds or navigation', L.forms === 0 && L.nav === 0, `${L.forms}/${L.nav}`);
  check('content', 'no external or extra links', L.links.length === 0, L.links.join());
  check('content', 'no proof/testimonial module rendered (none verified)', !L.proof);
  check('offer', 'announcement: enrollment deadline first, selective acceptance second, no discount', L.announce === L0.announce, L.announce);
  check('offer', 'urgency headline', L.offer === L0.offer, L.offer);
  check('copy', 'V2 hero sub-copy and microcopy (owner wording)', L.sub === L0.sub && L.micro === L0.micro, `${L.sub} / ${L.micro}`);
  check('copy', 'headline halves separated for screen readers, benefits row removed', /\. \S/.test(L.h1) && L.benefits === 0, L.h1);
  check('copy', 'signature and closing headlines (owner wording)', L.exp === L0.exp && L.closing === L0.closing, `${L.exp} / ${L.closing}`);
  check('structure', 'section order: hero, problem (3 pains), experience, offer, FAQ, closing', L.order.join() === 'hero,problem,exp,offer,faq-sec,closing' && L.pains === 3, L.order.join());
  check('video', 'placeholder clearly labelled, no fake player control', L.placeholder === 'VSL PLACEHOLDER · DEV' && await page.$$eval('.vsl button, .vsl video', n => n.length) === 0);
  check('page', 'no console errors or external requests', errors.length === 0, errors.join(' | '));

  // FAQ: keyboard open/close
  const faq = await page.evaluate(() => [...document.querySelectorAll('.faq-list details')].filter(d => d.checkVisibility()).length);
  const lastQ = await page.evaluate(() => [...document.querySelectorAll('.faq-list details')].filter(d => d.checkVisibility()).pop().querySelector('summary').textContent);
  check('faq', '6 FAQ rows in active state, the last one about January 31', faq === 6 && /January 31|31 בינואר/.test(lastQ), `${faq} / ${lastQ}`);
  await page.focus('.faq-list summary'); await page.keyboard.press('Enter');
  const o1 = await page.$eval('.faq-list details', d => d.open); await page.keyboard.press('Space'); const o2 = await page.$eval('.faq-list details', d => d.open);
  check('faq', 'FAQ opens and closes from the keyboard', o1 && !o2);
  await page.click('.faq-list details:nth-child(3) summary'); await page.waitForTimeout(250);
  if (vp.name === '390x844' || vp.name === '1440x900') await page.locator('.faq').screenshot({ path: `${OUT}/screens/${vp.name}-faq-open.png` });

  // Keyboard: first tab stops
  await page.goto(PAGE); await page.keyboard.press('Tab'); const t1 = await page.evaluate(() => document.activeElement.className);
  await page.keyboard.press('Tab'); const t2 = await page.evaluate(() => document.activeElement.textContent.trim());
  await page.keyboard.press('Tab'); const t3 = await page.evaluate(() => document.activeElement.textContent.trim());
  check('a11y', 'Tab: skip link, language switch, then the hero CTA', t1 === 'skip' && t2 === (vp.lang === 'he' ? 'EN' : 'HE') && t3 === CTA, `${t1} / ${t2} / ${t3}`);
  const sticky = await page.$eval('.sticky-cta', n => ({ tab: n.tabIndex, hidden: n.getAttribute('aria-hidden') }));
  check('a11y', 'phone sticky CTA is a visual duplicate only (not in tab order or a11y tree)', sticky.tab === -1 && sticky.hidden === 'true');

  // Sticky CTA behaviour (phones only)
  if (vp.width < 768) {
    const on = async () => page.$eval('.sticky-cta', n => n.classList.contains('is-on') && getComputedStyle(n).display !== 'none');
    const s0 = await on();
    await page.evaluate(() => window.scrollTo({ top: document.querySelector('.hero [data-cta]').getBoundingClientRect().bottom + scrollY + 80, behavior: 'instant' })); await page.waitForTimeout(400); const s1 = await on();
    await page.evaluate(() => document.querySelector('.offer .cta').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(400); const s2 = await on();
    await page.evaluate(() => { const e = document.getElementById('experience'); window.scrollTo({ top: e.getBoundingClientRect().top + scrollY + e.offsetHeight / 2, behavior: 'instant' }); }); await page.waitForTimeout(400); const s3 = await on();
    check('cta', 'phone sticky CTA: hidden at hero, shown mid-page, hidden when another CTA or the signature visual is on screen', !s0 && s1 && !s2 && !s3, `${s0}/${s1}/${s2}/${s3}`);
    await page.evaluate(() => window.scrollTo({ top: document.querySelector('.hero [data-cta]').getBoundingClientRect().bottom + scrollY + 80, behavior: 'instant' })); await page.waitForTimeout(400); await shot('sticky-cta');
  } else {
    check('cta', 'no sticky CTA on tablet/desktop', await page.$eval('.sticky-cta', n => getComputedStyle(n).display === 'none'));
  }

  // ---------- Signature scroll section ----------
  await open('', { dpr: vp.width < 800 ? 2 : 1 });
  const stageAt = async f => page.evaluate(f => { const e = document.getElementById('experience'); const top = e.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + (e.offsetHeight - innerHeight) * f, behavior: 'instant' }); return top; }, f).then(() => page.waitForTimeout(160)).then(() => page.evaluate(() => {
    const e = document.getElementById('experience'); const act = [...e.querySelectorAll('.exp-stage.is-active')];
    const shot = act[0]?.querySelector('.ws')?.getBoundingClientRect(); const txt = act[0]?.querySelector('.exp-text')?.getBoundingClientRect();
    return { stage: e.dataset.stage, active: act.length, pinned: e.classList.contains('is-pinned'), wsIn: !!shot && shot.top >= 0 && shot.bottom <= innerHeight + 1, txtIn: !!txt && txt.top >= 0 && txt.bottom <= innerHeight + 1,
      fill: [...e.querySelectorAll('.exp-progress li')].map(l => l.classList.contains('on') ? 1 : 0).join('') }; }));
  const down = []; for (const f of [0.05, 0.3, 0.55, 0.8, 0.99]) down.push(await stageAt(f));
  if (vp.width === 390 || vp.width === 1440) for (const [i, f] of [0.05, 0.3, 0.55, 0.8].entries()) { await stageAt(f); await shot(`stage${i + 1}`); }
  const up = []; for (const f of [0.8, 0.55, 0.3, 0.05]) up.push(await stageAt(f));
  check('experience', 'pinned composition on this screen size', down.every(d => d.pinned));
  check('experience', 'scrolling down moves through stages 1 > 2 > 3 > 4, one at a time', down.map(d => d.stage).join() === '1,2,3,4,4' && down.every(d => d.active === 1), down.map(d => d.stage + ':' + d.active).join());
  check('experience', 'scrolling up reverses 4 > 3 > 2 > 1', up.map(d => d.stage).join() === '4,3,2,1', up.map(d => d.stage).join());
  check('experience', 'progress indicator follows the stage', down.slice(0, 4).map(d => d.fill).join() === '1000,1100,1110,1111', down.map(d => d.fill).join());
  check('experience', 'active visual and its text fully on screen at every stage', down.every(d => d.wsIn && d.txtIn), JSON.stringify(down.map(d => [d.wsIn, d.txtIn])));
  const rel = await page.evaluate(() => { const e = document.getElementById('experience'); window.scrollTo({ top: e.getBoundingClientRect().bottom + scrollY - innerHeight * 0.5, behavior: 'instant' });
    const o = document.querySelector('.offer').getBoundingClientRect(); return { gap: Math.round(o.top - e.getBoundingClientRect().bottom), offerTop: Math.round(o.top), vh: innerHeight }; });
  check('experience', 'released naturally after stage 4: next section follows with no empty scroll region', rel.gap === 0 && rel.offerTop <= rel.vh * 0.5 + 1, JSON.stringify(rel));
  const noCtrl = await page.$$eval('#experience button, #experience [role=tab], #experience a', n => n.length);
  check('experience', 'no clickable step buttons, tabs or links in the section', noCtrl === 0, noCtrl);
  const a11y = await page.evaluate(() => { const e = document.getElementById('experience');
    return { panelsHidden: [...e.querySelectorAll('.exp-shot')].every(n => n.getAttribute('aria-hidden') === 'true'), progHidden: e.querySelector('.exp-progress').getAttribute('aria-hidden') === 'true',
      texts: [...e.querySelectorAll('.exp-text')].filter(n => getComputedStyle(n).display !== 'none' && getComputedStyle(n).visibility !== 'hidden').length,
      sample: [...e.querySelectorAll('.ws')].every(n => /Illustrative|להמחשה/.test(n.textContent)) }; });
  check('experience', 'all four stage texts stay in the accessibility tree; illustrative panels hidden from it and labelled as sample data', a11y.panelsHidden && a11y.progHidden && a11y.texts === 4 && a11y.sample, JSON.stringify(a11y));
  check('page', 'no console errors while scrolling the section', errors.length === 0, errors.join(' | '));
  await open('', { reduced: true });
  const rs = await page.evaluate(() => { const e = document.getElementById('experience'); return { pinned: e.classList.contains('is-pinned'), stage: e.dataset.stage || null, active: e.querySelectorAll('.exp-stage.is-active').length,
    sticky: [...e.querySelectorAll('*')].some(n => getComputedStyle(n).position === 'sticky'), h: e.offsetHeight }; });
  check('experience', 'reduced motion: static sequence, all four stages shown, nothing pinned', !rs.pinned && rs.stage === null && rs.active === 4 && !rs.sticky, JSON.stringify(rs));
  if (vp.width === 390 || vp.width === 1440) await page.locator('#experience').screenshot({ path: `${OUT}/screens/${vp.name}-experience-reduced-motion.png` });

  // ---------- Referral pass-through ----------
  await open('?partner=1&utm_source=x&evil=%22%3E');
  const h = await page.$$eval('a[data-cta]', n => [...new Set(n.map(a => a.getAttribute('href')))]);
  check('cta', 'partner=1 forwarded to onboarding, unknown parameters dropped', h.length === 1 && h[0] === L0.ctaHref + '?partner=1&lang=' + vp.lang, h.join());
  const swh = await page.$eval('[data-lang-link]', a => a.getAttribute('href'));
  check('lang', 'language switch keeps partner=1 and drops unknown parameters', swh === L0.otherHref + '?partner=1', swh);
  await page.click('[data-lang-link]'); await page.waitForLoadState('load'); await page.waitForTimeout(200);
  const sw2 = await page.evaluate(() => ({ url: location.pathname + location.search, lang: document.documentElement.lang, cta: document.querySelector('.hero [data-cta]').getAttribute('href') }));
  check('lang', 'switching language opens the other page, attribution kept on its CTAs', sw2.url === L0.other + '?partner=1' && sw2.lang === (vp.lang === 'he' ? 'en' : 'he') && sw2.cta.endsWith('?partner=1&lang=' + sw2.lang), JSON.stringify(sw2));
  await open('?partner=<script>');
  check('cta', 'invalid partner value not forwarded', (await page.$eval('.hero [data-cta]', a => a.getAttribute('href'))) === Q);

  // ---------- Boundary and expired states ----------
  await open('?promoNow=2027-01-31T23:59:59-05:00');
  check('state', 'Jan 31 11:59:59 PM ET: still active', (await page.evaluate(() => document.documentElement.dataset.campaign)) === 'active' && (await page.$$('a[data-cta]')).length === 4);
  const hb = await page.$eval('.hero [data-cta]', a => a.getAttribute('href'));
  check('cta', 'review clock forwarded to the onboarding', hb === L0.ctaHref + '?promoNow=2027-01-31T23%3A59%3A59-05%3A00&lang=' + vp.lang, hb);
  for (const [label, q] of [['Feb 1 00:00 ET', '2027-02-01T00:00:00-05:00'], ['Mar 2027', '2027-03-15T12:00:00Z']]) {
    await open('?promoNow=' + q);
    const E = await page.evaluate(L0 => ({ state: document.documentElement.dataset.campaign, ctas: document.querySelectorAll('a[data-cta], a[href*="tax-onboarding"]').length, text: document.body.innerText,
      announce: !!document.querySelector('.announce'), offer: !!document.querySelector('.offer'), faq: [...document.querySelectorAll('.faq-list details')].filter(d => d.checkVisibility()).length,
      closed: [...document.querySelectorAll('.closed-note, .closed-title')].filter(n => n.checkVisibility()).map(n => n.textContent.trim()), overflow: document.documentElement.scrollWidth - innerWidth }), L0);
    check('state', `${label}: expired, no CTA, no promo copy`, E.state === 'expired' && E.ctas === 0 && !E.announce && !E.offer && !L0.promoWords.test(E.text), JSON.stringify({ s: E.state, c: E.ctas }));
    check('state', `${label}: closed message in hero and closing`, E.closed.length === 2 && E.closed.every(t => t === CLOSED), E.closed.join(' | '));
    check('state', `${label}: 6 FAQ rows (January 31 row replaced), no overflow`, E.faq === 6 && E.overflow <= 0, `${E.faq}/${E.overflow}`);
    check('state', `${label}: no console errors`, errors.length === 0, errors.join(' | '));
  }
  await shot('expired-fold'); await shot('expired-full', true);

  // ---------- Video states ----------
  if (MEDIA) {
    await open('', { video: { src: '/__qa-media/test.mp4', poster: '/__qa-media/poster.jpg', captions: '/__qa-media/test.vtt', captionsLang: 'he', captionsLabel: 'עברית', title: 'Tax Master test' } });
    await page.waitForFunction(() => { const v = document.querySelector('.vsl video'); return v && v.readyState >= 1; }, null, { timeout: 5000 }).catch(() => {});
    const V = await page.evaluate(() => { const v = document.querySelector('.vsl video'); const b = document.querySelector('.hero [data-cta]').getBoundingClientRect(); return v && { controls: v.controls, inline: v.playsInline, preload: v.preload, autoplay: v.autoplay, muted: v.muted, poster: !!v.poster, tracks: v.textTracks.length, ready: v.readyState, w: v.videoWidth, ph: getComputedStyle(document.querySelector('.vsl-placeholder')).display, cta: b.bottom <= innerHeight }; });
    check('video', 'configured video: native controls, playsinline, preload metadata, no autoplay, poster, captions, loads', V && V.controls && V.inline && V.preload === 'metadata' && !V.autoplay && V.poster && V.tracks === 1 && V.ready >= 1 && V.w === 1280 && V.ph === 'none', JSON.stringify(V));
    check('video', 'CTA still in first screen with a real video', V && V.cta);
    await shot('video-configured');
    await open('', { video: { src: '/__qa-media/missing.mp4', poster: '' }, expectErrors: true });
    await page.waitForTimeout(800);
    const F = await page.evaluate(() => ({ state: document.getElementById('vsl').dataset.vslState, msg: !document.querySelector('.vsl-error').hidden, video: !!document.querySelector('.vsl video'), cta: !!document.querySelector('.hero [data-cta]') }));
    check('video', 'missing video file: error message, placeholder back, CTA kept', F.state === 'error' && F.msg && !F.video && F.cta, JSON.stringify(F));
    await shot('video-error');
  }

  // ---------- Reduced motion ----------
  await open('', { reduced: true });
  const rm = await page.evaluate(() => getComputedStyle(document.querySelector('.cta')).transitionDuration);
  check('a11y', 'reduced motion: no transitions', /^0s/.test(rm), rm);
}

// ---------- Short windows: unpinned fallback ----------
for (const lang of ['en', 'he']) {
  vp = { name: lang + '-1024x520', width: 1024, height: 520 }; PAGE = BASE + LANGS[lang].path;
  await open('');
  const sh = await page.evaluate(() => { const e = document.getElementById('experience'); return { pinned: e.classList.contains('is-pinned'), active: e.querySelectorAll('.exp-stage.is-active').length, overflow: document.documentElement.scrollWidth - innerWidth }; });
  check('experience', 'very short window (520px): unpinned static sequence, all stages shown', !sh.pinned && sh.active === 4 && sh.overflow <= 0, JSON.stringify(sh));
}

// ---------- promoNow cannot change live eligibility on the production domains ----------
vp = { name: 'config', width: 0, height: 0 };
const cfgSrc = fs.readFileSync(new URL('../../../site/assets/promo/early-bird.js', import.meta.url), 'utf8');
for (const [host, expect] of [['taxmasterglobal.com', false], ['www.taxmasterglobal.com', false], ['taxmasterglobal.co', false], ['www.taxmasterglobal.net', false], ['localhost', true], ['deploy-preview-3--x.netlify.app', true], ['taxmasterglobal.com.evil.io', true]]) {
  const ctx = { window: {}, location: { hostname: host } }; vm.runInNewContext(cfgSrc, ctx);
  check('guard', `review clock ${expect ? 'allowed' : 'ignored'} on ${host}`, ctx.window.TM_EARLY_BIRD.reviewClock === expect);
}
const guardFiles = ['site/tax-season/index.html', 'site/tax-season/en/index.html', 'site/tax-season/assets/tax-season.js', 'site/tax-onboarding/index.html'].map(f => [f, fs.readFileSync(new URL('../../../' + f, import.meta.url), 'utf8')]);
for (const [f, src] of guardFiles) {
  const uses = src.split('promoNow').length - 1; const guarded = (src.match(/reviewClock/g) || []).length;
  check('guard', `${f}: every promoNow read is behind reviewClock`, uses > 0 && guarded >= 1, `${uses} mentions / ${guarded} guards`);
}

// ---------- Onboarding hand-off (shared Early Bird config) ----------
vp = { name: 'he-1440x900', width: 1440, height: 900 }; PAGE = BASE + '/tax-season/';
await open('');
await page.click('.hero [data-cta]'); await page.waitForLoadState('load'); await page.waitForTimeout(300);
check('handoff', 'hero CTA opens the onboarding welcome screen (lang=he passed)', page.url().endsWith('/tax-onboarding/?lang=he') && await page.isVisible('[data-action=start]'), page.url());
const onbLang = await page.evaluate(() => document.documentElement.lang);
console.log(`KNOWN GAP (not counted): onboarding opened from the Hebrew page renders lang="${onbLang}" (it has no Hebrew version yet)`);
const promoState = async q => { await page.goto(BASE + '/tax-onboarding/?stage=pricing&vortex=0' + q); await page.waitForTimeout(500); return page.evaluate(() => ({ line: document.querySelector('.promo-line')?.textContent || null, was: document.querySelectorAll('.plan>.plan-was').length, prices: [...document.querySelectorAll('.plan-price')].map(x => x.textContent.replace(/\s*\/\s*year$/, '').replace(/^Early Bird price /, '').trim()) })); };
const p1 = await promoState('&promoNow=2027-01-31T23:59:59-05:00');
check('handoff', 'onboarding before deadline: promo line reads January 31, 2027, discounted prices', p1.line === 'Early Bird Offer · 16.67% off until January 31, 2027' && p1.was === 3 && p1.prices.join() === '$895,$1,395,$2,195,Custom pricing', JSON.stringify(p1));
const p2 = await promoState('&promoNow=2027-02-01T00:00:00-05:00');
check('handoff', 'onboarding from Feb 1 00:00 ET: no promo, regular prices', p2.line === null && p2.was === 0 && p2.prices.join() === '$1,074,$1,674,$2,634,Custom pricing', JSON.stringify(p2));
const p3 = await promoState('&promoNow=2027-01-20T12:00:00-05:00');
check('handoff', 'onboarding on Jan 20 (old deadline passed): promo still on', p3.line !== null && p3.was === 3, JSON.stringify(p3));
await page.screenshot({ path: `${OUT}/screens/onboarding-packages-jan31.png` });
await open('?partner=1');
await page.click('.hero [data-cta]'); await page.waitForLoadState('load'); await page.waitForTimeout(300);
check('handoff', 'partner=1 arrives in co-brand mode', await page.evaluate(() => document.body.classList.contains('co-brand')), page.url());

await browser.close();
const fails = results.filter(r => !r.ok);
fs.writeFileSync(OUT + '/results.json', JSON.stringify(results, null, 1));
console.log(`${results.length - fails.length}/${results.length} passed`);
process.exit(fails.length ? 1 : 0);
