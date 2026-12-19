# Review: cyber-warning-windows_v2
Verdict: REJECT
Overall match to reference look: 5/10

## Issues
1. [BLOCKER] Far code column on the right edge is ghosted/doubled text, not bokeh
   - Where: 4K still x≈3530-3840, y≈600-1660 (overview right strip x≈1760-1920, y≈0-830; my 100% crop of the still at x3360-3840 shows it clearly); visible in every v2 hold frame, pair2-pair6 right half x≈1830-1928, y≈130-420.
   - What: The "defocused" far code is a stack of several sharp, horizontally offset copies of the glyphs with grain between them. It reads as a multi-tap smear or a broken blur, with doubled characters, ladder-like streaks and hard horizontal bands. In the reference, far code is soft, round, low-contrast lens blur. A QC reviewer will flag this as a render artefact.
   - Fix: Replace the few-tap offset blur on that layer with a real defocus. Either draw the column's CanvasTexture with `ctx.filter = 'blur(8px)'` (4K scale) before upload and set `generateMipmaps=true`, or render the scene through `@react-three/postprocessing` `<DepthOfField focusDistance={heroDist} focalLength={0.02} bokehScale={4} />` with at least 16 taps. No layer may use a fixed horizontal offset kernel.

2. [MAJOR] Glass panels are opaque frosted plastic; no code shows through
   - Where: crop-centre (whole frame: hero body is flat blue with blotches); overview hero panel x≈370-1510, y≈260-910; pair3 v2 hero x≈1166-1705, y≈92-447 compared with pair3 ref x≈200-737, where code lines show through the lower-right of the panel.
   - What: The hero body is a uniform mid-blue (≈53,118,172) with no recognisable code, refraction or parallax behind it. The code blocks are laid out around the panel, not behind it, so the transmission has nothing to show. It reads as a tinted rectangle, not a thin glass slab.
   - Fix: Put 2-3 code columns directly behind the hero at z −0.4 to −1.2. Use drei `<MeshTransmissionMaterial transmission={1} thickness={0.05} roughness={0.18} ior={1.45} chromaticAberration={0.02} samples={8} resolution={1024} color="#a8dcf2" />` (or MeshPhysicalMaterial `transmission 1, roughness ≤0.25`) in place of the current near-opaque body. Target: code behind reads at roughly 30-40% contrast through the glass.

3. [MAJOR] Defocused warning triangles turn into pastel-pink gumdrops with a bow-tie blob inside
   - Where: pair1 v2, top-right triangle (pair x≈1810-1928, y≈0-140), and bottom-left triangle (pair x≈1190-1320, y≈450-540).
   - What: The interior of each triangle fills with near-white pink (≈255,216,219). The blurred exclamation mark becomes an "M" or bow-tie shape, and the outline rounds into a soft blob. In the reference (pair1 left, x≈80-150, y≈210-280 and x≈880-960, y≈20-120), these are saturated red rings (≈228,74,105 / 254,77,84) with a dark interior and still read as triangles. This is the pink wash the brief bans.
   - Fix: Do not blur the filled, bloomed sprite. Use a hollow triangle texture with a transparent interior and premultiplied alpha, and drop the exclamation mark on near-layer instances (or render it in dark red, not emissive). Set near-layer `emissiveIntensity` from about 4 to 1.5, colour `#ff2a2a`, `toneMapped={false}`, so blur cannot clip the core to white.

