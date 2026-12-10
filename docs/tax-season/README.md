# Main page: tax season campaign page (English `/`, Hebrew `/he/`)

Bilingual VSL landing page for the 2026 tax season, the site's main page since 2026-12-10 (owner): English (LTR) at `/`,
Hebrew (RTL) at `/he/`. Old `/tax-season/` URLs redirect there,
with an EN / HE switch in the header. One action only: every button reads **לקבלת הצעת מחיר מותאמת** /
**Get My Personalized Quote** and opens the existing quote onboarding at `/tax-onboarding/?lang=he|en`.

Positioning (owner, 2026-12-09): we are closing an enrollment window, not running a sale. Order everywhere:
1) open enrollment closes January 31; 2) after that, new clients by individual review only; 3) joining before the
deadline also gets the 16.67% early-bird discount (small, never in the announcement bar or hero).
No prices, package names, forms, navigation, tracking or external requests on this page.

## Page structure (V2, 2026-12-10)
1. Announcement strip (deadline first, individual review second, no discount).
2. Hero: headline, sub-copy, VSL (focal point), CTA + "See your quote before you commit." The CTA stays in the
   first screen at every tested size (1280x720 up to 1920x1080, tablets, 375x667 phones).
3. Problem: three pains in an editorial row (cost, paperwork, per-property results).
4. Report showcase `#experience` "Don't just file your taxes. Know your numbers.": the actual V2 sample Property and
   Portfolio Year-in-Review reports (fictional data), five chapters: the two covers, rent income (property p.3),
   expenses (p.5), profit vs cash (p.11), whole portfolio (portfolio p.3). The full sample PDFs are not offered (owner, 2026-12-10).
5. Enrollment: "Open enrollment closes / January 31." dominant, Feb 1 individual review second, one-line reason,
   CTA, 16.67% in small type.
6. FAQ (6 questions, last one "What happens after January 31?").
7. Closing CTA, minimal footer. The credibility section ("Built by investors, for investors") is deliberately
   not rendered until real founder photos and bios exist.

### Report showcase (2026-12-10)
Source: owner's Tax_Master_Report_Integration_Kit (V2 PDFs are the source of truth). It replaced the generic illustrated
workspace panels of the V2 signature section in the same place, so there is no duplicate "know your numbers" section.
- Desktop and landscape tablets (wider than 900px, at least 600px tall, motion allowed): native `position: sticky`.
  The two covers stay in place (property in front, portfolio behind); each chapter reveals its real page on top of
  the cover with a short masked slide; the portfolio chapter brings the portfolio cover forward. Reversible, no
  hijacking or snapping, runway about 1.8 screens. Progress bar under the lead copy.
- Phones, portrait tablets, reduced motion, short windows: accessible tabs (roving focus, arrow keys follow the
  reading direction, Home/End) in normal page flow; nothing sticky; content switches instantly.
- No JavaScript: every chapter and page is shown in sequence.
- Pages are the kit's WebP renders, untouched (1050 px) plus 560 px versions made from the kit PNGs for phones;
  lazy-loaded, fixed aspect ratio, never cropped or recoloured. Only 6 of the 24 pages ship.
- No full PDFs: the owner chose (2026-12-10) not to give the complete sample reports away. There are no view or
  download links and the PDF files are not published. Every preview carries "Illustrative sample · fictional data".
- The phone sticky CTA hides while the section is in the upper 60% of the screen.

## Files
```
site/assets/promo/early-bird.js         shared Early Bird config (discount label + deadline), read by this page AND the onboarding
site/he/index.html                      Hebrew page (markup + native Hebrew copy)
site/index.html                         English page, the site root (markup + native English copy)
site/assets/campaign/campaign.config.js   per-language Mux playback IDs and posters (edit this to add the videos)
site/assets/campaign/tax-season.css   scoped styles (Royal Violet tokens)
site/assets/campaign/tax-season.js    campaign state, CTA parameter pass-through, video player, signature section, phone sticky CTA
site/assets/campaign/reports/         6 sample report page renders (WebP); no PDFs
site/assets/campaign/fonts/           Noto Sans Hebrew variable (OFL 1.1, licence included); brand fonts come from /assets/fonts
docs/tax-season/qa/run.mjs              QA suite
```
Logo, favicon and Latin fonts are reused from the website's `/assets/` (brand kit files, byte-identical).

