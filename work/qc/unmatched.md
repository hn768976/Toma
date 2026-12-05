**iridescent-bubble (A)**

- **Per-frame refraction clutter and the smeared, doubled rim.** The reference is a filmed (or
  heavily motion-blurred) bubble: its rim is a thick band of overlapping smeared arcs that changes
  shape every frame, and its interior is full of small refracted crescents and glints. The
  rebuild has a crisp main rim line with two broken, wavy arcs inside it, five rim glints and slow
  caustic streaks. That reads as the same kind of rim at a glance, but it is calmer and cleaner
  frame to frame. Matching the clutter exactly would mean simulating real refraction of an
  unknown studio, so it was not attempted.
- **Exact flicker phase.** The interior colour and brightness follow the reference's measured
  keyframes every 0.2 s, plus seeded noise for the fast flicker (relative std-dev ≈ 0.3). The
  noise does not reproduce the reference's frame-by-frame flicker sequence, only its strength and
  speed.
- **Start-frame wash and end-frame reflections.** At 0 s the reference has a large, bright cyan
  wash across the upper left; V1/V2 have a smaller, dimmer highlight there. At 14 s the
  reference's interior is darker, with a few small, sharp white reflections; ours is a lighter
  grey with one soft glow at the lower right. Making the wash larger flattened the volume in the
  other frames, and the reflections were tried as small "window" glints but read as artefacts.
- **Rim level.** Over the whole clip the measured rim annulus is ≈ 17% darker than the
  reference's (84/102/117 vs 101/128/139 RGB). The reference rim is lifted by its blur and
  compression. Raising ours further made it read as a neon ring (tried and rejected).
- **Look measures.** Several numbers stay outside ±10%:
  - `detail` and `grain` are lower than the reference's, which carries H.264 block noise and a
    watermark.
  - The glow radii differ: the reference's halo comes partly from compression smear.
  - `haze_top` / `haze_bot` move with where the highlight sits in a given frame.
- **The watermark** is ignored, as instructed. The reference's interior means are inflated by
  it, so our interior is ≈ 2–10% brighter on average (86/110/127 vs 85/101/114).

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
