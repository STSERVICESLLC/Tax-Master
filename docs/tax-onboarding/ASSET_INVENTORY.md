# Asset inventory

Source: `Tax_Master_Masty_Complete_Production_Kit.zip` (folder `web/public/tax-onboarding/masty-purple/`). Every file below was copied without changes; each SHA-256 matches the kit file and appears in the kit's `qa/checksums.sha256`. All files are RGBA with real transparency. The UI serves WebP through `srcset` (384w / 768w / 1024w, browser picks by slot size) with the PNG as the fallback `<img src>`. Images are never stretched, mirrored, recoloured or cropped; they display at their intrinsic aspect ratio with `object-fit: contain`.

## Masty poses in use (current, 7 December 2026)

Masty was reduced to four moments on 7 December (owner spec). Only these four poses are shown; the other files stay in `assets/masty/` unused.

| Moment | Pose | Where |
|---|---|---|
| Q1 intro (after Start) | 01 open-arms | Bottom-right corner on desktop/tablet; header message on phones when the corner would cover content |
| Q7 on load, before answering | 08 reassuring | Same placement rules; never over the ITIN note |
| Tax Picture | 05 thumbs-up | "Looks like I now understand what you need.", 9 s, never over the fine print |
| Completion | 11 celebrate | Completion slot above the title |

## Masty poses used (4-6 December; **Outdated**, kept for history)

| Pose (kit name) | Where it appears (Option 03 side) | PNG (native) | WebP sizes | Chest logo |
|---|---|---|---|---|
| 01 open-arms | Intro after Start, beside the name question (left) | 1536×1024 | 384×256, 768×512, 1024×683 | Kit's corrected vector-derived embroidery, shown unchanged. Kit marks it "for review" |
| 02 wave | After "records ready / almost ready" (left) | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 03 greeting-peek | "Hey {name}! Nice meeting you!" on contact (right; the art is cropped on its right edge, so it only ever sits right) | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 04 bottom-peek | Copied for parity; not used by Option 03 | 1536×1024 | 384×256, 768×512, 1024×683 | Same as above |
| 05 thumbs-up | After the tax-history answer (right) | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 06 thinking | After the activity answer (left) | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 07 lightbulb | Before packages, on the pricing screen (left, or a small figure by the heading when the corner would touch the cards) | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 08 reassuring | After the LLC count (left), and after "I need help / not started" records (left) | 1536×1024 | 384×256, 768×512, 1024×683 | Same as above |
| 09 checklist | After the ownership answer (right) | 1402×1122 | 384×307, 768×615, 1024×819 | Same as above |
| 11 celebrate | Demo confirmation (right, or above the title when the corner would touch the summary) | 1536×1024 | 384×256, 768×512, 1024×683 | Same as above |
| extra ok | After the property count, and after no / unsure tax ID (right) | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |

Left and right are reached by placing the same unmirrored image in the left or right corner; no image is flipped, so the chest mark and other asymmetric details are never reversed.

Files per pose: `masty-NN-name.png`, `-384.webp`, `-768.webp`, `-1024.webp` (44 files, about 26 MB, mostly the PNG fallbacks).

## Kit poses not used
- 10 laptop: the kit reserves it for real processing, and this preview has none.
- extra full-body: no slot needs a full-body figure.

## Logo / embroidery status
No logo was drawn, pasted or edited on Masty. The chest mark is exactly what the kit supplies. The kit's README says the corrected embroidery uses the supplied vector-derived texture and that it, and the vector source it came from (a reconstructed working master pending the original official SVG), is included "for review". So it is shown unchanged here, but its final approval is **not verified**.

## Brand files
- `assets/brand/tax-master-lockup-white.svg`: `02_Logos/SVG/lockup-white.svg` from the brand kit, byte-identical (the same art the dark reference embedded as a data URI). Shown at 145–166px wide.
- `assets/brand/favicon.svg`: `03_Icons/favicon.svg`, byte-identical.
- Fonts: Fontsource 5.3.0 variable Latin WOFF2 for Funnel Display, Geist and Geist Mono, with their OFL licences.

## Sounds
- UI effects: twelve MP3s from the UI SFX "Minimal" pack, v0.4.0 (github.com/romainsimon/uisfx, CC0 1.0 audio): hover, press, select, forward, back, toggle-on, toggle-off, progress-step, error, complete, purchase, reaction. Unchanged, embedded in `index.html` as base64 (about 44 KB). Licence note: `assets/sounds/LICENSE-sounds.txt`.
- Music: no file. "Soft house" is generated live in the browser (Web Audio) and is off until the visitor turns Music on.

## Vortex moment (2026-12-06)
- `assets/vortex/vortex-desktop.{mp4,webm}`, `vortex-mobile.{mp4,webm}`, `*-poster.webp`: owner-supplied 2.5s clips (Tax_Master_Vortex_desktop/mobile_2.5s_audio.mp4) re-encoded for the web (H.264/AAC MP4 with faststart, VP9/Opus WebM fallback). Played once per visit just before the packages page; desktop clip for landscape screens, mobile clip for portrait.
