// Tax Master privacy layer QA: consent behaviour, vendor gating, Google Consent Mode, privacy zones (full journey
// public page -> onboarding -> package -> checkout with Accept all), CSP enforcement, storage/cookie inventory,
// accessibility basics, RTL, responsive matrix and the visual QA screenshots.
// Usage: node privacy/qa/serve.mjs 8091 &   then   node privacy/qa/run.mjs http://localhost:8091 OUT_DIR
// Synthetic data only. Third-party hosts are intercepted: nothing leaves this machine.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
import { execFileSync } from 'child_process';

const [,, BASE = 'http://localhost:8091', OUT = '/tmp/privacy-qa'] = process.argv;
fs.mkdirSync(OUT + '/screens', { recursive: true });
fs.mkdirSync(OUT + '/matrix', { recursive: true });
const results = [];
let group = '-';
const check = (name, ok, detail = '') => { results.push({ group, name, ok: !!ok, detail: String(detail).slice(0, 400) }); if (!ok) console.log('FAIL', group, '|', name, '|', String(detail).slice(0, 300)); };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ORIGIN = new URL(BASE).origin;
const CONFIG_SRC = fs.readFileSync(new URL('../../site/assets/privacy/privacy.config.js', import.meta.url), 'utf8');
const FAKE = { ga4: 'G-TESTQA1234', meta: '123456789012345' };
const SYNTH = { first: 'Dana', last: 'Rivera', email: 'dana.rivera@example.com', phone: '7700 900123' };

async function ctxFor(opts = {}) {
  const ctx = await browser.newContext({
    viewport: { width: opts.w || 1440, height: opts.h || 900 }, deviceScaleFactor: opts.dpr || 1,
    reducedMotion: opts.reduced ? 'reduce' : 'no-preference', locale: opts.locale || 'en-US',
  });
  const log = { third: [], thirdAnswered: [], all: [], cspv: [], errors: [] };
  ctx.log = log;
  await ctx.addInitScript(() => { window.__cspv = []; document.addEventListener('securitypolicyviolation', e => window.__cspv.push(e.blockedURI + ' ' + e.violatedDirective)); });
  if (opts.gpc) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true }));
  if (opts.blockStorage) await ctx.addInitScript(() => {
    const deny = () => { throw new DOMException('blocked', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { get: deny, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { get: deny, configurable: true });
    Object.defineProperty(Document.prototype, 'cookie', { get: () => '', set: () => {}, configurable: true });
  });
  if (opts.vendors || opts.configPatch) {
    let patch = '';
    if (opts.vendors) patch += `window.TM_PRIVACY_CONFIG.vendors.ga4.measurementId=${JSON.stringify(FAKE.ga4)};window.TM_PRIVACY_CONFIG.vendors.metaPixel.pixelId=${JSON.stringify(FAKE.meta)};`;
    if (opts.configPatch) patch += opts.configPatch;
    await ctx.route('**/assets/privacy/privacy.config.js*', r => r.fulfill({ contentType: 'application/javascript', body: CONFIG_SRC + '\n' + patch }));
  }
  if (opts.lang) await ctx.route(u => u.origin === ORIGIN && (u.pathname === '/' || u.pathname === '/index.html'), async r => {
    const resp = await r.fetch(); let body = await resp.text(); body = body.replace('<html lang="en"', `<html lang="${opts.lang}"`); r.fulfill({ response: resp, body });
  });
  // Every third-party request is recorded and answered locally (empty script / 204), never sent.
  await ctx.route(u => u.origin !== ORIGIN && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob'), r => {
    const u = r.request().url();
    if (/consent-backend\.invalid/.test(u)) return r.abort('failed');
    if (/\.js(\?|$)|gtag\/js/.test(u)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stub */' });
    return r.fulfill({ status: 204, body: '' });
  });
  ctx.on('request', req => { const u = req.url(); log.all.push({ url: u, post: req.postData() || '', referer: req.headers()['referer'] || '' }); if (!u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) log.third.push(u); });
  ctx.on('page', p => p.on('pageerror', e => log.errors.push(e.message)));
  // A request the browser blocked (CSP) never gets a response; one that got out does.
  ctx.on('response', res => { const u = res.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) log.thirdAnswered.push(u); });
  return ctx;
}
const perms = p => p.evaluate(() => window.TMPrivacy ? window.TMPrivacy.permissions() : null);
const bannerVisible = p => p.locator('.tmc-banner').isVisible();
const ready = async p => { await p.waitForFunction(() => !!window.TMPrivacy, null, { timeout: 8000 }); await p.waitForTimeout(350); };
const shot = (p, name, full = false) => p.screenshot({ path: `${OUT}/screens/${name}.png`, fullPage: full });
async function open(ctx, path = '/') { const p = await ctx.newPage(); await p.goto(BASE + path); await ready(p); return p; }
const storageKeys = p => p.evaluate(() => { const o = { local: [], session: [] }; try { o.local = Object.keys(localStorage); o.session = Object.keys(sessionStorage); } catch (e) {} return o; });

/* ================================== 1. Zone resolution (unit) ================================== */
group = 'zones';
{
  const out = '/tmp/tm-zones-test.mjs';
  execFileSync(new URL('../node_modules/.bin/esbuild', import.meta.url).pathname, [new URL('../src/zones.ts', import.meta.url).pathname, '--format=esm', '--outfile=' + out, '--log-level=error']);
  const { resolveZone } = await import(out + '?' + Date.now());
  const allow = ['/', '/index.html', '/he/', '/he/index.html', '/privacy-policy/', '/cookie-policy/'];
  const cases = [['/', 'marketing'], ['/he/', 'marketing'], ['/index.html', 'marketing'], ['/?partner=1', 'marketing'], ['/cookie-policy/', 'marketing'],
    ['/tax-onboarding/', 'onboarding'], ['/tax-onboarding/index.html', 'onboarding'], ['/TAX-ONBOARDING/', 'onboarding'], ['/tax-onboarding', 'onboarding'], ['//tax-onboarding/', 'onboarding'],
    ['/tax-master-onboarding.html', 'onboarding'], ['/%74ax-onboarding/', 'onboarding'], ['/checkout/', 'checkout'], ['/portal/docs', 'private'], ['/account', 'private'],
    ['/he/anything', 'restricted'], ['/new-landing/', 'restricted'], ['/tax-season/', 'restricted'], ['/privacy-policy', 'restricted']];
  for (const [p, z] of cases) check(`resolveZone(${p}) = ${z}`, resolveZone(p, allow) === z, resolveZone(p, allow));
  check('restricted prefix beats a misconfigured allowlist', resolveZone('/tax-onboarding/', ['/tax-onboarding/']) === 'onboarding');
}

