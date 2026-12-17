# Version 2 palette options for coin-growth-arrows

The user turned down the old V2 (yellow-gold coins on an emerald slab with lime arrows). This report offers three new palettes. Each one changes only `PALETTE_V2` in `coin-growth-arrows/src/config.ts`, using the same keys as `PALETTE_V1`. Geometry, timing, camera, lighting strengths (`LOOK`), bloom and tone mapping are all unchanged.

All the work was done in a sandbox copy (`/tmp/claude-0/s/455732916404/scratchpad/sbx-palette/coin-growth-arrows`). The real project was not edited.

How the stills were made:
- Look-dev stills come from `LookDev-coin-v2-mid` (frame 120). The opening stills come from `V2-coin-growth-arrows` at frame 15.
- Everything was rendered at `--scale=0.25` (960x540). The recommended pick was also checked once at 0.5 (1920x1080).
- Contact sheets: `/home/user/Toma/review/options.png` (mid-shot) and `/home/user/Toma/review/options-f15.png` (opening), each one row in the order option 1 | option 2 | option 3. The same mid-shot sheet is also at `/tmp/claude-0/s/455732916404/scratchpad/sbx-palette/options.png`.
- Final stills: `/home/user/Toma/review/v2-palette/` (`gold5*.png`, `violet4*.png`, `teal4*.png`, `violet4-half.png`).

## What I learned while tuning (renderer notes)
- The arrows use additive blending. A warm arrow over a cool backdrop therefore adds towards grey or salmon. Orange arrows on teal looked pink until I moved them towards amber.
- ACES pushes saturated orange cores (×1.7 HDR) towards pale peach or yellow. A redder core (less green) keeps the arrows looking orange.
- The coin top faces are seen at a grazing angle, so they reflect the env colours almost untinted. A gold coin with neutral env* colours gets grey or beige faces in the opening (frame 15). The fix is to warm all the env* colours along with `coin`.

## Option 1: Black and gold luxury (`gold5`)
Stills: `review/v2-palette/gold5.png`, `gold5-f15.png`

- **Look:** a charcoal slab with a warm sheen, near-black backdrop with an amber horizon glow, deep rich gold coins, a gold front-edge light and orange glowing arrows.
- **Strengths:** very premium.
- **Weaknesses:** the coins and arrows share a hue family, so separation is by brightness more than colour. It also brings back gold coins, which the user just rejected.

```ts
export const PALETTE_V2: Palette = {
  name: "black-gold",
  skyTop: "#040302",
  skyMid: "#15100a",
  skyHorizon: "#302314",
  horizonGlow: "#8a5618",
  slabTop: "#1c1916",
  slabTopSheen: "#9a7a4c",
  slabSide: "#2a2219",
  edgeLine: "#ffae3a",
  coin: "#e0a43a",
  coinRoughness: 0.22,
  envKey: "#f0c888",
  envFill: "#ffb850",
  envTop: "#d8a862",
  envSkyTop: "#1a1008",
  envSkyMid: "#5a3c14",
  envSkyHorizon: "#a87a36",
  arrowCore: "#ff6a08",
  arrowShaft: "#e84a04",
  arrowHalo: "#ff7414",
};
```
Iterations: gold1 → gold5. Changes along the way: arrows moved from pale yellow to orange, the halo from red to amber, the coin was deepened, the slab sheen raised, and the env colours warmed to fix grey coin faces in the opening.

## Option 2: Violet and magenta (`violet4`), RECOMMENDED
Stills: `review/v2-palette/violet4.png`, `violet4-f15.png`, `violet4-half.png` (1080p check)

- **Look:** a deep violet backdrop with a purple horizon glow, a violet glossy slab, neutral silver-chrome coins, a hot-magenta front edge and magenta glowing arrows.

```ts
export const PALETTE_V2: Palette = {
  name: "violet-magenta",
  skyTop: "#07020f",
  skyMid: "#200a42",
  skyHorizon: "#3e1878",
  horizonGlow: "#8226b8",
  slabTop: "#2a0f5a",
  slabTopSheen: "#9a5ae0",
  slabSide: "#381478",
  edgeLine: "#ff4ad0",
  coin: "#dcdce4",
  coinRoughness: 0.3,
  envKey: "#eee8f6",
  envFill: "#b8a6e4",
  envTop: "#e6def2",
  envSkyTop: "#160c24",
  envSkyMid: "#5a5470",
  envSkyHorizon: "#a8a2bc",
  arrowCore: "#ff1ea0",
  arrowShaft: "#d00a7c",
  arrowHalo: "#ff1690",
};
```
Iterations: violet1 → violet4. Changes along the way: the horizon glow and slab sheen were raised, and the arrows made a little more saturated. I tried rose-gold coins (violet3) and rejected them because they merged with the magenta arrows. The final step made the silver more neutral (less lilac) for a cleaner chrome.

## Option 3: Teal and copper (`teal4`)
Stills: `review/v2-palette/teal4.png`, `teal4-f15.png`

- **Look:** a deep petrol-teal backdrop and slab, polished copper coins, an orange front edge and amber-orange glowing arrows. A teal-and-orange cinematic grade.
- **Weaknesses:** the arrows read a little softer and peachier than in the other two options, because of the additive warm-on-cool blending. The copper coins and arrows are also in the same warm family.

```ts
export const PALETTE_V2: Palette = {
  name: "teal-copper",
  skyTop: "#010809",
  skyMid: "#032026",
  skyHorizon: "#08424a",
  horizonGlow: "#0e646c",
  slabTop: "#06363e",
  slabTopSheen: "#38a0a4",
  slabSide: "#08464e",
  edgeLine: "#ff7a2a",
  coin: "#e08a58",
  coinRoughness: 0.24,
  envKey: "#f2e0d0",
  envFill: "#ffb080",
  envTop: "#d8c4b0",
  envSkyTop: "#140c08",
  envSkyMid: "#4a3428",
  envSkyHorizon: "#8a6c58",
  arrowCore: "#ff800a",
  arrowShaft: "#f06006",
  arrowHalo: "#ff7a14",
};
```
Iterations: teal1 → teal4. Changes along the way: the sky was darkened behind the arrows, and the arrows moved from red-orange (which read salmon or pink over teal) to amber-orange.

## Recommendation: Option 2, violet and magenta
- **Three-way contrast:** it is the only option where coins, arrows and background are three clearly separate hues: neutral silver, hot magenta and deep violet. In the other two options the coins and arrows share a warm family.
- **Arrows glow properly:** the magenta stays saturated through ACES and bloom and reads as glowing neon, not pastel or white. This holds at 1080p as well.
- **It avoids what the user rejected:** there are no gold coins and no green.
- **Clearly different from V1 at a glance:** violet and magenta against V1's blue and cyan. It still keeps the reference's clean "glossy platform + chrome coins + glowing arrows" finance look.
- **Both checked frames work:** the opening (frame 15) reads well, with crisp silver coins on the violet slab and the magenta edge line.

Second choice is Option 1 (black and gold) if the user wants a warmer, luxury look. Paste-ready code for the pick is the Option 2 block above.
