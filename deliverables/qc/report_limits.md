## 8. What could not be matched (and why)

- **HUD grade (B, videos 03/04).** The final LookDev is still outside tolerance on several measures:
  - highlights (lum_p95/p99) about +23–25%;
  - local contrast +17–51%;
  - glow radius;
  - vignette about −21%.

  Three causes:
  - The reference is a 596×336, heavily compressed preview with a watermark over the centre. Compression softens edges and lowers measured local contrast and glow peaks.
  - The visual check's main complaint was that ALERT wasn't the sharp, hot hero. Making it crisp and bright raises the highlight and contrast measures.
  - The look-check agents and the numbers disagreed. All three look rounds described the attempt as brighter, flatter and hazier, while the median luminance stayed within about ±12%. I settled between the two in `src/look.ts`.
- **Reference grain (A).** It measures about 0 because compression removed it, so the grain metric is effectively noise. A small grain (0.0055) is kept for anti-banding and texture.
- **Glow metrics (A).** Not applicable, because the rating dashboard has no emissive elements, so they are skipped (`--skip glow`).
- **Badge digits (A) and meter levels (B).** These follow seeded random sequences with the measured hold times (9–12 frames for the badge, 10–20 for the meters), not the reference's exact values. The visual checks noticed this: 4.4 against 4.9 at the middle frame. Copying the exact sequence would copy content.
- **Icons, text and code.** All original, drawn in code in the same style:
  - avatars: man with collar and tie; woman with long hair and a white face;
  - "Send us your feedback" / "Your Review" layout;
  - pseudo-code lines;
  - ALERT wording.

  They are meant to read like the reference's, not to be copies of it.
- **The ALERT and triangle flicker.** It reuses brightness envelopes measured from the reference, frame by frame. These are timing data only, with no pixels. `FLICKER_SOURCE` in `src/config.ts` switches to a procedural flicker.
- **V1 visual-check limit.** Videos 01 and 03 used all three agent rounds. The fixes after round 3 were checked by me, not by another agent: the woman icon and collar (01), and the ALERT sharpness, reveal timing, code suppression and push-in (03). The V2s were re-checked by agents after their fixes (§5.6).
- **Watermark.** The "shutterstock" watermark in both references is ignored, as instructed.
- **Resolution.** The references are 596×336. Every measurement in this report compares them with 1080p renders downscaled to 596×336. Fine detail at 4K is designed, not measured.
- **V2 of A ends on the review cards.** Video 02's camera ends with the cards filling the top two-thirds and plain panel below. That is the point of the move (rating block → reviews). The counters leave frame in the last ~3 s.
- **HUD frame line work (B).** The reference frame looks like several nested, thin outlines. Mine is a single outline with interior dashes, dots and bars, which keeps the same chamfered, tabbed silhouette.
