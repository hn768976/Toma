## 5. Sub-agent notes and fixes

Every review used a **fresh** general-purpose sub-agent. It saw only 3 reference frames and 3 frames
of ours (start, middle, end) and the exact instruction from step 8B. V2 reviews added the
intentional-change question. The look-dev checks (step 4A) used the step 4A instruction on the
look-dev pairs.

### Look-dev checks (step 4A)

| Round | oil-drums: main notes | Fix |
|---|---|---|
| 1 | Blacks lifted, light flat and frontal, labels too uniform | Raking key from the right, display-space black point, labels get a separate self-light |
| 2 | Too warm, too sharp, uniform labels | Neutral lights, gaussian softness 1.7 px, per-tier brightness |
| 3 | Rounds disagreed on light direction and warmth | Kept the measured light structure (key band at the right edge, left half dark) and froze on the numbers |

| Round | data-hud: main notes | Fix |
|---|---|---|
| 1 | No depth of field, blue not saturated, too much orange, grid too bright | DoF effect (world focus band), saturated cobalt palette, fewer warm markers, thinner grid |
| 2 | Blacks too lifted, orange too big, weak bloom, no vignette or depth fade | Darker board, sparser amber, bloom threshold and radius, vignette, linear depth fog |
| 3 | Too bright and flat, too much orange, wants a blotchy haze, more grain and softer DoF, indigo blacks | Darker indigo palette, boardGain 0.85, sparser amber, seeded "data mist" layer, black point. The DoF change was later found to over-correct (see 8B round 1). |

### Visual match (step 8B)

**01-V1-oil-drums**
- **Round 1 ("mostly").** Layout, move and lighting mood match. Labels about 1.5× too big with a condensed
  face, diamonds too big and too red, too many blank drums, edges too dark, bottom strip empty, bright
  drum-edge outlines, labels too evenly bright.
  - I measured at matched scale: the oval was about 10–15% too big and the diamond about 25% too big.
  - **Fixed:**
    - oval 0.50×0.25 → 0.44×0.22 m and diamond 0.15 → 0.12 m;
    - amber radial diamond;
    - lettering widened (scale 0.86 → 1.0, plus a stroke);
    - label self-light 0.26 → 0.14, so labels darken with the drum;
    - yaws changed so fewer drums are blank;
    - vignette 0.62 → 0.40, strip light 0.6 → 0.35, grain 0.5 → 0.3;
    - softer hoops;
    - a third row added;
    - exposure and key/ambient re-balanced (the median luminance was 29% low).
- **Round 2 ("mostly").** "Composition, scale and motion essentially identical." Remaining notes: oval too flat
  and lettering too heavy, no fall-off at the drum bottoms, hoops too crisp, bottom band still empty.
  - The third row was hidden by the floor plane.
  - **Fixed:**
    - floor moved below a third row stacked directly under the bottom row, as in the reference;
    - a lower-quarter fade on each drum;
    - oval 0.44×0.26 and letters 0.13 with lighter weight and wider spacing;
    - hoops 0.0016;
    - softness 2.0.
- **Round 3 ("mostly"), the last allowed V1 round.** "The layout, sizes and motion match":
  - two rows with the seam at 35–36%;
  - drums 18% of the frame width, about 5.5 across;
  - hoops, oval (about 70% of the drum, 43–45% down) and diamond (74–75% down) at matching positions;
  - pan of 6.7% of the frame width between samples in both.

  Remaining notes:
  - the drums are darker and flatter than the reference's broad sheen;
  - no spot-like fall-off towards the right edge and corners, so the labels are equally bright everywhere;
  - the diamonds are more amber than red-orange;
  - an apparent selective blur on edge-cut labels, which comes from the softness pass and the curvature.

  **Not changed.** Three rounds are used up. This is listed under "could not be matched".

**02-V2-oil-drums**
- **Round 1.** *Is the change clearly visible?* **Yes** ("straight-on and frontal" against "a three-quarter perspective").
  *Is everything else the same?* **No**: the same notes as V1 (dark matte drums, big red placards, uniform labels,
  missing third row, vignette). V1 and V2 share the scene, look and labels, so the V1 fixes apply to V2 as well.
- **Round 2** (after the V1 round-1 and round-2 fixes):
  - *Is the camera-angle change clearly visible?* **Yes**: "near drums about 2.5× as wide as far ones,
    the line between the rows slopes".
  - *Is everything else the same concept?* **Yes.**
  - *Same quality?* **Yes**: "at least as good: cleaner and sharper".

  Its remaining look notes match the V1 round-3 notes (label proportions, flatter shading, light fall-off),
  so they are listed under "could not be matched". **Both V2 answers are yes, so this passes.**

**03-V1-data-hud**
- **Round 1 ("mostly").** Focus band much too narrow with huge bokeh, too many orange "pearl" rows, lifted milky
  navy, too few fan-out graphs, ring gauges, translucent panels, area charts and orange highlights in bar charts,
  no clean black wedge in the top-left.
  - The look-dev round-3 DoF change had over-corrected. The pearl rows came from the strip modules, which put an
    amber tick on every cell.
  - **Fixed:**
    - focus range 2.6 → 4.2 and bokeh 10 → 7.5;
    - strip ticks mostly blue (25% amber);
    - mist 0.16 → 0.07, darker haze;
    - module weights: nodes ↑, gauges ↑, area ↑, strips ↓, panels 0.09 → 0.16 of cells;
    - exposure and softness re-balanced to the measured luminance and Laplacian.
- **Round 2 ("mostly").** Perspective much stronger than the reference, which looks like a long lens. This
  matches my earlier ORB measurement: our corners moved faster than the reference's (−1.01 against −0.61 px/frame
  top-right). Other notes: far area fades too much, too little orange (every tag has an orange pill in the
  reference), bar charts too big and solid, too many rings, too many dot-filled black cells, too few node fans.
  - **Fixed:**
    - vertical FOV 34° → 20° and distance 17 → 24 (flatter perspective, cell size checked by eye against the
      reference);
    - board far edge set at y = 4, solved by projecting the frame corners, so the empty dark wedge appears
      top-left;
    - fog 13–26 → 24–46;
    - tag pills 45% amber, grid-node amber dots 2.5% → 6%;
    - thinner and more numerous hbars;
    - node fans ↑, rings ↓ (small sizes only), dot cells ↓;
    - exposure 0.92.
- **Round 3:** see below.

**04-V2-data-hud**
- **Round 1.** *Change clearly visible?* **Yes**. *Everything else the same?* **No**: the same notes as V1 round 1
  (DoF, accents, lifted blacks, scale). These were fixed in the shared code.
- **Round 2.** *Change visible?* **Yes**. *Everything else the same?* **No**: pink looked matte with low contrast
  and too few accents, plus the V1 notes.
  - The numbers confirm it: V2's median luminance was 40% below the reference, because the magenta palette had
    lower luma than V1's blue.
  - **Fixed:** V2 mid colours lifted to V1's luma (panel 58/59, primary 111/100, primaryBright 169/173 on 0–255),
    plus the shared V1 round-2 fixes.
- **Round 3:** see below.
