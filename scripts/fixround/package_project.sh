#!/usr/bin/env bash
# Zip the WHOLE Remotion project folder for 4K rendering, then prove the zip works.
#
# Included: everything in the project (src/, public/ assets, models/, package.json + package-lock.json,
#   remotion.config.ts, tsconfig, README/LICENSE, lookdev/, scripts/, .agents/.claude skill folders).
# Excluded: node_modules/, .git/, out/, renders/, build/, __pycache__/, *.log, any video under a
#   render-ish folder, and the reference clips (anything named *ref*.mp4/mov, plus any file whose
#   SHA-256 equals a file in <repo>/refs/).
# Verify (unless --no-verify): extract into a fresh temp dir, `npm ci`, and render one full-size
#   still of each given composition (default frame = middle of the comp; `id@frame` to choose) from
#   the EXTRACTED copy; with --compare the same still is rendered from the live project and must be
#   pixel-identical. Writes <zip>.verify.json. Idempotent: rebuilds the zip from scratch.
#
# Usage: package_project.sh <project-dir> <out.zip> [comp-id[@frame] ...] [--no-verify] [--compare]
#                           [--keep] [--scale 1]
#   e.g. package_project.sh coin-growth-arrows deliverables/fixround/coin-growth-arrows-project.zip \
#          V1-coin-growth-arrows_v2@240 V2-coin-growth-arrows_v2@240
set -euo pipefail
source "$(dirname "$0")/_common.sh"
[[ $# -ge 2 ]] || { sed -n '2,/^set -euo/p' "$0" | sed '$d'; exit 1; }
proj=$1; zipf=$(abspath "$2"); shift 2
comps=(); verify=1; compare=0; keep=0; scale=1
while [[ $# -gt 0 ]]; do case $1 in
  --no-verify) verify=0; shift;; --compare) compare=1; shift;; --keep) keep=1; shift;;
  --scale) scale=$2; shift 2;; --*) die "unknown arg $1";; *) comps+=("$1"); shift;; esac; done
[[ -d $proj ]] || proj="$FR_ROOT/$proj"
proj=$(cd "$proj" && pwd); name=$(basename "$proj")
[[ -f $proj/package.json && -f $proj/package-lock.json && -f $proj/remotion.config.ts ]] \
  || die "$proj lacks package.json / package-lock.json / remotion.config.ts"