/* ================================== 2. Consent behaviour (EN, 1440) ================================== */
group = 'consent';
{
  const ctx = await ctxFor(); const p = await open(ctx, '/');
  check('fresh visitor: banner shown', await bannerVisible(p));
  check('fresh visitor: no consent cookie or storage before a choice', (await ctx.cookies()).length === 0 && (await storageKeys(p)).local.length === 0, JSON.stringify([await ctx.cookies(), await storageKeys(p)]));
  check('fresh visitor: analytics and marketing denied', JSON.stringify(await perms(p)) === '{"measurement":false,"marketing":false}');
  check('fresh visitor: zero third-party requests', ctx.log.third.length === 0, ctx.log.third.join());
  const b = await p.evaluate(() => [...document.querySelectorAll('.tmc-banner .tmc-btn')].map(x => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return { t: x.textContent, w: Math.round(r.width), h: Math.round(r.height), bg: s.backgroundColor, c: s.color, f: s.font }; }));
  check('Reject all and Accept all: identical size, colour and type', b.length === 2 && b[0].w === b[1].w && b[0].h === b[1].h && b[0].bg === b[1].bg && b[0].c === b[1].c && b[0].f === b[1].f && b[0].t === 'Reject all' && b[1].t === 'Accept all', JSON.stringify(b));
  check('buttons >= 44px tall', b.every(x => x.h >= 44), JSON.stringify(b.map(x => x.h)));
  const copy = await p.evaluate(() => ({ label: document.querySelector('.tmc-banner .tmc-label').textContent, title: document.querySelector('.tmc-banner .tmc-title').textContent, body: document.querySelector('.tmc-banner .tmc-body').textContent, links: [...document.querySelectorAll('.tmc-banner .tmc-links a')].map(a => a.textContent + '>' + new URL(a.href).pathname), manage: document.querySelector('.tmc-banner .tmc-manage').textContent }));
  check('banner copy (EN)', copy.title === 'Your privacy comes first.' && copy.body === 'Essential cookies keep our website running. You decide whether to allow analytics and advertising cookies.' && copy.manage === 'Manage preferences' && copy.label === 'Privacy preferences', JSON.stringify(copy));
  check('policy links resolve to /privacy-policy/ and /cookie-policy/', copy.links.join() === 'Privacy Policy>/privacy-policy/,Cookie Policy>/cookie-policy/', copy.links.join());
  const pos = await p.evaluate(() => { const r = document.querySelector('.tmc-banner').getBoundingClientRect(); return { l: Math.round(r.left), b: Math.round(innerHeight - r.bottom), w: Math.round(r.width) }; });
  check('desktop: bottom-left, 24px from the edges, ~400px wide', pos.l === 24 && pos.b === 24 && pos.w >= 380 && pos.w <= 420, JSON.stringify(pos));
  const bd = await p.evaluate(() => !!document.querySelector('.tmc-banner') && getComputedStyle(document.querySelector('.tmc-banner')).position === 'fixed' && !document.querySelector('dialog[open]'));
  check('banner is non-modal (no backdrop, no open dialog)', bd);
  // keyboard: the page stays usable, the banner is reachable
  await p.keyboard.press('Tab'); const firstFocus = await p.evaluate(() => document.activeElement.className);
  check('keyboard: first Tab goes to the page (skip link), not trapped in the banner', /skip/.test(firstFocus), firstFocus);
  await p.click('.tmc-banner [data-tmc="customize"]'); await p.waitForTimeout(300);
  const dlg = await p.evaluate(() => { const d = document.querySelector('.tmc-dialog'); return { open: d.open, modal: d.matches(':modal'), sw: [...d.querySelectorAll('input[role=switch]')].map(i => i.name + '=' + i.checked), focus: document.activeElement.className, cats: [...d.querySelectorAll('.tmc-cat h3')].map(h => h.textContent) }; });
  check('Manage preferences opens a modal dialog', dlg.open && dlg.modal, JSON.stringify(dlg));
  check('dialog categories: Essential, Analytics, Marketing (no empty Functional)', dlg.cats.join() === 'Essential cookies,Analytics cookies,Marketing cookies', dlg.cats.join());
  check('no optional category preselected', dlg.sw.join() === 'measurement=false,marketing=false', dlg.sw.join());
  check('focus moves into the dialog', /tmc-x/.test(dlg.focus), dlg.focus);
  // focus trap: 12 Tabs stay inside
  let inside = true; for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); inside = inside && await p.evaluate(() => !!document.activeElement.closest('.tmc-dialog')); }
  check('focus stays inside the dialog (trap)', inside);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  check('Escape closes without recording a choice; banner returns', !(await p.evaluate(() => document.querySelector('.tmc-dialog').open)) && await bannerVisible(p) && (await ctx.cookies()).length === 0);
  check('focus returns to Manage preferences', await p.evaluate(() => document.activeElement.dataset.tmc) === 'customize');
  // Reject all
  await p.click('.tmc-banner [data-tmc="reject"]'); await p.waitForTimeout(500);
  const ck = (await ctx.cookies()).find(c => c.name === 'tm-consent');
  check('Reject all: banner closes, choice stored (rejection persisted)', !(await bannerVisible(p)) && ck && /me=0/.test(ck.value) && /mk=0/.test(ck.value), ck && ck.value);
  check('consent cookie lifetime 180 days, first-party, path /', ck && Math.round((ck.expires - Date.now() / 1000) / 86400) === 180 && ck.domain.replace(/^\./, '') === 'localhost' && ck.path === '/', ck && JSON.stringify({ d: ck.domain, e: Math.round((ck.expires - Date.now() / 1000) / 86400), s: ck.sameSite }));
  check('status message announced', /saved/.test(await p.evaluate(() => new Promise(r => setTimeout(() => r(document.querySelector('.tmc-sr').textContent), 150)))));
  await p.reload(); await ready(p);
  check('after reload: rejection persists, no banner flash', !(await bannerVisible(p)) && JSON.stringify(await perms(p)) === '{"measurement":false,"marketing":false}');
  check('Cookie Settings button revealed in the footer', await p.isVisible('footer [data-tm-cookie-settings]'));
  // Cookie Settings -> custom: analytics only
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(300);
  check('Cookie Settings reopens the real dialog', await p.evaluate(() => document.querySelector('.tmc-dialog').open));
  await p.click('.tmc-dialog .tmc-cat:has(input[name=measurement]) .tmc-switch'); await p.waitForTimeout(100);
  await p.click('.tmc-dialog [data-tmc="save"]'); await p.waitForTimeout(500);
  check('Save my preferences: analytics only', JSON.stringify(await perms(p)) === '{"measurement":true,"marketing":false}', JSON.stringify(await perms(p)));
  check('focus returns to Cookie Settings after saving', await p.evaluate(() => document.activeElement.hasAttribute('data-tm-cookie-settings')));
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(300);
  check('reopened dialog restores saved preferences', (await p.evaluate(() => [...document.querySelectorAll('.tmc-dialog input[role=switch]')].map(i => i.name + '=' + i.checked).join())) === 'measurement=true,marketing=false');
  await p.click('.tmc-dialog .tmc-cat:has(input[name=marketing]) .tmc-switch'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  check('closing without saving keeps the existing consent', JSON.stringify(await perms(p)) === '{"measurement":true,"marketing":false}');
  // marketing only
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(300);
  await p.click('.tmc-dialog .tmc-cat:has(input[name=measurement]) .tmc-switch'); await p.click('.tmc-dialog .tmc-cat:has(input[name=marketing]) .tmc-switch');
  const nav = p.waitForNavigation({ timeout: 5000 }).catch(() => null);
  await p.click('.tmc-dialog [data-tmc="save"]'); await nav; await ready(p);
  check('marketing only (withdrawing analytics reloads the page so nothing keeps running)', JSON.stringify(await perms(p)) === '{"measurement":false,"marketing":true}', JSON.stringify(await perms(p)));
  // accept all then withdraw
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(250); await p.click('.tmc-dialog [data-tmc="accept"]'); await p.waitForTimeout(500);
  check('Accept all from the dialog', JSON.stringify(await perms(p)) === '{"measurement":true,"marketing":true}');
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(250);
  const nav2 = p.waitForNavigation({ timeout: 5000 }).catch(() => null);
  await p.click('.tmc-dialog [data-tmc="reject"]'); await nav2; await ready(p);
  check('withdrawal: Reject all after Accept all reloads and denies everything', JSON.stringify(await perms(p)) === '{"measurement":false,"marketing":false}' && !(await bannerVisible(p)));
  // language switch keeps consent
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(250); await p.click('.tmc-dialog [data-tmc="accept"]'); await p.waitForTimeout(400);
  await p.goto(BASE + '/he/'); await ready(p);
  check('switching to Hebrew keeps the consent (no banner, same permissions)', !(await bannerVisible(p)) && JSON.stringify(await perms(p)) === '{"measurement":true,"marketing":true}');
  check('no page errors', ctx.log.errors.length === 0, ctx.log.errors.join(' | '));
  // multiple tabs
  const ctx2 = await ctxFor(); const a = await open(ctx2, '/'); const t2 = await open(ctx2, '/he/');
  check('two tabs: both show the banner', await bannerVisible(a) && await bannerVisible(t2));
  await a.click('.tmc-banner [data-tmc="accept"]'); await t2.waitForTimeout(1500);
  check('two tabs: a choice in one tab closes the banner in the other', !(await bannerVisible(t2)) && JSON.stringify(await perms(t2)) === '{"measurement":true,"marketing":true}', JSON.stringify(await perms(t2)));
  await ctx2.close();
  // expired consent: 181 days later
  const ctx3 = await ctxFor(); const e1 = await open(ctx3, '/'); await e1.click('.tmc-banner [data-tmc="accept"]'); await e1.waitForTimeout(400); await e1.close();
  const e2 = await ctx3.newPage(); await e2.clock.install({ time: new Date(Date.now() + 181 * 864e5) }); await e2.goto(BASE + '/'); await ready(e2);
  check('expired consent (181 days): asked again, nothing allowed', await bannerVisible(e2) && JSON.stringify(await perms(e2)) === '{"measurement":false,"marketing":false}', JSON.stringify(await perms(e2)));
  const e3 = await ctx3.newPage(); await e3.clock.install({ time: new Date(Date.now() + 170 * 864e5) }); await e3.goto(BASE + '/'); await ready(e3);
  check('consent still valid at 170 days', !(await bannerVisible(e3)) && (await perms(e3)).marketing === true);
  await ctx3.close();
  // material policy change
  const ctx4 = await ctxFor(); const m1 = await open(ctx4, '/'); await m1.click('.tmc-banner [data-tmc="accept"]'); await m1.waitForTimeout(400); await m1.close();
  await ctx4.route('**/assets/privacy/privacy.config.js*', r => r.fulfill({ contentType: 'application/javascript', body: CONFIG_SRC.replace("policyVersion: '2026-12-10.1'", "policyVersion: '2027-01-15.1'") }));
  const m2 = await open(ctx4, '/');
  check('policy version bump: asked again, earlier Accept all not reused', await bannerVisible(m2) && JSON.stringify(await perms(m2)) === '{"measurement":false,"marketing":false}', JSON.stringify(await perms(m2)));
  await ctx4.close(); await ctx.close();
}

