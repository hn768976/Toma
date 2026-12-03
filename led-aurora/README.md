# led-aurora — flowing blue/cyan light on an LED wall (Remotion, 2D)

Two compositions, both 3840×2160, 30 fps, 360 frames (12.0 s), no audio:

| Composition | What it is |
|---|---|
| `V1-led-aurora` | Matches the reference: soft cyan and blue light flowing across a black LED wall, seen head-on. |
| `V2-led-aurora` | The same scene with **one change: camera movement.** A slow push-in (1.0× to 1.8×, eased) that follows the light. |

It also has three LookDev stills (`LookDev-led-aurora-start|middle|peak`). They were used to tune the look against the reference.

## Install and render

```bash
npm ci
```

4K (full resolution):

```bash
npx remotion render V1-led-aurora out/01-V1-led-aurora.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-led-aurora out/02-V2-led-aurora.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p preview (what was delivered): use the same commands with `--scale=0.5`.

Studio preview: `npm run dev`. Use the ANGLE GL backend; `remotion.config.ts` sets it.

## Why V2 changes the camera

The reference is a fixed, head-on shot of an LED wall. Its identity is the cold cyan-to-indigo palette on pure black and the visible dot texture of the wall. A camera push-in keeps all of that and makes the wall physical: the LED dots grow as the camera approaches, which a flat colour change could not show. The camera follows the light's smoothed centre of mass. Without that, a push-in toward a fixed point loses the light when it drifts away and leaves a black frame.

## Where to change things

| What | File |
|---|---|
| Duration, fps, size | `src/config.ts`: `DURATION_FRAMES`, `FPS`, `WIDTH`, `HEIGHT` |
| Colours: highlight tint, background, per-family warmth | `src/config.ts`: `HIGHLIGHT`, `BACKGROUND`, `FAMILIES[].warm` |
| LED wall pitch and dot size | `src/config.ts`: `LED` |
| V2 camera: start and end zoom, follow smoothing | `src/config.ts`: `V2_CAMERA` |
| Number of light components | `src/data/tracks.json` (`k`); regenerate it with `scripts/track-reference.py` |
| Exposure, tone curve, light size and brightness, flow streaks, glow and veil, LED texture, grain | `src/look.ts` (commented, in the order: exposure, light, atmosphere, glow, texture, lens) |
| Shader | `src/shader.ts` (one WebGL2 fragment pass, no textures) |

The motion and layout of the light come from `src/data/tracks.json`. These are keyframed Gaussian colour masses, made by fitting the reference clip with `scripts/track-reference.py`. They were generated with:

```bash
python3 scripts/track-reference.py <frames-dir> 360 light src/data/tracks.json --step 2 --k 10 --mask 285,170,480,262
```

The JSON contains only numbers: positions, sizes, amplitudes and colours of soft blobs. No reference pixels are shipped. Everything visible is drawn procedurally by the shader. The reference clip is not included.

## Determinism

- Every pixel is a pure function of the frame number. The shader uses integer-hash noise (no `Math.random`, no textures, no clocks) and draws synchronously for each frame.
- A cold-start `remotion still` of any frame is byte-identical to the same frame in a full sequence render.
- The ground stays exact `#000000`: there is a black point, and the dither is faded out at black. Elsewhere the image gets a ±1 LSB triangular dither against banding.

## Tools

- `scripts/measure-look.py`: luminance, saturation, hue, glow, haze, grain and texture measures for any frames (numpy and Pillow).
- `scripts/lookdev-compare.py`: reference | ours | difference image, plus a ±10 % table.
- `scripts/lookdev.sh`: renders the LookDev stills and compares them (needs your own reference frames).
- `scripts/track-reference.py`: the tracker that produced `src/data/tracks.json`.

## Render time

Measured in a 4-vCPU cloud container with software GL (SwiftShader via ANGLE, no GPU):

- 1080p (`--scale=0.5`): 0.52 s per frame (188 s wall clock for all 360 frames, encode included).
- 4K (`--scale=1`): 2.2 s per frame, measured on a 30-frame 4K render; a full 4K video is estimated at about 13–14 min per composition.

A machine with a GPU renders much faster.

Versions are pinned: remotion and @remotion/cli 4.0.548, react 19.3.1.

The Remotion agent skills used while building this are listed in `skills-lock.json`. To reinstall them, run `npx remotion skills add`; they are not needed to render.
