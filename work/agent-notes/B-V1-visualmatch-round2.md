V1 fluted-glass visual match, round 2 (fresh sub-agent, after the round-1 fixes).
Verdict: "very close in layout, line positions, palette and brightness". Overall mean colour (204,91,12) vs (203,91,10); p5, centre-to-edge falloff (within 1-5 levels), line count/positions/thickness and the vertical profile all match.
Remaining differences:
1. Edge line cores pale lime (G >= R) instead of golden yellow (ref ~230,185,20); olive core beside the red fringe missing on the right.
2. Less frame-to-frame shimmer (ref 3.4-4.0 mean diff, partly compression; V1 1.3-1.9).
3. Panels smoother: the ref has faint vertical streaks (texture std 6.1 vs 4.0).
4. Centre line peaks slightly dimmer (p99 177 vs 187).
5. Right edge slightly lighter (169 vs 160 R).
6. Red fringes a little less pure / tidier.
7. Two faint extra lines near the edges in the ref (27 vs 25 detectable).
Fixes:
- Line core keeps more of its own red (coreRedKeep 0.45 -> 0.7) and loses green and blue toward the frame edges (coreFade [0, 0.16, 0.75]). Edge cores measure 237/202/54 vs ref 241/206/47 on the left.
- Panel streaks 3.5 -> 5.5.
- Slow looping shimmer: the streak field drifts with the loop phase, so frame 300 still equals frame 0 byte for byte.
Not changed: the extra shimmer is mostly H.264 noise in the 768x432 source, and the faint extra lines come from compression ringing near the edges.
