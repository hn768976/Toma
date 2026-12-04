/**
 * Fragment shader for the ribbed (fluted) glass light field.
 * Everything is a pure function of (pixel, loop phase): no state, no clock.
 */
export const FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;

uniform vec2 uRes;        // drawing-buffer size in device pixels
uniform vec2 uComp;       // composition size (3840 x 2160)
uniform float uTheta;     // 2*pi*cycles*frame/duration  (light cycle angle; loops)
uniform float uTheta1;    // 2*pi*frame/duration          (one turn per loop)
uniform float uFrame;     // integer frame, for grain
uniform vec3 uStops[5];   // palette ramp, linear RGB
uniform vec3 uAccent;     // per-flute tint colour, linear RGB
uniform float uKeyX;
uniform float uTint, uLineBottom, uTilt, uPool2, uLift, uLiftPhase, uGlow, uGlowThreshold;
uniform float uSeed;

// rib layout
uniform float uCount, uFineMul, uJitter, uFineMix, uSway;
// look
uniform float uExposure, uBlackLift, uRampGamma, uAmbient, uPoolStrength, uPoolRadius;
uniform vec2 uPoolCentre, uPoolOrbit;
uniform float uPoolPhase, uPulse, uPulsePhase, uLeftFalloff, uBottomLift;
uniform float uDiffuse, uSpecular, uShininess, uEdgeLine, uEdgeWidth, uRibJitter, uVertVar;
uniform float uGrain, uVignette, uSoftness;

// ---------- hashing (integer, deterministic on every GPU) ----------
uint pcg(uint v) {
  uint state = v * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}
float hash1(float x) {
  return float(pcg(uint(int(x) + 100000) ^ pcg(uint(uSeed)))) / 4294967295.0;
}
float hash2(vec2 p) {
  uint a = uint(int(p.x) + 100000), b = uint(int(p.y) + 100000);
  return float(pcg(a ^ pcg(b ^ pcg(uint(uSeed) + 17u)))) / 4294967295.0;
}
// smooth 2D value noise, -1..1
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash2(i), b = hash2(i + vec2(1, 0)), c = hash2(i + vec2(0, 1)), d = hash2(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
}
// loop-safe noise: the 2D sample point travels on a circle as the loop advances
float loopNoise(vec2 p, float theta, float r) {
  return vnoise(p + r * vec2(cos(theta), sin(theta)));
}

// ---------- flutes ----------
float edgeAt(float k, float jitter, float salt) { return k + (hash1(k * 7.0 + salt) - 0.5) * 2.0 * jitter; }

// returns (slope, local 0..1, cell id, distance to edge in cell widths)
vec4 flute(float s, float jitter, float salt) {
  float k = floor(s);
  float e0 = edgeAt(k, jitter, salt), e1 = edgeAt(k + 1.0, jitter, salt);
  float id = k, lo = e0, hi = e1;
  if (s < e0) { id = k - 1.0; lo = edgeAt(k - 1.0, jitter, salt); hi = e0; }
  else if (s >= e1) { id = k + 1.0; lo = e1; hi = edgeAt(k + 2.0, jitter, salt); }
  float l = clamp((s - lo) / max(hi - lo, 1e-4), 0.0, 1.0);
  // rounded flute: height = sqrt(1 - x^2) on x in (-1, 1); slope = -x / sqrt(1 - x^2), softened
  float x = l * 2.0 - 1.0;
  float slope = -x / sqrt(max(1.0 - 0.92 * x * x, 0.02));
  float edgeDist = min(l, 1.0 - l);
  return vec4(slope, l, id, edgeDist);
}

vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0) * 4.0;
  if (t < 1.0) return mix(uStops[0], uStops[1], t);
  if (t < 2.0) return mix(uStops[1], uStops[2], t - 1.0);
  if (t < 3.0) return mix(uStops[2], uStops[3], t - 2.0);
  return mix(uStops[3], uStops[4], t - 3.0);
}

