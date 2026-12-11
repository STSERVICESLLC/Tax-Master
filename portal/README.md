# Tax Master client portal · design preview (Phase 1: shell + Home)

Standalone UI prototype for the intended `portal.taxmasterglobal.com`. **Not deployed**: it lives outside `site/`, so Netlify never publishes it. Fictional data, in-memory state only. No auth, database, uploads, messages, signatures or payments.

## Run
```
cd portal && python3 -m http.server 8765   # then open http://localhost:8765/
```
Options: `?theme=dark`, `?year=2025` (all clear, awaiting review), `?year=2024` (unavailable year), `?type=funnel` (Funnel Display + Geist instead of Rubik). The dashed "Design preview" chip opens preview controls (fail next upload, simulate team review, reset, typeface).

## Files
- `index.html` shell document · `portal.css` tokens (light/dark) and components · `data.js` fictional domain data · `app.js` state, rendering, flows.
- `assets/brand` supplied lockups/marks (unaltered) · `assets/masty` approved purple Masty WebPs (greeting peek, thumbs up) · `assets/fonts` Rubik, Geist Mono, Funnel Display, Geist (OFL) · `assets/reports` the two V3 Year in Review PDFs (illustrative fixtures).

## Scope
Home + shell are the Phase 1 review surface. Tasks, Entities, Documents, Reports, Billing and Profile are provisional placeholders until Home is approved.

## Outstanding before production
Official master SVG for the mark (current one is reconstructed); typeface decision (Rubik vs Funnel Display/Geist); real workflow stages; real auth, storage, e-signature, billing and messaging.
