# QA report

## 2026-12-07 Softer Light spotlight (owner approved)

- Light only: question and packages backgrounds use the softer, more cream spotlight from the phase 1-2 proposal. Dark unchanged.
- Light run.mjs 1818/1818, 375x667 454/454; audit.mjs Light 231 screens, 0 failures.

## 2026-12-07 Audit correction pass, phases 3-6 (both themes)

- Fixes: Dark field borders 3.35:1+ next to the spotlight; Q7 footer counter slides clear of Masty; carousel neighbours at 95% scale (Dark 80% opacity, Light opaque) so their text keeps 4.5:1; phone theme switch on the footer row; header Back arrow no longer squeezed at 375-420px; fit engine no longer accepts sub-pixel overflow; short-phone headings 26px minimum; Tax Picture with a long summary fits 375/390x667; 16px contact inputs on phones/tablets; desktop CTA bottoms aligned (Plus keeps a raised top cap); Complex blueprint drawing; Complex consultation keeps its inclusions on short phones.
- Results: run.mjs 1818/1818 per theme, 454/454 per theme at 375x667; audit.mjs 231 screens per theme with 0 failures; masty-audit.mjs 132 per theme clean. Details: `qa/AUDIT_2026-12-07_PHASE3-6_REPORT.md`.
- Not tested: WebKit/Safari, real devices, screen readers.

## 2026-12-07 Light Mode (theme only) + review toggle

