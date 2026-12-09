# Tax season campaign page (`/tax-season/`)

Hebrew-first (RTL) VSL landing page for the 2026 tax season. One action only: every button reads
**לקבלת הצעת מחיר מותאמת** and opens the existing quote onboarding at `/tax-onboarding/`.
No prices, package names, forms, navigation, tracking or external requests on this page.

Status: review build on a feature branch. Not on `main`, not deployed. Copy, route and claims are subject to owner approval.

## Files
```
site/assets/promo/early-bird.js         shared Early Bird config (discount label + deadline), read by this page AND the onboarding
site/tax-season/index.html              page markup and Hebrew copy
site/tax-season/assets/campaign.config.js   VSL video/poster/captions paths + CTA target (edit this to add the video)
site/tax-season/assets/tax-season.css   scoped styles (Royal Violet tokens)
site/tax-season/assets/tax-season.js    campaign state, CTA parameter pass-through, video player, phone sticky CTA
site/tax-season/assets/fonts/           Noto Sans Hebrew variable (OFL 1.1, licence included); brand fonts come from /assets/fonts
docs/tax-season/qa/run.mjs              QA suite
```
Logo, favicon and Latin fonts are reused from the website's `/assets/` (brand kit files, byte-identical).

## Adding the final video
1. Put the files in `site/tax-season/assets/media/`: an MP4 (H.264/AAC, 16:9, 1280x720 or 1920x1080, `+faststart`),
   a 16:9 poster (JPG/WebP, ~1280x720, under ~200 KB) and, ideally, Hebrew captions as WebVTT.
2. In `site/tax-season/assets/campaign.config.js` set
   `src: 'assets/media/vsl.mp4'`, `poster: 'assets/media/vsl-poster.jpg'`, `captions: 'assets/media/vsl.he.vtt'`.
3. The page switches from the labelled placeholder to a native player (controls, playsinline, preload metadata,
   no autoplay). If the file fails to load, visitors see a short message and the CTA stays.
Large video files may be better hosted on a CDN; the `src` can be any same-site or absolute URL.

## Deadline and states
`site/assets/promo/early-bird.js` holds the deadline: `endsAt: 2027-02-01T00:00:00-05:00`
(= through January 31, 2027 11:59:59 PM US Eastern, same convention as the previous Jan 15 deadline).
- Before it: announcement strip, offer section, CTAs, deadline FAQ rows.
- From it: all of the above removed; hero and closing show **ההרשמה במסלול הפתוח הסתיימה.**
- Review any moment with `?promoNow=2027-02-01T00:00:00-05:00` (also forwarded to the onboarding).

This is a visitor-clock UI switch, not enforcement. The onboarding has no backend, so nothing on the server
blocks a late enrollment or a late discount today.

## Parameters forwarded to the onboarding
Only established ones, validated: `partner=1` (co-brand) and `promoNow` (review clock). Everything else is dropped.

## QA
```
cd site && python3 -m http.server 8090 &
node docs/tax-season/qa/run.mjs http://localhost:8090 /tmp/tax-season-qa [MEDIA_DIR]
```
`MEDIA_DIR` optionally holds synthetic `test.mp4`, `poster.jpg`, `test.vtt` to test the real-video and error states
(served through a routed config; nothing is added to the site). Uses `/usr/bin/google-chrome` (H.264 support).
