# Review: cyber-warning-windows_v2
Verdict: REJECT
Overall match to reference look: 5/10

## Issues
1. [BLOCKER] Torn, stair-stepped DOF sliver where the near top-left panel meets the hero panel
   - Where: 4K still `01-V1-cyber-alert-windows_v2.png` x 740-920, y 285-325 (overview ~370-460, 143-162). It also shows as a bright smear on the hero's top-left corner in every pair: pair2 v2 ~205-225, 100-115; pair3 v2 ~185-230, 88-130; pair4/5/6 v2 ~175-215, 80-105.
   - What: the defocused near panel ends in a hard vertical cut at x~920 (4K), with sharp code right beside it. Along its bottom edge there is a dark shadow streak (x 0-200, y 290-320) and a bright cyan crescent with blocky steps and a red-magenta fringe. This is a depth-discontinuity artefact from gather DOF on a low-res CoC buffer. The reference has nothing like it: its foreground panels melt into soft, even bokeh. It sits next to the hero, so a reviewer sees it at once and it persists through the clip.
   - Fix: (a) Give each near/far panel its own transparent layer, or use `renderOrder` with `depthWrite=false` on transmissive panels, so the DOF depth buffer does not record the glass slab as a thin opaque sliver. (b) In postprocessing `DepthOfFieldEffect`, set `resolutionScale 0.5 -> 1.0` and `bokehScale` so the max CoC is 12 px or less at 1080p. Better still, bake the near-layer blur by rendering that layer to its own RT and Gaussian-blurring it (sigma ~10 px at 1080p) before compositing. Lower the CoC near-edge threshold so that foreground blur spreads over in-focus pixels behind it instead of being clipped.

