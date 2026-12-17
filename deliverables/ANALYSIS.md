# Step 2: Reference analysis

Look numbers for 5 frames of each reference are in `ref-<short-name>.json` (from `scripts/measure-look.py`).
Colours are sampled from reference frames (7×7 px average).
Both references carry a silent AAC track (−91 dB), so the outputs have **no audio**.
The stock-agency watermark is ignored.

---

## A: `cyber-alert-windows` (`refs/1000117056.mp4`)

| | |
|---|---|
| Duration | **12.000 s**, 30/1 fps, 360 frames → **360 frames** at 30 fps (difference 0) |
| 2D or 3D | **3D.** The camera flies forward through a volume of panels at many depths. Parallax, perspective foreshortening on the turning panels and depth-of-field blur that changes with distance all need a real 3D camera. |
| Loops? | **No.** It starts mid-flight and ends on a slow push-in. |
| Mode | **Background clip.** Deep navy, never pure black (p1 luminance 0.07–0.14, 0% of pixels below 5%). |

**What it shows.** A field of translucent, frosted cyan glass windows. Each has a grey title bar with red, amber and green dots, two round nav buttons and a grey address bar. Some hold red warning triangles, some hold small icon tiles (folder, document, `AI`, `DATA`), and some hold columns of tiny blue-white code text. One large hero window holds a big red warning triangle with six small triangles around it.

**Colours (sampled):** background `#132746` to `#15355E`; hero panel body `#4274A9` (glass over navy); near-blurred panels `#67CAF9` / `#77BCE1`; icon tile `#A7E8FD`; title and address bars `#9395A3` / `#91929E`; red warning core `#FD4C4F` / `#FE4E54`; window dots `#D92D4D` `#F2AF40` `#32D692`; code text `#295987` to light blue.

**Timing beats**
- 0.0–1.8 s: fast forward push through the window field. The camera also yaws and banks slightly, so near panels swing past at an angle. Big out-of-focus red alert blobs streak past.
- 1.5–2.2 s: eased settle onto the hero window (mostly settled at 2.0 s).
- 2.2–12 s: slow push-in and drift with gentle parallax. The hero triangle pulses (glow peaks around 3.5 s and 7 s), and the small triangles flicker in and out.

**Light, atmosphere and texture**
- The panels are self-lit (screen-like); there is no directional key light. Edges are brighter (a thin bright rim on every panel).
- Glow: the red triangles have a tight hot core (r50 ≈ 1.2–1.3% of frame width) and a soft red halo (r10 ≈ 8–10%). During the fly-through, defocused alerts become big soft red discs (r10 ≈ 18%).
- Haze: none as fog. Depth is carried by **depth of field**: near panels are very soft, the hero plane is sharp, far panels are soft. Contrast in the near band is 0.30–0.33 and in the far band 0.61–0.65.
- Grade: everything is blue-cyan (hue: shadows ≈ 211°, mids ≈ 205°, highs ≈ 199°), with mean saturation 0.63–0.66. Red is the only warm colour.
- Texture: smooth glass with a very slight frost. Grain is effectively none (σ ≈ 0.0009, i.e. compression noise). Fine detail is limited to the code text.
- Vignette: corner/centre 1.3–1.4. The corners are *brighter* because large near panels fill them, so this is not a lens vignette.

**Technology:** three.js (WebGL 2, imperative inside a Remotion component) plus pmndrs `postprocessing`: half-float HDR, `DepthOfFieldEffect` (bokeh), mipmap `BloomEffect`, a hue-preserving tone curve (planned as AgX; ACES and AgX both washed the red alerts to pink, see QC report), and a final dither and grain pass. Panel faces (title bars, icons, triangles, code text) are drawn once to `CanvasTexture`s with a bundled mono font, loaded behind `delayRender`. The alert triangles are separate emissive meshes at 5–8× so bloom catches only them.

**Version 2: camera movement.** The forward push becomes a **lateral arc**: the camera sweeps in from the right side of the field, tracking sideways and yawing around the hero window, then settles on the same front view. Why: the design is about the three depth layers, and a sideways move shows their parallax far more strongly than a straight push. It's readable at a glance (you see the panels edge-on sliding past, not rushing at you), while the palette, panels, alerts and end framing stay identical.

---

## B: `coin-growth-arrows` (`refs/1000117055.mp4`)

