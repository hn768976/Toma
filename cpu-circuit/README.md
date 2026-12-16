# cpu-circuit — Remotion project (V1 + V2, 4K compositions)

A processor on a dark, glossy circuit board. Blue traces with 45° bends run out from the chip,
carry travelling light pulses and occasional pink-red sparks, and end in vias. Blue glints shimmer
on the raised slabs, and depth of field is shallow. 20.00 s (600 frames at 30 fps).

All geometry (board layout, trace routing, chip), textures and lighting are procedural and seeded
(three.js r187 + pmndrs `postprocessing`). There are no external assets, fonts, models or images.

| Composition | Size | Frames | What it is |
|---|---|---|---|
| `V1-cpu-circuit` | 3840×2160, 30 fps | 600 | Matches the reference: push-in that eases out by ~7 s, then a slow creep |
| `V2-cpu-circuit` | 3840×2160, 30 fps | 600 | Same scene and look, **different camera movement**: a continuous 90° orbit |
| `LookDev-cpu-circuit` | 3840×2160 | 3 | The three look-dev moments (0 s, 10 s, 5 s) as stills |

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+. The versions of every package are pinned in `package.json` and
`package-lock.json`.

## Render at 4K (full resolution)

```bash
npx remotion render V1-cpu-circuit out/V1-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-cpu-circuit out/V2-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame as a still (quick test):

```bash
npx remotion still V1-cpu-circuit out/v1-frame300-4k.png --frame=300 --scale=1 --gl=angle
```

1080p (how the delivered MP4s were made):

```bash
npx remotion render V1-cpu-circuit out/03-V1-cpu-circuit.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

The canvas renders at `composition size × --scale`, so `--scale=1` gives real 4K. Blur sizes
(bloom, depth of field) and grain are scaled by resolution, so 1080p and 4K look the same.

## V2 revision (`V2rev-cpu-circuit`)

