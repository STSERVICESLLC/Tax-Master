#!/usr/bin/env python3
"""Build the Tax Master website from src/ into dist/.

No dependencies beyond the Python 3 standard library.

    python3 tools/build.py            # dist/ (bundled CSS + JS, onboarding copied in)
    python3 tools/build.py --dev      # dist/ with one <link>/<script> per source file
    python3 tools/build.py --hosted   # adds font preload hints (for deployment over https)
    python3 tools/build.py --hosted --out ../tax-master/site --onboarding-href tax-onboarding/
                                      # writes into the Netlify repo's site/ folder, where the
                                      # onboarding already lives at /tax-onboarding/ (not copied)

What it does:
  1. Resolves <!-- @include partials/x.svg --> markers (the hero and expertise
     illustrations stay inline because CSS and JS address their inner elements).
  2. Replaces <!-- @styles --> and <!-- @scripts --> with the files listed below, in
     cascade order. Order matters: the approved V4 stylesheet was layered (base,
     night palette, expertise studies) and later layers intentionally override earlier ones.
  3. Copies src/assets and vendor/tax-master-onboarding (-> dist/onboarding).
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
ONBOARDING = ROOT / "vendor" / "tax-master-onboarding"

# Cascade order. Do not reorder without a visual regression run (see qa/).
CSS = [
    "fonts.css",
    "tokens.css",
    # Approved V4 layer 1: base system and section layouts
    "base.css",
    "header.css",
    "hero.css",
    "audience.css",
    "expertise.css",
    "process.css",
    "faq.css",
    "closing-footer.css",
    "onboarding-preview.css",
    "responsive.css",
    # Approved V4 layer 2: dark hero / editorial night palette
    "night-palette.css",
    # Approved V4 layer 3: rich violet expertise studies (scoped to #services)
    "expertise-studies.css",
    # Implementation-only additions (CTA links, invisible hit areas); no visual change
    "implementation.css",
]
JS = ["navigation.js", "expertise.js", "onboarding-entry.js"]


def resolve_includes(html: str) -> str:
    def repl(m):
        part = (SRC / m.group(1)).read_text(encoding="utf-8").strip()
        return part

    out = re.sub(r"<!-- @include (partials/[\w.-]+) -->", repl, html)
    assert "@include" not in out, "unresolved include"
    return out


PRELOAD = """<link rel="preload" href="assets/fonts/funnel-display-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="assets/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />"""


DEFAULT_ONBOARDING_HREF = "onboarding/tax-master-onboarding.html"


def main(dev: bool, hosted: bool, out: Path, onboarding_href: str) -> None:
    global DIST
    DIST = out
    in_place = out != ROOT / "dist"
    if in_place:
        # Writing into another project's folder: replace only what this build owns.
        for owned in ("index.html", "assets"):
            target = DIST / owned
            if target.is_dir():
                shutil.rmtree(target)
    elif DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC / "assets", DIST / "assets", ignore=shutil.ignore_patterns("css", "js"))
    (DIST / "assets" / "css").mkdir(parents=True)
    (DIST / "assets" / "js").mkdir(parents=True)

    if dev:
        for f in CSS:
            shutil.copy(SRC / "assets" / "css" / f, DIST / "assets" / "css" / f)
        for f in JS:
            shutil.copy(SRC / "assets" / "js" / f, DIST / "assets" / "js" / f)
        styles = "\n".join(f'    <link rel="stylesheet" href="assets/css/{f}" />' for f in CSS)
        scripts = "\n".join(f'    <script src="assets/js/{f}"></script>' for f in JS)
    else:
        css = "\n".join(
            f"/* ---- {f} ---- */\n" + (SRC / "assets" / "css" / f).read_text(encoding="utf-8") for f in CSS
        )
        js = "\n".join(
            f"/* ---- {f} ---- */\n" + (SRC / "assets" / "js" / f).read_text(encoding="utf-8") for f in JS
        )
        (DIST / "assets" / "css" / "tax-master.css").write_text(css, encoding="utf-8")
        (DIST / "assets" / "js" / "tax-master.js").write_text(js, encoding="utf-8")
        styles = '    <link rel="stylesheet" href="assets/css/tax-master.css" />'
        scripts = '    <script src="assets/js/tax-master.js"></script>'

    html = resolve_includes((SRC / "index.html").read_text(encoding="utf-8"))
    # Font preloads only help over http(s); over file:// Chrome rejects crossorigin preloads
    # (the @font-face rules still load the fonts), so they are opt-in for hosted builds.
    html = html.replace("<!-- @preload -->", PRELOAD if hosted else "", 1)
    html = html.replace("<!-- @styles -->", styles.strip(), 1).replace("<!-- @scripts -->", scripts.strip(), 1)
    if onboarding_href != DEFAULT_ONBOARDING_HREF:
        html = html.replace(f'"{DEFAULT_ONBOARDING_HREF}"', f'"{onboarding_href}"')
    assert "<!-- @" not in html, "unresolved build marker"
    (DIST / "index.html").write_text(html, encoding="utf-8")

    if in_place:
        pass  # the target project already hosts the onboarding at onboarding_href
    elif ONBOARDING.exists():
        shutil.copytree(ONBOARDING, DIST / "onboarding")
    else:
        print("warning: vendor/tax-master-onboarding missing; onboarding CTA will 404", file=sys.stderr)

    print(f"built {DIST}/ ({'dev' if dev else 'bundled'}{', hosted' if hosted else ''}; onboarding -> {onboarding_href})")


if __name__ == "__main__":
    argv = sys.argv[1:]

    def opt(name, default):
        return argv[argv.index(name) + 1] if name in argv else default

    main(
        "--dev" in argv,
        "--hosted" in argv,
        Path(opt("--out", str(ROOT / "dist"))).resolve(),
        opt("--onboarding-href", DEFAULT_ONBOARDING_HREF),
    )
