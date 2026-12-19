# Review: coins-growth-arrows_v2
Verdict: REJECT
Overall match to reference look: 5/10

## Issues
1. [BLOCKER] Coin edges carry a flat, capped white hotspot that repeats on every coin
   - Where: crop hero-detail, hero stack x 370-665 / y 0-330 (4K x 1754-2049, y 984-1314), e.g. row y=95 has a flat 239-241 grey plateau from x 528-563; the same blob sits on every coin of every stack in crop centre (x 440-1775, y 310-1080) and in pair2-pair6 right half. Zoomed: each coin edge has one elliptical white blob at nearly the same screen x, so whole stacks read as striped white bars.
   - What: Highlights do not roll off. They hit a hard ceiling at about RGB 240 (neutral, untinted), and 3 % of the hero-detail crop is that flat plateau. Coin-region luminance p90 is 223 vs 162 in the reference (pair5, same region). In the reference the edge highlights are thin, varied and blue-grey, with dark gaps between coins. Here the result looks overexposed and cloned, which a stock reviewer rejects as cheap CG.
   - Fix: Cut the key softbox / Lightformer that lights the coin edges by about 1 stop (intensity x0.5). Raise coin roughness from about 0.1 to 0.25 so each reflection spreads into a gradient. Add ±15 % random per-coin rotation about Y plus ±0.05 roughness variation so the hotspots stop lining up. Lower tone-mapping exposure by 0.3 EV so the highlight shoulder rolls off below 235 rather than clamping at 240.

2. [BLOCKER] Coin faces are chalk white with no blue-silver tint or environment reflection
   - Where: crop hero-detail, front coin top face x 470-700 / y 560-575 (mean RGB 229/234/238, lum std 10) and front stack top face x 640-860 / y 428-442 (mean 205/221/239); crop centre bottom row faces x 150-470 / y 900-940 and x 840-1180 / y 990-1030; pair1 right half, all scattered coins x 1155-1700 / y 400-460 read as white discs.
   - What: The brief and the reference call for cool blue-silver metal; reference top faces average about 131/164/202. V2 faces are near-uniform white with only a faint beaded ring. They show no softbox shape, no dark environment band and no blue bounce from the pedestal or arrows, so they read as white plastic or porcelain rather than metal. The coins are also the brightest objects in the frame, brighter than the emissive arrows, which breaks the lighting hierarchy of the reference.
   - Fix: Set the coin base colour to about linear (0.55, 0.62, 0.74), metalness 1.0. Use an environment map with dark regions (e.g. envMapIntensity 1.0 -> 0.6 plus a black ground hemisphere) so faces mirror dark blue with one soft softbox streak. Add a low-intensity cyan rim light (#3fb6ff, about 30 % of the key) from above-back to pick up the arrow colour.

3. [MAJOR] Reeded edges read as smeared vertical noise, not crisp reeds
   - Where: crop hero-detail, hero stack edges x 380-660 / y 0-160 and left stack x 15-310 / y 230-640; crop centre, stack x 640-950 / y 780-1080.
   - What: At 100 % the reeds are 3-8 px soft streaks of uneven width and contrast that fade in and out along the rim, like a stretched noise texture. The reference reeding is a regular, fine, high-contrast comb that catches light reed by reed.
   - Fix: Replace the edge texture with a procedural or normal-mapped reed pattern of evenly spaced grooves (about 120-150 per circumference, normalScale 1.0). Sample it with anisotropic filtering 16x and mip bias -0.5 so the grooves stay sharp at 4K.

4. [MAJOR] Pedestal top is matte with no coin reflections, and the bevel is missing
   - Where: pair6 right half, pedestal top x 980-1900 / y 400-520 and front corner x 1380-1928 / y 420-470; same in pair3-pair5; overview, front edge (0,865)-(865,1010)-(1920,810).
   - What: In the reference the deep-blue top is glossy: soft, stretched reflections of the coin stacks sit under them, and the front edge is a wide rounded bevel with a glowing highlight gradient. V2's top is a flat, untextured blue plane with no reflection. The coins look pasted onto it. The edge is a 1-2 px hard cyan line on a sharp 90-degree corner.
   - Fix: Give the pedestal top a clearcoat 1.0 / clearcoatRoughness 0.15 layer, or a blurred planar reflection (mix 0.35, blur 400). Add a fillet of about 1.5 % of the pedestal width with 4-6 segments to the top edges, and let the cyan edge emissive sit on the fillet so the highlight is 8-12 px wide at 4K.

5. [MINOR] Arrow glow is a point sparkle at the apex only; the rest of each arrow has no halo
   - Where: crop centre, left arrow x 415-635 / y 275-460 (apex sparkle at about 525,278, then a hard edge with no halo along the sides; glow-hotspot crop at y=300 goes from arrow RGB 92/203/250 to background 0/51/117 within 10 px); same on all six arrows in pair2-pair6.
   - What: The glow is tight and nothing is washed out, which is fine. But the reference arrows carry a soft, even halo of about 10-20 px (at preview scale) around the whole outline, plus a brighter edge rim. V2 arrows read as flat gradient cut-outs with a star point on the tip, and they look less like lit 3D objects.
   - Fix: Remove the apex point sprite/flare. Apply the bloom to the whole arrow emissive instead (luminanceThreshold at about 0.9, radius about 0.4, intensity 0.5). Add a 2-3 px brighter emissive bevel band on the arrowhead outline.

6. [MINOR] Hard-edged cast shadow between stacks
   - Where: crop hero-detail x 1000-1050 / y 610-670 (4K x 2384-2434, y 1594-1654), the dark navy wedge on the pedestal between the right-centre and right stacks.
   - What: The shadow is crisp-edged and near-black navy, while all other lighting is soft-box style. It reads as a shadow-map artefact next to the soft dark gaps in the reference.
   - Fix: Increase the shadow-casting light's size / shadow radius (e.g. shadow.radius 2 -> 8, or PCSS light size x3) and lift the shadow floor by about 10 %.

## Checklist
1 material realism: issue #1, #2, #3 (pedestal: #4)
2 lighting match: issue #2, #4
3 contrast: issue #1 (background black depth and haze gradient: ok, close to reference)
4 glow tight, no wash: ok (no wash or bleed); halo distribution: issue #5
5 depth order: ok (front-centre arrow is the only arrow in front; the other arrows sit behind/above their stacks; no intersections seen)
6 broken shapes: ok (no clipped geometry, z-fighting, stair-stepping or coin interpenetration seen; arrow outlines clean)
7 smeary blur: issue #3 (no DOF/motion-blur smear seen elsewhere)
8 banding: ok (background columns in the centre and glow-hotspot crops show no flat steps of 12 px or more, and the gradient is dithered)
9 cheap / AI-made look: issue #1, #2
10 technical: ok (no noise, fireflies or stray pixels; no watermark text in V2; consistent across pairs; 16:9 with no letterboxing). The full-frame 4K still was not inspected at 100 % beyond the three crops, so frame-border edges were checked only at overview/preview scale.
