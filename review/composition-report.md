# Composition report: framing, camera path, scale, layout

Scope: framing, camera path, scale and placement only. I did not change colour, glow or materials, with two flagged exceptions (coin `fogDensity`, cyber fly-by boost condition). Neither project folder was edited. All work was done in the sandbox `/tmp/claude-0/s/455732916404/scratchpad/sbx-comp/`.

All pixel values are in 960×540 frame space.

**Files to merge**
- Patches (my changes only, against the 17:37 base in `scratchpad/backup/`):
  - `/home/user/Toma/review/composition/coin-growth-arrows.patch`
  - `/home/user/Toma/review/composition/cyber-alert-windows.patch`
- Full edited sandbox sources: `/home/user/Toma/review/composition/sandbox-src/{coin,cyber}/`
- Comparison sheets:
  - `/home/user/Toma/review/composition/coin-ref-before-after.png`
  - `/home/user/Toma/review/composition/coin-v2-after.png`
  - `/home/user/Toma/review/composition/cyber-v1-ref-before-after.png`
  - `/home/user/Toma/review/composition/cyber-v2-before-after.png`
- Individual sandbox stills in `/tmp/claude-0/s/455732916404/scratchpad/sbx-comp/cout/`:
  - `a4-<t>.png`: coin V1 after
  - `b0-<t>.png`: coin V1 before
  - `c2-<t>.png`: coin V2 after
  - `y9-<t>.png`: cyber V1 after
  - `w9-<t>.png`: cyber V2 after

**Merge warning.** Other agents changed both projects at about 17:59, after my sandbox copy. Apply my changes **by hand** (blocks below). Do not use `diff` against the current files. Known overlaps are listed under each project.

---

## 1. coin-growth-arrows

### What was wrong (measured)
1. **Lens and distance.** In the reference every stack has nearly the same width (75–83 px, front to back), so it was shot on a long lens from far away. Our camera was at fov 34 and about 20 units away, so front stacks were 90 px and back stacks 75 px.
   - I fitted camera and slab to 7 reference frames (least squares on slab corner, both slab edges, stack extents and the centre stack top).
   - Result: fov 24, camera about 26–29 units away. Fit error 3.8 px RMS.
2. **Slab orientation.** The reference front-left edge is almost flat at 0 s (it rises 5 px across the left of frame) and only tilts to about 0.25 by 9.9 s. Ours was steep from the start (0.11, then 0.46).
   - Our corner fell off the bottom of frame from about 5 s on. In the reference it stays at y ≈ 500–512 the whole clip.
3. **Camera motion.** The reference has **no crane** at 0.6–2 s. It is one continuous, slightly slowing orbit from frame 0:
   - The corner moves 612 → 588 → 565 → 540 → 490 → 445 → 405 px at 0, 1, 2, 3, 5, 7.5 and 9.9 s.
   - The camera rises a little (y 1.9 → 3.25) and tilts slightly down.
4. **Growth timing.** In the reference all stacks grow **at the same time**, from about 0.55 s.
   - The motion eases in and out. Short stacks finish first; the centre stack finishes at about 2.4–2.5 s.
   - Arrows appear at 1.1–1.2 s, small and low on their stacks, and ride up as the stacks grow.
   - Ours grew stack after stack between 0.6 and 2.0 s, with coins falling 1.4 units. At 1.0 s that showed as floating columns of coins.
5. **Heights.** The centre stack top was 25 px too low. The side stacks D, E and G were each 1–4 coins short. Arrows sat 15–40 px too low, and the outer arrows were not spread wide enough.

