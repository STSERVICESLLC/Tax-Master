// Social / WhatsApp share images (1200x630 JPEG) in site/assets/share/, made from the owner's designs in docs/brand/share-src/.
//   main-en.jpg / main-he.jpg       <- main-{en,he}-1920x1080.png, cropped 36px top and bottom (1.905:1) and resized
//   webinar-en.jpg / webinar-he.jpg <- webinar-{en,he}-1200x630.png, converted only
// (webinar-*-square-1080x1080.png are kept for social posts; not used as og:image.)
// Usage: node tools/build-share-images.mjs   (needs ffmpeg)
// After a change: bump ?v= on og:image / twitter:image in site/index.html, site/he/index.html and tools/build-webinar.mjs.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = n => path.join(root, 'docs/brand/share-src', n), out = path.join(root, 'site/assets/share');
fs.mkdirSync(out, { recursive: true });
const ff = (i, vf, o) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src(i), ...(vf ? ['-vf', vf] : []), '-q:v', '2', path.join(out, o)]);
for (const l of ['en', 'he']) {
  ff(`main-${l}-1920x1080.png`, 'crop=1920:1008:0:36,scale=1200:630:flags=lanczos', `main-${l}.jpg`);
  ff(`webinar-${l}-1200x630.png`, '', `webinar-${l}.jpg`);
}
for (const f of fs.readdirSync(out)) console.log(f, fs.statSync(path.join(out, f)).size);
