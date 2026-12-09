# Tax season campaign page: QA report (2026-12-09)

Local Chrome (Playwright, /usr/bin/google-chrome) against `python3 -m http.server` serving `site/`.

| Suite | Result |
|---|---|
| `docs/tax-season/qa/run.mjs` (390x844, 375x667, 768x1024, 1280x720, 1440x900) | 195/195 passed |
| `docs/tax-onboarding/qa/run.mjs` QA_THEME=light (after moving Early Bird to the shared config) | 1858/1858 passed |
| `docs/tax-onboarding/qa/run.mjs` QA_THEME=dark | 1858/1858 passed |

Covered: RTL/lang, no horizontal overflow, hero CTA fully inside the first screen at every size (also with a real
16:9 video), Hebrew font loaded, kit logo, identical CTA wording and target, 44px targets, no prices/package names/
forms/nav/external links/proof modules, announcement and offer copy, FAQ keyboard open/close, Tab order, phone
sticky CTA logic, partner=1 pass-through and unknown-parameter dropping, deadline boundary (Jan 31 23:59:59 ET active,
Feb 1 00:00 ET expired), expired page (no CTA, no promo, closed message), native video (controls, playsinline,
preload metadata, no autoplay, poster, captions) with a synthetic test file, missing-video error state, reduced
motion, and the onboarding hand-off (promo line "January 31, 2027", discounted prices before / regular prices from
Feb 1 00:00 ET, still discounted on Jan 20, co-brand arrives).

Not tested: real VSL file (not supplied), real devices/Safari, screen readers, live Netlify deploy, real payment
(the onboarding has none). The homepage (`site/index.html`, `website/`) is unchanged.
