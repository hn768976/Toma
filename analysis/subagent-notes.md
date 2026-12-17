## Sub-agent notes and what was fixed

Every reviewer was a fresh sub-agent that saw only image pairs, with the exact instructions from the brief.
Full reports from the four specialist agents are in `review/` (`mistakes-report.md`, `lighting-report.md`, `composition-report.md`, `v2-palette-report.md`).

### Look development (step 4A.5): light, atmosphere and texture only

| Round | Project | Main notes from the reviewer | What I changed |
|---|---|---|---|
| 1 | coin | The coins looked like matte blue plastic, not chrome. No contact shadows. Hard cyan lines on every edge. Pale arrows with a small halo. A bright horizon band. Aliased edges and sparkles. | Contrasty light strips in the reflection environment, contact shadows, softer and dimmer edges, more saturated arrows with a bigger halo, an off-centre back light instead of the band, and SMAA. |
| 2 | coin | The edges were still wire-frame-like. The coins were neutral grey and flat. No depth fade at the slab's far edge. Sharp reflections. Rim sparkles. No vignette. | One soft front-edge highlight, bluer chrome with a neutral surround, depth fog, mip-blurred reflections, the direct key turned off, and a vignette. |
| 1 | alerts | Background too bright and hazy. Glass greyish and milky. Pink alerts with wide halos. No big bloom in the opening. Dim code text. | A near-black navy background, more saturated glass, an opaque red stroke with an additive halo (premultiplied), hotter fly-by alerts, and emissive code. |
| 2 | alerts | The glass should be lighter and more cyan. The navy background should be lifted from black. Thinner rims. Bluer code text. | More transparent light-cyan glass, a navy background, thin cyan rims, blue code, and two fly-by alert windows. |
| 3 | both | Resolved by measurement (`lookdev/round3-metrics.txt`). The checker and the metrics pulled the glass in opposite directions, so it was settled between the two. | |

### Visual match (step 8B)

| Video | Round | Verdict | Main notes | What I changed |
|---|---|---|---|---|
| 03-V1 coin | 1 | not given | Coins twice as thick, like poker chips. Arrows too high and pale. Slab too small and its left end visible. Neon edge line. | Remodelled the coin with Sculta (bevelled, rounded edge so each coin separates), changed counts and layout, extended the slab, and softened the edge. |
| 03-V1 coin | 2 | not given | Chrome too shiny. Stack profile too even. Coins 20% too big. Arrows 25–40 px too high. Background too violet. Corner overshooting at the end. | Rougher chrome, an uneven front row, smaller coins, lower arrows, a steel-blue backdrop, and an eased orbit. |
| 03-V1 coin | 3 | moderately close | Camera slightly high. Background over-saturated. Blue-tinted coins. Pale arrows. | Lower camera, muted sky, neutral coins, and more saturated arrows. |
| (user) | — | "looks awful" | — | Four parallel specialist agents (below). |
| 03-V1 coin | final | moderately close | Neon edge line and corner line. Blue-tinted coins. Solid arrow shafts (the reference's shafts fade). Weak contact shadows. | Soft edge highlight with no corner line, a neutral silver environment, fading shafts, and stronger contact shadows (not re-reviewed: the review budget was used). |
| 04-V2 coin | 1 | concept yes, quality no | A stray far plane. Pastel arrows. Matte mint slab. Hot coin stripes. | Fog, edge rims, and V2 palette values. |
| 04-V2 coin | 2 | concept yes, quality no | Heavy edge glow. Pastel arrows. Hot gold highlights. | V2 palette retuned. The user then rejected gold on green, so the palette agent tested three directions and violet/magenta with silver coins was picked. |
| 04-V2 coin | final | **palette change visible: yes; same concept and quality: yes; V1/V2 distinct at a glance: yes** | Remaining notes: the coins are slightly duller and the arrows more opaque than V1. | — |
| 01-V1 alerts | 1 | moderately close | Code text lost to blur. Too many windows. Grey glass. Pink red. No opening bloom. Hero 8% small. No underline bars. Weak icons. | Code moved to the focus plane, the clutter removed, the glass recoloured, the opening bloom added, the camera moved closer, underline bars added, and the icons redrawn. |
| (user) | — | "looks awful" | — | Four parallel specialist agents (below). |
| 01-V1 alerts | 2 (final) | moderately close | Red-dot clusters. The near layer sparse. No big bloom. Sparse code. Opaque glass. Depth of field too weak. Tiles too bright. Pink halo. | Removed the small triangles from field windows, enlarged the near windows, made the fly-by hotter, added more code columns, used more translucent glass and stronger depth of field, dimmed the tiles, darkened the background, and tightened the halo. |
| 02-V2 alerts | 1 | **camera change visible: yes; concept: yes; quality: no**; V1/V2 distinct at a glance: yes | Opening darker and emptier than the reference; small alerts read as blobs at the oblique angle; background gaps too dark (measured (8,28,54) against (24,57,97)); code too sharp at the top. | Background lifted to the reference navy (both versions; p5 went from −46% to +5%), vignette softened, side field denser for the arc. Not re-reviewed: the review budget was used. |
| 01-V1 alerts | 3 | moderately close | Depth of field still weak. Code turned to blobs. Sticker-like triangles in the opening. Code on top of the main triangle. DATA tile garbled. Glowing rims. | The code sheets now write depth (they had been read as infinitely far). The halo no longer fills the triangle interior. Code was moved off the hero. DATA and the top code were brought nearer focus. Rims dimmed and the address bar given more contrast (not re-reviewed: the review budget was used). |

### Specialist agents (after the user's "looks awful")

- **Mistakes:** 15 concrete bugs, all fixed.
  - Coins: floating coin columns from a 1.4-unit drop, arrows rising through the stacks, the slab's bottom edge visible.
  - Alerts: code text blurred into blocks because the sheets wrote no depth and the depth of field used spherical distance; pink-not-red triangles; a stepped bar under the main triangle; small triangles stuck as dead grey outlines; a stray pink blob from a far alert panel; 17 panel pairs cutting through each other; the V2 camera flying through a window; the DATA tile overlapping the hero.
- **Glow and lighting:** the root cause was ACES tone mapping.
  - It washed cyan and red to pastel and crushed the darks, and the alerts had been dimmed below the bloom threshold to compensate.
  - Coins now use Khronos Neutral tone mapping. The alerts use a new hue-preserving tone curve, so a 5× red stays red and blooms.
  - Also: arrows rebuilt (solid body, gradient head, neon rim), cool silver reflections, azure glass with blooming rims, a steel-navy background and azure code.
- **Composition:**
  - The coin reference is a long-lens shot (fov 24 at about 27 units) with one continuous, slightly slowing orbit, not a crane, and all stacks grow together. The camera, stacks, arrows and slab were refitted to 7 reference frames (3.8 px error).
  - The alerts reference is a straight dolly. The camera was rebuilt as a monotone-cubic dolly with 11 keys, the hero triangles raised by 0.2, the tiles re-measured, and the field rebuilt in near, wall, ring, far and side layers.
  - Final framing matches to within about 5–10 px.
- **V2 palette:** three tested directions (black + gold, violet + magenta, teal + copper; `coin-growth-arrows/lookdev/v2-palette-options.png`). Violet + magenta with silver coins was chosen because coins, arrows and background are three separate hues.
- **Merge note:** a three-way merge briefly restored the old green V2 palette (the composition sandbox predated it). This was caught in review and fixed before the final renders.
