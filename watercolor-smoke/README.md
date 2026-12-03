# watercolor-smoke

Soft sepia watercolour washes on cream paper that slowly bloom and morph in place. It has tide-line
edges, paper grain and pigment granulation, and is a 15-second (450-frame) seamless loop.
Everything is procedural, using two WebGL2 fragment-shader passes with no images, video or textures:
- a domain-warped 4D simplex-noise pigment field on a time circle, in a half-float texture;
- a shading pass for wash colours, edges, paper, grain and dither.

| Composition | What it is | Size | Frames |
| --- | --- | --- | --- |
| `V1-watercolor-smoke` | Version 1: sepia / raw-umber wash on cream paper (closest match) | 3840×2160, 30 fps | 450 |
| `V2-watercolor-smoke` | Version 2: indigo ink on near-neutral paper (the one change) | 3840×2160, 30 fps | 450 |
| `LookDev-watercolor-smoke` | 3 look-development stills (frames 0, 225, 342 of V1) | 3840×2160 | 3 |
| `LoopCheck-V1/V2-watercolor-smoke` | Verification: frame 0 and the frame after the last (must be identical) | 3840×2160 | 2 |

## Install

Requires Node 20.19+ / 22.13+ / 24+.

```bash
npm ci
```

## Render in 4K (3840×2160)

```bash
npx remotion render V1-watercolor-smoke out/V1-watercolor-smoke-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-watercolor-smoke out/V2-watercolor-smoke-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still, for a quick test:

```bash
npx remotion still V1-watercolor-smoke out/V1-frame225-4k.png --frame=225 --scale=1 --gl=angle
```

The 1080p deliverables use the same command with `--scale=0.5`. Preview interactively with `npm run dev`.

**Browser:** Remotion downloads its own Chrome Headless Shell on first render. `remotion.config.ts`
uses a pre-installed Playwright headless shell instead **only if** it exists at the path listed
there (that was needed in the sandbox this was built in, which can't reach the download host).
Otherwise it has no effect.

## Version 2: what changes and why

**V2 changes only the palette.** The same washes, motion, paper texture and timing are painted
in indigo ink instead of sepia. The paper stays a near-neutral off-white (only slightly cooler than
V1's cream), because a blue paper under blue washes stops reading as ink on paper and starts
reading as clouds in a sky. The design is a flat sheet of
paper with no camera, so a camera angle or movement would change little or break the "paper"
illusion. Colour is the strongest lever on a texture like this: the cool ink reads instantly as
different while keeping the same watercolour concept.

## Where to change things

- **Colours:** `src/look.ts`.
  - `PALETTE_V1` / `PALETTE_V2`: `paper` is the lightest, then `wash1`–`wash3`, then `accent`, the deepest pigment.
- **Look:** `src/look.ts`, shared by both versions.
  - `stops` sets where each colour sits on the pigment field.
  - Edges and texture: `contrast`, `edgeDarken`/`rimWidth` (tide lines), `edgeRoughness`, `granulation`, `paperTooth`, `grain`, `softenPx`, `vignette`, `tilt`.
- **Structure and timing:** `src/config.ts`.
  - `DURATION_IN_FRAMES`.
  - `FIELD.scale` (cloud size), `octaves`, `warp1`/`warp2` (how much the shapes curl).
  - `timeRadius` (morphing speed; one full lap of the time circle per loop).
- **Shaders:** `src/shaders.ts`. **Render passes:** `src/engine.ts`.

## Determinism

Every frame is a pure function of `useCurrentFrame()`:
- there is no `Math.random`, `requestAnimationFrame`, `Date.now`, clock or temporal accumulation;
- noise is sampled on a time circle, so the frame after the last equals frame 0;
- the paper grain is fixed to the paper;
- the GL scene is created behind `delayRender`.

A frame rendered on its own is byte-identical to the same frame in a full render.

## Render times

Measured on the build machine (software GL via ANGLE, no GPU):

| Composition | 1080p measured (`--scale=0.5`) | 4K estimate (`--scale=1`) |
|---|---|---|
| `V1-watercolor-smoke` | 190 s total, 0.42 s/frame | ≈ 1.7 s/frame, ≈ 13 min total |
| `V2-watercolor-smoke` | 181 s total, 0.40 s/frame | ≈ 1.6 s/frame, ≈ 12 min total |

The 4K figures are estimates: 4K has 4× the pixels of 1080p, and the work here is almost entirely
per-pixel shading, so time scales about 4×. Only single 4K frames were rendered (to test the
project), not full 4K videos. A machine with a GPU will be much faster than these software-GL times.
