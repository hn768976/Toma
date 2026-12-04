
**Notes on the checks:**
- **Black frames (neon):** the reference is black from 0 to 1.17 s and from 10.61 s to the end. Ours is black (mean luma < 1 %) from 0 to 1.33 s and from 10.40 s, 6 frames before the reference (the outro is timed to match its brightness from 9.3 to 10.3 s; see §8). The first fragments light at 1.17 s, but they stay below the 1 % threshold until 1.33 s. The reference's black floor is lifted by compression and the watermark, so it crosses the threshold earlier. The mean-brightness curve matches within about 15 % from 1.4 s on.
- **Frozen runs (neon):** the slow push-in (0.94 %/s) moves less than 0.04 % mean luma per frame at 160×90. At full resolution every frame differs from the next: about 11 % of pixels change, by up to 12 levels. The motion is slow, not frozen, and it is as slow as the reference's push-in.
- **Banding:** ±1/255 triangular dither is applied in the shader, except on pure black. After H.264 at CRF 16, the ×4 level images show no hard contours. The neon haze shows only very faint soft steps far out in the glow. Long flat runs are the uniform background or the trough colour, not stepped gradients.
- **Determinism:** a single frame rendered from a cold start (`remotion still`) is byte-identical to the same frame rendered inside a sequence (`remotion render --sequence`), compared as RGBA pixel bytes. The delivered H.264 files can't be compared byte for byte, because encoding is lossy and depends on context.
- **V2 measures:**
  - neon V2 skips saturation and hue (the palette is the change).
  - satin V2 skips glow, per-third contrast, detail and vignette, because the camera move changes framing and scale. Its later frames are brighter than the reference because the push-in frames the lit lower-right.
