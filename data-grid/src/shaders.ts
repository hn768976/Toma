// GLSL for three.js ShaderMaterials (WebGL 2). Everything is in scene-linear light
// and rendered additively into a half-float target; the final pass adds the
// background, tone maps (ACES Filmic), converts to sRGB, then adds grain + dither.
//
// Depth of field is analytic: every line / dot / particle is widened by its
// circle of confusion, computed from its true view depth, with its energy kept
// constant (so sharp things get bright and thin, defocused things get wide and dim).

export const GRID_VERT = /* glsl */ `
varying vec3 vWorld;
varying float vDepth;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mv = viewMatrix * wp;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const GRID_FRAG = /* glsl */ `
uniform vec2 uOffset;       // grid offset in cells (animation)
uniform float uRipple, uLoopPh; // gentle undulation; loop phase 0..1
uniform mat2 uWorldToGrid;  // rotation of the grid
uniform float uCell;
uniform float uFocus, uAperture, uPxScale;
uniform float uLineW, uLineI, uDotR, uDotI, uHalo, uHaloSize;
uniform float uFogDensity, uFogStart;
uniform vec2 uNearFade;
uniform float uSubN, uSubDensity, uSubR, uSubI;
uniform vec3 uLineCol, uDotCol;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
varying vec3 vWorld;
varying float vDepth;

