// led-aurora — every light / atmosphere / texture setting, shared by V1 and V2.
// Tuned on the LookDev stills against scripts/measure-look.py numbers.

export const LOOK = {
  // 1. Exposure & tone
  exposure: 1.2, // linear gain before the tone curve
  gamma: 2.2, // display value -> linear light
  shoulder: 1.8, // filmic shoulder: higher = later roll-off into highlights
  blackPoint: 0.0012, // linear values below this become exactly #000000
  // 2. Light: how each tracked light component is drawn
  sizeScale: 0.93, // component size vs. the tracked size (softness of the light)
  ampScale: 1.12, // component brightness vs. tracked
  colourSaturation: 1.05, // saturation of the tracked family colours (1 = as measured)
  envelopePower: 0.8, // falloff shape: <1 = longer soft tails, >1 = tighter
  // 3. Atmosphere: slow flowing streaks inside the light
  flowAmount: 0.9, // brightness modulation by the streaks
  flowFreq: 2.2, // streak frequency
  flowStretch: 0.28, // <1 stretches streaks horizontally
  flowWarp: 0.05, // how far the flow displaces the light (frame widths)
  evolve: 0.25, // how fast the streaks morph (per second)
  drift: 0.04, // horizontal drift of the streak pattern (per second)
  // 4. Glow: highlights desaturate toward HIGHLIGHT
  highlightStart: 0.09, // linear level where highlights start whitening
  highlightAmount: 0.85,
  veil: 0.3, // milky, desaturated scatter in bright areas
  veilStart: 0.2,
  // 5. Texture: LED wall
  gapLevel: 0.32, // brightness between dots relative to a dot
  gapHighlight: 0.7, // ...in the brightest areas (bloom behind the diffuser fills the gaps)
  dotSoftness: 0.16, // dot edge softness (fraction of pitch)
  dotVariance: 0.12, // fixed per-LED brightness variation (+-)
  gridFadeDark: 0.012, // linear level below which the dot texture fades out
  dotWhiten: 0.6, // how much paler a lit emitter is than the glow around it
  dotRound: 0.7, // 0 = square emitters, 1 = round
  // 6. Lens
  vignette: 0.0, // the reference shows none beyond its content
  // Film texture (faded out in black)
  grain: 0.05, // fine per-frame grain, +-
  mottle: 0.06, // soft blotchy variation
  // Final 8-bit dither amplitude in LSB (faded out in pure black)
  dither: 1.0,
};

export type Look = typeof LOOK;
