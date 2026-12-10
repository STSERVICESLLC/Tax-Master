/* Tax Master · privacy and consent configuration (editable, no build step).
   Read by /assets/privacy/tm-privacy.js. Source and docs: privacy/README.md, docs/privacy/.

   Nothing here turns tracking on by itself. A vendor only loads when ALL of these hold:
     1. its id below is filled in (empty = not installed),
     2. the page is in the public marketing zone (see marketingRoutes),
     3. the visitor allowed its category (analytics = "measurement", advertising = "marketing"),
     4. no Global Privacy Control signal denies it.
   Onboarding, checkout and any unknown route never load vendors, whatever the visitor chose. */
window.TM_PRIVACY_CONFIG = {
  /* Bump when the purposes, vendors or banner wording change materially: every visitor is asked again.
     Proposed policy, subject to company and legal review. */
  policyVersion: '2026-12-10.1',

  /* Proposed consent lifetime (days) for every choice, including a rejection. Subject to legal review. */
  consentLifetimeDays: 180,

  /* Consent records.
     'local'  : choices stay in the visitor's browser only, no server-side record (development/preview).
     'hosted' : c15t backend (Inth-hosted or self-hosted) keeps the consent records; set backendURL.
     Switching to 'hosted' needs the owner's approval (account, data processing terms, region). */
  backend: { mode: 'local', backendURL: '' },

  /* Tax Master's own consent records (owner decision 2026-12-10: self-hosted on Netlify).
     Each saved choice is posted to this Netlify Function and kept in Netlify Blobs (store "tm-consent-records").
     No IP address, name, email or tax data is sent. Set endpoint to '' to stop sending records. */
  records: { endpoint: '/api/consent' },

  /* Optional categories offered to visitors (c15t ids). "measurement" = Analytics, "marketing" = Advertising.
     Do not add a category no configured vendor uses. */
  categories: ['measurement', 'marketing'],

  /* Public marketing zone: exact paths (relative to the site root) where optional analytics/advertising MAY run
     after consent. Everything else (onboarding, checkout, portals, unknown pages) is restricted. */
  marketingRoutes: ['/', '/index.html', '/he/', '/he/index.html', '/webinar/', '/webinar/index.html', '/he/webinar/', '/he/webinar/index.html', '/privacy-policy/', '/cookie-policy/'],

  /* Legal pages, relative to the site root. Owner approved the text and effective date (December 10, 2026). */
  legal: {
    approved: true, // owner approved and published 2026-12-10
    privacyPolicy: { en: 'privacy-policy/', he: 'privacy-policy/', es: 'privacy-policy/' },
    cookiePolicy: { en: 'cookie-policy/', he: 'cookie-policy/', es: 'cookie-policy/' }
  },

  /* Vendors. Empty id = not installed. None are installed today (2026-12-10 audit). */
  vendors: {
    /* Google Analytics 4 (category: measurement). Google Consent Mode v2, Basic mode: gtag.js loads only after
       Analytics consent; ad_storage / ad_user_data / ad_personalization follow the Advertising choice. */
    ga4: { measurementId: '' },
    /* Meta Pixel (category: marketing). No advanced matching, automatic configuration off. */
    metaPixel: { pixelId: '' }
  }
};
