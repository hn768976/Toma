# Review: coins-growth-arrows_v2
Verdict: REJECT
Overall match to reference look: 5/10

## Issues
1. [BLOCKER] Reeded coin edges break up into smeared streaks, not crisp reeds
   - Where: crop hero-detail, every stack (e.g. 0-310 x 270-690 and 710-1005 x 240-700). The same area in the 4K still is about x 1400-1800, y 1200-1500. Also crop glow-hotspot, centre stack 500-795 x 180-640.
   - What: Each white "reed" is a different length and runs down into the dark band like a drip, scratch or bad normal-map artefact. The grooves are not even and parallel. At 100% this looks like texture noise, and it is the first thing a stock QC inspector sees on the hero subject. In the reference the reeding is fine, regular and soft.
   - Fix: Replace the streaky reed texture with a clean procedural normal map: 150 evenly spaced reeds of equal depth, 512 px tall or more. Set `normalMap.anisotropy = gl.capabilities.getMaxAnisotropy()` (16), `minFilter = LinearMipmapLinearFilter` and `generateMipmaps = true`. Lower the edge `normalScale` to (0.35, 0.35) and raise the edge-zone `roughness` from about 0.15 to 0.32, so the highlight runs as a smooth band across the reeds and does not smear between them.
2. [MAJOR] Reeding aliases into moiré/grain at preview and HD scale
   - Where: pair2-pair6, right half, all stacks (e.g. pair4 1300-1720 x 300-440). Compare with the reference stacks in the left half of each pair.
   - What: Downscaled, the reeding turns into a busy, shimmering grain. In motion this crawls. The reference coins are smooth at the same scale.
   - Fix: Render at 2x and downsample (or `gl` `samples: 8` plus SMAA). Fade the reed normal strength with distance: `normalScale *= clamp(1.0 - (viewDist - 4.0) / 6.0, 0.3, 1.0)` in `onBeforeCompile`.
