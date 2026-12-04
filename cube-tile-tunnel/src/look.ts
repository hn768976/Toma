// Look settings shared by V1 and V2: exposure, materials, atmosphere, bloom, grain.
export const LOOK = {
  // exposure: global multiplier on every light and the environment
  exposure: 1.55,
  lightScale: 0.17, // converts the light table's intensities to scene units
  penumbra: 1.0,
  // every pool has a narrow hot core in a paler colour (LIGHTS[].coreColor), so the
  // centre tiles burn to cyan/steel-white while the rim stays saturated
  coreCone: 32, // soft rim of each spotlight pool (0 = hard disc, 1 = all falloff)
  toneMapping: "ACES_FILMIC" as const,

  // tile material (satin brushed metal, slightly cool)
  tileColor: "#9599a2",
  metalness: 0.15,
  roughness: 0.85,
  specular: 0.15, // weak face highlight: tiles read as flat lit panels, not pillows
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  glintBand: 1.0, // clear coat only within this many bevel radii of a tile edge
  glintCluster: 2.0, // glint density in a cluster vs on average (see scene.ts): higher = more bunched

  // environment used only for reflections / edge glints: black room with a few
  // thin light strips (cool white + blue)
  envIntensity: 0.3,
  envStrips: [
    { color: "#ffffff", strength: 6, az: 30, el: 35, w: 0.15, h: 2.4 },
    { color: "#ffffff", strength: 5, az: 160, el: -20, w: 2.6, h: 0.12 },
    { color: "#3a70ff", strength: 6, az: 250, el: 10, w: 0.14, h: 2.2 },
    { color: "#ffffff", strength: 4, az: 300, el: 50, w: 2.0, h: 0.1 },
    { color: "#3a70ff", strength: 5, az: 90, el: -55, w: 1.8, h: 0.12 },
    { color: "#ffffff", strength: 5, az: 210, el: 60, w: 0.12, h: 2.0 },
    { color: "#ffffff", strength: 4, az: 120, el: 15, w: 0.1, h: 2.6 },
    { color: "#3a70ff", strength: 5, az: 345, el: -30, w: 2.4, h: 0.1 },
    { color: "#ffffff", strength: 4, az: 60, el: -70, w: 0.1, h: 2.0 },
  ],

  // edge glints: the bevel of a seeded random subset of tile edges catches a
  // light at the camera, giving sharp white streaks that slide as the camera moves
  glint: {
    color: "#f2f6ff",
    blueColor: "#3a7bff", // a few glints pick up the blue light
    blueShare: 0.2,
    gain: 5,
    power: 200,
    density: 0.075,
    otherEdges: 0.03, // horizontal edges glint far less than vertical ones
    bandFreq: 1.9, // glints cluster in horizontal bands (world height)
    seed: 0.618,
  },

  // faint deep-blue fill: unlit tiles read blue-black, not neutral (the void stays pure black)
  ambient: { color: "#1030a0", intensity: 0.07 },

  // atmosphere: black exponential fog = depth fade into the void
  fogDensity: 0.055,

  // bloom: tight core + wide soft halo (mipmap blur)
  bloomIntensity: 1.5,
  bloomThreshold: 0.55,
  bloomSmoothing: 0.3,
  bloomRadius: 0.75,

  // soften: a small tent blur on the HDR image before bloom (radius in 1080p pixels,
  // scaled with resolution): takes off the raw-CG crispness and the stair-stepping of
  // the thin glints, like the reference's slightly soft camera image
  soften: 1.5,

  // final pass (display space, faded out to exactly 0 on pure black)
  grain: 0.004,
  vignette: 0.55, // multiplicative corner darkening (keeps black black)
  dither: 1 / 255,

  // anti-aliasing
  multisampling: 4,
};