[[ $verify -eq 0 || ${#comps[@]} -gt 0 ]] || die "give at least one composition id to verify (or --no-verify)"
mkdir -p "$(dirname "$zipf")"
tmp=$(mktemp -d); [[ $keep -eq 1 ]] || trap 'rm -rf "$tmp"' EXIT

# ---- file list ------------------------------------------------------------------------------
python3 - "$proj" "$FR_ROOT/refs" "$tmp/list.txt" <<'PY'
import hashlib, os, re, sys
proj, refs, out = sys.argv[1:]
parent = os.path.dirname(proj)
def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()
ref_sizes = {}
if os.path.isdir(refs):
    for f in os.listdir(refs):
        p = os.path.join(refs, f)
        if os.path.isfile(p):
            ref_sizes.setdefault(os.path.getsize(p), set()).add(sha(p))
SKIP_DIRS = {"node_modules", ".git", "out", "renders", "render", "build", "__pycache__", ".cache", "refs"}
VIDEO = (".mp4", ".mov", ".mkv", ".webm", ".m4v")
keep, dropped = [], []
for root, dirs, files in os.walk(proj, followlinks=False):
    rel = os.path.relpath(root, proj)
    for d in list(dirs):
        if d in SKIP_DIRS:
            dropped.append(os.path.normpath(os.path.join(rel, d)) + "/")
            dirs.remove(d)
        elif os.path.islink(os.path.join(root, d)):
            keep.append(os.path.relpath(os.path.join(root, d), parent))  # store the symlink itself (zip -y)
            dirs.remove(d)
    for f in files:
        p = os.path.join(root, f)
        r = os.path.relpath(p, proj)
        low = f.lower()
        if low.endswith((".log", ".pyc")) or f == ".DS_Store":
            dropped.append(r); continue
        if low.endswith(VIDEO) and ("ref" in low or "render" in rel or "tmp" in low):
            dropped.append(r); continue
        if not os.path.islink(p) and os.path.getsize(p) in ref_sizes and sha(p) in ref_sizes[os.path.getsize(p)]:
            dropped.append(r + " (identical to a reference clip)"); continue
        keep.append(os.path.relpath(p, parent))
open(out, "w").write("\n".join(sorted(keep)) + "\n")
print(f"{len(keep)} files kept; excluded: " + ", ".join(sorted(dropped)[:20]) + (" ..." if len(dropped) > 20 else ""))
vids = [k for k in keep if k.lower().endswith(VIDEO)]
if vids:
    print("NOTE: videos included as project assets:", vids)
PY
rm -f "$zipf"
(cd "$(dirname "$proj")" && zip -q -y "$zipf" -@ < "$tmp/list.txt")
echo "zip: $zipf ($(du -h "$zipf" | cut -f1), $(unzip -Z1 "$zipf" | wc -l) entries)"
unzip -Z1 "$zipf" > "$tmp/entries.txt"   # (no `unzip | grep -q`: SIGPIPE + pipefail = false failure)
for must in package.json package-lock.json remotion.config.ts src/ public/; do
  grep -q "^$name/$must" "$tmp/entries.txt" || die "zip is missing $must"
done
if grep -Eq "/(node_modules|\.git|out)/" "$tmp/entries.txt"; then die "zip contains excluded folders"; fi
[[ $verify -eq 1 ]] || { echo "verify skipped"; exit 0; }

# ---- verify: fresh extract + npm ci + one still per composition ------------------------------
x="$tmp/extract"; mkdir -p "$x"
unzip -q "$zipf" -d "$x"
cd "$x/$name"
echo "npm ci in $x/$name ..."
t0=$(date +%s)
npm ci --no-audit --no-fund --loglevel=error > "$tmp/npm-ci.log" 2>&1 || { tail -30 "$tmp/npm-ci.log"; die "npm ci failed"; }
echo "npm ci ok ($(( $(date +%s) - t0 ))s)"
npx remotion bundle --out-dir="$tmp/bundle" --log=error >/dev/null || die "bundle of extracted project failed"
results=()
for c in "${comps[@]}"; do
  id=${c%@*}; fr=; [[ $c == *@* ]] && fr=${c#*@}
  read -r fps cw ch n < <(comp_info "$tmp/bundle" "$id" "$x/$name")
  fr=${fr:-$(( n / 2 ))}
  png="$tmp/still-$id-$fr.png"
  npx remotion still "$tmp/bundle" "$id" "$png" --frame="$fr" --scale="$scale" --gl=angle --log=error >/dev/null \
    || die "still render failed for $id from the extracted project"
  ref=
  if [[ $compare -eq 1 ]]; then
    ref="$tmp/live-$id-$fr.png"
    (cd "$proj" && npx remotion still "$id" "$ref" --frame="$fr" --scale="$scale" --gl=angle --log=error >/dev/null)
  fi
  results+=("$id|$fr|$png|$ref|$cw|$ch")
done
python3 - "$zipf" "$scale" "${results[@]}" <<'PY'
import hashlib, json, sys
import numpy as np
from PIL import Image
zipf, scale, items = sys.argv[1], float(sys.argv[2]), sys.argv[3:]
out = {"zip": zipf, "npm_ci": "ok", "stills": []}
ok = True
for it in items:
    cid, fr, png, ref, cw, ch = it.split("|")
    a = np.asarray(Image.open(png).convert("RGB"))
    exp = [round(int(cw) * scale), round(int(ch) * scale)]
    r = {"composition": cid, "frame": int(fr), "size": [a.shape[1], a.shape[0]], "expected": exp,
         "mean_luma": round(float(a.mean()), 2), "sha256": hashlib.sha256(a.tobytes()).hexdigest()[:16]}
    r["ok"] = bool(r["size"] == exp and a.std() > 1.0)  # right size and not a blank frame
    if ref:
        b = np.asarray(Image.open(ref).convert("RGB"))
        r["identical_to_live_project"] = bool(a.shape == b.shape and np.array_equal(a, b))
        r["ok"] = r["ok"] and r["identical_to_live_project"]
    ok = ok and r["ok"]
    out["stills"].append(r)
out["ok"] = ok
json.dump(out, open(zipf + ".verify.json", "w"), indent=1)
print(json.dumps(out, indent=1))
sys.exit(0 if ok else 1)
PY
if [[ $keep -eq 1 ]]; then echo "kept work dir: $tmp"; fi
