V1 fluted-glass visual match, round 1 (fresh sub-agent; 3 reference frames + 3 V1 frames at 0/150/299).
Verdict: "very close"; layout, line count (25), spacing (within 1 px), brightest cores (255,217,84 vs 249,217,79), fringe sides, edge darkening all match; nothing missing.
Differences listed:
1. Line cores at the frame edges more pastel/lime (ref saturated gold on the left, olive-green on the right).
2. Ref has a broad warm glow ramp (~6-10 px at 768 wide) on the left side of each line; V1 rises only 2-3 px (flatter pleat shading).
3. V1 centre ~5% darker (luma 109 vs 115); left/right thirds match.
4. Red fringes slightly more orange and softer-edged in V1.
5. Ref changes 2-3x more frame to frame (partly compression noise); V1 reads a little more frozen.
6. Darks match; right-edge darks slightly redder in V1.
7. Ref has compression grain; V1 clean.
Fixes: added a soft asymmetric glow ramp leading into each line (lineGlow 14, width 7/768), centre lift 3%, and a blue-only fade of the line core toward the frame edges (coreFade [0,0,0.45]) so the edge cores read gold/olive instead of pale lime.
A stronger core fade (G 30%, B 90%) and a wider glow (26) were tried and rejected: they cut the measured detail by 30-45% (line contrast), see look-dev numbers.
Look-dev after fixes: 19/23, 22/23, 22/23 within tolerance (before: 20, 21, 21).
