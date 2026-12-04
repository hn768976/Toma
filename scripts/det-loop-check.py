#!/usr/bin/env python3
"""Loop + determinism checks (QC A5/A6) for a Remotion project.

A5 loop:  renders LoopCheck-<short> frames 0 and 1 (= timeline frames 0 and durationInFrames)
          as PNG stills and checks they are pixel-identical.
A6 determinism: renders frame MID of the V1 comp twice:
          (a) as a cold single still in a fresh browser,
          (b) inside a continuous image-sequence render (frames MID-5..MID+5, which warms up
              the page with the preceding frames first),
          and checks the two PNGs are pixel-identical (and reports byte equality of RGB data).
"""
import argparse, json, os, subprocess, glob, hashlib
import numpy as np
from PIL import Image

BX = os.environ.get("REMOTION_BROWSER",
    "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell")

def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(r.stdout + r.stderr)

def still(cwd, comp, frame, out, scale):
    run(["npx", "remotion", "still", comp, out, f"--frame={frame}", f"--scale={scale}",
         "--gl=angle", f"--browser-executable={BX}", "--log=error", "--image-format=png"], cwd)

def arr(p):
    return np.asarray(Image.open(p).convert("RGB"))

ap = argparse.ArgumentParser()
ap.add_argument("--project", required=True)
ap.add_argument("--short", required=True)
ap.add_argument("--mid", type=int, default=150)
ap.add_argument("--scale", default="0.5")
ap.add_argument("--out", required=True)
ap.add_argument("--version", default="V1", help="which comp the determinism check renders (V1 or V2)")
ap.add_argument("--skip-loop", action="store_true")
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
res = {}

# A5 loop
if not a.skip_loop:
    f0 = os.path.join(a.out, "loop-frame0.png"); fN = os.path.join(a.out, "loop-frameN.png")
    still(a.project, f"LoopCheck-{a.short}", 0, os.path.abspath(f0), a.scale)
    still(a.project, f"LoopCheck-{a.short}", 1, os.path.abspath(fN), a.scale)
    A, B = arr(f0), arr(fN)
    res["loop_identical"] = bool(np.array_equal(A, B))
    res["loop_max_absdiff"] = int(np.abs(A.astype(int) - B.astype(int)).max())

# A6 determinism
cold = os.path.join(a.out, f"cold-{a.version}-{a.mid}.png")
still(a.project, f"{a.version}-{a.short}", a.mid, os.path.abspath(cold), a.scale)
seqdir = os.path.abspath(os.path.join(a.out, "seq"))
os.makedirs(seqdir, exist_ok=True)
for f in glob.glob(seqdir + "/*"): os.remove(f)
run(["npx", "remotion", "render", f"{a.version}-{a.short}", seqdir, "--sequence", "--image-format=png",
     f"--frames={a.mid-5}-{a.mid+5}", f"--scale={a.scale}", "--gl=angle", "--concurrency=1",
     f"--browser-executable={BX}", "--log=error"], a.project)
files = sorted(glob.glob(seqdir + "/*.png"))
warm = [f for f in files if f.endswith(f"{a.mid}.png")][0]
C, W = arr(cold), arr(warm)
res["determinism_identical"] = bool(np.array_equal(C, W))
res["determinism_max_absdiff"] = int(np.abs(C.astype(int) - W.astype(int)).max())
res["rgb_sha256_cold"] = hashlib.sha256(C.tobytes()).hexdigest()[:16]
res["rgb_sha256_seq"] = hashlib.sha256(W.tobytes()).hexdigest()[:16]
res["seq_file"] = os.path.basename(warm)
print(json.dumps(res, indent=1))
json.dump(res, open(os.path.join(a.out, "det-loop.json" if a.version == "V1" else f"det-{a.version}.json"), "w"), indent=1)
