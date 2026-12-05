import { LIGHTGRID_RING_EDGES, LIGHTGRID_RINGS } from "./lightgrid";
/**
 * GLSL for the iridescent bubble (three.js ShaderMaterial, WebGL 2).
 * 3D simplex noise: Ashima Arts / Stefan Gustavson (MIT licence).
 */
export const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm3(vec3 p){ return 0.6*snoise(p)+0.3*snoise(p*2.03+11.7)+0.1*snoise(p*4.11-5.3); }
`;

export const BUBBLE_VERT = /* glsl */ `
uniform float uTime, uWobble, uWobbleFreq, uWobbleSpeed;
varying vec3 vObj;
varying vec3 vNView;
varying vec3 vPosView;
varying vec3 vNWorld;
varying vec3 vPosWorld;
${NOISE_GLSL}
void main(){
  vec3 p = position;
  float w = snoise(p * uWobbleFreq + vec3(0.0, 0.0, uTime * uWobbleSpeed))
          + 0.5 * snoise(p * uWobbleFreq * 2.1 + vec3(7.1, 0.0, uTime * uWobbleSpeed * 1.3));
  p += normal * w * uWobble;
  vObj = position;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vPosWorld = wp.xyz;
  vNWorld = normalize(mat3(modelMatrix) * normal);
  vec4 vp = viewMatrix * wp;
  vPosView = vp.xyz;
  vNView = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * vp;
}
`;


/** light-map ring centres (measured radii) and the derived lookups, baked into the GLSL */
const RING_C = LIGHTGRID_RING_EDGES.slice(0, -1).map((e, i) => (e + LIGHTGRID_RING_EDGES[i + 1]) / 2);
const NR = LIGHTGRID_RINGS;
const glslF = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** interior light is sampled no further out than this ring centre (the outer two rings are the rim) */
const INNER_MAX = RING_C[NR - 3];
/** rim light: midway between the two outer rings */
const RIM_R = (RING_C[NR - 2] + RING_C[NR - 1]) / 2;
const GRID_GLSL: string = /* glsl */ `
const int NR = ${NR};
const float RC[${NR}] = float[${NR}](${RING_C.map(glslF).join(", ")});
// measured light map lookup: rm = radius in measured radii, a01 = angle (0 = +x, ccw)
vec3 gridAt(float rm, float a01) {
  float v = 0.0;
  if (rm >= RC[NR - 1]) v = float(NR - 1);
  else if (rm > RC[0]) {
    for (int i = 0; i < NR - 1; i++) {
      if (rm >= RC[i] && rm < RC[i + 1]) v = float(i) + (rm - RC[i]) / (RC[i + 1] - RC[i]);
    }
  }
  return texture2D(uGrid, vec2(a01, (v + 0.5) / float(NR))).rgb;
}
`;

export const BUBBLE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uCaustic, uInnerMottle, uInnerTint;
uniform float uRimPeak, uRimWidth, uRimSat, uRimMottle, uRimNorm, uSpecGain, uRimSheen, uRimGlitter;
uniform vec3 uRimHue;
uniform vec2 uFilm;         // thickness range (nm)
uniform float uFilmFlow;
uniform vec3 uLightDir[3];
uniform vec3 uLightCol[3];
uniform float uLightSize[3];
uniform vec4 uGlintP[5];     // angle (rad), half-length (rad), gain, twinkle (rad/s)
uniform float uGlintPhase[5];
uniform float uGlintGain, uGlintTint;
uniform sampler2D uGrid;     // light map for this frame: 16 sectors x 6 rings, linear RGB
uniform float uGridScale, uRimFloor, uGain, uInnerMapGain, uArcs, uArcBase, uArcGain;
uniform vec2 uRimZone;
varying vec3 vObj;
varying vec3 vNView;
varying vec3 vPosView;
varying vec3 vNWorld;
varying vec3 vPosWorld;
${NOISE_GLSL}

// thin-film interference reflectance, mean ~1 per channel
vec3 thinFilm(float dNm, float cosI) {
  float n = 1.33;
  float cosT = sqrt(max(0.0, 1.0 - (1.0 - cosI * cosI) / (n * n)));
  float opd = 2.0 * n * dNm * cosT;            // optical path difference (nm)
  vec3 lambda = vec3(650.0, 532.0, 450.0);
  return 1.0 - cos(6.283185307 * opd / lambda);
}

${GRID_GLSL}
void main(){
  vec3 V = normalize(-vPosView);
  vec3 N = normalize(vNView);
  float c = clamp(dot(N, V), 0.0, 1.0);
  float rho = sqrt(1.0 - c * c);
  vec2 q = N.xy;                                // position on the disc, bubble radii

  // film thickness swirls over the surface (object space, so it turns with a camera orbit)
  float flow = uTime * uFilmFlow;
  float th = fbm3(vObj * 1.6 + vec3(0.0, flow, flow * 0.7)) * 0.5 + 0.5;
  float dNm = mix(uFilm.x, uFilm.y, th) + 90.0 * vObj.y;   // a little thinner at the top, like a draining film
  vec3 film = thinFilm(dNm, c);

  // ---- large-scale light: the measured light map of the reference (src/lightgrid.ts) ----
  // rings x sectors per frame, interpolated in time on the CPU and bilinearly here.
  // rho is relative to the silhouette; the map is relative to the measured (glow-inclusive)
  // radius, hence uGridScale.
  float a01 = fract(atan(q.y, q.x) / 6.283185307 + 1.0);
  // the interior keeps the inner rings' light right out to the rim; the outer rings (the
  // reference's thin bright rim) light only the rim streaks, so the bright edge stays a set of
  // thin lines instead of being smeared into a wide band
  vec3 baseIn = gridAt(min(rho * uGridScale, ${glslF(INNER_MAX)}), a01);
  vec3 baseRim = gridAt(${glslF(RIM_R)}, a01);

  // ---- fine structure on top (mean ~1, so the measured light level is kept) ----
  float mottle = 1.0 + uInnerMottle * snoise(vec3(q * 1.1, uTime * 0.5) + vec3(3.1, -1.7, 0.0));
  float ang = atan(q.y, q.x);
  float c1 = snoise(vec3(cos(ang) * 0.9, sin(ang) * 0.9, rho * 2.2 + uTime * 0.18));
  float c2 = snoise(vec3(q * vec2(0.8, 2.2) + vec2(uTime * 0.12, 0.0), uTime * 0.3 + 4.0));
  float ridge = pow(1.0 - abs(c1), 2.5) * 0.8 + pow(1.0 - abs(c2), 2.5) * 0.4;
  float caustic = 1.0 + uCaustic * (ridge - 0.25) * smoothstep(0.08, 0.45, rho);
  vec3 innerTint = mix(vec3(1.0), thinFilm(mix(uFilm.x, uFilm.y, 0.5 + 0.5 * snoise(vec3(q * 0.9, uTime * 0.25))), 0.8), uInnerTint);
  vec3 innerDetail = max(mottle, 0.0) * max(caustic, 0.2) * innerTint;
  // glossy crescent reflections: thin, broken arcs along the circumference in the outer part of
  // the interior over a slightly darker base (mean ~1, so the measured light level is kept)
  float cr = snoise(vec3(cos(ang) * 0.75, sin(ang) * 0.75, rho * 5.5 - uTime * 0.2));
  float arcsIn = pow(max(cr, 0.0), 1.3);
  float wArc = smoothstep(0.5, 0.82, rho) * uArcs;
  innerDetail *= mix(1.0, uArcBase + uArcGain * arcsIn, wArc);
  // a slightly darker gap just inside the rim, so the film edge reads as a separate thin shell
  innerDetail *= 1.0 - 0.18 * exp(-0.5 * pow((rho - 0.8) / 0.045, 2.0));

  // rim: streaky, smeared film strands (the reference's doubled, swirling edge). Eight thin
  // strands from just inside the silhouette in to about 0.83 R; each wanders slowly in radius
  // (so strands cross, merge and double), is gated into long arcs and changes film colour along
  // its length. The inner ones are the faint crescent reflections inside the edge.
  vec3 strands = vec3(0.0);
  for (int k = 0; k < 8; k++) {
    float fk = float(k);
    vec3 ca = vec3(cos(ang), sin(ang), 0.0);
    float wander = snoise(ca * 0.8 + vec3(fk * 2.9, -fk * 1.7, uTime * 0.15 + fk * 2.1));
    float gate = pow(max(snoise(ca * 1.2 + vec3(-fk * 3.3, fk * 4.1, uTime * 0.2 + flow * 0.5)) + 0.12 - 0.03 * fk, 0.0), 1.2) * 2.4;
    float r0 = uRimPeak + 0.008 - fk * 0.022 + 0.02 * wander;
    float wdt = uRimWidth * (0.08 + 0.025 * fk);
    float line = exp(-0.5 * pow((rho - r0) / wdt, 2.0)) * gate * (k < 5 ? 1.0 - 0.1 * fk : 0.25);
    vec3 col = mix(vec3(1.0), thinFilm(mix(uFilm.x, uFilm.y, fract(0.37 * fk + 0.5 + 0.4 * wander)), 0.45), uRimSat);
    float fine = 0.55 + 0.9 * pow(max(snoise(vec3(ca.xy * 4.0, rho * 90.0 + fk * 7.0 + uTime * 0.3)), 0.0), 0.8);
    strands += line * col * fine;
  }
  // strength varies in long arcs around the circle (not in spots)
  vec3 rp = vec3(cos(ang) * 0.9, sin(ang) * 0.9, uTime * 0.22 + flow);
  float around = 0.12 + uRimMottle * 2.0 * pow(max(snoise(rp), 0.0) + 0.5 * max(snoise(rp * 1.7 + vec3(4.0, -2.0, 0.0)), 0.0), 1.2);
  // a soft, smeared sheen under the strands, about a tenth of the radius wide, mostly pale
  vec3 sheenCol = mix(vec3(1.0), thinFilm(mix(uFilm.x, uFilm.y, 0.5 + 0.5 * snoise(rp * 0.7 + vec3(2.0, 0.0, 5.0))), 0.4), uRimSat * 0.4);
  vec3 sheen = uRimSheen * exp(-0.5 * pow((rho - (uRimPeak - 0.035)) / 0.03, 2.0)) * sheenCol;
  // glitter: many small, elongated bright glints along the band (the reference's sparkly, caustic
  // rim). High-frequency noise stretched along the circle, kept only at its peaks.
  float gl1 = snoise(vec3(cos(ang) * 6.0, sin(ang) * 6.0, rho * 75.0 + uTime * 0.9));
  float gl2 = snoise(vec3(cos(ang) * 9.0, sin(ang) * 9.0, rho * 110.0 - uTime * 1.3 + 9.0));
  float glit = pow(max(gl1, 0.0), 3.0) + 0.7 * pow(max(gl2, 0.0), 3.0);
  float glBand = smoothstep(0.86, 0.92, rho) * (1.0 - smoothstep(0.985, 1.0, rho));
  vec3 glitCol = mix(vec3(1.0), thinFilm(mix(uFilm.x, uFilm.y, 0.5 + 0.5 * gl2), 0.5), 0.35);
  vec3 rimCol = (strands + sheen + uRimGlitter * glit * glBand * glitCol) * around * uRimHue;
  // hot cores go white
  float hot = dot(rimCol, vec3(0.333));
  rimCol = mix(rimCol, vec3(hot), smoothstep(1.0, 2.2, hot) * 0.5);
  vec3 rimTint = mix(vec3(1.0), film, uRimSat * 0.5);
  float wr = smoothstep(uRimZone.x, uRimZone.y, rho);
  // the strands sit on top of the interior/rim hand-off, so the inner crescents show inside it
  vec3 lit = mix(baseIn * innerDetail * uInnerMapGain, baseRim * uRimFloor * rimTint, wr)
           + baseRim * uRimNorm * rimCol;

  // ---- reflections of the studio lights in the film ----
  vec3 Vw = normalize(cameraPosition - vPosWorld);
  vec3 Nw = normalize(vNWorld);
  vec3 R = reflect(-Vw, Nw);
  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(Nw, Vw), 0.0, 1.0), 5.0);
  vec3 spec = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float a = 1.0 - dot(R, normalize(uLightDir[i]));
    spec += uLightCol[i] * exp(-a / (uLightSize[i] * uLightSize[i]));
  }
  spec *= mix(vec3(1.0), film, 0.05) * (0.35 + 0.65 * fres) * uSpecGain;

  // crisp glints: short hot streaks on the rim, sharper and narrower than the rim band
  float glint = 0.0;
  float gband = exp(-0.5 * pow((rho - (uRimPeak - 0.01)) / (uRimWidth * 0.5), 2.0));
  for (int i = 0; i < 5; i++) {
    float ga = uGlintP[i].x + 0.35 * sin(uTime * 0.3 * uGlintP[i].w + uGlintPhase[i]);
    float da = atan(sin(ang - ga), cos(ang - ga));
    float along = exp(-0.5 * pow(da / uGlintP[i].y, 2.0));
    float tw = 0.45 + 0.55 * max(sin(uTime * uGlintP[i].w + uGlintPhase[i]), 0.0);
    glint += along * uGlintP[i].z * tw;
  }
  glint *= gband;
  spec += glint * uGlintGain * mix(vec3(1.0), film, uGlintTint);

  gl_FragColor = vec4(lit * uGain + spec, 1.0);
}
`;