4. [MAJOR] Background code is pin-sharp, readable gibberish (AI-generated look)
   - Where: crop-hero-detail, whole top half (e.g. "pexUm %= fenlixost.rivo;", "zedtal_orbyor >>= raxsol.zenvex;"); overview bottom block x≈1000-1540, y≈935-1080.
   - What: At 4K the code is perfectly legible, and every identifier is made-up nonsense. A reviewer reading it gets "AI filler". The reference's code is never legible: it is blurred and stylised.
   - Fix: Generate tokens from a fixed list of real, generic keywords and identifiers (`const`, `return`, `if`, `buffer`, `socket`, `auth`, hex literals). Also defocus all code layers that sit behind the hero (see #5) so nothing is readable at 100%.

5. [MAJOR] No depth layering of the code: all columns sit at the hero's focus plane
   - Where: pair2-pair6 v2: top code block (pair x≈1300-1900, y≈0-85) and bottom block (pair x≈1460-1760, y≈450-540) are as sharp as the hero. Compare the ref, where code is large, soft and spread over several depths (pair3 ref left x≈0-200, y≈80-330; bottom x≈540-740, y≈440-540).
   - What: The code is flat 2D decals at one depth, so the hero has no foreground/background separation and the shot loses the reference's deep, hazy parallax.
   - Fix: Spread the code over 3 layers. Far: z −6, font scale 2x, opacity 0.35, blurred around 10 px at 4K. Mid: z −2.5, opacity 0.6, blurred around 3 px. Near-behind-hero: z −0.6, seen only through the glass. Focus DOF on the hero (focusDistance = hero z).

6. [MAJOR] Code columns end in hard rectangular clips, and two blocks overlap
   - Where: crop-hero-detail: text lines cut through mid-glyph at y≈240 ("while (tor xalFen()…") and y≈285 ("fn belovr3(…"); text collision at x≈455-500, y≈237, where "0x8E0);" overprints "while". Overview: top block cut at y≈145; bottom block starts with a half-clipped line at y≈935.
   - What: The column masks are hard scissor rectangles, and the column layout lets blocks overlap. This looks like a layout bug, not a design choice.
   - Fix: Give each code plane an alpha gradient mask (top and bottom 15% fading to 0, e.g. `alphaMap` with a linear ramp). Lay out columns on a grid with a minimum horizontal gap of 1 column width so no two blocks share pixels.

7. [MAJOR] Colour grade is navy/azure; the reference is cyan-teal and hazier
   - Where: all pairs, whole frame. Measured mean RGB in the hold, pair4 ref (72,137,182) against v2 (72,118,161); pair6 ref (77,137,181) against v2 (72,118,161).
   - What: V2 has about 15% less green and less blue, so the panels look royal blue and the background reads as flat dark navy without the reference's cyan atmosphere. The reference also has more lifted, luminous cyan haze between the layers.
   - Fix: Change the panel base from about `#3a80bf` to `#4aaed6`, and the rim from `#7fd0ff` to `#8ff0ff`. Add `scene.fog = new THREE.FogExp2('#0f3a55', 0.04)`, or a full-frame cyan haze plane at z −4 with opacity 0.15. Alternatively, apply a final grade of G ×1.12, B ×1.1 in the composer's ColorCorrection/LUT pass.

8. [MAJOR] Near-layer panels are opaque bright slabs with crisp silhouettes, and they wash the fly-in
   - Where: pair1 v2, left half and bottom (pair x≈968-1440, y≈190-540; x≈1470-1690, y≈425-540). 4K still bottom-left near panel x≈0-340, y≈1240-2160 (right edge crisp at x≈335) and bottom-right x≈3080-3840, y≈1670-2160.
   - What: At t=1 s, 17.7% of the v2 frame is above luminance 180, against 6.1% in the ref. The near panels are milky, light-blue and almost opaque. Their outlines stay fairly sharp while only the content inside them is blurred. That reads as frosted plastic, not as lens defocus. The reference's near panels are darker, translucent cyan, and blurred all the way out to their silhouette.
   - Fix: Near panels: opacity 0.9 → 0.55, body colour lightness −20%. Blur them with real DOF (so the silhouette blurs as well, around 40-60 px at 4K) instead of blurring only the texture. If DOF is a post pass, make sure these meshes write depth (`depthWrite={true}`) so the CoC is computed for them.

9. [MAJOR] Hero triangle is salmon-pink and does not match the small triangles or the reference red
   - Where: crop-glow-hotspot, hero stroke (≈254,106,117) at x≈380-830, y≈40-450. The small triangles in the same crop are (255,62,82). The ref hero stroke in pair3 is (255,92,84), an orange-red.
   - What: The hero's emissive is pushed until tone mapping desaturates it to coral pink, with a pale inner band along the stroke. It looks like a pink UI sticker, not a red alarm light, and it clashes with the redder small icons.
   - Fix: Hero material color `#ff3326`, `toneMapped={false}`, emissiveIntensity reduced so the core sits at about (255,70,60). Keep the white-hot look to a 1-2 px inner core only, using a second, thinner additive line at 0.5 opacity.

10. [MINOR] Glow halo has a lavender/purple fringe over the blue glass
    - Where: crop-glow-hotspot, the outer edge of the hero stroke, e.g. x≈355-366, y≈420 (≈121,126,184), and all around the triangle.
    - What: The red halo is blended additively over blue, which gives a violet ring instead of a red falloff. It slightly reintroduces the pink/purple wash.
    - Fix: Composite the halo with normal alpha blending in pure red (`#ff2020`, opacity 0.35, 6-8 px at 4K) instead of additive. Alternatively, raise the bloom `luminanceThreshold` from about 0.8 to 1.0 and set `mipmapBlur` radius 0.4 so only the core blooms.

11. [MINOR] Near-panel title bars smear into a lavender/pink band
    - Where: 4K still bottom-left near panel x≈0-280, y≈1390-1420; bottom-right near panel x≈3150-3640, y≈1740-1790 (red/white smudge from the blurred traffic lights and tabs).
    - What: Blurring the grey title bar with the red, yellow and green dots gives a pastel stripe that looks like a colour-fringe artefact. The reference near panels keep a neutral grey bar.
    - Fix: On near-layer panels, hide the traffic-light dots (or scale their emissive to 0.3) and set the title bar colour to the panel body hue at +15% lightness, so the blur stays neutral.

12. [MINOR] Small triangles are flat decals with oversized underline bars and no glow
    - Where: crop-centre, e.g. the triangle at x≈55-205, y≈165-300 with its bar at x≈23-240, y≈307-323. All 6 small icons are the same.
    - What: The bar is about 1.45x the triangle width and about 16 px thick at 4K, so the icons read as "triangle on a shelf". They have no halo, while the reference's small triangles have a thin bar of roughly triangle width and a faint glow.
    - Fix: Bar width → 1.1x triangle width, thickness 16 → 6 px at 4K. Give the small icons the same halo as the hero at 40% strength.

13. [MINOR] Panel body has cloudy low-frequency blotches
    - Where: crop-centre, top band y≈0-150 and bottom-right x≈1300-1900, y≈850-1080. Panel_stretch also shows soft, dirty-looking blobs.
    - What: The "frost" reads as smudges or dirt on the glass, not as refracted content or an even frosted roughness.
    - Fix: Remove the noise-based body texture. Let the frosting come only from transmission roughness (about 0.18) over the code behind (#2), and add a subtle 0.03-opacity vertical gradient (top lighter) for shape.

14. [MINOR] Panel rims are uniform glow outlines with no glass thickness or light direction
    - Where: overview hero panel outline (all 4 sides equal brightness, x≈370-1510, y≈165-915); side tiles (folder, doc, AI, DATA) are the same.
    - What: The rim is the same width and brightness everywhere, like a CSS box-shadow. There is no bevel thickness and no brighter edge facing the key light, so the panels look 2D.
    - Fix: Use `RoundedBox args={[w,h,0.025]} radius={0.02}` with `clearcoat={1}`, and add a top-left rim Lightformer (intensity 3, a strip 4×0.2) so the top and left edges are about 1.5x brighter than the bottom and right.

15. [MINOR] No motion blur during the fly-in
    - Where: pair1 v2 (t=1 s): all panels have clean edges. Pair1 ref shows strong directional streaks (e.g. bottom-right x≈700-960, y≈350-540; code streaks at x≈370-440, y≈90-170).
    - What: The reference fly-in is fast and motion-blurred. V2 at the same time looks static and CG-clean. Speed cannot be confirmed from stills, but the missing streaks are visible.
    - Fix: Wrap the scene in Remotion `<CameraMotionBlur shutterAngle={180} samples={10}>` for frames 0-60 (or accumulate 8 sub-frames per frame) during the fly-in.

16. [MINOR] Half-faded ghost triangle in the hero at t=1 s
    - Where: pair1 v2, hero panel, pair x≈1525-1545, y≈265-285 (≈78,112,163, barely visible).
    - What: One of the 7 icons is at about 10% opacity while the others are full. It reads as a missing or half-rendered element. All icons are present in the ref at t=1 s.
    - Fix: Finish the icon stagger before t=0.8 s, or start all icons at opacity ≥ 0.6 as the panel arrives.

17. [MINOR] AI tile is a generic outlined label; the reference is a circuit chip
    - Where: pair3 v2 AI tile x≈1730-1860, y≈225-360, against pair3 ref x≈765-890, y≈220-365 (chip with pins and code texture).
    - What: The flat "AI" in a rounded box looks like a placeholder icon and reduces detail density next to the reference.
    - Fix: Replace it with a chip glyph (square core, 4×6 pin stubs, faint code texture at 25% opacity inside the tile).

18. [MINOR] Stray code fragment at the left frame edge
    - Where: overview x≈0-15, y≈573 ("yr)"); 4K still around x 0-30, y 1146.
    - What: A single orphan token floating in empty background, cut by the frame edge.
    - Fix: Cull code tokens whose column is less than 50% inside the frame, or extend that column to a full block with the same edge fade as #6.

## Checklist
1 material realism: issue #2, #13, #14, #17 ... 2 lighting match: issue #7, #14 ... 3 contrast: issue #7, #8 (blacks themselves are fine: v2 p1 ≈16,38,65 against ref ≈22,49,84, no clipping) ... 4 glow tight, no wash: issue #3, #9, #10 ... 5 depth order: issue #5 (occlusion itself correct: hero in front, DATA overlaps hero front-left, nothing intersecting) ... 6 broken shapes: issue #3, #6 (no aliasing found on panel corners or icon edges in the 4K crops) ... 7 smeary blur: issue #1, #8, #11 ... 8 banding: ok (contrast-stretched 4K background and panel regions show no steps or blocks) ... 9 cheap / AI-made look: issue #4, #12, #17 ... 10 technical: issue #1, #15, #16, #18 (no watermark-like text in v2; no letterboxing; 16:9 correct; path-traced triptych panel is noisy but is reference only, raster matches v2)
