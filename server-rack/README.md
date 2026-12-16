# server-rack — Remotion project (V1 + V2, 4K compositions)

A close, telephoto shot of a data-centre rack: rows of 2U 24+-bay drive chassis, green status
LEDs, cool blue key light with warm amber edges, shallow depth of field. The camera trucks
laterally along the rack face for 10.03 s (301 frames at 30 fps).

The drive caddy and the 1U server front are **hard-surface models built with Sculta**
(`models/caddy.sculta`, `models/server1u.sculta`: exact watertight solids with a recessed pull
handle, vent grille, bevelled top lip and an LED pair on the caddy; vent slots, a drive bay and a
latch on the server). They are exported to GLB and instanced in three.js (one `InstancedMesh` per
part, 66 caddies). Everything else (frame, lights, environment, textures) is procedural
(three.js r187 + pmndrs `postprocessing`). There are no external images, fonts or stock assets.

Rebuild the models after editing a `.sculta` file:

```bash
scripts/build-models.sh   # runs npx -y sculta-3d@0.4.7 eval --strict --scene --out models/<part>.glb models/<part>.sculta
```

The script also embeds each GLB as base64 in `src/models/<part>.ts`. A small synchronous GLB
reader (`src/engine/glb.ts`) parses it, so the scene builds without any async loading and stays
frame-deterministic. The `.glb` files are also kept in `models/`.

| Composition | Size | Frames | What it is |
|---|---|---|---|
| `V1-server-rack` | 3840×2160, 30 fps | 301 | Matches the reference look and motion |
| `V2-server-rack` | 3840×2160, 30 fps | 301 | Same scene and camera, **different colour palette** |
| `LookDev-server-rack` | 3840×2160 | 3 | The three look-dev moments (0 s, 5 s, 7.5 s) as stills |

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+. The versions of every package are pinned in `package.json` and
`package-lock.json`.

## Render at 4K (full resolution)

```bash
npx remotion render V1-server-rack out/V1-server-rack-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-server-rack out/V2-server-rack-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame as a still (quick test):

```bash
npx remotion still V1-server-rack out/v1-frame150-4k.png --frame=150 --scale=1 --gl=angle
```

1080p (how the delivered MP4s were made):

```bash
npx remotion render V1-server-rack out/01-V1-server-rack.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

The canvas renders at `composition size × --scale` (it reads the device pixel ratio that
`--scale` sets), so `--scale=1` gives real 4K, not an upscale. Blur sizes (bloom, depth of field)
and grain are scaled by resolution, so 1080p and 4K look the same.

Preview: `npm run dev` (Remotion Studio renders at 35 % resolution for speed; `studioScale` in
`src/engine/Stage.tsx`).

## V2 revision (`V2rev-server-rack`)

A revised version of V1 with the same camera path, depth of field and row-of-drives composition
(10 s, 300 frames, 3840×2160, 30 fps). Source: `src/v2/` (scene, config, look) and the drive-tray
model `models/caddy_v2.sculta`. V1 (`V1-server-rack`) is unchanged.

Render the full 4K video:

```bash
npx remotion render V2rev-server-rack out/01-V2-server-rack-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame (the delivered still is frame 150):

```bash
npx remotion still V2rev-server-rack out/01-V2-server-rack.png --frame=150 --scale=1 --gl=angle
```

720p preview (how the delivered preview was made: Remotion cannot stitch a video at a
non-integer scaled size, so render a PNG sequence at 1280×720 and encode it with ffmpeg):

```bash
npx remotion render V2rev-server-rack out/seq --sequence --image-format=png --scale=0.3333333333 --gl=angle
ffmpeg -framerate 30 -i out/seq/element-%03d.png -c:v libx264 -crf 18 -pix_fmt yuv420p out/01-V2-server-rack-720p.mp4
```

What changed from V1:
- Drive trays rebuilt in Sculta as dark graphite metal: powder-coated upper fronts with a crisp
  bevelled lip, brushed lower fronts, perforated mesh vent panels, recessed pull handles, thin
  metal side trims and small dark metal latch levers.
- Rack frame, rails, ears and posts in dark charcoal metal; the pull handles are dark metal (no
  pink-red tubes, no pinkish strips); everything except the LEDs is neutral dark metal under cool
  blue light.
- Every drive has a status LED (steady, mostly green, a few blue or amber) and a separate activity
  LED that blinks on its own seeded pattern (bursts of fast flicker, slow 0.5–1 Hz blinks, random
  busy blinking or rare idle blips; mostly green and blue, a few amber). Emissive 3–8×, tight bloom.
- The orange-and-grey latch at the top edge is gone; a neat cable bundle (seven cables with ties)
  runs along the top rail past both edges of the frame.
- Darker, moodier lighting: a cool rim light grazing the tray lips and rails from above, light
  haze, a deep navy-to-black background gradient.
- The empty area on the left is a second rack row receding in soft focus, with its own blinking
  LEDs as bokeh; the row also continues to the right, so the rack never ends inside the frame.

Where to change things (V2): colours, LED colours, rates and intensities, neighbouring cabinets and
cables in `src/v2/config.ts`; exposure, bloom, depth of field, haze and light intensities in
`src/v2/look.ts`; the tray model in `models/caddy_v2.sculta` (rebuild with
`scripts/build-models.sh`).

### 02 revision (`V2rev-crimson-server-rack`)

The same revised rack (same models, LEDs, cables, layout, camera and depth of field) with V2's
colour change: a crimson/magenta rim light, haze and background, and cyan LEDs. The metals stay
neutral dark. Palette: `PALETTE_CRIMSON` in `src/v2/config.ts`.

```bash
npx remotion render V2rev-crimson-server-rack out/02-V2-server-rack-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion still V2rev-crimson-server-rack out/02-V2-server-rack.png --frame=150 --scale=1 --gl=angle
```

## Version 2: what changes and why

**V2 changes the colour palette only.** The key light goes from cool steel blue to crimson/magenta,
the warm amber edge light becomes cyan, and the LEDs and latches turn cyan. The geometry, camera
path, timing, depth of field, bloom and grain are identical (`src/Root.tsx` builds both from the
same `makeRackBuilder`, with `PALETTE_V1` or `PALETTE_V2`).

Why the palette: this shot is a near-static lateral truck at a telephoto focal length, and its
identity is its lighting mood (blue data-centre light with warm rims). A camera-angle or
movement change would be subtle on a slow 10 s truck and hard to see at a glance. A palette
swap is obvious immediately while the design stays the same.

## Where to change things

| What | File |
|---|---|
| Duration, frame rate, size | `src/config.ts` (`DURATION_IN_FRAMES`, `FPS`, `WIDTH`, `HEIGHT`) |
| Colours (both versions) | `src/config.ts` (`PALETTE_V1`, `PALETTE_V2`) |
| Counts: bays per chassis, chassis stack, LED activity | `src/config.ts` (`RACK`) |
| Camera path and lens | `src/config.ts` (`CAMERA`) |
| Look: exposure, tone mapping, bloom, depth of field, vignette, grain, fog, haze | `src/look.ts` |
| Caddy and 1U server shapes | `models/*.sculta`, then `scripts/build-models.sh` |
| Bay count and pitch (caddy width) | `src/config.ts` (`RACK.bays`, `RACK.bayPitch`) |
| Upper-left key (falloff across the rows), handle rim | `src/look.ts` (`keyPointIntensity`, `handleRimIntensity`), colours in the palettes |
| LED blink rhythms (steady / heartbeat / activity, seeded per LED) | `src/scene.ts` (`ledBase`), brightness `ledIntensity` in the palettes |
| Materials, lights, frame | `src/scene.ts` |
| Post chain (half-float HDR → DoF → mipmap bloom → AgX → grain → dither) | `src/engine/post.ts` |

## Determinism

Every value comes from the frame number: no `Math.random()` (seeded `mulberry32`), no
`requestAnimationFrame`, `useFrame`, `Date.now()` or `useState`, no temporal effects. The scene
is built synchronously behind `delayRender`. A frame rendered on its own is byte-identical to the
same frame in a sequential render (checked; see the QC report).

The project uses three.js directly (`src/engine/Stage.tsx`) instead of `<ThreeCanvas>`, because a
pmndrs post chain under React-Three-Fiber would need `useFrame`, which is not allowed.

## Render times (this machine: 4 vCPU, no GPU, SwiftShader WebGL via `--gl=angle`)

| Output | Measured / estimated |
|---|---|
| 1080p (`--scale=0.5`), full 301-frame render | **measured 6 m 08 s – 7 m 27 s ≈ 1.2–1.5 s/frame** (default concurrency, PNG intermediates; the Sculta caddies made it a little heavier) |
| 4K (`--scale=1`) | **measured 162 s for 30 frames ≈ 5.4 s/frame** (with another render running at the same time); an estimated **4–5.5 s/frame ≈ 20–28 min** for all 301 frames on this machine |
| One 4K still (`remotion still`, cold) | ~9.5 s including browser start-up |

On a machine with a real GPU (`--gl=angle` on hardware), expect several times faster.

## Tools

- `scripts/measure-look.py`: look metrics for a frame (numpy + Pillow).
- `scripts/lookdev.sh <reference.mp4>`: renders the 3 look-dev stills and writes
  `lookdev/compare-*.png` (reference | ours | difference) and a metric table.