/**
 * soft fringe just outside the silhouette: a slightly larger, additive shell that carries the
 * rim's measured light a little past the edge (the reference's edge is feathered and smeared,
 * not a hard CG outline)
 */
export const HALO_FRAG = /* glsl */ `
uniform float uTime, uHaloScale, uHaloW, uHaloGain;
uniform vec3 uHaloTint;
uniform sampler2D uGrid;
varying vec3 vObj;
varying vec3 vNView;
varying vec3 vPosView;
varying vec3 vNWorld;
varying vec3 vPosWorld;
${NOISE_GLSL}
${GRID_GLSL}
void main(){
  vec3 V = normalize(-vPosView);
  vec3 N = normalize(vNView);
  float c = clamp(dot(N, V), 0.0, 1.0);
  float r = sqrt(1.0 - c * c) * uHaloScale;          // radius in bubble radii
  vec2 q = N.xy;
  float a01 = fract(atan(q.y, q.x) / 6.283185307 + 1.0);
  vec3 rimLight = gridAt(${glslF(RIM_R)}, a01);
  float ang = atan(q.y, q.x);
  float smear = 0.5 + 0.9 * max(snoise(vec3(cos(ang) * 2.0, sin(ang) * 2.0, uTime * 0.3)), 0.0);
  float f = smoothstep(0.93, 0.99, r) * exp(-max(r - 0.99, 0.0) / uHaloW)
          * (1.0 - smoothstep(uHaloScale - 0.03, uHaloScale, r));
  gl_FragColor = vec4(rimLight * uHaloTint * f * smear * uHaloGain, 1.0);
}
`;

