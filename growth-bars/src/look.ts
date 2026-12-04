// growth-bars — every "look" setting in one place (shared by V1 and V2).
// Colours are sRGB hex; the WebGL compositor converts them to 0..1 floats.

export const look = {
  // ---------- exposure / tone
  exposure: 1.0, // multiplies the final colour before the soft clip
  softClipKnee: 0.86, // highlights above this roll off smoothly instead of clipping hard

  // ---------- background (analytic, computed per pixel in float — no banding)
  bg: {
    edge: "#031d36", // sides and lower corners
    topEdge: "#04233e", // upper corners
    topGlow: "#0e4e88", // top-centre wash
    topGlowCenter: [0.5, -0.06] as [number, number], // uv (0,0 = top-left)
    topGlowRadius: [0.36, 0.62] as [number, number], // ellipse radii in uv
    centerHaze: "#0a3a6e", // soft wash behind the chart
    centerHazeCenter: [0.47, 0.52] as [number, number],
    centerHazeRadius: [0.42, 0.36] as [number, number],
    centerHazeStrength: 0.55,
    floorTop: 0.872, // uv y where the floor band starts
    floorCenter: "#073155",
    floorEdge: "#011a30",
    floorWidth: 0.3, // gaussian sigma (uv x) of the lighter floor centre
  },

  // ---------- floor light streak under the bars
  streak: {
    color: "#2788c2",
    y: 0.881, // uv
    thickness: 0.012, // gaussian sigma (uv y) of the core
    halo: 0.05, // sigma of the soft halo
    haloStrength: 0.5,
    centerX: 0.5,
    width: 0.28, // gaussian sigma (uv x)
    intensity: 0.62,
    hot: 0.1, // white-hot centre amount
  },

  // ---------- bloom (half-float pyramid, additive)
  bloom: {
    threshold: 0.72, // luminance where bloom starts
    knee: 0.25, // soft threshold width
    // weight per pyramid level (1/2, 1/4, 1/8, 1/16, 1/32 resolution)
    weights: [0.42, 0.36, 0.3, 0.24, 0.18],
    tint: "#4fc4ff", // bloom is tinted toward the light colour
    tintMix: 0.35,
    strength: 1.0,
  },

  // ---------- scene layer
  mapOpacity: 0.85,
  mapBlur: 1.4, // design px — the map sits behind the focus plane (depth of field)
  coastOpacity: 0.26,
  gridOpacity: 0.2,
  labelOpacity: 0.5,

  // ---------- lens
  lensSoftness: 0.5, // mix of a slightly blurred copy of the scene (the reference is soft)
  vignette: { strength: 0.34, radius: 0.77, softness: 0.55 },
  grain: 0.0008, // reference is nearly clean (light compression-like mottling)
  dither: 1.0 / 255.0, // ±1/255 triangular dither in the final pass
};

export type Look = typeof look;