## The VSL videos (Mux, 2026-12-10)
The videos are hosted on Mux (owner's choice; Mux org "Tax Master", environment "Production"; uploads vsl-en and
vsl-he, public playback, basic quality, 1080p max). No captions (owner's choice).
1. In `site/assets/campaign/campaign.config.js` set `video.en.muxPlaybackId` and `video.he.muxPlaybackId` to the
   PUBLIC playback IDs. Never put an API access token or signing key in the site. Optional: `muxEnvKey` (Mux Data
   environment key, public).
2. Posters are the owner's thumbnails, `site/assets/campaign/media/vsl-{en,he}-poster-{1280,640}.webp`
   (`playPosition: 'bottom-start'` puts a "Watch the video" pill in the corner so the thumbnail headline stays readable).
3. Facade: on page load only the poster loads. On Play, the self-hosted Mux Player
   (`site/assets/vendor/mux-player/mux-player-3.14.1.js`, MIT, from npm `@mux/mux-player`) is loaded and streams
   adaptive HLS from stream.mux.com. It is warmed up on hover/touch/focus of the poster. Cookies off, captions hidden.
   The player's Cast button loads Google's Cast SDK after Play.
4. Measurement goes only through the consent layer: `vsl_start` / `vsl_complete` {lang} via `TMPrivacy.track()`
   (sent only to installed vendors the visitor allowed). Mux Data runs only with Analytics consent
   (`disable-tracking` otherwise). Never install GA4/Meta Pixel in the onboarding (client tax data, IRC 7216).
Fallback without Mux: an MP4 in `src` plays in a native player (preload none, no autoplay).

## Deadline and states
`site/assets/promo/early-bird.js` holds the deadline: `endsAt: 2027-02-01T00:00:00-05:00`
(= through January 31, 2027 11:59:59 PM US Eastern, same convention as the previous Jan 15 deadline).
- Before it: announcement strip, enrollment section, CTAs, the "What happens after January 31?" FAQ row.
- From it: all of the above removed; hero and closing show **ההרשמה הפתוחה הסתיימה.** / **Open enrollment has closed.**
  plus "new clients by individual review only"; the last FAQ becomes "Can new clients still join?"; title and
  meta description switch to neutral wording. No route for that review exists yet, so nothing links to it.
- Review any moment with `?promoNow=2027-02-01T00:00:00-05:00` (also forwarded to the onboarding).
  `promoNow` is ignored on taxmasterglobal.com / .co / .net (and their subdomains), so it cannot change live
  eligibility there. It still works on localhost and Netlify preview URLs for review.

This is a visitor-clock UI switch, not enforcement. The onboarding has no backend, so nothing on the server
blocks a late enrollment or a late discount today.

## Parameters forwarded to the onboarding
Only established ones, validated: `partner=1` (co-brand) and `promoNow` (review clock). Everything else is dropped.
The CTA adds `lang=he|en`; the language switch keeps the same parameters. The onboarding is English only today,
so `lang=he` is passed but not yet used.

## QA
```
cd site && python3 -m http.server 8090 &
KIT_DIR=/path/to/Tax_Master_Report_Integration_Kit node docs/tax-season/qa/run.mjs http://localhost:8090 /tmp/tax-season-qa [MEDIA_DIR]
```
`MEDIA_DIR` optionally holds synthetic `test.mp4`, `poster.jpg`, `test.vtt` to test the real-video and error states
(served through a routed config; nothing is added to the site). `KIT_DIR` (optional) enables the byte-identical
checks that the PDFs are not published and the page renders match the supplied kit. Uses `/usr/bin/google-chrome` (H.264 support).
