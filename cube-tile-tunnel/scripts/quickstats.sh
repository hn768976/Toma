#!/usr/bin/env bash
# Low-res full render of a composition + look stats over 10 frames vs the reference.
# usage: scripts/quickstats.sh <CompositionId> <reference.mp4>
set -e
cd "$(dirname "$0")/.."
LOCAL=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
[ -z "$REMOTION_BROWSER_EXECUTABLE" ] && [ -x "$LOCAL" ] && export REMOTION_BROWSER_EXECUTABLE=$LOCAL
COMP=$1; REF=$2
mkdir -p out/quick
[ -n "$SKIP_RENDER" ] || npx remotion render $COMP out/quick/$COMP.mp4 --scale=0.25 --gl=angle --codec=h264 --crf=14 --log=error --image-format=jpeg --jpeg-quality=95 >/dev/null
N=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of default=nw=1:nk=1 out/quick/$COMP.mp4)
FR=$(python3 -c "n=$N; print(','.join(str(int(i*n/10)) for i in range(10)))")
python3 scripts/measure-look.py --video $REF --frames $FR --json out/quick/ref.json >/dev/null
python3 scripts/measure-look.py --video out/quick/$COMP.mp4 --frames $FR --json out/quick/mine.json >/dev/null
python3 - <<'PY'
import json
r=json.load(open('out/quick/ref.json'))['mean']; m=json.load(open('out/quick/mine.json'))['mean']
for k in r:
    d=m[k]-r[k]; rel=d/abs(r[k])*100 if abs(r[k])>1e-6 else float('nan')
    print(f"{k:22s} ref {r[k]:9.3f}  mine {m[k]:9.3f}  ({rel:+6.1f}%)")
PY
