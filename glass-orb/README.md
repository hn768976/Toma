# glass-orb

A transparent soap-bubble / glass orb floating in a dark violet space. Coloured light runs around
its rim and folds inward as soft glints; faint blue-violet wisps drift inside, and a few specks of
dust float past. It's a seamless
10-second loop. The orb is a real 3D sphere ray-traced in a WebGL 2 shader: front and back
surfaces, Fresnel reflection, a rippled surface, and bloom. No footage or images are used.

| Composition | What | Size | Frames |
|---|---|---|---|
| `V1-glass-orb` | Matches the reference: locked-off camera, orb centred | 3840×2160, 30 fps | 300 (10.000 s) |
| `V2-glass-orb` | Same orb and lighting, **orbiting camera with a push-in** | 3840×2160, 30 fps | 300 (10.000 s) |
| `LookDev/LookDev-glass-orb` | The three look-dev key moments (frames 0, 75, 150) as stills | 3840×2160 | 3 |

## Install

Node 20.19+, 22.13+ or 24+.

```bash
npm ci
```

## Render

4K (the compositions' native size):

```bash
npx remotion render V1-glass-orb out/V1-glass-orb-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-glass-orb out/V2-glass-orb-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered files were made):

```bash
npx remotion render V1-glass-orb out/03-V1-glass-orb.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still:

```bash
npx remotion still V2-glass-orb out/frame-150.png --frame=150 --scale=1 --gl=angle
```

Preview: `npm run dev` (Remotion Studio).

`--gl=angle` is the renderer the deliverables were made with (`remotion.config.ts` sets it too).
On a machine without a GPU, as here, it falls back to SwiftShader on the CPU, and every frame is
bit-for-bit reproducible. On a machine with a GPU it uses the GPU, which is faster; output can then
differ by a code value or so between GPUs. To force the CPU path anywhere, use `--gl=swangle`. If Remotion cannot download its
headless browser on your network, the config falls back to a local Chromium headless shell when
one exists at `/opt/pw-browsers/chromium_headless_shell`; otherwise point
`Config.setBrowserExecutable` at your own Chrome.

## What V2 changes, and why

V2 changes the **camera movement** and nothing else. The orb, its drift, the lights and their
timing are identical. Instead of the locked-off front view, the camera:

- **orbits** the orb ±18° in yaw and ±6° in pitch over the loop;
- **pushes in** from a wide framing (orb radius 0.41 of frame height, the V1 framing) to a close one (0.50) at
  the midpoint, then pulls back out.

The reference is a single 3D object whose look comes from view-dependent reflections. Moving
the camera is the change that best shows it is a real object in space. The rim lights, glints and
backdrop are fixed to the world, not the screen, so during the orbit the reflections slide
across the surface and the backdrop pans behind it, as they would with a real bubble. The move
eases in and out and returns to its start, so V2 loops seamlessly too.

## Where to change things

| File | What lives there |
|---|---|
| `src/config.ts` | Size, fps, duration; the orb's screen size and its drift path (`ORB`); camera field of view; the V2 move (`CAMERA_MOVE_V2`: wide/close size, yaw, pitch); the wisp lights (`LIGHTS`: colour, intensity, position, motion; all whole cycles per loop); the dust specks (`SPECKS`: seed, count, size, brightness, drift); the backdrop colour grid; look-dev frames. |
| `src/look.ts` | Look settings in tuning order: exposure; light (ring gains, gap darkness, contrast, rim tint, inner-glint colour and how much of the measured colour it keeps, interior veil: strength, tint, and how much lighter it is near the rim and toward the top); the bubble surface (Fresnel, back wall, ripple); the optional thin-film colour; bloom; grain and dither; vignette. |
| `src/data/ringLights.ts` | The lighting choreography: how the two rings of light around the orb change colour and brightness around the ring and over the loop (compact Fourier coefficients), their radial shape on the orb, and the interior veil's colour and pulse. |
| `src/scene.ts` | Camera, lights and ring maps as pure functions of the frame number. |
| `src/shaders/orb.ts` | The ray-traced orb shader, bloom passes and final composite (ACES tone map, sRGB, dither). |
| `src/GlassOrb.tsx` | Turns the frame number into uniforms and runs the passes. |

Near the silhouette the shader takes 16 samples per pixel (4 just inside it) so the thin rim line stays continuous.

Everything is driven by `useCurrentFrame()`: no clocks, and the only randomness is a seeded
PRNG (mulberry32) that places the dust specks, so every run gives the same frames. The ring maps are
evaluated from their Fourier coefficients for each frame on the CPU. The ripple noise is sampled
on a circle in time, and every motion is a whole number of cycles per loop, so the loop is
seamless. Each speck lives a whole number of times per loop and fades in and out. The dither seed wraps with the loop, so frame 300 is exactly frame 0. Rendering is in
half-float with a ±1/255 triangular dither to prevent banding in the dark gradients.

## Render time

Measured in a 4-vCPU cloud container with no GPU (`--gl=angle`, which falls back to SwiftShader on the CPU):

| Composition | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| `V1-glass-orb` | 155 s for 300 frames (0.52 s/frame) | about 10–11 min (2.1 s/frame: 4× the pixels) |
| `V2-glass-orb` | 176 s for 300 frames (0.59 s/frame) | about 12 min (2.3 s/frame: 4× the pixels) |

The 4K figure scales the measured 1080p time by the pixel count (the shaders run per pixel on the CPU). On a machine with a GPU, `--gl=angle` uses it and renders much faster.

## Look-development tools

`scripts/measure-look.py` measures a frame's tonal and colour statistics and compares two frames
(±10% / ±10° targets). `scripts/compare-images.py` makes side-by-side and difference images.
