#!/usr/bin/env python3
"""lookdev-table.py TITLE [--exclude x0,y0,x1,y1] REF1 MINE1 LABEL1 [REF2 MINE2 LABEL2 ...]
Markdown table of measure-look.py --compare for the look-dev moments, one column per moment."""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]; title = args.pop(0); ex = []
if args and args[0] == "--exclude": ex = ["--exclude", args[1]]; args = args[2:]
trip = [args[i:i + 3] for i in range(0, len(args), 3)]
cols = []
for ref, mine, label in trip:
    js = os.path.join(tempfile.mkdtemp(), "m.json")
    subprocess.run([sys.executable, os.path.join(HERE, "measure-look.py"), "--compare", "--size", "768x432", *ex, ref, mine, "--json", js],
                   check=True, capture_output=True)
    cols.append((label, json.load(open(js))["rows"]))
lines = [f"### {title} — look-dev moments", "",
         "| measure | " + " | ".join(f"{l}: ref / mine / diff" for l, _ in cols) + " |", "|---|" + "---|" * len(cols)]
for i, r0 in enumerate(cols[0][1]):
    cells = []
    for _, rows in cols:
        r = rows[i]
        if r["measure"].startswith("hue"): d = f"{r['diff']:+.1f}°"
        elif r.get("rel_pct") is not None: d = f"{r['rel_pct']:+.0f}%"
        else: d = f"{r['mine'] - r['ref']:+.3g}"
        cells.append(f"{r['ref']:.3g} / {r['mine']:.3g} / {d}" + ("" if r["pass"] else " ✗"))
    lines.append(f"| {r0['measure']} | " + " | ".join(cells) + " |")
lines += ["", "Within tolerance: " + ", ".join(f"{l} {sum(r['pass'] for r in rows)}/{len(rows)}" for l, rows in cols)
          + ". ✗ = outside ±10% / ±10°.", ""]
print("\n".join(lines))
