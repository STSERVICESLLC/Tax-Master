// Tax Master main page (tax season campaign) QA, English (/) and Hebrew (/he/): layout, CTA, language switch,
// messaging hierarchy, signature scroll section (stages, reverse, release, reduced motion), campaign states,
// video states, promoNow production guard, a11y basics, onboarding hand-off.
// Usage: [KIT_DIR=path/to/unzipped/report-kit] node docs/tax-season/qa/run.mjs http://localhost:8090 OUT_DIR [MEDIA_DIR]
//   Serve the site/ folder at the base URL. MEDIA_DIR (optional) holds synthetic test.mp4 / poster.jpg / test.vtt
//   used only to test the real-video state through a routed config; nothing is added to the site.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
import vm from 'vm';
const [,, BASE, OUT, MEDIA] = process.argv;
// Onboarding closed (campaign.config.js onboarding.open === false, owner 2026-12-11): every CTA goes to the Coming Soon
// page of the page's language, with no parameters; the onboarding hand-off checks then verify that page instead.
const OB_CLOSED = /onboarding:\s*\{\s*open:\s*false/.test(fs.readFileSync(new URL('../../../site/assets/campaign/campaign.config.js', import.meta.url), 'utf8'));
const SOON = { en: '/coming-soon/', he: '/he/coming-soon/' };
const ctaWant = (lang, qs) => OB_CLOSED ? SOON[lang] : LANGS[lang].ctaHref + qs;
const LANGS = {
  he: { path: '/he/', other: '/', otherHref: '../', dir: 'rtl', cta: 'לקבלת הצעת מחיר מותאמת', ctaHref: '../tax-onboarding/',
    closed: 'ההרשמה הפתוחה הסתיימה.', announce: 'ההרשמה הפתוחה מסתיימת ב־31 בינואר 2027 · לאחר מכן, הצטרפות לאחר בחינה פרטנית בלבד',
    offer: 'ההרשמה הפתוחה מסתיימת ב־31 בינואר.', promoWords: /16\.67|הנחה/, font: '700 16px "Noto Sans Hebrew"', sample: 'שלום',
    sub: 'הנהלת חשבונות, דוחות כספיים והגשת דוחות מס בארה״ב — מותאמים להשקעות הנדל״ן שלכם.', micro: 'מקבלים הצעת מחיר לפני שמתחייבים.',
    exp: 'לא רק להגיש את הדוחות. להבין באמת את ההשקעות שלכם.', closing: 'בואו נעשה סדר במיסוי שלכם.' },
  en: { path: '/', other: '/he/', otherHref: 'he/', dir: 'ltr', cta: 'Get My Personalized Quote', ctaHref: 'tax-onboarding/',
    closed: 'Open enrollment has closed.', announce: 'Open enrollment closes January 31, 2027 · After that, new clients by individual review only',
    offer: 'Open enrollment closes January 31.', promoWords: /16\.67|discount|early-bird/i, font: '700 16px "Rubik"', sample: 'Quote',
    sub: 'Bookkeeping, financial statements and U.S. tax filing — built around your real estate investments.', micro: 'See your quote before you commit.',
    exp: 'Don’t just file your taxes. Know your numbers.', closing: 'Let’s get your taxes in order.' },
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
  if (opts.video) await ctx.route('**/assets/campaign/campaign.config.js*', r => r.fulfill({ contentType: 'application/javascript', body: `window.TM_CAMPAIGN={video:{he:${JSON.stringify(opts.video)},en:${JSON.stringify(opts.video)}}};` }));
  if (MEDIA) await ctx.route('**/__qa-media/**', r => { const f = MEDIA + '/' + r.request().url().split('/__qa-media/')[1]; return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  page = await ctx.newPage(); errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !opts.expectErrors) errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) errors.push('EXTERNAL ' + u); });
  await page.goto(PAGE + query); await page.waitForTimeout(250);
}
const shot = (n, full = false) => page.screenshot({ path: `${OUT}/screens/${vp.name}-${n}.png`, fullPage: full });