| | |
|---|---|
| Duration | **10.000 s**, 30/1 fps, 300 frames → **300 frames** at 30 fps (difference 0) |
| 2D or 3D | **3D.** Real geometry (metal coin stacks with reflections) on a glossy slab, seen from a moving camera that cranes up and orbits. |
| Loops? | **No.** It starts with flat coins and ends on a hold. |
| Mode | **Background clip.** A deep blue gradient (`#0A2A6A`–`#004799` at the horizon) going to black at the top. |

**What it shows.** A large glossy blue slab whose front corner faces the camera, with a thin bright cyan line along its edges. On it, 13 flat coins lie in two rows. They grow into ~13 stacks: the centre-back stack is tallest (~17 coins) and the heights fall off to the sides and front. Six glowing cyan-blue arrows rise above the stacks; the centre one is highest and one sits in front of the centre stack.

**Colours (sampled):** sky top `#00010D` → `#000F2E` → horizon `#004799` / `#01408F`; slab top highlight `#6AC8F7`, slab front `#1557AE`, edge line `#216FC8` (and brighter); arrow head core `#51CAFD`, arrow shaft `#1C83E8`; coins (silver tinted by the blue environment) `#6384AB` top, `#4D6990` side, `#3A578C` dark.

**Timing beats (measured from 4 fps contact sheets)**
- 0.0–0.6 s: flat rows of coins; the camera sits low, almost grazing the slab.
- 0.6–2.0 s: the stacks grow coin by coin (the centre first and tallest); the camera cranes up and pulls back.
- 1.2–2.0 s: the arrows rise from behind the stacks and reach their final heights.
- 2.0–10 s: hold. The camera keeps a slow orbit to the right (the slab corner moves from right of centre to left of centre) and rises slightly; the arrows pulse gently.

> **Note on the add-on brief:** it gives 0–1.5 s flat, 1.5–4 s growth and arrows from 2.5 s, with a fixed camera. The reference itself grows faster (0.6–2.0 s) and has a clear crane plus orbit. Version 1 follows the **reference** (the rule for V1 is "as close as possible"). Every beat is a value in `src/config.ts` (`TIMING`), so the add-on timing is a one-line change.

**Light, atmosphere and texture**
- Light: a cool blue environment. There's a bright soft light from behind and above (the horizon glow) and a soft fill from the front, so the coins are silver with blue reflections. The slab top shows a broad specular sheen near the front corner; the edge line glows cyan.
- Glow: arrows have a bright core (r50 ≈ 1.7–2.0% of width) and a soft halo (r10 2.5–9%, depending on overlap). There is no blooming anywhere else.
- Haze: the far edge of the slab fades into the horizon glow (far band contrast 0.02–0.11), giving a soft depth fade with no visible particles.
- Grade: strongly blue, saturation 0.78–0.91 (rising as the frame fills with slab). Hue: shadows ≈ 220–229°, mids ≈ 216°, highs ≈ 212°. The black level sits at true black at the top of frame early on (p1 = 0).
- Texture: clean CG. Slight shallow depth of field (the far coins are a touch soft); grain is effectively none (σ ≤ 0.001).
- Vignette: a strong top darkening (the sky gradient), corner/centre 0.29–0.49 once the stacks fill the centre.

**Technology:** three.js (WebGL 2, imperative) plus pmndrs `postprocessing`. The coin is built with **Sculta** as a solid model and drawn with `InstancedMesh`; arrows are flat extruded shapes with HDR emissive 4–6×, plus a soft additive halo. The slab is a glossy physical material with a planar reflection (a mirrored render of the scene, blurred and mixed into the slab colour). A gradient sky shader provides background and environment. There's also mipmap bloom, Khronos Neutral tone mapping (AgX/ACES greyed or washed the blues) and a dither pass.

**Version 2: colour palette.** The blue becomes **deep violet with hot-magenta glowing arrows and a magenta front-edge light**, and the coins stay silver chrome. Why: the reference is a fixed product-shot layout whose identity is its single-hue cool blue grade. A palette swap changes the read at a glance while every shape, beat and camera move stays the same; a different camera angle would hide the hero layout, and a different move would fight the stacking timing. (A first emerald-and-gold V2 was rejected by the user. Violet + magenta was then chosen from three tested directions, `coin-growth-arrows/lookdev/v2-palette-options.png`, because it is the only one where coins, arrows and background are three clearly separate hues.)
