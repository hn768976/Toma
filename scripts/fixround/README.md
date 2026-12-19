# Fix-round delivery pipeline (`scripts/fixround/`)

Scripts that produce the deliverables of `fixround/SPEC.md` section 4 for the `_v2` clips.
Every script prints its usage when run without arguments, accepts absolute or relative paths,
and overwrites its own output (safe to re-run). Remotion is always run from inside the project
folder, so `remotion.config.ts` (ANGLE, local Chromium, PNG intermediates) applies. Bash scripts
infer the project from the id (`*coin*` -> `coin-growth-arrows`, `*cyber*` -> `cyber-alert-windows`);
override with `--project <dir>`.

| Script | What it does |
|---|---|
| `render_stills_1fps.sh <id> <dir> [--scale 0.25] [--frames 0,30]` | one still per second (f0000.png, f0030.png, ...), sequential, skips existing |
| `sheet.py --ref <ref.mp4> --v2 <mp4\|stills dir> --out <png>` | ref \| v2 contact sheet, 1 fps, time-stamped, equal tile sizes |
| `triptych.py --ref <ref.mp4> --frame 240 --pathtraced <png> --raster <png> --out <png>` | ref \| path-traced \| raster, equal heights, labelled |
| `still_4k.sh <id> <frame> --name <video-name> [--out-dir ...]` | full-size PNG still named like its video, size verified |
| `preview_720p.sh <id> <out.mp4> [--frames a-b]` | 1280x720 H.264 crf 18 yuv420p preview, size verified/fixed, s/frame + `<out>.json` |
| `determinism_check.sh <id> <frame> <out.json> [--scale 0.5]` | warm sequence frame vs cold single still, pixel-identical, JSON (+diff png) |
| `review_pack.sh <dir> --clip <name> --ref .. --v2 .. --still .. [--crop x,y,w,h] [--extra f]` | 6 ref \| v2 pairs at 960 px, 100% 4K crops, overview, REVIEW_BRIEF.md |
| `package_project.sh <project> <out.zip> <id>[@frame]... [--compare]` | zip whole project (no node_modules/.git/out/renders/ref clips), fresh extract + `npm ci` + one still per id |

Helpers: `_common.sh` (project/bundle/composition info), `_frames.py` (frame grabbing, labels),
`_review_pack.py` (worker for review_pack.sh). Requirements: node/npm, ffmpeg/ffprobe, python3 with
numpy + Pillow, `zip`/`unzip`, `bc`.

## Final delivery, in order

Run from `/home/user/Toma`. `F=scripts/fixround`, `OUT=deliverables/fixround`, `Q=qc/fixround`.
Clip names follow the existing deliverables: 01 V1 cyber, 02 V2 cyber, 03 V1 coin, 04 V2 coin.
Renders are heavy: run one at a time.

