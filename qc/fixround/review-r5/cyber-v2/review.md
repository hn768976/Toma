# Review: cyber-warning-windows_v2-V2
Verdict: ACCEPT (as a standalone clip, nothing I can see would get it rejected on quality). This does not cover distinctness from V1: see issue 1. That issue becomes a BLOCKER if V1 and V2 are submitted to the same agency as separate items.
Overall match to reference look: 7/10

Answers to the client questions:
- (a) Is the camera change clearly visible? Only during the fly-in, not after it. At t=1 s (pair1) the hero panel is clearly yawed: the header bar and top edge rise to the right, and a thin slab edge is visible on the right side. From t=3 s to t=11 s (pairs 2-6) the hero panel is square to camera. Its left and right header ends have the same height (about 35 px at 960 px wide), its centre stays at x of about 518-524 in the V2 half, and the side tiles (folder, doc, AI, DATA) only spread outward symmetrically. That is a straight push-in with no orbit parallax. In addition, the V2 4K still is pixel-identical to the V1 4K still (difference 0 over all three crop regions and outside the overview boxes). For about 9 of the 12 s, V2 looks like V1.
- (b) Is everything else the same concept and quality? Yes, broadly. The same panels, icons, warning set and depth layering are used. Global tonality matches the reference closely from t=3 s on (median ref 59/134/180 vs V2 58/133/181 at t=7 s; 1st percentile 20/49/84 vs 20/46/83). The glass, rim, glow and lack of banding are at the same level as V1. The differences are listed below. None of them is a BLOCKER.

## Issues
1. [MAJOR] Arc move not readable after the fly-in, so V2 is nearly a duplicate of V1
   - Where: pair2_t03.00s to pair6_t11.00s, right half, hero panel (V2 half x of about 185-865, y of about 85-455). The 01-V1 still compared with the V2 still crops: bit-identical.
   - What: The hero panel never shows a side angle after about 2.5 s. Its vertical edges stay parallel and equal in length, and the background code columns do not slide laterally against the panels. Agencies (Adobe Stock in particular) reject near-identical submissions as "similar content", and this client change is not delivered over most of the runtime.
   - Fix: Keep the orbit going through the hold. Sweep camera azimuth continuously, for example -12 deg at 3 s to +12 deg at 12 s around the hero centre, instead of letting it settle at 0 deg. Then re-export the 4K still from a frame where the yaw is at least 8 deg.
2. [MAJOR] Glass overlap over the DATA tile renders as a bright opaque patch and hides the icon frame
   - Where: still_overview, x 375-530, y 795-910 (4K: x of about 745-1060, y of about 1540-1830). The same spot is visible in pairs 2-6, V2 half, lower-left (full-image x of about 1105-1250, y of about 385-455).
   - What: Where the hero panel's lower-left corner covers the DATA tile, the overlap is a flat, saturated blue rectangle (53/160/236). That is brighter and more saturated than either the panel alone (50/130/181) or the tile alone (53/132/182), so it reads as additive blending, not glass. The white icon frame behind it disappears completely instead of showing through, and the top of the "DATA" letters is cut by the hero edge. In the reference, the DATA icon sits clear of the hero overlap and the overlap reads as tinted glass.
   - Fix: Render the hero glass with real transmission over the tile (transmission 1.0, thickness about 0.05, roughness 0.25-0.3, so the white frame stays visible and blurred under it). Disable additive blending on the panel and tile materials (`blending = NormalBlending`, `depthWrite = true` on the opaque tile). Nudge the DATA icon down/left inside its tile by about 4 % of tile height so the label clears the hero's bottom edge. The tile layout itself is unchanged.
