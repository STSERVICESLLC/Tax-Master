# Source parity matrix

> **Outdated in parts (7 December 2026).** This matrix records how the 4-6 December build matched the V11 / Option A sources. Since then the owner changed: the question flow (now 7-8 questions: approach, [mix], properties, LLCs, [deals], partners, this year, SSN/ITIN, then Tax Picture and contact at the end; name, history, ownership, books and returns questions were removed), packages and prices (Essential $895 / Plus $1,395 / Portfolio $2,195 / Complex custom), add-ons (none offered; $250 extra return and $250 ITIN are reference values only), checkout (no heading, no add-ons, no Change package), and Masty (four moments only: Q1 intro, Q7, Tax Picture, completion). The tables marked **Outdated** below are history; the current behaviour is described in `README.md` (Current state) and checked by `qa/run.mjs`.

Sources compared: `FULL_FLOW_V11_BEHAVIOR_REFERENCE.html` and `APPROVED_OPTION_A_SOURCE_READ_ONLY.html` (behavior authority), and `Tax_Master_Tax_Flow_Dark_Frictionless_Review.html` (design start). "Kept" means the same text, values and logic as the source.

## Questions and options (**Outdated**)

| # | Step | Options (value) | Skip / none | Result |
|---|---|---|---|---|
| 1 | Name: first + last on one screen | text | none | Kept |
| 2 | Contact: email + country code (11 codes, +1 default) + phone on one screen | text | none | Kept |
| 3 | Filed U.S. taxes before? | yes, no | none | Kept |
| 4 | Kind of investing | rentals, flips, wholesale, mix | none | Kept |
| 5 | Mix of activities (only if "mix"), multi-select + Continue | rentals, flips, wholesale | none | Kept |
| 6 | Properties owned | 1–2 Starting Out, 3–5 Own the Block, 6–9 Own the Street, 10+ I'm the Mayor | "No properties yet" → none | Kept |
| 7 | Deals closed (only for flips/wholesale, or mix including them) | 1–2, 3–5, 6–9, 10+ | "No completed deals this year" → none | Kept |
| 8 | LLCs | 1–2, 3–5, 6–9, 10+ | "I don't have an LLC yet" → none | Kept, separate from properties |
| 9 | LLC ownership (only if LLCs ≠ none) | solo, partners, company, mixed | "I'm not sure yet" → unsure | Kept |
| 10 | This tax year, multi-select + Continue | income, buy, sold, expenses | "No business activity this year" → none | Kept; "none" and real activities are mutually exclusive |
| 11 | Books and records | ready, mostly, help, notstarted | none | Kept |
| 12 | Tax ID type (no number entered) | ssn, itin, neither, unsure | none | Kept |
| 13 | People needing personal returns | 1, 2, 3+, unsure | none | Kept |

Path function is the dark reference's, which matches V11: name, contact, history, activity, [mix], properties, [deals], llcs, [ownership], year, books, taxId, returns, then packages.

## Behaviour

| Area | Source behaviour | This preview | Status |
|---|---|---|---|
| Single-select | One tap advances | Advances after 140 ms (80 ms with reduced motion) | Kept, within the 80–180 ms brief |
| Multi-select | Continue + skip | Continue disabled until a real choice; skip stores "none" | Kept |
| Validation | V11: Required / Enter at least 2 characters / Enter a valid email / Enter a valid phone number (7+ digits) | Same messages and rules (dark reference had reworded them; restored to V11) | Kept |
| Back | Restores values | Header Back, Esc, and "Compare packages" restore answers, contact fields, plan and add-ons | Kept |
| Stale answers | Not handled in the dark reference | When an upstream change removes mix, deals or ownership from the path, that answer is cleared | Added (brief §3) |
| Progress | Thin line | Thin line plus "NN / NN" computed from the active path, so it changes honestly when branches change | Kept |
| Personalization | V11 name greeting, guide lines, pricing summary | Name in contact intro, Masty greeting and reactions, V11 pricing summary line, name on confirmation | Kept, except V11's per-question guide sentence (below) |
| Co-brand | Option A Standard/Partner toggle, "YOUR FIRM / Partner logo · Demo" | Same placeholder beside the Tax Master lockup; toggle on the welcome screen or `?partner=1` | Kept |

