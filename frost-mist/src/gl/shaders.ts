// GLSL ES 3.00 (WebGL 2). All noise is hash-based (no sin-hash), so results are
// identical on every frame of a given machine/driver.

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const COMMON = /* glsl */ `
precision highp float;
// Dave Hoskins "hash without sine"
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec3 hash33(vec3 p3){ p3 = fract(p3 * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yxx) * p3.zyx); }

// 2D gradient noise, quintic fade, range ~[-0.7, 0.7]
float gnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = dot(hash22(i) * 2. - 1., f);
  float b = dot(hash22(i + vec2(1, 0)) * 2. - 1., f - vec2(1, 0));
  float c = dot(hash22(i + vec2(0, 1)) * 2. - 1., f - vec2(0, 1));
  float d = dot(hash22(i + vec2(1, 1)) * 2. - 1., f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// 3D gradient noise
float gnoise3(vec3 p){
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define G(o) dot(hash33(i + o) * 2. - 1., f - o)
  float n000 = G(vec3(0,0,0)), n100 = G(vec3(1,0,0)), n010 = G(vec3(0,1,0)), n110 = G(vec3(1,1,0));
  float n001 = G(vec3(0,0,1)), n101 = G(vec3(1,0,1)), n011 = G(vec3(0,1,1)), n111 = G(vec3(1,1,1));
  #undef G
  return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
             mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}
const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p, int oct){ float s = 0., a = .5; for (int i = 0; i < 8; i++){ if (i >= oct) break; s += a * gnoise(p); p = ROT * p + 17.3; a *= .5; } return s; }
vec3 srgb2lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 lin2srgb(vec3 c){ return pow(max(c, 0.), vec3(1. / 2.2)); }
`;

/**
 * Pass 1 (rendered once per browser tab): the static ice surface.
 * Crinkled relief = domain-warped ridged noise at several scales, lit by a soft
 * key light. Output in display (sRGB) values into a half-float texture.
 */
