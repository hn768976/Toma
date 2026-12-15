## 4. Sub-agent notes and what was fixed

Every check used a **fresh** sub-agent that saw only the images and the instruction text from the
brief.

### 4a. Look-dev (step 4A.5): lighting, atmosphere and texture on stills

**server-rack, round 1.** *Reported:* half the frame was empty near-black; the orange read as
saturated painted stripes rather than a soft amber light from the right; the key looked flat and
frontal; faces were oversaturated cobalt; the LED halos were too big; amber bokeh and blue haze
on the left were missing; no grain. *Fixed:* a neighbouring cabinet with an edge highlight, a
column of amber bokeh and a soft blue haze sprite; the orange moved to a grazing light and lit
side faces; desaturated bodies; smaller LED halos; grain 0.006 → 0.013.

**server-rack, round 2.** *Reported:* faces should have a glossy top-to-bottom gradient and
brushed-metal reflections; warm accents should be golden, not red; the key should rake from
upper-left; more haze and bloom; stronger depth of field; shadows read purple-indigo and should
be navy/teal; the base light should be cyan-leaning; more grain. *Fixed:* metallic bodies with a
roughness map and a big front-left env soft-box, golden latch, key moved front-left, key colour
#7cc0ff, more bloom, haze and grain. Round 2 overshot (washed-out haze), so haze and exposure were
rebalanced against the measured numbers.

**server-rack, round 3.** *Reported:* hard orange/red stripes; less top-to-bottom gradient;
shadows crushed to black; LED halos too small, some should be blue-white; handles too saturated.
*Fixed:* muted amber edges, a top-down falloff point light, navy fog and lift, larger LED halos
with 28 % blue-white LEDs, desaturated handles, more grain.

**cpu-circuit, round 1.** *Reported:* far too bright and flat (the board lifted to slate);
blown-out thick rim; uniform flat traces with no hot cores or sparks; a broad lit pool around the
chip; a field of floating bokeh dots; a noisy voxel speckle texture; too little grain and
vignette. *Fixed:* found the black-level bug (the post-grade *lift* is in linear light, so 0.009
became ~0.09 in sRGB) and corrected it; thinner rim at lower HDR gain; per-trace flicker and
hot-core shading; more and pinker sparks; removed the chip pool light; fewer and smaller glints;
glossy board; stronger vignette.

**cpu-circuit, round 2.** *Reported:* one bright floor hotspot; traces too white and not
saturated cyan; shadows still lifted; vignette too heavy; mottled surfaces; dash-like particles.
*Fixed:* moved the under-light so its reflection leaves frame; trace colour #2f8fff with less
core whitening; lower env level; vignette 0.85 → 0.6; removed the roughness maps; shorter, finer
glints; less fog, more bokeh.

**cpu-circuit, round 3.** *Reported:* still brighter and flatter than the reference; wants a low
raking key, more bloom spill, a darker depth fade, fewer round bokeh dots, a narrower focus band,
finer greebles, more grain and a stronger vignette. *Tried:* a raking key plus a darker env. This
pushed p50 to −46 % against the measured reference, so the key direction was reverted and the env
level set between the two. *Kept:* more bloom, a narrower focus band, finer slabs, more grain and
fewer, elongated glints. **The measurements were the tie-breaker**: the agent's
"darker" did not match the numbers.

### 4b. Visual match on the final videos (step 8B.10)

**01-V1-server-rack, round 1.** *Reported:* flat caddies with no latch recess; orange in the wrong
place; copper handles where the reference has lavender-silver; palette too desaturated; dark areas
lifted; hex vents where the reference has slats; perspective too steep; depth of field too weak;
LEDs too big and mixed in colour; left bokeh wrong; the move about 15 % slow; dim end reveal; no
blue rim on the caddy bottoms. *Fixed:* darker recessed slots with a notch; orange only on the
top-block side; lavender handles; indigo bodies; darker fog; slatted vents and a square silver
button; camera re-solved (25° to the rack face, 0.50 m, 17° FOV, path widened to 0.26 m); depth
of field 7.5; smaller, all-green LEDs; amber bokeh column moved; brighter amber strip on the next
cabinet; emissive blue rim lips; 30 bays so the rack's end enters only at the end.

