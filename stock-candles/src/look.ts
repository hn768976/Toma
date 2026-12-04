// Look settings shared by V1 and V2 (exposure, light, atmosphere, glow,
// texture, lens), tuned against the reference with scripts/measure-look.py.
// Units are reference pixels (898 px wide frame) unless noted.

export const LOOK = {
  // 1. exposure: overall gain on the grid text / rules (1 = palette value)
  textGain: 0.74,
  ruleGain: 1.0,

  // 2. light: the grid is lit like a monitor seen in a dark room - a soft
  // elliptical hot spot a little left of centre that falls off to the edges
  falloff: {
    cx: 430, // centre (ref px)
    cy: 250,
    rx: 560, // radii where brightness reaches `edge`
    ry: 330,
    edge: 0.5,
  },

  // 3. atmosphere: none (pure black room, no haze) - the background stays #000

  // 4. glow: faint halo around the bright chart strokes
  chartGlow: { sigma: 2.2, opacity: 0.3 },

  // 5. texture: shallow-focus softness on the grid (out-of-focus plane behind
  // the chart), crisp chart strokes on top
  textBlur: 2.45,
  textStroke: 0.8, // extra stroke on the digits (ref px): heavier, fatter glyphs
  ruleBlur: 1.45,
  ruleWidth: 5.6,
  // chart softness = a blurred copy under a partly transparent sharp copy;
  // (a sub-pixel SVG blur would behave differently at 1080p and 4K)
  chartSoft: { sigma: 0.9, blurOpacity: 0.15, sharpOpacity: 1.0 },

  // 6. lens: none beyond the defocus above (static locked-off camera)
};