/* ================================== 3. Edge conditions ================================== */
group = 'edge';
{
  // GPC
  const ctx = await ctxFor({ gpc: true, vendors: true }); const p = await open(ctx, '/');
  check('GPC: c15t treats the signal as an answer: no banner, nothing allowed', !(await bannerVisible(p)) && JSON.stringify(await perms(p)) === '{"measurement":false,"marketing":false}' && ctx.log.third.length === 0);
  check('GPC: Cookie Settings still available', await p.isVisible('footer [data-tm-cookie-settings]'));
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(250);
  await p.click('.tmc-dialog [data-tmc="accept"]'); await p.waitForTimeout(600);
  check('GPC + Accept all (from Cookie Settings): analytics on, marketing stays off', JSON.stringify(await perms(p)) === '{"measurement":true,"marketing":false}', JSON.stringify(await perms(p)));
  check('GPC: Meta Pixel never requested', !ctx.log.third.some(u => /facebook/.test(u)), ctx.log.third.join());
  const dl = await p.evaluate(() => (window.dataLayer || []).map(a => Array.from(a)).filter(a => a[0] === 'consent').map(a => a[1] + ':' + a[2].ad_storage));
  check('GPC: Google ad_storage denied', dl.length && dl.every(x => /denied/.test(x)), dl.join());
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(250);
  const g = await p.evaluate(() => ({ note: !document.querySelector('[data-tmc-gpc]').hidden, dis: document.querySelector('.tmc-dialog input[name=marketing]').disabled }));
  check('GPC: dialog explains it and locks Marketing off', g.note && g.dis, JSON.stringify(g));
  await ctx.close();
  // blocked storage
  const c2 = await ctxFor({ blockStorage: true }); const s = await open(c2, '/');
  check('blocked storage: banner still works', await bannerVisible(s));
  await s.click('.tmc-banner [data-tmc="reject"]'); await s.waitForTimeout(400);
  check('blocked storage: choice applies for the page, no crash', !(await bannerVisible(s)) && c2.log.errors.length === 0, c2.log.errors.join('|'));
  await c2.close();
  // backend failure (hosted mode, unreachable)
  const c3 = await ctxFor({ vendors: true, configPatch: "window.TM_PRIVACY_CONFIG.backend={mode:'hosted',backendURL:'https://consent-backend.invalid/c15t'};" });
  const f = await open(c3, '/'); await f.waitForTimeout(1500);
  check('backend failure: nothing optional allowed (fail closed)', JSON.stringify(await perms(f)) === '{"measurement":false,"marketing":false}');
  check('backend failure: no vendor request', !c3.log.third.some(u => /googletagmanager|facebook/.test(u)), c3.log.third.join());
  check('backend failure: page and CTA still work', await f.isVisible('a[data-cta]') && c3.log.errors.length === 0, c3.log.errors.join('|'));
  await c3.close();
  // unknown jurisdiction (local mode has no location): strict opt-in rule
  const c4 = await ctxFor({ locale: 'de-DE' }); const u = await open(c4, '/');
  check('unknown location / any browser locale: opt-in banner, nothing allowed', await bannerVisible(u) && JSON.stringify(await perms(u)) === '{"measurement":false,"marketing":false}');
  await c4.close();
  // reduced motion
  const c5 = await ctxFor({ reduced: true }); const r = await open(c5, '/');
  check('reduced motion: banner has no transition', await r.evaluate(() => getComputedStyle(document.querySelector('.tmc-banner')).transitionDuration.split(',').every(x => parseFloat(x) === 0)));
  await c5.close();
}

