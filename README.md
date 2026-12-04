# Tax Master

Sister brand of The LLC Master. Static site deployed on Netlify from this repository (no build step).

## Layout
```
site/                     Netlify publish folder (web root)
  index.html              temporary root page, redirects to /tax-onboarding/ until the website lands
  tax-onboarding/         tax onboarding prototype (UI only: no backend, no payment, nothing saved or sent)
    index.html
    assets/               logo, icons, Masty, fonts (OFL 1.1 licences included)
netlify.toml              publish = "site", redirects and headers
```

The Tax Master marketing website will go in `site/` (replacing `site/index.html`), keeping the onboarding at `/tax-onboarding/`.

## Netlify settings
- Base directory: (leave empty)
- Build command: (leave empty)
- Publish directory: `site`

## Run locally
```
cd site && python3 -m http.server 8080
# open http://localhost:8080/tax-onboarding/
```

URL options on the onboarding: `?partner=1` co-brand welcome, `?preview=1` design jump bar, `?stage=history|pricing|checkout&plan=basic` jump to a step.

## Status
Prototype. Prices shown are sample values, not approved.
