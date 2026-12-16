# Final polish report: server-rack and cpu-circuit

All four videos were re-rendered with the same file names, and both project ZIPs were rebuilt. Each fix is in V1 and V2: the two versions share the same models, materials and look settings and differ only in their Version 2 change (rack: palette; circuit: camera orbit).

## What changed

### server-rack

| Item | Fix |
|---|---|
| 1. Caddy front | The pale lavender-grey front plate covers the upper ~40 % of the caddy and is a matte plate with no emissive glow. The lower part is dark grey-blue, not black. The pull-handle recess is now a large rounded rectangle directly under the plate, shallow enough that its outline reads at the camera's steep angle. Previously it was a narrow, deep slot that read as a black gap. |
| 2. Amber edge | A thin ochre-amber strip runs down the right side of each caddy front, set just inside the corner. It used to cover the caddy's whole side face, which the oblique camera turned into a wide stripe. It is now about 1 mm on the front face only, dimmer and slightly yellower. In V2 it is cyan. |
| 3. Depth of field | The middle rows are sharp across most of the frame. Only the near-left foreground and the far right edge soften. |
| Look level | LED intensity lowered (10 → 9.3) to bring the share of pixels above 90 % closer to the reference. |
| Model fix | The GLB reader now applies each node's full transform (translation, rotation and scale). This fixed stray orange fins on the lower row. |

### cpu-circuit

| Item | Fix |
|---|---|
| 1. Traces | Dark etched metal with a faint blue edge. Pulse tails are shorter (0.7 → 0.3), so only the small travelling pulses are bright. p99 dropped from 0.79 to 0.61–0.66. |
| 2. Glints | The same count (2,400), spread across the whole board: about 75 % on block edges and 25 % on trace corners, out to the frame edges. They are now cyan-blue. |
| 3. Trace network | 70 long runs and 260 outer traces extend into the bottom-left and right regions. |
| 4. Chip rim | Thin, subtle bright edge (rim gain 0.9, about 2–3 px at 1080p). |
| Flicker fix | The glint sprites had a sub-pixel core, so their brightness aliased as the camera moved, and bloom and depth of field amplified it (a +4/255 mean jump at frame 46). The glint shape is now defined in pixels, and glints fade out in front of and behind the focus band, where depth of field turned them into large round orbs. The largest brightness step between frames fell from 0.0164 to 0.0045. |
| Black level | `liftRamp` in `src/look.ts` raises the black lift from 0.72× to 1.07× over the 7 s push-in, following the reference's black level, which rises over the shot. |

## Look numbers: before vs after (V1 against the reference)

`scripts/fixcheck.py`, 3 matching moments, frames compared at the reference's resolution. "Before" is the previous delivery. Targets: p1, p50 and p99 within ±10 %; % above 90 within ±30 %.

**01-V1-server-rack**

| Moment | Measure | Reference | Before | After |
|---|---|---|---|---|
| start (0.0 s) | p1 | 0 | 0.0017 (≈0 ✓) | 0.0017 (≈0 ✓) |
| start (0.0 s) | p50 | 0.0823 | 0.0703 (-15%) ✗ | 0.0829 (+1%) ✓ |
| start (0.0 s) | p99 | 0.6054 | 0.6745 (+11%) ✗ | 0.6069 (+0%) ✓ |
| start (0.0 s) | pct_above_90 | 0.006 | 0.014 (+133%) ✗ | 0.004 (-33%) ✗ |
| middle (5.02 s) | p1 | 0 | 0.0017 (≈0 ✓) | 0.0017 (≈0 ✓) |
| middle (5.02 s) | p50 | 0.0921 | 0.0831 (-10%) ✓ | 0.0903 (-2%) ✓ |
| middle (5.02 s) | p99 | 0.6312 | 0.6903 (+9%) ✓ | 0.6439 (+2%) ✓ |
| middle (5.02 s) | pct_above_90 | 0.012 | 0.01 (-17%) ✓ | 0.009 (-25%) ✓ |
| end (9.89 s) | p1 | 0 | 0.0017 (≈0 ✓) | 0.0017 (≈0 ✓) |
| end (9.89 s) | p50 | 0.0894 | 0.079 (-12%) ✗ | 0.0809 (-10%) ✓ |
| end (9.89 s) | p99 | 0.6196 | 0.6681 (+8%) ✓ | 0.5666 (-9%) ✓ |
| end (9.89 s) | pct_above_90 | 0.001 | 0.011 (+1000%) ✗ | 0.008 (+700%) ✗ |