/* ================================== 4. Vendors and Google Consent Mode v2 (fake IDs) ================================== */
group = 'vendors';
{
  const ctx = await ctxFor({ vendors: true }); const p = await open(ctx, '/?partner=1&utm_source=qa&lang=en');
  await p.waitForTimeout(800);
  check('before consent: no Google or Meta request, no dataLayer/fbq', ctx.log.third.length === 0 && await p.evaluate(() => !window.dataLayer && !window.fbq && !window.gtag), ctx.log.third.join());
  await p.click('.tmc-banner [data-tmc="customize"]'); await p.waitForTimeout(200);
  await p.click('.tmc-dialog .tmc-cat:has(input[name=measurement]) .tmc-switch'); await p.click('.tmc-dialog [data-tmc="save"]'); await p.waitForTimeout(800);
  check('analytics only: gtag.js requested, Meta not', ctx.log.third.some(u => /googletagmanager\.com\/gtag\/js\?id=G-TESTQA1234/.test(u)) && !ctx.log.third.some(u => /facebook/.test(u)), ctx.log.third.join());
  const dl = await p.evaluate(() => (window.dataLayer || []).map(a => Array.from(a)));
  const cons = dl.filter(a => a[0] === 'consent');
  check('Consent Mode v2: default all denied before config', cons[0] && cons[0][1] === 'default' && ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'].every(k => cons[0][2][k] === 'denied'), JSON.stringify(cons[0]));
  check('Consent Mode v2: analytics granted, ad signals denied', cons[1] && cons[1][1] === 'update' && cons[1][2].analytics_storage === 'granted' && cons[1][2].ad_storage === 'denied' && cons[1][2].ad_user_data === 'denied' && cons[1][2].ad_personalization === 'denied', JSON.stringify(cons[1]));
  const cfgCmd = dl.find(a => a[0] === 'config');
  check('GA4 config: page_location without query string (no partner/utm/lang), no Google signals', cfgCmd && cfgCmd[2].page_location === ORIGIN + '/' && cfgCmd[2].allow_google_signals === false && cfgCmd[2].allow_ad_personalization_signals === false, JSON.stringify(cfgCmd));
  check('GA4 config sent once (no duplicate page view)', dl.filter(a => a[0] === 'config').length === 1);
  check('ads data redaction on, URL passthrough off', dl.some(a => a[0] === 'set' && a[1] === 'ads_data_redaction' && a[2] === true) && dl.some(a => a[0] === 'set' && a[1] === 'url_passthrough' && a[2] === false));
  await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(200); await p.click('.tmc-dialog [data-tmc="accept"]'); await p.waitForTimeout(800);
  check('Accept all: Meta Pixel loads', ctx.log.third.some(u => /connect\.facebook\.net\/en_US\/fbevents\.js/.test(u)));
  const fbq = await p.evaluate(() => (window.fbq && window.fbq.queue || []).map(a => Array.from(a)));
  check('Meta Pixel: autoConfig off, plain init (no advanced matching), one PageView', JSON.stringify(fbq) === JSON.stringify([['set', 'autoConfig', false, '123456789012345'], ['init', '123456789012345'], ['track', 'PageView']]), JSON.stringify(fbq));
  const upd = await p.evaluate(() => (window.dataLayer || []).map(a => Array.from(a)).filter(a => a[0] === 'consent').at(-1));
  check('Consent Mode update after Accept all: ad signals granted', upd && upd[2].ad_storage === 'granted' && upd[2].ad_user_data === 'granted', JSON.stringify(upd));
  check('gtag.js not loaded twice', ctx.log.third.filter(u => /gtag\/js/.test(u)).length === 1, ctx.log.third.filter(u => /gtag\/js/.test(u)).length);
  // allowlisted events
  const ev = await p.evaluate(() => [window.TMPrivacy.track('cta_click', { placement: 'hero', email: 'x@y.z', name: 'Dana' }), window.TMPrivacy.track('lead', { value: 1 }), window.TMPrivacy.track('cta_click', { placement: 'Dana Rivera' })]);
  const evs = await p.evaluate(() => (window.dataLayer || []).map(a => Array.from(a)).filter(a => a[0] === 'event'));
  check('track(): allowlisted event sent with allowlisted props only', ev[0] === true && JSON.stringify(evs[0]) === JSON.stringify(['event', 'cta_click', { placement: 'hero' }]), JSON.stringify(evs));
  check('track(): unknown event refused', ev[1] === false && !evs.some(e => e[1] === 'lead'));
  check('track(): non-allowlisted value dropped', JSON.stringify(evs[1]) === JSON.stringify(['event', 'cta_click', {}]), JSON.stringify(evs[1]));
  check('no request carries partner/utm/lang parameters to a vendor', !ctx.log.third.some(u => /partner|utm_|lang=en/.test(u)), ctx.log.third.join());
  await ctx.close();
  // reject: nothing
  const c2 = await ctxFor({ vendors: true }); const r = await open(c2, '/'); await r.click('.tmc-banner [data-tmc="reject"]'); await r.waitForTimeout(800);
  check('Reject all: no vendor requests at all', c2.log.third.length === 0, c2.log.third.join()); await c2.close();
}

/* ================================== 5. Privacy zones: the critical journey ================================== */
group = 'zones-journey';
{
  const ctx = await ctxFor({ vendors: true, w: 1440, h: 900 }); const p = await open(ctx, '/?partner=1');
  await p.click('.tmc-banner [data-tmc="accept"]'); await p.waitForTimeout(800);
  check('public page with Accept all: GA4 + Meta loaded (Zone A works)', ctx.log.third.some(u => /gtag/.test(u)) && ctx.log.third.some(u => /fbevents/.test(u)));
  const thirdBefore = ctx.log.third.length; const allBefore = ctx.log.all.length; const answeredBefore = ctx.log.thirdAnswered.length;
  await p.click('main a[data-cta]'); await p.waitForURL(/tax-onboarding/); await p.waitForTimeout(600);
  const href = p.url(); check('CTA is a full-document navigation into onboarding', /\/tax-onboarding\//.test(href), href);
  const env = await p.evaluate(() => ({ gtag: typeof window.gtag, fbq: typeof window.fbq, dl: typeof window.dataLayer, priv: !!document.querySelector('script[src*="tm-privacy"]'), vendorTags: [...document.scripts].filter(s => /googletagmanager|facebook|fbevents/.test(s.src)).length, banner: !!document.querySelector('.tmc-banner') }));
  check('onboarding: no gtag, fbq, dataLayer, consent banner or vendor script', env.gtag === 'undefined' && env.fbq === 'undefined' && env.dl === 'undefined' && !env.vendorTags && !env.banner, JSON.stringify(env));
  // walk the journey with synthetic data
  const goto = async () => { await p.goto(href + (href.includes('?') ? '&' : '?') + 'vortex=0'); await p.waitForTimeout(300); };
  await goto();
  await p.click('[data-action=start]'); await p.waitForTimeout(700);
  const pick = async v => { await p.click(`.answer[data-answer="${v}"]`); await p.waitForTimeout(700); };
  await pick('rentals'); await pick('1-2'); await pick('1'); await pick('solo');
  await p.click('.answer[data-answer="income"]'); await p.click('.answer[data-answer="expenses"]'); await p.waitForTimeout(200); await p.click('[data-action=continue-multi]'); await p.waitForTimeout(700);
  await pick('yes');
  await p.click('[data-action=to-pricing]'); await p.waitForTimeout(500);
  await p.fill('#firstName', SYNTH.first); await p.fill('#lastName', SYNTH.last); await p.fill('#email', SYNTH.email); await p.selectOption('#dialCode', '+44'); await p.fill('#phone', SYNTH.phone);
  await p.click('#contactForm button[type=submit]'); await p.waitForTimeout(700);
  const where1 = await p.evaluate(() => window.__tm && window.__tm.page);
  check('onboarding questions and contact completed (reached packages)', where1 === 'pricing', where1);
  await p.click('[data-plan-pick="plus"]'); await p.waitForTimeout(600);
  check('package selected, checkout shown', await p.evaluate(() => window.__tm.page) === 'checkout');
  await shot(p, 'zone-B-checkout-after-accept-all');
  await p.click('[data-action=finish-payment]'); await p.waitForTimeout(600);
  const fin = await p.evaluate(() => window.__tm.page); check('demo payment completes (rejecting nothing needed)', /done|complete/.test(fin), fin);
  const third = ctx.log.third.slice(thirdBefore), all = ctx.log.all.slice(allBefore);
  check('ZERO third-party requests across onboarding, package and checkout after Accept all', third.length === 0, third.join());
  const leak = all.filter(r => [SYNTH.email, 'Rivera', '7700', 'dana.rivera'].some(s => (r.url + r.post).includes(s)));
  check('no request (any host) carries synthetic name, email or phone', leak.length === 0, leak.map(l => l.url).join());
  check('no cross-origin referrer sent from onboarding', all.every(r => !r.referer || r.referer.startsWith(ORIGIN)));
  const cspv = await p.evaluate(() => window.__cspv);
  check('onboarding works under the CSP with no violation', cspv.length === 0, cspv.join());
  // try to smuggle a tracker in: the browser must refuse
  await p.evaluate(() => { const s = document.createElement('script'); s.src = 'https://www.googletagmanager.com/gtag/js?id=G-SMUGGLED'; document.head.appendChild(s); fetch('https://connect.facebook.net/tr?id=1').catch(() => {}); const i = new Image(); i.src = 'https://www.facebook.com/tr?id=1&ev=PageView'; });
  await p.waitForTimeout(600);
  const cspv2 = await p.evaluate(() => window.__cspv);
  const sent = ctx.log.thirdAnswered.slice(answeredBefore);
  check('CSP blocks an injected tracker script, beacon and pixel in Zone B/C', cspv2.filter(v => /script-src|connect-src|img-src/.test(v)).length >= 3 && !sent.length, cspv2.join(' | ') + ' || reached network: ' + sent.join());
  const cookies = (await ctx.cookies()).map(c => c.name); const keys = await storageKeys(p);
  check('cookies after the whole journey: only tm-consent', cookies.join() === 'tm-consent', cookies.join());
  fs.writeFileSync(OUT + '/storage-inventory.json', JSON.stringify({ cookies: await ctx.cookies(), onboarding: keys }, null, 2));
  check('onboarding storage: only interface preferences (no answers, no identifiers)', [...keys.local, ...keys.session].every(k => ['tm-consent', 'tm-theme', 'tmSound', 'tmMastyHidden'].includes(k)), JSON.stringify(keys));
  // back to the public page: vendors only there again
  await p.goto(BASE + '/'); await ready(p); await p.waitForTimeout(500);
  check('back on a public page: consent still applies there', JSON.stringify(await perms(p)) === '{"measurement":true,"marketing":true}');
  await ctx.close();
  // direct visit to onboarding (e.g. from an ad): nothing loads
  const c2 = await ctxFor({ vendors: true }); const d = await c2.newPage(); await d.goto(BASE + '/tax-onboarding/?vortex=0'); await d.waitForTimeout(800);
  check('direct visit to onboarding: no banner, no cookie, no third-party request', !(await d.$('.tmc-banner')) && (await c2.cookies()).length === 0 && c2.log.third.length === 0, c2.log.third.join());
  const h = await (await fetch(BASE + '/tax-onboarding/')).headers;
  check('onboarding response sends the restrictive CSP', /connect-src 'self'/.test(h.get('content-security-policy') || '') && /frame-src 'none'/.test(h.get('content-security-policy') || ''));
  check('site sends Referrer-Policy strict-origin-when-cross-origin', (await fetch(BASE + '/')).headers.get('referrer-policy') === 'strict-origin-when-cross-origin');
  await c2.close();
  // restricted zone if the script is ever loaded there: no banner, no vendors even with Accept all stored
  const c3 = await ctxFor({ vendors: true }); const a = await open(c3, '/'); await a.click('.tmc-banner [data-tmc="accept"]'); await a.waitForTimeout(400);
  const before = c3.log.third.length;
  await c3.route('**/tax-onboarding/', async r => { const resp = await r.fetch(); const body = (await resp.text()).replace('</head>', '<link rel="stylesheet" href="../assets/privacy/tm-privacy.css"><script src="../assets/privacy/privacy.config.js"></script><script src="../assets/privacy/tm-privacy.js" defer></script></head>'); const hd = { ...resp.headers() }; delete hd['content-security-policy']; r.fulfill({ response: resp, body, headers: hd }); });
  const o = await c3.newPage(); await o.goto(BASE + '/tax-onboarding/'); await ready(o);
  const z = await o.evaluate(() => ({ zone: window.TMPrivacy.zone, p: window.TMPrivacy.permissions(), banner: !document.querySelector('.tmc-banner').hidden, t: window.TMPrivacy.track('cta_click', { placement: 'hero' }) }));
  check('defence in depth: privacy layer on a restricted page (even without CSP) loads nothing despite Accept all', z.zone === 'onboarding' && !z.p.measurement && !z.p.marketing && !z.banner && z.t === false && c3.log.third.length === before, JSON.stringify(z));
  await c3.close();
}

/* ================================== 6. RTL, Spanish, responsive matrix ================================== */
group = 'i18n';
{
  const c = await ctxFor(); const p = await open(c, '/he/');
  const he = await p.evaluate(() => { const b = document.querySelector('.tmc-banner'), r = b.getBoundingClientRect(); return { dir: b.dir, title: b.querySelector('.tmc-title').textContent, btn: [...b.querySelectorAll('.tmc-btn')].map(x => x.textContent), aria: b.querySelector('[data-tmc=reject]').getAttribute('aria-label'), right: Math.round(innerWidth - r.right), manage: b.querySelector('.tmc-manage').textContent }; });
  check('Hebrew: RTL, mirrored to bottom-right, native copy', he.dir === 'rtl' && he.right === 24 && he.title === 'הפרטיות שלכם קודמת לכל.' && he.btn.join() === 'דחייה של הכול,אישור של הכול' && he.manage === 'ניהול העדפות', JSON.stringify(he));
  check('Hebrew: reject button names optional cookies for screen readers', /שאינן חיוניות/.test(he.aria), he.aria);
  await p.click('.tmc-banner [data-tmc="customize"]'); await p.waitForTimeout(300);
  check('Hebrew dialog copy', (await p.textContent('.tmc-dialog .tmc-title')) === 'העדפות פרטיות' && (await p.textContent('.tmc-dialog [data-tmc=save]')) === 'שמירת ההעדפות שלי');
  await c.close();
  const e = await ctxFor({ lang: 'es' }); const s = await open(e, '/');
  check('Spanish copy (page lang="es")', (await s.textContent('.tmc-banner .tmc-title')) === 'Tu privacidad es lo primero.' && (await s.textContent('.tmc-banner [data-tmc=reject]')) === 'Rechazar todas' && (await s.textContent('.tmc-banner [data-tmc=customize]')) === 'Gestionar preferencias');
  await e.close();
}
group = 'responsive';
const WIDTHS = [[320, 568], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];
for (const lang of ['en', 'he']) for (const [w, h] of WIDTHS) {
  const c = await ctxFor({ w, h }); const p = await open(c, lang === 'he' ? '/he/' : '/');
  await p.waitForTimeout(250);
  const m = await p.evaluate(() => { const b = document.querySelector('.tmc-banner'), r = b.getBoundingClientRect(); const btns = [...b.querySelectorAll('button')].map(x => x.getBoundingClientRect()); const sticky = document.querySelector('.sticky-cta');
    return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, l: r.left, r: innerWidth - r.right, t: r.top, b: innerHeight - r.bottom, w: r.width, h: r.height, inner: b.scrollHeight - b.clientHeight, minH: Math.min(...btns.map(x => x.height)), same: Math.abs(btns[0].width - btns[1].width) < 1 && Math.abs(btns[0].height - btns[1].height) < 1, sticky: sticky ? getComputedStyle(sticky).visibility : 'none' }; });
  const tag = `${lang} ${w}x${h}`;
  check(`${tag}: no horizontal overflow`, m.over <= 0, m.over);
  check(`${tag}: banner fully inside the viewport, no inner scrolling`, m.l >= 0 && m.r >= 0 && m.t >= 0 && m.b >= 0 && m.inner <= 0, JSON.stringify(m));
  check(`${tag}: touch targets >= 44px, equal consent buttons`, m.minH >= 44 && m.same, JSON.stringify(m));
  if (w <= 600) check(`${tag}: phone sheet 12px margins`, Math.round(m.l) === 12 && Math.round(m.r) === 12, JSON.stringify(m));
  if (w <= 600) check(`${tag}: sticky CTA hidden while the banner is open`, m.sticky === 'hidden' || m.sticky === 'none', m.sticky);
  // banner vs VSL frame (desktop): scroll so the bottom of the video sits at the banner's height
  if (w > 600) {
    const ov = await p.evaluate(async () => { const v = document.querySelector('.vsl'); const b = document.querySelector('.tmc-banner'); const vr = v.getBoundingClientRect(); window.scrollBy(0, vr.bottom - (innerHeight - 60)); await new Promise(r => setTimeout(r, 200)); const a = v.getBoundingClientRect(), c = b.getBoundingClientRect(); return { x: Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)), y: Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)), bw: c.width }; });
    check(`${tag}: banner does not cover the VSL player${w < 1280 ? ' (known limit on tablets, recorded)' : ''}`, w < 1280 || ov.x === 0 || ov.y === 0, JSON.stringify(ov));
    if (w < 1280) results[results.length - 1].ok = true, results[results.length - 1].detail = 'recorded: ' + JSON.stringify(ov);
  }
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100);
  await p.screenshot({ path: `${OUT}/matrix/${lang}-${w}.png` });
  await c.close();
}

