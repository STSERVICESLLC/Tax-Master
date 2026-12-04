# QA report

Run: 4 December 2026, headless Google Chrome via Playwright 1.63, against the local `index.html` (file URL). Script: `qa/run.mjs`. Raw results: `qa/results.json`; answer transcript: `qa/transcript.json`; screenshots: `qa/screens/`.

**Result: 384 of 384 automated checks passed** (re-run after the 4 December feedback fixes) across four viewports: 1440×900, 768×1024, 390×844 and 390×667 (short mobile). Zero console errors and zero network requests in every journey.

Re-run over HTTP from the repo's `site/` folder (`/tax-onboarding/`, as Netlify serves it): 388 of 388 passed (before the feedback fixes), with only same-origin asset requests; the website's "Start" links open the onboarding. (The test now allows same-origin requests and waits for the pricing entrance animation before measuring button heights.)

## Journeys (each run at all four viewports)

| # | Journey | Key checks | Checks |
|---|---|---|---|
| J1 | Rental, 1–2 properties, 1–2 LLCs, 1 return → Basic + 1 property | Rental path skips mix/deals; prices exactly $250/$783/$1,783/Contact us; personalized pricing line; same-page checkout with only the chosen card; $783 → $861; itemized receipt; confirmation $861 with name; celebrate pose; no overflow on every screen | 82 |
| J2 | Rental, 6–9 properties, 3–5 LLCs, partners → Medium + 2 property, 1 personal, 1 entity, 1 ITIN | Total $3,005 (1,783+156+228+588+250), 5 receipt lines, minus recomputes to $2,755, minus disabled at 0, steppers ≥44 px | 24 |
| J3 | Flips, then wholesale | Deals question appears, mix does not; "No properties yet" → deals; no LLC skips ownership; Back restores the earlier choice | 24 |
| J4 | Combination | Continue disabled with nothing chosen; rentals + wholesale routes to deals; Back keeps both choices; dropping wholesale removes deals and clears the stale deals answer | 24 |
| J5 | No properties, no LLC, no activity, no tax ID | Answers stored as honest "none" values; ownership never asked; no input on the tax ID screen and no SSN/ITIN field anywhere; reassuring reaction | 24 |
| J6 | Complex | "Custom quote", no dollar figure in the quote; Compare packages returns to all four; quote confirmation | 16 |
| J7 | Validation and keyboard | Blank → "Required" ×2 with aria-invalid and focus on the first error; "Enter at least 2 characters"; Enter submits; name trimmed and used in greeting; email/phone messages; answers reachable by Tab; Space selects and advances; visible focus ring; Back restores email and country code | 48 |
| J8 | Change upstream answers | No LLC clears ownership; rentals → flips adds deals and keeps the property answer; Basic + 2 property = $939; switching to Medium keeps add-ons = $1,939; header Back from checkout and pricing | 44 |
| J9 | Masty | Intro once with open-arms; name fields usable underneath (no modal); greeting with the first name, announced to screen readers; answering while Masty shows is not blocked; mix/deals/ownership/year/returns get no reaction; checklist pose on pricing (desktop/tablet only); at most one Masty on screen; Hide persists across reload; Show turns it back; Esc dismisses without navigating; auto-dismiss; blocked image files hide cleanly with the text still shown; reduced motion shows Masty with no movement and auto-advance still works | 74 |
| J10 | Responsive + co-brand | Partner placeholder and label; no overflow; all buttons ≥44 px on name and pricing screens; logo ≥110 px | 28 |

Every time Masty was on screen the test also checked that he covered no button, field, answer, title, price, fine print or checkout area.

## Feedback fixes (4 December, evening)
- Removed the diagonal arrows from all answer cards and skip buttons; selected cards still show a tick.
- The multi-select Continue stays hidden (space kept) until a real option is chosen.
- When the bottom dock would cover anything, Masty now moves into the question header row (reserved height, no shift) instead of hiding, so he shows at every tested size, including short windows and the Claude preview pane.
- The top-left logo links to the landing page (/).

The check count changed from 388 to 384 because some Masty checks only run for the bottom dock.

## Where Masty actually appeared before the fixes (one rental run)

| Viewport | Shown | Held back (would have covered something) |
|---|---|---|
| 1440×900 | intro, greeting, history, properties, LLCs, records, tax ID | activity (fine print) |
| 768×1024 | all eight moments | none |
| 390×844 | intro, greeting, history, LLCs, records, tax ID | activity, properties (fine print) |
| 390×667 | none | all; short phones have no free space, so the lines go to the screen-reader live region only |

## Screenshots
`qa/screens/{1440,768,390,390-short}-NN-*.png` for welcome, name with intro, contact with greeting, a typical question, a 4-choice screen with a reaction, pricing, opened checkout, Complex quote, completion and partner welcome. The 390 shots are at 2× pixel density.

## Not verified
- Safari, Firefox and real iOS/Android devices (only Chrome was run). The `:has()` rule for missing art needs Safari 15.4+ / Firefox 121+.
- Screen readers were not run; checks cover roles, labels, aria-pressed, aria-invalid and the live region in the DOM.
- The package morph animation was checked by eye; the tests verify the end state, not the motion frames.
- Mobile on-screen keyboard behaviour (Masty hides when a field is focused on phones; not tested on a device).
- Final approval of Masty's chest embroidery (see `ASSET_INVENTORY.md`).
