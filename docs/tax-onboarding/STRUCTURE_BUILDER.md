# Complex Structures Builder (UI-only prototype)

Added 7 December 2026 from the owner brief "Tax Master: Complex Structures Builder". Not production ready.

## What it is

When a customer picks **Complex structures.** on the package screen, the card's button now reads **Build your structure →** and opens a visual intake tool instead of the old consultation checkout. The customer maps the people, companies and assets involved and who owns what, adds notes, reviews a **Situation Report** and makes a **simulated** submission. Tax Master would then contact them about their tax requirements and custom pricing.

It is an intake tool. It gives no tax or legal advice, classifies nothing for tax purposes, shows no price and takes no payment.

Journey: Packages → Build your structure → Anything else we should know? → Your tax picture, in one place. (report) → Your structure is ready. (demo confirmation). Back at every step; Back from the builder returns to packages with the structure kept in memory.

## Files

| File | What |
|---|---|
| `site/tax-onboarding/assets/structure-builder/structure-builder.js` | The whole builder: data model, validation, layout, map, list, panels, report, payload, submission adapter. Vanilla JS, no dependencies. |
| `site/tax-onboarding/assets/structure-builder/structure-builder.css` | Scoped styles (`.sb-*`, `body[data-page="structure"]`) with Dark/Light semantic tokens; print styles; the tightened Complex CTA spacing on the package screen. |
| `site/tax-onboarding/index.html` | Small hooks only: loads the two files, Complex button label, `openStructure()`, `go('structure')`, header caption/progress, Back/Escape routing, fit engine skips this page, `?stage=structure`. |
| `docs/tax-onboarding/qa/structure-builder.mjs` | Builder QA (real clicks/keys, 7 viewports, one theme per run). |
| `docs/tax-onboarding/qa/run.mjs`, `audit.mjs` | Updated: Complex now opens the builder; audit covers six builder stages. |

The Light Mode generator (`qa/tools/gen-light.py`) does not need re-running for this feature: the builder lives in its own stylesheet with hand-set Light tokens.

## Data model (in memory only)

```
StructureDraft { schemaVersion: 1, nodes[], ownershipConnections[], notes, topics[], topicsTouched, status: draft | submitted-demo }
Node { id (stable), category: person | entity | asset, label, details, existenceStatus: existing | planned | unsure, position: null | {x, y, manual} }
  person.details  { role: self | partner | family | investor | other | '', country: string | 'unsure' | '', notes }
  entity.details  { entityType: llc | corporation | lp | trust | foreign | other | unsure | '', jurisdiction, notes }
  asset.details   { assetType: rental | flip | land | business | investment | other | '', jurisdiction, notes }
OwnershipConnection { id (stable), ownerId, ownedId, percentage: number (0 < p <= 100, 2 dp) | null (unknown), notes }
```

Rules: people own, assets are owned, companies do both. Blocked with a plain-language reason: invalid numbers, 0% or over 100%, known percentages for one owned item adding up to more than 100%, self-ownership, duplicate links, and new circular links (the message suggests describing an existing circular arrangement in the notes). Everything else is allowed and listed as "to review later": missing owners, unknown percentages, partial allocations, unknown entity type or jurisdiction, unconnected items, planned or not-sure items. Deleting an item shows which links go with it; Undo restores them with the same ids. Nothing is ever connected or given a percentage automatically; quick picks (100 / 50 / 25 / Custom / Not sure) start unselected.

Contact details, onboarding answers and partner mode are read from the onboarding's own state; missing contact fields are asked for on the report screen and written back to that state.

## Indirect ownership

For each person (or, with no people, each top-level company) the report multiplies the client-entered percentages along every path of two or more links and adds up distinct paths. If any percentage on a path is unknown the result says **Incomplete** (unknowns are never treated as 0). Direct (client-entered) and calculated figures are labelled separately, with a note that this is arithmetic, not a legal or beneficial ownership determination. Fixture check: John 60% of Wyoming Holdings × 50% of Georgia Investment = 30%.

## Storage, privacy, network

- The draft lives in page memory only. No localStorage, sessionStorage, cookies, IndexedDB or network requests (QA records every request).
- No SSN, ITIN, EIN, passport or bank fields exist. Addresses and values are not requested.
- Downloads are local: report JSON (`tax-master-situation-report-DEMO.json`), map SVG, and Print / Save as PDF (print stylesheet shows the report only, on white).

## Future real submission (needs separate approval)

The only integration point is `SubmissionAdapter` in `structure-builder.js`:

```js
const SubmissionAdapter = { mode: 'demo', async submit(payload) { return { ok: true, demo: true, reference: null }; } };
```

`payload` is `TMStructureBuilder.debug.payload()` (same object as the JSON download): schemaVersion, kind `tax-master.situation-report`, generatedAt, demo flag, submission status, onboardingReference (selected package + raw answers), contact, partnerAttribution, nodes, ownershipConnections, calculated.indirectOwnership, summary, notes, topics, reviewItems, disclaimer.

To go live, someone must approve and provide, at minimum:
1. A receiving endpoint (server-side function) with HTTPS, input validation against `schemaVersion: 1`, size limits (a large map is < 100 KB) and rate limiting / bot protection. No secrets in the browser.
2. Where it lands (CRM, email to the team, database) and who can see it; retention and deletion rules for client ownership information; a privacy notice / consent line on the report screen.
3. Server-side re-validation of contact fields and of every ownership rule above (the browser checks are convenience only).
4. Partner attribution source of truth (today it is the demo `?partner=1` co-brand flag).
5. Then: make `submit()` POST the payload, return `{ ok, reference }`, show **"Your structure has been received."** + "Our team will review your situation and contact you regarding your tax requirements and next steps." only on a confirmed server response, and an error state with retry otherwise. Remove the "demo" wording and `demo: true`.
6. Decide whether the draft should survive a reload (would need approved storage) and whether analytics may record anything (nothing ownership-related without approval).

## Masty

Not used in the builder. The owner limited Masty to four moments (Q1 intro, Q7, tax picture, completion); adding builder moments would break that rule and his corner figure would cover the map. The builder confirmation uses a simple check mark instead.

## Known limits

- Prototype; English only; no autosave.
- The old consultation screen (`?stage=checkout&plan=complex`) still renders if opened by URL, but nothing in the UI leads to it any more.
- Map auto-layout is a layered (top-to-bottom) heuristic: very wide or tangled structures may have crossing lines; users can drag items or use the List view. Pinch-zoom is implemented with pointer events and was tested with mouse/keyboard emulation only, not on a physical phone.
- Safari/WebKit not tested (no WebKit build in this environment).
