## 5. Sub-agent checks: notes and fixes

Each check used a fresh sub-agent that saw only the images named in its prompt and got the prescribed wording.

- **Look checks (step 4A):** three reference/attempt pairs from the LookDev composition.
- **Visual checks (step 8):** three frames of the reference (start, middle, end) and three frames of the render at the same times.

### 5.1 Look checks: A (`rating-dashboard`)

| Round | Main differences reported, most important first | Fix applied |
|---|---|---|
| 1 | 1. No LCD/diagonal screen texture; the reference is grainier.<br>2. Lighter hazy band behind the title is missing.<br>3. Top-right haze too weak, small and saturated.<br>4. Teal slightly too dark and blue. | Added fine diagonal screen lines over the whole surface and a lighter hatched band behind the title. Replaced the depth haze with a screen-anchored veil toward the top right, fitted to the gradient measured on the reference. Set the panel to the sampled #284F5E. Made the haze greyer. Cut bloom (strength 0.2 → 0.08) and sharpening (0.38 → 0.22). |
| 2 | 1. Background a little bluer and darker.<br>2. Corner glow tighter than the reference.<br>3. Badge fill too light.<br>4. Whites too cold (the reference whites are pinkish).<br>5. Grain. | Removed the veil's negative floor, which had darkened the lower left. Re-measured the bottom-left colours and the veil falloff. The badge, white and background colours were already the values sampled from the reference, and measured hue sat within ±3°, so I kept them. |
| 3 | 1. Background still cooler.<br>2. Whites cold.<br>3. Slight bloom around whites (the reference has none).<br>4. Stars looked bevelled.<br>5. Grain. | Bloom almost off (threshold 0.8, strength 0.05). Sharpening 0.22 → 0.12: the "bevelled" stars were sharpening halos, since the stars are flat-filled. Grain 0.0055. I kept the colour comments as a known disagreement, because the measured hues match within ±10° (see §3). |

### 5.2 Look checks: B (`hud-alert`)

| Round | Main differences reported, most important first | Fix applied |
|---|---|---|
| 1 | 1. Attempt brighter and flatter, with lifted blacks.<br>2. Weak vignette.<br>3. Haze veil too even.<br>4. Glow on ALERT weaker. | Added a light pool centred on the panel, with darker surroundings and corners. Added smudge fbm so the background is uneven and smoky. Increased glyph glow. |
| 2 | 1. Still brighter, with lifted shadows.<br>2. Shadows too orange; the reference has crimson-magenta shadows under orange highlights.<br>3. Too much haze. | Shifted the shadows toward crimson: background #42100D → #190407, haze #6A1408. Darkened the panel interior (`panelShade`). Added sparkle dots to the matrix. |
| 3 | Same direction: brighter, flatter, hazier, weaker vignette. | Compromise. The measured medians (lum_p1/p50/p99) already matched within ±10%, and pushing further toward the agent's "near black" description broke the measured numbers. I settled between the two (`look.ts` SURFACE values). This is listed under limitations in §8. |

### 5.3 Visual checks: video 01 (V1 `rating-dashboard`)

| Round | Main differences reported | Fix applied |
|---|---|---|
| 1 | 1. The avatars did not read as people (blobs and trapezoids).<br>2. Depth of field shallower and stronger than the reference.<br>3. Card rings too thick.<br>4. The pan covered less distance than the reference. | Redrew the avatars as flat-bottomed head-and-shoulders busts: the man with collar and tie, the woman with shoulder-length hair. Refitted the tilt-shift band (narrower slope, larger sharp band). Thinned the ring and badge borders. Refitted the pan frame by frame with a warp search: 4.95 units, up from 4.83. |
| 2 | 1. Reference watermark and compression (expected).<br>2. Badge value at the middle frame differs (4.4 against 4.9).<br>3. Final 5★ counter 9,069 against 9,070.<br>4. Minor differences in icon shape. | Retimed the 5★ rate (625.63/s) so the end frame reads 9,070. Badge decimals are seeded random by design (see §8). Reworked the woman icon. |
| 3 | See §5.6 (run on the final render). | |

### 5.4 Visual checks: video 03 (V1 `hud-alert`)

| Round | Main differences reported | Fix applied |
|---|---|---|
| 1 | 1. The ALERT and triangle power-on was too weak: the start frame was already lit.<br>2. Glow weaker.<br>3. Readout dim.<br>4. Code text too large.<br>5. Translucent bands behind the bars missing.<br>6. Push-in and yaw too small. | Used per-frame brightness envelopes measured from the reference, so the start is dim. Moved the readout to the bright layer. Made the code smaller. Added the grey bands. Raised yaw to 20° and push-in to 7.5%. Added HUD glow. Recentred the panel. |
| 2 | 1. Letters stair-stepped, like a pixel/LED grid.<br>2. Background brighter.<br>3. Triangle visible too early.<br>4. Code too sharp and large.<br>5. Bands too faint.<br>6. No particle cluster at top left. | The stair-steps came from bilinear sampling of a coarse mip. Replaced that with a 9-tap `softMip` and moved the screen mesh under the emissive layers. Applied a 1.5 gamma to the flicker envelope. Code size 7, mip bias 1.9. Bands alpha 0.34. Added a dust cluster at the top-left corner and the second dot block. Darkened the panel interior. |
| 3 | See §5.6. | |

### 5.5 Visual checks: V2 videos (with the "intentionally changes…" clause)

| Video | Round 1 answer | Fix applied |
|---|---|---|
| 02 (camera) | **Change clearly visible: yes.** "the camera also rolls and pushes in a lot… numbers about twice as large". Same concept, but lower quality for two reasons: the person icons were malformed, and the "Your Review" cards were mostly out of frame in the middle and end. | Rebuilt the icons (shared with V1). Reduced the orbit from 38° to 30° and the push-in from 24% to 17%, and added a drift of the focus point toward the cards so they stay in frame. |
| 04 (palette) | **Change clearly visible: yes.** The cyan grade is unmistakable. Remaining differences overlapped with video 03 (letter stair-steps, faint bands, no dust cluster, panel interior). | Same fixes as 03 (shared code). |
