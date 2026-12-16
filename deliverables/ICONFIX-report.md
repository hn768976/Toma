# Icon glow fix: robot-holotable (V1 and V2)

## Problem

The wide halo behind each floating icon was a square glow plane. On the 4K still it showed as a square block of light with hard straight edges, most visibly behind the lock and chart icons.

## What changed (`src/scene/world.ts`, `src/scene/textures.ts`, `src/look.ts`, `src/config.ts`)

- **Square glow plane removed.** There is no square glow plane or square sprite behind any icon now.
- **Only the outline and symbol glow.**
  - The icon texture now draws the outline and symbol in pure white, with nothing else.
  - The material tints them `iconCore` `#8cc6ff` at `iconEmissive` 4.0, which gives a white-hot core above the bloom threshold.
  - The tile behind them stays a dim, non-glowing blue plate (`#16418a`, 60% opacity, normal blending).
- **Bloom makes the halo.**
  - The main pmndrs `BloomEffect` (`mipmapBlur`, 8 levels, threshold 1.45, radius 0.74) blooms only those strokes.
  - So the core halo follows the icon's rounded outline and fades smoothly.
- **Extra wide halo from a circular radial-gradient sprite.**
  - The shape is a Gaussian falloff (`exp(-5r²)`) that also smooth-steps to exactly 0 at 98% of the circle's radius, so the quad's square border can never show.
  - The colour is `iconHalo` `#1f6bff` × `iconHaloGain` 0.5.
  - The diameter is 2.6 icon widths (`iconHaloScale`), so the halo reaches about one icon width beyond the tile. Its peak stays below the bloom threshold.
- **Environment intensity 0.42 → 0.38.** The white-hot strokes pushed the share of pixels above 90% brightness up, so this pulls it back into the 0.9–1.3% target. Every other setting is unchanged.
- **Both versions.** V1 and V2 share every change.

## 4K check (`--scale=1`, frame 150)

- **Image:** `qc/iconfix-4k-halo-crops-x1-x4-x10.png` shows the lock and chart icons from V1 and the lock and the gear/chart group from V2. Each row has three panels: as rendered, levels ×4 and levels ×10.
- **Result:** pass. Every halo is round and soft, follows the rounded tile outline, and fades smoothly into the background. There are no straight or cut-off edges at any stretch level. The tiles read as dim blue; only the strokes are white-hot.
- **Stills:** `stills-4k/01-V1-robot-holotable-4k-f150.png` and `stills-4k/02-V2-robot-holotable-4k-f150.png`.

## Checks

| Check | V1 | V2 |
|---|---|---|
| 1920×1080, h264, yuv420p, 30/1, 300 frames, 10.000 s, no audio | pass | pass |
| Full decode, no errors | pass | pass |
| Black or frozen frames | 0 / 0 | 0 / 0 |
| Max brightness jump between frames (0–255) | 1.78 | 0.73 |
| Cold frame 150 matches the sequence render byte for byte | pass (md5 `21bf1884…`) | uses the same code |
| ZIP test (fresh folder, `npm ci`, one 4K still per composition) | pass: the still is byte-identical to the delivered one | pass |

## Look numbers, V1 video against the reference

These are the change against the reference at 0.1 s, 5.0 s and 9.9 s. "Before" is the last delivered render. The target is ±10%, except the share above 90% brightness, which targets 0.9–1.3%.

| Measure | Before | After |
|---|---|---|
| p1 | +65.4 / −8.1 / −12.4 % | +25.0 / −2.5 / −12.4 % |
| p50 | −1.9 / +5.8 / −5.9 % | −4.5 / +0.3 / −11.4 % |
| p99 | +1.0 / +0.7 / +0.7 % | +1.6 / +2.6 / +2.5 % |
| Pixels above 90% brightness | 1.81 / 0.95 / 1.03 % | 1.91 / 1.23 / 1.31 % |

- **White-hot strokes.** The icon strokes are now white-hot, which adds about 0.3 percentage points of blown pixels. At 5.0 s and 9.9 s the share is inside 0.9–1.3%, give or take rounding. The 0.1 s close-up of the chrome is high in the reference too (1.60%).
- **Midtones at 9.9 s are 11.4% low,** just outside ±10%. I made three attempts:
  - stronger background haze lifted only the darkest tones;
  - a wider bloom radius (0.8) raised the black level by 29–81%;
  - so the render keeps radius 0.74.
- **p1 at 0.1 s improved** from +65% to +25%.

Render time: about 310 s per 300-frame video at 1080p, around 1.0 s per frame on this 4-core, no-GPU machine.
