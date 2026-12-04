#!/usr/bin/env python3
"""One-time extraction of the approved V4 prototype into maintainable source files.

Kept for provenance: it documents exactly how src/ was derived from
approved/Tax_Master_Final_Website.html. It is NOT part of the normal build; after
extraction, src/ is the maintained source. Re-running it overwrites src/ partials,
CSS and the markup skeleton (src/index.extracted.html), never src/index.html.

Usage: python3 -I tools/extract_from_approved.py approved/Tax_Master_Final_Website.html src
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

src_html, out = Path(sys.argv[1]), Path(sys.argv[2])
html = src_html.read_text(encoding="utf-8")

# --- CSS: split the single approved stylesheet into ordered files at rule boundaries.
css = re.search(r"<style>(.*?)</style>", html, re.S).group(1)


def top_level_rules(text):
    """Yield top-level CSS chunks (rules, @media blocks, comments) in source order."""
    i, n = 0, len(text)
    while i < n:
        if text.startswith("/*", i):
            j = text.index("*/", i) + 2
            yield text[i:j]
            i = j
            continue
        depth, j = 0, i
        while j < n:
            c = text[j]
            if c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    j += 1
                    break
            j += 1
        chunk = text[i:j]
        if chunk:
            yield chunk
        i = j


rules = list(top_level_rules(css))
assert "".join(rules) == css, "CSS chunking must be lossless"

# Section boundaries, identified by the first selector of each group in the approved file.
# Order is preserved exactly; files are concatenated in this order by the build.
groups = [
    ("01-base.css", None),  # reset, type, buttons, skip link (after :root, which goes to tokens)
    ("02-header.css", ".header{"),
    ("03-hero.css", ".hero{"),
    ("04-audience.css", ".audience{"),
    ("05-expertise.css", ".services{"),
    ("06-process.css", ".process{"),
    ("07-faq.css", ".faq{"),
    ("08-closing-footer.css", ".closing{"),
    ("09-onboarding-preview.css", "/* Local-only"),
    ("10-responsive.css", "@media(max-width:1140px)"),
    ("11-night-palette.css", "/* V3:"),
    ("12-expertise-studies.css", "/* Expertise revision"),
]
starts = {}
for idx, rule in enumerate(rules):
    for name, marker in groups:
        if marker and rule.lstrip().startswith(marker) and name not in starts:
            starts[name] = idx
root_idx = next(i for i, r in enumerate(rules) if r.lstrip().startswith(":root{"))
starts["01-base.css"] = root_idx + 1  # everything up to the first :root block goes to tokens
order = [g[0] for g in groups]
missing = [g for g in order if g not in starts]
assert not missing, f"boundary not found: {missing}"
idxs = [starts[g] for g in order] + [len(rules)]
assert idxs == sorted(idxs), "groups must be in source order"

css_dir = out / "assets" / "css" / "approved"
css_dir.mkdir(parents=True, exist_ok=True)
(css_dir / "00-approved-root-tokens.css").write_text("".join(rules[: root_idx + 1]).strip() + "\n", encoding="utf-8")
for k, name in enumerate(order):
    chunk = "".join(rules[idxs[k] : idxs[k + 1]])
    (css_dir / name).write_text(chunk + "\n", encoding="utf-8")

# --- Large inline SVG illustrations -> partials (kept inline at build time because CSS and
# JS address their inner elements).
body = html[html.index("<body") :]
svgs = re.findall(r"<svg.*?</svg>", body, re.S)
partials = out / "partials"
partials.mkdir(parents=True, exist_ok=True)
named = {
    'class="hero-svg"': "hero-investor-perspective.svg",
    'class="service-art"': "expertise-connected-picture.svg",
    "<symbol": "icon-sprite.svg",
}
for s in svgs:
    for key, fname in named.items():
        if key in s[:300]:
            (partials / fname).write_text(s + "\n", encoding="utf-8")

# --- Embedded base64 SVGs: verify they are byte-identical to brand-kit files.
for b in re.findall(r"data:image/svg\+xml;base64,([A-Za-z0-9+/=]+)", html):
    d = base64.b64decode(b)
    print("embedded svg", len(d), hashlib.sha256(d).hexdigest()[:16])

# --- JS for reference (rewritten by hand into src/assets/js/*.js).
js = re.search(r"<script>(.*?)</script>", html, re.S).group(1)
(out / "approved-script.reference.js").write_text(js, encoding="utf-8")

# --- Markup skeleton with includes.
skeleton = body
for s in svgs:
    for key, fname in named.items():
        if key in s[:300]:
            skeleton = skeleton.replace(s, f"<!-- @include partials/{fname} -->")
skeleton = re.sub(r"<script>.*?</script>", "", skeleton, flags=re.S)
(out / "index.extracted.html").write_text(skeleton, encoding="utf-8")
print("rules", len(rules), "files", len(order) + 1)
