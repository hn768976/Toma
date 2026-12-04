# heart-bokeh

Out-of-focus heart-shaped lights on black, seen in a locked-off shot. The lights
fade up and down through three beats:

- layout 1 fades up and down,
- a second arrangement with a bright golden "hero" heart follows,
- layout 1 fades up again.

The design is original and is built entirely in WebGL 2 shaders inside Remotion. It
uses no images, no footage and no fonts.

| Composition | What it is |
|---|---|
| `V1-heart-bokeh` | Matches the reference: the same layouts, red palette and fade timing. |
| `V2-heart-bokeh` | The same design and timing with a different **colour palette**: champagne gold. |
| `LookDev-start / -middle / -peak` | Look-development stills at 2.0 s, 6.2 s and 15.4 s. |

Both compositions are 3840×2160 at 30 fps and 647 frames long (21.567 s; the
reference is 21.563 s). The video does not loop: like the reference, it starts in
black and ends at full brightness.

## Why Version 2 changes the palette

The shot is static, with no camera or subject motion, and its identity is its
colour. A camera move would only reveal that the bokeh is flat. A palette change
reads at a glance while keeping the design identical. V2 re-colours the same
brightness ramp in linear light (`GOLD` / `PALETTE_GOLD` in `src/look.ts`), so every
brightness step and every clipped overlap lands exactly where it does in V1. Dark
areas become deep brown, mid-tones amber and the clipped overlaps cream-white.

## Install and render

Requires Node 20.19+ or 22.13+.

```bash
npm ci
# 4K finals (full resolution):
npx remotion render V1-heart-bokeh out/V1-heart-bokeh-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-heart-bokeh out/V2-heart-bokeh-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# 1080p (what was delivered):
npx remotion render V1-heart-bokeh out/01-V1-heart-bokeh.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-heart-bokeh out/02-V2-heart-bokeh.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still per composition, e.g. to check the install:
npx remotion still V1-heart-bokeh out/frame.png --frame=186 --scale=1 --gl=angle
npx remotion still V2-heart-bokeh out/frame-v2.png --frame=186 --scale=1 --gl=angle
# preview / tweak:
npm run dev
```

`--gl=angle` is required, because the scene is WebGL 2. `remotion.config.ts` also
sets ANGLE as the default.

## Where to change things

| What | Where |
|---|---|
| Hearts: position, size, rotation, brightness, defocus, lobe asymmetry (one row per heart; the asymmetry only shows if `LOOK.lobeAsym` > 0) | `src/config.ts`: `LAYOUT_1`, `LAYOUT_2` |
| Timing: which layout shows when, and the fade (exposure) keyframes | `src/config.ts`: `SEGMENTS` |
| Length, fps | `src/config.ts`: `DURATION_IN_FRAMES`, `FPS` |
| Colours | `src/look.ts`: `PALETTE_RED` (V1, sampled from the reference) and `GOLD` / `PALETTE_GOLD` (V2) |
| Heart shape (squash, bulge, rounding, blunt tip `tipCut`; all neutral = a perfect classic heart), halo, rim, ambient haze, tone curve | `src/look.ts`: `LAYOUT_LOOK` |
| Grain, dither, global edge crispness (`edgeSharpen`) and lopsidedness (`lobeAsym`), highlight lift, how the haze fades with the hearts (`ambientFade`) | `src/look.ts`: `LOOK` |

## How it works

`src/gl/renderer.ts` draws in two passes:

1. **Scene pass:** sums the light energy of every heart into an RGBA16F (half-float) target. Each heart is a perfect, symmetric signed-distance heart (two equal round lobes and a pointed tip), with a defocused edge, a faint inner rim and a little halo, sitting on ambient haze blobs.

   *Heart shape:* the hearts were first fitted to the reference's lopsided lens bokeh (per-heart lobe asymmetry, squash, bulge and a blunt tip). At the client's request they are now perfect, symmetric hearts: `LOOK.lobeAsym = 0`, and `squash 1`, `bulge 0`, `tipCut 0` in `LAYOUT_LOOK`. To bring the fitted lopsided shapes back, set `lobeAsym` to 1 and restore squash 1.128/1.048, bulge 0.055/0.106 and tipCut 0.05/0.05 for layouts 1/2.
2. **Final pass:** applies the shoulder `s = 1 - exp(-toneK * exposure * E)` (plus a small lift of the brightest overlaps), then the palette ramp, so overlapping hearts clip from red through orange to yellow as they do in the reference. It then adds film grain and a ±1/255 dither.

Every value is derived from `useCurrentFrame()`, and there's no randomness other than a hash of the pixel and the frame. A frame rendered on its own is therefore byte-identical to the same frame in a full render.

The layouts and the per-frame exposure were fitted to the reference with a numpy
copy of the shader. `scripts/measure-look.py` (numpy and Pillow) contains the look
measurements used to match it.

## Render times

Measured on this build machine (4 vCPU, no GPU: WebGL runs in software through SwiftShader), with nothing else running:

| Composition | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| `V1-heart-bokeh` (647 frames) | **355 s** (5.9 min, 0.55 s/frame) | **~45 min** (4.2 s/frame) |
| `V2-heart-bokeh` (647 frames) | **353 s** (5.9 min, 0.55 s/frame) | **~41 min** (3.8 s/frame) |

The 4K estimate comes from a measured 30-frame 4K render (frames 300–329), scaled to 647 frames plus the measured
start-up overhead (about 7 s). It was measured before the switch to perfect hearts, when 1080p took 528 s, so it is probably on the high side. Each frame costs about 5× its 1080p cost, because there are 4× the pixels plus larger PNG frames to encode.
On a machine with a real GPU the shader time mostly disappears and renders are several times faster.
