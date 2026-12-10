// Local static server for site/ that applies the [[headers]] rules from netlify.toml, so QA runs against the same
// Content-Security-Policy and Referrer-Policy Netlify sends. Usage: node privacy/qa/serve.mjs [port]
import http from 'http';
import fs from 'fs';
import path from 'path';
const ROOT = new URL('../../site/', import.meta.url).pathname;
const TOML = fs.readFileSync(new URL('../../netlify.toml', import.meta.url), 'utf8');
const rules = [];
for (const block of TOML.split('[[headers]]').slice(1)) {
  const m = block.match(/for\s*=\s*"([^"]+)"/); if (!m) continue;
  const values = {}; const vs = block.split('[headers.values]')[1] || '';
  for (const line of vs.split('\n')) { const kv = line.match(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/); if (kv) values[kv[1]] = kv[2]; if (/^\s*\[/.test(line)) break; }
  const re = new RegExp('^' + m[1].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  rules.push({ re, values });
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.txt': 'text/plain' };
const port = +(process.argv[2] || 8091);
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let p = decodeURIComponent(url.pathname);
  let file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' + url.search }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
  const headers = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' };
  // Netlify combines matching rules; a later rule's same header is appended with ", " (only distinct names are used here).
  for (const r of rules) if (r.re.test(p)) for (const [k, v] of Object.entries(r.values)) headers[k] = headers[k] && k !== 'Cache-Control' ? headers[k] + ', ' + v : v;
  headers['Cache-Control'] = 'no-store';
  res.writeHead(200, headers); fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log('serving site/ with netlify.toml headers on http://localhost:' + port));