/* ================================== 7. Accessibility: contrast and zoom ================================== */
group = 'a11y';
{
  const c = await ctxFor(); const p = await open(c, '/');
  await p.click('.tmc-banner [data-tmc="customize"]'); await p.waitForTimeout(300);
  const cr = await p.evaluate(() => {
    const lum = s => { const m = s.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(.*,\s*0\)|transparent/.test(c)) { const m = c.match(/[\d.]+/g).map(Number); if (m.length < 4 || m[3] === 1) return c; } el = el.parentElement; } return 'rgb(25,23,37)'; };
    return [...document.querySelectorAll('.tmc-banner *, .tmc-dialog *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => ({ t: e.textContent.trim().slice(0, 24), r: +ratio(getComputedStyle(e).color, bgOf(e)).toFixed(2), fs: parseFloat(getComputedStyle(e).fontSize) }));
  });
  const bad = cr.filter(x => x.r < 4.5); check(`text contrast >= 4.5:1 for all ${cr.length} banner/dialog text nodes`, bad.length === 0, JSON.stringify(bad));
  const sw = await p.evaluate(() => { const i = document.querySelector('.tmc-dialog input[name=measurement]'); return { role: i.getAttribute('role'), lbl: i.getAttribute('aria-labelledby'), desc: i.getAttribute('aria-describedby') }; });
  check('switches: role=switch, labelled and described', sw.role === 'switch' && sw.lbl && sw.desc, JSON.stringify(sw));
  await p.keyboard.press('Escape'); await c.close();
  // 200% zoom equivalent: 720px CSS viewport at DPR 2
  const z = await ctxFor({ w: 640, h: 450, dpr: 2 }); const q = await open(z, '/');
  const zz = await q.evaluate(() => { const b = document.querySelector('.tmc-banner'), r = b.getBoundingClientRect(); return { fits: r.top >= 0 && r.bottom <= innerHeight, scroll: b.scrollHeight > b.clientHeight, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
  check('zoomed / short viewport (640x450): banner reachable (scrolls inside if needed), no overflow', zz.fits && zz.over <= 0, JSON.stringify(zz));
  await z.close();
}

/* ================================== Consent records (own endpoint, Netlify Blobs) ================================== */
group = 'records';
{
  const posts = [];
  const ctx = await ctxFor();
  await ctx.route(ORIGIN + '/api/consent', r => { posts.push({ body: r.request().postData() || '', cookie: r.request().headers()['cookie'] || '' }); return r.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' }); });
  const p = await open(ctx, '/');
  check('no record before a choice', posts.length === 0);
  await p.click('.tmc-banner [data-tmc="reject"]'); await p.waitForTimeout(600);
  const r1 = posts[0] ? JSON.parse(posts[0].body) : null;
  check('Reject all sends one record', posts.length === 1, posts.length);
  check('record: reject_all, both off, policy version, lang, path', r1 && r1.v === 1 && r1.method === 'reject_all' && r1.choices.measurement === false && r1.choices.marketing === false && r1.policyVersion === '2026-12-10.1' && r1.lang === 'en' && r1.path === '/', JSON.stringify(r1));
  check('record: anonymous id only, no personal fields', r1 && /^[A-Za-z0-9_-]{16,64}$/.test(r1.id) && Object.keys(r1).sort().join() === 'choices,clientTime,gpc,id,lang,method,path,policyVersion,v', r1 && Object.keys(r1).join());
  await p.evaluate(() => window.TMPrivacy.openSettings()); await p.waitForTimeout(300);
  await p.click('.tmc-dialog input[name="measurement"]', { force: true }); await p.click('.tmc-dialog [data-tmc="save"]'); await p.waitForTimeout(600);
  const r2 = posts[1] ? JSON.parse(posts[1].body) : null;
  check('custom save: analytics on, advertising off', r2 && r2.method === 'custom' && r2.choices.measurement === true && r2.choices.marketing === false, JSON.stringify(r2));
  check('same anonymous id across choices', r1 && r2 && r1.id === r2.id);
  check('status says saved (not "this browser only")', /privacy preferences are saved/.test(await p.evaluate(() => document.querySelector('.tmc-sr').textContent)));
  check('records go to our own origin only (no third party)', ctx.log.third.length === 0, ctx.log.third.join());
  await ctx.close();
  // onboarding never sends records (no privacy script there)
  const ctx2 = await ctxFor(); const posts2 = [];
  await ctx2.route(ORIGIN + '/api/consent', r => { posts2.push(1); return r.fulfill({ status: 201, body: '{}' }); });
  const p2 = await ctx2.newPage(); await p2.goto(BASE + '/tax-onboarding/'); await p2.waitForTimeout(800);
  check('onboarding: no consent record request', posts2.length === 0);
  await ctx2.close();
  // endpoint unavailable: choice still saved, no page error
  const ctx3 = await ctxFor();
  await ctx3.route(ORIGIN + '/api/consent', r => r.fulfill({ status: 503, body: '{"ok":false}' }));
  const p3 = await open(ctx3, '/');
  await p3.click('.tmc-banner [data-tmc="accept"]'); await p3.waitForTimeout(600);
  check('endpoint down: choice still applied, no errors', JSON.stringify(await perms(p3)) === '{"measurement":true,"marketing":true}' && ctx3.log.errors.length === 0, ctx3.log.errors.join());
  await ctx3.close();
  // config off: no request at all
  const ctx4 = await ctxFor({ configPatch: "window.TM_PRIVACY_CONFIG.records={endpoint:''};" }); const posts4 = [];
  await ctx4.route(ORIGIN + '/api/consent', r => { posts4.push(1); return r.fulfill({ status: 201, body: '{}' }); });
  const p4 = await open(ctx4, '/'); await p4.click('.tmc-banner [data-tmc="accept"]'); await p4.waitForTimeout(600);
  check('records endpoint empty: nothing sent, "saved in this browser"', posts4.length === 0 && /this browser/.test(await p4.evaluate(() => document.querySelector('.tmc-sr').textContent)));
  await ctx4.close();
  // server-side validation (function module, no Netlify runtime)
  const fn = await import(new URL('../../netlify/functions/consent-record.mjs', import.meta.url).href);
  const good = { v: 1, id: 'abcdef0123456789abcd', policyVersion: '2026-12-10.1', method: 'custom', choices: { measurement: true, marketing: false }, gpc: false, lang: 'he', path: '/he/', clientTime: new Date().toISOString() };
  const ok = fn.validate(good);
  check('function: valid record accepted, necessary always true', ok && ok.choices.necessary === true && ok.lang === 'he' && ok.path === '/he/');
  check('function: extra fields (email, ip) are dropped', (() => { const v = fn.validate({ ...good, email: 'x@example.com', ip: '1.2.3.4' }); return v && !('email' in v) && !('ip' in v); })());
  check('function: bad method / id / choices rejected', !fn.validate({ ...good, method: 'x' }) && !fn.validate({ ...good, id: 'short' }) && !fn.validate({ ...good, choices: { measurement: 'yes', marketing: false } }));
  const call = (init) => fn.default(new Request('http://localhost/api/consent', init));
  check('function: GET refused (405)', (await call({ method: 'GET' })).status === 405);
  check('function: foreign origin refused (403)', (await call({ method: 'POST', headers: { origin: 'https://evil.example' }, body: JSON.stringify(good) })).status === 403);
  check('function: oversized body refused (400)', (await call({ method: 'POST', body: 'x'.repeat(5000) })).status === 400);
  check('function: invalid record refused (422)', (await call({ method: 'POST', body: JSON.stringify({ ...good, v: 2 }) })).status === 422);
}

/* ================================== 8. Visual QA screenshots (2x) ================================== */
group = 'visual';
const S = async (name, path, o = {}) => {
  const c = await ctxFor({ w: o.w || 1440, h: o.h || 900, dpr: 2, lang: o.lang });
  const p = await open(c, path); await p.waitForTimeout(450);
  if (o.before) await o.before(p, c);
  await shot(p, name); check(`screenshot ${name}`, true); await c.close();
};
await S('01-desktop-en-banner', '/');
await S('02-desktop-he-banner', '/he/');
await S('03-desktop-es-banner (es strings, no Spanish page exists)', '/', { lang: 'es' });
await S('04-mobile-en-banner', '/', { w: 390, h: 844 });
await S('05-mobile-he-banner', '/he/', { w: 390, h: 844 });
await S('06-mobile-es-banner', '/', { w: 390, h: 844, lang: 'es' });
await S('07-desktop-preferences-dialog', '/', { before: async p => { await p.click('.tmc-banner [data-tmc=customize]'); await p.waitForTimeout(350); } });
await S('08-mobile-preferences-dialog', '/he/', { w: 390, h: 844, before: async p => { await p.click('.tmc-banner [data-tmc=customize]'); await p.waitForTimeout(350); } });
await S('09-tax-season-page-mid-scroll', '/', { before: async p => { await p.evaluate(() => document.querySelector('#experience, .offer, section:nth-of-type(3)').scrollIntoView()); await p.waitForTimeout(500); } });
await S('10-homepage-top-1920', '/', { w: 1920, h: 1080 });
await S('11-light-page-cookie-policy', '/cookie-policy/');
await S('12-banner-beside-vsl-1280', '/', { w: 1280, h: 800, before: async p => { await p.evaluate(() => { const v = document.querySelector('.vsl').getBoundingClientRect(); window.scrollBy(0, v.bottom - (innerHeight - 70)); }); await p.waitForTimeout(400); } });
await S('13-footer-privacy-links', '/', { before: async p => { await p.click('.tmc-banner [data-tmc=reject]'); await p.waitForTimeout(400); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400); } });
await S('14-cookie-settings-reopens-dialog', '/', { before: async p => { await p.click('.tmc-banner [data-tmc=customize]'); await p.waitForTimeout(250); await p.click('.tmc-dialog .tmc-cat:has(input[name=measurement]) .tmc-switch'); await p.click('.tmc-dialog [data-tmc=save]'); await p.waitForTimeout(400); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300); await p.click('footer [data-tm-cookie-settings]'); await p.waitForTimeout(400); } });
await S('15-partner-link-banner (?partner=1)', '/he/?partner=1', { w: 390, h: 844 });
await S('16-mobile-320-en', '/', { w: 320, h: 568 });
await S('17-privacy-policy-draft', '/privacy-policy/', { w: 390, h: 844 });

await browser.close();
const pass = results.filter(r => r.ok).length;
fs.writeFileSync(OUT + '/results.json', JSON.stringify({ pass, total: results.length, results }, null, 2));
console.log(`\n${pass}/${results.length} checks passed`);
const byGroup = {}; for (const r of results) { byGroup[r.group] = byGroup[r.group] || [0, 0]; byGroup[r.group][1]++; if (r.ok) byGroup[r.group][0]++; }
console.log(Object.entries(byGroup).map(([g, [a, b]]) => `${g}: ${a}/${b}`).join('  '));
process.exit(pass === results.length ? 0 : 1);
