# Tax Master website: implementation and QA report
December 4, 2026. Internal review build. Not deployed, not production-ready (see section 9).

## 1. Summary
The approved V4 landing page (`Tax_Master_Final_Website.html`, byte-identical to the brand kit's
`09_Website/index.html`) was turned into a maintainable static site without redesign:

- Markup in `src/index.html`; the two large architectural illustrations moved verbatim into
  `src/partials/*.svg` and inlined at build time (CSS and JS address their inner parts).
- The single approved stylesheet split losslessly into 13 ordered section files, plus
  `tokens.css` (namespaced `--tax-master-*` tokens from `tokens.json`, scoped to
  `.tax-master-theme`), `fonts.css`, and `implementation.css` (no visual change).
- The approved script rewritten as three readable modules with identical behaviour.
- Logos, favicon set and manifest are the brand-kit files, byte-identical. No recreated M.
- Brand fonts (Funnel Display, Geist, Geist Mono, OFL 1.1) bundled locally.
- All copy, section order, illustrations, tonal violets, sticky expertise behaviour, responsive
  rules and motion are unchanged.

## 2. Repository and branch
- Website source: `website/` in the deployment repo (also delivered as `tax-master-website/`).
- Deployment repository: `STSERVICESLLC/tax-master`, branch `website-v4` (pushed; **main untouched**).
  Changes there: `site/index.html` (was a redirect to `/tax-onboarding/`), new `site/assets/`,
  `netlify.toml` (noindex header site-wide until launch, cache header for `/assets/*`), `README.md`,
  plus this source under `website/`. `site/tax-onboarding/` is unchanged and still served at `/tax-onboarding/`.
- No push to main, no merge, no Netlify deploy until the owner approves.

## 3. Files
Added (source): `src/index.html`, `src/partials/{hero-investor-perspective,expertise-connected-picture,icon-sprite}.svg`,
`src/assets/css/{fonts,tokens,base,header,hero,audience,expertise,process,faq,closing-footer,onboarding-preview,responsive,night-palette,expertise-studies,implementation}.css`,
`src/assets/js/{navigation,expertise,onboarding-entry}.js`, `src/assets/fonts/*` (3 woff2 + 3 OFL),
`src/assets/logo/{lockup-white,lockup-primary,mark-violet}.svg`, `src/assets/icons/*` (kit favicon.svg/ico, apple-touch, android-chrome 192/512, site.webmanifest),
`tools/build.py`, `tools/extract_from_approved.py`, `qa/*`, `README.md`, `package.json`, lint configs.

## 4. Visual regression (approved V4 vs implementation)
Method: Chrome 158 via Playwright, deviceScaleFactor 1. Same script captures both pages: full page,
each section aligned to the top of the viewport, each of the four expertise stages reached by
natural scrolling, FAQ open, mobile menu open, onboarding entry. Viewports 390x844, 768x1024,
1440x900, plus reduced motion at 390 and 1440. Pixel diff tolerance 8/255 per channel.

The approved file names Funnel Display/Geist/Geist Mono but ships no font files, so it renders with
system fallbacks. Two baselines were captured: as supplied, and with the brand fonts injected.

| Comparison (70 screenshot pairs) | Result |
|---|---|
| Header, hero, audience, expertise intro, stages 1-4, process, FAQ (closed/open), mobile menu | **0.0000% difference** at every viewport |
| Closing CTA + footer | 0.0015-0.0025%: single-pixel anti-aliasing on the footer M's diagonal edges (SVG file vs data URI rasterisation). Not visible. |
| Full-page captures | same footer anti-aliasing only; page heights identical (6298 / 6028 / 6281 px) |
| Onboarding entry | intentionally different: CTA now opens the real onboarding instead of the demo dialog |

Against the as-supplied baseline (fallback fonts), the only difference is the typeface itself:
real Funnel Display/Geist are slightly wider; line breaks change in a few paragraphs (e.g. hero
paragraph at 1440). No clipping or overflow results. See `comparison/*.png` (3 columns:
as supplied, + brand fonts, implementation).

## 5. Functional and accessibility results (`functional-report.json`)
63 checks passed, 0 failed (plus 2 informational axe runs on the approved file):
- No horizontal overflow, clipped text or JS errors at 320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px.
- Expertise section, all 5 viewport modes: scrolling down goes 01>02>03>04, scrolling up 04>03>02>01;
  counter, diagram, progress bar and nav `aria-current` always agree; illustration stays sticky
  (top 64/68/175 px) and is released after stage 4; direct nav jumps 4,2,1,3,4,1 all land correctly;
  reduced motion jumps instantly, disables transitions and smooth scroll.
- Mobile menu: opens, label and aria-expanded update, Escape closes and returns focus, links close it and scroll.
- Keyboard: skip link first; every stop has a visible focus indicator; Enter on stage nav; Enter/Space on FAQ.
- FAQ: all four open and close.
- Tap targets: every control has an effective hit area of at least 44x44 px.
- Fonts load and are used in their roles; no failed requests; logos are kit files >=150 px; copy
  text identical to the approved file; no "The Tax Master" or legacy names.
- Works opened by double-click (file://) and with JavaScript disabled (stage 1 shown, CTAs are links).
- axe-core 4 (WCAG 2.0/2.1/2.2 A+AA + best practice): implementation 0 violations at 390 and 1440.
  The approved file has one serious issue (stage nav label-in-name), fixed here.
- Lint: ESLint, html-validate (recommended), Stylelint (recommended), Prettier: all clean.
  There is no compile/typecheck step (no TypeScript, no framework).

## 6. Onboarding integration status
The website's three-question dialog is an illustrative preview, not the onboarding. The real flow
used is the Tax Master restyle of the approved Option A onboarding (project file
`tax-master-onboarding/`, also live in the repo at `site/tax-onboarding/`, content identical).
All 5 CTAs link to it (`/tax-onboarding/` in the repo build). The onboarding itself was not
modified. The LLC Master repository, deploy-preview-37 and any `/tax-onboarding-masty` variant were
not accessible from this project and were not inspected. The preview dialog remains available
with `?onboarding=preview`. The new Masty production kit was not integrated.

## 7. Differences from the approved design
- Brand fonts actually load (the approved file fell back to system fonts).
- CTAs navigate to the onboarding instead of opening the demo dialog.
- Favicon: kit's dedicated favicon set (violet tile) instead of the plain violet M data URI, per the 16px favicon rule.
- Non-visual: invisible 44px hit areas on the logo links and short nav links; stage nav accessible
  names now include their visible labels; demo dialog unchanged.

## 8. Decisions made without explicit guidance
- Plain static HTML/CSS/JS (no React/Next/Tailwind): there was no existing app repo, and the
  deployment repo is a static Netlify site with no build step.
- Kept the approved CSS cascade layers (base, night palette, expertise studies) in their original
  order rather than merging them, to guarantee fidelity; documented in `tools/build.py`.
- Font preload hints only in the hosted build (they error on file://).
- Site-wide `X-Robots-Tag: noindex` in `netlify.toml` until launch, matching the current root page.
- Kept the footer text "© Tax Master · Website concept" and "Illustrative content. Not individual tax advice." as approved.

## 9. Missing assets, unverified items, production blockers
- Official master M SVG (kit mark is a reconstruction): blocker before public launch.
- Business facts (legal name, domain ownership, contact details, credentials, service claims): not verified; no contact details are shown.
- Fonts: Latin subset only; other scripts and RTL not tested.
- Not tested: Safari, Firefox, real iOS/Android devices, screen readers, real Netlify deploy.
- Onboarding prices are sample values and the onboarding restyle is still awaiting owner review.
