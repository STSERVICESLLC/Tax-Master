# Tax Master website (approved V4 implementation)

Maintainable implementation of the approved Tax Master landing page
(`approved/Tax_Master_Final_Website.html`, identical to `Tax_Master_Final_Brand_Kit/09_Website/index.html`).
Not a redesign: every section renders pixel-identical to the approved prototype (see `qa/`).

Static HTML, CSS and vanilla JS. **No runtime dependencies, no framework, no backend, no tracking.**
The build is a small Python 3 standard-library script.

## Layout
```
approved/                       read-only approved V4 prototype (the visual and functional reference)
src/
  index.html                    page markup (copy is locked; edit structure only with owner approval)
  partials/                     inline SVG illustrations, included at build time
    hero-investor-perspective.svg       hero "investor's perspective" architecture study
    expertise-connected-picture.svg     four-stage connected tax picture (4 diagrams)
    icon-sprite.svg                     arrow / down-arrow symbols
  assets/
    css/                        cascade order is set in tools/build.py
      fonts.css                 @font-face for the bundled brand fonts
      tokens.css                namespaced Tax Master tokens (.tax-master-theme) + aliases
      base.css ... responsive.css         approved layer 1: base system and sections
      night-palette.css                   approved layer 2: dark hero / editorial night palette
      expertise-studies.css               approved layer 3: rich violet expertise section
      implementation.css        additions with no visual change (CTA links, hit areas, sr-only)
    js/
      navigation.js             mobile menu (aria-expanded, Escape, resize)
      expertise.js              four-stage sticky scroll section + stage nav
      onboarding-entry.js       CTA behaviour: link to onboarding (default) or demo preview
    fonts/                      Funnel Display, Geist, Geist Mono (OFL 1.1, licences included)
    logo/, icons/               brand-kit files, byte-identical
vendor/tax-master-onboarding/   standalone Tax Master onboarding prototype (copied to dist/onboarding)
tools/build.py                  build: src -> dist (or into the Netlify repo's site/ folder)
tools/extract_from_approved.py  provenance: how src/ was derived from the approved file
qa/                             screenshot capture, pixel diff, functional + a11y suite, results
```

## Build and preview
```
python3 tools/build.py                 # -> dist/  (open dist/index.html, works from file:// too)
python3 tools/build.py --dev           # -> dist/ with one file per CSS/JS source, for debugging
python3 tools/build.py --hosted --out ../site --onboarding-href tax-onboarding/
                                       # -> Netlify repo site/ (adds font preloads; onboarding at /tax-onboarding/)
```
Serve over http for QA: `npx http-server -p 8099 -c-1 .` from this folder.

## Onboarding entry point
All five CTAs ("Get started" x2, "Start tax onboarding" x3) are real links to the onboarding
flow, set on `<html data-onboarding-url>`. `data-onboarding-mode="preview"` (or `?onboarding=preview`
in the URL) switches them back to the approved three-question illustrative preview dialog.

## QA
```
npm install                                   # QA tooling only
npm run qa:baseline && npm run qa:capture && npm run qa:diff
npm run qa:functional
npm run lint
```
Set `CHROME_PATH` to use a specific Chrome. Results: `qa/QA_REPORT.md`.

## Rules carried over from the brand kit
Tax Master (singular, no "The"). Use the kit SVGs; do not redraw the M. Royal Violet tokens in
`tokens.css`; the tonal violets inside the illustrations and dark sections are approved and must
not be flattened. 4px spacing, 8/12/16px radii, 150-250ms UI transitions, 44px tap targets,
visible focus, reduced-motion support. The M is the kit's reconstructed working mark: replace
it with the official master SVG before public launch.