2. [BLOCKER] Pair1 fly-in: smeared, ragged background code columns and hard-cut defocus edges
   - Where: pair1 v2, bottom-right 800-960 x 380-540 (dark ragged smudges, a vertical hard edge at x~810 y 510-540, a pale vertical sliver at x~835 y 460-485), and left 80-140 x 60-280 (code columns rendered as dark grey blotches).
   - What: in the fly-in, the code columns look like painted dark brush smears with ragged, torn outlines, not defocused glowing text. The small window at the bottom right has a stepped, cut-off blur. The reference at t=1s shows bright cyan code lines that stay readable as text, even when soft. This looks smeary and AI-generated, which is an instant reject at the opening of a clip.
   - Fix: render the code layer as emissive text (`MeshBasicMaterial`, color #5fd8ff, `toneMapped=false`, intensity ~1.5), not as dark glyphs on a mid-grey plane. For that layer, use a per-layer blur (separate RT + mip/Gaussian blur keyed to distance) instead of the shared DOF pass. Clamp the camera fly-in so no code plane enters the near CoC range above 15 px at 1080p.

3. [MAJOR] Glass reads as opaque frosted plastic, not thin translucent slabs
   - Where: overview, hero interior ~380-1500 x 260-900; all icon tiles (folder 46-322 x 295-577, AI 1565-1838 x 440-728, doc 1541-1810 x 46-323, DATA 278-532 x 793-1046); pairs 2-6 hero panel.
   - What: the mean colour inside the hero panel is (80,162,211) in pair3 v2, against (54,131,175) in the reference. It is brighter and more opaque. The code behind it is blurred to unreadable mush (centre crop: lines are soft blocks), whereas the reference shows the code clearly through the glass in the lower right of the panel. The icon tiles are solid flat cyan with nothing behind them showing through. There is no refraction offset, no specular sheen gradient and no varying thickness: it is a tinted rectangle.
   - Fix: on `MeshPhysicalMaterial`, set `transmission 1.0`, `roughness 0.45 -> 0.18`, `thickness 0.05`, `ior 1.45`, base `color #2f8fb8`. Cut the extra blue: `attenuationColor #3aa7d6`, `attenuationDistance 0.4`. Drop any additive/emissive fill so the panel interior lands near RGB (55,130,175) on screen. Use `MeshTransmissionMaterial` with `samples 6`, `backside false`, `chromaticAberration 0.02` and `anisotropicBlur 0.05`, so the code behind stays legible as soft text. Apply the same to the icon tiles at `roughness 0.25`.

4. [MAJOR] Warning triangles have no glow: flat red decals
   - Where: crop glow-hotspot, hero triangle 305-770 x 160-580; crop centre, all small triangles; pairs 2-6 v2 centre triangle.
   - What: the stroke is a flat (255,60,52) with no hot core and no halo. Two px off the stroke, the pixels are already the panel blue (51,138,188). In the reference the stroke is a neon tube: a bright core near (250,105,110) and a tight red halo about 6-10 px wide at 960 px. The brief asks for a tight glow, and V2 has none, so the hero reads like a flat vector icon pasted onto glass.
   - Fix: render the triangle strokes as emissive with `color #ff3b3b`, `emissiveIntensity 4`, `toneMapped=false`. Add selective bloom on them only (`SelectiveBloom` or a layer mask): `intensity 1.2`, `luminanceThreshold 1.0`, `luminanceSmoothing 0.1`, `mipmapBlur true`, `radius 0.35`. Tint the inner core toward #ffb0a8 by adding a second, 40% narrower stroke mesh at emissive 6. Keep bloom off the cyan panels to avoid a pink wash.

5. [MAJOR] Background is desaturated slate-teal instead of deep navy, and the code columns are sparse and dim
   - Where: pair3 v2 sample (480,500) = (37,80,108) vs ref (28,53,94); overview code columns at top 460-1380 x 0-150 and right 1810-1920 x 150-600.
   - What: the reference background is a saturated deep navy, with dense, bright cyan code columns that fill the gaps and give the frame its "cyber" depth. V2's background is a grey-teal haze. Its code is small, sparse and low-contrast (grey-white glyphs), so the frame reads as an empty slate wall around a UI mock-up.
   - Fix: set `scene.background` / clear colour to #0b1a33 and grade the far haze to #10284a (fog `color #0e2346`, `near 8`, `far 30`). Raise code density about 2x (more columns, line spacing 1.2), set glyph colour to #5fd8ff at emissive 1.2 with `toneMapped=false`, and vary opacity per column (0.35-1.0) to add depth layering.

6. [MAJOR] Near-layer bokeh panels are lumpy, empty blobs with wavy, stair-stepped edges
   - Where: 4K still bottom-right panel 3030-3060 x 1650-1800 (stair steps, dark inner fringe) and its top edge at ~3490, 1640 (dark drip/notch); overview left near panel 0-185 x 600-1080; pair6 v2 bottom-right 740-960 x 400-540 (wavy top edge); pair1 v2 whole frame (wall of pale blocks).
   - What: the defocused near panels have uneven, wobbly outlines with notches, and show low-res upsampling steps. They have no content (the reference's near panels still show blurred window chrome: dots, title bar, code). They are also the brightest elements in the frame, and pull the eye off the hero. In pair1 they fill about 60% of the frame as opaque milky boxes.
   - Fix: give the near panels the same chrome texture as the hero (title bar + dots + code) so their bokeh carries detail. Lower their opacity/brightness by about 35% (`color` multiplier 0.65, or `transmission 1` with `roughness 0.3`). Render them at full DOF resolution (see #1). Cut the pair1 near-panel count from ~10 to 4-5 and keep them off the hero's centre third.

7. [MAJOR] Defocused warning triangles collapse into rounded pink blobs
   - Where: pair1 v2, top-right 840-960 x 20-140 (reads as a lobed "D"/donut), bottom-left 250-350 x 450-540 (rounded blob).
   - What: the defocused triangles in the reference keep straight sides and readable corners, with a bright rim (e.g. ref pair1 at 80-150, 210-280 and 240-340, 400-490). The V2 versions lose their corners entirely and turn pinker (248,147,183). They no longer read as warning triangles.
   - Fix: thicken the stroke of the near/far triangles by about 1.6x and raise their emissive to 3, so the core survives the blur. Cap their CoC at about 10 px at 1080p, or pre-blur a triangle sprite with a hexagonal/circular kernel instead of letting the DOF gather pass smear it. Keep their colour at #ff4040, not pink, by excluding them from the cyan-panel colour bleed (render them after the transmissive pass).

8. [MINOR] Ghost blur halo leaking off the mid-depth icon tiles
   - Where: pair6 v2 folder tile, bottom-left 10-30 x 265-300; pair4 v2 15-35 x 270-295; still overview folder tile lower-left corner ~40-60 x 560-590.
   - What: a soft, pale duplicate edge extends past the sharp tile edge, so the tile looks double-exposed. This is the near panel's blur bleeding onto an in-focus object.
   - Fix: the same DOF layer separation as #1. Alternatively, set the tile's material `depthWrite=true` and render it after the near-layer blur composite.

9. [MINOR] Hero panel rim: doubled inner line and an interrupted highlight on the bottom-right corner
   - Where: 4K still ~3000-3045 x 1770-1830 (second faint arc inside the rim); right rim highlight ends abruptly at ~3045, 1630.
   - What: the fresnel rim breaks and doubles at the corner. Compare the reference, whose cyan rim is one even line all the way around.
   - Fix: build the rim from a single `RoundedBox` edge (radius 0.06, smoothness 6) with a fresnel term in `onBeforeCompile` (power 3, colour #8fe8ff, intensity 1.5), instead of an overlay line plus a bevel. Make sure the rim mesh and the panel share the same corner radius.

10. [MINOR] Stray pixels and corner fringes on the icon tiles
   - Where: 4K still doc tile, bottom edge ~3520, 645 (white speck); folder glyph bottom corners ~198,985 and ~540,985 (4K, white pixels where the back sheet peeks out of the front sheet's rounded corners).
   - What: these 1-3 px artefacts are visible at 100% on the 4K deliverable.
   - Fix: inset the folder back-sheet by 2 px, or give it the same corner radius as the front sheet. Remove the stray geometry/UV seam on the doc tile's bottom edge (check for a duplicate edge vertex or a texture with no 1 px transparent padding: add `texture.premultiplyAlpha=true` and pad the atlas by 4 px).

11. [MINOR] Fly-in frame milky / lifted blacks
   - Where: pair1 v2 whole frame: luminance 1st percentile 63, vs 31 in the reference at the same time.
   - What: at t=1s the frame is washed out, with no dark separation between layers. The reference already has deep navy gaps at that point. From t=3s the levels match.
   - Fix: during the fly-in, ramp the fog/haze density from its current value to the t=3s value. Alternatively, apply a levels grade in post (`BrightnessContrast`, contrast +0.12) over 0-2.5 s. The cleaner fix is to reduce the near-panel count and brightness per #6, which removes most of the lift.

## Checklist
1 material realism: issue #3, #6 | 2 lighting match: issue #3, #9 (no sheen/softbox gradient on glass) | 3 contrast: issue #5, #11 | 4 glow tight, no wash: issue #4, #7 | 5 depth order: ok (hero in front, DATA tile overlaps hero correctly, nothing intersecting) | 6 broken shapes: issue #1, #7, #10 | 7 smeary blur: issue #1, #2, #6, #8 | 8 banding: ok (background carries ~±2 dither noise; hero-panel gradient steps are continuous; no glow halos exist to band) | 9 cheap / AI-made look: issue #2, #3, #4 | 10 technical: issue #10; no watermark, correct 3840x2160 16:9, no letterboxing, no fireflies; pairs 2-6 consistent (no flicker hint), except that the #1 artefact persists across them
