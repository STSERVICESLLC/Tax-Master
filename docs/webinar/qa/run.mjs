// Webinar page QA (/webinar/ EN, /he/webinar/ HE). Usage: node docs/webinar/qa/run.mjs http://localhost:8091 OUT_DIR
// Serve site/ first (node privacy/qa/serve.mjs 8091). Event configs are injected by routing webinar.config.js,
// so nothing test-only is added to the site.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, BASE, OUT] = process.argv;
fs.mkdirSync(OUT + '/screens', { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const results = []; let tag = '';
const check = (name, ok, detail = '') => { results.push({ tag, name, ok: !!ok, detail: String(detail).slice(0, 300) }); if (!ok) console.log('FAIL', tag, name, detail); };
const LANG = {
  en: { path: '/webinar/', form: 'https://wkf.ms/4AHC9KG', cta: 'Register for the Webinar', date: 'Wednesday, January 6, 2027', other: '/he/webinar/', dir: 'ltr', announce: 'Live Tax Season Webinar · January 6, 2027', wqTitle: 'But how much did you actually make?', steps: ['Get prepared', 'Understand your obligations', 'Avoid common mistakes', 'Understand your returns'] },
  he: { path: '/he/webinar/', form: 'https://wkf.ms/49MSx0v', cta: 'להרשמה לוובינר', date: 'יום רביעי, 6 בינואר 2027', other: '/webinar/', dir: 'rtl', announce: 'וובינר עונת המס בשידור חי · 6 בינואר 2027', wqTitle: 'אבל כמה באמת הרווחתם?', steps: ['מגיעים מוכנים', 'מבינים את חובות הדיווח', 'נמנעים מטעויות', 'מבינים את הרווחיות'] },
};
const REG = 'https://register.example.org/webinar/jan6';
const cfg = (ev, extra = {}) => `window.TM_WEBINARS=${JSON.stringify({ defaultEvent: 'jan6', events: { jan6: Object.assign({ name: { en: 'x', he: 'x' }, date: '2027-01-06', startTime: '', timeZone: '', spokenLanguage: '', registrationUrl: '', forwardParams: true, liveWindowMinutes: 120, status: 'auto', replayUrl: '', partner: '' }, ev), ...(extra.events || {}) }, partners: extra.partners || {} })};`;
async function open(lang, w, h, q = '', opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: opts.noJs ? false : true, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', timezoneId: opts.tz || 'America/New_York' });
  if (opts.cfg) await ctx.route('**/assets/webinar/webinar.config.js*', r => r.fulfill({ contentType: 'application/javascript', body: opts.cfg }));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:')) errors.push('EXTERNAL ' + u); });
  await page.goto(BASE + LANG[lang].path + q); await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll('.tmc,.tmc-sr').forEach(n => n.remove()));
  return { page, ctx, errors };
}
const info = page => page.evaluate(() => {
  const vis = n => n.checkVisibility();
  const regs = [...document.querySelectorAll('a[data-register]')];
  const allLinks = [...document.querySelectorAll('a')].filter(vis);
  return { state: document.documentElement.dataset.event, reg: document.documentElement.dataset.registration, dir: document.documentElement.dir,
    overflow: document.documentElement.scrollWidth - innerWidth,
    regTexts: [...new Set(regs.map(a => a.textContent.trim()))], regHrefs: [...new Set(regs.map(a => a.getAttribute('href')))], regCount: regs.length,
    onboardingVisible: allLinks.filter(a => /tax-onboarding|coming-soon/.test(a.getAttribute('href') || '')).map(a => a.textContent.trim()),
    heroCta: (() => { const c = document.querySelector('.hero a.cta'); if (!c) return null; const b = c.getBoundingClientRect(); return { bottom: Math.round(b.bottom), text: c.textContent.trim() }; })(),
    vh: innerHeight, date: document.querySelector('[data-ev="date-long"]')?.textContent, meta: document.querySelector('.ev-meta')?.innerText.replace(/\s+/g, ' '), time: document.querySelector('[data-ev="time"]')?.innerText.replace(/\s+/g, ' '),
    announce: document.querySelector('.announce')?.innerText.trim(), langHref: document.querySelector('a[data-lang-link]')?.getAttribute('href'),
    partner: document.querySelector('[data-ev="partner"]')?.innerText.trim() || '', language: document.querySelector('[data-ev="language"]')?.innerText || '',
    heroNotes: [...document.querySelectorAll('.hero .closed-note')].filter(vis).map(n => n.textContent.trim()),
    pending: [...document.querySelectorAll('.ev-pending')].filter(vis).length, hasPrice: /\$\s?\d/.test(document.body.innerText),
    wq: (() => { const q = document.querySelector('.wq'); if (!q) return null; const f = q.querySelector('.wq-fig'); return { h: Math.round(q.getBoundingClientRect().height), idx: [...document.querySelectorAll('main > section')].indexOf(q), title: q.querySelector('h2').innerText.replace(/\s+/g, ' ').trim(), figDir: getComputedStyle(f).direction, fig: f.textContent, accent: getComputedStyle(q.querySelector('h2 span')).color }; })(),
    wmap: (() => { const m = document.querySelector('.wmap'); if (!m) return null; const st = [...m.querySelectorAll('.wmap-step')]; return { idx: [...document.querySelectorAll('main > section')].indexOf(m), nums: st.map(s => s.querySelector('.wmap-n').textContent).join(','), titles: st.map(s => s.querySelector('h3').textContent), xs: st.map(s => Math.round(s.getBoundingClientRect().left)), ys: st.map(s => Math.round(s.getBoundingClientRect().top)), shadows: st.some(s => getComputedStyle(s).boxShadow !== 'none' || getComputedStyle(s).backgroundImage !== 'none'), last: getComputedStyle(st[3].querySelector('h3')).color, first: getComputedStyle(st[0].querySelector('h3')).color }; })(),
    oldSections: document.querySelectorAll('.problem,.agenda').length,
    stage: (() => { const v = document.querySelector('.hero .vsl').getBoundingClientRect(), p = document.querySelector('.ev-panel').getBoundingClientRect(), c = document.querySelector('.hero .cta[data-register]')?.getBoundingClientRect() || { width: 0 }, h = document.querySelector('.hero').getBoundingClientRect(); return { vx: v.left, vw: v.width, vh: v.height, vy: v.top, vb: v.bottom, px: p.left, pw: p.width, py: p.top, pb: p.bottom, cw: c.width, heroBottom: h.bottom + scrollY, wd: document.querySelector('[data-ev-part="weekday"]')?.textContent, dm: document.querySelector('[data-ev-part="date"]')?.textContent }; })(), stages: document.querySelectorAll('#experience .exp-stage').length,
    pdf: [...document.querySelectorAll('a')].some(a => /\.pdf/i.test(a.href)), small: allLinks.concat([...document.querySelectorAll('summary,button')].filter(vis)).filter(n => !n.classList.contains('skip') && n.getBoundingClientRect().height < 44 && !n.closest('.foot')).map(n => n.textContent.trim().slice(0, 20)) };
});

for (const lang of ['en', 'he']) {
  const L = LANG[lang];
  // ---- layout across sizes, default config (registration link pending) ----
  for (const [w, h] of [[390, 844], [375, 667], [768, 1024], [1280, 720], [1440, 900]]) {
    tag = `${lang}-${w}x${h}`;
    const { page, ctx, errors } = await open(lang, w, h);
    const i = await info(page);
    check('no errors / external requests', !errors.length, errors.join(' | '));
    check('state open, registration ready', i.state === 'open' && i.reg === 'ready', i.state + ' ' + i.reg);
    check('dir', i.dir === L.dir, i.dir);
    check('no horizontal overflow', i.overflow <= 0, i.overflow);
    check('every register CTA wording', i.regTexts.length === 1 && i.regTexts[0] === L.cta, i.regTexts);
    check('register CTAs: hero, offer, closing, sticky', i.regCount === 4, i.regCount);
    check('all CTAs go to this language\'s monday form', i.regHrefs.length === 1 && i.regHrefs[0] === L.form, i.regHrefs);
    check('no dev pending label', i.pending === 0, i.pending);
    check('no visible quote/onboarding link while registration open', i.onboardingVisible.length === 0, i.onboardingVisible);
    check('hero CTA in first viewport', i.heroCta && i.heroCta.bottom <= i.vh, JSON.stringify(i.heroCta) + ' vh ' + i.vh);
    check('localized date', i.date === L.date, i.date);
    check('announcement', i.announce === L.announce, i.announce);
    check('start time: Israel + EST, no extra local line for a New York visitor', lang === 'en' ? i.time === '8:00 PM Israel time / 1:00 PM EST' : /^20:00 שעון ישראל \/ 13:00 EST$/.test(i.time.trim()), i.time);
    check('spoken language Hebrew shown', lang === 'en' ? i.language === 'Presented in Hebrew' : i.language === 'בעברית', i.language);
    check('no partner branding by default', i.partner === '', i.partner);
    check('report section 5 stages', i.stages === 5);
    { const st = i.stage;
      check('video 16:9', Math.abs(st.vw / st.vh - 16 / 9) < 0.02, st.vw + 'x' + st.vh);
      check('weekday and date filled', st.wd === L.date.split(', ')[0] && st.dm === L.date.slice(L.date.indexOf(', ') + 2), st.wd + ' | ' + st.dm);
      if (w >= 1024) {
        check('desktop: video and registration side by side, 60/40', Math.abs(st.vw / (st.vw + st.pw) - 0.6) < 0.02 && st.py < st.vb && st.pb > st.vy, JSON.stringify([st.vw, st.pw]));
        check('desktop: registration at inline start (EN left, HE right)', lang === 'he' ? st.px > st.vx : st.px < st.vx, JSON.stringify([st.px, st.vx]));
        check('desktop: registration vertically centred on the video', Math.abs((st.py + st.pb) / 2 - (st.vy + st.vb) / 2) < 6, JSON.stringify([st.py, st.pb, st.vy, st.vb]));
        check('desktop: video at least 640px wide', st.vw >= 640, st.vw);
        check('desktop: wide CTA', st.cw >= 360, st.cw);
        if (h >= 900) check('desktop: whole hero in first screen', st.heroBottom <= h + 45, st.heroBottom);
      } else check('stacked: video above details', st.vb <= st.py, JSON.stringify([st.vb, st.py]));
    }
    check('old problem/agenda sections gone', i.oldSections === 0, i.oldSections);
    check('question section right after hero, roadmap right after it', i.wq && i.wmap && i.wq.idx === 1 && i.wmap.idx === 2, JSON.stringify([i.wq?.idx, i.wmap?.idx]));
    check('question headline copy', i.wq.title === L.wqTitle, i.wq.title);
    check('question accent violet', i.wq.accent === 'rgb(107, 77, 255)', i.wq.accent);
    check('dollar figure LTR', i.wq.figDir === 'ltr' && i.wq.fig.startsWith('$'), i.wq.figDir + ' ' + i.wq.fig);
    { const [lo, hi] = w >= 1280 ? [350, 450] : w <= 390 ? [260, 370] : [260, 460]; check(`question height ${lo}-${hi}`, i.wq.h >= lo && i.wq.h <= hi, i.wq.h); }
    check('roadmap 4 steps 01-04 in DOM order', i.wmap.nums === '01,02,03,04', i.wmap.nums);
    check('roadmap titles', JSON.stringify(i.wmap.titles) === JSON.stringify(L.steps), i.wmap.titles);
    check('roadmap: no card shadows/gradients', !i.wmap.shadows);
    check('roadmap step 4 stronger violet', i.wmap.last === 'rgb(71, 48, 189)' && i.wmap.first !== i.wmap.last, i.wmap.last);
    if (w >= 1280) check('roadmap horizontal, reading direction', i.wmap.ys.every(y => y === i.wmap.ys[0]) && (lang === 'he' ? i.wmap.xs[0] > i.wmap.xs[3] : i.wmap.xs[0] < i.wmap.xs[3]), JSON.stringify(i.wmap.xs));
    if (w <= 768) check('roadmap vertical on small screens', i.wmap.ys[0] < i.wmap.ys[1] && i.wmap.ys[1] < i.wmap.ys[3] && new Set(i.wmap.xs).size === 1, JSON.stringify(i.wmap.ys));
    check('no prices, no PDFs', !i.hasPrice && !i.pdf);
    check('tap targets >= 44px', i.small.length === 0, i.small);
    check('lang switch goes to other webinar page', new URL(i.langHref, page.url()).pathname === L.other, i.langHref);
    await page.screenshot({ path: `${OUT}/screens/${tag}-fold.png` });
    if (w === 390 || w === 1440) await page.screenshot({ path: `${OUT}/screens/${tag}-full.png`, fullPage: true });
    if (w < 768) { // sticky CTA appears only after the hero, never over the reports
      await page.evaluate(() => window.scrollTo({ top: document.querySelector('.wq').getBoundingClientRect().top + scrollY + 50, behavior: 'instant' })); await page.waitForTimeout(400);
      const on = await page.evaluate(() => document.querySelector('.sticky-cta')?.classList.contains('is-on'));
      check('sticky shows after hero', on);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(400);
      check('sticky hidden in hero', !(await page.evaluate(() => document.querySelector('.sticky-cta').classList.contains('is-on'))));
    }
    if (w === 1440) { // pinned report section works as on the main page
      const mode = await page.evaluate(() => document.getElementById('experience').className);
      check('report section pinned on desktop', /is-pinned/.test(mode), mode);
      await page.evaluate(() => { const e = document.getElementById('experience'); window.scrollTo({ top: e.getBoundingClientRect().top + scrollY + (e.offsetHeight - innerHeight) * 0.9, behavior: 'instant' }); }); await page.waitForTimeout(500);
      check('report reaches stage 5', (await page.evaluate(() => document.getElementById('experience').dataset.stage)) === '5');
    }
    await ctx.close();
  }
  // ---- question + roadmap motion, reduced motion, no JS ----
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    tag = `${lang}-${w}-motion`;
    { const { page, ctx, errors } = await open(lang, w, h);
      const cls = await page.evaluate(() => new Promise(res => { let v = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) v += e.value; }).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => res(v), 50); }));
      const sec = await page.evaluate(() => { const q = document.querySelector('.wq'); return { anim: q.classList.contains('wq-anim'), below: q.getBoundingClientRect().top > innerHeight * 0.85 }; });
      check('question entrance armed only when below the fold', sec.anim === sec.below, JSON.stringify(sec));
      const at = async f => { await page.evaluate(f => { const m = document.querySelector('.wmap-list'); window.scrollTo({ top: m.getBoundingClientRect().top + scrollY - innerHeight * f, behavior: 'instant' }); }, f); await page.waitForTimeout(250); return page.evaluate(() => { const m = document.querySelector('.wmap-list'); return { p: +getComputedStyle(m).getPropertyValue('--p'), on: m.querySelectorAll('.is-on').length, js: m.closest('.wmap').classList.contains('wmap-js') }; }); };
      const a = await at(0.9), b = await at(0.45), c = await at(-0.6);
      check('roadmap fills with scroll', a.js && a.p < b.p && b.p <= c.p && c.p === 1 && c.on === 4, JSON.stringify([a, b, c]));
      await page.evaluate(() => window.scrollTo({ top: document.querySelector('.wq').getBoundingClientRect().top + scrollY - 100, behavior: 'instant' })); await page.waitForTimeout(1200);
      check('question fully visible after entrance', await page.evaluate(() => [...document.querySelectorAll('.wq h2,.wq-intro,.wq-support,.wq-cur')].every(n => getComputedStyle(n).opacity === '1') && [...document.querySelectorAll('.wq-d')].every(n => getComputedStyle(n).transform === 'none')));
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300);
      check('question does not replay', await page.evaluate(() => document.querySelector('.wq').classList.contains('is-in') || !document.querySelector('.wq').classList.contains('wq-anim')));
      check('no layout shift on load', cls < 0.02, cls);
      check('no errors', !errors.length, errors.join(' | '));
      await ctx.close(); }
    { const { page, ctx } = await open(lang, w, h, '', { reduced: true });
      const r = await page.evaluate(() => ({ anim: !!document.querySelector('.wq-anim,.wmap-js'), op: [...document.querySelectorAll('.wq *:not(.wq-d),.wmap-step *')].every(n => getComputedStyle(n).opacity === '1'), p: getComputedStyle(document.querySelector('.wmap-list')).getPropertyValue('--p').trim() }));
      check('reduced motion: static, complete roadmap', !r.anim && r.op && r.p === '1', JSON.stringify(r));
      await page.screenshot({ path: `${OUT}/screens/${tag}-reduced.png`, fullPage: true });
      await ctx.close(); }
    { const { page, ctx } = await open(lang, w, h, '', { noJs: true });
      const r = await page.evaluate(() => ({ steps: [...document.querySelectorAll('.wmap-step')].filter(n => n.checkVisibility()).length, q: document.querySelector('.wq h2').checkVisibility(), op: [...document.querySelectorAll('.wq *:not(.wq-d)')].every(n => getComputedStyle(n).opacity === '1') }));
      check('no JS: both sections fully visible', r.steps === 4 && r.q && r.op, JSON.stringify(r));
      await ctx.close(); }
  }
  // ---- registration popup ----
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    tag = `${lang}-popup-${w}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    let posted = null, reply = { status: 200, body: { ok: true } };
    await ctx.route('**/api/webinar-register', r => { posted = JSON.parse(r.request().postData()); return r.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(reply.body) }); });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE + L.path + '?partner=project-x&utm_source=wa'); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelectorAll('.tmc,.tmc-sr').forEach(n => n.remove()));
    await page.click('.hero a[data-register]');
    await page.waitForTimeout(300);
    check('popup opens (no navigation)', await page.evaluate(() => document.getElementById('reg-dialog').open) && page.url().includes(L.path), page.url());
    check('focus in first-name field', await page.evaluate(() => document.activeElement?.name === 'first'));
    { const f = await page.evaluate(() => { const g = s => document.querySelector(s); const r = s => g(s).getBoundingClientRect(); const sel = g('[data-reg-cc]');
        return { order: [...g('.reg-form').querySelectorAll('input:not([name=company]),select')].map(n => n.name).join(','), ac: ['first', 'last', 'email', 'phone'].map(n => g(`[name=${n}]`).autocomplete).join(','),
          pinned: [...sel.options].slice(0, 4).map(o => o.disabled ? '-' : o.value).join(','), n: sel.options.length, cc: sel.value, ph: g('#reg-phone').placeholder,
          side: Math.abs(r('[name=first]').top - r('[name=last]').top) < 2, h: r('[name=email]').height, phoneDir: getComputedStyle(g('#reg-phone')).direction, im: g('#reg-phone').inputMode + '/' + g('[name=email]').inputMode, ast: /\*/.test(g('.reg-form').innerText) }; });
      check('fields: first, last, email, country, phone with autocomplete', f.order === 'first,last,email,country,phone' && f.ac === 'given-name,family-name,email,tel-national', f.order + ' | ' + f.ac);
      check('country list: USA & Canada, Israel, Spain, divider, then A-Z', f.pinned === 'US,IL,ES,-' && f.n > 200, f.pinned + ' ' + f.n);
      check('default country by language, sample-number placeholder', f.cc === (lang === 'he' ? 'IL' : 'US') && /\d/.test(f.ph) && !/^0/.test(f.ph), f.cc + ' ' + f.ph);
      check('names side by side on desktop, stacked on phones', w >= 768 ? f.side : !f.side);
      check('inputs 44px, phone LTR, tel/email keyboards, no asterisks', f.h === 44 && f.phoneDir === 'ltr' && f.im === 'tel/email' && !f.ast, JSON.stringify(f)); }
    await page.screenshot({ path: `${OUT}/screens/${tag}-form.png` });
    await page.click('.reg-submit'); await page.waitForTimeout(150);
    check('empty submit: 4 field errors, nothing sent', (await page.evaluate(() => [...document.querySelectorAll('.reg-err')].filter(e => !e.hidden).length)) === 4 && posted === null);
    await page.screenshot({ path: `${OUT}/screens/${tag}-errors.png` });
    await page.fill('input[name="first"]', lang === 'he' ? 'דניאל' : 'Daniel'); await page.fill('input[name="last"]', lang === 'he' ? 'לוי' : 'Whitmore');
    // fixing a field clears its error
    check('fixing a field clears its error', await page.evaluate(() => document.querySelector('[data-err="first"]').hidden && document.querySelector('[data-err="last"]').hidden));
    await page.fill('input[name="email"]', 'daniel@company'); await page.click('.reg-submit'); await page.waitForTimeout(200);
    check('incomplete email message', (await page.textContent('[data-err="email"]')) === (lang === 'he' ? 'כתובת האימייל נראית לא שלמה.' : 'That email looks incomplete.'));
    await page.fill('input[name="email"]', 'daniel@company.com');
    await page.selectOption('[data-reg-cc]', 'IL'); await page.fill('#reg-phone', '12345'); await page.click('.reg-submit'); await page.waitForTimeout(200);
    check('invalid number names the country', (await page.textContent('[data-err="phone"]')) === (lang === 'he' ? 'המספר לא נראה כמו מספר תקין בישראל.' : 'That doesn’t look like a valid Israel number.') && posted === null, await page.textContent('[data-err="phone"]'));
    for (const typed of ['0559967656', '559967656', '972559967656', '+972559967656']) {
      await page.selectOption('[data-reg-cc]', 'IL'); await page.fill('#reg-phone', ''); await page.type('#reg-phone', typed); await page.locator('input[name="first"]').focus();
      check(`IL "${typed}" tidies to 55-996-7656`, (await page.inputValue('#reg-phone')) === '55-996-7656' && (await page.inputValue('[data-reg-cc]')) === 'IL', await page.inputValue('#reg-phone'));
    }
    await page.selectOption('[data-reg-cc]', 'IL'); await page.fill('#reg-phone', ''); await page.type('#reg-phone', '+34 612 34 56 78');
    check('pasted +34 switches the selector to Spain', (await page.inputValue('[data-reg-cc]')) === 'ES', await page.inputValue('[data-reg-cc]'));
    await page.selectOption('[data-reg-cc]', 'US'); await page.fill('#reg-phone', ''); await page.type('#reg-phone', '3175550147'); await page.locator('input[name="first"]').focus();
    check('US formats as (317) 555-0147', (await page.inputValue('#reg-phone')) === '(317) 555-0147', await page.inputValue('#reg-phone'));
    await page.selectOption('[data-reg-cc]', 'IL'); await page.fill('#reg-phone', ''); await page.type('#reg-phone', '0559967656');
    await page.click('.reg-submit'); await page.waitForTimeout(400);
    check('posts first/last, E.164 phone, country', posted && posted.first && posted.last && posted.phone === '+972559967656' && posted.country === 'IL', JSON.stringify(posted));
    check('posted email + lang, event, partner, utm', posted && posted.email === 'daniel@company.com' && posted.lang === lang && posted.event === 'tax-season-2027-01-06' && posted.partner === 'project-x' && posted.utm_source === 'wa' && !posted.company, JSON.stringify(posted));
    check('success view', await page.evaluate(() => !document.querySelector('[data-reg-view="done"]').hidden));
    { const cal = await page.evaluate(() => { const box = document.querySelector('[data-reg-cal]'); const h = k => box.querySelector(`[data-cal="${k}"]`).getAttribute('href'); return { shown: !box.hidden, g: h('google'), o: h('outlook'), ics: decodeURIComponent(h('ics').split(',').slice(1).join(',')), small: [...box.querySelectorAll('a')].filter(a => a.getBoundingClientRect().height < 44).length }; });
      check('add to calendar shown after registering', cal.shown && cal.small === 0, JSON.stringify(cal.shown));
      check('Google calendar: 18:00-19:00 UTC (20:00 Israel)', cal.g.startsWith('https://calendar.google.com/calendar/render?') && cal.g.includes('dates=20270106T180000Z%2F20270106T190000Z'), cal.g.slice(0, 200));
      check('Outlook calendar link', cal.o.startsWith('https://outlook.live.com/') && cal.o.includes('startdt=2027-01-06T18%3A00%3A00Z'), cal.o.slice(0, 200));
      check('.ics file valid, no joining link invented', /^BEGIN:VCALENDAR\r\n[\s\S]*DTSTART:20270106T180000Z\r\nDTEND:20270106T190000Z[\s\S]*END:VCALENDAR$/.test(cal.ics) && !/zoom|meet\.google|teams/i.test(cal.ics), cal.ics.slice(0, 120)); }
    await page.screenshot({ path: `${OUT}/screens/${tag}-done.png` });
    await page.click('.reg-back'); await page.waitForTimeout(200);
    check('closes and returns focus to the button', await page.evaluate(() => !document.getElementById('reg-dialog').open && document.activeElement?.matches('a[data-register]')));
    // failure -> fallback to the monday form
    reply = { status: 503, body: { ok: false, error: 'not_configured' } };
    await page.click('.hero a[data-register]'); await page.waitForTimeout(200);
    await page.fill('input[name="first"]', 'Daniel'); await page.fill('input[name="last"]', 'Whitmore'); await page.selectOption('[data-reg-cc]', 'IL'); await page.fill('#reg-phone', '0501234567'); await page.fill('input[name="email"]', 'daniel@company.com');
    await page.click('.reg-submit'); await page.waitForTimeout(400);
    const fb = await page.evaluate(() => !document.querySelector('[data-reg-view="fail"]').hidden && document.querySelector('[data-reg-fallback]').href);
    check('failure view offers the monday form', fb && fb.startsWith(L.form), fb);
    await page.screenshot({ path: `${OUT}/screens/${tag}-fail.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    check('Escape closes', !(await page.evaluate(() => document.getElementById('reg-dialog').open)));
    check('no errors', !errors.length, errors);
    await ctx.close();
  }
  // ---- reduced motion ----
  tag = `${lang}-reduced`;
  { const { page, ctx, errors } = await open(lang, 1440, 900, '', { reduced: true }); const m = await page.evaluate(() => document.getElementById('experience').className);
    check('reduced motion uses tabs', /is-tabs/.test(m), m); check('no errors', !errors.length, errors); await ctx.close(); }

  // ---- configured event: link, time, language, attribution ----
  tag = `${lang}-configured`;
  { const c = cfg({ registrationUrl: REG, startTime: '20:00', timeZone: 'Asia/Jerusalem', spokenLanguage: 'he' });
    const { page, ctx, errors } = await open(lang, 390, 844, '?partner=project-x&utm_source=mail&utm_campaign=jan6&evil=1&webinarNow=2027-01-05T10:00:00Z', { cfg: c });
    const i = await info(page);
    check('no errors', !errors.length, errors);
    check('registration ready', i.reg === 'ready');
    const u = new URL(i.regHrefs[0]);
    check('all register CTAs share one destination', i.regHrefs.length === 1, i.regHrefs);
    check('destination is the configured link', u.origin + u.pathname === REG, i.regHrefs[0]);
    check('attribution forwarded (partner, utm), junk dropped', u.searchParams.get('partner') === 'project-x' && u.searchParams.get('utm_source') === 'mail' && u.searchParams.get('utm_campaign') === 'jan6' && !u.searchParams.has('evil') && !u.searchParams.has('lang'), u.search);
    check('time shown in event zone + visitor time', lang === 'en' ? /8:00\s?PM Israel.*1:00\s?PM your time/.test(i.meta) : /20:00.*ישראל.*13:00/.test(i.meta), i.meta);
    check('spoken language shown', lang === 'en' ? i.language === 'Presented in Hebrew' : i.language === 'בעברית', i.language);
    check('unknown partner: no branding', i.partner === '');
    const lh = new URL(i.langHref, page.url());
    check('lang switch keeps attribution + review clock', lh.searchParams.get('partner') === 'project-x' && lh.searchParams.get('utm_source') === 'mail' && lh.searchParams.get('webinarNow'), i.langHref);
    await page.screenshot({ path: `${OUT}/screens/${tag}-390.png` });
    await ctx.close(); }

  // ---- partner co-branding ----
  tag = `${lang}-partner`;
  { const c = cfg({ registrationUrl: REG }, { events: { px: { name: { en: 'x', he: 'x' }, date: '2027-01-12', startTime: '19:00', timeZone: 'Asia/Jerusalem', spokenLanguage: 'he', registrationUrl: 'https://register.example.org/px', status: 'auto', partner: 'project-x' } }, partners: { 'project-x': { name: { en: 'Project X', he: '' }, logo: '' } } });
    const { page, ctx, errors } = await open(lang, 1440, 900, '?partner=project-x', { cfg: c });
    const i = await info(page);
    check('partner link picks partner event', /12/.test(i.date) && new URL(i.regHrefs[0]).pathname === '/px', i.date + ' ' + i.regHrefs[0]);
    check('partner branding shown', /Project X/.test(i.partner), i.partner);
    check('no errors', !errors.length, errors);
    await page.screenshot({ path: `${OUT}/screens/${tag}-1440.png` });
    await ctx.close(); }

  // ---- lifecycle states ----
  const evc = { registrationUrl: REG, startTime: '20:00', timeZone: 'Asia/Jerusalem' };
  const states = [
    ['open', '2027-01-06T17:00:00Z', {}, null],
    ['closed', '2027-01-06T16:00:00Z', { registrationClosesAt: '2027-01-06T12:00:00Z' }, null],
    ['live', '2027-01-06T18:30:00Z', {}, null],
    ['completed', '2027-01-07T09:00:00Z', {}, null],
    ['completed', '2027-01-07T09:00:00Z', { replayUrl: 'https://replay.example.org/v' }, 'replay'],
    ['cancelled', '2027-01-03T09:00:00Z', { status: 'cancelled' }, null],
    ['completed', '2027-02-02T09:00:00Z', {}, 'after-jan31'],
  ];
  for (const [st, nowIso, extra, label] of states) {
    tag = `${lang}-state-${label || st}`;
    const q = `?webinarNow=${nowIso}` + (label === 'after-jan31' ? '&promoNow=2027-02-02T09:00:00Z' : '');
    const { page, ctx, errors } = await open(lang, 390, 844, q, { cfg: cfg({ ...evc, ...extra }) });
    const i = await info(page);
    check('state', i.state === st, i.state);
    check('no errors', !errors.length, errors);
    if (st === 'open') check('register live', i.regCount === 4 && i.regHrefs[0].startsWith(REG));
    else {
      check('no register buttons after open', i.regCount === 0, i.regCount);
      check('state message in hero', i.heroNotes.length === 1, i.heroNotes);
      check('sticky removed', !(await page.evaluate(() => !!document.querySelector('.sticky-cta'))));
    }
    const replayBtn = await page.evaluate(() => [...document.querySelectorAll('a[data-replay-link]')].map(a => a.getAttribute('href')));
    check('replay only when supplied', label === 'replay' ? replayBtn.length === 1 && replayBtn[0].startsWith('https://replay.example.org') : replayBtn.length === 0, replayBtn);
    if (label === 'after-jan31') check('after Jan 31: no quote CTA, no enrollment promo', i.onboardingVisible.length === 0 && !(await page.evaluate(() => /16\.67/.test(document.body.innerText))));
    else if (['closed', 'completed', 'cancelled'].includes(st) && label !== 'replay') check('post-event: quote onboarding offered', i.onboardingVisible.length >= 1, i.onboardingVisible);
    await page.screenshot({ path: `${OUT}/screens/${tag}-390.png` });
    await ctx.close();
  }
}
// ---- sales pages untouched: they still convert to quote onboarding ----
for (const [p, cta] of [['/', 'Get My Personalized Quote'], ['/he/', 'לקבלת הצעת מחיר מותאמת']]) {
  tag = 'sales' + p;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + p); await page.waitForTimeout(300);
  const r = await page.evaluate(() => ({ t: [...new Set([...document.querySelectorAll('a[data-cta]')].map(a => a.textContent.trim()))], h: [...document.querySelectorAll('a[data-cta]')].every(a => /(tax-onboarding|coming-soon)\//.test(a.getAttribute('href'))), webinar: /webinar|וובינר/i.test(document.body.innerText) }));
  check('sales CTAs unchanged', r.t.length === 1 && r.t[0] === cta && r.h, JSON.stringify(r));
  check('sales page has no webinar copy', !r.webinar);
  check('no errors', !errs.length, errs);
  await ctx.close();
}
await browser.close();
fs.writeFileSync(OUT + '/results.json', JSON.stringify(results, null, 1));
const f = results.filter(r => !r.ok).length;
console.log(`${results.length - f}/${results.length} passed`);
process.exit(f ? 1 : 0);
