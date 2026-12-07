# Tax Master onboarding: audit correction pass, phases 1–2

Branch `claude/project-thread-yzq7gp`, based on `main` d37f5fa (the audited revision; no newer approved work on main).
Scope: phase 1 (shared contrast and accessibility defects) and phase 2 (Light Mode regressions) of the 2026-12-07 audit brief.
Phases 3–6 (fit engine typography, package alignment and blueprint, full documentation pass, owner proposals) are not in this pass.

## How it was measured

`docs/tax-onboarding/qa/audit.mjs` (new) opens 18 screens in each theme at 11 viewports
(375×667, 390×667, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1366×768, 1380×620, 1440×900, 1920×1080), waits for fonts and
animations, and records from the rendered page:

- Text contrast from pixels: the screen is captured twice, once with all text made transparent, and every text colour (every stop
  for gradient text) is compared with every background pixel under the text. The weakest pair is reported, so transparent layers
  and the spotlight are measured as composited, not as written.
- Field boundaries: the border pixel against the field surface and against the page just outside it.
- Carousel dots: the inactive dot's centre pixel against the backdrop.
- Every visible, enabled focusable control's rectangle (44 × 44 target), invisible focusable controls (opacity 0), fit level,
  scroll height vs viewport, horizontal overflow, heading sizes, checkmark border geometry, visible no-payment statement.

Before = main d37f5fa, After = this branch. Raw JSON for both is in the screenshot pack (`measurements/`).

## Changes

| # | Issue | Screen | Viewports | Theme | Original selector / function | Before (measured) | After (measured) | Criterion | Result |
|---|---|---|---|---|---|---|---|---|---|
| 1 | D01 field boundary | Contact | all | Dark | `.field input, .field select` border `rgba(196,180,255,.28)` | 1.87:1 vs field, 1.08:1 vs page (worst) | 5.09:1 vs field, 2.95:1 vs page (worst, one spot on the brightest spotlight; ≥3.0 elsewhere) | ≥ 3:1 | Pass vs field; vs page 2.95 at one sample |
| 2 | D01 states | Contact | all | Dark | hover / `[aria-invalid]` / `:-webkit-autofill` | invalid `#B74B58` 1.8–3.4:1; autofill used Chrome's pale blue | hover `#B6A7EC`, invalid `#E0687A` (≥2.8 vs page, ≥4.4 vs field), autofill keeps the dark surface | ≥ 3:1 | Pass (invalid: colour plus the error text) |
| 3 | L03 field boundary | Contact | all | Light | refinement `border-color:#CFC8E0` | 1.62:1 vs field, 1.0:1 vs page | 6.04:1 vs field, 3.5:1 vs page | ≥ 3:1 | Pass |
| 4 | L03 error text | Contact errors | all | Light | generated `.field-error{color:#59536F}` (red became grey) | grey, read like a hint | `#9E2236`, 5.2–5.7:1 | ≥ 4.5:1, reads as an error | Pass |
| 5 | D02 inactive dot | Packages carousel | ≤ 900px | Dark | `#app .pc-dot:before` `rgba(227,220,255,.32)` | 2.46–2.50:1 | 4.20–4.24:1 | ≥ 3:1 | Pass |
| 6 | L05 inactive dot | Packages carousel | ≤ 900px | Light | generated `rgba(28,21,46,.32)` | 2.02:1 | 4.02–4.12:1 (`#77718D`, active `#6B4DFF`) | ≥ 3:1 | Pass |
| 7 | Dot target size | Packages carousel | ≤ 900px | both | `#app .pc-dot{width:24px}` | 24 × 44 | 44 × 44 (visible dot unchanged) | 44 × 44 | Pass |
| 8 | L02 checkmark | Q1b, Q6 | all | Light | generated `...answer-check:after{border:solid #FFF}` reset the widths | 3px on all four sides (white diamond) | 0 / 2.5 / 2.5 / 0 (2px at 1× density) | top/left 0, right/bottom 2.5px | Pass |
| 9 | L06 generator | n/a | n/a | Light | `gen-light.py` copied `border`/`outline` shorthands | shorthand reset widths in Light | shorthands become `*-color` only; `::selection` left to the hand layer; regeneration is deterministic (3 runs byte-identical) | no regression on regenerate | Pass |
| 10 | L04 selection | all | all | Light | generated `::selection{background:#261845;color:#191725}` | 1.09:1 | Lavender `#E3DCFF` + Ink, 13.4:1 | ≥ 4.5:1 | Pass |
| 11 | L01 headline emphasis | All headlines | all | Light | `--em-grad` `#5736E8 → #6B4DFF → #7F62FF` | 2.30:1 (light end on the strongest spotlight) | 3.39:1 (`#4A2AD4 → #5736E8 → #5F40EE`) | ≥ 3:1 (large text) | Pass. Spotlight unchanged (softer spotlight is a separate proposal) |
| 12 | Light small text | Packages, Complex, Completion, Welcome | several | Light | `.price-top p`, `.checkout-heading p`, `.done-content p`, step labels, welcome caption | 4.09–4.44:1 | ≥ 4.5:1 (`#4D4864`, `#4B2BD0`) | ≥ 4.5:1 | Pass |
| 13 | D03 Dark headline | All headlines | all | Dark | `--em-grad` ending `#A68DFF` | weakest stop 3.19:1 rendered | unchanged (kept, per brief) | ≥ 3:1 large | Pass, no change |
| 14 | Wallet buttons | Checkout | phones, short desktop | both | `body.fit3/fit6 #app .wallet-btn` 40 / 38px | 38–40px tall | 44px | ≥ 44 | Pass |
| 15 | Finish preview | Checkout | 375/390 × 667 | both | `body.fit6 #app .demo-submit{min-height:42px}` | 42px | 44px | ≥ 44 | Pass |
| 16 | Contact fields | Contact | short desktop (1380×620) | both | `body.fit4 #app #contactForm .field input{height:40px}` | 40px | 44px | ≥ 44 | Pass, still no scroll |
| 17 | Package buttons | Packages | 1380×620 | both | fit3/fit4 `.plan-button` 40 / 36px | 40px | 44px | ≥ 44 | Pass |
| 18 | Logo link, header Back | Header | all / 375, 768 | both | `.brand` (no min height), `.top-back` | 29.6–36.7px tall; Back 38.6px wide | 44px tall; Back ≥ 44px wide | ≥ 44 | Pass |
| 19 | No-payment statement | Checkout | phones (fit 4–6) | both | `body.fit4 #app .demo-disclaimer{display:none}` + footer note hidden | no explicit no-payment line on 9 checkout views per theme | "Demo only: no payment will be collected. Payment methods are not connected." visible on every viewport | ≥ 1 visible | Pass (copy of that line updated) |
| 20 | Short desktop checkout | Checkout | 1380×620 | both | fit engine at fit6 | page scrolled 9px | 0px: the single summary item line (repeats the card beside it) is dropped at fit6 on desktop only; package, price, total, demo-only and no-payment stay | no scroll, essentials visible | Pass |
| 21 | Masty header message | Q1 intro | 375×667 (any phone where he falls back to the header) | both | `.mi-text{-webkit-line-clamp:2;overflow:hidden}` | message cut ("…I'll keep this…") | full message, 3 lines at 375 | full text | Pass |
| 22 | Invisible control | Q1 while Masty is in the header | phones | both | `.question-head.has-masty>.masty-toggle--head{opacity:0}` | focusable and clickable while invisible | `visibility:hidden` while he is there (not focusable); a visible 44px Dismiss (×) on his message; preference storage untouched | no invisible focusable controls | Pass |
| 23 | Vortex keyboard | Before the tax picture | all | both | `playVortex()` | page behind stayed focusable | page behind is `inert`, Tab/Shift+Tab stay on Skip, Escape works, safety timeout and error path unchanged, focus returns to the tax picture heading | trap + return | Pass |
| 24 | Completion copy | Completion | all | both | `renderDone()` | "…package and additional services are reflected…" | "Your selected tax package is reflected in the summary below." | exact text | Pass |
| 25 | Theme switch on phones | every screen after Welcome | ≤ 760px, co-brand ≤ 900px | both | `@media(max-width:760px){.theme-toggle{display:none}}` | no switch after Welcome | the same header button, parked bottom-centre as a 44px icon button | switch on every stage, state kept | Pass |
| 26 | Heading focus box | every question | all | both | programmatic focus on `h1[tabindex=-1]` | a large notched outline around the headline for keyboard users | no outline on headings that are only focused for screen readers; controls keep theirs | focus visible on controls only | Pass |