3. [MINOR] Code layer greyer and dimmer than the reference's glowing cyan code
   - Where: pair4_t07.00s, V2 half, bottom code block (full-image x of about 1490-1690, y of about 460-540), top code block (x of about 1300-1670, y of about 0-70), right edge (x of about 1850-1928, y of about 80-400).
   - What: Code glyphs sample at 87-92/122-137/147-167, a desaturated grey-blue. The reference code at the matching bottom block is 55/156/192, a saturated cyan, and its left-side code reaches 247/249/255 with a cyan bloom. V2 reads as plain monospaced text rather than the reference's dense, luminous data columns.
   - Fix: Change the code text colour to about #3FC8FF, raise its emissive intensity by about 1.6x, and lift the code-column bloom so glyph cores sit around 200+ in G/B. The bloom threshold stays above the panel brightness, so the glass does not bloom.
4. [MINOR] Warning red slightly pink/salmon compared with the reference
   - Where: pair2/4 V2 half, big triangle (full-image x of about 1340-1500, y of about 200-340). Crop hero-detail, big triangle tube core (x of about 520-990, y of about 50-470).
   - What: The median stroke colour is 246/97/117 in V2 vs 246/77/88 in the reference. The tube core is a clipped flat plateau of 255/122/122, about 25 px wide at 4K. That makes it read as pinker and slightly flat next to the reference's deeper red. The glow halo itself is tight (about 50 px falloff at 4K, no wash over the glass), so the halo is fine.
   - Fix: Shift the warning emissive colour from about #FF6A78 to #FF3B3B and lower the core emissive by about 15 % so the centre line is not clipped to a flat plateau.
5. [MINOR] Opening frame much emptier and darker than the reference fly-in
   - Where: pair1_t01.00s, V2 half, whole frame.
   - What: The V2 median is 28/56/91 vs the reference's 56/121/167. The reference opens with large near-camera bright panels and red defocused triangles filling the frame. V2 shows mostly empty dark background with small mid-distance panels. This is partly a result of the new camera path, but the first second reads less energetic and less "busy cyber" than the reference.
   - Fix: Start the arc about 15 % closer to the panel cluster, or start with a wider lens (about 24 mm, then easing to the hold focal length), so that two or three of the existing foreground panels cross the frame edge during 0-1.5 s, as they do in the reference.
6. [MINOR] V2 4K still is identical to the V1 still
   - Where: 01-V1 still vs still_crop-centre / hero-detail / glow-hotspot (pixel difference 0) and still_overview (difference 0 outside the red boxes).
   - What: The deliverable still does not show the V2 camera at all. As a poster frame or thumbnail it cannot be told apart from V1. Either it was not re-rendered from V2, or it was taken at the one moment where the arc offset is zero. I cannot tell which from these files.
   - Fix: Re-render 02-V2-cyber-alert-windows_v2.png from the V2 timeline at a frame with clear yaw (for example the t of maximum azimuth after the fix in issue 1).

## Checklist
1 material realism: issue #2 (the glass otherwise reads as thin slabs: frosted refraction of the code behind, cyan rim, and a visible slab edge at the t=1 s angle)
2 lighting match: ok (soft top-left highlight on the hero glass and cyan rims match the reference mood)
3 contrast: ok from 3 s on (blacks and median match the reference within about 3 levels); issue #5 for the opening
4 glow tight, no wash: ok for the halo (no red wash, unlike the reference's red bloom at 1 s); hue issue #4
5 depth order: issue #2 (DATA tile overlap); the rest is ok (hero in front, side tiles behind, blurred foreground tiles in front)
6 broken shapes: ok (no torn geometry; small triangles keep their shape and underline bars; at 1 s the angled view shows panel edges with no missing backsides or gaps that I can see)
7 smeary blur: ok (the defocused foreground tiles and code look like lens blur; no doubling on icon edges)
8 banding: ok (contrast-stretched 4K regions of the glass interior, the foreground tile and the background show no contours; the still is dithered/noisy)
9 cheap / AI-made look: issue #3 (the code layer reads as generic text); otherwise ok
10 technical: ok (16:9, no letterbox, no stray pixels or fireflies seen, no watermark-like text in V2); issue #6 (still identical to V1). I cannot judge flicker between frames from 2 s spaced pairs, and the brief's description of the extra file (contact sheet / triptych) does not match the file, which is a single 3840x2160 V1 still.
