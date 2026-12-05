# voronoi-glow

A slowly morphing field of large, horizontally stretched cells. Each cell is a deep indigo
pit that rises to teal toward its borders, and soft teal light glows where cells meet. It is a
single WebGL 2 fragment shader rendered by Remotion. The cell motion was measured from the
reference clip (see *How it was made*).

| Composition | Size | Length | What it is |
|---|---|---|---|
| `V1-voronoi-glow` | 3840×2160, 30 fps | 152 frames (5.067 s) | Matches the reference: look, layout, colours, motion, timing (locked-off camera) |
| `V2-voronoi-glow` | 3840×2160, 30 fps | 152 frames | The same cell field with a **different camera movement**: an eased push-in with a roll |
| `LookDev` | 3840×2160 | 3 stills | Look-development stills (frames 0, 76 and 113 of V1) |

## Install and render

Needs Node 20.19+ or 22.13+ (Node 22 was used). On first render, Remotion downloads its own
Chrome Headless Shell.

```bash
npm ci

# 4K (full resolution)
npx remotion render V1-voronoi-glow out/V1-voronoi-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-voronoi-glow out/V2-voronoi-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p

# 1080p (how the delivered MP4s were made)
npx remotion render V1-voronoi-glow out/03-V1-voronoi-glow.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p

# a single 4K frame
npx remotion still V1-voronoi-glow out/frame76.png --frame=76 --scale=1 --gl=angle

# preview
npx remotion studio
```

`--gl=angle` is required: the shader is WebGL 2. `remotion.config.ts` sets the same renderer,
PNG intermediate frames and, only if it exists, a sandbox-specific browser path. On a normal
machine that path does not exist and Remotion uses its own browser.

### Render time (4 CPU cores, software GL, no GPU)

| Output | Per frame | Whole video (152 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | ~1.5 s | ~3.8 min |
| 4K (`--scale=1`), estimated from 10 measured 4K frames (ZIP test) | ~2.1 s | ~5.2 min |

The shader always runs at 4K. `--scale=0.5` only downsamples the result. With a GPU it is much
faster.

## What Version 2 changes, and why

**Change: the camera movement.** V1 is locked off, as in the reference. V2 slowly pushes in
from 1.12× to 1.55× while rolling from −7° to +11° and drifting toward the upper right, with
cubic ease-in-out over the whole clip.

- **Why camera movement:** the design is a spatial field of cells, so a camera move through it
  reads immediately as "the same world, seen differently". The palette is already a single,
  tightly measured indigo-to-teal ramp, and a recolour would read as a different design.
  Because the field is stretched horizontally, the roll is clearly visible: the cells tilt.
- **Same design:** cells, motion, timing, colours and every look setting are shared. Only
  `camera` differs (`CAMERA_STATIC` vs `CAMERA_PUSH_ROLL`). The camera only zooms in, so it
  never reveals areas outside the measured field.

## Where to change things

| What | File |
|---|---|
| Duration, frame rate, size | `src/config.ts` (`DURATION_IN_FRAMES`, `FPS`, `WIDTH`, `HEIGHT`) |
| Colours (luminance→colour ramp, sampled from the reference) | `src/config.ts` (`RAMP`) |
| V2 camera: zoom, roll, drift | `src/config.ts` (`CAMERA_PUSH_ROLL`) |
| Look: exposure, optional border line and glow band (off: `ridgeGain`, `ridgeSharp` = 0), haze (`smoothK`), smoky mottling, wispy variation along borders, border bend (curved arcs), warp, dust specks, grain, vignette | `src/look.ts` (shared by V1 and V2) |
| Cell positions, sizes (weights) and timing per frame; brightness-model shape | `src/data/cell-track.json` (produced by the scripts below) |
| The shader itself | `src/shaders/cells.ts` |

There are 10 cells (seeds) in the data. The number of dust specks and their lifetime are
`N_SPECKS` and `SPECK_LIFE` in `src/shaders/cells.ts`. To change the timing, map `frame` to
another index in `src/scenes/Cells.tsx`.

## How it was made

1. `scripts/fit-cells.py` fits an anisotropic, multiplicatively weighted Voronoi brightness
   model to the reference, frame by frame at 30 fps: 10 seeds with x, y and a weight each. It
   uses a repulsion penalty against clustering, temporal smoothing, and brings in a seed when
   a new dark cell centre appears in the reference with no seed near it (`--tail F` refits only
   the frames from F on, continuing an earlier fit).
2. `scripts/retime-24.py` fixes the timing. The reference is 24 fps footage in a 60 fps file
   (frames repeat 2, 3, 2, 3…), so a 30 fps sampling shows some source frames twice and skips
   others, and a track fitted on it steps unevenly. The script detects the 122 real source
   frames, keeps one value per source frame and resamples at the true 30 fps times with
   Catmull-Rom interpolation, with light smoothing (σ 1.5 source frames) against fit noise:
   `python3 scripts/retime-24.py refs/voronoi-ref.mp4 src/data/cell-track.json seeds --smooth 1.5`
3. `scripts/fix-seed-jumps.py` (run after the retime) turns each seed relocation into a smooth
   event: the old cell shrinks away over 16 frames, the seed moves while its weight is at the
   minimum (so the move is never seen), and the new cell grows in over 20 frames. Relocations in
   the first 10 frames are the fit settling in, so those seeds are held at their settled value.
   It also extrapolates the first and last frames; the reference ends on a black frame.
   Finally it merges near-coincident seeds: the fit sometimes parks a seed on top of another,
   and two such seeds draw a false border that sweeps across the cell whenever their weights
   cross (a visible pop). As a pair comes within 0.18 the weaker one fades out and the stronger
   takes the larger weight, which looks like one cell.
4. The shader re-creates the field from that data. The darkening comes from a smooth-minimum
   distance (rounded crests), so the light where cells meet is a soft, wide glow with no
   visible line or streak. The shader can also draw a thin core line and a narrower glow band
   along each border; both are switched off (`ridgeGain` and `ridgeSharp` are 0 in
   `src/look.ts`) and the exposure raised to keep the reference's brightness. A low-frequency bend curves the borders into
   long arcs. It adds mottling, a gentle domain warp, a few short-lived dust specks (hashed
   positions, no randomness), grain, and a ±1/255 dither. It computes everything in fp32
   in one pass, so there are no 8-bit intermediate buffers to band.

Re-running the fit needs the reference clip at `refs/voronoi-ref.mp4`, which is not included,
plus Python with numpy, scipy and Pillow.

## Determinism

Every value comes from `useCurrentFrame()` and the data file. There is no `Math.random()`, no
own clock and no state driving the visuals. The noise is a fixed hash of position and time. A
frame rendered on its own matches the same frame in a full render byte for byte (checked; see
the QC report).
