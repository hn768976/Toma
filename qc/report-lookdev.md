
Look-dev was done in a `LookDev-<name>` composition that renders only the key moments. `scripts/lookdev.sh` renders it, takes the same moments from the reference and runs `scripts/compare.py`. That script builds a *reference | ours | difference ×4* sheet and prints a measure table. The target is ±10 % per measure (hue ±10°), with small absolute floors for measures near zero. All look settings are in `src/look.ts`. The sheets and tables below come from the **final** code.

| Project | Key moment | Why this moment | Within target | Sheet |
|---|---|---|---|---|
| neon-coming-soon | 2.0 s | Mid-reveal: flicker, partly lit letters | 16 / 22 | [`lookdev/neon-coming-soon-compare-2.0.png`](lookdev/neon-coming-soon-compare-2.0.png) |
| neon-coming-soon | 6.0 s | Steady glow with flares: bloom, haze, highlights | 17 / 24 | [`lookdev/neon-coming-soon-compare-6.0.png`](lookdev/neon-coming-soon-compare-6.0.png) |
| neon-coming-soon | 8.0 s | Late push-in, brightest flares | 18 / 24 | [`lookdev/neon-coming-soon-compare-8.0.png`](lookdev/neon-coming-soon-compare-8.0.png) |
| satin-folds | 1.0 s | Opening: key light only, no sweep | 18 / 24 | [`lookdev/satin-folds-compare-1.0.png`](lookdev/satin-folds-compare-1.0.png) |
| satin-folds | 7.0 s | Travelling light sweep at full strength | 15 / 24 | [`lookdev/satin-folds-compare-7.0.png`](lookdev/satin-folds-compare-7.0.png) |
| satin-folds | 10.0 s | After the sweep, folds settling | 16 / 24 | [`lookdev/satin-folds-compare-10.0.png`](lookdev/satin-folds-compare-10.0.png) |

The full measure tables are in the matching `lookdev/*.txt` files.

**Main remaining misses (final code):**
- **neon 2.0 s.** Saturation is 0.14 against 0.71 in the reference. Brightness matches (p95 0.28 vs 0.26, mean 0.035 vs 0.041). But at this frame our lit pixels are mostly the near-white tube cores, and the cyan glow around them is still faint, while the reference is already lit cyan. So the shadow and mid hue bands are empty (`nan`), and the top and border contrast is low. The flicker is our own pattern, not a frame-by-frame copy (see §8). From 3 s on, saturation is within target in the video look table (§3).
- **neon 6.0 s and 8.0 s.**
  - Highlights are hotter than the reference: p95 0.73 vs 0.64, and 1.7–1.8 % vs 1.0 % of pixels above 90 %.
  - The far glow (r50) is a little wider.
  - Grain and detail are lower. The reference's texture is H.264 compression noise.
- **satin, all moments.**
  - The top and middle thirds are more contrasty (+0.08 to +0.16).
  - The broad glow falloff (r50, r25) does not match: the reference has wider light pools.
  - Detail is lower: our cloth is smoother than the reference's fine weave and compression noise.
  - The vignette ratio differs.
- **satin 7.0 s.** The deepest shadows are slightly less dark (28 % vs 33 % of pixels below 5 %), and bottom contrast is lower.

The fresh sub-agent look checks for these sheets, with the fixes made after each round, are in §5a.
