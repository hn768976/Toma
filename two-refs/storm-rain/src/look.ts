/** Look settings shared by Version 1 and Version 2. */
export const LOOK = {
	exposure: 1.0,
	shoulder: 0.9,
	vignette: 0.16,
	grain: 0.017, // film-grain amplitude (fraction of full scale)
	grainFloor: 0.004,
	dither: 1.0,
	// scene controls
	lightGain: 1.4, // overall strength of the sky light on the clouds
	ambient: 0.02, // light that reaches the clouds regardless of the light field
	cloudContrast: 1.12,
	cloudDetail: 0.25, // fine-scale (texture) detail amount
	haze: 0.085, // lifted mist between cloud layers
	rainGain: 0.27,
	hotGain: 0.24,
};
