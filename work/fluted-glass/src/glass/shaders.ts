/**
 * GLSL ES 3.00 (WebGL 2) shaders.
 *  pass 1 (scene):  light blobs seen through fluted glass → scalar light in a half-float target
 *  pass 2 (finish): exposure → colour ramp → grain → ±1/255 dither → canvas
 */
import { FLUTES } from "../config";
import { LOOK } from "../look";
import { LIGHT_COUNT } from "./layout";

const f = (n: number) => n.toFixed(5);

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
// packed into vec4 arrays: separate float arrays would each use a full vec4 slot per element and
// overflow the fragment-uniform budget of some WebGL implementations
uniform vec4 uLight[${LIGHT_COUNT}];   // x, y, radiusX, radiusY (frame fractions, y down)
uniform vec4 uLightB[${LIGHT_COUNT}];  // power, cos(angle), sin(angle), 0
uniform vec4 uFlute[${FLUTES.maxCount}]; // left edge, view offset, gain, vertical view offset
uniform int uEdgeCount;
const float ASPECT = ${f(16 / 9)};

float field(vec2 p) {
  float s = ${f(LOOK.wash)};
  for (int i = 0; i < ${LIGHT_COUNT}; i++) {
    vec2 d = vec2((p.x - uLight[i].x) * ASPECT, p.y - uLight[i].y);
    vec2 cs = uLightB[i].yz;
    d = vec2(cs.x * d.x + cs.y * d.y, -cs.y * d.x + cs.x * d.y) / vec2(uLight[i].z * ASPECT, uLight[i].w);
    float r2 = dot(d, d);
    s += uLightB[i].x * exp(-0.5 * pow(r2, ${f(LOOK.blobFalloff / 2)}));
  }
  return s;
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y); // y down, like the config
  // which flute is this pixel in?
  int k = 0;
  for (int i = 0; i < ${FLUTES.maxCount - 1}; i++) {
    if (i + 1 >= uEdgeCount) break;
    if (p.x >= uFlute[i + 1].x) k = i + 1;
  }
  vec4 fl = uFlute[k];
  float a = fl.x;
  float b = uFlute[k + 1].x;
  float w = b - a;
  float u = clamp((p.x - a) / w, 0.0, 1.0);
  float s = u * 2.0 - 1.0;
  // cylindrical lens: mirrored, minified view of a wider slice behind the glass
  float span = ${f(FLUTES.period)} * ${f(LOOK.glass.minify)};
  float xs = (a + b) * 0.5 + fl.y * ${f(FLUTES.period)} - 0.5 * span * (s + ${f(LOOK.glass.curve)} * s * s * s);
  // a little vertical smear inside the glass
  float vs = ${f(LOOK.glass.verticalSoft)};
  p.y += fl.w;
  float light = (field(vec2(xs, p.y - vs)) + 2.0 * field(vec2(xs, p.y)) + field(vec2(xs, p.y + vs))) * 0.25;
  light *= fl.z;
  // dark seam fading into the flute, and a thin bright glint just inside the seam
  float seam = smoothstep(0.0, ${f(LOOK.glass.seamWidth)}, u) * smoothstep(0.0, ${f(LOOK.glass.seamWidth * 0.6)}, 1.0 - u);
  light *= mix(${f(LOOK.glass.seamDark)}, 1.0, seam);
  // rounded strip: shaded across its width
  light *= mix(${f(LOOK.glass.shade)}, 1.0, smoothstep(0.0, 1.0, u));
  float g = (u - ${f(LOOK.glass.glintPos)}) / (${f(LOOK.glass.glintWidth)} * fl.z);
  // the rim only lights where real light passes behind it (faint blob tails do not count)
  float rimLight = max(field(vec2(a + fl.y * ${f(FLUTES.period)}, p.y)) * fl.z - ${f(LOOK.glass.glintThreshold)}, 0.0);
  // … and grows faster than the light, so rims glow inside lit bands and fade out between them
  float glint = exp(-g * g) * (${f(LOOK.glass.glint)} * rimLight * smoothstep(0.0, ${f(LOOK.glass.glintKnee)}, rimLight) + ${f(LOOK.glass.glintFloor)});
  light += glint;
  outColor = vec4(light, glint, 0.0, 1.0);
}`;

export const RAMP_STOPS = 17;

export const FINISH_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene;
uniform float uRampPos[${RAMP_STOPS}];
uniform vec3 uRampCol[${RAMP_STOPS}]; // sRGB
uniform float uFrame;
uniform vec3 uGlintCol; // sRGB

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
vec3 ramp(float d) {
  vec3 c = uRampCol[0];
  for (int i = 1; i < ${RAMP_STOPS}; i++) {
    float t = clamp((d - uRampPos[i - 1]) / max(uRampPos[i] - uRampPos[i - 1], 1e-5), 0.0, 1.0);
    if (d >= uRampPos[i - 1]) c = mix(uRampCol[i - 1], uRampCol[i], t);
  }
  return c;
}
void main() {
  // lens softness: 3×3 gaussian, radius in 1080p pixels (same look at both render scales)
  vec2 o = vec2(1.0 / 1920.0, 1.0 / 1080.0) * ${f(LOOK.softness)};
  vec2 lg = texture(uScene, vUv).rg * 4.0
    + (texture(uScene, vUv + vec2(o.x, 0.0)).rg + texture(uScene, vUv - vec2(o.x, 0.0)).rg
     + texture(uScene, vUv + vec2(0.0, o.y)).rg + texture(uScene, vUv - vec2(0.0, o.y)).rg) * 2.0
    + texture(uScene, vUv + o).rg + texture(uScene, vUv - o).rg
    + texture(uScene, vUv + vec2(o.x, -o.y)).rg + texture(uScene, vUv + vec2(-o.x, o.y)).rg;
  lg = max(lg / 16.0, 0.0);
  float light = lg.x;
  float d = pow(1.0 - exp(-light * ${f(LOOK.exposure)}), ${f(LOOK.gamma)});
  d = clamp(d * ${f(LOOK.whiteClip)}, ${f(LOOK.floor)}, 1.0);
  vec2 r = (vUv - 0.5) * 2.0;
  d *= 1.0 - ${f(LOOK.vignette)} * smoothstep(0.3, 1.45, length(r));
  vec3 c = ramp(d);
  // edge glints carry the palette's glint tint (cyan in V1)
  float gl = 1.0 - exp(-lg.y * ${f(LOOK.exposure)});
  c = mix(c, max(c, uGlintCol), clamp(gl * gl * 4.0, 0.0, 1.0) * ${f(LOOK.glass.glintColorGain)});
  // grain on the 1080p grid (same look at both render scales), then ±1/255 triangular dither
  vec2 px = floor(vUv * vec2(1920.0, 1080.0));
  float n = hash(vec3(px, uFrame)) + hash(vec3(px + 17.0, uFrame + 3.0)) - 1.0;
  c += n * ${f(LOOK.grain)} * (0.5 + c);
  float dt = hash(vec3(gl_FragCoord.xy, uFrame + 11.0)) + hash(vec3(gl_FragCoord.xy + 5.0, uFrame + 7.0)) - 1.0;
  c += dt / 255.0;
  outColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
