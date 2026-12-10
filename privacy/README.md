# privacy/ · Tax Master consent and privacy-zone layer (source)

TypeScript source for `site/assets/privacy/tm-privacy.js` (c15t `@c15t/core` 3.3.0 headless runtime + Royal Violet UI).
The built file is committed because Netlify serves `site/` without a build step.

```
cd privacy
npm ci
npm run typecheck      # tsc --strict
npm run build          # writes ../site/assets/privacy/tm-privacy.js
node qa/serve.mjs 8091 &               # serves site/ with the netlify.toml headers (CSP)
node qa/run.mjs http://localhost:8091 /tmp/privacy-qa
```

Editable settings (vendor ids, policy version, lifetime, backend, routes, legal links): `site/assets/privacy/privacy.config.js`.
Full documentation: `docs/privacy/cookie-consent-implementation.md` and `docs/privacy/privacy-zone-matrix.md`.
