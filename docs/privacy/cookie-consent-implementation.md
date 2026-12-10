# Tax Master · cookie consent and privacy infrastructure

Branch `feat/tax-master-privacy-infrastructure` (not on `main`, not deployed). Prepared 2026-12-10.
Route-by-route rules: [privacy-zone-matrix.md](privacy-zone-matrix.md).

## 1. What exists today (repository audit)

| Area | Finding |
|---|---|
| Stack | Static HTML/CSS/JS served by Netlify from `site/` with no build step. **No Next.js, React, TypeScript, Tailwind or shadcn.** |
| Pages | `/` (EN main page = tax season campaign with VSL placeholder), `/he/` (Hebrew, RTL), `/tax-onboarding/` (one-document onboarding: 7 questions, contact details, tax picture, packages incl. Complex Structures builder, demo checkout with Apple Pay / Google Pay buttons, completion; co-brand via `?partner=1`). |
| Languages | English and Hebrew. **No Spanish page exists.** Spanish consent copy is ready and is used automatically on any page with `<html lang="es">`. The onboarding is English only. |
| Themes | Onboarding Light (default) / Dark via `tm-theme`; main page has its own fixed light/dark sections. Untouched. |
| Tracking | **None.** No GA4, GTM, Google Ads, Meta Pixel / CAPI, Clarity, Hotjar, PostHog, TikTok, LinkedIn, session replay, error monitoring, chat, scheduling, affiliate scripts, third-party iframes or external scripts. The whole site makes zero third-party requests. |
| Video | VSL is a native first-party `<video>` driven by `site/assets/campaign/campaign.config.js`; no video added yet. Another thread plans Mux. |
| Storage | Main page: none. Onboarding: `tm-theme` (local + session), `tmSound` (local), `tmMastyHidden` (session), removes legacy `tmMusic`. All set only by the visitor's own toggle. Answers stay in page memory. |
| Backend, payments, CRM | None. The onboarding is UI only (no network calls, no payment processing, nothing sent). Partner attribution = the first-party `partner=1` parameter forwarded to the onboarding. No UTM handling. |
| Legal | No privacy policy, cookie policy or terms anywhere. No verified legal entity, address or privacy contact in the repo. |
| Headers | `netlify.toml`: site-wide `noindex`, caching, redirects. No CSP or Referrer-Policy before this work. |
| LLC Master c15t | No LLC Master implementation is available in this environment; nothing was reused or connected. |

## 2. Technology choice

**c15t `@c15t/core` 3.3.0 (latest stable, Apache-2.0), headless runtime (`createConsentRuntime`).** The Next.js/shadcn
registry component (`npx shadcn add …next-consent-manager.json`) does not fit: the site has no Next.js, React or shadcn,
and introducing them would be an unrelated framework change. c15t's own setup table maps "your own UI, no framework" to
the headless runtime. The engine (policy resolution, persistence, script loader, GPC, cross-tab sync, revocation reload,
iframe blocker) is c15t's; only the UI and Tax Master policy/zone code are ours.

Because Netlify has no build step, the TypeScript source in `privacy/src/` is bundled once into
`site/assets/privacy/tm-privacy.js` (committed), the same pattern as `website/`. No CDN, no runtime dependency.
Size: 282 KB minified, ~95 KB gzip, loaded with `defer` (never render-blocking). That is the c15t engine; a lighter
build is possible later by moving to c15t's split ESM chunks.

## 3. Files

Added
```
privacy/                         source (TypeScript strict) + build + QA
  src/main.ts                    entry: config validation, zone, one c15t runtime, Cookie Settings triggers, window.TMPrivacy
  src/zones.ts                   PrivacyZonePolicy: route -> zone, restricted prefixes win, unknown = restricted
  src/policy.ts                  c15t policy pack: global opt-in, 180 days, GPC denies marketing, copyRevision = policyVersion
  src/vendors.ts                 ConsentScriptRegistry: GA4 (Consent Mode v2 Basic) + Meta Pixel templates, event allowlist
  src/ui.ts                      CookieBanner + CookiePreferencesDialog (Royal Violet Privacy)
  src/embeds.ts                  ConsentGatedEmbed (click-to-load third-party players)
  src/strings.ts                 EN / HE / ES strings
  build.mjs, package.json, tsconfig.json
  qa/serve.mjs                   static server applying netlify.toml headers (CSP tested for real)
  qa/run.mjs                     Playwright suite
site/assets/privacy/
  tm-privacy.js                  built bundle (do not edit)
  tm-privacy.css                 banner, dialog, embed, footer-link styles
  privacy.config.js              editable: policy version, lifetime, backend, routes, legal links, vendor ids
  legal.css                      legal pages
site/privacy-policy/index.html   DRAFT (placeholders, draft banner)
site/cookie-policy/index.html    DRAFT (verified inventory, draft banner)
docs/privacy/*                   this document, zone matrix, screenshots
```
Modified: `site/index.html`, `site/he/index.html` (3 head tags + footer legal links), `netlify.toml` (CSP for the
onboarding, Referrer-Policy and nosniff site-wide). **Onboarding HTML, campaign CSS/JS, prices, discount, deadline, Masty
and every approved layout are unchanged.**