**01-V1-server-rack, round 2.** *Reported:* bodies too bright royal blue; pinkish top blocks; teal
tabs missing; handles still orange (the warm env soft-box was reflecting in them); weak cyan rim
lines; 1U grille too bright; LEDs too big. *Fixed:* bodies to #1e2a68; the warm light now grazes
from behind-right only; warm env panel moved behind and dimmed; teal tabs #2a8a80; emissive
rails; darker, smaller grille; LEDs 0.0026 × 0.0014 m; focus pulled toward the near caddies.

**01-V1-server-rack, round 3 (final round).** *Reported:* caddy tops read as a continuous band;
orange still too saturated; bodies too saturated; dark areas slightly lifted; a wide grey rail
under each row; top servers too faint; ~25 narrower bays visible against ~19 wider in the
reference; amber bokeh too sharp; handles too salmon. *Confirmed as matching:* camera motion and
rate, row slope and height, depth-of-field falloff, second-row placement, and the empty-space
proportion. *Fixed after round 3 (checked against the metrics, not by another agent):* navy bodies
#162050, a brownish latch edge, the bottom rail recessed behind the caddies, dimmer amber bokeh
moved further left, and lighter lavender handles. Bay width and top-server detail are listed
under §7.

**02-V2-server-rack (palette), round 1.** *Change clearly visible?* **Yes.** *Same concept and
quality?* **No.** The reasons were mostly the V1 limits it shares (caddy detail, top servers),
plus V2-only issues: an over-glowing pink rail, mixed green/cyan LEDs, lifted maroon blacks.
*Fixed:* all LEDs cyan in V2, darker V2 fog and chassis, rim colour #b0406a. Round 2:
see the end of this section.

**03-V1-cpu-circuit, round 1.** *Reported:* traces short and thick where the reference has dense
thin long traces with a trace field on the right; tiled board with no greeble; ~50 floating
bokeh dots; glow too pale; chip too thin; framing slightly low; depth of field too strong; no
under-glow; no pulsing. *Fixed:* traces half as wide (0.022) and routed **before** the slabs so
buses run far; 150 buses; a second stacked greeble layer; fewer glints; saturated cyan
#2aa8ff; a bevelled 0.3-thick lid; an additive blue under-glow; bokeh 5–6.

**03-V1-cpu-circuit, round 2.** *Reported:* traces now ran to every edge in an X; the reference
keeps light near the chip with ~¾ of the frame dark; blocks too small and flat; round dots still
present; too many orange dashes; chip too dark with a thin rim; no shared pulse; under-glow in
the wrong place. *Fixed:* shorter bus lengths weighted front-left and right; strays dimmed to
0.35; chunkier, darker slabs; 60 glints; sparks 0.24 → 0.12; lighter lid with a thicker rim; a
shared brightness surge peaking around 5–6 s; under-glow moved under the chip; camera lookY
adjusted.

**03-V1-cpu-circuit, round 3 (final round).** *Reported:* background relief less dense than the
reference's "city"; the scattered irregular cyan glint layer missing; traces still slightly
thicker and whiter; the chip rim brighter and all-round where the reference has a
bevelled metal rim lit mostly at the front; the pulse less pronounced. *Confirmed as matching:*
the push-in timing and the chip's size and position (about 165 → 245 px at 960 wide). *Changed
afterwards* (because V2 must reach "yes"; both versions share the scene): 6 000 slabs, 520
irregular additive glint patches on slab tops (a seeded blob/streak texture) in place of
bars, less trace core whitening, rim gain 2.3 → 1.6, less fog.

