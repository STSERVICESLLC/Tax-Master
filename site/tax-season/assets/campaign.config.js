/* Tax season campaign page: editable content that is expected to change.
   Discount and deadline are NOT here: they come from /assets/promo/early-bird.js (shared with the onboarding).

   VSL video: put the files in site/tax-season/assets/media/ and fill in the paths below.
     src       MP4 (H.264/AAC), 16:9, ideally 1280x720 or 1920x1080, web-optimised (faststart)
     poster    16:9 JPG or WebP shown before play, ideally 1280x720 and under ~200 KB
     captions  optional WebVTT file with Hebrew captions (strongly recommended)
   While src is empty the page shows a clearly labelled development placeholder, not a fake player.

   ctaHref    the quote onboarding. Relative so it works on any host and in local review. */
window.TM_CAMPAIGN = {
  ctaHref: '../tax-onboarding/',
  video: {
    src: '',
    poster: '',
    captions: '',
    captionsLabel: 'עברית',
    captionsLang: 'he',
    title: 'Tax Master · ממשקיעים, למשקיעים'
  }
};
