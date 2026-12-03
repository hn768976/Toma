import { GLSL_COMMON } from "./gl/glsl";

export const MAX_COMPONENTS = 20; // 2 families x 10 components

// Single full-frame pass. All maths in fp32 (above the half-float precision
// the banding rule asks for); one final ±1 LSB dither before 8-bit output.
export const FRAG = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;

uniform vec2 uCompRes;   // composition size (3840x2160)
uniform vec2 uBufRes;    // canvas backing size (depends on --scale)
uniform int uFrame;
uniform float uTime;     // seconds

// camera (V2 moves it; V1 = identity)
uniform vec2 uCamCenter; // world point at the screen centre (frame-width units)
uniform float uZoom;

// light components: a = (cx, cy, amp, family), b = inverse covariance (ia, ib, ic, _)
uniform vec4 uCompA[${MAX_COMPONENTS}];
uniform vec4 uCompB[${MAX_COMPONENTS}];
uniform int uCount;
uniform vec4 uFamCol[2];  // per-family colour direction (sRGB, max channel = 1)

// look
uniform float uExposure, uShoulder, uBlackPoint, uGamma;
uniform float uEnvPower;
uniform float uFlowAmt, uFlowFreq, uFlowStretch, uFlowWarp, uEvolve, uDrift;
uniform float uHiStart, uHiAmt, uVeil, uVeilStart, uGrain, uMottle;
uniform vec3 uHighlight; // linear
uniform float uPitch, uDotFill, uGap, uGapHi, uDotSoft, uDotVar, uDotWhiten, uGridFadeDark, uDotRound;
uniform float uVignette, uDither;

${GLSL_COMMON}

float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main(){
  vec2 comp = gl_FragCoord.xy * (uCompRes / uBufRes);
  comp.y = uCompRes.y - comp.y;                 // image coordinates, y down
  vec2 p = comp / uCompRes.x;                   // frame-width units
  vec2 screenC = vec2(0.5, 0.5*uCompRes.y/uCompRes.x);
  vec2 w = uCamCenter + (p - screenC)/uZoom;    // world (LED wall) position

  // flowing light: a slow, horizontally stretched, domain-warped flow field
  // nudges where the light is sampled, so edges stream instead of looking blobby
  float T = uTime*uEvolve;
  vec2 fp = vec2(w.x*uFlowStretch, w.y) * uFlowFreq + vec2(-uTime*uDrift, 0.0);
  vec2 warp = vec2(fbm(fp + vec2(T, 3.1), 7, 3), fbm(fp + vec2(-2.4, T), 13, 3));
  vec2 ws = w + uFlowWarp * warp * vec2(1.0, 0.45);
  float streak = fbm(fp*1.7 + 2.0*warp + vec2(0.0, T), 21, 4);

  float v[2]; v[0] = 0.0; v[1] = 0.0;
  for (int i=0; i<${MAX_COMPONENTS}; i++){
    if (i >= uCount) break;
    vec4 a = uCompA[i]; vec4 b = uCompB[i];
    vec2 d = ws - a.xy;
    float q = b.x*d.x*d.x + 2.0*b.y*d.x*d.y + b.z*d.y*d.y;
    float g = a.z * exp(-0.5*pow(q, uEnvPower));
    if (a.w < 0.5) v[0] += g; else v[1] += g;
  }
  vec3 lin = vec3(0.0);
  for (int k=0; k<2; k++){
    float val = v[k] * (1.0 + uFlowAmt*streak);
    // display value -> linear light through the family's colour
    lin += toLinear(clamp(uFamCol[k].rgb, 0.0, 1.0)) * pow(max(val, 0.0), uGamma);
  }
  lin *= uExposure;

  // filmic shoulder on luminance, then highlights roll toward the highlight tint
  float L = lum(lin);
  float Ld = L * (1.0 + L/(uShoulder*uShoulder)) / (1.0 + L);
  vec3 col = L > 0.0 ? lin * (Ld / L) : vec3(0.0);
  float hm = smoothstep(uHiStart, 1.0, Ld) * uHiAmt;
  col = mix(col, uHighlight * (Ld / max(lum(uHighlight), 1e-4)), hm);
  // milky veil: bright light scatters into a pale, desaturated haze
  float veil = smoothstep(uVeilStart, uVeilStart + 0.35, Ld) * uVeil;
  col = mix(col, mix(col, vec3(Ld), 0.65) + uHighlight*0.04*Ld, veil);

  // LED wall: square dots on a fixed pitch (in world space, so a camera push grows them)
  vec2 gp = w * uCompRes.x / uPitch;
  vec2 f = fract(gp) - 0.5;
  float px = (uCompRes.x / uBufRes.x) / (uPitch * uZoom); // one output pixel in grid units
  float e = max(uDotSoft, px);
  // dot shape: uDotRound blends a square emitter (0) into a round one (1)
  float dist = mix(max(abs(f.x), abs(f.y)), length(f), uDotRound);
  float dotm = smoothstep(uDotFill*0.5 + e*0.5, uDotFill*0.5 - e*0.5, dist);
  // each LED has its own fixed brightness (manufacturing variance), and lit
  // emitters read paler than the glow between them
  float ledVar = 1.0 + uDotVar*(h1(ivec3(ivec2(floor(gp)), 977)) - 0.5)*2.0;
  float Lc = lum(col);
  // bloom: in bright areas light bleeds behind the diffuser and fills the gaps
  float gap = mix(uGap, uGapHi, smoothstep(uHiStart, 0.7, Lc));
  float avg = gap + (1.0 - gap)*uDotFill*uDotFill;
  vec3 pale = mix(col, uHighlight*(Lc/max(lum(uHighlight),1e-4)), uDotWhiten*smoothstep(uHiStart, 0.8, Lc));
  col = mix(col, pale*ledVar, dotm);
  // very dim emitters are crushed: the dot texture fades out in the deepest shadows
  float gridAmt = smoothstep(0.0, uGridFadeDark, Lc);
  col *= mix(1.0, (gap + (1.0 - gap)*dotm) / avg, gridAmt);

  if (uVignette > 0.0) {
    vec2 c = (p - screenC) / screenC;
    col *= 1.0 - uVignette*smoothstep(0.4, 1.6, dot(c, c));
  }

  // faint film-like texture: fine grain + soft mottling, scaled by brightness
  // (so it vanishes in the pure-black ground)
  float gL = lum(col);
  vec2 gpx = floor(comp / 2.0);
  float grain = h1(ivec3(ivec2(gpx), uFrame + 7001)) - 0.5;
  float mottle = gnoise(comp / uCompRes.x * 90.0 + vec2(float(uFrame)*0.37, 0.0), 41);
  col *= 1.0 + (uGrain*grain + uMottle*mottle) * smoothstep(0.0, 0.03, gL);

  // black point: the dark ground is exactly #000000
  col = max(col - uBlackPoint, 0.0) / (1.0 - uBlackPoint);

  vec3 srgb = toSrgb(col);
  float m = max(srgb.r, max(srgb.g, srgb.b));
  float dth = tdither(gl_FragCoord.xy, uFrame) * uDither / 255.0 * smoothstep(0.0, 4.0/255.0, m);
  srgb = m > 0.0 ? clamp(srgb + dth, 0.0, 1.0) : vec3(0.0);
  outColor = vec4(srgb, 1.0);
}
`;
