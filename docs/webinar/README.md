# Webinar landing page (/webinar/ and /he/webinar/)

Same website, same VSL, same reports; the conversion goal is webinar registration instead of quote onboarding.

- **Pages are generated** from the main pages: `node tools/build-webinar.mjs` turns `site/index.html` into
  `site/webinar/index.html` and `site/he/index.html` into `site/he/webinar/index.html`. Re-run it after any change
  to the main pages (VSL, reports, CSS version tags). Never edit the generated pages by hand.
- **Event details** live only in `site/assets/webinar/webinar.config.js`: date, start time, time zone, spoken
  language, registration URL, status, replay URL, partner. Empty means not confirmed; the page never guesses.
- **Partner links**: `/webinar/?partner=project-x` shows that partner's next event with its name/logo, and passes
  `partner` + `utm_*` on to the registration link. `?event=<id>` picks an event directly. Unknown values fall back to
  the default event with no co-branding.
- **Lifecycle** (independent of the January 31 enrollment deadline in `assets/promo/early-bird.js`): open, closed,
  live, completed (replay button only if `replayUrl` is set), cancelled. After the webinar, the CTAs fall back to the
  existing quote onboarding, and those disappear after January 31 like on the main page.
- Review clock (not on taxmasterglobal.*): `?webinarNow=2027-01-06T18:30:00Z`.
- Register clicks dispatch a `tm:webinar` DOM event; nothing is sent to a vendor (the consent layer's event allowlist
  has no webinar event yet).
- QA: `node privacy/qa/serve.mjs 8091` then `node docs/webinar/qa/run.mjs http://localhost:8091 OUT_DIR`.
