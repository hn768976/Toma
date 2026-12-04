
## 7. Render times

All renders ran in a 4-core cloud container. WebGL 2 ran through ANGLE on the CPU (SwiftShader), with no GPU, at Remotion concurrency 2.

| Video | Frames | 1080p render (whole clip) | 1080p per frame | 4K per frame (estimated) | 4K whole clip (estimated) |
|---|---|---|---|---|---|
| 01-V1-neon-coming-soon | 346 | 763 s (13 min) | 2.21 s | ≈ 2.29 s | ≈ 13 min |
| 02-V2-neon-coming-soon | 346 | 806 s (13 min) | 2.33 s | ≈ 2.42 s | ≈ 14 min |
| 03-V1-satin-folds | 450 | 2325 s (39 min) | 5.17 s | ≈ 5.18 s | ≈ 39 min |
| 04-V2-satin-folds | 450 | 2639 s (44 min) | 5.86 s | ≈ 5.87 s | ≈ 44 min |

**How the 4K estimate was made:** the shader always renders to a 3840×2160 canvas (the composition size); `--scale=0.5` only downsizes the captured frame. A 60-frame test render at `--scale=1` against `--scale=0.5` measured:
- neon V1, frames 160–219: 153.4 s at 4K vs 147.5 s at 1080p (×1.04)
- satin V1, frames 200–259: 339.3 s at 4K vs 338.7 s at 1080p (×1.00)

The 4K estimate is the 1080p time multiplied by that ratio. On a machine where ANGLE uses a real GPU, both are many times faster.

Some clips were rendered more than once, after fixes. The times above are for the final delivered render. All attempts are logged in `render-times.txt`.

## 8. What is not matched, and why

**neon-coming-soon**
- **Smoke and turbulence:** the reference's reveal and outro have wispy volumetric smoke through the letters. Ours has a cloudy glow, haze and blur ghosts, but no real wisps. Every review round flagged this.
- **Letter body:**
  - The reference tubes look like thicker filled glass. Ours read as outlines with a translucent fill.
  - The reference reveal is more broken and glitchy.
  - We use our own condensed typeface (Bebas Neue, OFL), not the reference's font.
- **Flicker:** the reveal is our own seeded flicker pattern, not a frame-by-frame copy. Its brightness curve tracks the reference within about 15 % from 1.4 s on. Before that (1.17–1.33 s) ours is slightly darker, so ours leaves the "black" threshold 5 frames later.
- **Outro timing:** to match the reference's brightness at 9.3–10.3 s, the last flicker of light ends at 10.40 s, against 10.61 s in the reference (6 frames early).
- **Measured differences:**
  - Saturation in the steady glow is about 0.68 vs 0.63 in the reference (within target), after a saturation control was added. H.264 adds about +0.08 here.
  - Highlights are slightly hotter in the steady glow: p95 0.70–0.73 vs 0.64–0.68, and 1.4–1.6 % vs about 1.0 % of pixels above 90 %.
  - Detail is lower than the reference's compressed-noise texture.
  - Grain is lower: the reference's "grain" is compression noise.
- **Faint ring:** at ×8 gain, a 1–2 level step shows where the outermost glow meets pure black. Dither is switched off on pure black, as the brief requires, so this edge can't be dithered.

**satin-folds**
- **Fold geometry:** an approximation. The fold layout is a smooth polynomial field fitted to crest lines traced on the reference. Individual creases, drapes and the varying fold widths are not copied one by one. Reviewers note the folds read a little more ribbed and numerous than the reference's soft drapes. There is a small S-bend in the right-hand folds.
- **Light:**
  - The reference has more cobalt-blue sheen on the top-left folds. A round-2 reviewer asked to reduce it and later reviewers asked to bring it back; we kept a middle setting.
  - The reference's light pools are broader. Our glow-falloff and per-third contrast measures stay off target, with our top third more contrasty.
  - The vignette ratio differs.
- **Duration:** 15.000 s (450 frames at 30 fps) against 15.015 s in the reference. The 0.015 s difference comes from rounding to whole frames and is under 1 frame, as the brief allows.
- **V2 brightness:** in the second half, V2 is brighter than the reference. The camera pushes in towards the lit lower-right, so this is a result of the intended camera change, not a look change.

**Both**
- The stock-agency watermark in the references was ignored and excluded from every measurement.
- No audio, by brief.
