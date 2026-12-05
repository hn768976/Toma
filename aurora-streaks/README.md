# aurora-streaks

An abstract aurora curtain: soft vertical rays of royal blue to cyan light rising from a
moving lower edge over a dark slate sky. It is a single WebGL 2 fragment shader rendered by
Remotion. The curtain's motion was measured from the reference clip (see *How it was made*).

| Composition | Size | Length | What it is |
|---|---|---|---|
| `V1-aurora-streaks` | 3840×2160, 30 fps | 152 frames (5.067 s) | Matches the reference: look, layout, colours, motion, timing |
| `V2-aurora-streaks` | 3840×2160, 30 fps | 152 frames | Same curtain, motion and light, in a **different colour palette** ("boreal") |
| `LookDev` | 3840×2160 | 3 stills | Look-development stills (frames 0, 76 and 113 of V1) |

## Install and render

Needs Node 20.19+ or 22.13+ (Node 22 was used). On first render, Remotion downloads its own
Chrome Headless Shell.

```bash
npm ci

# 4K (full resolution)
npx remotion render V1-aurora-streaks out/V1-aurora-streaks-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-aurora-streaks out/V2-aurora-streaks-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p

# 1080p (how the delivered MP4s were made)
npx remotion render V1-aurora-streaks out/01-V1-aurora-streaks.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p

# a single 4K frame
npx remotion still V1-aurora-streaks out/frame76.png --frame=76 --scale=1 --gl=angle

# preview
npx remotion studio
```

`--gl=angle` is required: the shader is WebGL 2. `remotion.config.ts` sets the same renderer,
PNG intermediate frames and, only if it exists, a sandbox-specific browser path. On a normal
machine that path does not exist and Remotion uses its own browser.

### Render time (4 CPU cores, software GL, no GPU)

| Output | Per frame | Whole video (152 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | ~1.3 s | ~3.3 min |
| 4K (`--scale=1`), estimated from 10 measured 4K frames (ZIP test) | ~2.1 s | ~5.3 min |

The shader always runs at 4K. `--scale=0.5` only downsamples the result, so a 4K render costs
little more, mainly the larger screenshot and encode. With a GPU it is much faster.

## What Version 2 changes, and why

**Change: the colour palette.** V2 recolours the curtain as a classic northern-lights aurora:
emerald-green lower edge, violet and magenta upper rays, and a violet-to-teal night sky.

- **Why palette:** the reference is a flat, locked-off 2D light field with no depth, so a camera
  angle or move has little to work with and would mostly crop or skew the rays. Colour is the
  defining property of an aurora, and the green/magenta palette is its most recognisable
  alternative.
- **Same design, same light:** every stop of the V2 colour ramp is built at the luminance of the
  matching V1 stop (`atLuminance()` in `src/config.ts`), and exposure, glow, contrast settings
  and texture are shared. The V2 sky is a little lighter (violet night sky), and its saturated
  greens read a little brighter in 8-bit video: measured blacks are ~6 levels and highlights
  ~10–15 levels higher than V1.

## Where to change things

| What | File |
|---|---|
| Duration, frame rate, size | `src/config.ts` (`DURATION_IN_FRAMES`, `FPS`, `WIDTH`, `HEIGHT`) |
| Colours: background (top/mid/bottom), luminance→colour ramp, upper-ray tint, haze colour | `src/config.ts` (`PALETTE_REF` = V1, `PALETTE_BOREAL` = V2) |
| Look: exposure, highlight roll-off, ray contrast, ray density (`rayScale`), fine-ray share, ray drift, halo, under-edge glow, upward fade, shadow saturation, grain, vignette | `src/look.ts` (shared by V1 and V2) |
| Curtain motion and timing (edge height and brightness per frame, two layers) | `src/data/curtain-track.json` (produced by the scripts below) |
| The shader itself | `src/shaders/aurora.ts` |

The ray count is set by `rayScale` (base ray frequency across the width) and the fine comb
(`fineRays`). Timing is set by the per-frame data, so to slow the whole animation down, map
`frame` to a slower index in `src/scenes/Aurora.tsx`.

## How it was made

1. `scripts/fit-curtain.py` fits a two-layer curtain model to the reference, frame by frame
   at 30 fps. Each layer has a lower-edge curve and a brightness curve (10 control points
   each), and its rays lean the way the edge rises. The script then refines all frames in
   parallel, anchored to a smoothed path (`--refine`), with a strong smoothness penalty on each
   edge curve, and keeps edges in the lower part of the frame (`FIT_EDGE_SMOOTH`,
   `FIT_EDGE_MIN`), so rays never fold into crossing arcs.
2. `scripts/fit-gain.py` adds a per-column brightness gain (56 samples per frame) for the
   reference's medium-scale ray clusters.
3. `scripts/smooth-track.py` applies light temporal smoothing and, optionally, spatial smoothing
   of the edge curves.
4. `scripts/retime-24.py` fixes the timing. The reference is 24 fps footage in a 60 fps file
   (frames repeat 2, 3, 2, 3…), so a 30 fps sampling shows some source frames twice and skips
   others, and a curve fitted on it steps unevenly. The script detects the 122 real source
   frames, keeps one value per source frame and resamples at the true 30 fps times with
   Catmull-Rom interpolation, so the curtain moves smoothly at the reference's real speed:
   `python3 scripts/retime-24.py refs/aurora-ref.mp4 src/data/curtain-track.json "layers.*.edge" "layers.*.amp" gain --smooth 3`
5. `scripts/settle-ends.py` replaces the first frames (the fit settling in) and the last frames
   (pulled by the reference's cut to a black end card) with a straight continuation of the
   neighbouring motion, so the curtain does not jump at either end.
6. The shader re-creates the curtain from that data, adds procedural rays (seeded hash noise)
   that drift steadily left at 0.09 frame widths per second (`rayDrift`, measured from the
   reference by cross-correlating horizontal slices; it is the same at every height) and change
   shape slowly, so individual rays persist while they slide,
   maps luminance to colour with a ramp sampled from the reference, and adds grain and a
   ±1/255 dither. It computes everything in fp32 in one pass, so there are no 8-bit
   intermediate buffers to band.

Re-running the fit needs the reference clip at `refs/aurora-ref.mp4`, which is not included,
plus Python with numpy, scipy and Pillow.

## Determinism

Every value comes from `useCurrentFrame()` and the data file. There is no `Math.random()`, no
own clock and no state driving the visuals. The noise is a fixed hash of pixel and frame. A
frame rendered on its own matches the same frame in a full render byte for byte (checked; see
the QC report).
