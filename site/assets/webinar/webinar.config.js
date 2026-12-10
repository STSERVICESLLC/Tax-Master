/* Tax Master · webinar events and partners: the ONE place event details live.
   Read by /webinar/ (English) and /he/webinar/ (Hebrew), built from the main page by tools/build-webinar.mjs.
   Nothing here touches the January 31 open-enrollment deadline or the 16.67% discount: those stay in
   /assets/promo/early-bird.js. The webinar lifecycle and the enrollment lifecycle are independent.

   Which event a visitor sees:
     /webinar/?event=<id>            that event (if it exists)
     /webinar/?partner=<slug>        the next event of that partner that has not ended (else its latest one)
     /webinar/                       defaultEvent
   An unknown event or partner falls back to defaultEvent without partner branding. The partner value is still
   passed on to the registration link (attribution), never shown.

   Event fields (leave '' when not confirmed; NEVER fill in a guess):
     date              'YYYY-MM-DD' in the event's time zone
     startTime         'HH:MM' 24h in the event's time zone, e.g. '20:00'
     timeZone          IANA name, e.g. 'Asia/Jerusalem' or 'America/New_York'. Needed together with startTime.
     timeZoneLabel     optional { en, he } name for the main time zone (default: the browser's long name)
     alsoIn            optional [{ timeZone, label: { en, he } }]: the same moment in other zones
     spokenLanguage    'he' | 'en' | '' (shown only when set)
     registrationUrl   https link of the real registration page, or { en: '...', he: '...' } per language. While empty, every Register button shows as
                       "registration link pending" and goes nowhere.
     registerEndpoint  optional same-site POST endpoint: Register opens the on-page popup instead of leaving the page.
     forwardParams     true: partner=<slug> and utm_* from the page URL are added to registrationUrl (attribution).
     registrationClosesAt  optional ISO time; default = the start time.
     liveWindowMinutes internal only, never shown: how long after the start the page says "in progress" before it
                       switches to "completed". Not an announced duration.
     status            'auto' (from the clock), or force one of: 'open' | 'closed' | 'live' | 'completed' | 'cancelled'
     replayUrl         https link, ONLY when a recording has really been published. Empty = no replay mentioned.
     partner           partner slug from the partners list below, or '' for an independent Tax Master webinar.

   Review only (not on taxmasterglobal.*): ?webinarNow=2027-01-07T12:00:00Z pretends it is that moment. */
window.TM_WEBINARS = {
  defaultEvent: 'tax-season-2027-01-06',

  events: {
    'tax-season-2027-01-06': {
      name: { en: 'Live Tax Season Webinar', he: 'וובינר עונת המס בשידור חי' },
      date: '2027-01-06',
      startTime: '20:00',     /* owner 2026-12-10: 20:00 Israel time */
      timeZone: 'Asia/Jerusalem',
      timeZoneLabel: { en: 'Israel time', he: 'שעון ישראל' },
      /* also shown next to the main time (owner: "add the EST time too") */
      alsoIn: [{ timeZone: 'America/New_York', label: { en: 'EST', he: 'EST' } }],
      spokenLanguage: 'he',   /* owner confirmed 2026-12-10: Hebrew */
      /* monday.com forms on the board "Regisretaion crm for Webinar" (one form per language, same board) */
      registrationUrl: { en: 'https://wkf.ms/4AHC9KG', he: 'https://wkf.ms/49MSx0v' },
      /* Register opens the on-page popup; it posts to this endpoint (netlify/functions/webinar-register.mjs), which adds
         the registrant to the monday board. registrationUrl stays as the fallback (no JavaScript, or the relay fails). */
      registerEndpoint: '/api/webinar-register',
      forwardParams: true,
      registrationClosesAt: '',
      liveWindowMinutes: 120,
      /* length of the "Add to calendar" entry after registering (owner to confirm the real running time) */
      durationMinutes: 60,
      status: 'auto',
      replayUrl: '',
      partner: ''
    }
  },

  /* Partners: name per language and an APPROVED logo only (SVG or PNG in site/assets/webinar/partners/).
     A partner is shown on the page only when the event being shown names it. Hebrew names are left empty until
     the owner confirms the spelling; the English name is used meanwhile. */
  partners: {
    'od-sifra':      { name: { en: 'Od Sifra', he: '' }, logo: '' },
    'kamir':         { name: { en: 'Kamir', he: '' }, logo: '' },
    'celio':         { name: { en: 'Celio', he: '' }, logo: '' },
    'rea':           { name: { en: 'REA', he: '' }, logo: '' },
    'miller':        { name: { en: 'Miller', he: '' }, logo: '' },
    'project-x':     { name: { en: 'Project X', he: '' }, logo: '' },
    'gilad-diamant': { name: { en: 'Gilad Diamant', he: '' }, logo: '' },
    'skyline':       { name: { en: 'Skyline', he: '' }, logo: '' },
    'bs-group':      { name: { en: 'B.S Group', he: '' }, logo: '' }
  }
};
