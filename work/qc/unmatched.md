**iridescent-bubble (A)** (revised version; see section 8)

- **The broken, flickering texture of the filmed rim.** The reference is filmed (or heavily
  motion-blurred) and compressed: its rim breaks into short, sharp, flickering streaks with
  clipped white flecks that change every frame. The rebuild has eight thin wandering film
  strands, short streak highlights and drifting glints. Its rim levels match (p90 within a few
  percent at 7 s and at the end), but it stays smoother and peaks a little lower (p99 about
  225–245 against 246–251). Finer sparkle was tried twice: reviewers read it as noise dots
  (round 9), and its absence as "too smooth" (round 10). The final version sits between the two.
- **Exact placement of the interior reflections.** The large-scale light follows the reference
  frame by frame through the measured light map (9 rings × 24 sectors), so colour and brightness
  per region match. Smaller reflections inside one cell (the reference's distinct white blobs at
  the bottom and lower right at the end) are smoothed into the cell, so they read softer.
- **The flashes behind the watermark.** The reference's centre flashes bright in its last
  frames, but much of its centre is covered by the watermark. The watermark is masked out of the
  measurement, so the centre is measured from the uncovered pixels only. Ours ends a little
  darker in the centre (about 54 against 84, where the reference's value includes the text).
- **Look measures.** `detail` stays below the reference (the watermark text and H.264 noise
  count as detail there), and the glow radii differ because the reference's halo comes partly
  from compression smear. V1 ends at 89/115 measure-frames within tolerance over 5 frames (77%),
  against 81/115 before the revision. Rim and interior colour over the clip: interior
  89.8/108.6/122.4 against 84.5/101.0/113.7, rim 91.8/111.3/122.8 against 100.8/128.1/138.5.
- **The watermark** is ignored, as instructed. It is masked out of the light map, so it leaves
  no trace in the video.

**fluted-glass (B)**

- **Shimmer.** The reference changes 2–3× more from frame to frame. Most of that is H.264 noise
  in a 768×432 source; the rebuild has a slow looping shimmer instead, so the loop stays
  byte-exact.
- **Two faint extra lines near the frame edges** in the reference are compression ringing and
  were not reproduced.
- **Glow measures.** `glow_r50` swings far from the reference on two of the three look-dev
  moments. The measure is unstable on a frame-filling texture with no dark background (its
  radius is defined by a brightness fall-off that barely exists here). `detail` is 7–28% lower
  because the reference's line contrast is sharpened by compression.
- **V2 fringes.** In the cobalt palette the chromatic fringe is the red channel of a blue image,
  so it is physically weaker than the reference's pure red fringe on amber (the V2 reviewer's
  only remaining note).
