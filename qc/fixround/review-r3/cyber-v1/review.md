# Review: cyber-warning-windows_v2
Verdict: REJECT
Overall match to reference look: 6/10

## Issues
1. [BLOCKER] Hero warning triangle glow halo is hard-clipped (visible triangular "plate" edge)
   - Where: crop hero-detail, around the right leg of the hero triangle: the halo ends in a hard edge at about x=166 (row y=100), x=282 (row y=300), x=278 (row y=420). Also crop centre, bottom-right of the top-left quadrant (x 700-960, y 270-540) and top-right of the bottom-left quadrant (x 660-960, y 540-770). Also overview around the hero triangle (x 800-1090, y 400-660).
   - What: the red falloff does not reach the panel colour. It stops in a 4 px step about 45 px (4K) outside the stroke, with R dropping 67-71 -> 51. That leaves a lighter triangular halo with a sharp outline around the hero icon. It reads as a compositing/bloom-buffer clip on the focal element in every frame from about 3 s on. The small triangles fall off smoothly, and so do the reference glows.
   - Fix: give the hero glow layer a bounding box/render-target padding of at least 3x its largest blur radius (e.g. pad 48 px -> 160 px at 4K), or apply the wide glow pass full-frame after compositing. Check that the Gaussian tail reaches <1/255 before any mask edge.
2. [MAJOR] Warning strokes are flat, clipped salmon with a hairline dark-red outline (sticker neon)
   - Where: crop hero-detail, hero triangle stroke (row y=300, x 194-234); crop centre, all seven triangles; pair3-pair6 right half, all triangles.
   - What: across the whole tube width the stroke is a flat plateau of RGB about (255,141,141), with no hot core gradient. A 1-2 px darker outline of about (254,90,105) sits at the tube edge, so it reads as a vector shape with an outline stroke, not an emissive tube. Red pixels in pair4 average (245,110,117) in V2 against (238,80,96) in the reference, so V2 is pinker and more washed than the saturated reference red.
   - Fix: set the emissive base to about #FF2438, with a radial tube profile: near-white-pink core only in the centre 30% of the stroke width, falling to saturated red at the edge. Remove the 1 px outline stroke. Lower emissive intensity / exposure into the tonemapper (e.g. 2.0 -> 1.3) so the stroke stops clipping at R=255 across its whole width.
3. [MAJOR] Overall grade too dark and navy, missing the reference's luminous cyan haze
   - Where: pair2-pair6, right half vs left half, especially the left and right margins and the band behind the side tiles (V2 x 968-1010 and 1860-1928).
   - What: the reference frame is bright turquoise with glowing defocused code and cyan haze filling the depth. V2 is deep navy (background about (21,45,78)) with dim content between panels. Pair4 median luma: ref 121, V2 103. Mean RGB: ref (70,132,175), V2 (63,110,147). The mood reads darker and flatter than the reference.
   - Fix: add distance haze/fog of about #2A86B8 at 30-40% on the far code layers, and lift background exposure by about +0.4 EV, keeping black point at 0 (shadows near the hero rim can stay dark).
4. [MAJOR] Background code is thin, dim, non-glowing and too legible (generic IDE look)
   - Where: overview top band (x 450-1370, y 0-160) and bottom right (x 1040-1420, y 930-1075); crop glow-hotspot bottom-left (x 0-480, y 430-720); pair2-pair6 V2 top centre (x 1230-1700, y 0-100).
   - What: code is small, thin, grey-blue, crisp, readable JavaScript ("async function parse(queueState) {") with no emission. The reference code columns are dense, bright cyan, glowing and soft. The V2 layer looks like an editor screenshot rather than depth-layered data, and the side margins look empty.
   - Fix: make the code text emissive about #7FE6FF at 1.5-2x, use a heavier weight or larger size on the near layers, add a cyan glow (radius about 6 px at 1080, 30% opacity), and defocus the far layers 4-6 px at 1080 so only the nearest layer stays sharp.
