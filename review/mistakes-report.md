# Mistakes report: coin-growth-arrows and cyber-alert-windows

Reviewer: MISTAKES. Most severe first. Every fix below was tested in the sandbox
`/tmp/claude-0/s/455732916404/scratchpad/sbx-mistakes/` unless marked *untested*.
The project files were not touched.

Ready-to-apply unified diffs (made against the live files at 17:48):
- `/home/user/Toma/review/mistakes/cyber-fixes.diff` (CyberWorld.ts, config.ts, look.ts, panelTextures.ts)
- `/home/user/Toma/review/mistakes/coin-fixes.diff` (CoinWorld.ts, config.ts; it leaves the new violet V2 palette as it is)

Before and after evidence is in `/home/user/Toma/review/mistakes/`.

Pixel positions are given on the 960-px review images unless "1080p" is stated.

---

## CYBER (cyber-alert-windows)

### C1. Code text turns into grey "brick" blobs, and is sharp only where it is seen through glass (severe)
- **Where:** v1-1.6s, v1-2.5s, v1-6.0s and v1-11.9s (right side x 700–960 and below the hero x 480–620, y 440–540). Also inside the hero at x 480–600, y 405–440: the text "net.load.true.null / hash.{}.true / seq end..." is crisp inside the hero but becomes a blur where it crosses the hero's bottom edge at y≈437.
- **Why:** there are three causes.
  1. Code sheets use `depthWrite: !isSheet`, so they write no depth. Depth of field then reads the cleared depth (the far plane) and gives the text the maximum blur. Where the text is seen through a glass panel, it takes that panel's depth instead, so it is sharp there. That causes the hard sharp/blurred cut at the panel edges.
  2. `CircleOfConfusionMaterial` measures radial distance (`#define getDistance(viewPosition) length(viewPosition)`), and the focus is `|camPos| * 0.98`. Objects beside the hero are 2–3 units farther from the camera than the hero centre, so they fall outside the 3.4 focus range. This also softens the hero's own corners and the folder, doc and AI tiles, and it is why the doc icon reads as a blank white square (see C6).
  3. The text is too big and too hot (`W*0.024`, `codeGain 2.2`), so a little blur blooms into blocks.