On the rack, the share above 90 % is only a few LED-core pixels: 0.001 % of the frame is about 2 pixels, and 0.008 % is about 16. The response to LED intensity is a cliff. I tried 5, 7, 8.5, 9.3 and 10: from 5 to 8.5 the share is 0.001–0.005 %, and at 10 it is 0.022 %. 9.3 is the best compromise for the three moments together. The reference's end frame has almost no pixels above 90 %, which no LED level that also matches the start and middle can reproduce.

**03-V1-cpu-circuit**

| Moment | Measure | Reference | Before | After |
|---|---|---|---|---|
| start (0.0 s) | p1 | 0.0171 | 0.0191 (+12%) ✗ | 0.018 (+5%) ✓ |
| start (0.0 s) | p50 | 0.0945 | 0.0785 (-17%) ✗ | 0.0954 (+1%) ✓ |
| start (0.0 s) | p99 | 0.6258 | 0.6338 (+1%) ✓ | 0.606 (-3%) ✓ |
| start (0.0 s) | pct_above_90 | 0.154 | 0.07 (-55%) ✗ | 0.199 (+29%) ✓ |
| middle (10.0 s) | p1 | 0.0202 | 0.0191 (-5%) ✓ | 0.0191 (-5%) ✓ |
| middle (10.0 s) | p50 | 0.1004 | 0.1039 (+3%) ✓ | 0.0999 (-0%) ✓ |
| middle (10.0 s) | p99 | 0.7039 | 0.7865 (+12%) ✗ | 0.6575 (-7%) ✓ |
| middle (10.0 s) | pct_above_90 | 0.27 | 0.227 (-16%) ✓ | 0.23 (-15%) ✓ |
| end (19.85 s) | p1 | 0.0202 | 0.0191 (-5%) ✓ | 0.0194 (-4%) ✓ |
| end (19.85 s) | p50 | 0.1018 | 0.113 (+11%) ✗ | 0.1038 (+2%) ✓ |
| end (19.85 s) | p99 | 0.7347 | 0.7942 (+8%) ✓ | 0.6611 (-10%) ✗ |
| end (19.85 s) | pct_above_90 | 0.258 | 0.241 (-7%) ✓ | 0.208 (-19%) ✓ |

On the circuit, the end p99 is −10.02 %, just past the ±10 % line. It is inside your absolute target for p99 of 0.60–0.70. Raising exposure to recover it would push the start's share above 90 % past +30 %.

The JSON files are in `qc/polish/` (`before-*`, `r1-*` from the first polished render, and `final-*`).

## Other checks

| Check | 01-V1 rack | 02-V2 rack | 03-V1 circuit | 04-V2 circuit |
|---|---|---|---|---|
| Resolution, codec, pixel format | 1920×1080, h264, yuv420p ✓ | ✓ | ✓ | ✓ |
| Frame rate, frame count | 30/1, 301 ✓ | 30/1, 301 ✓ | 30/1, 600 ✓ | 30/1, 600 ✓ |
| Duration vs reference | −0.0067 s ✓ | −0.0067 s ✓ | 0.000 s ✓ | 0.000 s ✓ |
| Audio streams | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| Full decode errors | none ✓ | none ✓ | none ✓ | none ✓ |
| Black frames / frozen runs | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ | 0 / 0 ✓ |
| Largest brightness step between frames | 0.0011 ✓ | 0.0009 ✓ | 0.0045 ✓ | 0.0053 ✓ |
| Banding (empty dark histogram bins) | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |

- **Determinism:** a cold-start frame matches the same frame from a sequential render, byte for byte. Rack frame 150 ✓; circuit frame 300 ✓.
- **Loops:** not applicable; neither reference loops.
- **Glow check on 4K stills** (`4k-stills/`, one per composition, `--scale=1`):
  - Rack: the LEDs have a white-mint core with a tight green glow and no bloom on the plates, and the thin amber edge is visible.
  - Circuit: the glints and pulses have white-hot cores with cyan halos, a red-pink pulse is visible, and the chip rim is a thin pale edge with no glow.
