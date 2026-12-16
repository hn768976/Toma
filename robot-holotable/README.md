# robot-holotable (Remotion + three.js)

Four friendly service robots stand around a holographic briefing table in a dark, glossy room.
A floating glass project dashboard hangs above the table, and four glowing icon tiles
(lock/shield, pen, gears, rising chart) hover overhead. Everything is original. The robots'
rigid shell parts are modelled in **Sculta** (`models/robot-parts.sculta`). The GLB is embedded in
`src/scene/robotPartsData.ts` and read synchronously, so there is no async loading. Posing happens in
three.js. There are no images or fonts, and the dashboard "text" is drawn as rounded bars.

Rebuild the robot parts after editing `models/robot-parts.sculta`:

```bash
./scripts/build-parts.sh   # runs npx -y sculta-3d@0.4.7 eval --strict --scene ... and re-embeds the GLB
```

| Composition | Size | FPS | Frames | Duration |
|---|---|---|---|---|
| `V1-robot-holotable` | 3840×2160 | 30 | 300 | 10.000 s |
| `V2-robot-holotable` | 3840×2160 | 30 | 300 | 10.000 s |
| `LookDev-robot-holotable` | 3840×2160 | 30 | 3 | look-dev stills (frames 0, 150, 255) |

## Install

```bash
npm ci
```

Node 20.19+ / 22.13+ is required. Remotion downloads its own Chrome Headless Shell on first render.
If your machine cannot download it, set `REMOTION_BROWSER=/path/to/chrome-headless-shell`.

## Render 4K

```bash
npx remotion render V1-robot-holotable out/V1-robot-holotable-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-robot-holotable out/V2-robot-holotable-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still (frame 150):
npx remotion still V1-robot-holotable out/v1-f150-4k.png --frame=150 --scale=1 --gl=angle
```

For 1080p, use `--scale=0.5`. That is how the delivered MP4s were made.

## What Version 2 changes, and why

**The camera movement only.** V1 copies the reference: a fast ease-out pull-back and zoom-out
(0–1.75 s), then a slow settle. V2 keeps everything else identical (robots, gestures, timing,
lights, palette) and replaces that move with a slow **orbiting arc** around the table, from 38°
right to 30° left while easing back and down. This is a real 3D set, so an orbit is the change
that shows it best: the parallax between robots, table and hologram is visible at a glance, and
it is clearly the same design.

## Where to change things

- `src/config.ts`: duration, camera keys (V1 pull-back, V2 orbit), robot positions/yaw, icon
  positions, gesture timings, and the colour palette.
- `src/look.ts`: icon glow (`iconEmissive` 4-6x: only the icon outline and symbol are emissive, the tile stays dim blue; the multi-scale mipmap bloom makes the core halo; `iconHaloGain`/`iconHaloScale` set the extra circular radial-gradient halo sprite, which stays below the bloom threshold; its colour is `iconHalo` in `src/config.ts`), table HUD (`holoEmissive`, `hudBand` edge light band, `hudSpin` inner-ring rotation), background `topHaze`, exposure, tone mapping (ACES), RoomEnvironment tint and softbox level, per-robot blue rim light, glass-edge strength, light intensities and positions, fog, haze,
  bloom threshold/intensity/radius, emissive strengths (icons, hologram, ring, nodes),
  floor reflection/roughness, saturation, film grain, chromatic aberration and vignette.
- `src/scene/world.ts`: scene build, floor reflection shader, post chain and robot gestures (`poseRobots`).
- `models/robot-parts.sculta`: robot shell parts (torso with chest inlay, helmet and visor, limbs with thigh/shin inlays, boots).
- `src/scene/robot.ts`: robot assembly and joints (dark ball joints with gaps, two visor eyes). `src/scene/glb.ts`: embedded GLB reader.
- `src/scene/textures.ts`: dashboard, icons and table HUD.

## Rendering notes (determinism)

- Each frame is drawn in a React layout effect keyed on `useCurrentFrame()`. There is no
  `useFrame`, `requestAnimationFrame`, `Date.now()` or `Math.random()`: randomness comes from a
  seeded `mulberry32`. A frame rendered on its own matches the same frame in a full render byte
  for byte.
- Glow pipeline: half-float HDR buffers. Emissive parts are 2.6–9× over white. Multi-scale
  mipmap bloom (threshold 1.1) runs first, then ACES tone mapping, then chromatic aberration,
  vignette, and frame-seeded grain plus ±1/255 dither.
- WebGL 2 only (`--gl=angle`). No WebGPU.

## Render time

Measured on the build machine: 4 vCPU, no GPU, so WebGL ran on SwiftShader through ANGLE.

| Output | Time |
|---|---|
| 1080p (`--scale=0.5`), full 300-frame video | ≈310–360 s, so **≈1.1 s/frame** |
| 4K (`--scale=1`), single still | see `QC-report.md` (ZIP test) |
| 4K full video (estimate) | ≈4× the pixels of 1080p, so **≈4 s/frame** (≈20 min per video) on the same machine. A real GPU is much faster. |
