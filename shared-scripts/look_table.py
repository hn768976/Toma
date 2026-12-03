#!/usr/bin/env python3
"""Markdown look table from measure-look --json files: look_table.py a.json[:label] b.json[:label] ..."""
import json, sys
cols = []
for arg in sys.argv[1:]:
    p, _, lab = arg.partition(":")
    cols.append((lab or p, json.load(open(p))))
keys = [r["measure"] for r in cols[0][1]["rows"]]
fmt = lambda v: "-" if v is None else (f"{v:.3f}" if isinstance(v, float) else str(v))
print("| measure | " + " | ".join(f"{l}: ref → ours (diff)" for l, _ in cols) + " |")
print("|---|" + "---|" * len(cols))
for k in keys:
    cells = []
    for _, d in cols:
        r = next(x for x in d["rows"] if x["measure"] == k)
        mark = {"pass": "✓", "FAIL": "✗", "skip": "skip", "n/a": "n/a"}.get(r["result"], r["result"])
        cells.append(f"{fmt(r['reference'])} → {fmt(r['ours'])} ({r['diff'] or '-'}) {mark}")
    print(f"| {k} | " + " | ".join(cells) + " |")
