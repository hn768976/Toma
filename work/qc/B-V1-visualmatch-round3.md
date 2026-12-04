# 03-V1-fluted-glass — visual match round 3 (final, fresh sub-agent, frames at 1 / 5 / 9 s)

1. Slats: the reference reads as individually shaded ribbons (dark one edge, bright the other) with the glow broken up slat by slat at different heights; the attempt's glow is mostly one smooth field carried straight across the lines, with only a few hard per-slat breaks.
2. Attempt's edge lines stay medium-blue in dark areas; the reference's take their brightness from the glow and almost vanish in the black.
3. Reference lines 2–4 px with a small halo, varying thickness, some doubled, slightly wavy, cyan accents; attempt 1–2 px hairlines, perfectly straight and even. Line count matches (~29–30).
4. Band positions: 1.0 s hot spot ~100 px left/high, missing upper-right light, right-hand band and left-edge spot; 5.0 s closest match (top-left white-lavender), missing the second lavender band and the two left-edge hot spots, right third not black enough; 9.0 s roughly inverted (reference = wide band across the middle + top centre-right; attempt = light top and bottom).
5. Glow shapes rounder/blobbier, less band structure.
6. Attempt has less black, slightly flatter; reference blows out more.
7. Attempt crisper (reference compression softness).
8. Hue matches; attempt mid-tones lean slightly indigo, no cyan accents.
9. Timing broadly matches. 10. No particles in either.

**Overall: no** — concept matches; slat look and the 1 s / 9 s band layout not there yet.

Fixes applied after this last V1 round (they are shared with V2, which still had to reach "yes"):
per-flute view offsets larger (offset jitter 2.5 → 4 flute widths, vertical 0.04 → 0.09 of height) so the glow steps slat by slat; each flute shaded across its width (45 % → 100 %, a rounded strip); glint floor 0.08 → 0.004 so edge lines vanish where there is no light behind them, glints wider (0.013 → 0.024) and varying per flute; hot-spot layout re-placed to the reference beats (1 s: lower-left-centre spot, upper-right light, right-hand band, left-edge spot; 5 s: second lavender band centre, two left-edge spots now visible because the left-most flute looks straight back; 9 s: a wide middle band and a top centre-right patch); background blobs dimmer (more black). Not changed: the exact layout of the drifting background light (original, not traced), straight (not wavy) slats, compression softness.