- Dark Mode stays the default and is unchanged: below the header, Dark screenshots match main pixel for pixel (only differences are Masty bubble fade timing). The only visible Dark additions are the review controls: a "Light mode" pill in the header (icon only 761-1199 px, hidden on phones and on co-brand tablets where the header has no room) and "Dark / Light" chips in the Welcome "Review mode" row.
- Light Mode is a colour layer scoped to `html[data-tm-theme="light"]`: no markup, spacing, sizes, type, icons, Masty art, copy, flow or logic changes. It is generated from the Dark stylesheet by `qa/tools/gen-light.py` (every colour-painting rule copied with its colours translated to the brand light palette: Soft Cream #F7F5FF, White, Royal Violet #6B4DFF, Lavender #E3DCFF, Ink #191725, Muted #59536F, Border #DCD7EB, Hover #5736E8) plus a short hand-tuned block (LIGHT THEME REFINEMENTS). Re-run the generator after any Dark colour change.
- Theme choice: `?theme=light|dark` link, the toggles, kept in sessionStorage for the browser session. Switching mid-flow keeps the question, path and answers.
- Light-only adjustments for readability (colour only): white answer/package/summary cards and fields; header logo uses the brand kit's primary lockup (ink + violet); welcome illustration captions re-inked and far silhouettes softened to lavender (shapes unchanged); question subtitle #4D4864 and small violet labels #5736E8 for 4.5:1 on the lavender spotlight; white text kept on the violet "Common choice" button; Apple Pay keeps white-with-outline and Google Pay keeps its black button so the official artwork reads.
- QA: `QA_THEME=light node qa/run.mjs ...` runs every journey in Light. Both themes pass, including the no-vertical-scroll check on every screen; new JT checks cover the toggle, session persistence, the ?theme link, logo swap and that switching keeps answers.

## 2026-12-06 Checkout layout refinement (owner brief)

- Removed the "Change package" button on the selected card (desktop and phone); the footer and header Back buttons return to the packages.
- Checkout shows only the selected package card and the order summary/payment panel: the packages headline above them is hidden at every size. The composition is centred vertically between the header and the footer, and both desktop panels are exactly the same height.
- Short phones (fit6, e.g. 375x667) keep every inclusion in a compact two-column list under "Plus  $1,395 / year" instead of collapsing the card.
- QA 1710/1710 (new checks: no Change package, headline hidden, 6 inclusions visible, desktop panels equal height and vertically centred, footer Back returns to packages).

## 2026-12-06 New pricing (owner pricing sheet)

- Packages renamed and repriced: Essential $895 / year, Plus $1,395 / year (Common choice, carousel starts on it), Portfolio $2,195 / year, Complex "Custom pricing". Six inclusions each for the three packages; Complex bullets: Multiple entities, Larger portfolios, Higher transaction volume, Custom scope. Desktop Complex eyebrow "ADVANCED NEEDS?". Package descriptions dropped (not in the sheet).
- Add-on prices behind the scenes: additional personal return $250, ITIN application $250. Property, transaction and entity add-ons removed. Checkout still shows no add-ons.
- "(1040-NR)" never breaks across lines; Complex title drops to 16 px when the fit engine tightens (fit2) so it stays smaller than the other titles.
- No vertical scroll at 1920x1080, 1440x900, 1288x690, 1280x720, 1024x768, 768x1024, 430x932, 390x844, 390x667, 375x667. QA 1697/1697.

## 2026-12-06 Checkout simplified (owner mockup)

- Removed the "Make it yours." heading (kept as a visually hidden heading for screen readers and focus) and the Additional services list. Add-on prices stay in the code but are no longer offered on checkout.
- 761 px and wider: large package card (name, price, inclusions, Change package) on the left, order summary + express checkout on the right, equal height, centred. Phones: full package card above the order summary; on short phones the card tightens step by step (fit5) and only collapses to a single row at fit6.
- QA 1701/1701 (add-on maths replaced by: no heading, no add-ons, side-by-side/stacked layout, totals follow the package).

## 2026-12-06 Complex de-emphasis (owner refinement)

- Desktop: Complex is a narrow, quiet consultation side panel: 14% of the package row at 1280 px and wider (15.6% at 1024, min 150 px track), smaller title, softer lavender text, outline "Talk to our team" CTA (44 px, one line), faint lavender blueprint grid behind the text (pseudo-element, z-index -1, no pointer capture). Quiet styling is skipped if logic ever marks Complex as the recommendation.
- Phones/tablets: Complex stays the 4th carousel card with the same layout; adds the same soft blueprint texture; "Contact us" 22 px muted instead of 28 px.
- QA 1705/1705 (new checks: share 12-16%, quieter title/CTA, texture present and non-interactive). No-scroll holds at all sizes.

## 6 December 2026 (afternoon, 2): package selection redesign (carousel + desktop 3 + Complex consultation)

**Result: 1,700 of 1,700 checks passed.** New journey JP runs at 375×667, 390×667, 390×844, 430×932, 768×1024, 1024×768, 1440×900 and 1920×1080.
- Phones and tablets (≤900 px): packages in a horizontal scroll-snap carousel, one card in focus (~82% of the width: 320 px at 390, 308 px at 375), 12 px gaps, neighbours peeking ~6% each side at 45% opacity, no 3D/rotation. Dots (4), Previous/Next arrows (44 px, disabled at the ends, no looping), "Swipe to explore", ArrowLeft/Right/Home/End, tap a neighbour to bring it into focus. Viewing never selects: only the package button commits, then the existing same-page checkout. Every card shows number, label, name, description, price, all inclusions and the button (the old phone rule that showed only 2 inclusions no longer applies to the carousel). Starts on the existing "Common choice" (Basic) or on the package picked before when coming back from checkout.
- Desktop (>900 px): Starter, Basic, Medium in equal columns; Common-choice card lifted 14 px; Complex as a separate consultation area (~19% of the row) behind a 1 px divider: "SOMETHING MORE ADVANCED?", "Complex structures.", description, inclusions, Talk to our team (same action), no price shown.
- No recommendation rules exist in the app, so nothing is labelled personally recommended; the existing Common-choice treatment stays. The app is English-only (no Spanish/Hebrew/RTL to test).
- Summary grammar: "1 LLC" (was "1 LLCs"). Prices, inclusions, add-ons, checkout, payment preview and confirmation unchanged; every screen still fits without scrolling at all tested sizes.

## 6 December 2026 (afternoon): feedback round 1 (Q6, Q7, contact CTA)

**Result: 1,556 of 1,556 checks passed** (1440×900, 768×1024, 390×844, 390×667, reduced motion; 1280×720, 1440×900 and 1470×723 for Masty), plus a no-scroll measurement on every screen at 375×667, 1366×768 and 1280×720. Source of truth: owner's ZIP `Tax_Master_Onboarding_SVGs_Approved_Flow_No_Followup` (manifest copied to `qa/answer-icons-manifest.json`, 28 icons).
- Q6 "What happened in your real estate business this year?" / "Choose all that apply.": six icon cards (adds "I took a loan / mortgage" `loan` and "Nothing happened in my business this year" `none` as a card with its own icon), two columns on desktop (max 700 px so Masty keeps his large corner size), one column on phones. Multi-select with Continue; "Nothing happened" clears the others and any other choice clears it; Continue works with "Nothing happened" alone; Back keeps the selection.
- Q7 "Do you have an SSN or ITIN?" / "Just let us know.": Yes (`yes`, new combined icon, final-art check pending), No (`no`), I'm not sure (`unsure`); auto-advance; no follow-up question and no number entry. Former SSN-only / ITIN-only icons removed. No pricing or add-on rule used the tax-ID answer (only the tax picture and Masty's line), so package logic is unchanged.
- Tax picture: unchanged screen; rows now show the new labels (e.g. "I sold a property · I took a loan / mortgage", "Yes, I have an SSN or ITIN").
- Contact: CTA reads "Explore my options" with the same arrow, centered below the form at content width (48 px tall) on desktop and phone; same validation and destination.

