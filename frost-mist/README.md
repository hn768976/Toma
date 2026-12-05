# frost-mist

An original, procedural macro shot of frosted ice with slow, billowing mist and small
twinkling sparkles. It is built in Remotion with a raw WebGL 2 fragment-shader
pipeline and uses no image, video or AI assets.

| Composition | Size | Frames | What it is |
| --- | --- | --- | --- |
| `V1-frost-mist` | 3840×2160, 30 fps | 750 (25.0 s) | The closest match to the reference (cool aqua ice) |
| `V2-frost-mist` | 3840×2160, 30 fps | 750 (25.0 s) | Same shot, with an amethyst/lavender palette |
| `LookDev-frost-mist` | 3840×2160 | 3 | Three look-development moments (start, 12 s peak, end) |
| `LookDev-frost-mist-ice` | 3840×2160 | 1 | The static ice layer only (no mist, no sparkles) |

## Install

Requires Node 20.19+, 22.13+ or 24+.

```bash
npm ci
```

## Preview

```bash
npm run dev
```

## Render at 4K (full composition size)

```bash
npx remotion render V1-frost-mist out/V1-frost-mist-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-frost-mist out/V2-frost-mist-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

The delivered 1080p files used the same command with `--scale=0.5`. The shader draws
at the output resolution, so `--scale=0.5` renders native 1080p rather than
downscaling a 4K frame.

## What Version 2 changes, and why

**The change is the palette only.** The cool aqua ice (`#5A9AB5` to `#F8FCFA`) becomes
amethyst/lavender ice (`#A67CED` to `#FFFBFF`). Each V2 colour has the same luminance as its V1 counterpart.
Everything else is identical, frame for frame: ice relief, mist timing, sparkle timing,
grain and vignette.

Why: the reference is a locked-off macro shot of a flat surface. With no 3D space, a
camera-angle change has nothing to reveal, and a camera move would change the
composition's calm, static character. A palette change keeps every other part of
the look and shows that the look holds up in a different colour.

## Where to change things

- **`src/config.ts`**: colours (`palettes.v1`, `palettes.v2`), counts and timings
  (`sparkles`: slots, twinkle periods, sizes, placement bias, seed; `mist`: evolve
  speed and drift), duration and fps, and the LookDev frames.
- **`src/look.ts`**: every look setting, in tuning order: exposure, light, ice
  texture (crystal grain direction and stretch, crisp veins, fine crinkles, soft streaks,
  relief), mist (atmosphere), sparkle glow, grain (texture) and vignette (lens).
- **`src/mist-guide.ts`**: a coarse 32×18 map, every 0.5 s, of where the mist gathers
  over time. It was measured from the reference's timing with
  `scripts/extract-mist-guide.py` and holds only placement and density numbers, no
  imagery. Replace it or set `mistGuideStrength` to 0 in `look.ts` for free-running
  procedural mist.
- **`src/gl/shaders.ts`**: the GLSL. `ICE_FRAG` is the static ice, rendered once into a
  half-float texture. `MAIN_FRAG` adds the per-frame mist, sparkles, tone, grain and dither.

## Determinism

- Every value derives from `useCurrentFrame()`.
- Random numbers come from a seeded `mulberry32` at module level.
- Nothing runs on a clock.
- Each frame is drawn synchronously inside `delayRender` / `continueRender`.
- The ice is computed in RGBA16F, and the output gets ±1/255 dither (faded out at pure white).
- A frame rendered on its own is byte-identical to the same frame from a full render.

## Render times

These were measured in the build sandbox, which has 4 vCPUs and no GPU (SwiftShader through ANGLE):

| | Per frame | Whole video |
| --- | --- | --- |
| 1080p (`--scale=0.5`), V1 | 0.55 s | 6.8 min (410 s, 750 frames) |
| 1080p (`--scale=0.5`), V2 | 0.54 s | 6.8 min (408 s) |
| 4K (`--scale=1`), measured | 3.29 s (20-frame 4K render: 74 s; one `remotion still`: 12 s including start-up) | |
| 4K estimate for the full video | | about 41 min per version |

A machine with a GPU will be much faster.

## Notes

- `remotion.config.ts` points Remotion at a Playwright headless shell, but only if that
  exact sandbox path exists. On any other machine Remotion uses its own browser.
- No audio. The reference's stock audio was not provided for reuse.