### Ref / before / after (coin V1)
| t | measure | reference | before | after (sandbox) |
|---|---|---|---|---|
| 0.0 | slab corner | (612,503) | (645,505) | (610,505) |
| 0.0 | front-left edge y at x=0 | 478 | 440 | 475 |
| 0.0 | flat coin row x-extent | 190–715 | 168–760 | 185–730 |
| 3.0 | slab corner | (540,512) | (580,535) | (540,520) |
| 3.0 | centre stack top y | 217 | 242 | 225 |
| 3.0 | centre arrow tip | (455,102) | (458,148) | (448,122) |
| 3.0 | front-left stack left x / base y | 190 / 455 | 190 / 438 | 188 / 450 |
| 5.0 | slab corner | (490,512) | (510, off-frame ≥540) | (495,518) |
| 5.0 | left edge y at x=0 | 455 | 395 | 455 |
| 5.0 | centre stack top / x | 215 / 418–505 | 242 / 430–505 | 218 / 420–500 |
| 5.0 | centre arrow tip | (467,105) | (467,145) | (460,115) |
| 9.9 | slab corner | (405,500) | (395, off-frame) | (405,500) |
| 9.9 | left edge y@0 / right edge y@960 | 410 / 405 | 360 / 435 | 420 / 400 |
| 9.9 | centre stack top / x | 215 / 440–520 | 240 / 440–515 | 212 / 452–522 |
| 9.9 | arrow tips (C, LM, RM, FL, FR, front) | (487,117) (388,210) (620,198) (250,280) (717,260) (510,290) | (480,142) (388,232) (588,220) (248,292) (697,272) (490,308) | (488,112) (387,205) (617,195) (245,280) (720,255) (510,282) |
| 9.9 | stacks C / D / E / G tops | 283 / 293 / 345 / 350 | 310 / 335 / 370 / 373 | 292 / 300 / 340 / 355 |
| 1.0 | growth | ~4 coins on the centre stack, 1–3 on the others, nothing in the air | columns of coins floating 1.4 units up | 2–4 coins per stack, short 0.3-unit drops |

Arrow abbreviations: C centre, LM left-middle, RM right-middle, FL far-left, FR far-right.

The one remaining gap: the reference centre arrow is about 20 px higher at 3 s than at 10 s (it sinks slowly). This was not reproduced; the tip is matched at 5–10 s.

### Config replacement blocks (`src/config.ts`)
```ts
export const TIMING = {
  growStart: 0.55, // all stacks start growing together (first new coins land ~0.6 s)
  growEnd: 2.5, // the tallest (centre) stack lands its last coin; shorter stacks finish earlier
  stackStagger: 0.02, // tiny offset between stacks (by `order`) so they don't tick in lockstep
  coinDrop: 0.12, // fall + settle time of a single coin
  dropHeight: 0.3, // world units a coin falls onto its stack (short: the stacks "grow", nothing hovers)
  arrowsStart: 1.1, // first arrow appears (reference 1.1-1.2 s), riding on top of its growing stack
  arrowRise: 0.9, // fade + scale-in time of one arrow (starts at 35 % size, low on its stack)
  arrowStagger: 0.05,
  pulsePeriod: 2.4, // seconds per gentle arrow pulse
};

export const STACKS: { x: number; z: number; count: number; order: number }[] = [
  // back row: a staircase up to the centre peak
  { x: 0.1, z: -2.3, count: 26, order: 0 },
  { x: -2.25, z: -1.6, count: 14, order: 2 },
  { x: 2.3, z: -1.7, count: 15, order: 1 },
  { x: 4.4, z: -1.0, count: 14, order: 3 },
  // middle row
  { x: -0.95, z: 0.15, count: 11, order: 4 },
  { x: 1.35, z: 0.15, count: 8, order: 5 },
  { x: -3.9, z: 0.0, count: 7, order: 6 },
  { x: 5.9, z: 0.5, count: 9, order: 7 },
  // uneven front row with low piles
  { x: -5.3, z: 1.5, count: 5, order: 8 },
  { x: -2.6, z: 2.3, count: 2, order: 9 },
  { x: 0.25, z: 2.35, count: 5, order: 10 },
  { x: 2.85, z: 2.3, count: 1, order: 11 },
  { x: 4.2, z: 2.0, count: 3, order: 12 },
];

export const ARROWS: { x: number; z: number; tip: number; scale: number; order: number }[] = [
  { x: 0.15, z: -2.6, tip: 7.0, scale: 1.38, order: 0 },
  { x: -2.6, z: -1.9, tip: 4.75, scale: 1.26, order: 1 },
  { x: 3.6, z: -1.9, tip: 5.0, scale: 1.26, order: 2 },
  { x: -5.9, z: 0.9, tip: 3.0, scale: 1.2, order: 3 },
  { x: 6.0, z: 0.0, tip: 3.55, scale: 1.16, order: 4 },
  { x: 0.65, z: 1.3, tip: 2.9, scale: 1.08, order: 5 },
];

// SLAB: only `corner` changes (extents, yaw -45°, thickness untouched; the other agent's thickness 14 is fine)
corner: [-1.1, 10.5] as [number, number],

// Continuous slow orbit from frame 0 (no crane), long lens. Fitted to 7 reference frames, 3.8 px RMS.
export const CAMERA_KEYS: { t: number; pos: [number, number, number]; target: [number, number, number]; fov: number }[] = [
  { t: 0.0, pos: [-7.75, 1.88, 25.4], target: [0.8, 3.79, -0.6], fov: 24 },
  { t: 2.5, pos: [-5.68, 2.39, 25.97], target: [0.59, 3.56, -0.79], fov: 24 },
  { t: 5.0, pos: [-3.69, 2.78, 26.69], target: [0.4, 3.39, -0.91], fov: 24 },
  { t: 7.5, pos: [-1.78, 3.07, 27.53], target: [0.18, 3.26, -0.98], fov: 24 },
  { t: 10.0, pos: [0.05, 3.25, 28.51], target: [-0.09, 3.18, -1.0], fov: 24 },
];
```

