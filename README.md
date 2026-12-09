# Tax Master

Sister brand of The LLC Master. Static site deployed on Netlify from this repository (no build step).

## Layout
```
site/                     Netlify publish folder (web root)
  index.html              Tax Master website (approved V4 landing page), built from the website source
  assets/                 website CSS/JS bundle, fonts (OFL 1.1), brand-kit logos and icons
  tax-season/             tax season VSL campaign page, Hebrew (/tax-season/) + English (/tax-season/en/); review build, see docs/tax-season/README.md
  assets/promo/           early-bird.js: shared Early Bird discount + deadline (onboarding and campaign page)
  tax-onboarding/         dark tax onboarding with the new Masty (UI only: no backend, no payment, nothing saved or sent)
    index.html
    assets/               brand lockup, favicon, Masty poses (byte-identical from the Masty kit), fonts (OFL 1.1)
docs/tax-onboarding/      onboarding README, QA report, source parity matrix, asset inventory, QA script
website/                  website source (src, build tool, QA suite); see website/README.md
netlify.toml              publish = "site", redirects and headers
```

Every "Start tax onboarding" / "Get started" CTA on the website links to `/tax-onboarding/`.

`site/index.html` and `site/assets/` are build output of the website source (maintainable
section CSS, JS modules, SVG partials, QA suite): `cd website && python3 tools/build.py --hosted --out ../site --onboarding-href tax-onboarding/`.
Edit the source, not the built files.

## Netlify settings
- Base directory: (leave empty)
- Build command: (leave empty)
- Publish directory: `site`

## Run locally
```
cd site && python3 -m http.server 8080
# open http://localhost:8080/  (website)  and  http://localhost:8080/tax-onboarding/
```

URL options on the onboarding: `?partner=1` co-brand mode, `?masty=off` start with Masty hidden, `?stage=activity|pricing|checkout|done&plan=basic` jump to a step.

## Status
Prototype. Prices shown are sample values, not approved. Masty's chest embroidery is shown exactly as supplied in the Masty kit, which marks it "for review"; its final approval is unconfirmed.
