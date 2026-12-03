#!/usr/bin/env python3
"""Step 8.7: look measures of a final video vs its reference at 5 moments, plus stability over time.

  python3 qc/look_over_time.py final.mp4 ref.mp4 --times 0,2.4,4.8,7.2,9.6 --measure scripts/measure-look.py [--skip hue_shadows,...]

Prints the per-moment comparison (same ±10% / ±10deg targets as look-dev) and, for every 3rd
frame, the largest frame-to-frame change of exposure (p50), haze (haze_mid) and grain, compared
with the reference's own largest change (flicker check of light, haze and grain). Pass: for p50 and
haze, the largest step relative to the measure's median level is at most 1.5x the reference's (so a
V2 palette that is brighter or darker compares fairly); for grain std, at most 1.5x the reference's
step or below 0.3/255 (the look comparison's floor; the grain here is sub-code dither residue).
"""
import argparse, importlib.util, json, subprocess
import numpy as np


def load_ml(path):
    spec = importlib.util.spec_from_file_location("ml", path)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


def frames(path, every):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=not(mod(n\\,{every})),scale=768:432:flags=lanczos", "-vsync", "0",
                        "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, 432, 768, 3).astype(np.float64) / 255.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("ref")
    ap.add_argument("--times", required=True); ap.add_argument("--measure", required=True)
    ap.add_argument("--skip", default=""); ap.add_argument("-o")
    a = ap.parse_args()
    ml = load_ml(a.measure)
    skip = set(filter(None, a.skip.split(",")))
    res = {"moments": {}, "stability": {}}
    ok_all = True; n_ok = 0; n_tot = 0
    for t in a.times.split(","):
        r = ml.measure(ml.video_frame(a.ref, float(t), (768, 432)), ml.DEFAULT_MASK)
        m = ml.measure(ml.video_frame(a.video, float(t), (768, 432)), ml.DEFAULT_MASK)
        rows = ml.compare(r, m, skip)
        res["moments"][t] = {"ref": r, "mine": m, "rows": [(k, a_, b_, d, ok) for k, a_, b_, d, ok in rows]}
        n_ok += sum(ok for *_, ok in rows); n_tot += len(rows)
    for name, path in (("ref", a.ref), ("mine", a.video)):
        F = frames(path, 3)
        vals = {"lum_p50": [], "haze_mid": [], "grain": []}
        for f in F:
            mm = ml.measure(f, ml.DEFAULT_MASK)
            for k in vals:
                vals[k].append(mm[k])
        res["stability"][name] = {k: float(np.abs(np.diff(v)).max()) for k, v in vals.items()}
        # relative to the measure's typical level, so a brighter/darker V2 palette compares fairly
        res["stability"][name + "_rel"] = {k: float(np.abs(np.diff(v)).max() / max(np.median(v), 1e-6)) for k, v in vals.items() if k != "grain"}
    stab_ok = all(res["stability"]["mine_rel"][k] <= 1.5 * res["stability"]["ref_rel"][k] for k in res["stability"]["mine_rel"]) and \
        res["stability"]["mine"]["grain"] <= max(1.5 * res["stability"]["ref"]["grain"], 0.3)
    res["summary"] = {"measures_within_target": f"{n_ok}/{n_tot}", "stability_ok": stab_ok}
    if a.o:
        json.dump(res, open(a.o, "w"), indent=1)
    for t, v in res["moments"].items():
        off = [f"{k} {d}" for k, _, _, d, ok in v["rows"] if not ok]
        print(f"t={t}s: {len(v['rows']) - len(off)}/{len(v['rows'])} within target" + (f"; off: {', '.join(off)}" if off else ""))
    print("stability (max step every 3rd frame) ref:", {k: round(x, 3) for k, x in res["stability"]["ref"].items()},
          "mine:", {k: round(x, 3) for k, x in res["stability"]["mine"].items()},
          "| relative to median level ref:", {k: round(x, 3) for k, x in res["stability"]["ref_rel"].items()},
          "mine:", {k: round(x, 3) for k, x in res["stability"]["mine_rel"].items()}, "OK" if stab_ok else "FLICKER")
    print("summary", res["summary"])


if __name__ == "__main__":
    main()