A revised version of V1 with the same camera path (push-in, then slow drift), navy palette, shallow
depth of field and composition (20 s, 600 frames, 3840×2160, 30 fps). Source: `src/v2/` (scene
and look; the board layout is V1's, so the composition is identical). V1 (`V1-cpu-circuit`) is
unchanged.

Render the full 4K video:

```bash
npx remotion render V2rev-cpu-circuit out/03-V2-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame (the delivered still is frame 330):

```bash
npx remotion still V2rev-cpu-circuit out/03-V2-cpu-circuit.png --frame=330 --scale=1 --gl=angle
```

720p preview (Remotion cannot stitch a video at a non-integer scaled size, so render a PNG
sequence at 1280×720 and encode it with ffmpeg):

```bash
npx remotion render V2rev-cpu-circuit out/seq --sequence --image-format=png --scale=0.3333333333 --gl=angle
ffmpeg -framerate 30 -i out/seq/element-%03d.png -c:v libx264 -crf 18 -pix_fmt yuv420p out/03-V2-cpu-circuit-720p.mp4
```

What changed from V1:
- Chip lid: a dark, finely brushed heat spreader with a faint embossed square, small etched
  generic lettering and a pin-1 dot; rounded bevelled edges that catch the light; a soft reflection
  that slides slowly across the top over the clip.
- Data flow: light pulses travel along the traces, toward and away from the chip, each a bright
  round head with a short fading tail, on seeded staggered timings (no shared surge, so activity is
  steady but never a synchronised wave). Traces keep a minimum on-screen width (energy-preserving),
  so they do not break into dashes at 720p. A few small static glowing nodes sit at trace bends.
- The floating sparkle dots and blue glint patches are gone; only a sparse handful of soft
  out-of-focus specks remain far behind the chip.
- Board detail: components have shaded bevel edges and subtle surface texture; pin rows on some
  components; tiny solder pads at trace ends and next to components.
- A faint cool cyan-blue edge light and soft glow around the chip package; a cool rim light from
  behind; a light cool haze over the far board.
- The defocused foreground no longer washes out to grey (the near-field blur is scaled to 40 %;
  the far blur is V1's).

Where to change things (V2): everything V2-specific is in `src/v2/look.ts` (pulse brightness,
length and count, node count, edge light, haze, specks, near blur) and `src/v2/scene.ts`;
the board layout, palette and camera path are V1's (`src/config.ts`).

### 04 revision (`V2rev-orbit-cpu-circuit`)

The same revised circuit (chip surface, pulses, nodes, board detail, edge light, look) with V2's
camera move: a continuous ~90° orbit around the chip instead of the push-in. The key, front and rim
lights and the low wall light turn with the camera, so the lighting matches the push-in view at
every angle (`orbit` option of `makeCircuitBuilderV2`).

```bash
npx remotion render V2rev-orbit-cpu-circuit out/04-V2-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion still V2rev-orbit-cpu-circuit out/04-V2-cpu-circuit.png --frame=300 --scale=1 --gl=angle
```

## Version 2: what changes and why

**V2 changes the camera movement only.** V1 pushes in toward the chip from far away, eases out by
about 7 s and then creeps. V2 instead makes one continuous orbit of about 90° around the chip
(azimuth −40° → +50°) at roughly the hold distance, rising slightly. The board, chip, traces,
pulses, palette and look are identical (`src/Root.tsx` builds both from the same
`makeCircuitBuilder`, with `CAMERA_V1` or `CAMERA_V2`).

Why camera movement: the shot is built around a single hero object in the centre of a
radially routed board. Orbiting it shows the chip's rim, its tabs and the trace fans from
changing sides, and the change is obvious at a glance. The blue-on-black palette is the
signature of this kind of shot, so a palette swap would lose more of the concept.

## Where to change things

| What | File |
|---|---|
| Duration, frame rate, size | `src/config.ts` (`DURATION_IN_FRAMES`, `FPS`, `WIDTH`, `HEIGHT`) |
| Colours | `src/config.ts` (`PALETTE`) |
| Counts: slabs, buses, stray traces, glints, board size, seed | `src/config.ts` (`BOARD`) |
| Pulse speed, pulses per trace, spark share | `src/config.ts` (`TIMING`) |
| Camera paths (V1 push-in, V2 orbit) and lens | `src/config.ts` (`CAMERA_V1`, `CAMERA_V2`, `CAMERA_FOV`) |
| Look: exposure, tone mapping, bloom, depth of field, vignette, grain, fog, glow strengths | `src/look.ts` |
| Trace look (dark etched metal `traceMetal`, faint blue edge `traceBase`), pulse brightness and tails (`pulseGain`, 6–10×) | `src/config.ts`, `src/look.ts`, trace shader in `src/scene.ts` |
| Sparkle glints (count, size, HDR gain) | `src/config.ts` (`BOARD.sparkles`), `src/look.ts` (`sparkleGain`, `sparkleSize`) |
| Black-level rise over the push-in (lift scale from 0 s to 7 s) | `src/look.ts` (`liftRamp`) |
| Geometry, trace shader, materials, lights | `src/scene.ts` |
| Post chain (half-float HDR → DoF → mipmap bloom → AgX → grain → dither) | `src/engine/post.ts` |

## Determinism

Every value comes from the frame number: no `Math.random()` (seeded `mulberry32`; the board
layout is computed once at module load from `BOARD.seed`), no `requestAnimationFrame`,
`useFrame`, `Date.now()` or `useState`, no temporal effects. Pulses and flicker are pure
functions of `frame / fps` inside the trace shader. A frame rendered on its own is byte-identical
to the same frame in a sequential render (checked; see the QC report).

The project uses three.js directly (`src/engine/Stage.tsx`) instead of `<ThreeCanvas>`, because a
pmndrs post chain under React-Three-Fiber would need `useFrame`, which is not allowed.

## Render times (this machine: 4 vCPU, no GPU, SwiftShader WebGL via `--gl=angle`)

| Output | Measured / estimated |
|---|---|
| 1080p (`--scale=0.5`), full 600-frame render | **measured 11 m 57 s – 13 m 52 s ≈ 1.2–1.4 s/frame** (with the sparkle layer) (default concurrency, PNG intermediates) |
| 4K (`--scale=1`) | estimated **4–5 s/frame ≈ 40–50 min** for all 600 frames on this machine (about 4× the pixels of 1080p; the rack scene measured 5.4 s/frame at 4K under load) |
| One 4K still (`remotion still`, cold) | ~8.7 s including browser start-up |

On a machine with a real GPU (`--gl=angle` on hardware), expect several times faster.

## Tools

- `scripts/measure-look.py`: look metrics for a frame (numpy + Pillow).
- `scripts/lookdev.sh <reference.mp4>`: renders the 3 look-dev stills and writes
  `lookdev/compare-*.png` (reference | ours | difference) and a metric table.
