
## 6. What could not be matched, and why

- **Grain (both projects).** The references are heavily compressed web previews. H.264 smooths their flat areas, so
  `grain_std` measures about 0–0.3 on 0–255. The prompt requires a ±1/255 dither (and some grain) to prevent banding,
  so our flat areas measure about 0.2–0.6. A difference of a fraction of one code value is invisible, but it shows as
  a large percentage, or as "0 → 0.2" where the reference's own value is 0.
- **`hue_highlights` (data-hud).** Fewer than 1% of pixels count as highlights, and they are split between
  amber markers and blue-white peaks. The circular mean therefore jumps by 100° or more from frame to frame **in the
  reference itself**, so it is not a usable target.
- **Vignette and corner ratios.** The vignette ratio is the corner-to-centre brightness. It depends on what
  content happens to sit in the corners: an "OIL" label, or the empty top-left wedge of the HUD. Both
  references are softly vignetted. I tuned our vignette by eye and by its average, but per-frame values still
  swing by ±40% or more.
- **oil-drums: shading model.** The last reviewer still finds our drums slightly darker and flatter than the
  reference, which has a broad sheen left of centre and a spot-like fall-off towards the right edge and corners.
  The first look-dev reviewers asked for the opposite (deeper blacks and a raking right-hand key), and the
  luminance percentiles now match within about 10%. The three V1 rounds are used up, so I froze it here.
- **oil-drums: saturation.** Our drums measure about 20–25% more saturated than the reference in the final MP4s:
  slightly warmer paint and more amber in the diamonds. The hue stays within about 10°. On near-black pixels, the
  saturation measure is very sensitive to the reference's chroma compression.
- **data-hud: layout identity.** The board is procedurally generated, so the exact widgets, the order in which
  clusters pass and the micro-text cannot be identical to the reference's hand-built board. The reviewers'
  remaining notes are of that kind: slightly fewer fan-out clusters, more legible numbers, a different mix of
  widget types.
- **data-hud: depth of field.** The reference's focus band runs a little more along the frame's diagonal. Ours
  follows the plane's depth gradient, which the camera roll sets. I matched the roll to the grid direction,
  which the reviewers confirmed, not to the blur direction.
- **Aspect ratio.** The references are 1.90:1 (900×474) and 1.77:1 (898×506). The deliverables are 16:9 as
  specified, so they show slightly more frame height than reference A.
- **Audio.** Reference B carries a stock music track. No audio was provided, so all four videos are silent, as
  instructed.
- **Stock watermark.** Ignored, as instructed. Nothing of it is reproduced.

## 7. Original content

- All geometry, textures, HUD widgets, numbers and labels are generated in code from seeded PRNGs.
- The only external assets are two SIL OFL fonts (Oswald 500, IBM Plex Mono 500), bundled with their licences.
- "OIL" and a generic flammable-liquid diamond are generic words and symbols, drawn with our own shapes. There
  are no logos, brand names or watermarks.