- **ZIP test:** each ZIP was extracted into a fresh folder and installed with `npm ci`, then one 4K frame of each of the four compositions was rendered. All four are pixel-identical to the delivered 4K stills ✓.
- **V1 vs V2:** side-by-side sheets are `qc/polish/v1-vs-v2-server-rack.png` and `qc/polish/v1-vs-v2-cpu-circuit.png`.

## Sub-agent reviews and what I fixed

Each reviewer was a fresh agent. It was shown only the 3 reference frames and our 3 frames at the same times, with the standard instruction.

### server-rack V1

| Round | Match | Main notes | What I did |
|---|---|---|---|
| 1 | ~65 % | Caps flat, near-white and too bright. Amber edge 2–3× too wide and bright. Lower bodies too black, with a white dash in the slot. Near-right should soften a little. | Bluer plate (`#8e9ad0`), thinner and dimmer edge, blue-grey body, dark matte grip, focus moved for a slight near-right softening, exposure 0.74. |
| 2 | ~45 % | Handle reads as a slot, hook and white bar, not a rounded-rectangle recess. Amber edge too rust-red and too crisp. Wants a shorter plate (~20 %) that glows, and much shallower depth of field. | Rebuilt the recess as a large rounded rectangle under the plate, at a shallow depth. Found that the "wide stripe" was the edge part covering the whole side face, and moved it onto the front only, in a yellower ochre. **Not changed:** plate height, plate glow and depth of field, because your brief asks for a ~40 % non-glowing plate and sharp middle rows. |
| 3 | ~55 % | Plate still taller than the reference's ~20 % and matte. Edge now thinner than the reference's bevel. Depth of field deeper than the reference. Left side missing the neighbouring rack's bokeh. Upper 1U units and D-handles differ in detail. | No further change; this was the third round. The remaining notes either conflict with your brief (plate height and glow, thin edge, sharp middle rows) or fall outside this polish list (1U units, handles, bokeh). |

**V2 check:** the palette change is clear at a glance, all four fixes are present in their V2 colours, and there are no other differences ✓.

### cpu-circuit V1

| Round | Match | Main notes | What I did |
|---|---|---|---|
| 1 | ~50 % | Glints are round white dots clustered near traces; they should be cyan-blue on block edges. Traces read grey-white. | Cyan-blue glints (`#5ab8ff`), 75 % of them on block edges, bluer pulse heads, shorter tails. Also fixed the glint flicker by defining the glint shape in pixels. |
| 2 | ~45 % | Distant glints become 60–80 large round bokeh orbs that dominate the top of the frame. Traces read as switched grey-white segments. Wants brighter, denser traces and a thick glowing rim. | Glints now fade out behind the focus band (no more orbs); pulse tails shortened to 0.3; exposure and black level rebalanced. **Not changed:** trace brightness and rim strength, because your brief asks for dark traces and a thin, subtle rim. |
| 3 | ~50 % | In-focus glints still read as round glowing dots with halos rather than irregular edge reflections. Bright grey foreground blocks at the bottom centre. Traces sparser than the reference's dense bundles, and they don't light up in waves. Wants a thicker rim that glows. | No further change; this was the third round. |

**V2 check:** the orbit is clearly visible, and all four fixes are present ✓. The reviewer noted that V2's first frame is much darker and emptier than V1's. That comes from the orbit's low starting angle, and the previous delivery had it too (mean brightness 28.8/255 before, 17.1 now). It is darker now because the traces and rim were dimmed as you asked.

## Still not matching

- **Rack:**
  - The reviewers consistently describe the reference plate as shorter (~20 %), glossy and glowing. They also describe a broader warm bevel and much shallower depth of field than this brief asks for.
  - The left side lacks the reference's blurred neighbouring rack and amber bokeh.
  - The share above 90 % misses at the start and end, for the LED-pixel reason above.
- **Circuit:**
  - The glints are now cyan, spread across the board and flicker-free, but they still read as round points with halos rather than irregular specular reflections along block edges.
  - The reference's traces are denser bundles that light up in sweeping waves, which our procedural layout doesn't reproduce.
  - The end p99 is −10.0 %.
