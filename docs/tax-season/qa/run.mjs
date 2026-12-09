// Tax Master tax season campaign page QA, Hebrew (/tax-season/) and English (/tax-season/en/): layout, CTA, language switch,
// messaging hierarchy, campaign states, video states, a11y basics, onboarding hand-off.
// Usage: node docs/tax-season/qa/run.mjs http://localhost:8090 OUT_DIR [MEDIA_DIR]
//   Serve the site/ folder at the base URL. MEDIA_DIR (optional) holds synthetic test.mp4 / poster.jpg / test.vtt
//   used only to test the real-video state through a routed config; nothing is added to the site.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, BASE, OUT, MEDIA] = process.argv;
const LANGS = {
  he: { path: '/tax-season/', other: '/tax-season/en/', otherHref: 'en/', dir: 'rtl', cta: 'לקבלת הצעת מחיר מותאמת', ctaHref: '../tax-onboarding/',
    closed: 'ההרשמה הפתוחה הסתיימה.', announce: 'ההרשמה הפתוחה מסתיימת ב־31 בינואר 2027 · לאחר מכן, הצטרפות לאחר בחינה פרטנית בלבד',
    offer: 'ההרשמה הפתוחה מסתיימת ב־31 בינואר.', promoWords: /16\.67|הנחה/, font: '700 16px "Noto Sans Hebrew"', sample: 'שלום' },
  en: { path: '/tax-season/en/', other: '/tax-season/', otherHref: '../', dir: 'ltr', cta: 'Get My Personalized Quote', ctaHref: '../../tax-onboarding/',
    closed: 'Open enrollment has closed.', announce: 'Open enrollment closes January 31, 2027 · After that, new clients by individual review only',
    offer: 'Open enrollment closes January 31.', promoWords: /16\.67|discount|early-bird/i, font: '700 16px "Geist"', sample: 'Quote' },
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
  check('cta', '5 CTAs (hero, process, offer, closing, phone sticky)', L.ctaCount === 5, L.ctaCount);
  check('a11y', 'tap targets >= 44px', L.small.length === 0, L.small.join(' | '));
  check('content', 'no prices, currency or package names', !L.dollar && !L.pkg);
  check('content', 'no forms, inputs, embeds or navigation', L.forms === 0 && L.nav === 0, `${L.forms}/${L.nav}`);
  check('content', 'no external or extra links', L.links.length === 0, L.links.join());
  check('content', 'no proof/testimonial module rendered (none verified)', !L.proof);
  check('offer', 'announcement: enrollment deadline first, selective acceptance second, no discount', L.announce === L0.announce, L.announce);
  check('offer', 'urgency headline', L.offer === L0.offer, L.offer);
  check('video', 'placeholder clearly labelled, no fake player control', L.placeholder === 'VSL PLACEHOLDER · DEV' && await page.$$eval('.vsl button, .vsl video', n => n.length) === 0);
  check('page', 'no console errors or external requests', errors.length === 0, errors.join(' | '));

  // FAQ: keyboard open/close
  const faq = await page.evaluate(() => document.querySelectorAll('.faq-list details').length);
  check('faq', '9 FAQ rows in active state', faq === 9, faq);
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
    await page.evaluate(() => document.querySelector('#pain-title').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(400); const s1 = await on();
    await page.evaluate(() => document.querySelector('.offer .cta').scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(400); const s2 = await on();
    check('cta', 'phone sticky CTA: hidden at hero, shown mid-page, hidden when another CTA is on screen', !s0 && s1 && !s2, `${s0}/${s1}/${s2}`);
    await page.evaluate(() => document.querySelector('#pain-title').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(400); await shot('sticky-cta');
  } else {
    check('cta', 'no sticky CTA on tablet/desktop', await page.$eval('.sticky-cta', n => getComputedStyle(n).display === 'none'));
  }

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
  check('state', 'Jan 31 11:59:59 PM ET: still active', (await page.evaluate(() => document.documentElement.dataset.campaign)) === 'active' && (await page.$$('a[data-cta]')).length === 5);
  const hb = await page.$eval('.hero [data-cta]', a => a.getAttribute('href'));
  check('cta', 'review clock forwarded to the onboarding', hb === L0.ctaHref + '?promoNow=2027-01-31T23%3A59%3A59-05%3A00&lang=' + vp.lang, hb);
  for (const [label, q] of [['Feb 1 00:00 ET', '2027-02-01T00:00:00-05:00'], ['Mar 2027', '2027-03-15T12:00:00Z']]) {
    await open('?promoNow=' + q);
    const E = await page.evaluate(L0 => ({ state: document.documentElement.dataset.campaign, ctas: document.querySelectorAll('a[data-cta], a[href*="tax-onboarding"]').length, text: document.body.innerText,
      announce: !!document.querySelector('.announce'), offer: !!document.querySelector('.offer'), faq: document.querySelectorAll('.faq-list details').length,
      closed: [...document.querySelectorAll('.closed-note, .closed-title')].filter(n => n.checkVisibility()).map(n => n.textContent.trim()), overflow: document.documentElement.scrollWidth - innerWidth }), L0);
    check('state', `${label}: expired, no CTA, no promo copy`, E.state === 'expired' && E.ctas === 0 && !E.announce && !E.offer && !L0.promoWords.test(E.text), JSON.stringify({ s: E.state, c: E.ctas }));
    check('state', `${label}: closed message in hero and closing`, E.closed.length === 2 && E.closed.every(t => t === CLOSED), E.closed.join(' | '));
    check('state', `${label}: 5 FAQ rows (deadline rows removed), no overflow`, E.faq === 5 && E.overflow <= 0, `${E.faq}/${E.overflow}`);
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