vec3 toSRGB(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

// shading value of the glass at (x, y): flutes x light pool. Pure function.
float gTint; // per-flute tint amount of the last shadeAt() call
float shadeAt(float x, float y, float aspect, float th, float th1) {
  // sideways sway of the flutes' light catch (varies down the frame and over the loop)
  float sway = uSway * (0.65 * sin(6.2831853 * (0.55 * y + 0.13 * x) + th)
                      + 0.55 * loopNoise(vec2(x * 2.3, y * 1.7) + 11.0, th, 0.9)
                      + 0.25 * loopNoise(vec2(x * 5.0, y * 0.8) + 37.0, th1, 0.6));
  float s1 = x * uCount + sway;
  vec4 f1 = flute(s1, uJitter, 1.0);
  float s2 = x * uCount * uFineMul + sway * uFineMul * 0.8 + 0.37;
  vec4 f2 = flute(s2, uJitter * 0.9, 53.0);
  float slope = f1.x + uFineMix * f2.x;
  vec3 n = normalize(vec3(slope * uTilt, 0.0, 1.0));

  // light pool behind the glass, drifting on a closed path
  vec2 pc = uPoolCentre + uPoolOrbit * vec2(cos(th + uPoolPhase), sin(th + uPoolPhase));
  vec2 d = vec2((x - pc.x) * aspect, y - pc.y);
  float pool = exp(-dot(d, d) / (2.0 * uPoolRadius * uPoolRadius));
  // a second, weaker pool that wanders once per loop keeps the two cycles from looking cloned
  vec2 pc2 = vec2(0.42 + 0.18 * cos(th1 + 2.1), 0.55 + 0.2 * sin(th1 + 0.7));
  vec2 d2 = vec2((x - pc2.x) * aspect, y - pc2.y);
  pool += uPool2 * exp(-dot(d2, d2) / (2.0 * 0.28 * 0.28));

  // key light from the right (fixed direction, so the lit side of every rib is consistent)
  vec3 L = normalize(vec3(uKeyX + 0.25 * (pc.x - x), 0.0, 0.55));
  float diff = max(dot(n, L), 0.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), uShininess);

  float rib = hash1(f1.z * 3.0 + 5.0);
  float ribGain = 1.0 + uRibJitter * (rib * 2.0 - 1.0);
  float vary = 1.0 + uVertVar * loopNoise(vec2(f1.z * 0.73, y * 2.2), th, 0.8);
  float fineGain = 1.0 + 0.5 * uVertVar * loopNoise(vec2(f2.z * 0.51 + 9.0, y * 3.1), th, 0.8);
  float ew = uEdgeWidth * mix(0.45, 1.8, x); // thin crisp catch-lines on the left, broad soft ones on the right
  float edge = exp(-pow(f1.w / ew, 2.0)) * (0.6 + 0.4 * hash1(f1.z * 11.0 + 2.0));
  float edgeFine = exp(-pow(f2.w / (ew * 1.3), 2.0)) * hash1(f2.z * 13.0 + 4.0);

  float pulse = 1.0 + uPulse * cos(th - uPulsePhase);
  float globalGrad = 1.0 - uLeftFalloff * (1.0 - x) + uBottomLift * (y - 0.5);
  float illum = (uAmbient * globalGrad + uPoolStrength * pool) * pulse;
  float fl = uDiffuse * diff * ribGain * vary
           + uSpecular * spec * vary * fineGain;
  // thin catch-lights along flute edges: visible across the whole pane, only gently lit by the pool
  // screen-style combine: both line sets show, but where a fine-flute edge lines up with a main edge
  // they do not add up into one hot line (which read as a seam)
  float eMain = edge * ribGain;
  float lines = uEdgeLine * (eMain + 0.8 * edgeFine * fineGain * (1.0 - clamp(eMain, 0.0, 1.0))) * (1.0 - uLineBottom + 2.0 * uLineBottom * y);
  // magenta fringe hugging each rib edge, just outside the catch-line
  gTint = exp(-pow((f1.w - ew * 1.2) / (ew * 0.9), 2.0));
  return illum * fl + sqrt(max(illum, 0.0)) * lines;
}

void main() {
  // composition-space coordinates: identical framing at any --scale
  vec2 frag = gl_FragCoord.xy * (uComp / uRes);
  float x = frag.x / uComp.x;                 // 0..1 left -> right
  float y = 1.0 - frag.y / uComp.y;           // 0..1 top -> bottom
  float aspect = uComp.x / uComp.y;

  // soft, diffused glass: average the shading over a small horizontal kernel (7 taps)
  float shade = 0.0, wsum = 0.0, tint = 0.0;
  for (int k = -3; k <= 3; k++) {
    float fk = float(k);
    float w = exp(-0.5 * fk * fk / 2.25);
    shade += w * shadeAt(x + fk * uSoftness * mix(0.35, 1.8, x) / (uCount * 3.0), y, aspect, uTheta, uTheta1);
    tint += w * gTint;
    wsum += w;
  }
  shade = shade / wsum * uExposure;
  tint /= wsum;
  // highlights glow softly into neighbouring flutes: wide 5-tap kernel of the bright part only
  float glow = 0.0;
  for (int k = -2; k <= 2; k++) {
    float fk = float(k);
    float v = shadeAt(x + fk * 0.45 / uCount, y, aspect, uTheta, uTheta1) * uExposure;
    glow += exp(-0.5 * fk * fk) * max(v - uGlowThreshold, 0.0);
  }
  shade += uGlow * glow / 2.5;
  shade = uBlackLift + (1.0 - uBlackLift) * shade + uLift * cos(uTheta - uLiftPhase);
  shade = pow(max(shade, 0.0), uRampGamma);

  vec3 col = ramp(shade);
  // some flutes carry a coloured tint (violet in the reference), scaled to the flute's brightness
  col = mix(col, uAccent * (dot(col, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uAccent, vec3(0.2126, 0.7152, 0.0722)), 1e-4)), uTint * tint);

  // lens vignette (gentle)
  vec2 vc = vec2((x - 0.5) * aspect, y - 0.5);
  col *= 1.0 - uVignette * smoothstep(0.35, 1.15, length(vc));

  vec3 srgb = toSRGB(col);

  // film grain on a fixed 1080p-sized grid (1 px at 1080p, 2 px at 4K), faded out in pure black
  vec2 gcell = floor(frag / 2.0);
  float g = (hash2(gcell + vec2(uFrame * 131.0, uFrame * 71.0)) + hash2(gcell * 1.7 + 913.0 + uFrame) - 1.0);
  float lum = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
  srgb += g * (uGrain / 255.0) * 1.22 * smoothstep(0.0, 0.08, lum);

  // +-1/255 triangular dither against banding (not on pure black / white)
  float dth = hash2(gl_FragCoord.xy + 0.5 + uFrame * 3.0) + hash2(gl_FragCoord.yx * 1.3 + 77.0) - 1.0;
  srgb += dth / 255.0 * step(0.002, lum) * step(lum, 0.998);

  outColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
}
`;
