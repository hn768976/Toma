# Review: coins-growth-arrows_v2
Verdict: REJECT
Overall match to reference look: 5/10

## Issues
1. [BLOCKER] Blocky, low-res pedestal reflections
   - Where: 4K still `03-V1-coin-growth-arrows_v2.png` x 850-3000, y 1680-2000 (overview x 420-1500, y 850-1000). Also visible at preview size as doubled, streaky stack copies under the coins in pair1-pair6 V2 (e.g. pair1 right half x 190-735, y 450-490; pair4 right half x 200-750, y 440-500).
   - What: The pedestal top reflects the stacks as a near-mirror image broken into stair-stepped blocks, horizontal dashes and pixel steps, like a low-res reflection buffer or SSR with too few steps. In the reference the top is satin: the reflection is soft and blurred and reads as a blue light pool. At 4K the blocky reflection is the first thing a QC reviewer sees, and it is a technical reject (artefacts).
   - Fix: If this is drei `MeshReflectorMaterial`, set resolution 512 -> 2048, blur [0,0] -> [600,150], mixBlur 0 -> 1.5, mixStrength -> 0.5, roughness 0.35, metalness 0.5, mirror 0 (blurred reflection only). If it is SSR, raise steps to 64+ with temporal accumulation, or drop SSR and use a roughness-0.35 `MeshPhysicalMaterial` with env reflections only.

2. [BLOCKER] Coins read as white/lavender plastic tokens, not blue-silver metal
   - Where: every V2 frame; clearest in crop hero-detail (whole frame) and crop centre (stacks x 430-1780, y 300-1080). Pair5: the coin region's median luma is 154 in V2 against 112 in the reference, and its mean RGB is (103,140,198) in V2 against (69,114,168).
   - What: The coin edges are near-white with one flat, saturated royal-blue band through the middle of each edge, and that band is identical on every coin. The result looks like painted poker chips or plastic tubes. The reference coins are mid-grey silver, with darker bodies, thin crisp bright lips at the top and bottom of each coin, and dark gaps between coins. V2 has almost no darks in the coins and no crisp specular.
   - Fix: Use coin `MeshStandardMaterial` with color #aeb8c4 (not white), metalness 1.0, roughness 0.25, envMapIntensity ~0.7. Light it with an environment that is mostly black plus 2-3 narrow Lightformer strips (intensity 3-5, white/pale blue) so the edges get high-contrast bright/dark bands. Desaturate the env: replace the saturated #0040ff fill with #1a2a50. Target median coin luma of about 110-120 in a 960 px frame.

3. [MAJOR] Torn white fringe and mushy reeds on coin rims
   - Where: 4K still x 1750-2000, y 860-1100 (top of the tall centre stack): white specks and spurs in the gaps between coins and along the left silhouette at x ~1755. Crop hero-detail: coin edges at x 370-665, y 0-350.
   - What: The reeding smears into soft vertical streaks instead of crisp ridges. Coin silhouettes show broken white fragments, and white specks sit in the coin gaps, which looks like z-fighting or back faces between stacked coins. At 1080p this high-frequency pattern will shimmer and crawl in motion. The reference reeds read as fine, even ridges with clean silhouettes.
   - Fix: Leave a 0.002-unit gap between stacked coins and set the coin material to `side: FrontSide`. Bake the reeds into a normal map: 1024 px, mipmapped, anisotropy 16, normalScale 0.6. Keep a smooth cylinder silhouette with a 0.3 mm bevel on the rim. Render with 8x MSAA or SMAA plus 2x supersampling.

4. [MAJOR] Coin faces are flat and carry a centre dimple (poker-chip look)
   - Where: crop hero-detail at (300,370), (700,462) and (1180,650); crop centre at (300,915) and (1100,870); top coins on all front stacks in the 4K still.
   - What: The top faces are flat pale discs with a small concentric ring and a dot at the centre, which reads as a casino chip or washer. The reference faces show a raised rim lip catching a highlight and a darker field reflecting the environment.
   - Fix: Remove the centre ring/dot. Build the coin from a LatheGeometry profile with a raised rim about 4% of the radius wide and 1.5% high. Add a subtle embossed relief normal map to the field (normalScale 0.3), and set face roughness 0.18 so the key softbox reads as a soft highlight.

5. [MAJOR] Pedestal top lit dark navy instead of a lit satin blue
   - Where: 4K still x 3040-3840, y 1490-1800 (right half of the top, about RGB (20,35,90)) and x 0-800, y 1320-1700. Pair2-pair6 V2: the back half of the pedestal top. Compare with the reference halves, where the whole top is mid-blue (pair5 ref top about RGB (54,116,207)).
   - What: Away from the reflections the top is nearly black-blue, so the stacks look like they sit in a dark pit. The reference has an evenly lit satin blue top with a soft brighter pool in front of the coins, which gives the product-shot look.
   - Fix: Add a large RectAreaLight or Lightformer (about 4x2 units) above and in front of the pedestal, angled about 60 deg down, intensity ~3, color #9cc4ff. Set the top material to color #2a5bd6 and roughness 0.35.