- **Fix** (tested; see `cyber-after-f180-1080p.png`):
  - `src/CyberWorld.ts`, panel material: `depthWrite: !isSheet, alphaTest: 0.01` → `depthWrite: true, alphaTest: isSheet ? 0.25 : 0.01`.
  - `src/CyberWorld.ts`, right after `const grain = ...`: make the focus planar, like a real lens:
    ```ts
    dof.cocMaterial.fragmentShader = dof.cocMaterial.fragmentShader.replace(
      "#define getDistance(viewPosition) length(viewPosition)",
      "#define getDistance(viewPosition) (-viewPosition.z)");
    dof.cocMaterial.needsUpdate = true;
    ```
    In `renderFrame`, replace `dof.cocMaterial.focusDistance = c.pos.distanceTo(new Vector3(0,0,0)) * 0.98;` with
    ```ts
    const fwd = new Vector3(); camera.getWorldDirection(fwd);
    dof.cocMaterial.focusDistance = new Vector3(0, 0, 0).sub(c.pos).dot(fwd);
    ```
  - `src/panelTextures.ts`, codesheet `drawCode(... W * 0.024 ...)` → `W * 0.017`.
  - `src/look.ts`: `codeGain: 2.2` → `1.5`.
  - `src/config.ts` HERO_NEIGHBOURS: move the code sheets that sat directly behind tiles or the hero, so the text no longer shows through them:
    - `{x:-6.6,y:0.9,z:-1.2,w:4.2,...}` → `{x:-7.9,y:0.9,z:-1.2,w:3.0,...}` (was behind the folder)
    - `{x:2.6,y:-3.3,...}` → `y:-4.0` (its top showed through the hero's bottom edge)
    - `{x:6.0,y:-0.6,z:-1.5,w:3.6,...}` → `{x:7.1,...,w:3.0}` (was behind the AI tile; a thin strip still shows at its right edge, so `x:7.3` would clear it)
    - `{x:5.6,y:3.3,...,w:4.0}` → `{x:7.0,y:3.6,...,w:3.2}` (was behind the doc tile)
  - Side effect: the frame now has less code text than the reference. If the composition agent wants more, it should add code sheets in the **dark gaps** (not behind tiles), at z between -0.3 and -0.8.

### C2. Warning triangles are pink/salmon, not red (severe; user-visible)
- **Where:** every hero triangle. 1080p crop `cyber-before-triangle-crop.png`. Measured on the strongest red pixels: ours (255,111,134), reference (255,70,63) (`ref-triangle-crop.png`).
- **Why:** three causes.
  1. The halo is written with alpha 0, so it adds red on top of the cyan glass, which gives pink-white.
  2. Stroke alpha is `core*0.92`, which lets cyan show through.
  3. Under ACES, `#FF3A5A × 1.6` gets its G and B lifted.
- **Fix** (tested; after the fix: median (254,82,95), top (254,66,65), which matches the reference):
  - `src/config.ts` COLORS: add `alertCore: "#ff1430"`. Keep `alert: "#ff3a5a"` as the documented target colour; `#ff1430` is what lands on screen near the target after ACES.
  - `src/CyberWorld.ts` alertMaterial: `uColor: lin(COLORS.alert, ...)` → `lin(COLORS.alertCore, LOOK.alertHDR)`.
  - Fragment shader, last line: `gl_FragColor = vec4(c * uIntensity * edge, core * k * 0.92);` →
    ```glsl
    float cover = clamp(core + halo * uHalo * 2.5 * (1.0 - core), 0.0, 1.0);
    gl_FragColor = vec4(c * uIntensity * edge, cover * k * edge);
    ```

### C3. The main triangle has a thick stepped "tray" under its base; the small triangles' underline is fused to their base
- **Where:** v1-6.0s main triangle base x 395–510, y 322–332. At 1080p a wide flat bar sticks out under the base (`cyber-before-triangle-crop.png`). In the reference the main triangle has **no** underline, and the small ones have a **separate** line with a gap that is wider than the triangle.
- **Why:** `under = sdBox(p - vec2(0,-0.36), vec2(0.4, 0.022))` is drawn for every triangle and touches the outline (the outline's bottom is at -0.338).
- **Fix** (tested): add `uUnder: { value: 1 }` to the uniforms and to the `uniform float` line, then:
  ```glsl
  float under = sdBox(p - vec2(0.0, -0.45), vec2(0.52, 0.02));
  float d = min(outline, min(bar, dot));
  if (uUnder > 0.5) d = min(d, under);
  ```
  In `addAlert`, add `mat.uniforms.uUnder.value = main ? 0 : 1;`. For the big triangle on field alert windows, add `alertMats[alertMats.length - 1].mat.uniforms.uUnder.value = 0;` right after its `addAlert(...)`.

### C4. Small triangles sit as grey "dead" outlines for 1–2 s
- **Where:** v1-0.6s (445,272), v1-1.6s (340,350), v1-2.5s (265,212), v1-11.9s (297,370) and (605,380). Grey-purple outlines that look broken.
- **Why:** each flicker is a 0.6-cell (1.2–2.4 s) dip to 8 % intensity: `off = sin(PI*clamp((f-0.2)/0.6))`, `v = 1 - 0.92*off`. At 8 % the premultiplied stroke is a dim grey line.
- **Fix** (tested): `src/CyberWorld.ts` renderFrame:
  ```ts
  const off = h < 0.35 ? Math.sin(Math.PI * clamp((f - 0.45) / 0.12)) : 0;
  v = 1 - off;
  ```
  This gives a short blink of about 0.25–0.5 s that goes fully off.

### C5. Stray pink-white blob at the lower right, cut by a window's title bar
- **Where:** v1-6.0s and v1-11.9s at about (780,400). 1080p crop `cyber-before-pink-blob-crop.png`.
- **Why:** far panel #172, `kind "alert"` at (10.25, -4.63, -16.89), is fully defocused. Its boost condition `s.z > 10 || s.x > 9` also catches far panels (x > 9), so it runs 2.4× hotter.
- **Fix** (tested; the blob is gone):
  - Far loop: `const kind = pick();` → `const picked = pick(); const kind: PanelKind = picked === "alert" ? "plain" : picked;`.
  - Boost: `s.z > 10 || s.x > 9` → `s.z > 10 || (s.x > 9 && s.z > -5)`.
  - The draw count is unchanged, so the seeded layout stays the same.

### C6. Doc tile reads as a blank white rectangle
- **Where:** v1-1.6s (715–765, 100–160) and v1-6.0s (745–800, 75–145); 1080p crop `crop-tiles` (no lines visible).
- **Why:** the tile sits about 2.5 units off-axis. With radial depth of field (C1, cause 2) it gets a CoC of about 0.4, which wipes out the 5-px text lines.
- **Fix:** the planar-focus change in C1 fixes it. Tested: the page lines are visible again in `cyber-after-f180-1080p.png`. No icon change is needed.

### C7. Glass panels cut through each other
- **Where:** found by geometry test (`dbg/specs.ts overlap`). There are 17 pairs: #8↔#118 (fly-by alert × field alert at z≈24, seen at 0.2–0.8 s), #31/#56/#80 (z≈27, top of frame in the first 0.5 s), and #79/98, #125/127/163/151, #133/140, #143/150 in the side field that V2's arc sweeps through. They show as hard intersection lines through frosted glass.
- **Why:** field generation never tests a new panel against the ones already placed.
- **Fix** (tested: 0 intersections; the seeded layout and textures are unchanged because there are no extra `rnd()` draws). In `src/CyberWorld.ts` before `let guard = 0;`:
  ```ts
  const clashes = (c) => specs.some((o) => {
    const depth = (Math.abs(Math.sin(c.yaw)) * c.w + Math.abs(Math.sin(o.yaw)) * o.w) / 2 + 0.35;
    return Math.abs(c.x - o.x) < (c.w + o.w) / 2 && Math.abs(c.y - o.y) < (c.h + o.h) / 2 && Math.abs(c.z - o.z) < depth;
  });
  const unclash = (c) => { for (let k = 0; k < 12 && clashes(c); k++) c.z -= 0.6; return c; };
  ```
  Then in both the field and the side loops, `specs.push({ x, y, z, w, h, kind, yaw: ..., pitch: ... })` becomes `const cand = unclash({ x, y, z, w, h, yaw: ..., pitch: ... }); ... specs.push({ ...unclash(cand), kind });`. The full code is in the diff.

### C8. The V2 camera flies straight through a glass window; the V1 camera grazes the lens
- **Where:** V2 frames 2→3. Field panel #100 (x 24.0, y 2.5, z 16.4, w 5.0) lies right on the V2 start position (27, 1.4, 15). The camera crosses its plane inside its rectangle (distance 0.10). V1 frame 10: hand-placed fly-by #9 `{x:3.0,y:1.7,z:30.5}` passes 0.45 from the lens, so a frame-filling glass wall shows in frames 6–14 (`cy-f6-24` sheet, right half).
- **Why:** the corridor test only knows a fixed V1 axis `(1.0, 0.5)`. V2 was added later with `FIELD.x` widened to 30.
- **Fix** (tested: V1 and V2 both have at least 0.9 clearance; layout kept):
  - `src/config.ts` FIELD: add `clearance: 1.0`.
  - Fly-by: `{ x: 3.0, y: 1.7, z: 30.5, ...}` → `{ x: 3.6, y: 2.1, z: 30.5, ...}`.
  - `src/CyberWorld.ts`: import `Matrix4, Euler` from three and `CAMERA_V1, CAMERA_V2` from config, then:
    ```ts
    const pathPts = [CAMERA_V1, CAMERA_V2].flatMap((keys) => Array.from({ length: 61 }, (_, i) => cameraAt(keys, i * 0.05).pos));
    const nearPath = (c) => {
      const inv = new Matrix4().makeRotationFromEuler(new Euler(c.pitch, c.yaw, 0)).setPosition(c.x, c.y, c.z).invert();
      return pathPts.some((p) => { const q = p.clone().applyMatrix4(inv);
        return Math.hypot(Math.max(0, Math.abs(q.x) - c.w / 2), Math.max(0, Math.abs(q.y) - c.h / 2), q.z) < FIELD.clearance; });
    };
    // in both loops, after `const cand = unclash(...)`:
    for (let k = 0; k < 16 && nearPath(cand); k++) cand.y += cand.y >= 0.5 ? 0.4 : -0.4;
    ```
  - Do **not** use `continue` here. Re-rolling shifts every later `rnd()` and reshuffles the far panels and textures. I tried it and it put a new panel over the folder tile.
  - Caveat: V2 frames 0–5 are still almost all glass, because the start position sits inside the dense side field. If that matters, it is for the composition agent: start V2 at x 22 or thin `FIELD.sideCount` from 42 to 30.

### C9. DATA tile is sharp and overlaps the hero's bottom-left corner, which reads as a "folded corner / sticker"
- **Where:** v1-2.5s (190–210, 405–440) and v1-6.0s (185–205, 405–440). At 1080p (`crop-data.png`) the hero's rounded corner shows through the tile's glass edge.
- **Why:** the tile is at z 1.1, inside the focus range and right on the hero corner. In the reference the DATA tile is a near, soft layer.
- **Fix:** `{ x: -3.7, y: -2.45, z: 1.1, w: 1.65, h: 1.65, kind: "data" }` → `{ x: -3.35, y: -2.2, z: 2.0, w: 1.5, h: 1.5, kind: "data" }`. Tested: the tile is soft, but "DATA" becomes hard to read at z 2.0. The better compromise is *untested*: `{ x: -3.6, y: -2.3, z: 1.6, w: 1.55, h: 1.55 }`. It sits a bit further left, so it clears the corner and stays legible.

### C10. (Composition note, not fixed) The first 0.5 s is a wall of overlapping glass, and the hero arrives from the left
- In the reference the hero is centred and visible from frame 0. Ours shows no hero until about 0.5 s (`cy-fly-sheet` vs `ref-fly-sheet`), because of `CAMERA_V1[0].target = [-1.6, 0.2, 0]` and the roll. A large blurred "AI" tile also crosses the left side around 0.6–0.9 s. This is handed to the composition agent.

---

## COIN (coin-growth-arrows)

### K1. Columns of coins hang in mid-air, and the centre arrow is "skewered" through them (severe)
- **Where:** v1-1.0s (coins floating at y 320–350 above every stack) and v1-1.5s (425–495, 255 and 290: two coins floating around the centre arrow shaft; a coin floating at 190–280, 368). At 1080p see `coin-before-f45-1080p.png` (850–990, 515 and 580).
- **Why:** each coin falls from 1.4 units (8 coin thicknesses) over 0.22 s, with a coin every 0.058 s, so about 4 coins per stack are in the air at once. The arrows start at 1.15 s, but the centre stack (23 coins) only finishes at 2.04 s, so the arrow shaft rises through the falling coins. The reference shows no airborne coins at 1.0 s or 1.5 s, and its arrows sit on top of the growing stacks.
- **Fix** (tested; see `coin-after-f30-45-60-75.png`):
  - `src/config.ts` TIMING: `coinDrop: 0.22` → `0.14`.
  - `src/CoinWorld.ts`: `y = c.y + Math.max(0, fall) * 1.4 + bounce;` → `* COIN_DROP_HEIGHT` with `const COIN_DROP_HEIGHT = 0.45;` (about 2.5 coin thicknesses).

### K2. Arrows rise out of the middle of the coins; a small arrow tip pokes out between coins
- **Where:** v1-1.5s: the left arrow's tip at (255,385) peeks between the coins of the left stack. At 1080p `coin-before-f45-1080p.png` (510,780), and the right arrow is half-swallowed by its stack (1100–1185, 570–650).
- **Why:** `tipY = lerp(tip - 2.6*s, tip, p)` starts the arrowhead below the stack top. The arrow plane sits 0.26 units behind the stack centre (inside the coin radius 0.86), so the coins occlude the head.
- **Fix** (tested): each arrow rides on top of its own stack.
  - In `src/CoinWorld.ts` after `arrowGeom.translate`:
    ```ts
    const sortedStacks = [...STACKS].sort((a, b) => a.order - b.order);
    const nearestStack = (x: number, z: number) => { let best = 0; sortedStacks.forEach((st, i) => {
      const b = sortedStacks[best]; if (Math.hypot(st.x - x, st.z - z) < Math.hypot(b.x - x, b.z - z)) best = i; }); return best; };
    const stackTop = new Float32Array(sortedStacks.length);
    ```
  - Arrow objects: `return { cfg: a, mesh, mat, stack: nearestStack(a.x, a.z) };`
  - In the coin loop: `stackTop.fill(0);` before it, and `if (visible) stackTop[c.stack] = Math.max(stackTop[c.stack], y + COIN.thickness);` after the drop maths.
  - Arrow height: `const tipY = Math.max(lerp(a.cfg.tip - 2.6 * s, a.cfg.tip, p), stackTop[a.stack] + 0.12 + 0.82 * s);`
  - Result: the arrowheads are pushed up by the growing stacks and never overlap a coin. This matches the reference at 1.5 s, where the heads sit right on the stack tops.

### K3. The slab's bottom edge is visible (it reads like a thin glass sheet, not a block)
- **Where:** v1-9.9s and v2-9.9s, a dark diagonal from (0,375) to (135,540) with a lighter triangle below it. 1080p `coin-before-f297-1080p.png` (0,830)→(260,1080).
- **Why:** `SLAB.thickness 3.2`. As the camera orbits right, the bottom of the front face comes into frame, and the backdrop or floor colour shows under it. In the reference the block runs off the bottom of the frame.
- **Fix** (tested; see `coin-after-slab-f0-f297.png`):
  - `src/config.ts`: `thickness: 3.2` → `14`.
  - `src/CoinWorld.ts` slabSideMaterial: `uTh: { value: SLAB.thickness }` → `uTh: { value: 3.2 }`, so the face shading keeps the same falloff.

### K4. Version 2 palette (the user's complaint: "coin colour and green don't look good")
- The live config already changed V2 to **violet-magenta with silver coins**. With K1–K3 applied it renders cleanly (`coin-v2-violet-with-fixes-f297.png`). The coin diff leaves that palette alone.
- If gold coins are wanted, the emerald background was the clash. A tested alternative is **midnight navy + gold coins + amber arrows + gold edge line** (`coin-v2-midnight-gold-option.png`). The complete `PALETTE_V2` block is in `/home/user/Toma/review/mistakes/palette-midnight-gold.ts`. Its key values:
  - sky `#03050b` / `#0e1426` / `#1d2742`, glow `#2a3a66`
  - slab `#161d30` / sheen `#4a5878` / side `#1a2238`, edge `#ffc24a`
  - coin `#f0c35c`
  - arrows `#ffb83a` / `#e88a10` / `#ff9a1a`
- I also tried violet + gold. It was weaker: the amber arrows washed out to pale pink on violet (`co-v2-options.png`, right).

### K5. (Hand-off notes, not fixed here) Lighting and glow
- These belong to the glow and lighting agents:
  - Coins read blue-grey with dark stripes, where the reference is bright silver.
  - Arrowheads are flat, pale and hard-edged, where the reference has a bright top edge and a gradient body. The arrows are also additive, so a fading-in arrow shows as a faint lavender triangle (`co-fix-45`, right arrow).
  - Slab reflections are almost invisible (`reflectionStrength 0.18` at mip 3.5).
- Things I checked that are OK:
  - The slab's right end being visible at 0–1.5 s also happens in the reference.
  - Contact shadows, the coin jitter and the front single coins are fine.

---

## Tools left in the sandbox
- `cyber-alert-windows/dbg/specs.ts` (bundle with `npx esbuild dbg/specs.ts --bundle --platform=node --outfile=dbg/specs.cjs --external:remotion --external:postprocessing`). It mirrors the spec generation and reports:
  - `node dbg/specs.cjs overlap v1`: panel intersections
  - `near v1|v2`: camera clearance per frame
  - `screen v1 <frame>`: which panel is where on screen
  - `info v1 <idx>`
- Re-sync it from CyberWorld.ts if the field code changes again.
- Typecheck: both sandbox `src/` trees pass `tsc --noEmit`. The only errors are in the dbg script, which is not part of the build.
