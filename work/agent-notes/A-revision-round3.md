Revision, third pass: fresh sub-agents on the full render with the round-2 fixes (soft fringe shell, rim zone moved outward, fewer crescents, dimmer glints).
V1: "close recreation, roughly 75%". Remaining differences listed:
1. Inner reflections soft and blurry; the reference has crisp, hard-edged highlights.
2. Rainbow rim less saturated and less crisp (rim p99 228 vs 246).
3. 7 s frame duller, about 20% darker.
4. Outline slightly lumpy.
V2 (camera clause): CHANGE CLEARLY VISIBLE: YES, SAME CONCEPT AND QUALITY: **NO**. "The reference rim is a wide, streaky band of bright iridescent light, with broad sheen on the limbs and strong pink, green and cyan flashes. Set 2 has a thin, even outline with dot-like bead highlights." "Set 2 has no crisp hotspots. Its interior is a blurry, painterly wash."
Fixes after this pass:
- Light map re-measured at 9 rings x 24 sectors (was 6 x 16), so the large-scale light holds sharper patches. The finer centre cells picked up the stock watermark (a faint bow-tie shape in the middle), so the measurement now masks the watermark: it is the sharp detail in the clip's temporal median, inside the text box. Masked pixels are left out of every cell's median.
- Rim rebuilt as a wide band of five broken, overlapping streak layers at stepped radii (about 0.85-0.985 R). Each has its own radial wobble, a long-arc gate and its own thin-film colour, so pink, green and cyan flashes alternate and the hot cores go white. The single neon outline and the bead-like highlights are gone. Rim saturation 0.32 -> 0.7.
- Light map contrast expanded around each frame's mean (v' = m (v/m)^1.3), because cell medians average away the reference's light/dark contrast.
- Studio-light reflections set to medium size and lower gain, because small sizes read as stray dots. Rim glints dimmer (0.6 -> 0.35) and longer.