6. [MAJOR] Arrows read as flat, clipped 2D cards rather than extruded 3D arrows
   - Where: crop centre, arrowheads at x 480-700, y 275-460 and x 1365-1585, y 240-415. 4K still x 1700-2200, y 380-700: the blue channel is clipped at 249-254 across the whole arrowhead.
   - What: There are no visible side faces, bevels or shading, only a vertical colour ramp, and the emissive is clipped in blue. Next to the reference's punchy 3D arrows they look like stickers. The fill is also paler sky-blue (about #7cd0ff) than the reference's electric blue.
   - Fix: Use ExtrudeGeometry with depth = 0.12 x head width, bevelEnabled, bevelSize 0.015, bevelThickness 0.015, bevelSegments 3. Set emissive #1e8cff with emissiveIntensity 1.5-2 (keep `toneMapped: true` so the core does not clip). Give the side and bevel faces a darker #0a4fd0 base so the extrusion reads.

7. [MAJOR] Glow sits only at the arrow tips as a hot spot and one-sided rim
   - Where: 4K still x 1700-2200, y 380-700 (apex of the left-centre arrow); crop glow-hotspot at (300,265) and (1185,230); crop centre at (588,280) and (1475,240). The same pattern appears on every arrow tip in pair2-pair6.
   - What: Each arrow has a white-hot dot at the apex and a cyan rim only along the top third of the head edges. The rest of the head and shaft has no halo, and the fill has a visible kink where the colour falls off quickly (R 157 -> 112 over 24 px at about 40% of head height). The reference has an even, soft halo around the whole arrow. Tip-only glow looks like a lens-star effect and reads as cheap.
   - Fix: Remove the fresnel/rim term (or tip point light) that is driving the apex. Use selective bloom on the whole arrow mesh: luminanceThreshold 0.85, intensity 0.7, radius 0.55, mipmapBlur on. Replace the two-stop head ramp with a single linear gradient across the full arrow height.

8. [MINOR] Arrow shafts end in a hard cut at the coin tops
   - Where: pair3 V2 half at (237,398), (365,315), (454,220) and (708,355); crop centre at (590,675) and (945,305).
   - What: Each shaft meets its stack with a hard horizontal edge. In the reference the shaft fades out toward its base, which looks more like light rising. This is not about placement: keep every arrow where it is.
   - Fix: Add an alpha gradient over the bottom 25% of each shaft (opacity 1.0 -> 0.25) with `transparent: true` and `depthWrite: false`. Keep the base position unchanged.

9. [MINOR] Pedestal edge is a thin neon line with a bright blob at the corner
   - Where: 4K still corner at about (1737,2025) (the bright knot where the edges meet); front edges x 0-1737, y 1730-2025 and x 1737-3840, y 1610-2025.
   - What: The edge is a 1-2 px emissive line, which reads as a "Tron" line, and a round hotspot sits at the corner where the edge meshes overlap. The reference edge is a broad, soft bevel highlight fading into a gradient on the front face.
   - Fix: Model the pedestal as a RoundedBox (radius 0.05, smoothness 6) so the bevel catches a rim Lightformer. Reduce the emissive edge line to intensity ~0.5, or remove it. Merge the edge segments so there is no overlap at the corner.

10. [MINOR] Coins hover above stacks at t=1.00 s
   - Where: pair1 V2 half: top coin of the centre stack at (436,384), floating about 8 px clear, and the left coins at (230,428).
   - What: In the reference, coins are settled by 1.0 s. In V2 some coins are visibly airborne with no motion blur, so they look like they are floating. Motion cannot be judged from stills, so this may be a drop animation.
   - Fix: If this is a drop animation, enable motion blur (shutter 180 deg) on the falling coins and add a 2-frame settle bounce. If it is not intended, snap the coins to their stacks before frame 24.

## Checklist
1 material realism: issue #2, #3, #4, #6 ... 2 lighting match: issue #5, #9 ... 3 contrast: issue #2, #5 ... 4 glow tight, no wash: issue #7 (no frame-wide veil; the halo is uneven and only at the tips) ... 5 depth order: ok (the front-centre arrow is the only one in front of the stacks; other arrows sit behind/above their stacks; its translucent shaft matches the reference) ... 6 broken shapes: issue #3, #9 ... 7 smeary blur: issue #1, #3 (no DOF in V2; the reference has slight DOF, not required) ... 8 banding: ok (background gradient is dithered, about 1 LSB noise, no contours in the contrast-stretched 4K check; arrow ramp kink noted in #7) ... 9 cheap / AI-made look: issue #2, #4, #6, #7 ... 10 technical: issue #1, #10 (no watermark-like text in V2, no letterboxing, 16:9 correct; flicker between frames cannot be judged from stills)
