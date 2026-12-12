# {{NAME}}

Two Remotion compositions, both **3840×2160 @ 30 fps, {{FRAMES}} frames ({{SECONDS}} s)**, built to reproduce a reference clip with original content (no logos / stock footage / AI imagery).

| Composition | What it is |
|---|---|
| `V1-{{NAME}}` | Matches the reference as closely as possible. |
| `V2-{{NAME}}` | Identical design, motion and timing; **one change: {{V2_CHANGE}}** |

**Why this change for V2:** {{V2_WHY}}

## Install

```bash
npm ci
```

Remotion normally downloads its own browser. If your machine cannot, add `--browser-executable=/path/to/chromium` to the commands below.

**Always render with `--concurrency=1`.** With software WebGL (headless, no GPU) several parallel browser tabs occasionally produce a half-drawn frame; one tab at a time is deterministic and not slower (the shader is the bottleneck, not the encoder). With a real GPU you can raise it.

## Render (4K, full quality)

```bash
npx remotion render V1-{{NAME}} out/V1-{{NAME}}-4k.mp4 --codec=h264 --scale=1 --gl=angle --concurrency=1 --crf=16 --pixel-format=yuv420p
npx remotion render V2-{{NAME}} out/V2-{{NAME}}-4k.mp4 --codec=h264 --scale=1 --gl=angle --concurrency=1 --crf=16 --pixel-format=yuv420p
```

## Render (1080p, what the delivered MP4s are)

```bash
npx remotion render V1-{{NAME}} out/V1-{{NAME}}-1080p.mp4 --codec=h264 --scale=0.5 --gl=angle --concurrency=1 --crf=16 --pixel-format=yuv420p
```

Single frame, e.g. a 4K PNG of frame 150: `npx remotion still V1-{{NAME}} out/f150.png --frame=150 --scale=1 --gl=angle`

Render time on the machine used (4 vCPU, software WebGL via SwiftShader/ANGLE): **{{T1080}} per frame at 1080p**; 4K is estimated at **{{T4K}} per frame** ({{T4KTOTAL}} for the full clip).

## Where to change things

| What | File |
|---|---|
{{TABLE}}
| Shared tone / exposure / vignette / grain / dither, glow & haze amounts | `src/look.ts` |
| Shaders (scene) | `src/{{SCENE}}.tsx` (GLSL string at the top) |
| WebGL2 harness (half-float target, post pass, grain, dither) | `src/gl/GLScene.tsx`, `src/gl/post.ts` |
| Composition list (V1, V2, LookDev stills) | `src/Root.tsx` |

`LookDev-start`, `LookDev-middle` and `LookDev-peak` are still compositions used to tune the look on three key moments (render with `npx remotion still LookDev-peak out/peak.png --scale=0.5 --gl=angle`).

## Determinism

Every value is a pure function of the current frame: integer-hash noise (no `Math.random`, no `sin()` hashes), no `requestAnimationFrame`, `Date.now()` or `useState` driving visuals, no textures/fonts/models to load (everything is procedural). Film grain and dither are a hash of (pixel, frame). Rendering a frame alone gives the same pixels as rendering it inside the full clip.

Skills: the official Remotion agent skills are installed under `.agents/skills` (`npx remotion skills add`).