## Packages, add-ons, checkout (**Outdated**)

| Item | Source | Preview | Status |
|---|---|---|---|
| Starter | $250, 1 personal return, 1040-NR | Same | Kept |
| Basic | $783, 1 entity + 1 personal return, up to 2 properties, bookkeeping ~50 transactions | Same | Kept |
| Medium | $1,783, up to 2 entity + 2 personal returns, up to 4 properties | Same | Kept |
| Complex | Contact us, consultation | Quote rows (package, properties, LLCs, "Custom quote"); no dollar total anywhere | Kept |
| Add-ons | Property $78, personal return $228, entity $588, ITIN $250; qty 0–99 | Same, 44 px steppers, itemized receipt, quantities persist across package changes (Option A) | Kept |
| Package → checkout | Option A: same card stays, alternatives fade as ghosts (270 ms), card moves (460 ms), checkout opens in the same grid | Ported: ghosts 270 ms and card FLIP 460 ms (desktop over 1020 px), checkout fades in; reverse on Compare packages. Reduced motion jumps without animation | Kept (the dark reference used a generic view transition) |
| Payment | Demo only | Illustrative card picture, "Finish preview", no inputs, no network | Kept |
| Confirmation | Package + demo total, or custom quote | Same, with celebrate pose | Kept |

## Masty triggers (Option 03: large corner Masty, left or right) (**Outdated**)

**5 December update:** a Back button now sits at the bottom left of every question and of the packages screen (same action as the header Back, which stays). Because a bottom-left Masty would cover it, Masty now uses the **bottom-right corner for every moment**. The left/right map below is kept in the code; `?sides=both` turns the left side back on for review.

| Moment | Side | Pose | Rule |
|---|---|---|---|
| After Start, with the name question | left | open-arms | Intro, once per run, about 6.5 s |
| After a valid name, on contact | right | greeting-peek | "Hey {first}! Nice meeting you!" |
| After history | right | thumbs-up | V11 copy, shown on the next screen, about 4 s |
| After activity | left | thinking | V11 copy |
| After properties | right | ok | V11 copy |
| After LLCs | left | reassuring | V11 copy |
| After ownership | right | checklist | V11 ownership copy |
| After records | left | wave (ready / almost) or reassuring | V11 copy |
| After tax ID (neither / unsure only) | right | ok | V11 copy |
| After mix, deals, year, returns, and SSN/ITIN | none | none | Deliberately quiet |
| Before packages (pricing) | left | lightbulb | Corner when it fits, otherwise a small figure by the heading (desktop/tablet), decided before the page paints |
| After checkout (confirmation) | right | celebrate | Corner when it fits, otherwise above the title, decided before the page paints |

Sides are fixed per step, so they alternate the same way on every run. Component: `mastyReact({side, pose, message, visible, variant})` with variant intro, greeting or reaction. Size: tries about 30% of the width on desktop, 33% on tablet and 46% on phones first, and picks the layout that shows the most of him: a slightly smaller, fully raised Masty is preferred to a big one sunk below the edge. He is measured by his real outline, so his empty image corners can sit over content. He may cover small hint lines and the empty lower part of an answer card (his figure lets clicks through), never card text, buttons, fields, titles, prices, progress or Back. His bubble tries several heights beside him and a narrower width before he shrinks. Entrance: diagonal rise from his corner with a slight overshoot (460 ms, intro 560 ms); bubble scales and fades in (240 ms); exit back toward the same corner (280 ms). Reduced motion: no movement. No dimming, no scroll lock, no Continue; the page under him stays clickable.

