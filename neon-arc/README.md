# neon-arc

A glowing blue neon arch with a wave that runs along its top. An "eraser" and a
"re-draw" front sweep over it right to left every 5 s. The design is original and
is built entirely in WebGL 2 shaders inside Remotion. It uses no images, no footage
and no fonts.

| Composition | What it is |
|---|---|
| `V1-neon-arc` | Matches the reference: a straight-on view with the same layout, colours and timing. |
| `V2-neon-arc` | The same design and timing, seen from a **different camera angle**: a Dutch angle (the camera is rolled 16° and dropped slightly below the arch), so the arch leans and the two ribbons sit at different heights. |
| `LookDev-start / -middle / -peak` | Look-development stills at 0 s, 1.5 s and 2.5 s. |

Both compositions are 3840×2160 at 30 fps and 302 frames long (10.067 s): two
cycles of 151 frames. The video **loops seamlessly**, so frame 302 equals frame 0.

## Why Version 2 changes the camera angle

The reference is a single-hue graphic, so a palette swap would only change the hue
of the same image. A camera angle change alters the composition at a glance: the
horizon line tilts, the arch leans to one side with mild low-angle perspective, and
the left ribbon drops while the right one rises. Line and glow widths are measured
on screen (`widthComp: 1`), so the lines look exactly as crisp and as soft as in V1. Everything else stays the same, including the shapes,
colours, glow, sweep timing and loop. The design is drawn on a flat plane, and V2
ray-casts each pixel onto that plane (`CAMERA_V2` in `src/look.ts`).

## Install and render

Requires Node 20.19+ or 22.13+.

```bash
npm ci
# 4K finals (full resolution):
npx remotion render V1-neon-arc out/V1-neon-arc-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-neon-arc out/V2-neon-arc-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# 1080p (what was delivered):
npx remotion render V1-neon-arc out/03-V1-neon-arc.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-neon-arc out/04-V2-neon-arc.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still per composition, e.g. to check the install:
npx remotion still V1-neon-arc out/frame.png --frame=75 --scale=1 --gl=angle
npx remotion still V2-neon-arc out/frame-v2.png --frame=75 --scale=1 --gl=angle
# preview / tweak:
npm run dev
```

`--gl=angle` is required, because the scene is WebGL 2. `remotion.config.ts` also
sets ANGLE as the default.

## Where to change things

| What | Where |
|---|---|
| Ring position and size, wave shape (sampled y(x)) | `src/config.ts`: `CIRCLE`, `WAVE_Y`, `WAVE_X0`, `WAVE_DX` |
| Sweep timing (eraser and re-draw fronts), taper softness | `src/config.ts`: `ERASER`, `REDRAW`, `FRONT_SOFTNESS` |
| Length, cycles, fps | `src/config.ts`: `CYCLE_FRAMES`, `CYCLES`, `FPS` |
| Colours (palette ramp from background to core) | `src/look.ts`: `PALETTE_BLUE`. Entry 0 is the background, exactly `#000021`. |
| Glow: core width and brightness, near glow, wide haze, wave softness | `src/look.ts`: `LOOK.ring`, `LOOK.wave` |
| Lavender tint carried by the near glow, frame-edge haze | `src/look.ts`: `LOOK.glowTint`, `LOOK.edgeHaze`, `LOOK.edgeLen` |
| Grain and dither | `src/look.ts`: `LOOK.grain`, `LOOK.dither` |
| V2 camera (pitch, roll, FOV, target, distance, how much line width is kept constant in perspective) | `src/look.ts`: `CAMERA_V2` |

## How it works

`src/gl/renderer.ts` draws in two passes:

1. **Scene pass:** computes the light energy into an RGBA16F (half-float) target. This includes the ring and wave distance fields, a multi-scale glow and the angular sweep mask. A second channel holds the near-glow energy that carries the core's lavender tint.
2. **Final pass:** maps the light through `s = 1 - exp(-E)` and the palette ramp, adds the tint, then grain and a ±1/255 dither. Pixels that receive no light at all get neither, so the flat background stays exactly `#000021`.

Every value is derived from `useCurrentFrame()`, and there's no randomness other than a hash of the pixel and the frame. A frame rendered on its own is therefore byte-identical to the same frame in a full render.

`scripts/measure-look.py` (numpy and Pillow) contains the look measurements used to match the reference.

## Render times

Measured on this build machine (4 vCPU, no GPU: WebGL runs in software through SwiftShader), with nothing else running:

| Composition | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| `V1-neon-arc` (302 frames) | **62 s** (0.20 s/frame) | **~6.5 min** (1.26 s/frame) |
| `V2-neon-arc` (302 frames) | **63 s** (0.21 s/frame) | **~6.7 min** (1.30 s/frame) |

The 4K estimate comes from a measured 30-frame 4K render (frames 0–29), scaled to 302 frames plus the measured
start-up overhead (about 5 s). Each frame costs about 7× its 1080p cost: 4× the pixels, and at 1080p the shader is cheap enough
that fixed per-frame costs dominate. On a machine with a real GPU, renders are several times faster.
