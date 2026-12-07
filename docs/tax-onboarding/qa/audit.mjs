// Tax Master onboarding: accessibility + fit measurements (both themes, every stage, many viewports).
// Records what the browser actually renders: composited contrast from pixels, control rectangles,
// font sizes, fit level, overflow, checkmark geometry, invisible focusable controls.
// Usage: QA_THEME=light|dark node audit.mjs URL OUT [viewport names comma-separated]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const [,, URL, OUT, ONLY] = process.argv;
const THEME = process.env.QA_THEME === 'light' ? 'light' : 'dark';
const ALL = [
  ['375x667', 375, 667], ['390x667', 390, 667], ['390x844', 390, 844], ['430x932', 430, 932],
  ['768x1024', 768, 1024], ['1024x768', 1024, 768],
  ['1280x720', 1280, 720], ['1366x768', 1366, 768], ['1380x620', 1380, 620], ['1440x900', 1440, 900], ['1920x1080', 1920, 1080],
];
const VPS = ALL.filter(v => !ONLY || ONLY.split(',').includes(v[0]));
const SHOTS = !process.env.NO_SHOTS;
fs.mkdirSync(`${OUT}/screens`, { recursive: true });
const STAGES = [
  { id: '00-welcome', q: '' },
  { id: '01-q1-approach', q: 'stage=activity', wait: 2600 },
  { id: '02-q1b-mix', q: 'stage=mix', clicks: ['.answer[data-answer="rentals"]', '.answer[data-answer="flips"]'] },
  { id: '03-q2-properties', q: 'stage=properties' },
  { id: '04-q3-llcs', q: 'stage=llcs' },
  { id: '05-q4-deals', q: 'stage=deals' },
  { id: '06-q5-partners', q: 'stage=partners' },
  { id: '07-q6-this-year', q: 'stage=year', clicks: ['.answer[data-answer="income"]', '.answer[data-answer="expenses"]'] },
  { id: '08-q7-ssn-itin', q: 'stage=taxId', wait: 2600 },
  { id: '09-tax-picture', q: 'stage=picture', state: true },
  { id: '10-contact', q: 'stage=contact', state: true },
  { id: '11-contact-errors', q: 'stage=contact', clicks: ['#contactForm button[type=submit]'] },
  { id: '12-packages', q: 'stage=pricing', wait: 900, state: true },
  { id: '12a-packages-essential', q: 'stage=pricing', wait: 900, state: true, pc: 0 },
  { id: '12b-packages-portfolio', q: 'stage=pricing', wait: 900, state: true, pc: 2 },
  { id: '12c-packages-complex', q: 'stage=pricing', wait: 900, state: true, pc: 3 },
  { id: '13-checkout-essential', q: 'stage=checkout&plan=essential', state: true },
  { id: '14-checkout-plus', q: 'stage=checkout&plan=plus', state: true },
  { id: '15-checkout-portfolio', q: 'stage=checkout&plan=portfolio', state: true },
  { id: '16-complex-consultation', q: 'stage=checkout&plan=complex', state: true },
  { id: '17-done-plus', q: 'stage=done&plan=plus', wait: 2600, state: true },
  /* Complex Structures Builder (2026-12-07). The fictional example is loaded into the draft by the QA hook only. */
  { id: '18-structure-empty', q: 'stage=structure', state: true },
  { id: '19-structure-map', q: 'stage=structure', state: true, eval: 'window.__tm.sb.debug.loadExample()', clicks: ['#sbTab-map'] },
  { id: '20-structure-list', q: 'stage=structure', state: true, eval: 'window.__tm.sb.debug.loadExample()', clicks: ['#sbTab-list'] },
  { id: '21-structure-info', q: 'stage=structure', state: true, eval: 'window.__tm.sb.debug.loadExample();window.__tm.sb.debug.setStep("info")' },
  { id: '22-structure-report', q: 'stage=structure', state: true, eval: 'window.__tm.sb.debug.loadExample();window.__tm.sb.debug.setStep("review")' },
  { id: '23-structure-done', q: 'stage=structure', state: true, eval: 'window.__tm.sb.debug.loadExample();window.__tm.sb.debug.setStep("done")' },
];
if (process.env.QA_STAGES) { const keep = process.env.QA_STAGES.split(','); for (let i = STAGES.length - 1; i >= 0; i--) if (!keep.some(k => STAGES[i].id.startsWith(k))) STAGES.splice(i, 1); }
/* Expected inclusions come from the package definitions in the page source, not from the rendered page */
const SRC = await (await fetch(URL)).text();
const EXPECTED = Object.fromEntries([...SRC.matchAll(/(\w+):\{name:'[^']*'[^}]*?features:\[([^\]]*)\]/g)].map(m => [m[1], (m[2].match(/'(?:[^'\\]|\\.)*'/g) || []).length]));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const out = [];
for (const [vpName, width, height] of VPS) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await ctx.addInitScript(t => { try { sessionStorage.setItem('tm-theme', t); sessionStorage.setItem('tmSound', '0'); } catch (e) {} }, THEME);
  const page = await ctx.newPage();
  for (const s of STAGES) {
    await page.goto(URL + '?vortex=0&theme=' + THEME + (s.q ? '&' + s.q : ''));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(s.wait || 700);
    if (s.state) { /* synthetic customer: same answers as the QA journey; re-render the stage with them */
      await page.evaluate(() => { const S = window.__tm.state; Object.assign(S, { activity: 'mix', mix: ['rentals', 'flips'], properties: '3-5', llcs: '2-3', deals: '4-7', partners: 'one', year: ['income', 'expenses', 'sold'], taxId: 'yes', firstName: 'Dana', lastName: 'Rivera', email: 'dana.rivera@example.com', phone: '7700 900123', contactDone: true });
        const pg = window.__tm.page, q = window.__tm.question; if (pg === 'question') window.__tm.go('question', q); else window.__tm.go(pg); });
      await page.waitForTimeout(500); }
    if (s.pc != null && await page.isVisible('.pc-nav')) { await page.click(`.pc-dot[data-index="${s.pc}"]`); await page.waitForTimeout(700); }
    if (s.eval) { await page.evaluate(s.eval); await page.waitForTimeout(400); }
    for (const c of s.clicks || []) { await page.click(c).catch(() => {}); await page.waitForTimeout(150); }
    await page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#app')), null, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(250);
    if (SHOTS) await page.screenshot({ path: `${OUT}/screens/${THEME}-${vpName}-${s.id}.png` });
    const m = await page.evaluate(() => {
      const vis = n => { if (n.checkVisibility && !n.checkVisibility({ visibilityProperty: true })) return false; const b = n.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
      const op = n => { let o = 1; for (let e = n; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
      const lbl = n => (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (n.dataset.action ? `[${n.dataset.action}]` : '') + (n.dataset.answer ? `[${n.dataset.answer}]` : '') || n.tagName;
      const focusables = [...document.querySelectorAll('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(n => !n.disabled && !n.closest('[inert],[hidden]') && vis(n));
      const small = [], invisible = [];
      for (const n of focusables) {
        const b = n.getBoundingClientRect();
        /* Structure Builder: chip inputs are transparent overlays on their visible label (the label is the 44px target and shows the focus ring) */
        if (n.matches('.sb-chip input') && n.nextElementSibling && op(n.nextElementSibling) > .9) continue;
        if (op(n) < 0.05 || getComputedStyle(n).visibility === 'hidden') { invisible.push(lbl(n)); continue; }
        /* Structure Builder map: edge labels scale with the user's zoom; every link also has 44px controls in the node panel and List view */
        if (n.closest('.sb-world')) continue;
        if (b.width < 43.5 || b.height < 43.5) small.push({ el: lbl(n), w: +b.width.toFixed(1), h: +b.height.toFixed(1) });
      }
      const fsz = sel => { const n = [...document.querySelectorAll(sel)].filter(vis).at(-1); return n ? parseFloat(getComputedStyle(n).fontSize) : null; };
      const check = [...document.querySelectorAll('.answer[aria-pressed="true"] .answer-check, .answer[data-active="true"] .answer-check')].filter(vis)[0];
      let checkmark = null; if (check) { const cs = getComputedStyle(check, '::after'); checkmark = cs.content === 'none' ? null : { top: cs.borderTopWidth, right: cs.borderRightWidth, bottom: cs.borderBottomWidth, left: cs.borderLeftWidth, color: cs.borderRightColor }; }
      const ctas = [...document.querySelectorAll('.plan:not(.plan-complex) .plan-button, .plan .plan-button')].filter(vis).map(n => n.getBoundingClientRect().bottom);
      const tt = document.getElementById('themeBtn');
      const ms = document.getElementById('masty');
      const txt = (sel) => [...document.querySelectorAll(sel)].filter(vis).map(n => n.innerText.trim()).join(' | ');
      return {
        fit: +(document.body.dataset.fit || 0), scrollH: document.documentElement.scrollHeight, vh: innerHeight, overY: document.documentElement.scrollHeight - innerHeight,
        overX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        fonts: { title: fsz('#app .question-title, #app .price-top h2, #app .done-title, #app .welcome-view h1'), tMain: fsz('#app .t-main'), answer: fsz('#app .answer-title'), desc: fsz('#app .question-desc'), count: fsz('#app .count-label'), label: fsz('#app .field label'), input: fsz('#app .field input'), planName: fsz('#app .plan-name'), planFeature: fsz('#app .plan-features li') },
        small, invisible, checkmark,
        ctaBottoms: ctas,
        packages: [...document.querySelectorAll('#app .plan[data-plan]')].map(card => { const cb = card.getBoundingClientRect(); const inView = cb.left >= -1 && cb.right <= innerWidth + 1 && cb.width > 0;
          const feats = [...card.querySelectorAll('.plan-feature')]; const shown = feats.filter(f => { if (!vis(f)) return false; const b = f.getBoundingClientRect(); if (b.bottom > cb.bottom + 1 || b.top < cb.top - 1) return false; for (let e = f.parentElement; e && e !== card.parentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (/hidden|clip/.test(cs.overflow + cs.overflowY)) { const eb = e.getBoundingClientRect(); if (b.bottom > eb.bottom + 1 || b.top < eb.top - 1) return false; } } return true; });
          const btn = card.querySelector('.plan-button'); const bb = btn && btn.getBoundingClientRect();
          return { id: card.dataset.plan, inView, centered: inView && Math.abs((cb.left + cb.right) / 2 - innerWidth / 2) < 30, opacity: +getComputedStyle(card).opacity, featuresInDom: feats.length, featuresVisible: shown.length, cta: bb ? { top: +bb.top.toFixed(1), bottom: +bb.bottom.toFixed(1), h: +bb.height.toFixed(1), vis: vis(btn) } : null }; }),
        noPaymentText: /no (payment|charge)|nothing (has been|will be) charged|not be charged|demo only|demo-only/i.test([...document.querySelectorAll('#app *')].filter(n => vis(n) && n.children.length === 0).map(n => n.textContent).join(' ')),
        themeToggle: tt ? { visible: vis(tt) && op(tt) > .05, w: tt.getBoundingClientRect().width, h: tt.getBoundingClientRect().height } : null,
        reviewChips: [...document.querySelectorAll('[data-theme-set],[data-action="theme"],.mode-btn')].filter(vis).length,
        masty: ms && !ms.hidden && ms.classList.contains('is-on') ? { text: txt('#mastyText') } : null,
        mastyInline: txt('.masty-inline.is-on .mi-text') || null,
        mastyInlineClipped: [...document.querySelectorAll('.masty-inline.is-on .mi-text')].some(n => n.scrollHeight > n.clientHeight + 1),
      };
    });
    // ---- contrast from pixels ----
    const shotA = (await page.screenshot()).toString('base64');
    const prep = await page.evaluate(() => {
      const vis = n => { if (n.checkVisibility && !n.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const b = n.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
      const lbl = n => (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : n.tagName.toLowerCase()) + (n.parentElement && n.parentElement.className && typeof n.parentElement.className === 'string' ? ' in .' + n.parentElement.className.trim().split(/\s+/)[0] : '');
      const texts = [], seen = new Set();
      for (const n of document.querySelectorAll('body *')) {
        if (['SCRIPT', 'STYLE', 'TEMPLATE', 'svg', 'path', 'OPTION'].includes(n.tagName) || n.closest('svg,.sr-only,template')) continue;
        if (![...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) continue;
        if (!vis(n) || n.getBoundingClientRect().width <= 2 || n.getBoundingClientRect().height <= 2) continue;
        const k = lbl(n); if (seen.has(k)) continue; seen.add(k);
        const r = document.createRange(); r.selectNodeContents(n); const rects = [...r.getClientRects()].filter(x => x.width > 2 && x.height > 2);
        if (!rects.length) continue;
        /* Structure Builder: skip text scrolled partly out of its own scroll area (it is not on screen to read) */
        if (n.closest('.sb-host')) { let clipped = false; for (let a = n.parentElement; a && a !== document.body; a = a.parentElement) { const ov = getComputedStyle(a).overflowY; if (ov === 'auto' || ov === 'scroll' || ov === 'hidden') { const ab = a.getBoundingClientRect(); if (rects.some(x => x.bottom > ab.bottom + 1 || x.top < ab.top - 1)) clipped = true; break; } } if (clipped) continue; }
        const cs = getComputedStyle(n); const fsz = parseFloat(cs.fontSize), w = +cs.fontWeight;
        let fg = [cs.color];
        if (cs.webkitTextFillColor && /rgba?\(0, 0, 0, 0\)|transparent/.test(cs.webkitTextFillColor) && /gradient/.test(cs.backgroundImage)) fg = cs.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) || [];
        else if (cs.webkitTextFillColor && !/rgba?\(0, 0, 0, 0\)/.test(cs.webkitTextFillColor)) fg = [cs.webkitTextFillColor];
        let o = 1; for (let e = n; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity;
        texts.push({ dimmed: !!n.closest('.plan.is-peek,.pc-peek,[data-peek]') ,el: k, sample: n.textContent.trim().slice(0, 40), fs: fsz, weight: w, large: fsz >= 24 || (fsz >= 18.66 && w >= 700), fg, opacity: o, rects: rects.slice(0, 3).map(x => [x.left, x.top, x.width, x.height]) });
        if (texts.length > 70) break;
      }
      const borders = [...document.querySelectorAll('#app .field input, #app .field select')].filter(vis).map(n => { const b = n.getBoundingClientRect(); return { el: '#' + n.id + (n.getAttribute('aria-invalid') === 'true' ? ' (invalid)' : ''), x: b.left, y: b.top + b.height / 2, w: b.width }; });
      const dots = [...document.querySelectorAll('.pc-dot:not([aria-current="true"])')].filter(vis).slice(0, 1).map(n => { const b = n.getBoundingClientRect(); return { el: '.pc-dot inactive', x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      document.querySelectorAll('*').forEach(n => { const cs = getComputedStyle(n); if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') n.setAttribute('data-audit-clip', ''); });
      const st = document.createElement('style'); st.id = 'audit-hide'; st.textContent = '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}[data-audit-clip]{background:none!important;filter:none!important}input::placeholder{color:transparent!important}';
      document.head.appendChild(st);
      return { texts, borders, dots };
    });
    await page.waitForTimeout(60);
    const shotB = (await page.screenshot()).toString('base64');
    await page.evaluate(() => { document.getElementById('audit-hide').remove(); document.querySelectorAll('[data-audit-clip]').forEach(n => n.removeAttribute('data-audit-clip')); });
    const contrast = await page.evaluate(async ({ shotA, shotB, prep }) => {
      const load = async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
      const A = await load(shotA), B = await load(shotB);
      const px = (I, x, y) => { x = Math.max(0, Math.min(I.width - 1, Math.round(x))); y = Math.max(0, Math.min(I.height - 1, Math.round(y))); const i = (y * I.width + x) * 4; return [I.data[i], I.data[i + 1], I.data[i + 2]]; };
      const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const parse = s => { const cv = document.createElement('canvas').getContext('2d'); cv.fillStyle = '#000'; cv.fillStyle = s; const v = cv.fillStyle; if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1]; const m = v.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
      const comp = (fg, bg, op) => { const a = fg[3] * op; return [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a)); };
      const texts = prep.texts.map(t => {
        const bgs = [];
        for (const [x, y, w, h] of t.rects) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) bgs.push(px(B, x + w * i / 6, y + h * (0.15 + 0.7 * j / 3)));
        let min = Infinity, worstFg = '';
        for (const f of t.fg) { const fg = parse(f); for (const bg of bgs) { const c = cr(comp(fg, bg, t.opacity), bg); if (c < min) { min = c; worstFg = f; } } }
        const need = t.large ? 3 : 4.5;
        return { opacity: +t.opacity.toFixed(2), el: t.el, sample: t.sample, fs: t.fs, large: t.large, worstFg, ratio: +min.toFixed(2), need, pass: min >= need - 0.005 };
      });
      const borders = prep.borders.map(b => { const e1 = px(A, Math.floor(b.x), b.y), e2 = px(A, Math.floor(b.x) + 1, b.y), inside0 = px(A, b.x + 6, b.y), edge = cr(e1, inside0) >= cr(e2, inside0) ? e1 : e2, inside = px(A, b.x + 6, b.y), outside = px(A, Math.floor(b.x) - 3, b.y); return { el: b.el, edge, inside, outside, vsInside: +cr(edge, inside).toFixed(2), vsOutside: +cr(edge, outside).toFixed(2), pass: Math.min(cr(edge, inside), cr(edge, outside)) >= 3 }; });
      const dots = prep.dots.map(d => { const c = px(A, d.x, d.y), bg = px(A, d.x, d.y - 14); return { el: d.el, dot: c, bg, ratio: +cr(c, bg).toFixed(2), pass: cr(c, bg) >= 3 }; });
      return { texts, borders, dots };
    }, { shotA, shotB, prep });
    out.push({ theme: THEME, vp: vpName, stage: s.id, ...m, contrast });
    process.stdout.write('.');
  }
  await ctx.close();
}
await browser.close();
for (const r of out) for (const p of r.packages || []) { p.expected = EXPECTED[p.id]; }
fs.writeFileSync(`${OUT}/audit-${THEME}.json`, JSON.stringify(out, null, 1));
console.log('expected inclusions', JSON.stringify(EXPECTED));
console.log('\nrows', out.length);