5. [MAJOR] Panels read as frosted tinted plates, not thin glass
   - Where: overview hero panel (x 370-1510, y 165-910) and side tiles; crop glow-hotspot hero right edge (x 660-672, y 0-390) and bottom edge (y 380-392).
   - What: the code behind the hero is only uniformly blurred and dimmed, with no refraction offset near the edges. The rim is a constant-width, constant-brightness cyan line with no fresnel ramp and no specular. The body is an almost uniform teal (about (46,112,153)). In the reference the panel body is more luminous and the bright edge glows. V2 leans "frosted acrylic".
   - Fix: add edge-weighted refraction (displace the background by 8-12 px at 4K within 40 px of the panel edge). Use a fresnel rim with brightness ramping 0.4 -> 1.0 toward the silhouette plus a tight rim bloom (radius 4 px at 4K). Add one soft diagonal specular sweep at about 8% opacity on the hero.
6. [MAJOR] DATA tile is in front of the hero panel (depth order)
   - Where: overview, DATA tile overlapping the hero's bottom-left corner (x 370-535, y 790-910); pair3-pair6 V2, DATA tile vs hero bottom-left corner (about x 1110-1240, y 385-455).
   - What: the hero's rim and corner show through the DATA tile, so DATA is composited above the hero and is just as sharp. In the reference the DATA tile sits behind the hero glass and is defocused. Here the hero is not the front-most layer.
   - Fix: move the DATA tile in z behind the hero (e.g. hero z 0, DATA z -0.6) and scale it up to keep its locked screen position, so the hero glass overlaps it and DOF softens it.
7. [MAJOR] Defocused fly-in triangles lose the "!" and read as glossy pink plastic rings
   - Where: pair1 V2, top-right foreground panel (x 1820-1928, y 20-125), bottom panel (x 1230-1310, y 465-540), left panel (x 995-1045, y 380-425).
   - What: these warning icons are thick hollow triangles with no exclamation mark, and the top-right one has a lighter band on its upper-left face that looks like a 3D plastic highlight. Their edges are less soft than their heavily defocused host panels. In the reference the defocused warning icons keep the "!" and blur with their panel.
   - Fix: use the same glyph (triangle + "!" + underline) on the foreground panels, and render the icon on the panel's plane so the same DOF blur applies (same CoC as the host panel). Remove any shading/specular on the emissive icon.
8. [MINOR] Side tiles on the same focal plane as the hero
   - Where: pair3-pair6 V2, folder (x 990-1140), document (x 1720-1870, y 20-165), AI (x 1730-1885, y 220-365) tiles; overview right column.
   - What: all four icon tiles are as sharp as the hero. In the reference they are noticeably softer, which separates the depth layers. V2 looks flatter and more like a UI mock-up.
   - Fix: place the side tiles 0.3-0.5 units behind the hero and apply about 2-3 px CoC at 1080 (6-8 px at 4K).
9. [MINOR] Stair-stepped inner bevel line on the hero panel corner
   - Where: crop glow-hotspot, hero panel bottom-right corner (x 630-668, y 330-388).
   - What: the faint inner highlight line inside the cyan rim is made of short stepped segments with visible pixel steps along the curve, and it jumps where it meets the straight bottom edge (around x 575-590, y 382). This is only visible at 100% on the 4K still.
   - Fix: draw the inner bevel with an analytic SDF rounded-rect (smoothstep AA over 1 px) or supersample that layer 2x, and raise the corner segment count to at least 32.

## Checklist
1 material realism: issue #5 | 2 lighting match: issue #3 | 3 contrast: issue #3, #2 (clipped stroke plateau) | 4 glow tight, no wash: issue #1, #2 | 5 depth order: issue #6, #8 | 6 broken shapes: issue #7, #9 | 7 smeary blur: ok (motion/DOF blur in pair1 reads as lens/motion blur; no doubled text in the stills) | 8 banding: ok (4K crops dithered; no contour steps in panel, background or glow gradients) | 9 cheap / AI-made look: issue #2, #4 | 10 technical: ok (16:9, no letterbox, no fireflies or stray pixels, clean frame borders, no watermark-like text in V2; flicker cannot be judged from single frames)
