## 7. What is not matched, and other notes

**diagonal-light (A)**

| Item | Detail |
|---|---|
| Detail (Laplacian variance) | −16% in look-dev, +14% in 01 over 5 frames. The absolute values are tiny (0.2–0.4 on a 0–255² scale); the reference's "detail" is mostly H.264 noise on very soft gradients. This is the only A V1 measure outside ±10%. |
| Grain | The reference has essentially none (0.0001, compression noise). Ours is 0.0004: a faint blue grain plus ±1/255 dither, kept so the soft gradients do not band at CRF 16. It passes on the absolute floor. |
| Panel layout | The panels are procedural (seeded strips at the measured 37°, width and irregularity tuned to the reference), not a trace of the reference's exact panel edges. The light field behind them *is* measured from the reference as numeric data (a 40×23 grid × 12 Fourier harmonics). The watermark band was filled by vertical interpolation before fitting. |
| Frame rate | The reference is 23.976 fps (241 frames). Ours is 30 fps, 302 frames (+0.015 s, under half a frame). |
| Sub-agent "more cyan, hotter" notes | Partly followed (hot-spot colour). The measured highlight hue (224.7°) and p99 luminance are matched within 1.4° and 0.5%, so I did not push further. |

**data-globe (B)**

| Item | Detail |
|---|---|
| Plane angle / lattice orientation | In the reference the right edge of the surface is nearer the camera, with large glyphs at the top right, and rows bend in S-curves. Our V1 camera was fitted to tracked keyword positions, perspective ratio and measured row and column angles, with the whole frame kept on the globe (`scripts/calibrate-camera.mjs`, rms 0.057 frame heights). No single sphere-plus-camera fit reproduced all of it. The surface ripple (`LOOK.ripple`) approximates the bending rows. |
| Detail +73% | Our glyphs are crisper in the focus band than the reference's softer, compressed glyphs. |
| Glow r50/r25/r10 (−48 to −52%), contrast mid/centre (−30%, −23%) | The reference's light pool is broader and more evenly bright through the middle. Ours is concentrated at the upper right, and without the orbit lines there is less bloomed light near the top. Tuning traded these against the luminance percentiles; the final setting favours the percentiles (p50 −7%, p95 −9%, p99 −6%). |
| Vignette | +6.8%: passes. Our top-right corner is a little brighter relative to the centre. |
| Grain | −28%. The reference's "grain" is mostly glyph micro-texture inside flat blocks at 600 px. Ours is real grain plus micro-texture. It passes on the absolute floor. |
| Hot pixels (pct_above_90) | −80% (0.09% vs 0.44% of pixels). The reference's orbit-line and keyword cores clip more, and our orbit lines are removed. This is within the absolute floor (0.5 points). |
| Words and font | The keywords are our own generic words, and the font is IBM Plex Mono (SIL OFL) instead of the reference's face. The reference's glyphs are slightly lighter in weight. The grid is fainter than the reference's. |
| Orbit lines | **Removed at your request.** The reference's two white arcs (from about 3.6 s and 7.6 s) are not in 03 or 04. They had been fitted to arc pixels measured in the reference (`scripts/fit-ring-plane.mjs`) and matched it in timing and path. They can be switched back on with `RINGS.enabled` in `src/config.ts`. The look measures that the arcs fed (glow, hot pixels, top-right contrast) moved accordingly. |
| Aspect ratio | The reference is 1.90:1 and the output is 16:9, so the sides are framed slightly differently. |
| V2 (04) | (0) p99 −13%: the one look fail, from the removed orbit lines, which were the brightest pixels. (1) About a quarter of the frame is empty sky above the horizon, so luminance p50/p95, % near-black and the grain measure (whose flattest blocks are now sky) differ. These measures are skipped for 04 as affected by the change. (2) Tilting up shows farther, smaller glyphs. The foreground row sits at the same depth ratio from focus as V1's, but its smaller glyphs defocus into rounder blobs. (3) Far keywords become short bars, as in V1. |
| Sub-agent notes that contradicted measurements | B round 3 asked for "more cyan, much brighter". The reference measures p50 0.075 and a mid hue of 231°, bluer than our first passes. I followed the measurements. |

**Both:** the reference clips, and any frames taken from them (look-dev reference stills, compare images), are
not in the ZIPs. The compare images appear only in this report. The stock watermark was ignored and
excluded from A's measurements.