Files changed: `site/tax-onboarding/index.html`, `docs/tax-onboarding/qa/tools/gen-light.py`, `docs/tax-onboarding/qa/run.mjs`, new `docs/tax-onboarding/qa/audit.mjs`, this report.

## Test results

- `run.mjs` (existing suite + new checks: vortex inert/Tab, theme switch on every size, checkmark geometry, selection contrast, 44px checkout and contact targets, no-payment line per standard package, completion copy, inline Masty text and Dismiss, no invisible focusable controls):
  Dark 1818/1818, Light 1818/1818 (1440, 768, 390×844, 390×667); 375×667 Dark 454/454, Light 454/454.
- `audit.mjs` across 11 viewports × 18 screens × 2 themes: 0 controls under 44px (was 279 instances), 0 screens with vertical scroll (was 3 per theme at 1380×620), 0 checkout views without a no-payment line (was 9 per theme).
- No build step exists; nothing was built or type-checked.

## Remaining limitations (not hidden)

- Q7 footer counter "02 / 04" sits under Masty's figure on most sizes (measured 1.01:1 there). It repeats the header progress; moving Masty is an owner decision.
- Phone carousel peek cards are at the approved 45% opacity, so their text measures 2.0–2.8:1 (Light) and 2.5–4.0:1 (Dark). They are previews; the focused card is full strength.
- Dark field border against the brightest part of the spotlight: 2.95:1 at one sampled spot (≥3:1 everywhere else; 5.1:1 against the field).
- Heading sizes on compact phones are unchanged: Q6 and Contact still reach 21px and Packages 22px at 375×667 (phase 3, fit engine).
- Plus CTA lift, Complex blueprint artwork, ITIN mobile treatment and the README/parity docs are later phases.
- Contrast numbers are measurements of rendered pixels in Chrome; they are evidence, not a claim of full WCAG compliance.