### Code changes (`src/CoinWorld.ts`; exact diff in the patch)
1. **Camera.** Replace `remap()` and `cameraAt()` with a centripetal `CatmullRomCurve3` through the keys. Add `CatmullRomCurve3` to the three.js import.
   - The old per-segment easing (ease-in, cubic crane, ease-out) does not fit the measured motion. It also needs exactly 4 keys.
   ```ts
   const camPosCurve = new CatmullRomCurve3(CAMERA_KEYS.map((k) => new Vector3(...k.pos)), false, "centripetal");
   const camTgtCurve = new CatmullRomCurve3(CAMERA_KEYS.map((k) => new Vector3(...k.target)), false, "centripetal");
   export const cameraAt = (t: number) => {
     const k = CAMERA_KEYS;
     const last = k.length - 1;
     let i = 0;
     while (i < last - 1 && t > k[i + 1].t) i++;
     const u = clamp((t - k[i].t) / (k[i + 1].t - k[i].t));
     const s = (i + u) / last;
     return { pos: camPosCurve.getPoint(s), target: camTgtCurve.getPoint(s), fov: lerp(k[i].fov, k[i + 1].fov, u) };
   };
   ```
2. **Growth.** All stacks grow at once with a smoothstep:
   - Add `stackStart`, `stackDur`, `invSmooth`, `coinLandT` and `stackTopAt` above `buildCoins`.
   - In `buildCoins`: `landT = k === 0 ? -1 : coinLandT(s, k)`. This replaces the sequential stagger and `coinInterval`.
   - Coin fall height uses `TIMING.dropHeight`. The other agent's current `COIN_DROP_HEIGHT = 0.45` does the same job; I measured 0.3 as closer.
3. **Arrows ride their stack.**
   - Each arrow stores its nearest stack.
   - `s = cfg.scale * lerp(0.35, 1, smoothstep(appear))`
   - `tipY = stackTopAt(stack, t) + (cfg.tip - stack.count * COIN.thickness) * (s / cfg.scale)`
   - Alpha fades in over the first 40 % of `arrowRise`.
   - The other agent's current version (`stackTop[]` from the landed coins, "head never sinks") is compatible. If you keep theirs, keep my `ARROWS` tips and `TIMING`; the composition result is the same apart from the arrows' start size.
4. **Flag for the lighting agent.** The camera is now about 1.4× farther away, so the distance fog in `look.ts` doubles its effect. I used `fogDensity: 0.032` (was 0.046) to keep the same slab look (0.046 × 20/28). Please own this value.
   - Also: the backdrop gradient's start-to-end animation was written to "follow the crane". There is no crane any more, but the end-state gradient still sits correctly.

**V2** (palette only) uses the same code and config, so its composition matches V1 automatically. Checked at 2.5 s and 9.9 s; see `coin-v2-after.png`.

---

## 2. cyber-alert-windows

### What was wrong (measured)
1. **Camera move.** The reference V1 is a **straight dolly** along one axis. The main triangle stays at (474±2, 270) from 0 s to 11.9 s, and the windows are level (no roll, no lateral move).
   - Measured hero widths: 167, 172, 184, 195, 217, 250, 293, 348, 425, 467, 487, 491, 513, 550, 563, 570 px at 0, 0.3, 0.45, 0.6, 0.8, 1.0, 1.2, 1.4, 1.65, 1.8, 2.0, 2.3, 3.5, 6, 8 and 11.9 s.
   - Converted to camera distance with the hero at z=0: 35.8 → 12.3 units by 2.0 s, eased in and out. Nearly still for 0–0.3 s, fastest at 0.6–1.4 s.
   - Then a slow decelerating push from 12.2 to 10.5.
   - Ours started at z 38 with x/target offsets and roll 0.07, eased *out* (fastest at frame 0). At 0.2 s the hero was off-screen.
