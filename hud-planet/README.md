# hud-planet

A sci-fi head-up display builds itself over a soft nebula. A lens flare bursts
at the right-hand dial. Cyan and red rings, dials, curves, panels and glyph text
then draw on, and a blue planet lights up behind a spreading ink splash. The
display then holds, with slow life in it: rotating gear and rings, a spinning
planet, ink that keeps creeping, and text that retypes. 15.033 s, 451 frames at
30 fps (the reference is 15.04 s at 25 fps).

Everything is procedural and original:
- a WebGL2 fragment shader draws the nebula, planet, ink splashes, flare, grain
  and dither;
- a Canvas2D layer draws the HUD in design units and is composited into the
  shader with two blurred glow copies;
- the "text" is a seeded procedural glyph alphabet (`src/glyphs.ts`), not a font.

There is no image, video, font or model to load.

| Composition | What it is |
|---|---|
| `V1-hud-planet` | Version 1: matches the reference (3840 × 2160, 30 fps, 451 frames) |
| `V2-hud-planet` | Version 2: same design and animation, new palette (amber HUD, mint accents, violet planet, green nebula) |
| `LookDev-hud-planet` | the 3 look-development stills (frames 4, 45, 240) |

## Install

Needs Node 20.19+, 22.13+ or 24+.

```console
npm ci
```

## Render

4K masters (full resolution):

```console
npx remotion render V1-hud-planet out/V1-hud-planet-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-planet out/V2-hud-planet-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (the delivered files):

```console
npx remotion render V1-hud-planet out/03-V1-hud-planet.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-hud-planet out/04-V2-hud-planet.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still: `npx remotion still V1-hud-planet out/still.png --frame=240 --scale=1 --gl=angle`

Preview in the Studio: `npm run dev`.

`--gl=angle` is required for the WebGL2 shader. `remotion.config.ts` also sets it,
and uses a locally installed `chrome-headless-shell` when one exists at the path
written there. Otherwise Remotion downloads its own browser on first run.

**Render time** (4-core cloud VM, no GPU, so WebGL2 runs in software through SwiftShader;
a machine with a GPU is much faster):

| Composition | 1080p per frame (measured) | Full 1080p render (measured) | 4K per frame (measured on 60 frames) | Full 4K render (estimated) |
|---|---|---|---|---|
| `V1-hud-planet` | 1.24 s | 519.2 s for 451 frames (1.15 s/frame) | 5.38 s | about 40 min (451 × 5.38 s) |
| `V2-hud-planet` | 1.27 s | 496.2 s for 451 frames (1.10 s/frame) | 5.27 s | about 40 min (451 × 5.27 s) |

The per-frame numbers come from rendering frames 100–159 with the final settings at
`--scale=0.5` and `--scale=1`; they include about 10 s of bundling and browser start.
4K costs about 4.3× 1080p, because the shaders and the Canvas2D layer run per output pixel.

## Where to change things

| What | File |
|---|---|
| Positions and sizes of every element, in design units (898 × 506; 1 unit = 4.28 px at 4K) | `src/config.ts` (`PLANET`, `DIAMOND`, `GEAR`, `EMBLEM`, `PANEL_TR`, …) |
| Timing: each element's `span: [start, end]` in seconds; flare timing | `src/config.ts` |
| Text blocks (position, glyph size, count, lines, colour, retype period) | `src/config.ts` → `TEXTS` |
| Counts (ring dashes, dots, gear teeth) | `src/config.ts` |
| Colours of V1 and V2 | `src/config.ts` → `PALETTE_V1`, `PALETTE_V2` |
| Nebula (colour blobs fitted to the reference's empty first frame) | `src/config.ts` → `NEBULA_BLOBS` |
| Line widths, softness, glow, nebula texture, black surround, planet lighting, splash, flare, grain, dither | `src/look.ts` |
| HUD drawing | `src/hud.ts` |
| Shader (nebula, planet, ink, flare, compositing) | `src/Scene.tsx` |

## Version 2: what changes and why

**V2 changes the palette.** Layout, timing, animation and every look setting are
identical. Only the colours change:

| | V1 (reference) | V2 |
|---|---|---|
| HUD lines | cyan | amber / gold |
| Accents | coral red | mint |
| Planet | blue, with a pale-blue ink splash and a navy core | violet, with a pale-lilac splash and an indigo core (keeps the mint text over it readable) |
| Dial ink | sky blue | mint (so the amber cube icon reads on it) |
| Nebula | navy, with magenta-red glow | deep green, with an amber glow |

HUD designs are usually built as colour themes, and this one is defined almost
entirely by its two-colour line work (cyan and red) over a coloured nebula. A
palette swap is therefore the change a designer would actually make, and it is
visible at a glance. A camera angle or camera move would distort a flat, screen-space
interface and make its text and dials harder to read, against the purpose of a HUD.

## Determinism

- Every value comes from `useCurrentFrame()`: no `Math.random`, `Date.now`,
  `requestAnimationFrame` or state-driven animation.
- The glyph alphabet and text strings use a mulberry32 generator with fixed
  seeds. Switch-on flicker uses a stateless hash of the frame number.
- The Canvas2D layers and the shader draw synchronously in `useLayoutEffect`,
  with `preserveDrawingBuffer` and `gl.finish()`.
- Banding: ±1/255 triangular dither in the final pass, never applied to pure black.
