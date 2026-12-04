# 04-V2-neon-tubes — visual match round 3 (fresh sub-agent; final round)
- Camera change clearly visible: YES. Same concept & quality: concept YES, quality NO.
- Matches: placement/count/size, tube cores, growth timing, empty space, no particles.
- Biggest: hard-edged "pill" halos (flat-filled colour, rounded caps 8-12 px past the ends); ref soft bloom with no visible edge.
- Floor reflections sharper/mirror-like with halo edges mirrored; ref blurry faint streaks fading by y~500.
- Background leans more violet than ref royal blue-indigo; weaker dark corners.
- No faint wide coloured haze on the wall beside the tubes.
Post-round fix (applied to the final render of 03 and 04): wall wash changed from a flat-topped profile to an edge-free
exponential core + wide faint haze, softer ends; reflections blurrier and dimmer (reflectSharpRough 0.018->0.03,
reflectSharp 4.5->3.2, reflectFade 5.0->3.8, reflectWide 2.0->0.9 with reflectWideRough 0.02->0.03 — the wide lobe was saturating into a flat box with hard sides). Verified by look-dev metrics and a visual check (no further sub-agent round: limit reached).