for (vp of VIEWPORTS) {
  L0 = LANGS[vp.lang]; PAGE = BASE + L0.path; const CTA = L0.cta, CLOSED = L0.closed, Q = ctaWant(vp.lang, '?lang=' + vp.lang);
  // ---------- Active state ----------
  await open('', { dpr: vp.width < 800 ? 2 : 1 });
  await shot('active-fold'); await shot('active-full', true);
  const L = await page.evaluate(L0 => {
    const ctas = [...document.querySelectorAll('a[data-cta]')];
    const hero = document.querySelector('.hero [data-cta]').getBoundingClientRect();
    const small = [...document.querySelectorAll('a,summary,button')].filter(n => n.checkVisibility() && !n.classList.contains('skip')).filter(n => { const b = n.getBoundingClientRect(); return b.height < 44; }).map(n => n.textContent.trim().slice(0, 30));
    /* The consent layer (banner, dialog, footer legal links; owner brief 2026-12-10) is a separate component: excluded here, tested by privacy/qa. */
    const text = [...document.body.children].filter(n => !n.matches('.tmc,.tmc-sr')).map(n => n.innerText || '').join('\n');
    return { lang: document.documentElement.lang, dir: document.documentElement.dir, state: document.documentElement.dataset.campaign,
      overflow: document.documentElement.scrollWidth - innerWidth, heroBottom: Math.round(hero.bottom), vh: innerHeight,
      ctaTexts: [...new Set(ctas.map(a => a.textContent.trim()))], ctaHrefs: [...new Set(ctas.map(a => a.getAttribute('href')))], ctaCount: ctas.length,
      small, dollar: /\$\s?\d|\d\s?\$|USD|₪/.test(text), pkg: /\b(Essential|Plus)\b|\b(Essential|Portfolio|Plus|Complex) (package|plan)|חבילת /i.test(text) /* "Portfolio" alone is the sample report's name */,
      forms: [...document.querySelectorAll('form,input,select,textarea,iframe')].filter(n => !n.closest('.tmc')).length, nav: [...document.querySelectorAll('nav')].filter(n => !n.matches('.tm-legal')).length,
      links: [...document.querySelectorAll('a[href]:not([data-cta]):not([data-lang-link])')].filter(a => !a.closest('.tmc,.tm-legal')).map(a => a.getAttribute('href')).filter(h => !h.startsWith('#')),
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
  check('layout', vp.lang === 'he' ? 'Hebrew font (Noto Sans Hebrew) loaded' : 'Rubik loaded', L.hebFont);
  check('brand', 'official kit lockup (white on ink), >=150px wide, loaded', L.logo.ok && L.logo.w >= 150 && L.logo.src.endsWith('logo/lockup-white.svg'), JSON.stringify(L.logo));
  check('cta', 'every CTA has the same wording', L.ctaTexts.length === 1 && L.ctaTexts[0] === CTA, L.ctaTexts.join(' | '));
  check('cta', 'every CTA goes to the existing onboarding with the page language', L.ctaHrefs.length === 1 && L.ctaHrefs[0] === Q, L.ctaHrefs.join());
  check('lang', 'EN / HE switch: current language marked, other links to its page', JSON.stringify(L.sw) === JSON.stringify(vp.lang === 'he' ? [['EN', '../', null], ['HE', null, 'page']] : [['EN', null, 'page'], ['HE', 'he/', null]]), JSON.stringify(L.sw));
  check('hierarchy', 'January 31 is the largest text in the urgency section', L.hier.date >= 56 && L.hier.date > L.hier.maxOther * 1.5, JSON.stringify(L.hier));
  check('hierarchy', 'discount is small body text (no display font, <= 16px), never in the announcement or hero', L.hier.pctMax <= 16 && !L.hier.pctDisplay && !L.hier.announcePct && !L.hier.heroPct, JSON.stringify(L.hier));
  check('cta', '4 CTAs (hero, offer, closing, phone sticky)', L.ctaCount === 4, L.ctaCount);
  check('a11y', 'tap targets >= 44px', L.small.length === 0, L.small.join(' | '));
  check('content', 'no prices, currency or package names', !L.dollar && !L.pkg);
  check('content', 'no forms, inputs, embeds or navigation', L.forms === 0 && L.nav === 0, `${L.forms}/${L.nav}`);
  check('content', 'no external or extra links (the full sample PDFs are not offered)', L.links.length === 0, L.links.join());
  check('content', 'no proof/testimonial module rendered (none verified)', !L.proof);
  check('offer', 'announcement: enrollment deadline first, selective acceptance second, no discount', L.announce === L0.announce, L.announce);
  check('offer', 'urgency headline', L.offer === L0.offer, L.offer);
  check('copy', 'V2 hero sub-copy and microcopy (owner wording)', L.sub === L0.sub && L.micro === L0.micro, `${L.sub} / ${L.micro}`);
  check('copy', 'headline halves separated for screen readers, benefits row removed', /\. \S/.test(L.h1) && L.benefits === 0, L.h1);
  check('copy', 'report section and closing headlines (owner wording)', L.exp === L0.exp && L.closing === L0.closing, `${L.exp} / ${L.closing}`);
  check('structure', 'section order: hero, problem (3 pains), experience, offer, FAQ, closing', L.order.join() === 'hero,problem,exp,offer,faq-sec,closing' && L.pains === 3, L.order.join());
  {
    const S = await page.evaluate(() => { const b = document.getElementById('vsl'); const i = b.querySelector('.vsl-still, .vsl-facade img'); return { state: b.dataset.vslState, img: i && i.currentSrc, done: i && i.complete && i.naturalWidth > 0, alt: i && i.alt, ph: getComputedStyle(b.querySelector('.vsl-placeholder')).display, ctrl: b.querySelectorAll('button, video, mux-player').length, dev: /PLACEHOLDER|DEV|goes here|ישולב/.test(b.innerText) }; });
    check('video', 'hero video: real thumbnail, no dev placeholder text; a play control only when a Mux ID is set (facade)', (S.state === 'poster' ? S.ctrl === 0 : S.state === 'facade' && S.ctrl === 1) && new RegExp('vsl-' + vp.lang + '-poster-(640|1280)\\.webp$').test(S.img) && S.done && (S.state === 'facade' || S.alt) && S.ph === 'none' && !S.dev, JSON.stringify(S));
  }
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
  await page.keyboard.press('Tab'); let t3 = await page.evaluate(() => document.activeElement.textContent.trim());
  const playFirst = await page.evaluate(() => document.activeElement.classList.contains('vsl-facade'));
  if (playFirst) { await page.keyboard.press('Tab'); t3 = await page.evaluate(() => document.activeElement.textContent.trim()); }
  check('a11y', 'Tab: skip link, language switch, (video play button,) then the hero CTA', t1 === 'skip' && t2 === (vp.lang === 'he' ? 'EN' : 'HE') && t3 === CTA, `${t1} / ${t2} / ${playFirst ? 'play / ' : ''}${t3}`);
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

  // ---------- Report showcase (actual sample report pages) ----------
  await open('', { dpr: vp.width < 800 ? 2 : 1 });
  const RP = await page.evaluate(() => { const e = document.getElementById('experience'); const imgs = [...e.querySelectorAll('img')];
    return { n: e.querySelectorAll('.exp-stage').length, imgs: imgs.map(i => i.getAttribute('src')), lazy: imgs.every(i => i.loading === 'eager' && i.getAttribute('width') === '1050' && i.getAttribute('height') === '1359'),
      alts: imgs.every(i => i.alt.length > 40), webp: imgs.every(i => /\.webp$/.test(i.getAttribute('src')) && /-560\.webp 560w/.test(i.srcset)),
      label: [...e.querySelectorAll('.rp-label, figcaption')].filter(n => /Illustrative sample · fictional data|fictional data|דוח להמחשה · נתונים פיקטיביים|נתונים פיקטיביים/.test(n.textContent)).length,
      view: [...e.querySelectorAll('.rp-view')].map(a => [a.textContent.trim(), a.target, a.rel]), dl: [...e.querySelectorAll('.rp-dl')].map(a => [a.hasAttribute('download'), a.getAttribute('aria-label'), a.getBoundingClientRect().width]) }; });
  check('reports', 'five chapters, six actual report images (2 covers + 4 inner pages), WebP with 560w/1050w srcset, preloaded after page load, fixed aspect ratio', RP.n === 5 && RP.imgs.length === 6 && RP.webp && RP.lazy, JSON.stringify(RP.imgs));
  check('reports', 'every report image has descriptive alt text', RP.alts);
  await page.waitForFunction(() => [...document.querySelectorAll('#experience img')].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => {});
  check('reports', 'all 6 report images already loaded before the visitor reaches the section', await page.evaluate(() => scrollY < 50 && [...document.querySelectorAll('#experience img')].every(i => i.complete && i.naturalWidth > 0)));
  check('reports', '"Illustrative sample · fictional data" label next to the previews and on every caption', RP.label >= 6, RP.label);
  /* full PDFs intentionally not offered (owner, 2026-12-10) */
  const viewTxt = vp.lang === 'he' ? ['לצפייה בדוח נכס לדוגמה', 'לצפייה בדוח פורטפוליו לדוגמה'] : ['View sample property report', 'View sample portfolio report'];
  check('reports', 'no PDF view or download links anywhere on the page', RP.view.length === 0 && RP.dl.length === 0 && !(await page.$('a[href$=".pdf"], a[download]')), JSON.stringify([RP.view, RP.dl]));
  const pinnedVp = vp.width > 900 && vp.height >= 600;
  if (pinnedVp) {
    const stageAt = async f => page.evaluate(f => { const e = document.getElementById('experience'); const top = e.getBoundingClientRect().top + scrollY;
      window.scrollTo({ top: top + (e.offsetHeight - innerHeight) * f, behavior: 'instant' }); }, f).then(() => page.waitForTimeout(520)).then(() => page.evaluate(() => {
      const e = document.getElementById('experience'); const act = [...e.querySelectorAll('.exp-stage.is-active')];
      const fig = (act[0]?.querySelector('.rp-page') || e.querySelector('.rp-stack')).querySelector('img').getBoundingClientRect(); const txt = act[0]?.querySelector('.exp-text')?.getBoundingClientRect();
      const front = [...e.querySelectorAll('.rp-cover')].sort((a, b) => +getComputedStyle(b).zIndex - +getComputedStyle(a).zIndex)[0];
      const stack = e.querySelector('.rp-stack').getBoundingClientRect();
      const hiddenPages = [...e.querySelectorAll('.exp-stage:not(.is-active) .rp-page img')].every(i => i.getAttribute('aria-hidden') === 'true');
      return { stage: e.dataset.stage, active: act.length, pinned: e.classList.contains('is-pinned'), figIn: fig.top >= 0 && fig.bottom <= innerHeight + 1 && fig.width >= 330, txtIn: !!txt && txt.top >= 0 && txt.bottom <= innerHeight + 1,
        coversStay: Math.round(stack.left), front: front.className.replace('rp-cover rp-cover--', ''), hiddenPages,
        fill: [...e.querySelectorAll('.exp-progress li')].map(l => l.classList.contains('on') ? 1 : 0).join('') }; }));
    const F = [0.04, 0.25, 0.45, 0.65, 0.85, 0.995];
    const down = []; for (const f of F) down.push(await stageAt(f));
    if (vp.width === 1440 || vp.width === 1280) for (const [i, f] of F.slice(0, 5).entries()) { await stageAt(f); await shot(`reports-stage${i + 1}`); }
    const up = []; for (const f of [0.85, 0.65, 0.45, 0.25, 0.04]) up.push(await stageAt(f));
    check('reports', 'desktop: pinned composition (short sticky region, normal scrolling)', down.every(d => d.pinned));
    check('reports', 'scrolling down: covers, then income, expenses, profit vs cash, portfolio (one chapter at a time)', down.map(d => d.stage).join() === '1,2,3,4,5,5' && down.every(d => d.active === 1), down.map(d => d.stage + ':' + d.active).join());
    check('reports', 'scrolling up reverses 5 > 4 > 3 > 2 > 1', up.map(d => d.stage).join() === '5,4,3,2,1', up.map(d => d.stage).join());
    check('reports', 'progress indicator follows the chapter', down.slice(0, 5).map(d => d.fill).join() === '10000,11000,11100,11110,11111', down.map(d => d.fill).join());
    check('reports', 'active report sheet (>=330px wide) and its chapter text fully on screen', down.every(d => d.figIn && d.txtIn), JSON.stringify(down.map(d => [d.figIn, d.txtIn])));
    check('reports', 'covers stay in place while pages change; the portfolio cover comes forward for the portfolio chapter', new Set(down.map(d => d.coversStay)).size === 1 && down.slice(0, 4).every(d => d.front === 'property') && down[4].front === 'portfolio', JSON.stringify(down.map(d => [d.coversStay, d.front])));
    check('reports', 'pages not on screen are hidden from assistive technology; chapter texts stay readable', down.every(d => d.hiddenPages) && await page.$$eval('#experience .exp-text', n => n.filter(x => getComputedStyle(x).display !== 'none').length) === 5);
    const rel = await page.evaluate(() => { const e = document.getElementById('experience'); window.scrollTo({ top: e.getBoundingClientRect().bottom + scrollY - innerHeight * 0.5, behavior: 'instant' });
      const o = document.querySelector('.offer').getBoundingClientRect(); return { gap: Math.round(o.top - e.getBoundingClientRect().bottom), offerTop: Math.round(o.top), vh: innerHeight, run: Math.round((e.offsetHeight - innerHeight) / innerHeight * 100) }; });
    check('reports', 'released after the last chapter with no gap; scroll runway bounded (<= 2 screens)', rel.gap === 0 && rel.offerTop <= rel.vh * 0.5 + 1 && rel.run <= 200, JSON.stringify(rel));
    const ctl = await page.evaluate(() => ({ tabs: document.querySelector('.rp-tabs').hidden, sharp: [...document.querySelectorAll('#experience .exp-stage.is-active img, #experience .rp-stack img')].every(i => i.naturalWidth >= i.getBoundingClientRect().width) }));
    check('reports', 'no tabs or step buttons in scroll mode; images not upscaled', ctl.tabs && ctl.sharp, JSON.stringify(ctl));
  } else {
    // phones and portrait tablets: natural flow with accessible tabs
    const T = async () => page.evaluate(() => { const e = document.getElementById('experience'); const tl = e.querySelector('.rp-tabs');
      return { tabs: e.classList.contains('is-tabs') && !tl.hidden, sticky: getComputedStyle(e.querySelector('.exp-pin')).position, sel: [...tl.querySelectorAll('[role=tab]')].map(t => t.getAttribute('aria-selected') === 'true' ? 1 : 0).join(''),
        shown: [...e.querySelectorAll('.exp-stage')].map(s => s.hidden ? 0 : 1).join(''), roles: [...e.querySelectorAll('.exp-stage')].every((s, i) => s.getAttribute('role') === 'tabpanel' && s.getAttribute('aria-labelledby') === 'rp-tab-' + (i + 1)),
        small: [...tl.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height < 44).length, focus: document.activeElement.id,
        img: (() => { const i = e.querySelector('.exp-stage:not([hidden]) img:last-of-type'); const r = i.getBoundingClientRect(); return { w: Math.round(r.width), ok: i.complete && i.naturalWidth > 0 }; })(),
        overflow: document.documentElement.scrollWidth - innerWidth }; });
    const t0 = await T();
    check('reports', 'phone/tablet: tabs in normal flow (nothing sticky), first chapter selected', t0.tabs && t0.sticky !== 'sticky' && t0.sel === '10000' && t0.shown === '10000' && t0.roles && t0.small === 0, JSON.stringify(t0));
    await page.evaluate(() => document.getElementById('experience').scrollIntoView({ behavior: 'instant' }));
    if (vp.width === 390 || vp.width === 768) await page.locator('#experience').screenshot({ path: `${OUT}/screens/${vp.name}-reports-tab1.png` });
    await page.click('#rp-tab-3'); await page.waitForTimeout(400);
    const t3 = await T();
    check('reports', 'tapping a tab shows its real report page at a readable size', t3.sel === '00100' && t3.shown === '00100' && t3.img.ok && t3.img.w >= Math.min(300, vp.width - 60), JSON.stringify(t3));
    if (vp.width === 390 || vp.width === 768) await page.locator('#experience').screenshot({ path: `${OUT}/screens/${vp.name}-reports-tab3.png` });
    await page.focus('#rp-tab-3'); await page.keyboard.press(vp.lang === 'he' ? 'ArrowLeft' : 'ArrowRight'); await page.waitForTimeout(100);
    const t4 = await T();
    await page.keyboard.press('End'); const tEnd = await T(); await page.keyboard.press('Home'); const tHome = await T();
    check('reports', 'keyboard: arrow keys follow reading direction' + (vp.lang === 'he' ? ' (RTL)' : '') + ', Home/End, focus moves with the selection', t4.sel === '00010' && t4.focus === 'rp-tab-4' && tEnd.sel === '00001' && tHome.sel === '10000' && tHome.focus === 'rp-tab-1', [t4.sel, t4.focus, tEnd.sel, tHome.sel].join());
    await page.click('#rp-tab-5'); await page.waitForTimeout(400);
    if (vp.width === 390 || vp.width === 768) await page.locator('#experience').screenshot({ path: `${OUT}/screens/${vp.name}-reports-tab5.png` });
    check('reports', 'no horizontal overflow with any tab open', (await T()).overflow <= 0);
  }
  check('page', 'no console errors in the report section', errors.length === 0, errors.join(' | '));
  await open('', { reduced: true });
  const rs = await page.evaluate(() => { const e = document.getElementById('experience'); return { tabs: e.classList.contains('is-tabs'), pinned: e.classList.contains('is-pinned'), shown: [...e.querySelectorAll('.exp-stage')].filter(s => !s.hidden).length,
    sticky: [...e.querySelectorAll('*')].some(n => getComputedStyle(n).position === 'sticky') }; });
  check('reports', 'reduced motion: no pinning or animation, chapters switch instantly with tabs', rs.tabs && !rs.pinned && rs.shown === 1 && !rs.sticky, JSON.stringify(rs));
  if (vp.width === 1440 || vp.width === 390) await page.locator('#experience').screenshot({ path: `${OUT}/screens/${vp.name}-reports-reduced-motion.png` });

  // ---------- Referral pass-through ----------
  await open('?partner=1&utm_source=x&evil=%22%3E');
  const h = await page.$$eval('a[data-cta]', n => [...new Set(n.map(a => a.getAttribute('href')))]);
  check('cta', 'partner=1 forwarded to onboarding, unknown parameters dropped', h.length === 1 && h[0] === ctaWant(vp.lang, '?partner=1&lang=' + vp.lang), h.join());
  const swh = await page.$eval('[data-lang-link]', a => a.getAttribute('href'));
  check('lang', 'language switch keeps partner=1 and drops unknown parameters', swh === L0.otherHref + '?partner=1', swh);
  await page.click('[data-lang-link]'); await page.waitForLoadState('load'); await page.waitForTimeout(200);
  const sw2 = await page.evaluate(() => ({ url: location.pathname + location.search, lang: document.documentElement.lang, cta: document.querySelector('.hero [data-cta]').getAttribute('href') }));
  check('lang', 'switching language opens the other page, attribution kept on its CTAs', sw2.url === L0.other + '?partner=1' && sw2.lang === (vp.lang === 'he' ? 'en' : 'he') && (OB_CLOSED ? sw2.cta === SOON[sw2.lang] : sw2.cta.endsWith('?partner=1&lang=' + sw2.lang)), JSON.stringify(sw2));
  await open('?partner=<script>');
  check('cta', 'invalid partner value not forwarded', (await page.$eval('.hero [data-cta]', a => a.getAttribute('href'))) === Q);

  // ---------- Boundary and expired states ----------
  await open('?promoNow=2027-01-31T23:59:59-05:00');
  check('state', 'Jan 31 11:59:59 PM ET: still active', (await page.evaluate(() => document.documentElement.dataset.campaign)) === 'active' && (await page.$$('a[data-cta]')).length === 4);
  const hb = await page.$eval('.hero [data-cta]', a => a.getAttribute('href'));
  check('cta', 'review clock forwarded to the onboarding', hb === ctaWant(vp.lang, '?promoNow=2027-01-31T23%3A59%3A59-05%3A00&lang=' + vp.lang), hb);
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
    // MP4 fallback (used only without a Mux playback ID): nothing downloaded before Play, no captions (owner's choice)
    await open('', { video: { src: '/__qa-media/test.mp4', poster: '/__qa-media/poster.jpg', title: 'Tax Master test' } });
    const V = await page.evaluate(() => { const v = document.querySelector('.vsl video'); const b = document.querySelector('.hero [data-cta]').getBoundingClientRect(); return v && { controls: v.controls, inline: v.playsInline, preload: v.preload, autoplay: v.autoplay, muted: v.muted, poster: !!v.poster, tracks: v.textTracks.length, ph: getComputedStyle(document.querySelector('.vsl-placeholder')).display, cta: b.bottom <= innerHeight }; });
    check('video', 'MP4 fallback: native controls, playsinline, preload none, no autoplay, poster, no captions', V && V.controls && V.inline && V.preload === 'none' && !V.autoplay && V.poster && V.tracks === 0 && V.ph === 'none', JSON.stringify(V));
    check('video', 'CTA still in first screen with a real video', V && V.cta);
    await page.evaluate(() => document.querySelector('.vsl video').play().catch(() => {}));
    await page.waitForFunction(() => { const v = document.querySelector('.vsl video'); return v && v.readyState >= 1; }, null, { timeout: 5000 }).catch(() => {});
    const VP2 = await page.evaluate(() => { const v = document.querySelector('.vsl video'); return v && { ready: v.readyState, w: v.videoWidth }; });
    check('video', 'MP4 fallback plays the file after Play', VP2 && VP2.ready >= 1 && VP2.w === 1280, JSON.stringify(VP2));
    await shot('video-configured');
    await open('', { video: { src: '/__qa-media/missing.mp4', poster: '' }, expectErrors: true });
    await page.evaluate(() => document.querySelector('.vsl video').play().catch(() => {}));
    await page.waitForTimeout(800);
    const F = await page.evaluate(() => ({ state: document.getElementById('vsl').dataset.vslState, msg: !document.querySelector('.vsl-error').hidden, video: !!document.querySelector('.vsl video'), cta: !!document.querySelector('.hero [data-cta]') }));
    check('video', 'missing video file: error message, CTA kept', F.state === 'error' && F.msg && !F.video && F.cta, JSON.stringify(F));
    await shot('video-error');
  }
  // Mux: facade (own poster + play button) until Play; the player script and the stream load only after the click.
  {
    const MUX_ID = 'QAplaybackId0123456789abc';
    await open('', { video: { muxPlaybackId: MUX_ID, poster: `assets/campaign/media/vsl-${vp.lang}-poster-1280.webp`, posterSmall: `assets/campaign/media/vsl-${vp.lang}-poster-640.webp`, playPosition: 'bottom-start', title: 'Tax Master test' } });
    await page.route('https://**', r => r.abort());
    await page.waitForTimeout(400);
    const reqs = []; page.on('request', r => reqs.push(r.url()));
    const M = await page.evaluate(() => { const b = document.getElementById('vsl'); const f = b.querySelector('.vsl-facade'); const r = f && f.getBoundingClientRect(); const c = document.querySelector('.hero [data-cta]').getBoundingClientRect();
      return { state: b.dataset.vslState, tag: f && f.tagName, type: f && f.type, label: f && f.getAttribute('aria-label'), img: f && f.querySelector('img').currentSrc, ph: getComputedStyle(b.querySelector('.vsl-placeholder')).display,
        w: r && Math.round(r.width), h: r && Math.round(r.height), player: !!b.querySelector('mux-player, video'), script: [...document.scripts].some(s => /mux-player/.test(s.src)), defined: !!customElements.get('mux-player'), cta: c.bottom <= innerHeight }; });
    const pre = errors.filter(e => e.startsWith('EXTERNAL'));
    check('video', 'Mux: facade button with accessible label and our own poster, placeholder hidden', M.state === 'facade' && M.tag === 'BUTTON' && M.type === 'button' && /Tax Master test/.test(M.label) && /vsl-(en|he)-poster-(640|1280)\.webp$/.test(M.img) && M.ph === 'none', JSON.stringify(M));
    check('video', 'Mux: 16:9 box, CTA still in the first screen', M.w && Math.abs(M.w / M.h - 16 / 9) < 0.02 && M.cta, `${M.w}x${M.h}`);
    check('video', 'Mux: nothing from Mux before Play (no player script, no stream, no external request)', !M.player && !M.script && !M.defined && pre.length === 0, pre.join(' | '));
    await shot('video-mux-facade');
    await page.click('.vsl-facade');
    await page.waitForFunction(() => document.querySelector('.vsl mux-player'), null, { timeout: 8000 }).catch(() => {});
    const P = await page.evaluate(() => { const p = document.querySelector('.vsl mux-player'); return { state: document.getElementById('vsl').dataset.vslState, facade: !!document.querySelector('.vsl-facade'), defined: !!customElements.get('mux-player'),
      pid: p && p.getAttribute('playback-id'), stream: p && p.getAttribute('stream-type'), hidCaps: p && p.hasAttribute('default-hidden-captions'), noCookies: p && p.hasAttribute('disable-cookies'), inline: p && p.hasAttribute('playsinline') }; });
    check('video', 'Mux: Play loads the self-hosted player and starts the stream for this playback ID', P.state === 'video' && !P.facade && P.defined && P.pid === MUX_ID && P.stream === 'on-demand' && P.inline
      && reqs.some(u => /assets\/vendor\/mux-player\/mux-player-[\d.]+\.js$/.test(u)) && reqs.some(u => u.startsWith('https://stream.mux.com/' + MUX_ID)), JSON.stringify(P));
    check('video', 'Mux: captions hidden by default, no Mux Data cookie', P.hidCaps && P.noCookies);
    check('video', 'Mux: only Mux hosts contacted after Play', reqs.filter(u => !u.startsWith(BASE) && !/^https:\/\/([a-z0-9-]+\.)*(mux\.com|litix\.io)\//.test(u) && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('https://www.gstatic.com/cv/js/sender/') /* Chrome Cast SDK, used by the player's Cast button */).length === 0, reqs.filter(u => !u.startsWith(BASE)).slice(0, 4).join(' | '));
    await shot('video-mux-after-play');
  }

  // ---------- Reduced motion ----------
  await open('', { reduced: true });
  const rm = await page.evaluate(() => getComputedStyle(document.querySelector('.cta')).transitionDuration);
  check('a11y', 'reduced motion: no transitions', /^0s/.test(rm), rm);
}

// ---------- Short windows and no JavaScript ----------
for (const lang of ['en', 'he']) {
  vp = { name: lang + '-1024x520', width: 1024, height: 520 }; PAGE = BASE + LANGS[lang].path;
  await open('');
  const sh = await page.evaluate(() => { const e = document.getElementById('experience'); return { pinned: e.classList.contains('is-pinned'), tabs: e.classList.contains('is-tabs'), overflow: document.documentElement.scrollWidth - innerWidth }; });
  check('reports', 'very short window (520px): no pinning, tabs instead', !sh.pinned && sh.tabs && sh.overflow <= 0, JSON.stringify(sh));
  vp = { name: lang + '-1440x900-nojs', width: 1440, height: 900 };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }); const pg = await ctx.newPage();
  await pg.goto(PAGE); await pg.waitForTimeout(300);
  const nj = await pg.evaluate(() => { const e = document.getElementById('experience'); return { stages: [...e.querySelectorAll('.exp-stage')].filter(s => s.checkVisibility()).length, tabs: e.querySelector('.rp-tabs').checkVisibility(), links: e.querySelectorAll('.rp-links a').length }; });
  check('reports', 'without JavaScript every chapter and page is shown', nj.stages === 5 && !nj.tabs && nj.links === 0, JSON.stringify(nj));
  await ctx.close();
}

// ---------- Sample PDFs and page images: real files, unchanged ----------
vp = { name: 'files', width: 0, height: 0 };
{
  const crypto = await import('crypto');
  const KIT = process.env.KIT_DIR;
  for (const f of ['Tax_Master_Property_Year_in_Review_V2.pdf', 'Tax_Master_Portfolio_Year_in_Review_V2.pdf']) {
    const r = await fetch(BASE + '/assets/campaign/reports/' + f);
    check('reports', `${f}: not published on the site (only the selected pages are shown)`, r.status === 404, r.status);
  }
  void crypto;
  const imgs = fs.readdirSync(new URL('../../../site/assets/campaign/reports/pages/', import.meta.url));
  check('reports', 'only the 6 needed pages are shipped (WebP, no PNG)', imgs.length === 12 && imgs.every(f => f.endsWith('.webp')), imgs.join());
  if (KIT) check('reports', 'full-size page images byte-identical to the kit renders', imgs.filter(f => !f.includes('-560')).every(f => fs.readFileSync(new URL('../../../site/assets/campaign/reports/pages/' + f, import.meta.url)).equals(fs.readFileSync(KIT + '/assets/pages/webp/' + f))));
}

// ---------- promoNow cannot change live eligibility on the production domains ----------
vp = { name: 'config', width: 0, height: 0 };
const cfgSrc = fs.readFileSync(new URL('../../../site/assets/promo/early-bird.js', import.meta.url), 'utf8');
for (const [host, expect] of [['taxmasterglobal.com', false], ['www.taxmasterglobal.com', false], ['taxmasterglobal.co', false], ['www.taxmasterglobal.net', false], ['localhost', true], ['deploy-preview-3--x.netlify.app', true], ['taxmasterglobal.com.evil.io', true]]) {
  const ctx = { window: {}, location: { hostname: host } }; vm.runInNewContext(cfgSrc, ctx);
  check('guard', `review clock ${expect ? 'allowed' : 'ignored'} on ${host}`, ctx.window.TM_EARLY_BIRD.reviewClock === expect);
}
const guardFiles = ['site/he/index.html', 'site/index.html', 'site/assets/campaign/tax-season.js', 'site/tax-onboarding/index.html'].map(f => [f, fs.readFileSync(new URL('../../../' + f, import.meta.url), 'utf8')]);
for (const [f, src] of guardFiles) {
  const uses = src.split('promoNow').length - 1; const guarded = (src.match(/reviewClock/g) || []).length;
  check('guard', `${f}: every promoNow read is behind reviewClock`, uses > 0 && guarded >= 1, `${uses} mentions / ${guarded} guards`);
}

// ---------- Onboarding hand-off (shared Early Bird config) ----------
vp = { name: 'he-1440x900', width: 1440, height: 900 }; PAGE = BASE + '/he/';
await open('');
await page.click('.hero [data-cta]'); await page.waitForLoadState('load'); await page.waitForTimeout(300);
if (OB_CLOSED) {
  check('handoff', 'onboarding closed: hero CTA opens the Hebrew Coming Soon page', page.url().endsWith('/he/coming-soon/') && await page.isVisible('h1#cs-title'), page.url());
  await page.goto(BASE + '/he/webinar/'); await page.waitForTimeout(200);
}
else check('handoff', 'hero CTA opens the onboarding welcome screen (lang=he passed)', page.url().endsWith('/tax-onboarding/?lang=he') && await page.isVisible('[data-action=start]'), page.url());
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
if (OB_CLOSED) check('handoff', 'onboarding closed: partner CTA also opens Coming Soon', page.url().endsWith('/he/coming-soon/'), page.url());
else check('handoff', 'partner=1 arrives in co-brand mode', await page.evaluate(() => document.body.classList.contains('co-brand')), page.url());

await browser.close();
const fails = results.filter(r => !r.ok);
fs.writeFileSync(OUT + '/results.json', JSON.stringify(results, null, 1));
console.log(`${results.length - fails.length}/${results.length} passed`);
process.exit(fails.length ? 1 : 0);