3. [MAJOR] Coin metal reads as dark cobalt chrome or anodised plastic, not blue-silver
   - Where: pair3, central stack (1390-1455 x 230-300): mean RGB (88,118,171), 5th-percentile luma 59. Reference stack (420-495 x 230-300): RGB (115,150,194), 5th-percentile luma 91. Also crop centre, all coin sides.
   - What: The coin sides are mostly saturated navy (#2040c0-ish) with a hard white stripe, so contrast is far higher and the colour more saturated than the reference. The coins read as coloured metal, not silver picking up blue light.
   - Fix: Set coin `color` to #d9dfe8, `metalness` 1, and `envMapIntensity` from about 1.0 to 1.6. Add a neutral white rect Lightformer (intensity 3, scale [5,1.5], camera-left, 35° above) so the coins mirror a white softbox. Cut the blue fill Lightformer that the coins reflect by about 40%.
4. [MAJOR] Coin top faces are dark and dead, with no softbox reflection
   - Where: crop centre, top faces at 150-470 x 900-930 and 840-1180 x 995-1020. Crop hero-detail, 420-750 x 590-620.
   - What: The faces are flat dark grey-navy with only the dotted ring showing. In the reference the top faces are the brightest silver areas and carry a soft environment reflection.
   - Fix: Set face-zone `roughness` to 0.18. Add an overhead rect Lightformer (intensity 4, scale [6,6], 5 units above the stacks, rotation-x -90°) so the faces reflect a broad softbox.
5. [MAJOR] Pedestal top is a matte plastic sheet with no coin reflections
   - Where: triptych, raster panel versus reference panel: the floor under the stacks at about y 440-480 of each panel. Overview, the floor at 400-1550 x 830-1000.
   - What: The reference floor is glossy deep blue with soft mirrored reflections of every stack. V2 shows only a faint vertical smear (visible only with contrast boosted) and otherwise reads as an evenly lit matte plane. This is the main reason the V2 floor looks cheap next to the reference.
   - Fix: Swap the floor to drei `MeshReflectorMaterial` with `mirror={0.55}`, `blur={[300,80]}`, `mixBlur={1}`, `mixStrength={2.5}`, `roughness={0.35}`, `metalness={0.4}`, `color="#0b2f8a"`, `resolution={1024}`.
6. [MAJOR] Front bevel is a thick, flat, unlit pale band (piping), not a glowing edge highlight
   - Where: overview, left front edge (0-860 x 860-1030) and right edge (885-1920 x 810-1030). In the 4K still: the left edge at about x 0-1200, y 1720-1900, and the corner at x 1700-1770, y 1990-2160, where the band wraps the corner like a rubber tube end-cap.
   - What: The left bevel is a hard-edged pastel stripe, about 60 px wide at 4K, with no gradient. The right bevel is a lit tube. The two do not match. The reference has a thin cyan specular line with a soft glow along a sharp bevel.
   - Fix: Reduce the bevel radius from about 0.06 to 0.02 units and give it the pedestal material (`metalness` 0.6, `roughness` 0.25). Add a separate thin emissive strip, one third of the current width, `emissive="#3fb8ff"`, `emissiveIntensity={2.0}`. Add a low camera-left rim Lightformer (intensity 2.5) so the left edge gets a real specular gradient.
7. [MAJOR] Arrow heads are washed out to pastel white-blue
   - Where: pair3, top-centre head (1410-1435 x 130-155): mean RGB (145,205,252). Reference head (450-475 x 115-140): RGB (81,194,244). Also crop glow-hotspot, all heads.
   - What: The red channel is nearly double the reference, so the heads read as lit pale plastic, not saturated glowing cyan. The bright core is spread over the whole head and not concentrated at the tip.
   - Fix: Set the head base `color` to #0a6cff, `emissive` to #19a6ff and `emissiveIntensity` to 2.2. Limit the white-hot gradient to the top 15% of the head (vertex-colour lerp to #e8f7ff only above 0.85 height).
8. [MAJOR] Lifted blacks at the top of the frame
   - Where: pair3 and pair5, top band (V2 1268-1368 x 60-110): RGB (0,25,55) and (0,29,65). Reference at the same spot: (0,10,32) and (0,17,50). Overview, top 250 px.
   - What: The top of the background is milky navy, not near-black. The gradient loses depth and the arrows have less to glow against.
   - Fix: Set the background gradient top stop to #00030c and move the blue-haze stop from about 55% to 70% of frame height. If the haze comes from scene fog, lower fog density by 15% in the upper half.
9. [MAJOR] Grey-lavender patch and offset flat shadow decal on the floor behind the right stacks
   - Where: overview, 1200-1600 x 760-830. 4K still x 2400-3840, y 1490-1760: a lavender floor zone and a soft elliptical shadow at about x 2800-3200, y 1620-1665.
   - What: The floor goes desaturated grey behind the stacks, and the shadow is one big blurred blob shifted to the right. It reads as a shadow-catcher decal, not contact shading. The reference has dark contact gaps only, no cast-shadow blob.
   - Fix: Replace it with `<ContactShadows position-y={0.001} opacity={0.45} blur={1.2} far={0.6} scale={[8,4]} color="#000a2a" />` centred under the cluster. Remove the grey shadow colour, or the AO tint, from the floor material.
10. [MINOR] Floor hue is too violet and saturated
    - Where: pair3 floor front (1268-1328 x 470-490): RGB (48,99,237). Reference (54,115,199).
    - What: The V2 floor is royal or violet blue. The reference is a darker cyan-leaning blue.
    - Fix: Change the floor colour to about #1a58c8: hue about 212°, saturation -15%, value -10%.
11. [MINOR] Arrow head faceting: hard mid-height step, one-sided bevel and a seam at the shaft
    - Where: 4K still, the left-back arrow head (x 1840-2120, y 400-700): a horizontal brightness step at about y 560, a bevel highlight only on the left edge, and a darker collar at the shaft junction (x 1865-1950, y 635-645). The same steps show on every head in crop glow-hotspot (e.g. 130-350 x 205-215).
    - What: Flat-shaded facets and a coplanar overlap where the head meets the shaft. This reads as low-effort CG.
    - Fix: `ExtrudeGeometry` with `bevelSegments: 4` and `bevelSize: 0.015` on all edges, and `flatShading={false}`. Drop the shaft top 0.01 units below the head base plane so the two meshes don't share a face.
12. [MINOR] Arrow glow halo only on the upper edges and weaker than the reference
    - Where: crop glow-hotspot, heads at 130-350 x 145-330 and 1070-1280 x 105-285: a halo on the two upper edges, none along the base.
    - What: The halo is tight (no wash, which is good) but lopsided and smaller than the reference's soft cyan halo.
    - Fix: Once the emissive change in issue 7 is done, set bloom `intensity` from about 0.6 to 0.85, keep `luminanceThreshold` at 0.9, `radius` 0.55, and make the head base edge emissive too.
13. [MINOR] Front-centre arrow shaft is too transparent: coin reeding shows through it
    - Where: crop hero-detail, 605-680 x 465-590. Crop centre, 1030-1105 x 870-980.
    - What: Depth order is correct (it is the only arrow in front of the stacks). But mid-shaft is so see-through that it looks as if the arrow pierces the stack behind it.
    - Fix: Shaft opacity 0.85 down to the lower 25% of its length, then fade to 0. Set `depthWrite={true}` on the shaft.
14. [MINOR] Stacks are perfect identical cylinders (uncanny CG uniformity)
    - Where: crop centre, centre stack 800-1090 x 310-760. The specular stripe sits at the same x on every coin, with zero offset.
    - What: The reference stacks have slight coin-to-coin offsets and variation. V2 looks procedurally cloned.
    - Fix: Per coin, add a random XZ offset of ±0.6 mm (about ±0.01 units), a random Y rotation of 0-2π, and a tilt of ±0.3°. Seed it, so it is stable over time.
15. [MINOR] No lens depth of field; everything is razor sharp
    - Where: pair1 and pair3: the reference's near pedestal edge and outer stacks fall off softly. V2 is sharp from front to back.
    - What: This adds to the CG look. It is not a smear problem; there is simply no optical falloff.
    - Fix: `<DepthOfField focusDistance={dist to centre stack} focalLength={0.025} bokehScale={1.5} />`. Keep it subtle and check that the arrow heads stay crisp triangles.
16. [MINOR] Pedestal right side face is crushed to near-black
    - Where: overview, 900-1920 x 830-1080. 4K still corner region, right of x 1770.
    - What: In the reference this face is a lit mid-blue gradient. In V2 it is almost black (#000a30), which gives the pedestal a harsher, cut-out look.
    - Fix: Add a low camera-right fill rect Lightformer (intensity 0.8, `color="#1d4fd8"`) aimed at the side face, or raise the side-face `envMapIntensity` to 1.2.
17. [MINOR] Faint 8-bit contouring in the background and floor gradients
    - Where: 4K still background, top 1300 px. Floor 900-2600 x 1680-1980: contour steps and vertical streaks, visible only with contrast boosted ×5-×20.
    - What: These are not visible at normal viewing. They can turn into banding after H.264 re-encoding on the stock site.
    - Fix: Add ±1/255 blue-noise dither after tone mapping (final pass). Deliver ProRes 422 HQ or 10-bit.

## Checklist
1 material realism: issues #1, #3, #4 | 2 lighting match: issues #5, #6, #9, #16 | 3 contrast: issue #8 | 4 glow tight, no wash: issues #7, #12 (no veil or wash found) | 5 depth order: ok (only the front-centre arrow is in front of the stacks; transparency issue #13) | 6 broken shapes: issues #2, #11 | 7 smeary blur: ok (no DOF or motion-blur smear; reed smear is #1; no DOF at all is #15) | 8 banding: issue #17 | 9 cheap/AI look: issues #14, #5, #6 | 10 technical: ok (no watermark text, letterboxing, fireflies or border artefacts; 3840x2160, 16:9; no brightness flicker across pairs 1-6)
