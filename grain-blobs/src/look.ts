// grain-blobs — every light / atmosphere / texture setting, shared by V1 and V2.
// Tuned on the LookDev stills against scripts/measure-look.py numbers.

export const LOOK = {
  // 1. Exposure & tone (the blobs are inks on paper: no lights, just density)
  inkStrength: 0.85, // overall ink density
  toe: 0.04, // faint coverage (below ~3x this) fades smoothly to bare paper (keeps clean whites clean)
  plateau: 1.5, // >0 flattens blob centres into soft plateaus (1 - e^-k*v)
  maxCover: 1.2, // how deep overlapping inks may stack (1 = never past one full ink)
  halo: 0.06, // pink mist around blobs, bleeding into the white
  haloShrink: 0.5, // <1 = halo wider than the blob
  sizeScale: 1.0, // blob size vs. tracked
  ampScale: 0.85, // blob density vs. tracked
  envelopePower: 1.65, // falloff shape: <1 = longer soft tails
  // 2. Light: none (flat, even, shadowless), the ground stays as measured
  // 3. Atmosphere: slow organic deformation of the blob outlines
  warp: 0.025, // frame widths
  warpFreq: 2.2,
  warpSpeed: 0.12, // per second of folded time
  // 4. Glow: n/a
  // 5. Texture: the grain
  scatter: 0.01, // stochastic sample jitter (frame widths): speckled, dithered edges
  grain: 0.075, // fine per-pixel luminance grain in the ink (sRGB units, +-)
  grainGround: 0.009, // grain on the bare (pure white) ground: the reference's is nearly clean
  grainRamp: 0.4, // ink coverage at which the full ink grain is reached (pale tints are grainy too)
  clump: 0.1, // 0 = per-pixel salt, 1 = soft clumps of ~1 grain cell
  grainBias: 0.08, // >0 = speckle leans slightly darker
  grainSize: 5.0, // fine grain cell in composition (4K) px (2.5 px at 1080p = 1 px of the 432p reference)
  clumpSize: 9.0, // grain clump size in composition px (4.5 px at 1080p)
  // 6. Lens: none in the reference
  dither: 1.0,
};

export type Look = typeof LOOK;