## 4. Architecture

```
privacy.config.js ──► main.ts ──► resolveZone(path) ──► zone
                         │            (allowlist; restricted prefixes win; unknown = restricted)
                         ├─► buildPolicyRules(cfg) ──► c15t local() or hosted() transport
                         ├─► buildScripts(cfg, zone) ─► [] unless zone = marketing AND id set
                         ├─► createConsentRuntime({ scripts, policyRules, storage tm-consent 180d, reloadOnConsentRevoked })
                         ├─► mountConsentUI(kernel) ── renders from kernel snapshot; only clicks call save()
                         └─► window.TMPrivacy { zone, openSettings, permissions, track }
```
One runtime, one consent state (`tm-consent` cookie + localStorage, synced across tabs). The banner, dialog, footer
"Cookie Settings" and embeds all read the same kernel.

**Privacy zones are enforced in four independent layers**: the onboarding never loads the privacy/vendor script;
if it ever did, `zones.ts` returns `onboarding` and registers no vendor; the browser CSP on `/tax-onboarding/*` blocks
any third-party script, connection, image beacon, frame or form target (verified by injecting a tracker in the test);
and every move from Zone A to the onboarding is a full document navigation (no SPA), so a runtime started on `/`
cannot survive into the onboarding. Withdrawing consent reloads the page (c15t `reloadOnConsentRevoked`), so a vendor
is removed with its document, never just hidden.

## 5. Consent policy (proposed, subject to legal review)

- Opt-in everywhere, one strict rule for every jurisdiction including unknown locations. Language never decides jurisdiction. No geolocation requested. Regional rules (EEA, UK, CH, US states, Israel) can be added on a hosted backend but may only be stricter without counsel's approval.
- Before a choice: no optional script, request, cookie or identifier. c15t creates its pseudonymous subject id only in memory until the visitor acts.
- Accept all / Reject all / Save my preferences are explicit clicks; scrolling, time or navigation never count. Rejection is stored too.
- Lifetime 180 days (`consentLifetimeDays`), cookie and choice validity both. Expired choices are asked again.
- `policyVersion` is hashed into the prompt fingerprint: bumping it asks everyone again and never reuses an earlier grant. Bump it for new vendors, new purposes or material wording changes.
- GPC (`navigator.globalPrivacyControl`): marketing is denied and cannot be switched on. c15t treats the signal as an answer, so GPC visitors see no banner; they can still allow Analytics from Cookie Settings.
- Categories: Essential (always on), Analytics = c15t `measurement`, Marketing = c15t `marketing`. No Functional category: the audit found no optional functional technology.

## 6. Consent records backend

