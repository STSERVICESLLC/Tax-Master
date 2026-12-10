/* Main page (English /, Hebrew /he/): editable content that is expected to change.
   Discount and deadline are NOT here: they come from /assets/promo/early-bird.js (shared with the onboarding).

   One VSL per language. Put the files in site/assets/campaign/media/ and fill in the paths below.
   Paths are relative to the site root (e.g. 'assets/campaign/media/vsl-he.mp4'); absolute URLs (CDN) also work.
     src       MP4 (H.264/AAC), 16:9, ideally 1280x720 or 1920x1080, web-optimised (faststart)
     poster    16:9 JPG or WebP shown before play, ideally 1280x720 and under ~200 KB
     captions  optional WebVTT captions supplied by the owner for that video (never machine-made)
   While src is empty the page shows a clearly labelled development placeholder, not a fake player. */
window.TM_CAMPAIGN = {
  video: {
    he: { src: '', poster: '', captions: '', captionsLang: 'he', captionsLabel: 'עברית', title: 'Tax Master · ממשקיעים, למשקיעים' },
    en: { src: '', poster: '', captions: '', captionsLang: 'en', captionsLabel: 'English', title: 'Tax Master · Built by investors, for investors' }
  }
};