2. **Final framing.** The reference hero spans x 182–752, y 80–460 (width 570, centre x 467). Ours spanned 155–750, y 68–462 (595 wide, centre 452), because the camera was at x 0.28 and 10.15 units away.
3. **Hero triangles.** All 7 sat about 0.2 units (about 16 px) too low. The code subtracts 0.18 from the config y values, but the config values already matched the reference.
4. **Tiles.** Folder, doc, AI and DATA were 10–90 px off. DATA was the worst: (25–180, 420–540) against the reference (120–250, 405–535).
5. **Opening field.** About 110 panels, uniformly between z 13.8 and 46. A third of them were behind the start camera, so 0–0.6 s was a wall of large blurred panels.
   - The reference at 0 s has about 18 windows: a "wall" of hero-sized windows around the hero at its depth, 5–6 big near ones at the edges, and dark gaps between them. The hero is visible.
   - The V2 side field (x ≥ 9.5) also filled the right half of V1's opening.

### Ref / before / after (cyber V1)
| t | hero window x-extent (width) | reference | before | after (sandbox) |
|---|---|---|---|---|
| 0.0 / 0.2 | hero visible? | yes, 392–559 (167) | no: off-frame, rolled, buried in near panels | yes, 396–563 (167) |
| 0.6 | | 378–573 (195) | 376–650 (274) | ≈382–577 (195) |
| 1.0 | | 349–599 (250) | 320–650 (330) | 345–602 (257) |
| 1.4 | | 297–645 (348) | (1.6 s: 230–690, 460; ref 1.65 s: 425) | 295–650 (355) |
| 2.0 / 2.5 | | 225–712 (487) / 222–713 (491) | 2.5 s: 186–706 (520) | 2.0 s: 222–715 (493) |
| 11.9 | hero box | 182–752 × 80–460, centre x 467 | 155–750 × 68–462, centre x 452 | 178–755 × 80–460, centre x 466 |
| 11.9 | main triangle centre | (470,268) | (452,280) | (465,265) |
| 11.9 | small triangles | (268,195) (340,255) (318,357) (632,185) (672,285) (610,372) | about 8–15 px lower | (265,192) (340,252) (315,355) (637,182) (676,282) (612,365) |
| 11.9 | folder tile | 18–158 × 142–292 | 0–122 × 145–290 | 10–160 × 140–295 |
| 11.9 | doc tile | 768–905 × 28–162 | 730–868 × 18–160 | 762–905 × 18–165 |
| 11.9 | AI tile | 780–915 × 220–370 | 760–895 × 205–345 | 775–920 × 215–368 |
| 11.9 | DATA tile | 120–250 × 405–535 | 25–180 × 420–540 | 118–248 × 405–535 |
| 11.9 | bottom-right blurred panel left edge | 760 | 665 (plus a stray red alert panel at about (795,405)) | 760 (no stray alerts) |

### Config replacement blocks (`src/config.ts`)
```ts
export const HERO_ALERTS: [number, number, number][] = [
  // y values include +0.2 so that, after the -0.18 title-bar offset in CyberWorld, the
  // triangles land where they are in the reference (main triangle on the window centre)
  [0, 0.1, 1.55], // main (pulses)
  [-2.43, 1.09, 0.5],
  [-1.55, 0.36, 0.5],
  [-1.85, -0.9, 0.5],
  [2.1, 1.19, 0.5],
  [2.57, -0.01, 0.5],
  [1.79, -1.01, 0.5],
];
```
Alternative to the `+0.2`: remove the `- 0.18` in `addAlert(mesh, x, y - 0.18, …)` and keep the old config values.