Today: **c15t `local()` mode** (choices only in the visitor's browser, no server-side record). Fine for preview, **not
final for production** per the brief. Options, all needing owner approval before anything is created:

| Option | Effort | Cost | Records / export | Notes |
|---|---|---|---|---|
| Inth (c15t's hosted backend) | Lowest: create project, set policy, add `https://taxmasterglobal.com` as trusted origin, set `backend: { mode: 'hosted', backendURL }` | Free sign-up per c15t docs; check paid tiers at inth.com/pricing (not reachable from this environment) | Hosted records, geo-aware policies, dashboard | Needs DPA review, data region, retention setting; disable IP storage (`proof.storeIp: false` already set) |
| Self-hosted c15t backend | Medium: Node service + database (e.g. Postgres), deploy, monitor | Hosting + DB | Full control, own retention | New infrastructure and maintenance; separate from The LLC Master's database |
| Existing first-party backend | n/a | n/a | n/a | Tax Master has no backend today |

Records the hosted mode keeps: pseudonymous subject id, domain, timestamp, categories accepted/rejected, policy fingerprint
(`copyRevision` = policy version), language, matched rule, UI source. No taxpayer data is ever attached (the onboarding
never touches the consent runtime). A failed backend never enables tracking (tested): permissions stay denied and the site works.

## 7. Google Consent Mode v2 and Meta

No Google or Meta tags exist, so nothing was migrated. Templates are ready in `vendors.ts` and switch on only when an id is set
in `privacy.config.js` **and** the visitor consents **and** the page is Zone A:
- GA4, **Basic** mode: `gtag.js` is not requested before Analytics consent. Defaults set first (all four signals denied),
  then updated from the choice; `ad_storage`, `ad_user_data`, `ad_personalization` follow Marketing only. `ads_data_redaction`
  on, `url_passthrough` off, `page_location` without query string, `page_referrer` blank, Google signals and ad
  personalization only with Marketing. One `config` call per page (no duplicate page views). No Enhanced Conversions.
- Meta Pixel: Marketing only, `autoConfig` off, plain `init` (no advanced matching), one PageView.
- If GTM is ever used instead, its container must be audited for tags that bypass these rules (outside the repo).
- Allowlisted events via `TMPrivacy.track()`: `cta_click {placement}`, `vsl_start {lang}`, `vsl_complete {lang}`. **Not wired into the page**: the owner decides which to activate.
- Enrollment / purchase conversions to ad platforms: **not implemented, needs a dedicated data-flow review.** Proposal: count conversions first-party in aggregate (per campaign, no identifiers), and if ad-platform optimisation is required, send only an anonymous "lead" signal from a public thank-you page outside the onboarding, never package, price, answers or identifiers, never via CAPI with hashed customer data.

## 8. Adding a tracking vendor (developers)

1. Get owner approval and update the Cookie Policy inventory and `policyVersion` first.
2. Add a builder in `privacy/src/vendors.ts` returning c15t `Script` objects with one `category`, validate the id format, add the id to `PrivacyConfig` and `privacy.config.js`.
3. Never add the vendor's `<script>` to HTML, GTM or the onboarding. Never call it from the onboarding.
4. Add host(s) to a Zone A CSP if one is introduced. Never to the `/tax-onboarding/*` CSP.
5. Extend `EVENT_SCHEMA` only with enumerated, non-sensitive values.
6. `cd privacy && npm ci && npm run typecheck && npm run build`, then run the QA suite.

Third-party embeds (YouTube, Vimeo, Calendly…): use `<div data-tm-embed-src="https://…" data-tm-embed-category="marketing"
data-tm-embed-title="…" data-tm-embed-poster="…">`; it shows "Load video · This video is provided by a third party and
may use cookies." and loads only that embed on click, recording no consent. First-party `<video>` needs no gate. For Mux:
Mux Player sends Mux Data playback telemetry by default; either disable it (`disable-tracking`) or gate it as Analytics.

## 9. Environment and configuration

No environment variables or secrets. Everything public is in `site/assets/privacy/privacy.config.js`. Bump the `?v=` query on
the four `assets/privacy/` URLs in the HTML when shipping a change (assets are cached 7 days).

## 10. Legal and compliance review needed (not legal advice)

- **Section 7216 / 6713**: cookie consent is not, and is never presented as, consent to use or disclose tax return information. Any 7216 consent must be a separate, reviewed process. The onboarding collects answers before an engagement: counsel should confirm when information becomes tax return information and what the quote/CRM flow may do with it.
- Operating legal entity, address, privacy contact, processors, retention periods, international transfer safeguards: placeholders in the Privacy Policy draft (highlighted). Not invented.
- Terms and Conditions: no terms exist and none were drafted (pricing, refunds and service scope are commercial decisions). Cookie consent, terms acceptance and engagement letters stay separate mechanisms.
- "Your Privacy Choices" / "Do Not Sell or Share": not shown. No sale/sharing or targeted advertising happens today, and US state-law applicability (thresholds) is unconfirmed. If Meta/Google Ads are enabled, counsel should decide; GPC is already honoured.
- Banner copy says "analytics and advertising cookies" while none are installed yet. Either keep (ready for GA4/Meta) or hide the banner until a vendor is configured.
- 180-day lifetime, opt-in for US visitors, jurisdiction list (EEA, UK, CH, US, Israel): proposed product policy.
- Hebrew and Spanish consent text and the English policies need review by qualified translators/counsel. Policy pages exist in English only; the Hebrew footer links to them.
- FTC Safeguards Rule / IRS Pub 4557 written security plan: outside this task; recommended as a separate workstream.

## 11. Tests (2026-12-10, all passing)

`node privacy/qa/serve.mjs 8091 & node privacy/qa/run.mjs http://localhost:8091 OUT`. The server applies the real
`netlify.toml` headers, so the CSP is tested as Netlify sends it. Third-party hosts are intercepted locally.

| Suite | Result |
|---|---|
| Privacy layer (`privacy/qa/run.mjs`) | **201/201**: zones 20, consent 38, edge 13, vendors/Consent Mode 16, privacy-zone journey 18, i18n 4, responsive 72 (EN+HE at 320/375/390/430/768/1024/1440/1920), a11y 3, visual 17 |
| Onboarding regression (`docs/tax-onboarding/qa/run.mjs`) under the new CSP | **1858/1858** |
| Main page regression (`docs/tax-season/qa/run.mjs`) with the banner | **593/593** (content checks now exclude the consent UI and footer legal links; footer links raised to 44 px targets) |

Covered: fresh visitor (no cookie, no storage, no third-party request), Reject all, Accept all, analytics-only,
marketing-only, custom save, withdrawal (reload), persistence, EN/HE switch, expired consent (181 days, clock),
policy-version change, backend failure (hosted, unreachable: fail closed), blocked storage, two tabs, GPC, unknown
location, reduced motion, Escape/backdrop close without saving, focus trap and restore, contrast ≥ 4.5:1 for every text
node, equal button size/colour/type, 44 px targets, no horizontal overflow, RTL mirroring.
**Critical journey**: Accept all on `/` with fake GA4 + Meta ids (both load there) → CTA → onboarding questions →
synthetic contact details → package → checkout → demo payment: zero third-party requests, no `gtag`/`fbq`/`dataLayer`,
no request containing the synthetic name/email/phone, no cross-origin referrer, no CSP violation; an injected
tracker script, beacon and pixel are blocked by the browser. Cookies after the journey: `tm-consent` only.
Not testable here: a real payment (there is no payment integration), server-side conversion APIs (none exist),
GTM container (none), production Netlify headers (check after deploy).

Screenshots: `docs/privacy/screenshots/` (01–17 plus the checkout after Accept all).

## 12. Deploy and roll back

Deploy: after the owner approves, merge the branch to `main` (Netlify deploys `site/`). Before that: approve or remove the
two draft legal pages; decide `backend.mode`. Check on Netlify that `/tax-onboarding/` returns the CSP header.
Roll back: revert the merge commit, or as a quick switch remove the three `assets/privacy/` tags from `site/index.html` and
`site/he/index.html` (vendors can then never load because they only exist inside the bundle). The CSP block in
`netlify.toml` is independent and can stay.

## Known limitations
- Local mode only: no server-side consent records yet.
- On tablets and small laptops (≈ 600–1279 px wide) the floating banner can cover the left edge of the VSL control bar until the visitor chooses; ≥ 1280 px it narrows itself to stay clear. Phones use the bottom sheet, which may cover the video while open.
- The onboarding has no footer and no privacy link (left untouched by design; nothing optional runs there). A small "Privacy" link can be added if the owner wants one.
- No Spanish pages, no co-branded landing page (co-branding is inside the onboarding).

## Consent records (self-hosted on Netlify, owner decision 2026-12-10)

- After every saved choice (Accept all, Reject all, Save choices) the banner posts one record to
  `POST /api/consent` (`netlify/functions/consent-record.mjs`), with `navigator.sendBeacon` and a `fetch` keepalive fallback.
- Stored in Netlify Blobs, store `tm-consent-records`, key `records/YYYY-MM-DD/<received time>-<random>.json`,
  on Tax Master's own Netlify site only. View or export: Netlify > Project > Blobs.
- Record fields: `v, id` (c15t's random subject id), `policyVersion, method` (accept_all | reject_all | custom),
  `choices {necessary, measurement, marketing}, gpc, lang, path, clientTime, receivedAt, site`.
  No IP address, name, email, user agent or tax data. The function whitelists fields, caps the body at 2 KB and
  only accepts Tax Master origins.
- Fire-and-forget: if the endpoint is down the visitor's choice still applies. Set `records.endpoint` to `''` in
  `privacy.config.js` to stop sending records.
- Dependency: root `package.json` (`@netlify/blobs`), installed by Netlify for Functions. The site itself still has no build step.
- Retention period for records: to be confirmed (placeholder in the Cookie Policy).
