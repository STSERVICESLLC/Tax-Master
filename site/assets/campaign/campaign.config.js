/* Main page (English /, Hebrew /he/): editable content that is expected to change.
   Discount and deadline are NOT here: they come from /assets/promo/early-bird.js (shared with the onboarding).

   One VSL per language, hosted on Mux (preferred). Fill in muxPlaybackId (the PUBLIC playback ID from the Mux
   dashboard, the code in the embed link player.mux.com/<id>; NOT the asset ID shown in the asset list; never an
   API token or signing key). poster = our own 16:9 WebP thumbnail (optional: without it the page
   uses a Mux thumbnail at posterTime seconds). muxEnvKey = optional Mux Data environment key (public).
   playPosition: 'center' (default) or 'bottom-start' (play pill in the corner, for thumbnails with a headline).
   The player script loads only when the visitor presses Play. No captions are shown (owner's choice, 2026-12-10).

   Fallback without Mux: put an MP4 in site/assets/campaign/media/ and fill in src.
   Paths are relative to the site root (e.g. 'assets/campaign/media/vsl-he.mp4'); absolute URLs (CDN) also work.
     src       MP4 (H.264/AAC), 16:9, ideally 1280x720 or 1920x1080, web-optimised (faststart)
     poster    16:9 JPG or WebP shown before play, ideally 1280x720 and under ~200 KB
   While src is empty the page shows a clearly labelled development placeholder, not a fake player. */
window.TM_CAMPAIGN = {
  video: {
    he: { muxPlaybackId: 'tGWeGDNz1r66UOGG7ZGgXC1UlEj101yTLN02xDW6Pex9s', poster: 'assets/campaign/media/vsl-he-poster-1280.webp', posterSmall: 'assets/campaign/media/vsl-he-poster-640.webp', playPosition: 'bottom-start', posterTime: '', muxEnvKey: '', src: '', title: 'Tax Master · למה שיהיה לכם עם מי לדבר רק בעונת המס?' },
    en: { muxPlaybackId: 'NXGlhlB3018vmQyCZ00EclGPSQgwjWDiapyqtOLLcJDTM', poster: 'assets/campaign/media/vsl-en-poster-1280.webp', posterSmall: 'assets/campaign/media/vsl-en-poster-640.webp', playPosition: 'bottom-start', posterTime: '', muxEnvKey: '', src: '', title: 'Tax Master · Why should tax support stop after filing?' }
  }
};
