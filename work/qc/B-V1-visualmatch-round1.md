# 03-V1-fluted-glass — visual match round 1 (fresh sub-agent, 3 ref + 3 attempt frames at 1/5/9 s)

1. Slat count: reference ~45–50 narrow slats of uneven width (20–80 px) irregularly spaced; attempt ~26–27 even, wider slats (coarse grille).
2. Light shape: reference continuous diagonal / S-shaped ribbons crossing many slats with staggered heights; attempt separate oval blobs inside single slats.
3. Hard vertical seams in the attempt's lighting at x≈830 and x≈1250 (blocks of light switch) — not in the reference.
4. Attempt highlights too hot/large (big blown-out white mass at 5 s); reference white cores small and few.
5. Hot-spot timing/positions don't match the reference at 1 / 5 / 9 s.
6. Reference has more near-black negative space (35–45 %); attempt fuller, lifted navy.
7. Reference slat edge lines cyan/sky-blue, fading along their length; attempt lavender, uniform.
8. Reference slats bend/taper slightly; attempt perfectly straight.
9. Reference has black gaps beside the bright edge line; attempt mostly thin bright lines.
10. Body blue similar, attempt leans violet.
11. Reference softer; attempt crisper ovals.
12. No particles in either.

Fixes: (3) was a real bug — the shader used six separate float uniform arrays, overflowing the fragment-uniform budget of the software WebGL so the upper flutes read garbage; all per-flute and per-light data is now packed into vec4 arrays. (1) flute period 3.5 % → 2.8 % of width, jitter ±35 %, 25 % slivers (~45 slats). (2) lights are long tilted ribbons (±0.3 rad) and smeared vertically; per-flute vertical offsets stagger them. (4) hot spots smaller/dimmer, harder white clip only on the cores. (6) wash lowered. Not changed: exact positions/times of individual lights (original content, not traced from the stock clip); straight (not bent) flutes.
