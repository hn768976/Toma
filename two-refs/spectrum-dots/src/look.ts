/** Look settings shared by Version 1 and Version 2 (exposure, shoulder, vignette, grain, dither). */
export const LOOK = {
	exposure: 1.0,
	shoulder: 0.85,
	vignette: 0.0, // the reference has no vignette (pure black background)
	grain: 0.006, // film-grain amplitude (fraction of full scale)
	grainFloor: 0.03, // grain fades to nothing below this luminance: the black stays exactly #000000
	dither: 1.0,
	// scene (intensity) controls
	haze: 0.07, // soft vertical haze/reflection around the centre line
	pillarGain: 1.0,
	trailGain: 1.7,
	bokehGain: 1.5,
	dotHalo: 0.035, // wide soft halo added to each bright dot (core + halo, not a single blur)
};
