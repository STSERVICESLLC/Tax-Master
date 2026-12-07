# Audit correction pass, phases 3-6 (7 December 2026)

Branch `claude/project-thread-yzq7gp`, on top of phase 1-2 commit `f383259` (main is still `d37f5fa`; nothing merged or deployed).
Every "pass" below is a measured value from `qa/audit.mjs`, `qa/masty-audit.mjs` or `qa/run.mjs` in Chromium (Google Chrome, headless) at the stated viewport. Viewports are emulated window sizes, not real devices. WebKit/Safari was **not** tested: no WebKit build is installed in this environment.

## Corrections

| # | Issue (from the owner's list) | Change | Measured result |
|---|---|---|---|
| 1 | Dark contact field boundary 2.95:1 next to the spotlight (1380x620) | Field border `#9988D2` -> `#A493DA`; invalid border `#E0687A` -> `#EC7A8C`. Light unchanged (already 3.5:1+) | Worst sample now 3.35:1 vs the spotlight (Light worst 3.07:1) and 5.9:1 vs the field surface; invalid state 3.4:1 / 5.8:1. No border sample under 3:1 at any of the 11 viewports, both themes |
| 2 | Q7 footer counter "02 / 04" under Masty (1.01:1) | `footClear()` now tries "just left of Masty", then "just left of each footer control" (between Back and the phone theme switch); fades only if no slot is free. Question, artwork, bubble and footer structure unchanged | Counter readable and clear of Masty at all 11 viewports (375x667: x 119-157, between Back and the theme switch). Fade fallback not triggered at any tested size |
| 3 | Carousel peek cards at 45% opacity (text about 2.6:1) | Dark: neighbours 80% opacity + 95% scale. Light: neighbours stay opaque (any opacity drops the white-on-violet button below 4.5:1) + 95% scale, no shadow. Centred card unchanged | All peek-card text 4.5:1+ (small) / 3:1+ (large) in both themes at 375-768 px |
| 4 | Peek: keyboard and pointer | Already correct, verified: Tab onto a neighbour centres it (focusin), tapping a neighbour centres it without selecting; only the centred card's button selects | run.mjs JP checks pass (see results) |
| 5 | Phone theme switch integration | Same 44px button, now placed on the footer row's centre line (`placeTheme()`, re-measured after the screen's entrance animation). Header/footer unchanged. Choice still kept in sessionStorage | Switch top = footer Back top on every phone screen tested (375x667, 390x844, 430x932: 27/27 screens), no overlap with Back, counter, Hide Masty or Masty |
| 6 | Header on 375-420 px phones (found during this pass) | The header step caption ("06 / 06") collided with the logo and squeezed the Back arrow to 5px. Caption hidden at 420px and below (progress is still in the question head and the progress bar); arrow no longer shrinks | Back arrow 17px wide (was 5px; 0px on main), logo no longer overlapped |
| 7 | Fit engine over-shrinking | Fit test now uses the shell's fractional height (`> 0.5px`) instead of rounded `offsetHeight > 1px`; it was accepting a 0.75px overflow at 1380x620 | 1380x620 packages with a full answer summary: 621 -> 620px (no scroll). Contact/Q6 at 375x667 settle at the lowest fit level that fits |
| 8 | Short-phone headings 21/21/22px (Q6, Contact, Packages) | Phone fit levels keep the question heading at 26px minimum (fit2 28-34px, fit3 26-30px, fit4+ 26px) and the packages heading at 26px | 375x667 and 390x667: Q6 26px, Contact 26px, Packages 26px (one line), Tax Picture 26px; Q1-Q5, Q7 32-37px. No vertical scroll |
| 9 | Tax Picture on short phones with a long summary (found during this pass; also on main) | With mix + all "this year" answers the summary overflowed by 12px on main (18-28px with larger headings) and the list touched the heading. At fit6 on phones: row padding 2 -> 1px, row gap 4 -> 3px, list margin 8px under the heading, CTA 50 -> 44px | 375x667 and 390x667: 667px, no scroll, every row, CTA, Back and fine print visible |
| 10 | 16px contact inputs on mobile | Phones and tablets (<= 900px): contact inputs and country select at 16px (stops iOS zoom on focus) | 16px at all fit levels <= 900px |
| 11 | Plus CTA 14px higher than Essential/Portfolio | Plus card no longer moved up; it keeps a 15px raised top cap (border + violet inner line) so it still reads elevated. Equal widths, Common choice label kept, no recommendation logic | Essential/Plus/Portfolio CTA bottoms identical (0px difference) at 1024, 1280, 1366, 1380, 1440 and 1920 wide, both themes |
| 12 | Complex blueprint | Plain grid replaced by a faint ownership-structure drawing (entity boxes, dashed ownership lines, house outlines) over a fainter grid, anchored to the bottom, faded at the top; ~9% (Dark) / ~24% of a 50% stroke (Light). Compact sidebar unchanged, no interaction | Text contrast in the Complex panel unchanged (measured from pixels with the texture present) |
| 13 | Audit instrumentation | `audit.mjs`: inclusions counted from the package definitions in the page source (Essential 6, Plus 6, Portfolio 6, Complex 4) and checked visible on each centred carousel card (4 positions) and on desktop; synthetic full answer summary on picture/contact/packages/checkout. New `masty-audit.mjs`: real click-through of the four Masty moments in visible / hidden / reduced-motion modes | See results |