```bash
F=scripts/fixround; OUT=deliverables/fixround; Q=qc/fixround; mkdir -p $OUT $Q

# 1. Sheets: before full videos exist, from 1-fps stills (quarter scale is enough for a sheet)
$F/render_stills_1fps.sh V1-coin-growth-arrows_v2  $Q/stills/coin-v1  --scale 0.25
$F/render_stills_1fps.sh V1-cyber-alert-windows_v2 $Q/stills/cyber-v1 --scale 0.25
python3 $F/sheet.py --ref refs/coins_ref.mp4 --v2 $Q/stills/coin-v1  --out $OUT/sheet-coins-v1-ref-vs-v2.png
python3 $F/sheet.py --ref refs/cyber_ref.mp4 --v2 $Q/stills/cyber-v1 --out $OUT/sheet-cyber-v1-ref-vs-v2.png
#    (same for V2-*_v2; once the 720p previews exist, pass the mp4 as --v2 instead of the folder)

# 2. Triptychs: path-traced ground truth (Still comps, ~960x540) + raster 4K still of frame 240
$F/still_4k.sh Pathtrace-coin  0 --name pathtrace-coin  --out-dir $Q
$F/still_4k.sh Pathtrace-cyber 0 --name pathtrace-cyber --out-dir $Q
$F/still_4k.sh V1-coin-growth-arrows_v2  240 --name raster-coin-f240  --out-dir $Q
$F/still_4k.sh V1-cyber-alert-windows_v2 240 --name raster-cyber-f240 --out-dir $Q
python3 $F/triptych.py --ref refs/coins_ref.mp4 --frame 240 --pathtraced $Q/pathtrace-coin.png \
  --raster $Q/raster-coin-f240.png --out $OUT/triptych-coins.png
python3 $F/triptych.py --ref refs/cyber_ref.mp4 --frame 240 --pathtraced $Q/pathtrace-cyber.png \
  --raster $Q/raster-cyber-f240.png --out $OUT/triptych-cyber.png

# 3. 4K stills at the peak, named like the videos (coins ~f240, warnings ~f270)
$F/still_4k.sh V1-cyber-alert-windows_v2 270 --name 01-V1-cyber-alert-windows_v2 --out-dir $OUT
$F/still_4k.sh V2-cyber-alert-windows_v2 270 --name 02-V2-cyber-alert-windows_v2 --out-dir $OUT
$F/still_4k.sh V1-coin-growth-arrows_v2  240 --name 03-V1-coin-growth-arrows_v2  --out-dir $OUT
$F/still_4k.sh V2-coin-growth-arrows_v2  240 --name 04-V2-coin-growth-arrows_v2  --out-dir $OUT

# 4. 720p previews (same base name as the still); prints s/frame, writes <mp4>.json
$F/preview_720p.sh V1-cyber-alert-windows_v2 $OUT/01-V1-cyber-alert-windows_v2.mp4
$F/preview_720p.sh V2-cyber-alert-windows_v2 $OUT/02-V2-cyber-alert-windows_v2.mp4
$F/preview_720p.sh V1-coin-growth-arrows_v2  $OUT/03-V1-coin-growth-arrows_v2.mp4
$F/preview_720p.sh V2-coin-growth-arrows_v2  $OUT/04-V2-coin-growth-arrows_v2.mp4
#    optional technical QC + final sheets from the real videos:
python3 scripts/qc_video.py $OUT/03-V1-coin-growth-arrows_v2.mp4 --ref refs/coins_ref.mp4
python3 $F/sheet.py --ref refs/coins_ref.mp4 --v2 $OUT/03-V1-coin-growth-arrows_v2.mp4 \
  --out $OUT/sheet-coins-v1-ref-vs-v2.png

# 5. Determinism (each comp, a frame deep in the animation; exit 1 = not identical)
for c in V1-coin-growth-arrows_v2 V2-coin-growth-arrows_v2; do $F/determinism_check.sh $c 240 $Q/det-$c.json; done
for c in V1-cyber-alert-windows_v2 V2-cyber-alert-windows_v2; do $F/determinism_check.sh $c 270 $Q/det-$c.json; done

# 6. Review pack for a FRESH reviewer agent (then: "Read <dir>/REVIEW_BRIEF.md, write <dir>/review.md")
$F/review_pack.sh $Q/review-pack \
  --clip coins-v1 --ref refs/coins_ref.mp4 --v2 $OUT/03-V1-coin-growth-arrows_v2.mp4 \
    --still $OUT/03-V1-coin-growth-arrows_v2.png --extra $OUT/sheet-coins-v1-ref-vs-v2.png --extra $OUT/triptych-coins.png \
  --clip cyber-v1 --ref refs/cyber_ref.mp4 --v2 $OUT/01-V1-cyber-alert-windows_v2.mp4 \
    --still $OUT/01-V1-cyber-alert-windows_v2.png --extra $OUT/sheet-cyber-v1-ref-vs-v2.png --extra $OUT/triptych-cyber.png
#    add --clip coins-v2 / cyber-v2 blocks the same way; add --crop x,y,w,h if the auto hero crops miss.
#    Fix everything the review finds, re-run 1-6 for the changed clip, copy review.md to $OUT/review.md.

# 7. Project zips (whole project, verified by fresh extract + npm ci + one 4K still per comp)
$F/package_project.sh coin-growth-arrows  $OUT/coin-growth-arrows-project.zip \
  V1-coin-growth-arrows_v2@240 V2-coin-growth-arrows_v2@240
$F/package_project.sh cyber-alert-windows $OUT/cyber-alert-windows-project.zip \
  V1-cyber-alert-windows_v2@270 V2-cyber-alert-windows_v2@270
#    add --compare to also require the still to be pixel-identical to one from the live project.
```

Notes
- `render_stills_1fps.sh` and every render use one Chromium at a time; nothing runs in parallel.
- `sheet.py` draws seconds without a still as red "not rendered" tiles (partial sheets are fine).
- `preview_720p.sh`: 3840 x 1/3 = 1280 exactly. If a scale would give a non-integer size
  (Remotion rejects that), it renders at 0.5 and resizes with Lanczos; the JSON says `lanczos_fixed`.
- `package_project.sh` excludes the reference clips by name (`*ref*.mp4`) and by SHA-256 against
  `refs/`; it lists any other video it keeps, so check that list.
