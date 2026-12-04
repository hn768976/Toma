# 02-V2-ribbed-curtain — visual match round 3 (fresh sub-agent; final round)
- Palette change clearly visible: YES. Same concept & quality: NO ("close").
- Hard vertical seam / standout bright line at x~655 of 960 with lighter band to its right (also flagged on 01 round 3).
- Left-side thin lines lower contrast than ref; dark red troughs give more corrugation than the ref's flatter background.
- Lines brighten toward the bottom (hot streaks bottom-right); ref even top to bottom.
- Spacing more regular than ref.
- Motion: both near-static; ref shimmer slightly more visible.
Post-round fix (applied to the final render of 01 and 02): the seam was a fine-flute edge lining up with a main-rib edge and the two
catch-lines adding up -> lines now combine with max() (column peak at x~657: 163 -> 150, median rib peak 118);
lineBottom 0.25 -> 0.1 (less bottom brightening).
Outcome: the round limit (3) was reached without a "yes" on the second question; recorded as an open item in the QC report.
Correction: max() over-corrected (line contrast -40 %, Laplacian -79 % vs ref in the look-over-time check). Final version uses a
screen-style combine (main + fine*(1-main)) and edgeLine 0.8->1.15, lineBottom 0.18; look-dev back within ~+-5 % on luminance,
Laplacian -13/+6/-1 %, column peak at x~657 152 vs median rib peak 119.
