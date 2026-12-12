import React, {useMemo} from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
import {GLScene, hex, type Uniforms} from './gl/GLScene';
import {HASH_GLSL} from './gl/post';
import {CLOUD_RAMP, COMP, HOT, LIGHTS, RAIN, RAIN_COLOR, REF_TO_COMP, VOID, WIND} from './config';
import {LOOK} from './look';

/**
 * Scene shader, in reference pixels (768x432). Clouds: domain-warped fbm, stretched horizontally and advected by wind,
 * lit by a few slowly moving soft lights (so structure only shows where the light reaches).
 * Rain: three depth layers of motion-blurred streaks, analytic (a hash of column, slot and fall cycle).
 */
const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScale;
uniform float uTime;
uniform float uRoll;       // camera roll in radians (Version 2)
uniform vec4 uLight[3];    // x, y, rx, ry (fractions of frame)
uniform vec3 uLightS;      // strengths
uniform vec4 uVoidP;       // x, y, rx, ry of the dark void
uniform float uVoid;       // void strength
uniform float uHot;        // lightning hot-spot strength
uniform vec3 uHotSpot[3];  // x, y, radius (reference px)
uniform float uDensity;    // rain slot density
uniform float uWind, uWarp;
uniform float uLightGain, uAmbient, uDetail, uHaze, uRainGain, uHotGain, uContrast;
uniform float uStops[6];
uniform vec3 uCol[6];
uniform vec3 uRainCol;
uniform vec4 uRainL[3];    // width, lenMin, lenMax, speed
uniform vec3 uRainM[3];    // sigma, amp, unused
out vec4 fragColor;
${HASH_GLSL}

float n2(vec2 p){
	vec2 i = floor(p), f = fract(p);
	f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	int ix = int(i.x), iy = int(i.y);
	float a = rnd(ix, iy), b = rnd(ix + 1, iy), c = rnd(ix, iy + 1), d = rnd(ix + 1, iy + 1);
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
const mat2 R = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p, int oct){
	float s = 0.0, a = 0.5;
	for (int k = 0; k < 7; k++) {
		if (k >= oct) break;
		s += a * n2(p);
		p = R * p * 2.03 + vec2(17.3, 9.1);
		a *= 0.5;
	}
	return s;
}

float lightField(vec2 uv){
	float L = 0.0;
	for (int i = 0; i < 3; i++) {
		vec2 d = (uv - uLight[i].xy) / uLight[i].zw;
		L += uLightS[i] * exp(-dot(d, d));
	}
	return L / (1.0 + 0.3 * L); // soft limit: overlapping lights never blow out
}

vec3 ramp(float v){
	vec3 c = uCol[0];
	for (int i = 1; i < 6; i++) c = mix(c, uCol[i], smoothstep(uStops[i - 1], uStops[i], v));
	return c;
}

float rainLayer(vec2 p, float t, vec4 pl, vec3 pm, float seed){
	float w = pl.x, lenMin = pl.y, lenMax = pl.z, speed = pl.w;
	float acc = 0.0;
	int c0 = int(floor(p.x / w));
	const float SPAN = 760.0;
	for (int dc = -1; dc <= 1; dc++) {
		int c = c0 + dc;
		for (int j = 0; j < 4; j++) {
			int key = c * 7 + j + int(seed) * 100003;
			float L = lenMin + (lenMax - lenMin) * rnd(key, 2);
			float sp = speed * (0.88 + 0.24 * rnd(key, 3));
			float span = SPAN + 2.0 * L;
			float ph = t * sp + rnd(key, 1) * span;
			float n = floor(ph / span);
			float yh = mod(ph, span) - L - 140.0;
			float act = rnd3(uint(key + 500000), uint(int(n) + 77), 17u);
			if (act > uDensity) continue;
			float xs = (float(c) + rnd3(uint(key + 500000), uint(int(n) + 77), 23u)) * w;
			float dx = p.x - xs;
			if (abs(dx) > 3.0) continue;
			float s = (p.y - (yh - L)) / L;
			if (s < 0.0 || s > 1.0) continue;
			float prof = smoothstep(0.0, 0.7, s) * (1.0 - smoothstep(0.9, 1.0, s));
			float amp = pm.y * (0.45 + 0.55 * rnd3(uint(key + 500000), uint(int(n) + 77), 31u));
			acc += amp * prof * exp(-dx * dx / (2.0 * pm.x * pm.x));
		}
	}
	return acc;
}