`HERO_NEIGHBOURS`: change these rows. Keep the other agent's codesheet moves, which do not conflict with mine.
```ts
  { x: -4.93, y: 0.69, z: -0.6, w: 1.8, h: 1.85, kind: "folder" },
  { x: 4.9, y: 2.35, z: -0.9, w: 1.8, h: 1.85, kind: "doc" },
  { x: 4.85, y: -0.3, z: -0.4, w: 1.75, h: 1.85, kind: "ai" },
  { x: -3.1, y: -2.2, z: 1.1, w: 1.45, h: 1.45, kind: "data" },
  // the mistakes agent moved DATA to z 2.0 for defocus: at z 2.0 the same screen spot is
  // { x: -2.8, y: -2.0, z: 2.0, w: 1.3, h: 1.3, kind: "data" }
  { x: -3.9, y: 2.75, z: 3.0, w: 3.6, h: 1.9, kind: "plain" },
  { x: 4.65, y: -2.35, z: 3.4, w: 4.2, h: 2.2, kind: "plain" },   // was x 3.9
  { x: -4.6, y: -1.75, z: 3.2, w: 2.6, h: 2.8, kind: "plain" },
  // fly-by alerts placed from the reference: left at 0-0.6 s, top-right ~1.0 s, bottom-left ~1.2 s
  { x: -3.6, y: -0.9, z: 24.0, w: 3.6, h: 2.4, kind: "alert", yaw: 0.25 },
  { x: 3.7, y: 1.6, z: 17.0, w: 3.4, h: 2.3, kind: "alert", yaw: -0.2 },
  { x: -2.1, y: -2.9, z: 13.0, w: 3.4, h: 2.3, kind: "alert", yaw: 0.15 },
```

```ts
export const FIELD = {
  // near layer: a few windows between the camera start and the hero that rush past
  count: 6,
  x: [-10, 10] as [number, number],
  y: [-6, 6] as [number, number],
  z: [14, 27] as [number, number],
  width: [3.6, 5.0] as [number, number],
  // wall layer: windows around the hero at about its depth (most of the opening frame)
  wallCount: 9,
  wallX: [-21, 21] as [number, number],
  wallY: [-11.5, 11.5] as [number, number],
  wallZ: [-5, 3] as [number, number],
  wallWidth: [5.0, 7.0] as [number, number],
  // ring layer: between the hero and the final camera, just outside the final framing
  ringCount: 4,
  ringX: [-11, 11] as [number, number],
  ringY: [-6.5, 6.5] as [number, number],
  ringZ: [3.5, 8.5] as [number, number],
  ringWidth: [3.5, 5.5] as [number, number],
  corridor: 1.6, // keep this clear around the Version 1 camera axis
  axis: [0.16, 0.0] as [number, number], // Version 1 camera axis (x, y), see CAMERA_V1
  farCount: 4,
  sideCount: 42,
  sideX: [10, 40] as [number, number],
  sideWidth: [2.6, 6.0] as [number, number],
  sideZ: [-6, 24] as [number, number],
  farZ: [-22, -7] as [number, number],
  // + keep the other agent's `clearance: 1.0` (it should apply to the new wall/ring layers too)
};

// Version 1: straight dolly measured from the reference (hero width per frame), monotone-cubic keys.
const AX = 0.16; // camera x: the hero sits 13 px (of 960) left of centre, as in the reference
const dolly = (t: number, z: number): CamKey => ({ t, pos: [AX, 0.0, z], target: [AX, 0.0, 0.0], roll: 0 });
export const CAMERA_V1: CamKey[] = [
  dolly(0.0, 35.8), dolly(0.3, 34.75), dolly(0.6, 30.7), dolly(1.0, 23.9), dolly(1.4, 17.2),
  dolly(1.8, 12.8), dolly(2.3, 12.2), dolly(3.5, 11.65), dolly(6.0, 10.9), dolly(8.0, 10.6), dolly(12.0, 10.5),
];

// Version 2: the one change. A lateral arc in from the right, same speed profile and settle;
// from 2.3 s it shares Version 1's keys exactly, so the end framing is identical.
export const CAMERA_V2: CamKey[] = [
  { t: 0.0, pos: [24.0, 1.2, 22.0], target: [5.0, 0.4, -1.5], roll: -0.04 },
  { t: 0.6, pos: [21.0, 1.0, 20.5], target: [3.8, 0.3, -1.1], roll: -0.035 },
  { t: 1.0, pos: [14.5, 0.7, 18.5], target: [1.4, 0.2, -0.4], roll: -0.02 },
  { t: 1.4, pos: [7.0, 0.35, 15.0], target: [0.6, 0.08, -0.1], roll: -0.006 },
  { t: 1.8, pos: [1.6, 0.05, 12.9], target: [0.22, 0.0, 0.0], roll: 0 },
  ...CAMERA_V1.slice(6),
];

export const TIMING = {
  settle: 2.3, // end of the fast move (hand-held drift fades in after this)
  drift: 0.06, // hand-held drift amplitude after the settle (world units)
  mainPulsePeriod: 3.4,
  flickerRate: 2.2,
};
```
`FOV` stays at 35.

