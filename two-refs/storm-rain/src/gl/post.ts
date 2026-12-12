export const VERT = /* glsl */ `#version 300 es
void main() {
	// full-screen triangle, no vertex buffers
	vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Shared integer hash used by every shader (deterministic, no sin()). */
export const HASH_GLSL = /* glsl */ `
uint hsh(uint x){ x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u; return x; }
float rnd(uint a, uint b){ return float(hsh(a * 0x9E3779B1u ^ hsh(b + 0x85ebca6bu))) * (1.0 / 4294967295.0); }
float rnd(int a, int b){ return rnd(uint(a + 100000), uint(b + 100000)); }
float rnd3(uint a, uint b, uint c){ return float(hsh(a * 0x9E3779B1u ^ hsh(b * 0x85ebca6bu ^ hsh(c + 0xc2b2ae35u)))) * (1.0 / 4294967295.0); }
`;

/**
 * Final pass: exposure, soft shoulder, vignette, film grain (hash of pixel + frame), +-1/255 TPDF dither.
 * Dither and grain are gated so a pure-black (or pure-white) pixel stays exactly that value.
 */
export const POST_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uFrame;
uniform float uExposure;
uniform float uShoulder;   // where the soft shoulder starts (0..1)
uniform float uVignette;   // strength
uniform float uGrain;      // grain amplitude, fraction of full scale (0..1)
uniform float uGrainFloor; // luminance below which grain fades out completely (keeps blacks exact)
uniform float uDither;     // 1.0 = +-1/255
out vec4 fragColor;
${HASH_GLSL}
void main() {
	ivec2 ip = ivec2(gl_FragCoord.xy);
	vec3 c = texelFetch(uScene, ip, 0).rgb * uExposure;
	// soft shoulder
	vec3 over = max(c - uShoulder, 0.0);
	float k = max(1.0 - uShoulder, 1e-4);
	c = min(c, vec3(uShoulder)) + k * (1.0 - exp(-over / k));
	// vignette
	vec2 uv = gl_FragCoord.xy / uRes - 0.5;
	c *= 1.0 - uVignette * pow(clamp(length(uv * vec2(1.0, 0.9)) * 1.45, 0.0, 1.5), 2.2);
	float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
	uint px = uint(ip.x), py = uint(ip.y), fr = uint(uFrame);
	// film grain: monochrome, triangular distribution, fades out in the deepest blacks
	float g = rnd3(px, py, fr * 2u + 1u) + rnd3(px, py, fr * 2u + 7919u) - 1.0;
	float gmask = smoothstep(0.0, max(uGrainFloor, 1e-5), lum);
	c += g * uGrain * gmask;
	// dither (never on pure black or pure white)
	float mx = max(c.r, max(c.g, c.b));
	float gate = step(0.5 / 255.0, mx) * (1.0 - step(0.9995, mx));
	float d = (rnd3(px, py, fr * 2u + 104729u) + rnd3(px, py, fr * 2u + 1299709u) - 1.0) / 255.0;
	c += vec3(d * uDither * gate);
	fragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