Safety rules: the dock is measured before it appears; if it would touch any button, field, answer, title, price or checkout, it shrinks, and if it still touches, it stays hidden and the line goes to the screen-reader live region only. It also hides on scroll collisions, on mobile typing, on Esc, and on the × button. Hover or focus pauses the timer. "Hide Masty" / "Show Masty" sits in every question footer (on phones, as a round button in the question header, so it is never under a bottom-corner Masty) and in the pricing footer and lasts for the browser session.

## Intentional differences
1. V11's extra "guide" sentence above each question is not shown; the dark reference design dropped it for one-sentence screens, and Masty's reactions carry the personal tone. Easy to restore if wanted.
2. V11 paused with a tap-to-continue Masty card after every answer; the brief forbids that, so reactions are non-blocking and only on some answers.
3. The Escape key dismisses an open Masty bubble first, then goes back (the dark reference only went back).

## Masty image loading (5 December)

Each pose is served as one WebP sized for the screen (384, 768 or 1024 px wide, chosen from Masty's drawn width times pixel density), with the PNG as a fallback. On the welcome screen the intro pose loads first at high priority; after every step the poses for the next three questions (and the packages / confirmation poses near the end) are fetched in idle time and decoded in memory. Masty only appears once his image is decoded (waits at most 0.9 s). Simulated slow 4G (1.6 Mbps, 150 ms): before, his image was still loading when he appeared 8 of 9 times (0.6–1.4 s late); after, 9 of 9 were ready. Phone download for a full run: 961 KB before, 306 KB after.

## Sound (6 December): UI SFX "Minimal" pack + optional music

Chosen by the owner from a side-by-side listening page (9 UI SFX packs, 11 interactions, following the owner's sound brief).

| Event | Sound (UI SFX minimal/) | Level |
|---|---|---|
| Hover (mouse only, not on touch screens; at most every 90 ms) | hover | 0.55 |
| Any other button | press | 0.85 |
| Answer, package or mode chosen | select | 1.0 |
| Start, Continue, Skip, a valid form | forward | 0.9 |
| Back (header Back, bottom Back, Compare/Change package) | back | 0.9 |
| Show/Hide Masty, Sound and Music switches | toggle-on / toggle-off | 0.85 |
| Last question answered (questions complete) | progress-step | 1.0 |
| Form with errors | error | 0.9 |
| Request custom quote | complete | 1.0 |
| Confirm payment (preview) | purchase | 1.0 |
| Masty appears | reaction | 0.8 |

Sounds never stack: follow-on cues (step chime, Masty's pop) wait for the sound before them, and Masty's pop is skipped rather than layered when something else is still playing. An answer that auto-advances plays only its select sound.

Source: UI SFX v0.4.0 by Yuki Capital (github.com/romainsimon/uisfx). Audio CC0 1.0, code MIT. Only the twelve MP3 files are used, unchanged and embedded in `index.html` (about 44 KB, base64); each was checked to be a plain MP3 stream with no tags beyond the encoder name. Nothing from the package was installed or run; the player is our own.

Music: "Soft house" (112 bpm), an original loop played live with Web Audio, no audio file. Off by default. A separate "Music on / Music off" switch sits beside "Sound on / Sound off" in the header (icons only on phones, both 44 px); each choice is remembered on this device. Music plays at the owner's chosen 22% level through a gentle compressor and fades in and out. `?sound=off` and `?music=off` force them off. Audio pauses when the tab is hidden. Nothing plays before the first click or key press (browser autoplay rules).

Phone header: to fit both switches beside the logo, the step caption is hidden at 420 px and narrower (7 December: at 375-420 px it collided with the logo and squeezed the Back arrow; the question head already shows "QUESTION NN / NN") and shown on question pages at 421-430 px.

Earlier (5 December): Kenney CC0 sounds from soundcn (hover-tick, select-001, back-002), replaced by the above at the owner's request. soundcn's 110 Blizzard / World of Warcraft sounds (all rights reserved) were never used.
