# Asset inventory

Source: `Tax_Master_Masty_Complete_Production_Kit.zip` (folder `web/public/tax-onboarding/masty-purple/`). Every file below was copied without changes; each SHA-256 matches the kit file and appears in the kit's `qa/checksums.sha256`. All files are RGBA with real transparency. The UI serves WebP through `srcset` (384w / 768w / 1024w, browser picks by slot size) with the PNG as the fallback `<img src>`. Images are never stretched, mirrored, recoloured or cropped; they display at their intrinsic aspect ratio with `object-fit: contain`.

## Masty poses used

| Pose (kit name) | Where it appears | PNG (native) | WebP sizes | Chest logo |
|---|---|---|---|---|
| 01 open-arms | Intro, once, right after Start (beside the name question) | 1536×1024 | 384×256, 768×512, 1024×683 | Kit's corrected vector-derived embroidery, shown unchanged. Kit marks it "for review" |
| 03 greeting-peek | "Hey {name}! Nice meeting you!" on the contact screen, anchored to the right edge | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 04 bottom-peek | Reaction after the tax-history answer | 1536×1024 | 384×256, 768×512, 1024×683 | Same as above |
| 05 thumbs-up | Reaction after activity, and after "records ready / almost" | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 06 thinking | Reaction after the LLC count | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |
| 08 reassuring | Reaction after "I need help / not started" records, or no / unsure tax ID | 1536×1024 | 384×256, 768×512, 1024×683 | Same as above |
| 09 checklist | Small inline figure beside the pricing heading (desktop and tablet only) | 1402×1122 | 384×307, 768×615, 1024×819 | Same as above |
| 11 celebrate | Demo confirmation screen | 1536×1024 | 384×256, 768×512, 1024×683 | Same as above |
| extra ok | Reaction after the property count | 1312×1199 | 384×351, 768×702, 1024×936 | Same as above |

Files per pose: `masty-NN-name.png`, `-384.webp`, `-768.webp`, `-1024.webp` (36 files, about 21 MB, mostly the PNG fallbacks).

## Kit poses not used
- 02 wave: not needed; open-arms is the kit's welcome pose.
- 07 lightbulb: no moment in the approved flow calls for an "idea" beat.
- 10 laptop: the kit reserves it for real processing, and this preview has none.
- extra full-body: no slot needs a full-body figure.

## Logo / embroidery status
No logo was drawn, pasted or edited on Masty. The chest mark is exactly what the kit supplies. The kit's README says the corrected embroidery uses the supplied vector-derived texture and that it, and the vector source it came from (a reconstructed working master pending the original official SVG), is included "for review". So it is shown unchanged here, but its final approval is **not verified**.

## Brand files
- `assets/brand/tax-master-lockup-white.svg`: `02_Logos/SVG/lockup-white.svg` from the brand kit, byte-identical (the same art the dark reference embedded as a data URI). Shown at 145–166px wide.
- `assets/brand/favicon.svg`: `03_Icons/favicon.svg`, byte-identical.
- Fonts: Fontsource 5.3.0 variable Latin WOFF2 for Funnel Display, Geist and Geist Mono, with their OFL licences.
