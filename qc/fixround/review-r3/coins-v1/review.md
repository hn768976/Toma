# Review: coins-v1 (03-V1-coin-growth-arrows_v2)
Verdict: REJECT
Overall match to reference look: 5/10

## Issues
1. [BLOCKER] Coin edges have hard-edged, smeared reflection bars instead of brushed-silver reeds
   - Where: coins-v1_still_crop-centre_960_540_1920x1080.png, tall centre stack (x 800-1090, y 310-770); coins-v1_still_crop-glow-hotspot_1248_584_1280x720.png, centre stack (x 510-800, y 265-720); every pair, right half.
   - What: Each coin edge shows near-black navy bars with hard vertical boundaries, smeared sideways like a stretched low-res env map. The reeds only show as a faint barcode inside the bars. In the reference the edges are neutral silver with fine, regular reeds and soft, low-contrast shading. Measured on the tall stack in pair4, the dark end is far too deep and the specular peaks are too dim: V2 5th percentile is RGB 19/50/103 against the reference's 50/84/127, and V2 peak luma is 222 against 249. The result looks like painted poker chips, not metal.
   - Fix: Swap the hard-striped edge reflection for a blurred studio HDRI (pre-blur about 8 px at 1k, or edge roughness 0.08 -> 0.25). Model the reeds as a normal or bump map, about 120 reeds per coin at 0.02 depth, instead of colour stripes. Lift the darkest edge reflection to about RGB 50/85/130. Add one thin overhead strip Lightformer so each coin gets a crisp top-rim specular near 245 luma.

2. [MAJOR] The same reflection pattern repeats on every coin, and the stacks are perfectly aligned
   - Where: coins-v1_still_crop-hero-detail_1384_944_1280x720.png, the stacks at x 10-310 and x 710-1005 (the dark bar sits at the same x on every coin); coins-v1_still_crop-centre, tall stack.
   - What: Every coin in a stack has the bright band and the dark bars in exactly the same place, and all the coins are perfectly concentric. The reference coins are slightly offset and their highlights vary from coin to coin. This copy-paste regularity is a typical CG/AI tell.
   - Fix: Give each coin a random edge-texture or UV rotation (0-360 deg), a lateral jitter of 1-2% of the coin diameter, and a tilt of +/-0.5 deg. Keep the stack heights and layout unchanged.

3. [MAJOR] Arrows render as flat 2D cards, not extruded 3D arrows
   - Where: coins-v1_still_crop-centre, top arrow (x 850-1080, y 0-300); scratch crop of the 4K still at x 780-1120, y 1080-1560 (front-left arrow); every pair.
   - What: The head and stem are one flat fill. A row across the top arrow head in pair4 reads 174-176 luma from edge to edge, and a row across the stem reads 108-110. The reference head is shaded from 170 to 157 left to right, and its stem edges are brighter than its centre (99-101 against 91), which shows a bevelled, extruded body. V2 has no side face, no bevel and no rim, so the arrows look like vector stickers.
   - Fix: Extrude the arrow mesh by 0.15x the head width with a 0.02 bevel. Add a fresnel rim emissive (rim about +15% over the core) and a 10% left-to-right shading gradient across the face. Keep the existing positions and the stem fade unchanged.

4. [MAJOR] Pedestal top looks matte and flat, with no coin or arrow reflections
   - Where: coins-v1_still_overview.png, pedestal top under the stacks (x 400-1600, y 840-1000); pair4 to pair6, right half, foreground.
   - What: The reference pedestal is glossy. It carries soft reflections of the coin stacks and of the arrow glow, plus a light-to-dark falloff. V2 has only a uniform glow pool. Measured on the front pedestal patch in pair4, V2 is flat and over-saturated: green spans 108-126 against the reference's 78-170, and the mean blue is 235 against 198. The coins look pasted onto a coloured card.
   - Fix: Lower the pedestal top roughness from about 0.6 to 0.2. Add planar or SSR reflection at 25-35% strength, blurred about 4 px. Desaturate the top albedo so the mean front patch lands near RGB 55/115/200.

