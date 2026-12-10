# Tax Master · tracking and privacy-zone matrix

Status 2026-12-10, branch `feat/tax-master-privacy-infrastructure`. Zone policy outranks the visitor's cookie choice:
"Accept all" only ever applies in Zone A.

| Route | Zone | Permitted integrations | Restricted integrations | Necessary functionality | How it is enforced | Open dependencies / review |
|---|---|---|---|---|---|---|
| `/` (EN main page, tax season campaign) | A · public marketing | After consent only: GA4 (Analytics), Meta Pixel (Marketing). **None installed today.** | Session replay, enhanced conversions, any vendor not in `vendors.ts` | `tm-consent` record; first-party VSL `<video>` (no gate needed) | Allowlist in `privacy.config.js` + c15t script loader | GA4 / Meta IDs not provided; VSL hosting (Mux plan) to be reviewed: Mux Data telemetry must be disabled or gated |
| `/he/` (HE main page) | A | Same as `/` | Same as `/` | Same as `/` | Same | Same |
| `/?partner=1`, `/he/?partner=1` (partner links) | A | Same as `/`; the `partner` value is **never** sent to a vendor (`page_location` is stripped of the query string) | Sending partner ids to ad networks | Forwarding `partner=1` to onboarding (first-party) | `cleanPageLocation()` in `vendors.ts` | No separate co-branded landing page exists; co-branding happens in the onboarding |
| `/privacy-policy/`, `/cookie-policy/` (drafts) | A | Same as `/` | Same as `/` | Cookie Settings button | Allowlist | Legal text not approved (see implementation doc) |
| `/tax-onboarding/` (questions, contact details, tax picture, package selection, checkout, completion) | B + C (one document today) | **Nothing third-party.** | All analytics, advertising, session replay, tag managers, third-party iframes, third-party forms | Interface preferences (`tm-theme`, `tmSound`, `tmMastyHidden`), Apple Pay / Google Pay demo buttons (no SDK loaded) | (1) privacy script not loaded; (2) restricted-prefix rule in `zones.ts` if it ever is; (3) **CSP header** in `netlify.toml`: `script-src/connect-src/img-src/frame-src` limited to `'self'`; (4) full-document navigation from Zone A | Real payment provider (e.g. Stripe) must be added to the CSP host by host after review; CRM hand-off does not exist yet and must not use ad pixels |
| `/tax-onboarding/?stage=checkout…` | C | Nothing third-party today | Marketing trackers, conversion pixels on payment confirmation | Payment provider SDK when one exists | CSP as above | Purchase / enrollment conversion measurement needs a separate data-flow review (see implementation doc §16) |
| `/tax-season/*`, `/en/*`, `/tax-master-onboarding.html` | redirects (301) | n/a | n/a | n/a | `netlify.toml` | none |
| Any route not listed (future pages) | restricted (fail closed) | Nothing optional until added to `marketingRoutes` | Everything optional | Consent record only | `resolveZone()` default | Add a route deliberately when it is a public marketing page |
| Customer portal, documents, bookkeeping, tax returns (Zone D) | D · private | Essential authentication and security only | All marketing, analytics with identifiers, session replay | n/a | **Not in this repository.** Reserved prefixes `/portal`, `/account`, `/app`, `/client`, `/documents` resolve to `private` | When built: separate origin or app, no marketing scripts in its layout, its own CSP, sanitized error logging. Nothing was changed outside this repo |

## Data that must never reach an advertising or analytics vendor
Names, email addresses, phone numbers, SSN / ITIN / EIN, passport or ID data, tax return information, property addresses,
number of properties, ownership structures, LLC or partner details, income, expenses, P&L, balance sheets, banking data,
filing status, onboarding answers, package recommendations or purchases, uploaded documents, portal data, in any form
(URL, page title, data layer, event properties, hashed identifiers, enhanced conversions, server-side conversion APIs,
error reports, referrers).

Technical guards in place: no vendor in Zones B/C/D (CSP + zone rule), query strings stripped from `page_location`,
`page_referrer` blanked, Meta `autoConfig` off and no advanced matching, `track()` accepts only the allowlisted
`cta_click`, `vsl_start`, `vsl_complete` events with enumerated values, `Referrer-Policy: strict-origin-when-cross-origin`.