/** final pass (after OutputPass, sRGB): grain + dither on lit pixels, exact black elsewhere */
export const FINISH_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uFrame, uGrain, uDither, uBlack, uSoft, uShoulder, uSat;
uniform vec2 uRes;
varying vec2 vUv;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float rnd(uvec3 p){ return float(pcg(p.x+pcg(p.y+pcg(p.z))))/4294967295.0; }
void main(){
  // lens softness: separable-equivalent 2D gaussian, 5x5 taps
  vec4 c = vec4(0.0); float ws = 0.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 o = vec2(float(i), float(j)) * 0.5 * uSoft / uRes;
    float w = exp(-0.5 * float(i * i + j * j) * 0.25);
    c += w * texture2D(tDiffuse, vUv + o); ws += w;
  }
  c /= ws;
  // saturation (around luma), before the shoulder
  float ly = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  c.rgb = max(ly + (c.rgb - ly) * uSat, 0.0);
  // highlight shoulder on the max channel, hue-preserving: values above uShoulder roll off
  // toward 1 while the channel ratios are kept, so bright cyan stays cyan; only energy far
  // beyond 1 bleeds a little toward white
  float k = 1.0 - uShoulder;
  float mx = max(max(c.r, c.g), c.b);
  float mr = mx > uShoulder ? uShoulder + k * (1.0 - exp(-(mx - uShoulder) / k)) : mx;
  c.rgb *= mx > 1e-6 ? mr / mx : 1.0;
  float spill = mx - 1.0;
  c.rgb = mix(c.rgb, vec3(mr), clamp(spill * 0.2, 0.0, 0.45));
  float m = max(c.r, max(c.g, c.b));
  if (m < uBlack) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  uvec3 p = uvec3(uint(gl_FragCoord.x), uint(gl_FragCoord.y), uint(uFrame));
  float g = (rnd(p) + rnd(p + uvec3(0u,0u,7919u)) + rnd(p + uvec3(0u,0u,104729u)) - 1.5) * 2.0;
  float d = rnd(p + uvec3(0u,0u,15485863u)) - rnd(p + uvec3(0u,0u,32452843u));
  float fade = smoothstep(uBlack, 0.08, m);       // grain fades out toward black
  c.rgb += fade * (g * uGrain + d * uDither);
  gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), 1.0);
}
`;
