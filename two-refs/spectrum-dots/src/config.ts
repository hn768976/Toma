/**
 * All colours, counts and timings for "spectrum-dots" live here (look settings are in look.ts).
 * Reference geometry is expressed in "reference pixels": the 768x432 frame of the reference clip.
 * The composition is 3840x2160, i.e. exactly 5x that.
 */
export const COMP = {width: 3840, height: 2160, fps: 30, durationInFrames: 600} as const; // 20.000 s, matches the reference
export const REF_TO_COMP = 5; // 3840 / 768

export const GEOMETRY = {
	columns: 194, // dotted columns across the full width
	columnPitch: 768 / 194, // 3.959 reference px
	centreY: 238, // y of the bright dotted centre line (reference px)
	lineX0: 5, // the bright centre line starts/ends slightly inside the frame
	lineX1: 758,
	wave2Y: 217, // thin upper curve
	bokehCell: 20, // size of the grid cell that holds one floating particle
	bokehChance: 0.34, // probability a cell has a particle
};

/** Timing beats (frames @30fps), measured on the reference. */
export const TIMING = {
	stepFrame: 296, // the whole spectrum brightens abruptly here (9.87 s)
	endFrame: 594, // ...and drops back for the last 6 frames
	rampInFrames: 24, // soft fade-in at the very start (reference starts slightly dimmer)
	gainBase: 1.72,
	gainBoost: 2.32, // = 1.35 x base (measured step at frame 296)
};

/** Colour ramps: intensity (0..~2) -> colour. stops are the intensities at which C1..C4 are reached. */
export type Palette = {name: string; c1: string; c2: string; c3: string; c4: string; stops: [number, number, number, number]};

export const PALETTES: Record<'teal' | 'ember', Palette> = {
	// Version 1: matches the reference (hue 178-187 deg, ~80% saturation)
	teal: {name: 'teal', c1: '#0a3a3e', c2: '#2aa89f', c3: '#6fdbd0', c4: '#c6fffa', stops: [0.14, 0.5, 1.0, 1.5]},
	// Version 2: same design, different palette: magenta -> rose -> peach -> warm white (luminance-matched to the teal ramp)
	ember: {name: 'ember', c1: '#8f0a5a', c2: '#ff5a95', c3: '#ffa872', c4: '#fff1d4', stops: [0.14, 0.5, 1.0, 1.5]},
};
