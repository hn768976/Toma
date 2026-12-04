#!/bin/bash
# render-times.sh <project> - writes <project>/RENDER-TIMES.md
#  1080p: the measured times of the delivered finals (qc/render-times.txt, scripts/render-finals.sh)
#  4K:    estimated. The same 30 frames (0-29) of V1 are rendered at --scale=1 and --scale=0.5 on
#         the same machine; the full 1080p time is multiplied by that ratio.
set -e
P=$1
export REMOTION_BROWSER_EXECUTABLE=${REMOTION_BROWSER_EXECUTABLE:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
ROOT=/home/user/Toma
cd $ROOT/$P
T=/tmp/rt-$P; rm -rf $T; mkdir -p $T
O="--frames=0-29 --codec=h264 --gl=angle --crf=16 --pixel-format=yuv420p --log=error"
t0=$(date +%s); npx remotion render V1-$P $T/half.mp4 --scale=0.5 $O; t1=$(date +%s)
npx remotion render V1-$P $T/full.mp4 --scale=1 $O; t2=$(date +%s)
H=$((t1 - t0)); F=$((t2 - t1))
CPU=$(nproc)
python3 - "$P" "$H" "$F" "$CPU" <<'EOF'
import sys, re, platform
P, h, f, cpu = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
ratio = f / max(h, 1)
times = {}
for line in open("/home/user/Toma/qc/render-times.txt"):
    m = re.match(r"(\S+\.mp4) (\d+)s", line.strip())
    if m and P in m.group(1): times[m.group(1)] = int(m.group(2))
fmt = lambda s: f"{s // 60} min {s % 60:02d} s"
rows = "\n".join(f"| `{k}` | {fmt(v)} ({v / 301 if 'hud' in P else v / 300:.2f} s/frame) | about {fmt(round(v * ratio))} |" for k, v in sorted(times.items()))
open(f"/home/user/Toma/{P}/RENDER-TIMES.md", "w").write(f"""# Render times

| video | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
{rows}

- **Machine.** A {cpu}-core Linux cloud container with no GPU. WebGL ran in software, through
  Chromium's ANGLE/SwiftShader path (`--gl=angle`).
- **1080p.** Wall-clock times of the delivered finals, rendered with the exact command in the
  README, including bundling and encoding.
- **4K estimate.** Frames 0–29 of V1 were rendered on the same machine at both scales: {h} s at
  1080p and {f} s at 4K, a ratio of {ratio:.2f}. Each 1080p time above is multiplied by that ratio.
- **With a GPU.** On a desktop machine with a GPU (`--gl=angle` on a real GPU, or `--gl=vulkan`)
  expect both to be several times faster.
""")
print(P, "half", h, "full", f, "ratio", round(ratio, 2))
EOF