void main() {
	vec2 pr = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale / ${REF_TO_COMP.toFixed(1)}; // reference px, unrotated
	vec2 ctr = vec2(384.0, 216.0);
	float cs = cos(uRoll), sn = sin(uRoll);
	vec2 p = ctr + mat2(cs, -sn, sn, cs) * (pr - ctr);  // camera roll: scene is sampled in rotated space
	// when rolled, zoom slightly so no scene edge assumptions are needed (scene is infinite anyway)
	float t = uTime;
	vec2 uv = p / vec2(768.0, 432.0);

	// ---- clouds
	vec2 q = vec2((p.x - uWind * t) / 320.0, p.y / 105.0);
	vec2 w1 = vec2(fbm(q * 0.8 + vec2(3.1, 1.7) + vec2(uWarp * t, 0.0), 4), fbm(q * 0.8 + vec2(8.3, 2.8) - vec2(0.0, uWarp * t), 4));
	float base = fbm(q + 0.5 * (w1 - 0.5), 5);
	float fr = fbm(q * vec2(2.6, 3.4) + 1.2 * (w1 - 0.5) + vec2(40.0, 7.0), 5);
	float fine = mix(fr, 1.0 - abs(2.0 * fr - 1.0), 0.1); // part ridged: ragged cloud edges
	float dens = smoothstep(0.22, 0.82, base);
	float tex = (0.4 + 1.05 * dens) * (1.0 + uDetail * (fine - 0.5) * 1.5);
	float L = lightField(uv);
	float mist = 0.5 + 0.5 * fbm(vec2(q.x * 0.5, q.y * 0.6) + vec2(5.0, 2.0), 3);
	float B = uAmbient * (0.3 + dens) + L * tex * uLightGain * (0.85 + 0.3 * mist);
	B = pow(max(B - 0.04, 0.0), uContrast); // small black-point offset: deeper voids
	B = B / (1.0 + 0.2 * B); // gentle compression: the reference never blows out
	// lightning hot spots inside the clouds
	float hot = 0.0;
	for (int i = 0; i < 3; i++) {
		vec2 d = (p - uHotSpot[i].xy) / uHotSpot[i].z;
		hot += exp(-dot(d, d));
	}
	float flick = 0.85 + 0.15 * sin(t * 13.0) * sin(t * 5.3 + 1.0);
	float hotI = uHotGain * uHot * flick * hot * (0.25 + 0.9 * dens);
	B += uHaze * (1.0 - dens) * L;
	{ vec2 dv = (uv - uVoidP.xy) / uVoidP.zw; B *= 1.0 - uVoid * exp(-dot(dv, dv)); } // dark void
	vec3 col = ramp(B) + hotI * vec3(0.30, 0.42, 0.80); // periwinkle lightning hot spots

	// ---- rain (three depth layers)
	float r = 0.0;
	for (int l = 0; l < 3; l++) r += rainLayer(p, t, uRainL[l], uRainM[l], float(l));
	float lit = 0.35 + 0.9 * clamp(L, 0.0, 1.2);
	col += uRainCol * r * uRainGain * lit;

	fragColor = vec4(col, 1.0);
}`;

const keyed = (keys: number[][], t: number) =>
	interpolate(
		t,
		keys.map((k) => k[0]),
		keys.map((k) => k[1]),
		{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
	);

export const StormScene: React.FC<{rollDeg?: number; frameOffset?: number}> = ({rollDeg = 0, frameOffset = 0}) => {
	const sceneUniforms = useMemo(() => {
		const static_: Uniforms = {
			uStops: CLOUD_RAMP.stops,
			uCol: CLOUD_RAMP.colors.flatMap((c) => hex(c)),
			uRainCol: hex(RAIN_COLOR),
			uRainL: RAIN.layers.flatMap((l) => [l.width, l.lenMin, l.lenMax, l.speed]),
			uRainM: RAIN.layers.flatMap((l) => [l.sigma, l.amp, 0]),
			uHotSpot: HOT.spots.flatMap((s) => s),
			uWind: WIND.cloudSpeed,
			uWarp: WIND.warpSpeed,
			uAmbient: LOOK.ambient,
			uLightGain: LOOK.lightGain,
			uDetail: LOOK.cloudDetail,
			uHaze: LOOK.haze,
			uRainGain: LOOK.rainGain,
			uHotGain: LOOK.hotGain,
			uContrast: LOOK.cloudContrast,
			uRoll: (rollDeg * Math.PI) / 180,
			uLight: LIGHTS.flatMap((l) => [l.x, l.y, l.rx, l.ry]),
			uVoidP: [VOID.x, VOID.y, VOID.rx, VOID.ry],
		};
		return (frame: number, fps: number): Uniforms => {
			const t = frame / fps;
			return {
				...static_,
				uLightS: LIGHTS.map((l) => keyed(l.keys as unknown as number[][], t)),
				uHot: keyed(HOT.keys, t),
				uVoid: keyed(VOID.keys, t),
				uDensity: keyed(RAIN.densityKeys, t),
			};
		};
	}, [rollDeg]);
	const postUniforms = useMemo<Uniforms>(
		() => ({
			uExposure: LOOK.exposure,
			uShoulder: LOOK.shoulder,
			uVignette: LOOK.vignette,
			uGrain: LOOK.grain,
			uGrainFloor: LOOK.grainFloor,
			uDither: LOOK.dither,
		}),
		[],
	);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<GLScene sceneFrag={SCENE_FRAG} sceneUniforms={sceneUniforms} postUniforms={postUniforms} frameOffset={frameOffset} fps={COMP.fps} />
		</AbsoluteFill>
	);
};
