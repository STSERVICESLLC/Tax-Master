// Masty: the four approved moments, measured in a real click-through journey (not stage jumps, which skip his entrances).
// For each moment: did he appear, where (corner / header fallback / completion slot), is the whole message readable,
// and does any part of him or his bubble cover text or a control. Modes: visible, hidden (preference off), reduced motion.
// Usage: QA_THEME=light|dark node masty-audit.mjs URL OUT [viewport names]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, URL, OUT, ONLY] = process.argv;
const THEME = process.env.QA_THEME === 'light' ? 'light' : 'dark';
const ALL = [['375x667', 375, 667], ['390x667', 390, 667], ['390x844', 390, 844], ['430x932', 430, 932], ['768x1024', 768, 1024], ['1024x768', 1024, 768],
  ['1280x720', 1280, 720], ['1366x768', 1366, 768], ['1380x620', 1380, 620], ['1440x900', 1440, 900], ['1920x1080', 1920, 1080]];
const VPS = ALL.filter(v => !ONLY || ONLY.split(',').includes(v[0]));
fs.mkdirSync(`${OUT}/screens`, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const rows = [];
const SETTLE = 1700; // entrance animations finish well inside this
async function measure(page, key) {
  return page.evaluate(key => {
    const log = window.__masty.log.filter(m => m.key === key);
    const shown = log.some(m => m.shown);
    const el = document.getElementById('masty'), corner = !el.hidden && el.classList.contains('is-on');
    const inline = document.querySelector('.masty-inline.is-on'), slot = document.querySelector('.done-masty.is-on, .masty-slot.is-on');
    const out = { key, shown, where: corner ? 'corner' : inline ? 'header' : slot ? 'slot' : 'none', log };
    let zones = [], textEl = null;
    if (corner) { const sh = window.__masty.shape(); zones = [...sh.fig, sh.bubble]; textEl = document.getElementById('mastyText'); }
    else if (inline) { zones = [inline.getBoundingClientRect()]; textEl = inline.querySelector('.mi-text'); }
    if (textEl) { const r = textEl.getBoundingClientRect(); out.message = textEl.innerText.trim(); out.messageFull = textEl.scrollHeight <= textEl.clientHeight + 1 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }
    const mine = n => (el.contains(n) || (inline && inline.contains(n)));
    const vis = n => n.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && n.getBoundingClientRect().width > 2;
    const cands = [...document.querySelectorAll('body *')].filter(n => !mine(n) && !n.closest('svg,template,.sr-only') && vis(n) &&
      (n.matches('button,a[href],input,select,.answer,.itin-note,.picture-note') || [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())));
    const hits = [];
    const boxes = n => { if (n.matches('.answer')) return [...n.querySelectorAll('.answer-icon,.answer-title,.answer-check,.answer-sub')].map(c => c.getBoundingClientRect()); if (n.matches('button,a[href],input,select,.itin-note,.picture-note')) return [n.getBoundingClientRect()]; const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()].filter(x => x.width > 1); };
    for (const n of cands) for (const b of boxes(n)) { if (b.bottom <= 0 || b.top >= innerHeight) continue;
      if (inline && n.closest('.question-head') && n.matches('.step-label,.count-label,.masty-toggle--head,.masty-toggle--head *')) continue; // hidden under him by design
      for (const z of zones) if (z.bottom > z.top && !(b.right <= z.left || b.left >= z.right || b.bottom <= z.top || b.top >= z.bottom)) { hits.push((n.className && typeof n.className === 'string' ? n.className.split(' ')[0] : n.tagName) + ':' + n.textContent.trim().slice(0, 20)); break; } }
    out.covers = [...new Set(hits)];
    out.touchesRowEdge = [...document.querySelectorAll('#app .answer')].filter(n => { const b = n.getBoundingClientRect(); return zones.some(z => z.bottom > z.top && !(b.right <= z.left || b.left >= z.right || b.bottom <= z.top || b.top >= z.bottom)); }).length;
    { const p = document.querySelector('.progress-track').getBoundingClientRect(); out.overProgress = zones.some(z => z.top < p.bottom && z.bottom > p.top && !(p.right <= z.left || p.left >= z.right)); }
    if (slot) out.slotImg = !!slot.querySelector('img') && slot.querySelector('img').complete && slot.querySelector('img').naturalWidth > 0;
    out.overY = document.documentElement.scrollHeight - innerHeight;
    return out;
  }, key);
}
for (const [vpName, width, height] of VPS) for (const mode of ['visible', 'hidden', 'reduced']) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(([t, h]) => { try { sessionStorage.setItem('tm-theme', t); if (h) sessionStorage.setItem('tmMastyHidden', '1'); } catch (e) {} }, [THEME, mode === 'hidden']);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(URL + '?vortex=0&theme=' + THEME); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
  const shot = async k => page.screenshot({ path: `${OUT}/screens/${THEME}-${vpName}-${mode}-masty-${k}.png` });
  const moved = q => page.waitForFunction(q => window.__tm.question !== q || window.__tm.page !== 'question', q, { timeout: 3000 }).catch(() => {});
  const pick = async v => { const q = await page.evaluate(() => window.__tm.question); await page.click(`.answer[data-answer="${v}"]`); await moved(q); };
  await page.click('[data-action=start]'); await page.waitForTimeout(SETTLE);
  const r = []; r.push(await measure(page, 'intro')); await shot('1-q1-intro');
  await pick('rentals'); await pick('1-2'); await pick('1'); await pick('solo');
  await page.click('.answer[data-answer="income"]'); await page.click('[data-action=continue-multi]'); await page.waitForTimeout(SETTLE);
  r.push(await measure(page, 'taxId')); await shot('2-q7-tax-id');
  await pick('yes'); await page.waitForTimeout(SETTLE + 400);
  r.push(await measure(page, 'picture')); await shot('3-tax-picture');
  await page.click('[data-action=to-pricing]'); await page.waitForTimeout(400);
  await page.fill('#firstName', 'Dana'); await page.fill('#lastName', 'Rivera'); await page.fill('#email', 'dana.rivera@example.com'); await page.fill('#phone', '7700 900123');
  await page.click('#contactForm button[type=submit]'); await page.waitForTimeout(700);
  if (await page.isVisible('.pc-nav')) { await page.click('.pc-dot[data-index="1"]'); await page.waitForTimeout(600); }
  await page.click('[data-plan-pick="plus"]'); await page.waitForTimeout(700);
  await page.click('[data-action=finish-payment]'); await page.waitForTimeout(SETTLE + 600);
  r.push(await measure(page, 'done')); await shot('4-completion');
  const all = await page.evaluate(() => window.__masty.log.map(m => m.key));
  for (const m of r) rows.push({ theme: THEME, vp: vpName, mode, ...m, allKeys: all, errors: errs.slice() });
  await ctx.close(); process.stdout.write('.');
}
await browser.close();
fs.writeFileSync(`${OUT}/masty-${THEME}.json`, JSON.stringify(rows, null, 1));
console.log('\nrows', rows.length);
