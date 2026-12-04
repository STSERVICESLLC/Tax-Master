#!/usr/bin/env python3
"""Pixel comparison of two screenshot folders.

Usage: python3 -I qa/diff.py qa/baseline/fonts-injected qa/impl qa/diff
Writes a red-highlight diff image for every pair that differs and diff-report.json.
A pixel "differs" when any channel differs by more than TOL (anti-aliasing noise).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

TOL = 8
a_dir, b_dir, out = map(Path, sys.argv[1:4])
out.mkdir(parents=True, exist_ok=True)
rows = []
for a in sorted(a_dir.glob("*.png")):
    b = b_dir / a.name
    if not b.exists():
        rows.append({"file": a.name, "status": "missing-in-impl"})
        continue
    ia = np.asarray(Image.open(a).convert("RGB")).astype(int)
    ib = np.asarray(Image.open(b).convert("RGB")).astype(int)
    if ia.shape != ib.shape:
        h = min(ia.shape[0], ib.shape[0])
        w = min(ia.shape[1], ib.shape[1])
        size_note = f"{ia.shape[1]}x{ia.shape[0]} vs {ib.shape[1]}x{ib.shape[0]}"
        ia, ib = ia[:h, :w], ib[:h, :w]
    else:
        size_note = ""
    mask = (np.abs(ia - ib) > TOL).any(axis=2)
    pct = round(100 * mask.mean(), 4)
    row = {"file": a.name, "diffPct": pct, "diffPx": int(mask.sum()), "sizeMismatch": size_note}
    if mask.any():
        ys, xs = np.where(mask)
        row["bbox"] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
        vis = (ib * 0.35).astype(np.uint8)
        vis[mask] = [255, 40, 40]
        Image.fromarray(vis).save(out / a.name)
    rows.append(row)
(out / "diff-report.json").write_text(json.dumps(rows, indent=2))
for r in rows:
    print(f"{r['file']:<48} {r.get('diffPct', r.get('status'))!s:>8}% {r.get('sizeMismatch','')} {r.get('bbox','')}")
