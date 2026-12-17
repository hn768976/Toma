# Glow and lighting report (coin-growth-arrows, cyber-alert-windows)

Owner: glow and lighting specialist. I did not edit any project file. All tests ran in a sandbox
(`/tmp/claude-0/s/455732916404/scratchpad/sbx-light/m/<project>`) that was **re-synced to the
project sources as they stood at 17:49** (after the mistakes and composition agents' edits) and then
had the changes below applied. Renders are 960x540 (`--scale=0.25`, `--gl=angle`).

Ready-to-apply patches against the current sources (they dry-run cleanly with `patch -p1` from the
project folder):

- `/home/user/Toma/review/lighting/coin-lighting.diff`
- `/home/user/Toma/review/lighting/cyber-lighting.diff`

If the files change again before merging, apply the changes by hand from the lists below. Every
change is given as file, then old value → new value.

Images (reference | current v1 from the review pack | with these changes):
`/home/user/Toma/review/lighting/coin-{0.3,2.5,5.0,9.9}s.png`,
`/home/user/Toma/review/lighting/cyber-{0.2,0.6,1.0,1.6,2.5,6.0,11.9}s.png`, and
`/home/user/Toma/review/lighting/coin-arrow-zoom-ref-vs-new.png` (arrow close-up, ref left).

---

## Root cause shared by both projects

Both chains end in **ACES filmic**, and that caused most of the "awful" look:

- ACES pulls every bright, saturated colour toward white and shifts it in hue. Cyan-blue arrows came
  out milky pale blue (saturation 0.58 against the reference's 0.73). The `#FF3A5A` alerts came out
  salmon-pink (255,113,139 against the reference's 255,71,62). The cyan glass drifted toward teal
  (hue 194–196° against 199–205°).
- To stop the wash-out, earlier passes had lowered the emissive multipliers (alerts 1.6×, arrows
  1.7×). Red has a luminance of only about 0.25 per unit, so at 1.6× the alerts never crossed the
  bloom threshold (0.75 luminance) and got **no glow at all**.
- ACES's steep toe crushed the darks to pure saturated navy. In cyber, `lum_p1`/`lum_p5` were −65% to
  −86% against the reference in every frame.

Fix: **coin → Khronos PBR Neutral** (built into postprocessing as `ToneMappingMode.NEUTRAL`). It is
close to linear below about 0.8, so the blues stay saturated. **Cyber → a small hue-preserving tone
curve** (new file, 40 lines). It compresses the brightest channel and scales the colour with it, so a
5× red stays red on screen while its HDR energy still drives the bloom, which runs before tone
mapping. I tried AgX and rejected it: in a test on coin frame 150 it greyed the blues further (coin
saturation 0.31, slab 0.72 against 0.96).

---

## 1. coin-growth-arrows

### Changes, in priority order

**C1. Tone mapping and exposure** (`src/look.ts`)
- `exposure: 1.2` → `1.0`
- `toneMapping: "ACES_FILMIC"` → `"NEUTRAL"` (comment: "Khronos PBR Neutral: keeps the blues saturated")

Why: it fixes the milky arrows and the purple-grey coins at the source. Neutral is close to linear in
the darks, so the sky has to be darker (C4).

**C2. Arrows: neon look, solid body, correct colours** (`src/CoinWorld.ts` arrowMaterial, `src/look.ts`, `src/config.ts`)

The reference arrow is a solid azure shape: a light cyan head grading to saturated blue, a thin hot
cyan-white rim along the silhouette, and a soft round halo. The shaft stays solid down to the coins.
Ours had a flat, pale, translucent head with a blurred edge. Because it was additive, the front
centre arrow went see-through and milky over the coins.
- Blending: `AdditiveBlending` → premultiplied over (`CustomBlending`, `blendSrc: OneFactor`,
  `blendDst: OneMinusSrcAlphaFactor`). Output alpha = `fill * uAlpha * edge * 0.92`, so the body
  covers the coins and the halo (alpha 0) still adds light. Remove the now-unused `AdditiveBlending`
  import (otherwise tsc TS6133).
- New shader body. The full code is in the diff; the key lines are:
  ```glsl
  float fade = mix(0.25, 1.0, smoothstep(-0.82 - shaftLen, -1.55, vP.y)); // shaft stays solid
  float headGrad = smoothstep(-0.82, -0.05, vP.y);
  vec3 headCol = mix(uShaft * 1.15, uCore, headGrad);                    // light tip → azure base
  vec3 body = mix(uShaft * fade, headCol, isHead);
  float rim = exp(-max(-d, 0.0) / 0.028) * fill;                          // thin neon rim (blooms)
  vec3 c = body * fill + uCore * uRimHDR * rim * mix(fade * 0.45, 1.0, isHead);
  float halo = exp(-max(d, 0.0) / (uHaloWidth * 0.3)) * (1.0 - fill);
  c += uHalo * halo * uHaloStrength * mix(fade, 1.0, isHead);
  ```
  New uniform `uRimHDR: { value: LOOK.arrowRimHDR }`. AA: `fwidth(d) * 1.2` → `* 1.0`.
- `look.ts`: `arrowCoreHDR 1.7` → `1.0`, `arrowShaftHDR 1.2` → `1.0`, `arrowHaloStrength 0.14` → `0.3`,
  `arrowHaloWidth 0.9` → `0.6`, **new** `arrowRimHDR: 2.5`. The body sits near 1.0 and stays coloured;
  the rim at 2.5× feeds the bloom. Together they give the brief's "bright core + soft round halo".
- `config.ts PALETTE_V1`: `arrowCore #1f94ff` → `#6ad4ff`, `arrowShaft #0b5fe0` → `#1f8ef5`,
  `arrowHalo #1460f0` → `#1f7fff`. The brief's `#4AC8FF` sits between core and shaft. The reference
  head measures hue 200°, the shaft 207°.

| arrow region at 5.0 s | reference | before | after |
|---|---|---|---|
| head mean RGB / sat | (67,172,226) / 0.73 | (101,172,224) / 0.58 | **(69,164,233) / 0.72** |
| shaft mean RGB / sat | (36,150,242) / 0.85 | (39,122,225) / 0.83 | **(46,148,243) / 0.81** |

**C3. Silver coins: neutral-cool chrome instead of lavender** (`src/config.ts PALETTE_V1`, `src/look.ts`)

The reference coins are bright, cool silver (hue 213°, value 0.74 median, 0.96 at p90). Ours were
darker and violet-grey (hue 218°, 0.60 / 0.81). The violet came from the grey-mauve reflection
environment (`envSkyMid #5c6678`).
- `envSkyMid #5c6678` → `#4f74a6`, `envSkyHorizon #9aa6ba` → `#9cc0e6`, `envSkyTop #141c2c` → `#121c2e`
- `envKey #e6eef8` → `#eef5ff`, `envFill #8fb4e8` → `#9cc8f4`, `envTop #dfe9f6` → `#e4eefa`
- `look.ts envIntensity 1.0` → `1.7`

| coin region at 5.0 s | reference | before | after |
|---|---|---|---|
| centre stack mean / hue / v50 / v90 | (112,148,191) / 213° / 0.74 / 0.96 | (99,121,160) / 218° / 0.60 / 0.81 | **(93,130,184) / 216° / 0.71 / 0.93** |
| front coins | (90,122,171) / 216° / 0.65 / 0.87 | (103,123,157) / 218° / 0.60 / 0.76 | **(98,135,185) / 214° / 0.73 / 0.88** |

**C4. Backdrop: black top, deep-blue horizon** (`src/config.ts PALETTE_V1`)

The reference top of frame is true black at 0.3 s (0,0,0 at y=20; 0,0,3 at y=100). Ours was
(0,12,28) and lifted further under Neutral.
- `skyTop #020e1c` → `#000106`, `skyMid #0d2c62` → `#0a2558`, `skyHorizon #174a8c` → `#154484`

**C5. Glowing front edge: thin and hot, not a wide pastel strip** (`src/CoinWorld.ts`, `src/look.ts`, `src/config.ts`)

The reference edge is a 1–2 px cyan-white line (peak 144,247,255) with bloom. Ours was a 6 px matte
band (peak 118,191,226).
- `CoinWorld.ts`: `const ew = 0.13` → `0.06`
- `look.ts`: `edgeLineHDR 1.5` → `4.0`
- `config.ts`: `edgeLine #4fb6ff` → `#62d2ff`
- `CoinWorld.ts` dim edges: `LOOK.edgeLineHDR * 0.45` → `* 0.3`. This keeps the right and corner
  edges dimmer, as in the reference.
- Result: edge peak (143,215,252) against the reference's (144,247,255).

**C6. Slab: glossier front face, less fog on the near slab** (`src/CoinWorld.ts` slabSideMaterial, `src/look.ts`, `src/config.ts`)

The reference front face is bright under the lit edge (32,123,214). Ours was (2,72,141), because the
fog was already about 50% strong at the near corner.
- `look.ts fogDensity 0.046` → `0.032`. At the near corner (d≈18) fog drops from about 50% to about
  25%; the far edge (d≈60) is still fully fogged.
- slabSide shader: `uSide * mix(1.15, 0.35, pow(y, 0.7))` → `uSide * mix(1.35, 0.5, pow(y, 0.6))`,
  and `uEdge * 0.25 * exp(-y * 10.0)` → `uEdge * 0.35 * exp(-y * 7.0)`. This gives a bright band just
  under the edge.
- `config.ts slabTop #123f8c` → `#16469a`

**C7. Bloom** (`src/look.ts`)
- `bloom: { intensity 0.45 → 0.7, threshold 0.7 → 0.8, radius 0.66 → 0.7 }`. The threshold goes up so
  the coins don't bloom, only the arrow rims and edge line. Intensity goes up for the softer halo.

### coin measurements (compare.py, review-pack v1 "before" vs merged sandbox "after")

Each cell: ref value / before diff → **after diff**.

| metric | 0.3s | 2.5s | 5.0s | 9.9s |
|---|---|---|---|---|
| lum_p50 | 0.0933 / +12.4% → **+26.5%** | 0.1526 / -14.7% → **-4.5%** | 0.1779 / -3.1% → **-1.5%** | 0.209 / -5.7% → **-6.8%** |
| lum_p95 | 0.3993 / +11.0% → **+7.6%** | 0.5913 / -4.0% → **-2.8%** | 0.5823 / -0.6% → **+0.7%** | 0.548 / +4.5% → **+6.5%** |
| lum_p99 | 0.6482 / +12.6% → **+12.3%** | 0.7716 / -1.7% → **-5.0%** | 0.7673 / -0.5% → **-4.6%** | 0.7367 / +3.4% → **-1.7%** |
| pct_below_5 | 37.66 / +8.0% → **-1.1%** | 27.06 / +38.4% → **+25.2%** | 18.88 / +37.0% → **+21.6%** | 7.603 / +46.5% → **+11.6%** |
| mean_sat | 0.7753 / +24.6% → **+24.7%** | 0.828 / +10.0% → **+11.5%** | 0.8989 / +0.4% → **+2.0%** | 0.915 / -1.6% → **+0.1%** |
| hue_shadows | 228.7 / -1.4° → **-1.3°** | 225.9 / +1.3° → **-0.4°** | 222.8 / +3.6° → **+0.5°** | 219 / +5.2° → **-0.0°** |
| hue_mids | 218.3 / +3.8° → **-2.2°** | 217.1 / +4.2° → **-2.7°** | 216.1 / +3.0° → **-2.6°** | 215.8 / +1.2° → **-3.3°** |
| hue_highs | 215.2 / -1.0° → **-4.8°** | 212.8 / +0.8° → **-2.9°** | 212.5 / +0.6° → **-2.5°** | 211.6 / +0.0° → **-1.6°** |

All hues are now within ±5°. These whole-frame numbers barely moved because the old look already had
the right average; the gains are local (the region tables above). What is left:
- At 0.3 s, lum_p50 +26% and sat +25%: the reference's top 15% is pure black (saturation 0) and the
  horizon sits lower. That is mostly framing (composition).
- At 2.5/5.0 s, `pct_below_5` is +22–25% because our upper sky is a little darker than the
  reference's. To close it, lift `skyMid` to about `#0c2a60`; I left it as is to keep the start black.
- The `glow_*` numbers in compare.py measure the brightest point, which here is a coin highlight, not
  an arrow, so I did not use them for the coin.

### Version 2 (coin)

Version 2 shares all of C1–C7 through look.ts and the shaders; only the palette differs. In the
current sources another agent has already replaced emerald/gold with **violet-magenta (silver coins
kept)**. I rendered it with the new lighting and it holds up: magenta neon arrows with white-hot
rims, a violet slab, and silver coins with no colour clash
(`/home/user/Toma/review/lighting/coin-v2-violet-newlighting-{5.0,9.9}s.png`).

I also tested an alternative, **navy and gold**, in case the user wants gold coins back without the
clash. The background and slab stay near V1's navy, so the one change is gold coins with amber neon
arrows and a gold edge line (`/home/user/Toma/review/lighting/coin-v2-option-navygold-{5.0,9.9}s.png`).
Palette:
`skyTop #000104, skyMid #081a40, skyHorizon #112f62, horizonGlow #143a7a, slabTop #0f2c66, slabTopSheen #2c5aa8, slabSide #123672, edgeLine #ffcf73, coin #f0d28c, coinRoughness 0.24, envKey #fff3dc, envFill #e9d2a4, envTop #fff5e4, envSkyTop #1a150c, envSkyMid #5e4c2e, envSkyHorizon #bfa070, arrowCore #ffe7a0, arrowShaft #ffae2e, arrowHalo #c87a14`.
Gold looked wrong before because orange-gold sat on yellow-green, which is two warm hues fighting.
Gold on navy is a complementary pair. Either palette works with the new lighting.

---

## 2. cyber-alert-windows

### Changes, in priority order

**Y1. Hue-preserving tone curve replaces ACES** (new `src/engine/HuePreservingToneEffect.ts`, `src/CyberWorld.ts`, `src/look.ts`)

```glsl
vec3 c = max(inputColor.rgb * uExposure, 0.0);
float m = max(max(c.r, c.g), c.b);
float t = m <= k ? m : k + (1.0 - k) * (1.0 - exp(-(m - k) / (1.0 - k)));   // shoulder on max channel
vec3 h = c * (t / max(m, 1e-6));                                            // hue + saturation kept
float w = uWhite * smoothstep(uWhiteStart, uWhiteEnd, m);                   // late roll-off to white
outputColor = vec4(mix(h, vec3(t), w), inputColor.a);
```
- `CyberWorld.ts`: `const tone = LOOK.toneMapping === "HUE_PRESERVING" ? new HuePreservingToneEffect({ exposure: LOOK.exposure, ...LOOK.tone }) : new ToneMappingEffect(...)`.
  It stays in the same EffectPass slot: bloom → vignette → tone → grain.
- `look.ts`: `toneMapping: "ACES_FILMIC"` → `"HUE_PRESERVING"`, **new**
  `tone: { knee: 0.6, white: 0.7, whiteStart: 4.0, whiteEnd: 20.0 }`, `exposure 0.88` → `1.08`.

The roll-off only starts above 4× and is full at 20×. In-focus alerts (5×) therefore stay red, while
the defocused fly-by alerts (25×) burn toward pink-white, as the reference's do at 0.2–0.6 s
(254,224,254 centre, 250,154,208 edge).

**Y2. Red alerts: real HDR, red on screen, round glow** (`src/look.ts`, `src/config.ts`, `src/CyberWorld.ts`)
- `alertHDR 1.6` → `5.0` (the brief asks for 5–8×). Red luminance 0.25 × 5 = 1.25, which now crosses
  the bloom threshold, so the alerts finally glow.
- `alertHalo 0.12` → `0.22`, `alertHaloWidth 0.16` → `0.22`. This widens the baked halo. It stays a
  round falloff from the stroke and fades to zero before the quad edge, so there is never a square
  patch.
- `fieldAlertBoost 2.4` → `1.5`, `flybyAlertBoost 6.0` → `5.0`. The base value is now 3× higher, and
  the fly-bys still blow out.
- `config.ts`: `alertCore "#ff1430"` → `"#ff3a44"`. The other agent's `#ff1430` compensated for ACES
  lifting green and blue. Under the hue-preserving curve it would show as a deep blood red (254,35,63).
  `#ff3a44` is the brief's `#FF3A5A` nudged slightly warmer to match the reference strokes.
- Alert outline half-width `0.032` → `0.026` (in the shader: `abs(tri + 0.04) - 0.026`). The reference
  stroke is thinner and the glow carries the weight. This is optional; skip it if composition owns
  the triangle shape.

| alert stroke (40 reddest px, main triangle, 6.0 s) | reference | before | after |
|---|---|---|---|
| mean RGB | (255,71,62) | (255,113,139) pink | **(254,69,82)** |

**Y3. Glass: azure, not teal; brighter icon tiles; bright rims that actually bloom** (`src/config.ts`, `src/look.ts`, `src/CyberWorld.ts`, `src/panelTextures.ts`)
- `glass [48,168,222]` → `[22,140,202]`, `glassLight [98,206,246]` → `[64,196,246]`. The reference
  hero glass measures hue 205°, the tiles 199°.
- `glassAlpha 0.5` → `0.55`, `glassGain 1.15` → `1.0`.
- Icon tiles are denser and brighter in the reference (89,200,250; ours were 90,171,196):
  `panelTextures.ts glassBody(g, W, H, r * 2.4, 1.05)` → `(…, 1.6)`, plus **new** `LOOK.tileGain: 1.2`
  applied in CyberWorld (`isTile ? LOOK.glassGain * LOOK.tileGain : LOOK.glassGain`).
- `titleBar [176,184,200]` → `[160,168,186]` (reference 146,152,166).
- **Latent bug: `LOOK.rimHDR` was never used anywhere.** I added an `onBeforeCompile` hook on the
  non-sheet panel materials. It pushes only the bright *cyan* texels (the rims) above 1.0 so the bloom
  gives the soft bright edges; white icons and grey title bars stay flat:
  ```glsl
  float hotL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float hot = smoothstep(0.55, 0.8, hotL) * (1.0 - smoothstep(0.45, 0.75, diffuseColor.r));
  diffuseColor.rgb *= 1.0 + (uHot - 1.0) * hot;   // uHot = LOOK.rimHDR = 1.8
  ```
  An earlier version also boosted white texels, which made the doc icon a glowing white blob. The
  colour mask above fixes that.

| glass at 6.0 s | reference | before | after |
|---|---|---|---|
| folder tile | (89,200,250) hue 199° v 0.98 | (90,171,196) 194° v 0.76 | **(73,186,236) 198° v 0.93** |
| hero glass | (69,136,184) 205° v 0.73 | (73,163,192) 195° v 0.75 | **(63,149,195) 201° v 0.77** |

**Y4. Background and code text: lifted steel navy and glowing azure code** (`src/config.ts`, `src/look.ts`)

The reference darkest pixels are (15,32,60) and the code glyphs are bright azure (77,173,237). Ours
were (0,6,33), saturation 1.0, crushed, and the code was grey-lavender.
- `bgTop #08183a` → `#08203d`, `bgBottom #0e2c58` → `#0c355b`, `bgDeep #050f24` → `#061a31`,
  `bgGlow 0.12` → `0.25`
- `code [190,230,255]` → `[110,200,255]`, `codeFar [150,205,250]` → `[70,170,255]`,
  `codeGain` (now `1.5` in the project) → `3.2`. Under the hue-preserving curve the code stays azure
  instead of washing to lavender-white.

**Y5. Bloom** (`src/look.ts`): `bloom: { intensity 1.1 → 1.0, threshold 0.75 → 0.8, radius 0.72 → 0.75 }`.
I tried a wider radius (0.85 at 1.3): the red alert bloom spread over the navy and turned the
background purple (shadow hue +12°). The baked halo (Y2) carries the round alert glow instead.

### cyber measurements (compare.py, review-pack v1 "before" vs merged sandbox "after")

Each cell: ref value / before diff → **after diff**.

| metric | 0.2s | 0.6s | 1.0s | 1.6s | 2.5s | 6.0s | 11.9s |
|---|---|---|---|---|---|---|---|
| lum_p1 | 0.0351 / -23.9% → **+387.7%** | 0.0662 / -65.1% → **+87.8%** | 0.0887 / -86.0% → **+20.0%** | 0.098 / -81.0% → **+35.7%** | 0.1134 / -82.4% → **+18.8%** | 0.1254 / -81.1% → **+5.6%** | 0.1302 / -81.8% → **+1.5%** |
| lum_p5 | 0.0598 / +18.4% → **+230.8%** | 0.0996 / -72.3% → **+40.1%** | 0.1114 / -82.3% → **+11.8%** | 0.1167 / -76.3% → **+25.7%** | 0.1515 / -81.8% → **-2.4%** | 0.1736 / -83.8% → **-14.9%** | 0.1774 / -82.2% → **-15.4%** |
| lum_p50 | 0.4719 / +34.4% → **+11.2%** | 0.5155 / -5.6% → **-40.6%** | 0.4518 / -12.4% → **-15.4%** | 0.4618 / +7.1% → **-2.1%** | 0.4668 / +8.5% → **-0.6%** | 0.4805 / +7.1% → **-1.7%** | 0.4789 / +9.9% → **+2.4%** |
| lum_p95 | 0.6974 / +8.7% → **-0.1%** | 0.7653 / -5.5% → **-14.1%** | 0.72 / -0.9% → **-9.7%** | 0.6659 / +9.4% → **-1.9%** | 0.7166 / +2.5% → **-8.2%** | 0.7544 / -1.9% → **-12.3%** | 0.753 / -0.9% → **-11.6%** |
| lum_p99 | 0.805 / -0.4% → **+0.7%** | 0.8861 / -9.4% → **-10.0%** | 0.8338 / -4.4% → **-4.1%** | 0.7499 / +12.1% → **+13.9%** | 0.8451 / +0.9% → **+3.5%** | 0.8849 / -3.4% → **-1.2%** | 0.8731 / -1.8% → **+2.7%** |
| mean_sat | 0.6651 / -18.8% → **-16.2%** | 0.5647 / +25.2% → **+21.9%** | 0.6378 / +20.5% → **+13.8%** | 0.6721 / +3.3% → **-0.8%** | 0.6558 / +3.0% → **-1.3%** | 0.6312 / +5.4% → **+1.1%** | 0.6303 / +3.2% → **-2.4%** |
| hue_shadows | 215.2 / -9.2° → **-2.1°** | 215 / +10.4° → **-2.5°** | 224.7 / +2.8° → **-12.3°** | 211.7 / +10.1° → **+3.2°** | 210.9 / +9.1° → **+4.1°** | 211.3 / +7.3° → **+3.5°** | 211.1 / +5.0° → **+3.6°** |
| hue_mids | 202.5 / -6.8° → **+6.6°** | 202.5 / -1.5° → **+5.2°** | 207.6 / -1.8° → **-1.2°** | 204.7 / -8.6° → **-1.7°** | 204.6 / -8.8° → **-1.2°** | 204.3 / -8.5° → **-0.5°** | 204.6 / -8.6° → **+0.2°** |
| hue_highs | 203.9 / -2.1° → **+14.9°** | 211.9 / -15.2° → **-8.0°** | 203.2 / -7.2° → **-1.9°** | 198.7 / -1.9° → **+4.7°** | 198.1 / -1.1° → **+5.8°** | 199.1 / -1.6° → **+5.1°** | 198.5 / -1.5° → **+6.5°** |
| glow_r25_pct_w | 3.675 / +115.1% → **+154.5%** | 11.25 / -84.2% → **-67.3%** | 2.895 / +61.6% → **+34.6%** | 4.12 / +21.6% → **+37.8%** | 5.902 / -24.5% → **+7.5%** | 7.238 / -33.8% → **+1.5%** | 3.786 / -26.5% → **+100.0%** |

**From 1.6 s to the end** (85% of the clip), all hues are within ±7° (they were up to −8.8°),
saturation is within ±3%, p50 is within ±3%, and the darks went from −80% to about ±15–35%.

What is left:
- p95 is about −10% at 6–12 s. The reference's top tones are bright azure glass panels near the
  camera; ours are the hero glass. You could close it with `exposure 1.08` → `1.15`, at the cost of
  about +5% on p50.
- `hue_highs` is +5–7° for the same reason.
- At 0.2–1.0 s the dark-end and p50 differences are framing: the reference has black gaps between
  the windows and our field fills them. After the 17:49 composition edits our 0.6 s frame also lost
  its fly-by bloom (p50 −40%, glow −67%). That is for composition to check, not lighting.

---

## 3. Notes for the other agents (outside my lane, but they affect the look)

1. **Cyber DOF on the code sheets.** The `depthWrite: true` + `alphaTest 0.25` fix now in the project
   works: the code reads as text. With the old setting the glyphs became grey bokeh discs. For the
   reference's sharper, brighter code at the sides, `dof.focusRange 3.4` → about `4.5` is worth a try.
   At 6.0 the detail measure rose +200% (too sharp) at focusRange 6, so stay below that.
2. **Cyber `LOOK.rimHDR` was dead code** (defined, never read). Y3 wires it in. For the mistakes
   agent.
3. **Coin comment drift:** `CoinWorld.ts` still says "post: … → AgX → grain" above the composer. It
   has been ACES, and is NEUTRAL after C1.
4. **Coin composition:** at 2.5–10 s the reference arrows stand against the dark upper sky. Ours sit
   lower, against the brighter horizon band, which makes them look less glowing whatever the lighting.
   The far-left slab plane also shows as a lighter flat band at the horizon (the slab's −90 extent).
   The reference's slab back edge sits inside the frame.
5. The **coin ridged edge** (Sculta model) shows as dense fine stripes. The reference reads as broader
   light/dark bands per coin. This is not a lighting issue: a roughness change does not fix it, and
   coarser ridges or a normal-map tweak would.

## 4. Files

- Report: `/home/user/Toma/review/lighting-report.md`
- Patches: `/home/user/Toma/review/lighting/coin-lighting.diff`, `/home/user/Toma/review/lighting/cyber-lighting.diff`
- Comparison stills: `/home/user/Toma/review/lighting/coin-*.png`, `/home/user/Toma/review/lighting/cyber-*.png`
- Sandbox with everything applied (renderable): `/tmp/claude-0/s/455732916404/scratchpad/sbx-light/m/coin-growth-arrows`, `/tmp/claude-0/s/455732916404/scratchpad/sbx-light/m/cyber-alert-windows`
- Raw test renders: `/tmp/claude-0/s/455732916404/scratchpad/sbx-light/out/` (`mc-*` coin final, `m3-*` cyber final, `mcv2-*` / `v2b-*` coin V2 options)
