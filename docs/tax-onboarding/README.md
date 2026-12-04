# Tax Master: dark onboarding preview with the new Masty

Design-review prototype, not a production build. Built 4 December 2026.

## Open it
In this repo the page lives at `site/tax-onboarding/index.html` (served at `/tax-onboarding/`). Double-click `index.html` (Chrome, Edge or Safari). No server, install or internet connection is needed. Keep the `assets/` folder next to `index.html`.

Handy review links (add to the end of the file URL):
- `?partner=1` opens the partner co-brand mode (also switchable on the welcome screen).
- `?stage=pricing`, `?stage=checkout&plan=medium`, `?stage=done&plan=basic`, `?stage=activity` jump straight to a screen.
- `?masty=off` starts with Masty hidden.

## What is in the folder
- `index.html`: the whole flow (HTML, CSS and vanilla JS inline).
- `assets/masty/`: 9 poses from the new Masty kit, copied byte for byte (PNG plus 384/768/1024 WebP). See `ASSET_INVENTORY.md`.
- `assets/brand/`: the white Tax Master lockup and favicon, unmodified from the brand kit.
- `assets/fonts/`: Funnel Display, Geist and Geist Mono (SIL Open Font License, licences included).
- `qa/`: test script, results, transcript and screenshots. See `QA_REPORT.md`.

## Demo-only limits
- No backend, database, API, analytics or payment processor. The test run recorded zero network requests.
- Answers live in browser memory only. The only stored value is the Masty on/off choice, in sessionStorage, for this tab.
- Payment fields are illustrative pictures, not inputs. Nothing is charged, submitted or filed.
- Prices ($250 / $783 / $1,783 / Contact us, add-ons $78 / $228 / $588 / $250) are the existing preview values, unchanged.
- No SSN or ITIN number is ever requested; the tax ID question only asks which kind the person has.
