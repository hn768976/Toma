# ribbed-curtain — Remotion project (V1 + V2)

A seamless 10.03 s loop (301 frames, 30 fps, 3840×2160): a ribbed / fluted glass curtain in
blue-violet light. Light slowly drifts across the ribs and breathes twice per loop.
Everything is a single WebGL 2 full-screen fragment shader driven by `useCurrentFrame()`. There is no
footage, no random state and no clocks.

| Composition | What it is |
|---|---|
| `V1-ribbed-curtain` | Matches the reference as closely as possible (blue-violet palette). |
| `V2-ribbed-curtain` | Same concept, **one change: the palette** (ember / coral instead of blue-violet). |
| `LookDev-ribbed-curtain` | 3-frame still strip (start / mid / dark moment) used for look development. |
| `LoopCheck-ribbed-curtain` | 2 frames: timeline frame 0 and frame 301. They must be identical. |

**Why V2 changes the palette.** The reference's identity is the material and the light: regular
rounded flutes, a soft drifting light pool, and crisp-left / soft-right depth. A warm ember palette
keeps all of that and makes the change obvious at a glance. A camera change would read poorly on a
flat 2D surface, and changing the motion would break the slow breathing rhythm that defines the
clip.

## Install and render (4K)

```bash
npm ci
npx remotion render V1-ribbed-curtain out/V1-ribbed-curtain-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-ribbed-curtain out/V2-ribbed-curtain-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

For the 1080p delivery files use `--scale=0.5` in place of `--scale=1`.
Preview in the studio with `npm run dev`.

> If Remotion cannot download its headless browser (offline or firewalled machines), point it at an
> installed Chrome / Chromium with `--browser-executable=/path/to/chrome`.
> WebGL 2 is required. `--gl=angle` is set in `remotion.config.ts` as well.

## Where to change things

| What | File |
|---|---|
| Colours (palette stops + edge-fringe accent for V1 and V2) | `src/config.ts` → `PALETTE_V1`, `PALETTE_V2` |
| Counts (number of ribs, fine-rib density, width jitter, sway, seed) | `src/config.ts` → `RIBS` |
| Timings (resolution, fps, length, light cycles per loop) | `src/config.ts` → `VIDEO` |
| Look (exposure, light pool, rib shading, softness, glow, grain, vignette) | `src/look.ts` |
| Shader | `src/shader.ts`. Composition wiring is in `src/RibbedCurtain.tsx` and `src/Root.tsx`. |

Keep `cyclesPerLoop` a whole number so the loop stays seamless.

## Determinism

- All motion is a pure function of the frame number. Noise is sampled on a circle in time, so frame
  301 equals frame 0 exactly. Grain and dither use a seeded PCG integer hash. There is no `Math.random`,
  `Date.now`, `requestAnimationFrame` or React state driving the visuals.
- Each frame is drawn inside `useLayoutEffect` behind `delayRender()` / `continueRender()`, with
  `preserveDrawingBuffer` and `gl.finish()`.
- A cold single-frame render is byte-identical to the same frame inside a full render.
- Output dither is ±1/255 (triangular) to prevent banding in the smooth gradients.

## Render time

Measured in a cloud container with **no GPU** (WebGL through ANGLE/SwiftShader software rendering). A machine with a GPU will be much faster.

| | per frame | whole clip (301 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), V1 | 1.18 s | 5.9 min |
| 1080p (`--scale=0.5`), V2 | 1.21 s | 6.0 min |
| 4K (`--scale=1`), estimate | 5.28 s | about 26 min |

The 1080p figures are measured full renders, including bundling and start-up. The 4K figure is (60-frame render − 30-frame render) / 30, measured on V1; V2 costs the same.


## Assets

None: everything is procedural (shader). `public/` is intentionally empty. There is no audio, footage or images.
