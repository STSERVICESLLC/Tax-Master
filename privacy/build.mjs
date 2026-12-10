// Builds ../site/assets/privacy/tm-privacy.js from src/ (c15t bundled in; one self-contained IIFE, no CDN).
// The output is committed: Netlify serves site/ as-is, with no build step.
import { build } from 'esbuild';
import { readFileSync } from 'fs';
const c15t = JSON.parse(readFileSync(new URL('./node_modules/@c15t/core/package.json', import.meta.url))).version;
const r = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'iife',
  target: ['es2019', 'safari14'],
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: { js: `/* Tax Master privacy layer. Source: privacy/src (repo). Bundles @c15t/core ${c15t} (Apache-2.0). Do not edit: run "npm run build" in privacy/. */` },
  outfile: '../site/assets/privacy/tm-privacy.js',
  metafile: true,
});
const out = r.metafile.outputs['../site/assets/privacy/tm-privacy.js'];
console.log('tm-privacy.js', (out.bytes / 1024).toFixed(1), 'KB');
