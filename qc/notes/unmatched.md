- **A, the shape of the wave.** The reference is a sculpted, multi-layered sheet with several translucent folds stacked in depth, and long glowing "fibre" streaks where out-of-focus folds overlap. Ours is a procedural sum-of-sines terrain, built so the loop and the V2 fly-over are exact. It fills the same part of the frame, but it shows fewer overlapping folds and fewer long streaks.
  The final fixes (deeper near focus, legible foreground triangles, smaller bokeh) were made after the third and last allowed visual-match round, so no fourth independent check was run for V1. The V2 check after them is listed above.
- **A, share of very bright pixels.** The reference's crest has more near-white pixels (0.3–0.4% above 90%, against about 0.02–0.2% for ours). Pushing the crest sparkle up to match produced the hard white rim the reviewers objected to, so the look was balanced in favour of the visual reviews.
- **A, Laplacian detail.** The reference's fine-detail figure includes its watermark and compression ringing. Ours is 40% lower on some frames, by design.
- **B, fine grain and compression texture.** The reference is filmed paper with H.264 blocking. Three independent reviewers called our grainier versions "too grainy" or "digital", so grain was set below the reference's measured `grain_std` (−30% in the final encode).
  The reference's watermark is not reproduced, as instructed.
- **B, hue of a near-grey sheet.** With a saturation of 0.013, the reference's shadow and mid hues swing between drawings (shadows 328° → 16°). Ours follows the average split tone, so individual frames can differ by more than 10° on those two hue measures. Luminance stays within ±1%.
- **Duration.** Both references are not whole frames at 30 fps (A is 29.97 fps over 13.013 s; B is 25 fps over 11.413 s). Both finals are 0.013 s shorter, within one frame as required.
- **Look-over-time for V2 of A.** The fly-over changes framing, so its measures differ from the static reference by design. The palette, light and grain settings are identical to V1.
- **A V2 (fly-over) did not reach "same concept and quality: yes"** in its three independent checks. The change itself was judged clearly visible every time. The reviewers' remaining objections:
  - the sheet reads as a twisting ribbon, because the moving camera passes over steep crests;
  - large cored bokeh in the foreground;
  - **dark stripes in the blurred near surface.**

  The stripes are a side effect of the last fix round. Lowering the dot blur cap kept near fabric legible, but the near dot rows (0.04 world units apart in depth) are then spaced further apart than their blur, so they band instead of merging.
  The proper fix is a denser near lattice, or blur sized to row spacing. That means another fix and render cycle (about 30 min plus a check), beyond the three attempts the brief allows per item. It is the first thing to change next: `DOTS.dz` in `src/config.ts`, or `cocMaxDots` in `src/look.ts`.
- **A V1** shares the same renderer, so the same striping can appear in its blurred foreground when the near surface comes close to the lens. V1's camera is static and further from the crests, so it is much less visible there.
- **A over time.** Hue (within 6°), saturation (within 5%), dark levels (p5 within 7%) and vignette hold throughout. Around 8–11 s, where the reference's crest is brightest and most contrasty, ours runs 17–27% brighter in the mid-tones, with lower contrast and fewer near-white pixels. Our terrain's motion is not the reference's sculpted animation, so the moments of peak contrast do not line up.
