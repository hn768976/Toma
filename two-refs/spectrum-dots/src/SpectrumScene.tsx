import React, {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {GLScene, hex, type Uniforms} from './gl/GLScene';
import {HASH_GLSL} from './gl/post';
import {COMP, GEOMETRY, REF_TO_COMP, TIMING, type Palette} from './config';
import {LOOK} from './look';

/**
 * Scene shader. Works in "reference pixels" (768x432 space) so every number in config.ts is a measured one.
 * Everything is analytic: per pixel we look at the 2 nearest columns (dots are narrower than the column pitch)
 * and at the 3x3 neighbouring bokeh cells. No state, no random: all values are hashes of (column, time).
 */
const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScale;
uniform float uTime;
uniform float uGain;
uniform float uBuild;     // 0.7 -> 1 build-up of bar height/brightness over the first seconds
uniform vec3 uC1, uC2, uC3, uC4;
uniform vec4 uStops;
uniform float uColumns, uPitch, uCY, uLineX0, uLineX1, uWave2Y, uCell, uChance;
uniform float uHaze, uPillar, uTrail, uBokeh, uHalo;
out vec4 fragColor;
${HASH_GLSL}

float vn(int seed, float t){
	float f = floor(t); float u = fract(t); u = u * u * (3.0 - 2.0 * u);
	return mix(rnd(seed, int(f)), rnd(seed, int(f) + 1), u);
}
float g2(float d2, float s){ return exp(-d2 / (2.0 * s * s)); }

// energy across the width: strongest in the centre, ~60% at the edges (measured)
float env(float x){ return 0.62 + 0.38 * exp(-pow((x - 390.0) / 120.0, 2.0)); }

// The main band rests on the centre line and is pushed up/down by a few localized, slowly travelling swells
// (like the deep V-dip and broad bumps in the reference) plus a little dot-level jitter.
float bump(float x, float c, float w, float a){ float d = (x - c) / w; return a * exp(-d * d); }
float wave1(float x, float t){
	float y = uCY;
	y += bump(x, 380.0 + 230.0 * sin(t * 0.11 + 0.6), 70.0 + 18.0 * sin(t * 0.17), 26.0 * sin(t * 0.23 + 1.0));
	y += bump(x, 150.0 + 120.0 * sin(t * 0.09 + 2.2), 85.0, -17.0 * sin(t * 0.19 + 0.3));
	y += bump(x, 610.0 + 110.0 * sin(t * 0.13 + 4.0), 80.0 + 12.0 * sin(t * 0.21), 16.0 * sin(t * 0.27 + 2.0));
	y += 4.0 * (vn(900, x / 28.0 + t * 0.6) - 0.5);
	y += 3.4 * (vn(902, x / 3.9 + t * 3.0) - 0.5) + 1.8 * (vn(903, x / 9.0 - t * 1.7) - 0.5);
	return y;
}
float wave2(float x, float t){
	return uWave2Y + 0.55 * (wave1(x, t) - uCY)
		+ bump(x, 300.0 + 200.0 * sin(t * 0.1 + 1.0), 90.0, 9.0 * sin(t * 0.21))
		+ bump(x, 560.0 + 120.0 * sin(t * 0.12 + 3.0), 70.0, 11.0 * sin(t * 0.17 + 1.5))
		+ 3.0 * (vn(901, x / 40.0 - t * 0.4) - 0.5) + 4.5 * (vn(904, x / 6.5 + t * 2.2) - 0.5);
}

vec3 ramp(float I){
	vec3 c = mix(vec3(0.0), uC1, smoothstep(0.0, uStops.x, I));
	c = mix(c, uC2, smoothstep(uStops.x, uStops.y, I));
	c = mix(c, uC3, smoothstep(uStops.y, uStops.z, I));
	c = mix(c, uC4, smoothstep(uStops.z, uStops.w, I));
	return c;
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale / ${REF_TO_COMP.toFixed(1)}; // reference pixels
	float t = uTime;
	float I = 0.0;

	int i0 = int(floor(p.x / uPitch));
	for (int di = -1; di <= 1; di++) {
		int i = i0 + di;
		if (i < 0 || float(i) >= uColumns) continue;
		float xc = (float(i) + 0.5) * uPitch;
		float dx = p.x - xc;
		if (abs(dx) > 3.4) continue;
		float E = env(xc);
		float r1 = rnd(i, 1), r2 = rnd(i, 2), r3 = rnd(i, 3), r4 = rnd(i, 4), r5 = rnd(i, 5), r6 = rnd(i, 6);
		float tw = 0.45 + 0.55 * vn(i * 13 + 1, t * 5.0 + r1 * 20.0);
		float endFade = smoothstep(uLineX0, uLineX0 + 10.0, xc) * (1.0 - smoothstep(uLineX1 - 10.0, uLineX1, xc));

		float y1 = wave1(xc, t);            // band centre at this column
		float dyc = p.y - y1;               // everything hangs from the band

		// --- main band: a thick beaded line, five dots tall
		for (int k = -1; k <= 1; k++) {
			float yk = y1 + float(k) * 2.7;
			float dy = p.y - yk;
			float d2 = dx * dx + dy * dy;
			float w = k == 0 ? 1.0 : 0.5;
			float dotB = 0.3 + 0.95 * pow(vn(i * 29 + k + 7, t * 4.0 + r3 * 20.0), 2.0);
			I += endFade * w * dotB * (0.45 + 0.55 * E) * (g2(d2, 0.78) + uHalo * g2(d2, 2.4));
		}

		// --- sparse thin spectrum pillars (only some columns), short, anchored to the band
		float au = vn(i * 7 + 3, t * 2.3 + r1 * 10.0);
		float ad = vn(i * 7 + 4, t * 2.0 + r2 * 10.0);
		float hh = dyc < 0.0 ? 4.0 + 20.0 * pow(au, 1.3) * E * uBuild : 5.0 + 24.0 * pow(ad, 1.3) * E * uBuild;
		float pb = r4 < 0.42 ? 0.1 + 0.5 * vn(i * 11 + 5, t * 3.0 + r3 * 9.0) : 0.0;
		I += endFade * uPillar * pb * E * exp(-pow(dyc / hh, 2.0)) * g2(dx * dx, 0.6) * (0.8 + 0.2 * tw);
		// short, dense pillars on every column: the tight vertical texture right around the band
		float hs = 5.0 + 11.0 * pow(vn(i * 7 + 8, t * 2.6 + r5 * 10.0), 1.2) * E * uBuild;
		float ps = 0.18 + 0.42 * vn(i * 11 + 9, t * 3.4 + r6 * 9.0);
		I += endFade * uPillar * (r6 < 0.5 ? 0.5 : 0.0) * ps * E * exp(-pow(dyc / hs, 2.0)) * g2(dx * dx, 0.62);

		// --- thin faint upper curve, dots at half the column pitch
		{
			float dy = p.y - wave2(xc, t);
			float d2 = dx * dx + dy * dy;
			I += endFade * 0.3 * (0.45 + 0.55 * tw) * (g2(d2, 0.6) + 0.08 * g2(d2, 2.0)) * (r6 < 0.82 ? 1.0 : 0.25);
		}

		// --- dotted vertical trails (faint; a few tall isolated spikes reach the top of the frame)
		float pitchV = uPitch;
		float ph = r6 * pitchV;
		float kk = floor((dyc - ph) / pitchV + 0.5);
		float dotY = ph + kk * pitchV;
		float dyd = dyc - dotY;
		float d2t = dx * dx + dyd * dyd;
		float up = -dotY;
		float tw2 = 0.35 + 0.65 * vn(i * 17 + int(kk) + 40, t * 3.2 + r4 * 30.0);
		if (r2 < 0.5 && up > 0.0) {
			float tall = r3 > 0.84 ? 1.0 : 0.0;
			float len = 20.0 + (40.0 + 150.0 * tall) * pow(r5, 1.4) * (0.6 + 0.4 * vn(i * 5 + 9, t * 0.35 + r5 * 9.0)) * uBuild;
			float f = clamp(1.0 - up / len, 0.0, 1.0);
			I += endFade * uTrail * (0.14 + 0.34 * r4) * pow(f, 0.5) * tw2 * g2(d2t, 0.65) * (0.5 + 0.5 * E);
		}
		if (r5 < 0.3 && up < 0.0) {
			float len = 25.0 + 55.0 * r1 * (0.6 + 0.4 * vn(i * 5 + 11, t * 0.4 + r2 * 9.0));
			float f = clamp(1.0 - (-up) / len, 0.0, 1.0);
			I += endFade * uTrail * (0.08 + 0.2 * r3) * pow(f, 0.8) * tw2 * g2(d2t, 0.65) * (0.5 + 0.5 * E);
		}
	}

	// --- floating bokeh: fewer, bigger, brighter than before (one per grid cell with probability uChance)
	{
		ivec2 c0 = ivec2(floor(p / uCell));
		for (int cy = -1; cy <= 1; cy++) for (int cx = -1; cx <= 1; cx++) {
			ivec2 c = c0 + ivec2(cx, cy);
			float h = rnd(c.x * 131 + 7, c.y * 71 + 3);
			if (h > uChance) continue;
			float h2 = rnd(c.x * 17 + 11, c.y * 29 + 5), h3 = rnd(c.x * 53 + 2, c.y * 19 + 13), h4 = rnd(c.x * 23 + 5, c.y * 41 + 17);
			vec2 pos = (vec2(c) + 0.5) * uCell + (vec2(h2, h3) - 0.5) * 12.0
				+ 3.5 * vec2(sin(t * (0.5 + h2) + h3 * 40.0), cos(t * (0.4 + h3) + h2 * 30.0));
			float cyw = exp(-pow((pos.y - uCY) / 55.0, 2.0)) * (0.55 + 0.45 * env(pos.x));
			float rad = 0.95 + 1.8 * h4 * h4 + (h3 > 0.96 ? 0.7 : 0.0);
			float d = length(p - pos);
			float life = 0.5 + 0.5 * sin(t * (0.45 + 0.8 * h2) + h4 * 50.0);
			float disc = smoothstep(rad, rad * 0.55, d);
			I += uBokeh * disc * (0.16 + 0.34 * h3) * cyw * (0.35 + 0.65 * life);
		}
	}

	// --- very soft columnar haze around the band
	{
		float cph = 0.5 + 0.5 * cos(6.2831853 * (p.x / uPitch - 0.5));
		float hz = exp(-pow((p.y - (uCY + 4.0)) / 38.0, 2.0));
		float hz2 = exp(-pow((p.y - (uCY - 28.0)) / 32.0, 2.0));
		I += uHaze * env(p.x) * (hz + 0.45 * hz2) * (0.62 + 0.38 * cph);
	}

	I *= uGain;
	fragColor = vec4(ramp(I), 1.0);
}`;

export const SpectrumScene: React.FC<{palette: Palette; frameOffset?: number}> = ({palette, frameOffset = 0}) => {
	const sceneUniforms = useMemo(() => {
		const pal = {
			uC1: hex(palette.c1),
			uC2: hex(palette.c2),
			uC3: hex(palette.c3),
			uC4: hex(palette.c4),
			uStops: palette.stops as number[],
		};
		return (frame: number): Uniforms => {
			const ramp = Math.min(1, 0.6 + 0.4 * (frame / 36));
			const boosted = frame >= TIMING.stepFrame && frame < TIMING.endFrame;
			const gain = (boosted ? TIMING.gainBoost : TIMING.gainBase) * ramp;
			return {
				...pal,
				uGain: gain,
				uBuild: 0.72 + 0.28 * Math.min(1, frame / (8 * 30)),
				uColumns: GEOMETRY.columns,
				uPitch: GEOMETRY.columnPitch,
				uCY: GEOMETRY.centreY,
				uLineX0: GEOMETRY.lineX0,
				uLineX1: GEOMETRY.lineX1,
				uWave2Y: GEOMETRY.wave2Y,
				uCell: GEOMETRY.bokehCell,
				uChance: GEOMETRY.bokehChance,
				uHaze: LOOK.haze,
				uPillar: LOOK.pillarGain,
				uTrail: LOOK.trailGain,
				uBokeh: LOOK.bokehGain,
				uHalo: LOOK.dotHalo,
			};
		};
	}, [palette]);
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