**04-V2-cpu-circuit (camera movement), round 1.** *Change clearly visible?* **Yes** ("the chip's
orientation turns clearly from frame to frame"). *Same concept and quality?* **No**, for the same
reasons as V1 round 3 (terrain density, missing glint layer, white-hot highlights). The
post-round-3 changes above address these, and V2 was re-checked: see the end of this section.

V2_RECHECK_PLACEHOLDER

## 5. Step 8 checks: summary

| # | Check | Result |
|---|---|---|
| 1 | Specs (1920×1080, h264, yuv420p, 30/1, frame count, no audio) | **PASS ×4**: see the table in §3. (The first renders came out `yuvj420p` because of JPEG frame intermediates. Fixed by switching Remotion to PNG intermediates, and re-rendered.) |
| 2 | Duration vs reference within one frame | **PASS**: server-rack 10.0333 s vs 10.040 s (Δ 0.0067 s); cpu-circuit 20.000 s vs 20.000 s (Δ 0) |
| 3 | Full decode (`ffmpeg -v error … -f null -`) | **PASS ×4**: no errors |
| 4 | Frame scan: black frames, frozen runs, brightness jumps; contact sheets | **PASS ×4**: 0 black frames, 0 frozen frames, max frame-to-frame mean-luma jump ≤ 0.0045. Contact sheets are in `qc/*-contact.png` |
| 5 | Loop | **N/A**: neither reference loops |
| 6 | Determinism: cold-start middle frame vs the same frame in a full sequential render | **PASS ×2**: server-rack frame 150 and cpu-circuit frame 300 are **byte-identical** (same SHA-256) to frames 150/300 of a sequential 0→N render in one browser tab. A frame rendered from the ZIP in a fresh folder is also pixel-identical to the working project's |
| 7 | Look over time (5 frames per video vs the reference) and 4K glow still | See §2b. Hue holds within ~6° (rack highlights −9°) at every moment; no flicker in haze or grain (brightness jumps above). 4K stills `qc/4k-glow-*.png` show a white-hot core, coloured falloff and a wide halo |
| 8 | Banding and artefacts (levels ×4) | **PASS**: `qc/*-banding.png`, no visible steps. 0–2 empty 8-bit levels in the 3–40 dark range (the half-float composer plus ±1/255 dither after sRGB encoding) |
| 9 | ZIP test (fresh folder → `npm ci` → one 4K frame of every composition) | **PASS**: both ZIPs install in ~5 s from the lockfile; V1 and V2 of both projects each render a 3840×2160 still with no missing files |
| 10 | Visual match by fresh sub-agents | Done: 3 rounds for each V1 and 2 rounds for each V2; see §4b. The remaining differences are in §7 |
| 11 | V2 distinctness (V1 \| V2 side by side) | **PASS**: `qc/v1-vs-v2-server-rack.png` (blue/amber → crimson/cyan) and `qc/v1-vs-v2-cpu-circuit.png` (push-in → orbit; the board and chip are seen from clearly different sides) |

## 6. Render times

| Video | 1080p (measured, full render) | 4K (estimated) |
|---|---|---|
| 01/02 server-rack (301 frames) | 6 m 08–11 s each ≈ **1.22 s/frame** | **~4–5.5 s/frame** (measured 162 s for 30 frames at `--scale=1` with a second render competing) ≈ 20–28 min |
| 03/04 cpu-circuit (600 frames) | 10 m 15–38 s each ≈ **1.05 s/frame** | **~4–5 s/frame** ≈ 40–50 min |

Machine: 4 vCPU cloud container, **no GPU**. WebGL 2 ran through SwiftShader via `--gl=angle`. A
cold single 4K still takes ~9 s including browser start-up. Expect much faster renders on a GPU
workstation.

## 7. What could not be matched, and why

- **Reference resolution and texture.** The references are 596×336 and 898×506 stock previews
  with heavy H.264 compression and sharpening. Their high-frequency energy (`detail_lapvar`) and
  "grain" are mostly compression artefacts. Ours is a clean 4K render downscaled, so detail
  measures −25 to −50 % and is the one measure left outside ±10 % on purpose. It was not faked
  with a sharpening pass.
- **server-rack.** The reference model has wider bays (about 19 visible against about 25 in
  ours) and more intricate caddy handles, labels and 1U server fronts. Ours are procedural box
  geometry, original (no product is copied) and simpler. Getting the camera fit, the truck rate and
  the right-end reveal to match needed 30 bays, which narrows them. The orange side-light is
  softer and more brown in the reference. Ours still reads a little more saturated at 1080p.
  The p5 black level is about 0.005–0.016 against 0.002 (≈ 2–3/255) because of the navy depth haze.
  Glow radius measures (r25/r10) are skewed because the brightest element in our frames is the
  pale caddy-top band rather than an LED.
- **cpu-circuit.** The reference board is a hand-modelled greeble "city" with dense, irregular
  emissive leaks. Ours is procedural (slabs, a stacked layer and routed traces), so the far
  terrain is less intricate. p95 runs +20–30 % (more bright trace area). The reference's
  pulse/flicker is more pronounced than ours. Far glints still blur into soft dots under depth of
  field. The chip lid stays blank (no logo or markings).
- **Watermark.** The stock-agency watermark is not reproduced (by design).
- **@remotion/three.** Not used. A pmndrs post chain under `<ThreeCanvas>`/R3F would need
  `useFrame`, which the determinism rules forbid. The projects use three.js directly in a
  frame-driven `Stage` component instead (see the READMEs).
