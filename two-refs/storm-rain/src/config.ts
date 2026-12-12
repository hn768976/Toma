/**
 * All colours, counts and timings for "storm-rain" live here (look settings are in look.ts).
 * Geometry is expressed in "reference pixels" (768x432 reference frame); the composition is 3840x2160 = 5x.
 */
export const COMP = {width: 3840, height: 2160, fps: 30, durationInFrames: 900} as const; // 30.000 s, matches the reference
export const REF_TO_COMP = 5;

/** Colour ramp for cloud brightness (0..~1.4): measured hex values of the reference (shadow, mid, light, highlight, lightning). */
export const CLOUD_RAMP = {
	stops: [0.0, 0.22, 0.5, 0.78, 1.0, 2.6] as number[],
	colors: ['#00050a', '#08171f', '#142733', '#294558', '#38607c', '#86a4f2'],
};
export const RAIN_COLOR = '#5f8199';

/** Moving light behind the clouds (sheet lightning / sky glow). x,y,rx,ry are fractions of the frame. keys: [seconds, strength]. */
export const LIGHTS = [
	{name: 'left-low', x: 0.06, y: 0.55, rx: 0.6, ry: 0.55, keys: [[0, 0.8], [4, 0.72], [8, 0.62], [12, 0.5], [18, 0.4], [24, 0.5], [30, 0.7]]},
	{name: 'right-mid', x: 1.02, y: 0.44, rx: 0.55, ry: 0.2, keys: [[0, 0.1], [8, 0.35], [14, 0.6], [20, 0.75], [26, 0.95], [30, 1.0]]},
	{name: 'centre-low', x: 0.55, y: 0.95, rx: 0.5, ry: 0.35, keys: [[0, 0.5], [6, 0.4], [10, 0.35], [18, 0.3], [24, 0.25], [30, 0.4]]},
] as const;

/** Blue-white lightning hot-spots inside the clouds at the start: strength over time (seconds). */
export const HOT = {
	keys: [[0, 1.0], [1.5, 1.0], [3.5, 0.85], [5.5, 0.35], [7, 0]] as number[][],
	spots: [[45, 195, 34], [150, 385, 30], [28, 372, 24]] as number[][], // x, y (reference px), radius
};

/** Dark void in the upper right at the start (the reference is almost pure black there): strength over time. */
export const VOID = {x: 0.82, y: 0.28, rx: 0.4, ry: 0.42, keys: [[0, 0.85], [5, 0.75], [12, 0.3], [20, 0]] as number[][]};

export const WIND = {cloudSpeed: 13, warpSpeed: 0.035}; // reference px per second to the right

/** Rain: three depth layers. width = column pitch, len = streak length range (reference px), speed = px/s. */
export const RAIN = {
	layers: [
		{width: 4, lenMin: 20, lenMax: 38, speed: 760, sigma: 0.55, amp: 0.55},
		{width: 9, lenMin: 42, lenMax: 78, speed: 1000, sigma: 0.95, amp: 0.8},
		{width: 15, lenMin: 62, lenMax: 112, speed: 1300, sigma: 1.3, amp: 1.0},
	],
	/** fraction of streak slots active: ramps up as the storm starts, then holds (seconds) */
	densityKeys: [[0, 0], [1.5, 0], [4, 0.06], [7, 0.35], [11, 0.75], [30, 1.0]] as number[][],
};

/** Version 2: the one change is the camera angle: a roll of this many degrees (rain falls along the tilted axis). */
export const CAMERA = {v1RollDeg: 0, v2RollDeg: 15};