## 6 December 2026 (evening, 2): Apple Pay + Google Pay express checkout (placement preview)

**Result: 1,519 of 1,519 checks passed** (after the logo update below). The checkout payment section now shows "Express checkout" with Apple Pay and Google Pay buttons side by side (same 44 px height, 8 px corners; white Apple Pay button on the dark card as Apple recommends, black Google Pay button), an "or pay with card" divider, then the existing card fields and Finish preview button. Demo only: no wallet SDK or payment API is loaded; tapping a wallet button only says it is not connected (no fake success, total and page unchanged). Logos (owner asked): Apple Pay logo paths taken unchanged from Apple's official Apple Pay Mark (Apple_Pay_Mark_RGB_041619.svg, same file as the owner's upload) with the border removed, in black on the white button; Google Pay uses Google's own dark-button mark (gstatic instantbuy dark_gpay.svg, white "Pay" + colour G). Files in site/tax-onboarding/assets/wallets/; a live integration must use the provider-rendered buttons (e.g. Stripe Express Checkout Element), with separate approval. The decorative "Credit or debit card / VISA / MC" box was replaced by the divider, as in the owner's mock. Every screen still fits without scrolling at all 8 sizes. Zero-line height check now tolerates sub-pixel rounding (43.99 px).

## 6 December 2026 (evening): every screen fits without scrolling

**Result: 1,483 of 1,483 checks passed.** Owner asked for no scrolling on phone or desktop. A small fit engine measures each screen after it renders (and on resize, font load, Masty images and add-on changes) and, only when the page is taller than the window, steps through cumulative tightening levels (`body.fit1`…`fit6`): spacing first, then headline and row sizes, then optional lines (generic intro sentences, the duplicate "Compare packages" link, card art caption). On packages the price-top is hidden during checkout (the "Make it yours" heading stays); on phones checkout shows the package as a one-line bar, the four add-ons as a 2×2 grid and the total + payment demo below. Wording, prices, package inclusions, add-ons and Masty art are unchanged. New check on every screen in every journey: page height ≤ window height. Measured 0 px of scroll on every screen at 1470×723, 1440×900, 1366×768, 1280×720, 768×1024, 390×844, 390×667 and 375×667. Also fixed: "Based on your answers" was cut off on phones.

## 6 December 2026 (later): "Just one last thing" contact screen + Masty corner fix

**Result: 1,414 of 1,414 checks passed.** Flow is now: questions → Vortex → tax picture → "Just one last thing" (first name, last name, email, phone on one screen) → packages (Masty greets by first name) → same-page checkout → confirmation. Masty now keeps the bottom-right corner at large size on every question at 1470×723, 1440×900 and 1280×720 (new J8): when there is no room for the speech bubble beside him, it moves above his head instead of Masty dropping into the header. Also fixed: his collision check now sees the new answer icons and tick boxes, and the screen-reader announcement is set when he falls back on packages.


