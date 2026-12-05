#!/usr/bin/env python3
"""look-table.py VIDEO REF_FRAME_DIR --frames 0,75,... [--ref-fps 30] [--fps 30]
                 [--skip m1,m2] [--exclude x0,y0,x1,y1] [--md OUT.md] [--name NAME]

Runs measure-look.py --compare on several frames of a final video against the same moments of
its reference (REF_FRAME_DIR/####.png, 1-based, as extracted by ffmpeg at the reference's own
rate) and prints a markdown table: mean reference value, mean video value, mean difference and
how many of the frames are within tolerance for each measure.
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("refdir")
    ap.add_argument("--frames", required=True)
    ap.add_argument("--fps", type=float, default=30); ap.add_argument("--ref-fps", type=float, default=30)
    ap.add_argument("--skip", default=""); ap.add_argument("--exclude", default="")
    ap.add_argument("--md"); ap.add_argument("--name", default="")
    a = ap.parse_args()
    frames = [int(x) for x in a.frames.split(",")]
    tmp = tempfile.mkdtemp()
    rows = {}
    order = []
    for n in frames:
        out = os.path.join(tmp, f"v{n}.png")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-vf", f"select=eq(n\\,{n})", "-vsync", "0",
                        "-frames:v", "1", out], check=True)
        rn = int(round(n / a.fps * a.ref_fps)) + 1
        ref = os.path.join(a.refdir, f"{rn:04d}.png")
        js = os.path.join(tmp, f"m{n}.json")
        cmd = [sys.executable, os.path.join(HERE, "measure-look.py"), "--compare", "--size", "768x432", ref, out, "--json", js]
        if a.exclude: cmd += ["--exclude", a.exclude]
        if a.skip: cmd += ["--skip", a.skip]
        subprocess.run(cmd, check=True, capture_output=True)
        for r in json.load(open(js))["rows"]:
            if r["measure"] not in rows:
                rows[r["measure"]] = []; order.append(r["measure"])
            rows[r["measure"]].append(r)
    lines = [f"**{a.name or os.path.basename(a.video)}** — frames {a.frames} (video) vs the same moments of the reference",
             "", "| measure | reference | video | diff | within ±10% (or ±10° hue) |", "|---|---|---|---|---|"]
    tot_p = tot_n = 0
    for m in order:
        rs = rows[m]
        if all(r.get("skipped") for r in rs):
            lines.append(f"| {m} | {np.mean([r['ref'] for r in rs]):.3g} | {np.mean([r['mine'] for r in rs]):.3g} | — | skipped (the V2 change) |")
            continue
        ref = np.mean([r["ref"] for r in rs]); mine = np.mean([r["mine"] for r in rs])
        p = sum(1 for r in rs if r["pass"]); tot_p += p; tot_n += len(rs)
        if m.startswith("hue"):
            d = f"{np.mean([r['diff'] for r in rs]):+.1f}°"
        else:
            rel = [r["rel_pct"] for r in rs if r.get("rel_pct") is not None]
            d = f"{np.mean(rel):+.0f}%" if rel else f"{mine - ref:+.3g}"
        lines.append(f"| {m} | {ref:.3g} | {mine:.3g} | {d} | {p}/{len(rs)} |")
    lines += ["", f"Overall: {tot_p}/{tot_n} measure-frames within tolerance ({100 * tot_p / max(tot_n, 1):.0f}%)."]
    txt = "\n".join(lines)
    print(txt)
    if a.md:
        open(a.md, "w").write(txt + "\n")


if __name__ == "__main__":
    main()
