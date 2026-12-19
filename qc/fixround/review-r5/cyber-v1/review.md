# Review: cyber-warning-windows_v2
Verdict: ACCEPT
Overall match to reference look: 7/10

## Issues
1. [MAJOR] Warning strokes look like outlined hollow tubes, not neon
   - Where: crop hero-detail, hero triangle (x 520-990, y 50-470), plus all small triangles; pair1 (V2 half, x 1300-1580, y 200-330), where the small triangles' exclamation bars read as a doubled "!!".
   - What: In a cross-section of the hero stroke (crop hero-detail, x=700, y 440-470), each edge has a saturated dark-red contour (255,59,78) and the centre is a flat, paler salmon fill (255,120,120). The core is less saturated than the edge and no brighter than it, so the stroke reads as a vector outline with a pink fill rather than an emissive tube. The reference hero triangle (pair4 left, x 400-540, y 205-335) is a solid red stroke with no inner contour. At small sizes and in motion the contour splits the "!" into two lines.
   - Fix: Draw each icon stroke as one solid emissive path with no separate outline stroke. Use a core colour of about (255,70,70), set the bloom/halo to the same hue, and let the brightest values sit at the centre of the stroke, not at its edges.
2. [MAJOR] Background code is grey-white instead of cyan
   - Where: Every pair, V2 half. Samples: pair4 bottom-centre code (x 1508-1708, y 470-540), top-centre code (x 1348-1568, y 50-80), right-edge code (x 1880-1928, y 80-300). Also the overview's top code block (x 450-1450, y 0-150).
   - What: The brightest 3% of V2 code pixels average (90,137,167) at bottom-centre and (100,137,160) at the right edge. These are desaturated grey-blue values with red too high. The matching reference regions are (47,109,154) and (113,220,254): saturated cyan, glowing on the far layers. V2's code reads as pale terminal text on navy, not cyan data streams. The top-centre code is also brighter than the reference's (85,114,141 vs 26,49,83), which adds clutter.
   - Fix: Change the glyph colour to about #40C8FF (64,200,255). Set opacity to 0.35 on the far layers and 0.6 on the near layers, and drop the top-of-frame layer opacity by about 40%.
3. [MAJOR] Defocused warning icons lose their triangle shape during the fly-in
   - Where: pair1, V2 half, bottom centre (x 1230-1310, y 465-540) and top-right (x 1820-1928, y 20-140).
   - What: The bottom-centre icon blurs into a rounded pink gumdrop. Its hollow interior fills in (centre 245,147,184) and no triangle edges or "!" remain. The top-right icon is a soft rounded wedge. The reference's defocused icon in the same frame (pair1 left, x 240-345, y 395-495) keeps straight edges, a hollow centre and a visible "!".
   - Fix: Clamp the depth-of-field circle of confusion for emissive icon layers to at most 8 px at 1080p (about 16 px at 4K), or open the aperture less during 0-1.5 s, so near icons stay triangle-shaped.
4. [MAJOR] DATA tile and hero glass overlap forms an over-saturated square
   - Where: pairs 2-6, V2 half, the hero panel's bottom-left corner over the DATA tile (pair3 x 1165-1240, y 385-440). Overview x 375-530, y 790-910.
   - What: The overlap samples (52,158,233), which is more saturated and bluer than either layer alone (hero glass 50,132,183; DATA tile 66,177,231). Glass in front of glass should absorb and darken slightly. Here the colours add like a screen or additive blend, so a flat bright square reads as a 2D layer stack. It is the one spot where the glass stops looking physical, and it sits next to the hero in every frame. The overlap itself is locked layout; this issue is only about how it is rendered.
   - Fix: Render panel glass with normal or multiplicative transmission, not additive/screen. The overlap should then land at about (45,120,175). Alternatively, cap the summed panel tint opacity at 0.6.
5. [MINOR] Navy background slightly lifted against the reference
   - Where: pair4 and pair6, V2 half, the gap above the hero (x 1368-1568, y 30-70) and below it (x 1388-1528, y 470-530).
   - What: Above the hero, V2 is (29,56,93) against the reference's (21,42,74). Below it, V2 is (34,68,114) against (21,53,94). That is about 25-35% brighter in the darkest areas, so the background has less depth and looks slightly milky behind the panels. The frame-wide black point (p0.5 luma 48 vs 51) and mid-tones (p50 126 vs 126) match, so the lift is only in the background plate.
   - Fix: Bring the background gradient down by about 20% (for example, base #1D3A5D to #16304E) and leave the panels unchanged.
6. [MINOR] Browser title bar is near-white and opaque, reads as plastic
   - Where: pairs 2-6, V2 half, hero title bar (pair4 x 1170-1715, y 92-128). Overview x 375-1505, y 170-260.
   - What: The bar samples (210,230,244) against the reference's (175,183,197). It is bright, cool-white and shows no transmission, while the reference bar is a mid-grey translucent strip. It is the brightest flat area in the frame and pulls attention from the warnings.
   - Fix: Change the title bar fill to about #B0B8C6 at opacity 0.85, so the code behind shows through slightly.

## Checklist
1 material realism: issue #4, #6 (the panels otherwise read as frosted glass with a thin bright cyan rim and blurred code behind them; real refraction cannot be told apart from blur at this scale) ... 2 lighting match: issue #2 ... 3 contrast: issue #5 (highlights ok: 0-4 near-white px in V2 frames, no clipping) ... 4 glow tight, no wash: issue #1 (halo is tight, about 25 px at 4K, with no frame-wide veil and no red wash over objects) ... 5 depth order: ok (hero in front, side tiles mid, large defocused foreground panels at the edges, no intersections) ... 6 broken shapes: issue #3 ... 7 smeary blur: ok (code streaks at t=1 s are plausible fly-in motion blur; the code behind the glass is blurred evenly; no doubling or ghosting) ... 8 banding: ok (all three 4K crops have about 1.4 code-value grain and no contour steps in the panel gradients or glow halos) ... 9 cheap / AI-made look: issue #1, #2 ... 10 technical: ok (no watermark-like text, no letterbox, mean luma steady at 121-123 across pairs 2-6, so no sign of flicker; frame borders could only be checked on the downscaled overview, which is clean)