5. [MAJOR] Front corner edge glow strips do not meet, leaving a black notch
   - Where: coins-v1_still_overview.png, bottom centre at the pedestal front corner (about x 850-875, y 1005-1015), which is about x 1700-1750, y 2010-2030 in the 4K still; also visible in pair5 and pair6, right half, at the bottom corner.
   - What: The two cyan edge strips stop short of the corner, and a black wedge sits between them on top of the rounded vertical bevel post. This broken shape stays at the bottom centre for the whole clip.
   - Fix: Mitre the two edge-glow strips so they join at the corner, or extend each by about 0.5% of the pedestal width. Wrap the same emissive around the top of the vertical bevel cylinder so the three edges share one continuous highlight.

6. [MINOR] Arrow glow sits only at the apex, as a pin-point sparkle, with almost no halo along the edges
   - Where: coins-v1_still_crop-glow-hotspot_1248_584_1280x720.png, the apex of the left arrow (x 238, y 232) and the right arrow (x 1187, y 195); scratch crop of the 4K still at x 780-1120, y 1080-1560.
   - What: The only glow is a small hot point at the tip; the lower head edges and stem sides have a hard edge with almost no halo. The reference has an even, soft halo around the whole silhouette. Measured in pair4, the background just outside the head is +8 luma over the far background in the reference but only +4 in V2.
   - Fix: Remove the apex point-light or specular sprite. Apply bloom to the whole arrow emissive (threshold 0.9 -> 0.75, radius about 0.4, intensity 0.6) so the halo follows the full outline.

7. [MINOR] Dark streak marks on the plain coin centres
   - Where: 4K still at x 2460-2820, y 1570-1640 (the low two-coin stack, front right; about x 1230-1410, y 785-820 in coins-v1_still_overview.png) and x 1790-2150, y 1520-1580 (the front-centre stack top coin); also coins-v1_still_crop-hero-detail, top coin of the stack at x 215-525, y 370-395.
   - What: Two dark dashes cross the plain raised centre inside the beaded ring, reflections of thin dark env features. They read as scratches or a smiley mouth, so the centre no longer looks plain.
   - Fix: The blurred HDRI from issue 1 removes these. Otherwise raise the face roughness to 0.3, or rotate the env map about 40 deg so no thin dark band crosses the face.

8. [MINOR] Background haze is too strong in the opening seconds
   - Where: coins-v1_pair1_t00.83s.png, right half, the background band above the pedestal (y 250-360); contact sheet rows 00s and 01s.
   - What: The reference opens near-black and stays dark until the arrows arrive. V2 already shows a bright blue horizon band. Measured in pair1 at y=100, V2 is RGB 0/5/26 against 0/1/9, and at y=350 it is 0/72/159 against 6/54/119. By pair4 the two match, so only the intro is lifted.
   - Fix: Ramp the background haze intensity from 0.6x at t=0 up to 1.0x by t=2.0 s. Keep the top 10% of the frame at or below RGB 0/2/10 at t=0.

## Checklist
1 material realism: issue #1, #2, #4, #7 / 2 lighting match: issue #1 (no crisp rim strip), #4; contact shadows present (ok) / 3 contrast: issue #1, #8; blacks otherwise match (pair4 top-corner RGB 0/8/31 against 0/10/34) / 4 glow tight, no wash: issue #6; no bloom veil or pink wash / 5 depth order: ok (stack-top arrows behind their stacks, front-centre arrow in front, no intersections seen) / 6 broken shapes: issue #5 / 7 smeary blur: issue #1 (coin-edge smear); no DOF/motion smear elsewhere / 8 banding: ok (faint steps only under a heavy contrast stretch of the top-right background; not visible at normal viewing) / 9 cheap / AI look: issue #2, #3 / 10 technical: ok (no noise, fireflies, stray pixels, border artefacts or letterboxing; 16:9 3840x2160; no watermark-like text in V2)
