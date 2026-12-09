# Tax season campaign page: QA report (2026-12-09, enrollment-first + bilingual revision)

Local Chrome (Playwright, /usr/bin/google-chrome) against `python3 -m http.server` serving `site/`.

| Check | Result |
|---|---|
| `docs/tax-season/qa/run.mjs`, Hebrew + English x (390x844, 375x667, 768x1024, 1280x720, 1440x900) | 435/435 passed |
| `docs/tax-onboarding/qa/run.mjs` Light (after the shared config change) | 1858/1858 passed |
| ESLint (website rules: no-undef, no-unused-vars, eqeqeq, strict) on the 3 page scripts + shared config | clean |
| html-validate (recommended) on both pages | clean |
| Build / typecheck | none exist for these static pages (no build step, no TypeScript) |

Covered per language and size: lang/dir, no horizontal overflow, hero CTA fully in the first screen, fonts loaded
(Noto Sans Hebrew / Geist), kit logo, identical CTA wording and target incl. `lang`, EN/HE switch (current marked,
target, keeps partner=1, opens the other page with attribution intact), messaging hierarchy (January 31 is the largest
text in the urgency section; the 16.67% is <=16px body text, never in the announcement bar or hero), announcement and
urgency headline copy, 44px targets, no prices/package names/forms/nav/extra links/proof modules, FAQ keyboard
open/close (9 rows), Tab order (skip, language, CTA), phone sticky CTA, deadline boundary (Jan 31 23:59:59 ET active,
Feb 1 00:00 ET expired: no CTA, no discount copy, closed + selective messages, 5 FAQ rows), native video with a
synthetic file (controls, playsinline, preload metadata, no autoplay, poster, captions) and missing-file error state,
reduced motion, onboarding hand-off (Jan 31 promo line, regular prices from Feb 1, co-brand arrives).

Known gap (reported, not counted as a failure): the onboarding is English only, so a Hebrew visitor lands in English.
Not tested: real VSL files (not supplied), real devices/Safari, screen readers, live Netlify deploy, real payment.
