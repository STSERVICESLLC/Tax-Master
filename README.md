# Tax Master

Sister brand of The LLC Master. Static site deployed on Netlify from this repository (no build step).

## Layout
```
site/                     Netlify publish folder (web root)
  index.html              MAIN PAGE (since 2026-12-10): tax season campaign page, English; see docs/tax-season/README.md
  he/index.html           the same page in Hebrew (/he/)
  assets/campaign/        campaign page CSS/JS, video config, Hebrew font, sample report PDFs + page renders
  assets/                 shared fonts (OFL 1.1), brand-kit logos and icons, V4 website CSS/JS bundle
  assets/promo/           early-bird.js: shared Early Bird discount + deadline (onboarding and campaign page)
  tax-onboarding/         dark tax onboarding with the new Masty (UI only: no backend, no payment, nothing saved or sent)
    index.html
    assets/               brand lockup, favicon, Masty poses (byte-identical from the Masty kit), fonts (OFL 1.1)
docs/tax-onboarding/      onboarding README, QA report, source parity matrix, asset inventory, QA script
website/                  website source (src, build tool, QA suite); see website/README.md
netlify.toml              publish = "site", redirects and headers
```

Every CTA on the main page links to `/tax-onboarding/` (with `lang=en|he`). Old `/tax-season/` URLs redirect
(`/tax-season/en/` to `/`, `/tax-season/` to `/he/`), see netlify.toml.

The previous V4 website homepage (`website/` source) is no longer published at `/`. Do NOT build it into `../site`
any more: that would overwrite the main page. Build it into another folder if it is needed again
(`cd website && python3 tools/build.py --hosted --out /tmp/v4 --onboarding-href tax-onboarding/`).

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