## Approval-only proposals (not implemented)

1. **ITIN note on mobile/tablet**: the owner's exact text as a compact card under the Q7 heading (13px, regular weight, no bold price, no new screen, no charge), Masty still shown before answering, three answer rows. Measured: fits with no scroll at 375x667 (heading 26px), 390x844, 430x932, 768x1024 in both themes; Masty does not cover it. Screens: `proposals/side-itin-*.png`.
2. **Masty control only where Masty can appear**: hide "Hide Masty" on packages and checkout, where Masty never appears. Screens: `proposals/side-mt-*.png`.
3. **Light softer spotlight** (from phase 1-2, still pending).
4. **Q7 at 1280x720**: Masty's figure touches the right edge of the answer rows by 2px (no text or control covered). Options: accept, or let Masty shrink 10% at that size.

## Remaining limitations

- WebKit/Safari, real iOS/Android devices, screen readers and zoom were not tested. Automation cannot prove full WCAG compliance.
- Contrast is measured from rendered pixels at 1x/2x in Chromium; anti-aliasing and other renderers can differ slightly.
- The carousel's 8-10px eyebrow labels pass contrast but are below a comfortable reading size (owner decision; unchanged).
- Answers are still not kept across a page reload (unchanged behaviour).

## Test results

All runs on the final code, Chromium, 7 December 2026:

| Run | Result |
|---|---|
| `run.mjs` Dark (journeys at 8 viewports) | 1818 / 1818 |
| `run.mjs` Light | 1818 / 1818 |
| `run.mjs` Dark, 375x667 | 454 / 454 |
| `run.mjs` Light, 375x667 | 454 / 454 |
| `audit.mjs` Dark, 11 viewports x 21 screens = 231 | 0 contrast failures, 0 targets under 44px, 0 vertical/horizontal overflow, 0 invisible focusable controls, inclusions complete on all 37 centred-card checks (carousel positions 1-4 + desktop + Complex consultation) |
| `audit.mjs` Light, 231 screens | same: 0 / 0 / 0 / 0, 37 / 37 |
| `masty-audit.mjs` Dark, 11 viewports x 3 modes x 4 moments = 132 | every moment shown in visible and reduced-motion mode, hidden in hidden mode, full message readable, covers no text or control, no overflow, no errors |
| `masty-audit.mjs` Light, 132 | same |
| Desktop CTA bottoms (Essential / Plus / Portfolio) | 0px difference at 1024, 1280, 1366, 1380, 1440, 1920, both themes |
| Smallest question/packages heading at 375x667 and 390x667 | 26px |

Changed tests: `run.mjs` JP "Common-choice card lifted 12-16px" now measures the raised top cap and requires all three CTA bottoms within 2px; "neighbours dimmed 40-55%" now requires 95% scale with Dark 75-85% / Light opaque. `audit.mjs` stage list fixed (stray quotes) and `QA_STAGES` filter added.
