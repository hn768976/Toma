# 04-V2-fluted-glass — visual match round 3 (fresh sub-agent, with the V2 instruction; render after the fill fix)

1. Edge lines always on: every rim the same bright orange top to bottom, even across black areas (reads as a neon barcode over a blur); in the reference rims take their brightness from the light behind and vanish in the dark.
2. Glow broken up strip by strip (staggered pill shapes, rows at 9 s) instead of a few large coherent waves across neighbouring slats.
3. Slats have no 3D side-to-side shading (flat strip with a centred blob).
4. Highlights larger and harsher (several big yellow-white ovals per frame).
5. ~30 equally bright edges vs ~40–45 irregular, many dim; edges hairline-sharp and straight.
6. 9 s fuller than the reference (reference keeps black top-left and lower-right).
7. 5 s a good match; 1 s and 9 s only partly.
8. Clean synthetic surface; no softness/noise.

**Change clearly visible: yes.** **Everything else same concept and quality: no.**

Fixes: rim glints now need real light behind them — a threshold (0.05) and a soft knee, so they grow faster than the light and fade out between lit bands; the glint tint mix follows the glint squared, so faint rims no longer tint; stronger side-to-side shading (0.6 → 0.4 at the dark edge); less per-strip stagger (offset 4 → 3 flute widths, vertical 0.09 → 0.06) so bands read across slats; hot spots 20 % dimmer; left-edge spots taller and softer (no pointed spindles) and the constant left column halved; exposure 1.2 → 1.55 to keep the measured mid-tones on the reference.