export const ICE_FRAG = /* glsl */ `#version 300 es
${COMMON}
uniform vec2 uRes;
uniform float uScale, uWarp, uSharp, uFine, uLayout, uLayoutNoise;
uniform float uPoolAmount;
uniform float uDiffuse, uSpec, uSpecPow, uRelief, uFrost, uPool, uCreaseLines, uDirectional, uRipple, uFlecks, uEdge;
uniform vec3 uLight, uLightCol;
uniform vec3 uDeep, uMid, uPale, uRidge;
uniform float uVeins, uVeinWidth, uAniso, uAngle, uStreaks, uCrinkle, uCrinkleScale;
out vec4 outColor;

mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// the ice grows in elongated crystals: rotate so x runs along the grain, then stretch
vec2 grain2(vec2 p){ return (rot2(uAngle) * p) * vec2(1. / uAniso, 1.); }

float ridged(vec2 p, int oct){
  float s = 0., a = .5, w = 1.;
  for (int i = 0; i < 7; i++){
    if (i >= oct) break;
    float n = 1. - abs(gnoise(p) * 1.8);
    n = pow(clamp(n, 0., 1.), uSharp * 3.);
    s += a * n * w;
    w = clamp(n * 1.6, 0.3, 1.);
    p = ROT * p + 5.1; a *= .5;
  }
  return s;
}
// Voronoi crease: distance to the nearest cell edge (F2 - F1). Gives angular facets.
float crease(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float f1 = 8., f2 = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(x, y);
    vec2 o = hash22(i + g);
    float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return f2 - f1;
}
// thin, crisp, bright crystal veins at four scales (frost feathers and hairline cracks).
// e = one 1080p pixel in ice units, so the lines stay 1-2 px wide at any scale.
float veins(vec2 p, vec2 w, float e){
  vec2 a = grain2(p + w * .9);
  float v = 0., amp = 1., sc = 1.3;
  for (int i = 0; i < 4; i++){
    // straight-edged cell borders give angular, crystalline lines (not smooth noodles)
    float n = crease(a * sc + float(i) * 7.31);
    float wid = uVeinWidth * e * sc * 2.2;              // ~line width in cell units
    float line = 1. - smoothstep(0., wid, n);
    float keep = smoothstep(-.05, .35, gnoise(a * sc * .45 + float(i) * 3.7 + 11.)); // broken, not a net
    v = max(v, amp * line * keep);
    a = rot2(.42) * a * 1.05 + 1.7;                     // branch off at an angle, like feathers
    sc *= 2.15; amp *= .78;
  }
  return v;
}

// thin bright lines along the two largest crease layers (glassy edges)
float creaseLines(vec2 p){
  vec2 q = vec2(fbm(p * .5, 4), fbm(p * .5 + vec2(5.2, 1.3), 4));
  vec2 c = p + uWarp * q;
  float l = 1. - smoothstep(.0, .045, crease(c * 1.3));
  mat2 R = mat2(.8, .6, -.6, .8);
  c = R * c * 1.9 + vec2(3.7, 1.1) + .25 * vec2(fbm(c * 2.1, 2), fbm(c * 2.1 + 4., 2));
  l = max(l, .7 * (1. - smoothstep(.0, .06, crease(c * 1.3))));
  return l;
}
// relief height at p (ice units): layered, warped Voronoi creases (crumpled sheet)
// at four scales/orientations + a small amount of wavy ridged noise (refraction lines).
float height(vec2 p){
  vec2 q = vec2(fbm(p * .5, 4), fbm(p * .5 + vec2(5.2, 1.3), 4));
  vec2 w = p + uWarp * q;
  float h = 0., a = 1.;
  mat2 R = mat2(.8, .6, -.6, .8);
  vec2 c = w;
  for (int i = 0; i < 4; i++){
    float s = 1. - smoothstep(0., .5, crease(c * 1.3));   // 1 on the crease, 0 in facet centres
    h += a * (1. - crease(c * 1.3) * 1.4) ;
    h -= a * .0 * s;
    c = R * c * 1.9 + vec2(3.7, 1.1) + .25 * vec2(fbm(c * 2.1, 2), fbm(c * 2.1 + 4., 2));
    a *= .5;
  }
  float wav = ridged(w * 1.1 + 11.0, 4);
  return h * .55 + uFine * wav;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;          // 0..1, y up
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x, uv.y / aspect) * uScale;
  float e = uScale / 1920.0;                 // fixed epsilon: one 1080p pixel
  vec2 ps = rot2(-uAngle) * grain2(p) ;       // relief also stretched along the grain
  float h = height(ps);
  float hx = height(rot2(-uAngle) * grain2(p + vec2(e, 0.))) - h;
  float hy = height(rot2(-uAngle) * grain2(p + vec2(0., e))) - h;
  vec3 N = normalize(vec3(-hx / e * .03 * uRelief, -hy / e * .03 * uRelief, 1.));
  vec3 L = normalize(uLight);
  float difDir = dot(N, L) - L.z;            // raking part (directional)
  float slope = length(N.xy);                 // refraction-like part (no direction)
  float dif = mix(-slope * .55 + .03, difDir, uDirectional);
  vec3 H = normalize(L + vec3(0, 0, 1));
  float spec = pow(max(dot(N, H), 0.), uSpecPow);
  float ridgeLine = smoothstep(.70, 1.05, h);   // crests of the crinkles glow white

  // large scale layout: deep blue pool lower-left, a band lower-right, bright centre/top
  float lay = fbm(p * .14 + vec2(2.1, 7.5), 4) * uLayoutNoise * 2.;
  lay += .5 - length((uv - vec2(.04, .16)) * vec2(1., 1.5)) * .95;
  lay += .28 * exp(-pow(length((uv - vec2(.95, .28)) * vec2(1.4, 2.2)), 2.) * 3.);
  lay -= .25 * exp(-pow(length((uv - vec2(.5, .62)) * vec2(1.2, 1.8)), 2.) * 3.);
  float deep = clamp(lay * uLayout + .15, 0., 1.);

  // big soft frosty patches baked into the ice (bright, low detail), centre-weighted
  float frost = fbm(p * .3 + vec2(9.1, 3.7), 5) * 1.6 + .15;
  frost += .12 * smoothstep(.45, 1., uv.y);
  // soft bright pool slightly right of centre (where the light comes through)
  vec2 pc = (uv - vec2(.56, .53)) * vec2(1., .62);
  float pool = exp(-dot(pc, pc) / (uPool * uPool));
  frost += uPoolAmount * pool;
  frost = smoothstep(-.25, .95, frost) * uFrost;   // soft-edged, not blotches
  // edges darker (corners sit ~15% below centre in the reference)
  vec2 vc = (uv - vec2(.52, .58)) * vec2(1., .75);
  float edge = smoothstep(.12, .55, length(vc));

  // fine refractive ripples and tiny specular flecks at two smaller scales
  vec2 rp = p * 26. + 1.5 * vec2(fbm(p * 5.1, 3), fbm(p * 5.1 + 9., 3));
  float ripple = gnoise(rp) * .6 + gnoise(rp * 2.3 + 4.) * .3;
  vec2 fc = floor(p * 38.); vec2 ff = fract(p * 38.) - .5;
  vec2 fo = hash22(fc) - .5;
  float fleck = step(.86, hash12(fc + 7.)) * exp(-dot(ff - fo * .6, ff - fo * .6) * 140.);
  float calm = (1. - frost * .45) * (1. - .3 * smoothstep(.5, 1., uv.y));              // frosty patches are smoother
  // soft refraction streaks along the grain (the blurred layer under the surface)
  vec2 gs = grain2(p);
  float streak = fbm(gs * vec2(1.2, 3.4) + vec2(4.4, 1.9), 5);
  vec2 wq = vec2(fbm(p * .5, 3), fbm(p * .5 + 3.3, 3));
  float vn = veins(p, wq, e);
  // dense fine crinkles: sharp ridged noise along the grain, a bright crest with a dark
  // crease beside it, 5-30 px across (the crumpled-cellophane detail of real frost)
  vec2 cq = gs * uCrinkleScale + 1.3 * vec2(fbm(p * 1.7, 3), fbm(p * 1.7 + 6.1, 3));
  float c1 = 1. - abs(gnoise(cq)); c1 = pow(c1, 6.);
  float c2 = 1. - abs(gnoise(rot2(.6) * cq * 2.3 + 5.)); c2 = pow(c2, 8.);
  float c1s = 1. - abs(gnoise(cq + vec2(.06, .03))); c1s = pow(c1s, 6.);
  float crink = (c1 - c1s) * 1.4 + (c1 + .6 * c2) * .5 - .18;
  float tone = .6 + crink * uCrinkle * (1. - frost * .4) + streak * uStreaks + ripple * uRipple * calm + dif * uDiffuse * 3. * calm + (h - .55) * .18 * calm - deep * .7 - edge * uEdge;
  tone = mix(tone, .94, frost * (1. - deep));   // frost never fills the deep pool
  tone += pool * .12 * uPoolAmount;
  tone = clamp(tone, 0., 1.);
  vec3 col = tone < .5 ? mix(uDeep, uMid, tone * 2.) : mix(uMid, uPale, tone * 2. - 1.);
  // glassy highlights: thin bright crests, softened inside frosty patches
  float hl = clamp(spec * uSpec + ridgeLine * .55 + creaseLines(p) * uCreaseLines * (.4 + .6 * max(dif * 6., 0.)), 0., 1.) * (1. - frost * .5);
  col = mix(col, uRidge * uLightCol, hl);
  col = mix(col, uRidge, fleck * uFlecks);
  // crisp crystal veins on top (bright, thin; dimmer where the frost is thick)
  col = mix(col, uRidge, clamp(vn * uVeins * (1. - frost * .35), 0., 1.));
  outColor = vec4(col, 1.);
}
`;

