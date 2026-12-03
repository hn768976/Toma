# grain-blobs — grainy pastel ink blobs on paper (Remotion, 2D, seamless loop)

Two compositions, both 3840×2160, 30 fps, 901 frames (30.03 s), no audio. Both loop seamlessly:

| Composition | What it is |
|---|---|
| `V1-grain-blobs` | Matches the reference: soft pink and periwinkle blobs drift and merge on a near-white paper ground. Where they overlap they make violet. Everything has a dense, neutral grain. |
| `V2-grain-blobs` | The same animation with **one change: palette.** Coral and amber inks on a warm cream ground; where they overlap they make burnt orange. |

It also has three LookDev stills (`LookDev-grain-blobs-start|middle|peak`).

## Install and render

```bash
npm ci
```

4K (full resolution):

```bash
npx remotion render V1-grain-blobs out/03-V1-grain-blobs.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-grain-blobs out/04-V2-grain-blobs.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p preview (what was delivered): use the same commands with `--scale=0.5`.

## Why V2 changes the palette

This is a flat, shadowless 2D grain gradient. There is no depth for a camera angle or a camera move to reveal; a move would only crop the blobs. Its identity is its colour: two translucent inks and the colour of their overlap. Swapping the colour family keeps the shapes, the motion, the grain and the lightness structure. Each new colour has the same luminance as the colour it replaces (ground, ink A, ink B), so the change is clearly visible and everything else stays the same.

## Where to change things

| What | File |
|---|---|
| Colours: ground, ink A, ink B, for each version | `src/config.ts`: `PALETTE_V1`, `PALETTE_V2` (the overlap colour follows from the two inks) |
| Duration, fps, size, loop | `src/config.ts`: `DURATION_FRAMES`, `LOOP_FRAMES`, `REF_HALF` |
| Ink density, plateau, toe, overlap limit, halo, blob size | `src/look.ts`: `inkStrength`, `plateau`, `toe`, `maxCover`, `halo`, `sizeScale`, `ampScale`, `envelopePower` |
| Outline wobble | `src/look.ts`: `warp`, `warpFreq`, `warpSpeed` |
| Grain: amount, size, clumpiness, speckle scatter | `src/look.ts`: `grain`, `grainGround`, `grainRamp`, `grainSize`, `clump`, `clumpSize`, `scatter`, `grainBias` |
| Number of blobs | `src/data/tracks.json` (`k` per ink); regenerate it with `scripts/track-reference.py` |
| Shader | `src/shader.ts` (one WebGL2 fragment pass, no textures) |

The blob layout and motion come from `src/data/tracks.json`. These are keyframed Gaussian ink masses, made by linearly unmixing the reference into two inks over the ground. They were generated with:

```bash
python3 scripts/track-reference.py <frames-dir> 900 unmix src/data/tracks.json --step 3 --half --smooth 3 --k 6 --minstd 0.05 --mask 285,170,480,262
```

Each keyframe is then refined by least squares, so that the shader's own blob model and coverage curve reproduce the reference's ink coverage. This took the RMS coverage error from 0.12 to 0.055:

```bash
python3 scripts/refine-tracks.py <frames-dir> src/data/tracks.json src/data/tracks.json --ground 250,249,250 --ink-a 240,164,251 --ink-b 178,163,249 --power 1.65 --plateau 1.5 --ink 0.85 --amp 0.85 --mask 285,170,480,262
```

The refined tracks are fitted with `envelopePower`, `plateau`, `inkStrength` and `ampScale` as they are in `src/look.ts`. If you change those four, re-run the refinement.

The JSON contains only numbers: positions, sizes and densities of soft blobs. No reference pixels are shipped. The reference clip is not included.

## Tools

- `scripts/measure-look.py`: luminance, saturation, hue, haze, grain and texture measures for any frames (numpy and Pillow).
- `scripts/lookdev-compare.py`: reference | ours | difference image, plus a ±10 % table.
- `scripts/lookdev.sh`: renders the LookDev stills and compares them (needs your own reference frames).
- `scripts/track-reference.py` and `scripts/refine-tracks.py`: the tracker and refinement that produced `src/data/tracks.json`.

## Loop

The reference plays forward and then in reverse (a palindrome). Time is folded the same way: frame `f` and frame `901 − f` show the same blob layout. Frame 901, the frame after the last, is identical to frame 0, so the video loops with no seam. The grain is re-seeded every frame like film grain, and its sequence wraps at the loop too.

## Determinism

- Every pixel is a pure function of the frame number (integer-hash noise, no `Math.random`, no textures, no clocks).
- A cold-start `remotion still` of any frame is byte-identical to the same frame in a sequence render.
- The final image gets a ±1 LSB triangular dither against banding.

## Render time

Measured in a 4-vCPU cloud container with software GL (SwiftShader via ANGLE, no GPU):

- 1080p (`--scale=0.5`): 0.32 s per frame (290 s wall clock for all 901 frames, encode included).
- 4K (`--scale=1`): 2.0 s per frame, measured on a 30-frame 4K render; a full 4K video is estimated at about 30 min per composition.

Versions are pinned: remotion and @remotion/cli 4.0.548, react 19.3.1.

The Remotion agent skills used while building this are listed in `skills-lock.json`. To reinstall them, run `npx remotion skills add`; they are not needed to render.