### Code changes (`src/CyberWorld.ts`; exact diff in `cyber-alert-windows.patch`)
1. **`cameraAt`.** Replace the 2-segment easing (`smoothStart`, `1-(1-u)^2.4`) with a **monotone cubic (Fritsch–Carlson) per channel**. The channels are polar angle (unwrapped), radius, y, the three target components, and roll. Results are cached per key array.
   - This follows the dense measured keys exactly, with smooth speed through every key and no overshoot. V2's arc still comes from the polar channels.
   - The drift now starts after `TIMING.settle` (was `keys[1].t`), with amplitude `TIMING.drift`.
   - The full function is in the patch and in `sandbox-src/cyber/CyberWorld.ts`, lines 105–175.
2. **Field corridor.** The corridor test now uses `FIELD.axis` instead of the hard-coded `(1.0, 0.5)`.
3. **Field mix.** `kinds` drops from 6/15 alert and 4/15 tile to 3/14 alert and 2/14 tile. The reference has about 1 window in 4 with triangles and few tiles.
4. **Two new layers after the near loop:**
   - **wall:** z -5 to 3 around the hero, with a no-big-overlap test.
   - **ring:** z 3.5 to 8.5, plain or code panels only. These fill the frame edges during the push.
   - Both are rejected if inside the final framing (`outsideFinal(x,y,z,w,h,0.4)`, where `d = endZ - z` and the half-frame is 0.56d × 0.315d).
5. **Far layer.** Converted to a rejection loop with `outsideFinal(…, 0.5)`. This stops stray alert panels peeking in behind the AI tile or at the bottom right in the final frame.
6. **Side field (V2 only).**
   - Panels must also be outside V1's opening frustum: `x - w/2 > axis.x + 0.56·(CAMERA_V1[0].z - z) + 0.5`. Without this, V2's side field filled V1's opening.
   - Width now comes from `FIELD.sideWidth`.
   - Bug fix: y is now sampled once (it was drawn twice).
7. **`blocksV2()`.** Near, ring and side panels may not sit on the line from V2's camera (sampled at 0–1.5 s) to the hero, or at the camera itself. The V2 hero is therefore visible from frame 0 through the side field.
   - This overlaps in purpose with the other agent's `FIELD.clearance`. Keep both.
8. **Lighting-lane flag.** The fly-by boost condition changes from `unique && s.z > 20` to `unique && s.z > 10`, so the two re-placed fly-bys (z 17 and 13) still bloom like the original z 24/30.5 ones. Lighting agent to confirm.
9. Imports: add `CAMERA_V1` and `CAMERA_V2` from `./config`. `smoothStart` is no longer used.

### V2 check (`cyber-v2-before-after.png`)
- **Before:** at 0.3 s the hero was half-hidden behind side panels. At 1.0 s it was already frontal. The opening was mostly large blurred glass.
- **After:** the hero is visible from frame 0 at left-centre, seen about 45° from the side. Side panels slide past in the right foreground, and the camera arcs and yaws onto the hero by about 1.8 s. The change reads at a glance.
- From 2.3 s V2 uses V1's keys, so the end frame is identical pixel for pixel. Checked at 6.0 s and 11.9 s.
- Weak spot: 0–0.5 s is slow (same ease-in as V1), and the lower-left of the frame is a little empty in that span.

### Still not matched (cyber)
- The reference opening windows are somewhat larger and more blurred, with more overlap. Blur strength is DOF, so lighting/look lane.
- The field is random (`SEED`), so the opening matches in structure and density, not window for window.
- Reference code text is finer and sharper; ours shows as blurry blocks in the gaps. That is texture and DOF, not my lane.

---

## How the numbers were measured
- Reference frames were pulled frame-accurately (`ffmpeg -ss`; checked identical to `select=eq(n,N)`) at 0.1–0.2 s spacing for the moves. Pixel boxes were read from 20/40 px grid overlays.
- Coin camera: a Python pinhole model of the three.js camera (validated against the old render to within 3 px). I fitted slab corner, slab yaw, fov, slab depth, centre-stack height and a smooth quadratic camera path to 7 reference frames with scipy `least_squares`, then sampled 5 keys.
- Cyber camera: distance = 10.5 × 570 / hero width (hero 7.0 units wide, fov 35). Camera x = 0.16 from the hero's 13 px left offset.
- Sandbox stills: `npx remotion still … --scale=0.25 --gl=angle`, about 4 s each.
