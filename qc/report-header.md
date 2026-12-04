# QC report: two references → 4 videos (Remotion)

| # | File | Composition | Project |
|---|---|---|---|
| 1 | `01-V1-neon-coming-soon.mp4` | `V1-neon-coming-soon` | `neon-coming-soon-project.zip` |
| 2 | `02-V2-neon-coming-soon.mp4` | `V2-neon-coming-soon` (palette: amber/red neon) | 〃 |
| 3 | `03-V1-satin-folds.mp4` | `V1-satin-folds` | `satin-folds-project.zip` |
| 4 | `04-V2-satin-folds.mp4` | `V2-satin-folds` (camera movement: push-in + tilt + bank) | 〃 |

**Specs:**
- Compositions are 3840×2160 at 30 fps.
- Deliveries are rendered at `--scale=0.5` → 1920×1080, H.264, CRF 16, yuv420p, no audio, with `--gl=angle`.
- Render command per the brief: `npx remotion render <id> out/<file>.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p`.

**Tools used:**
- Remotion 4.0.548 (`npx create-video@latest`, `npx remotion skills add`), React 19.3.1. All dependencies are pinned to exact versions.
- WebGL 2 shaders plus Canvas 2D for the text layer. No WebGPU, no MCP servers, no AI generators, no stock footage.

**Environment note:** Remotion's browser download host is blocked in this sandbox. Renders therefore use the pre-installed Chrome headless shell via `REMOTION_BROWSER_EXECUTABLE`; `remotion.config.ts` uses it only when the variable is set. ANGLE runs on CPU (SwiftShader) here, so render times are CPU times.

