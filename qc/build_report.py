#!/usr/bin/env python3
"""Assemble deliverables/QC-report.md from the analysis, the qc/*.json results and the narrative below.
usage: python3 qc/build_report.py   (run from the repository root)"""
import json, subprocess, sys, importlib.util, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = f"{ROOT}/deliverables"; Q = f"{D}/qc"
sys.path.insert(0, f"{ROOT}/qc")
import report_tables as rt  # noqa: E402

VIDS = [("01-V1-magenta-stage-glow", "A", ""), ("02-V2-magenta-stage-glow", "A", "hue_shadows,hue_mids,hue_highlights,sat_mean"),
        ("03-V1-violet-nebula-smoke", "B", ""),
        ("04-V2-violet-nebula-smoke", "B", "glow_r50,glow_r25,glow_r10,haze_top,haze_mid,haze_bottom,haze_center,haze_edge,vignette,detail,lum_p1,lum_p5,pct_below_5")]


def cap(fn, *a):
    from io import StringIO
    old = sys.stdout; sys.stdout = s = StringIO()
    try:
        fn(*a)
    finally:
        sys.stdout = old
    return s.getvalue()


def lookdev_table(project):
    spec = importlib.util.spec_from_file_location("ml", f"{ROOT}/{project}/scripts/measure-look.py")
    ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
    d = json.load(open(f"{ROOT}/{project}/lookdev/look.json"))
    names = list(d["ref"]); keys = [k for k in d["ref"][names[0]] if k != "glow_peak_xy"]
    out = ["| measure | " + " | ".join(f"{n}: ref → mine (diff)" for n in names) + " |", "|---|" + "---|" * len(names)]
    n_ok = n_all = 0
    for k in keys:
        cells = []
        for n in names:
            r = {x[0]: x for x in ml.compare(d["ref"][n], d["mine"][n], set())}[k]
            cells.append(f"{r[1]:.2f} → {r[2]:.2f} ({r[3]}{'' if r[4] else ' ✗'})"); n_ok += r[4]; n_all += 1
        out.append(f"| {k} | " + " | ".join(cells) + " |")
    return "\n".join(out) + f"\n\nWithin target: **{n_ok}/{n_all}**.\n"


def ref_measures(video_json):
    d = json.load(open(video_json)); ts = list(d["moments"])
    keys = [k for k in d["moments"][ts[0]]["ref"] if k != "glow_peak_xy"]
    out = ["| measure | " + " | ".join(f"t={t} s" for t in ts) + " |", "|---|" + "---|" * len(ts)]
    for k in keys:
        out.append(f"| {k} | " + " | ".join(f"{d['moments'][t]['ref'][k]:.2f}" for t in ts) + " |")
    return "\n".join(out) + "\n"


def main():
    narrative = open(f"{ROOT}/qc/report-narrative.md").read()
    analysis = open(f"{ROOT}/qc/analysis.md").read()
    parts = {}
    parts["ANALYSIS"] = analysis.replace("## Step 2 — Reference analysis\n", "")
    parts["REF_A_MEASURES"] = ref_measures(f"{Q}/01-V1-magenta-stage-glow-look.json")
    parts["REF_B_MEASURES"] = ref_measures(f"{Q}/03-V1-violet-nebula-smoke-look.json")
    parts["LOOKDEV_A"] = lookdev_table("magenta-stage-glow")
    parts["LOOKDEV_B"] = lookdev_table("violet-nebula-smoke")
    for v, _, skip in VIDS:
        parts[f"LOOK_{v[:2]}"] = cap(rt.look, f"{Q}/{v}-look.json", skip)
    parts["CHECKS"] = cap(rt.checks, [f"{Q}/{v}-verify.json" for v, _, _ in VIDS])
    for k, v in parts.items():
        narrative = narrative.replace("{{" + k + "}}", v.rstrip() + "\n")
    assert "{{" not in narrative, [l for l in narrative.splitlines() if "{{" in l]
    open(f"{D}/QC-report.md", "w").write(narrative)
    print("wrote", f"{D}/QC-report.md", len(narrative), "chars")


if __name__ == "__main__":
    main()