export const MAX_SPARKLES = 64;

/** Pass 2 (every frame): ice + mist + sparkles + vignette + grain + dither. */
export const MAIN_FRAG = /* glsl */ `#version 300 es
${COMMON}
uniform sampler2D uIce;
uniform sampler2D uGuide; // coarse mist density (0..1), smoothly filtered
uniform vec2 uGuideSize;
uniform float uMistGuide, uMistThreshold, uMistAdd, uVeil, uSoften;
uniform vec2 uRes;
uniform float uFrame, uTime;
uniform float uMistScale, uMistSoft, uMistOpacity, uMistDetail, uMistZ;
uniform vec2 uMistDrift;
uniform vec3 uMist, uSparkCol;
uniform vec4 uSpark[${MAX_SPARKLES}]; // x, y (uv), arm length (frac of width), intensity
uniform int uSparkCount;
uniform int uIceOnly;
uniform float uArmW, uCore, uHalo, uHaloSize, uSparkOpacity;
uniform float uShoulder;
uniform float uExposure, uBlack, uWhite, uContrast, uVignette, uGrain, uGrainCell, uCompW;
out vec4 outColor;

float mistField(vec2 uv){
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x, uv.y / aspect) * uMistScale + uMistDrift;
  // billowing: 3D noise with time as the third axis + slow domain warp
  vec3 q = vec3(p, uMistZ);
  vec2 w = vec2(gnoise3(q * .7 + vec3(3.1, 0, 0)), gnoise3(q * .7 + vec3(0, 5.3, 1.7)));
  vec3 r = vec3(p + w * .55, uMistZ);
  float s = 0., a = .5;
  for (int i = 0; i < 6; i++){
    float amp = i < 3 ? a : a * (uMistDetail * 2.);
    s += amp * gnoise3(r);
    r = vec3(ROT * r.xy + 7.1, r.z * 1.35 + 2.3);
    a *= .5;
  }
  return s; // ~[-0.6, 0.6]
}

float sparkle(vec2 d, float L, float px){
  // d in frame-width units; arms along the diagonals (an X), tapering to the tips
  vec2 r = mat2(.7071, .7071, -.7071, .7071) * d;
  float rr = length(d);
  float w = uArmW;
  float wa = max(w, px * .7);
  float k = w / wa; // keep energy when the arm is thinner than a pixel
  float t1 = clamp(1. - abs(r.x) / L, 0., 1.);
  float t2 = clamp(1. - abs(r.y) / L, 0., 1.);
  float wa1 = wa * (.35 + .65 * t1), wa2 = wa * (.35 + .65 * t2);
  float a1 = pow(t1, 1.6) * exp(-(r.y * r.y) / (wa1 * wa1));
  float a2 = pow(t2, 1.6) * exp(-(r.x * r.x) / (wa2 * wa2));
  float core = exp(-pow(rr / max(L * .07, px * .8), 2.));
  float halo = exp(-pow(rr / (L * uHaloSize), 2.)) * uHalo;
  float win = 1. - smoothstep(.8 * L, 1.05 * L, max(abs(d.x), abs(d.y)) * .7071 + rr * .3);
  return ((a1 + a2) * k + core * uCore + halo) * win;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  // slightly diffused ice (the reference is soft, like looking through frosted glass)
  ivec2 ip = ivec2(gl_FragCoord.xy);
  ivec2 mx = ivec2(uRes) - 1;
  int r = max(1, int(floor(uSoften * uRes.x / 1920. + .5)));
  vec3 col = vec3(0.); float wsum = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    float w = (x == 0 && y == 0) ? 4. : (x == 0 || y == 0) ? 2. : 1.;
    col += w * texelFetch(uIce, clamp(ip + ivec2(x, y) * r, ivec2(0), mx), 0).rgb; wsum += w;
  }
  col /= wsum;

  if (uIceOnly == 1) { outColor = vec4(col, 1.); return; }
  // mist: soft white clouds over the ice
  float m = mistField(uv);
  // where the mist gathers follows the guide; the noise gives it cloud shapes
  vec2 gp = uv * uGuideSize + .5; // guide rows are uploaded bottom-up
  vec2 gi = floor(gp), gf = fract(gp);
  gf = gf * gf * (3. - 2. * gf);
  float g = texture(uGuide, (gi + gf - .5) / uGuideSize).r;
  float th = uMistThreshold - g * uMistGuide;
  float cov = smoothstep(th - uMistSoft * .5, th + uMistSoft * .5, m);
  // part veil (lowers contrast), part additive glow (keeps the ice visible through it)
  col = mix(col, uMist, cov * uMistOpacity) + uMist * cov * uMistAdd;

  // even milky veil over everything
  col = mix(col, uMist, uVeil);

  // sparkles (additive light)
  float aspect = uRes.x / uRes.y;
  float px = 1. / uRes.x;
  vec2 pw = vec2(uv.x, uv.y / aspect);
  float sp = 0.;
  for (int i = 0; i < ${MAX_SPARKLES}; i++){
    if (i >= uSparkCount) break;
    vec4 s = uSpark[i];
    if (s.w <= 0.) continue;
    vec2 d = pw - vec2(s.x, s.y / aspect);
    if (abs(d.x) > s.z * 1.2 || abs(d.y) > s.z * 1.2) continue;
    sp += sparkle(d, s.z, px) * s.w;
  }
  col += uSparkCol * sp * uSparkOpacity;

  // exposure / tone
  col = (col - uBlack) / (uWhite - uBlack) * uExposure;
  col += (col - .85) * (uContrast - 1.);
  // soft highlight shoulder: rolls off towards white instead of clipping flat
  col = mix(col, uShoulder + (1. - uShoulder) * (1. - exp(-(col - uShoulder) / (1. - uShoulder))), step(uShoulder, col));
  float l;

  // vignette (elliptical, soft)
  vec2 vc = (uv - .5) * vec2(1., 1. / aspect) * 1.8;
  col *= 1. - uVignette * smoothstep(.35, 1.25, dot(vc, vc));

  // film grain: hash of composition-space cell + frame, faded out at pure white/black
  vec2 cell = floor(gl_FragCoord.xy * (uCompW / uRes.x) / uGrainCell);
  float gn = hash13(vec3(cell, uFrame)) - .5;
  l = dot(clamp(col, 0., 1.), vec3(.2126, .7152, .0722));
  col += gn * uGrain * 2. * smoothstep(0., .08, l) * smoothstep(1., .995, l);

  // ±1/255 dither against banding (output pixel based)
  col += (hash13(vec3(gl_FragCoord.xy, uFrame + 91.)) - .5) / 255.;
  outColor = vec4(clamp(col, 0., 1.), 1.);
}
`;
