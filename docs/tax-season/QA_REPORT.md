# Tax season campaign page: QA report (2026-12-10, V2 + sample report showcase)

Local Chrome (Playwright, /usr/bin/google-chrome) against `python3 -m http.server` serving `site/`.

| Check | Result |
|---|---|
| `docs/tax-season/qa/run.mjs`, Hebrew + English x (390x844, 375x667, 768x1024, 1280x720, 1440x900), plus 1024x520, no-JS, sample-file and promoNow checks (`KIT_DIR` set) | 624/624 passed |
| `docs/tax-onboarding/qa/run.mjs` Light | 1858/1858 passed |
| `docs/tax-onboarding/qa/run.mjs` Dark | 1858/1858 passed |
| ESLint (website rules: no-undef, no-unused-vars, eqeqeq, strict) on the page scripts + shared config | clean |
| Onboarding files | not changed by the report work |
| html-validate (recommended) on both pages | clean |
| Build / typecheck | none exist for these static pages (no build step, no TypeScript) |

Covered per language and size: lang/dir, no horizontal overflow, hero CTA fully in the first screen, fonts loaded,
kit logo, owner wording of hero sub-copy, microcopy, signature and closing headlines, section order (hero, problem
with 3 pains, experience, enrollment, FAQ, closing), identical CTA wording and target incl. `lang` (4 CTAs), EN/HE
switch, messaging hierarchy (January 31 is the largest text in the enrollment section; 16.67% is <=16px body text,
never in the announcement bar or hero), 44px targets, no prices/package names/forms/nav/extra links/proof modules,
FAQ (6 rows, last about January 31, keyboard open/close), Tab order, phone sticky CTA (hidden at hero, shown after
it, hidden when another CTA or the signature visual is on screen).

Report showcase, per language and size: 5 chapters and exactly 6 actual report images (2 covers + 4 pages) as WebP with
560w/1050w srcset, lazy, fixed 1050x1359 aspect ratio, descriptive alt text; "Illustrative sample · fictional data"
on every caption and beside the links; two "view sample report" links opening the real PDF in a new tab (Hebrew marked
as English) and two labelled download links (>=44px). Desktop (1280x720, 1440x900): pinned; chapters 1 > 5 scrolling
down and 5 > 1 up; progress matches; active sheet (>=330px wide) and chapter text fully on screen; covers stay in place,
the portfolio cover comes forward for the portfolio chapter; off-screen pages hidden from assistive technology, chapter
texts kept; released with no gap; runway <= 2 screens; no tabs/buttons; images never upscaled. Phones and 768x1024:
tabs in normal flow (nothing sticky), correct ARIA roles, tab tap shows its page at a readable width, arrow keys follow
the reading direction (reversed in Hebrew), Home/End, focus follows selection, no overflow. Reduced motion: tabs, no
pinning. 1024x520: tabs. No JavaScript: all chapters shown, PDF links present. Files: both PDFs served as PDF and
byte-identical to the kit; only the 6 needed pages shipped (WebP only); full-size renders byte-identical to the kit.

States: Jan 31 23:59:59 ET active; Feb 1 00:00 ET and March 2027 expired (no CTA, no discount copy, closed + review
messages in hero and closing, 6 FAQ rows with the January 31 row replaced). Native video with a synthetic file and the
missing-file error state; reduced motion; onboarding hand-off (Jan 31 promo line, regular prices from Feb 1, co-brand
arrives). promoNow guard: ignored on taxmasterglobal.com/.co/.net and www., honoured on localhost and Netlify previews,
every promoNow read in the page and onboarding sits behind `reviewClock`.

Page length (px, scrollHeight):

| | 1440x900 | 1280x720 | 768x1024 | 390x844 | 375x667 |
|---|---|---|---|---|---|
| EN before (V1) | 5252 | 5071 | 5672 | 6221 | 6141 |
| EN after (V2) | 5652 | 4954 | 6117 | 4787 (-23%) | 4270 (-30%) |
| HE before (V1) | 5016 | 4836 | 5565 | 5906 | 5880 |
| HE after (V2) | 5592 | 4894 | 6091 | 4689 (-21%) | 4207 (-28%) |

On desktop and tablet the extra length is the scroll runway of the pinned section (the four stages swap in place),
not extra content.

Known gap (reported, not counted as a failure): the onboarding is English only, so a Hebrew visitor lands in English.
Not tested: real VSL files (not supplied), real devices/Safari, screen readers, live Netlify deploy, real payment.