void main() {
  vec2 g = uWorldToGrid * vWorld.xz / uCell + uOffset;
  float ph = 6.2831853 * uLoopPh;               // whole cycles per loop: seamless
  g += uRipple * vec2(sin(g.y * .55 + ph), sin(g.x * .45 - ph));
  // screen-space Jacobian of the grid coordinates, in 1080p pixels
  vec2 gx = dFdx(g) * uPxScale, gy = dFdy(g) * uPxScale;
  mat2 J = mat2(gx, gy);                 // grid units per 1080p px (columns: x, y)
  vec2 fw = vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))) + 1e-6; // |grad u|, |grad v|
  // circle of confusion (diameter, 1080p px) -> gaussian sigma
  float coc = uAperture * abs(vDepth - uFocus) / max(vDepth, 1e-3);
  float blur2 = pow(coc * .42, 2.) + .36; // + anti-aliasing footprint

  vec2 f = g - floor(g + .5);             // signed offset to the nearest line on each axis
  vec2 dpx = f / fw;                      // exact screen distance to each line
  vec2 wpx = uLineW / fw;
  vec2 s2 = wpx * wpx + blur2;
  vec2 li = sqrt(wpx * wpx / s2) * exp(-(dpx * dpx) / s2);
  float lines = li.x + li.y;

  // dots: true screen offset to the nearest intersection (round, not smeared)
  vec2 sp = inverse(J) * f;
  float rpx = uDotR / sqrt(abs(determinant(J)) + 1e-12);
  float d2 = dot(sp, sp);
  float sd = rpx * rpx + blur2;
  float dots = (rpx * rpx / sd) * exp(-d2 / sd);
  // strongly defocused nodes become flat bokeh discs (same energy) with a faint rim
  float R = max(coc * .5, 1.);
  float dsc = (rpx * rpx / (R * R)) * (1. - smoothstep(R - 1.2, R + .6, sqrt(d2)));
  dsc *= .8 + .2 * smoothstep(R * .6, R, sqrt(d2));
  dots = mix(dots, dsc, smoothstep(3., 8., coc));
  float sh = sd * uHaloSize * uHaloSize;
  float halo = (rpx * rpx / sh) * exp(-d2 / sh) * uHalo * uHaloSize * uHaloSize;

  // fine halftone of tiny specks on the plane (sub-grid, random dropout)
  vec2 sg = g * uSubN;
  vec2 sid = floor(sg + .5);
  vec2 jit = vec2(h12(sid + 41.), h12(sid + 93.)) - .5;      // irregular, not a halftone screen
  vec2 sf = (sg - sid - jit * .7) / uSubN;
  float keep = step(h12(sid + 17.), uSubDensity);
  vec2 ssp = inverse(J) * sf;
  float srpx = uSubR / sqrt(abs(determinant(J)) + 1e-12);
  float ss = srpx * srpx + blur2;
  float specks = keep * (srpx * srpx / ss) * exp(-dot(ssp, ssp) / ss) * (.5 + h12(sid + 3.));
  specks *= 1. - smoothstep(.02, .06, max(fw.x, fw.y) * uSubN * .1); // vanish when sub-cells < ~2 px

  // when a cell gets smaller than ~3 px (towards the horizon) fade to the average
  float tiny = smoothstep(.12, .35, max(fw.x, fw.y));
  float avgLines = 2. * uLineW * 1.772;
  lines = mix(lines, avgLines, tiny);
  dots = mix(dots, 0., tiny);
  halo = mix(halo, 0., tiny);

  float fog = exp(-uFogDensity * max(vDepth - uFogStart, 0.));
  // in front of the focus band the lines melt away, while the defocused nodes stay as faint bokeh discs
  float near = smoothstep(uNearFade.x, uNearFade.y, vDepth);
  vec3 col = (uLineCol * lines * uLineI * near + uDotCol * ((dots + halo) * uDotI * mix(.2, 1., near) + specks * uSubI * near)) * fog;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const DUST_VERT = /* glsl */ `
attribute vec3 aGrid;    // u, v (cells), height above the plane (cells)
attribute float aSize;   // radius in 1080p px when in focus
attribute float aBright;
attribute float aPhase;  // 0..1 start of this particle's lifetime within the loop
uniform float uLoop;     // 0..1 position in the loop
uniform vec2 uShift;     // grid offset over one whole loop (cells)
uniform mat2 uGridToWorld;
uniform float uCell, uTile;
uniform vec2 uTileCenter;
uniform float uFocus, uAperture, uPxScale, uFogDensity, uFogStart, uIntensity, uOnlyDefocused;
varying float vBright;
varying float vR;      // radius in 1080p px
varying float vSoft;   // 0 = gaussian speck, 1 = flat bokeh disc
void main() {
  // Each particle rides with the grid for exactly one loop, fading in and out at the
  // ends of its life, then starts again where it began: every particle is periodic
  // in the loop, so the last frame flows into the first.
  float age = fract(uLoop + aPhase);
  float life = smoothstep(0., .15, age) * smoothstep(1., .85, age) / .85;
  vec2 g = aGrid.xy + uShift * age;
  g = uTileCenter + mod(g - uTileCenter + uTile * .5, uTile) - uTile * .5;
  vec2 xz = uGridToWorld * g * uCell;
  vec4 mv = viewMatrix * vec4(xz.x, aGrid.z * uCell, xz.y, 1.0);
  float depth = -mv.z;
  float coc = uAperture * abs(depth - uFocus) / max(depth, 1e-3);
  float R = sqrt(aSize * aSize + pow(coc * .5, 2.) + .25);
  float fog = exp(-uFogDensity * max(depth - uFogStart, 0.));
  // fade particles near the wrap border so nothing pops
  vec2 e = abs(g - uTileCenter) / (uTile * .5);
  float border = 1. - smoothstep(.8, 1., max(e.x, e.y));
  // motes only show in front of the focus plane, as large soft bokeh
  float oof = mix(1., 1. - smoothstep(.65, .8, depth / uFocus), uOnlyDefocused);
  vBright = aBright * uIntensity * (aSize * aSize) / (R * R) * fog * border * oof * life;
  vR = R;
  vSoft = smoothstep(1.5, 4., coc / max(aSize, .5));
  gl_PointSize = (2. * R + 2.) * uPxScale;
  gl_Position = projectionMatrix * mv;
  if (depth < .25) gl_Position = vec4(2., 2., 2., 1.); // behind / too close: cull
}
`;