## 6 December 2026: approved 7-question flow, 27 SVG answer icons, value-first order

**Result: 1,359 of 1,359 automated checks passed** (headless Chromium via Playwright, over HTTP from `site/`, at 1440×900, 768×1024, 390×844 and 390×667, plus reduced motion). Script `qa/run.mjs` (rewritten for the new flow), results `qa/results.json`, transcript `qa/transcript.json`, icon mapping source `qa/answer-icons-manifest.json` (copy of the approved kit's manifest).

Flow: Welcome → Q1 approach → (activity selection, only for "I do a bit of everything") → Q2 properties → Q3 LLCs → Q4 deals (only with flipping or wholesaling) → Q5 partners → Q6 this year (multi) → Q7 SSN/ITIN → Vortex clip (unchanged) → Your tax picture → Packages → First/last name → Email/phone → Checkout or consultation → Confirmation. Questions counted: 6 (rentals only), 7 (flips or wholesale), up to 8 (mix with the activity selection).

| Journey | Key checks |
|---|---|
| J1 rentals → Basic | Start goes straight to Q1, no fields before the questions; rentals skip deals; multi-select does not auto-advance; tax picture lists the real answers and makes no guarantees; prices $250/$783/$1,783/Contact us; choosing a package asks for name, then email/phone (Masty greets by first name), then checkout; $783 → $861; confirmation with name; answers saved with stable ids |
| J2 flips, zeros, complex | Deals shown; zero lines save numeric 0 for properties, LLCs and deals; Back keeps the zero choice; "Nothing happened" clears other selections and a regular activity clears it; Back walks every step back to Q1 and the welcome screen with selections kept; complex → consultation after contact, quote shows 0 / 0 |
| J3 a bit of everything | Activity selection appears; Continue disabled until a choice; rentals + wholesale adds deals; Back keeps both; dropping wholesale removes deals and clears the stale answer |
| J4 content & icons | Each of the 7 titles, supporting texts, answers and zero lines match the spec exactly; each of the 27 icons is the manifest's file for that answer, loads, renders square at 40–56 px inside its row, is decorative (alt="") while the answer text is the button name; icon / text / indicator order; rows ≥44 px; no number badges, arrow glyphs or emoji; removed questions and their copy are gone |
| J5 packages & add-ons | Medium + add-ons $3,005 → $2,755; a second package choice goes straight to the same-page checkout and keeps add-ons ($1,755); Back: checkout → packages → tax picture; email/phone → name (values kept) → packages |
| J6 keyboard, reduced motion | Rows and zero line reachable by Tab with a visible focus ring; Space/Enter select and advance; reduced motion keeps auto-advance with no row transitions and no clip |
| J7 Masty, co-brand | Intro once on Q1; approach and partner reactions; never more than one Masty; Masty covers no control, answer or tax-picture row on any screen; partner placeholder; buttons ≥44 px |
| JV Vortex | Approved clip plays (and Esc skips) after Q7, tax picture underneath, packages reachable after |

Also fixed: a pre-existing script error (`mq is not defined`) whenever a form field got focus while Masty was showing.

---

## Earlier runs

Run: 4 December 2026, headless Google Chrome via Playwright 1.63, against the local `index.html` (file URL). Script: `qa/run.mjs`. Raw results: `qa/results.json`; answer transcript: `qa/transcript.json`; screenshots: `qa/screens/`.

**Result: 591 of 591 automated checks passed** (6 December 2026, after the UI SFX "Minimal" sound pack and the separate Music switch). The sound flow was also re-checked over HTTP from `site/` at 1440, 390 and 360: every interaction plays its cue (forward, error, select, back, step chime, purchase, Masty pop), music starts and stops with its own switch, no console errors, only same-origin requests. Earlier: 571 of 571 on 5 December after Masty preloading and the first sounds.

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
| J11 | Option 03 left/right | Every reaction on the mapped side and pose; Masty measured by his real outline (four bands taken from the art's transparency), not his image box; Masty in his own corner; bubble toward the centre with the tail pointing at him; figure no wider than a third of the screen; covers no control, answer, title, progress bar or Back; no horizontal overflow; no double Masty and no flicker while switching (sampled every frame); sides alternate; Back works while Masty is visible and he leaves; no console errors; reduced motion has no running animations | 183 |
| J12 | Bottom-left Back | Back button on questions, at least 44 px, on the left; does the same as the header Back and keeps the answer; Masty uses the right corner only and covers nothing; no console errors | per viewport |
| J13 | Sound | Sound switch in header, at least 44 px; silent before the first interaction; audio unlocks after the first click and music stays off by default; all 12 Minimal cues decoded; Start plays the forward cue; Music switch beside Sound, at least 44 px, starts and stops the loop and sets aria-pressed; Sound switch mutes effects and is remembered after reload; no requests, no console errors, no overflow | per viewport |
| J10 | Responsive + co-brand | Partner placeholder and label; no overflow; all buttons ≥44 px on name and pricing screens; logo ≥110 px | 28 |

Every time Masty was on screen the test also checked that he covered no button, field, answer, title, price, fine print or checkout area.

## Option 03 (5 December): where Masty appeared in one rental run

| Viewport | Corner (size, part sunk below the edge) | Fallback |
|---|---|---|
| 1440×900 | every reaction, 259–432 px wide (18–30% of width), mostly fully raised (0–18% sunk; the greeting peek 45%) | pricing: small figure by the heading (the corner would touch the cards) |
| 768×1024 | every reaction, 192–253 px wide, fully visible | pricing: small figure by the heading |
| 390×844 | every reaction, 110–179 px wide (up to 46%), 0–18% sunk | pricing: none (the cards fill the screen) |
| 390×667 | none fit | every line shows in the question header row instead; pricing none |

Option 03 screenshots: `option-03-screenshots/` in the project folder (03R and 03L at 1440 and 390).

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
- On phones, the wide poses (open-arms, reassuring, celebrate) are scaled to the same height as the upright ones, so left-side Masty no longer sits lower than right-side Masty; the bubble sits a little lower beside him.
- Masty's figure lets clicks through, so he may now overlap the empty lower part of an answer card (never its number, title or description). His bubble stays off cards. On a 1262×665 laptop window he now rises about 60 px higher than before. On the 2-line "What happened this year?" screen there is little room, so he stays smaller there.
- On a phone, the Hide/Show Masty control in the question header is a round dot button (its label is read by screen readers but not printed). Worth a look on a real device.
- At your request (5 December) Masty may now cover the small hint lines ("Select an answer to continue automatically", "Just your name for now…", the footer note). Answers, buttons, fields, titles, prices, progress and Back stay protected.
- Safari, Firefox and real iOS/Android devices (only Chrome was run). The `:has()` rule for missing art needs Safari 15.4+ / Firefox 121+.
- Screen readers were not run; checks cover roles, labels, aria-pressed, aria-invalid and the live region in the DOM.
- The package morph animation was checked by eye; the tests verify the end state, not the motion frames.
- Mobile on-screen keyboard behaviour (Masty hides when a field is focused on phones; not tested on a device).
- Final approval of Masty's chest embroidery (see `ASSET_INVENTORY.md`).

## 2026-12-06 Violet Spotlight + Editorial Pop + subtle glow (review branch, not on main)

- Option 02 spotlight background, Option B two-level headlines (main phrase + emphasized phrase taken from the existing accent span, wording unchanged), Option C static glow (two soft drop-shadows, reduced on mobile).
- Fixes: Masty bubble no longer covers the multi-select Continue once it appears; tablet question pane can no longer be scrolled sideways by focus (overflow clip); long header caption hidden on phones so it does not collide with the logo; "U.S. TAX & ACCOUNTING" tag hidden under 900px.
- QA: 714/714 Playwright checks at 1440x900, 768x1024, 390x844, 390x667 (+ reduced motion and keyboard journeys). Answer transcript identical to main (300 answers, same branching, prices $250/$783/$1,783/Contact us, add-ons $78/$228/$588/$250).
- Not tested: Safari, Firefox, real iOS/Android keyboards, screen readers. The theme-lab, 3-way typography comparison and Option B/C screenshots were not available; values follow the written brief.
