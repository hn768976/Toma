Round 3 look check (fresh sub-agent, pairs agentpairs/A_lookdev_r3_pair{1..3}.png). Ref = left.
1. Ref highlights clip to white (max 254/255/255), attempt peaks 204/222/241; needs ~15-25% more highlight and a few clipped speculars.
2. Pair 1 interior about half as bright at the centre (137 vs 68); ref has a broad cyan-white wash over the upper-left third.
3. Rim: ref thin, broken, sparkly, fading to nothing in places; attempt an even bright ring with a cellular texture.
4. Pair 1 ref has a wider smeared halo (32 at 1.05r vs 2); pairs 2-3 similar.
5. Colour: attempt highlights lean lavender; ref cyan/teal. Pair 2 attempt more uniform/greyer.
6. Ref has broad streaky swirls with more local contrast; attempt has faint concentric ring artefacts.
7. Shadows similar in depth (pair 1 p5 30 vs 29).
Background pure black in both; no haze, rays, vignette or grain in either.
Final fixes applied (no further rounds; 3-round limit reached): spotWhite 1.0->1.7 and less white mix toward lavender, spotRadius 0.45->0.55, rimGain 0.45->0.34 with a broken (gated) rim mottle, concentric caustic term frequency lowered (rho*4 -> rho*2.2) to remove the ring artefacts.