export const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vBright;
varying float vR;
varying float vSoft;
void main() {
  float r = length(gl_PointCoord * 2. - 1.) * (vR + 1.); // px from centre (1080p)
  float gauss = exp(-pow(r / max(vR * .45, .4), 2.)); // ~0 at the quad edge: no square clipping
  float disc = 1. - smoothstep(vR - 1.2, vR + .4, r);
  disc *= .82 + .18 * smoothstep(vR * .55, vR, r); // slightly brighter rim, like real bokeh
  float a = mix(gauss * 3.7, disc, vSoft);
  gl_FragColor = vec4(uColor * vBright * a, 1.0);
}
`;

export const FINAL_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * .5 + .5;
  gl_Position = vec4(position.xy, 0., 1.);
}
`;

export const FINAL_FRAG = /* glsl */ `
uniform sampler2D tScene;
uniform vec3 uBgCenter, uBgEdge;   // scene-linear (pre tone map)
uniform vec2 uGlowC, uGlowR;
uniform float uExposure, uGrain, uFrame, uVignette, uBgNoise, uCompW;
uniform float uDiffuse, uDiffuseR, uHaze, uHazeY, uHazeH;
uniform vec2 uRes;
varying vec2 vUv;

float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float a = hash13(vec3(i, 1.)), b = hash13(vec3(i + vec2(1, 0), 1.)), c = hash13(vec3(i + vec2(0, 1), 1.)), d = hash13(vec3(i + vec2(1, 1), 1.));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }

vec3 RRTAndODTFit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 aces(vec3 c){
  const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  c *= 1. / 0.6;
  return clamp(OUT * RRTAndODTFit(IN * c), 0., 1.);
}
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y);                 // y from top
  vec2 q = (p - uGlowC) / uGlowR;
  float glow = exp(-dot(q, q));
  float n = (vnoise(p * vec2(3., 1.7) + 4.) - .5) * uBgNoise;
  vec3 bg = mix(uBgEdge, uBgCenter, clamp(glow + n, 0., 1.));
  // diffusion filter: part of the scene light is spread over a wide soft disc
  vec3 sc = texture2D(tScene, vUv).rgb;
  vec3 wide = vec3(0.);
  float rr = uDiffuseR * (uRes.x / 1920.);
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.39996;               // golden-angle spiral
    float r = sqrt((float(i) + .5) / 16.) * rr;
    wide += texture2D(tScene, vUv + vec2(cos(a), sin(a)) * r / uRes).rgb;
  }
  sc = mix(sc, wide / 16., uDiffuse);
  // milky haze around the horizon band veils the grid
  float band = exp(-pow((p.y - uHazeY) / uHazeH, 2.));
  sc *= 1. - uHaze * band;
  vec3 col = bg + sc;
  col = toSRGB(aces(col * uExposure));
  vec2 vc = (p - .5) * vec2(1., uRes.y / uRes.x) * 1.8;
  col *= 1. - uVignette * smoothstep(.3, 1.2, dot(vc, vc));
  // film grain (composition-space cells of 2x2 4K px) and ±1/255 dither
  vec2 cell = floor(gl_FragCoord.xy * (uCompW / uRes.x) / 2.);
  col += (hash13(vec3(cell, uFrame)) - .5) * 2. * uGrain;
  // triangular-PDF dither spanning ±1/255, identical on R, G and B so it survives the
  // RGB → limited-range YUV 4:2:0 conversion (otherwise the sky shows 8-bit contours).
  // The pattern is fixed over time: H.264 at CRF 16 discards dither that changes every frame,
  // but keeps a static one (coded once, then copied in the static sky).
  col += (hash13(vec3(gl_FragCoord.xy, 77.)) + hash13(vec3(gl_FragCoord.yx, 151.)) - 1.) / 255.;
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}
`;
