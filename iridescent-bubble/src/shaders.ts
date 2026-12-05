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

export const BUBBLE_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uInner;        // linear interior light colour (already flicker-scaled)
uniform vec3 uRim;          // linear rim colour (already flicker-scaled)
uniform vec2 uSpot;         // inner light spot offset, bubble radii, view space (+x right, +y up)
uniform float uShade, uRimDir, uCaustic, uSpotWhite, uSpotWhiteR;
uniform float uInnerEdgeLift, uSpotAmount, uSpotScale, uSpotRadius, uInnerMottle, uInnerTint, uInnerNorm;
uniform float uRimPeak, uRimWidth, uRimSat, uRimMottle, uRimNorm, uSpecGain;
uniform vec2 uFilm;         // thickness range (nm)
uniform float uFilmFlow;
uniform vec3 uLightDir[3];
uniform vec3 uLightCol[3];
uniform float uLightSize[3];
uniform vec4 uGlintP[5];     // angle (rad), half-length (rad), gain, twinkle (rad/s)
uniform float uGlintPhase[5];
uniform float uGlintGain, uGlintTint;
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

  // ---- interior light ----
  float shape = (1.0 + uInnerEdgeLift * pow(rho, 4.0));
  vec2 dq = q - uSpot;
  float spot = 1.0 + uSpotAmount * uSpotScale * exp(-dot(dq, dq) / (2.0 * uSpotRadius * uSpotRadius));
  // the side facing away from the highlight is darker (reads as a lit, rounded volume)
  float sl = length(uSpot);
  float away = sl > 1e-3 ? dot(q, -uSpot / sl) : 0.0;
  spot *= 1.0 - uShade * smoothstep(-0.6, 1.0, away) * min(sl * 2.5, 1.0);
  float mottle = 1.0 + uInnerMottle * snoise(vec3(q * 1.1, uTime * 0.5) + vec3(3.1, -1.7, 0.0));
  vec3 innerTint = mix(vec3(1.0), thinFilm(mix(uFilm.x, uFilm.y, 0.5 + 0.5 * snoise(vec3(q * 0.9, uTime * 0.25))), 0.8), uInnerTint);
  // streaky caustics: ridged noise stretched along arcs around the centre
  float ang = atan(q.y, q.x);
  // long arcs: low frequency around the circumference, higher across it
  float c1 = snoise(vec3(cos(ang) * 0.9, sin(ang) * 0.9, rho * 2.2 + uTime * 0.18));
  float c2 = snoise(vec3(q * vec2(0.8, 2.2) + vec2(uTime * 0.12, 0.0), uTime * 0.3 + 4.0));
  float ridge = pow(1.0 - abs(c1), 2.5) * 0.8 + pow(1.0 - abs(c2), 2.5) * 0.4;
  // faded out near the centre, where the arc coordinates pinch
  float caustic = 1.0 + uCaustic * (ridge - 0.25) * smoothstep(0.08, 0.45, rho);
  vec3 inner = uInner * uInnerNorm * shape * spot * max(mottle, 0.0) * max(caustic, 0.2) * innerTint;
  // white specular core of the highlight (clips like the reference's hot spot), stretched
  // along the caustic streaks so it is not a perfect disc
  // broad, irregular wash rather than a disc: the offset is warped by slow noise
  // glassy reflection: a smooth wash stretched along the circumference (tangential), not a cloud
  vec2 sd = sl > 1e-3 ? uSpot / sl : vec2(1.0, 0.0);
  vec2 dl = vec2(dot(dq, sd), dot(dq, vec2(-sd.y, sd.x)));
  float wcore = exp(-0.5 * (dl.x * dl.x / (uSpotWhiteR * uSpotWhiteR) + dl.y * dl.y / (1.6 * uSpotWhiteR * uSpotWhiteR)));
  // its strength follows the current light level with a saturating curve: a faint wash in dark
  // moments, never a clipped plateau in bright ones
  float keyL = dot(uInner, vec3(0.2126, 0.7152, 0.0722));
  // tinted by the key colour (hot cyan/blue, not neutral white) so the shoulder clips it
  vec3 keyHue = uInner / max(max(uInner.r, uInner.g), max(uInner.b, 1e-4));
  inner += mix(keyHue, vec3(0.8, 1.0, 1.0), 0.35) * uSpotWhite * keyL / (keyL + 0.08) * uSpotScale * wcore * smoothstep(0.0, 0.25, sl);

  // ---- iridescent rim: a crisp main line plus thinner, broken, wavy arcs just inside it
  // (overlapping reflections of the film, so the silhouette reads doubled and streaky) ----
  float ra0 = atan(q.y, q.x);
  vec3 wp = vec3(cos(ra0) * 1.3, sin(ra0) * 1.3, uTime * 0.25);
  float w2 = snoise(wp + vec3(7.0, 1.0, 0.0)), w3 = snoise(wp * 1.4 + vec3(-3.0, 5.0, 2.0));
  float g2 = pow(max(snoise(wp * 1.7 + vec3(1.0, 9.0, 0.0)) + 0.15, 0.0), 1.2) * 1.6;
  float g3 = pow(max(snoise(wp * 2.1 + vec3(-6.0, 2.0, 3.0)) + 0.05, 0.0), 1.2) * 1.6;
  float band = exp(-0.5 * pow((rho - uRimPeak) / (uRimWidth * 0.6), 2.0))
             + 0.85 * g2 * exp(-0.5 * pow((rho - (uRimPeak - 0.03 + 0.012 * w2)) / (uRimWidth * 0.32), 2.0))
             + 0.6 * g3 * exp(-0.5 * pow((rho - (uRimPeak - 0.065 + 0.018 * w3)) / (uRimWidth * 0.3), 2.0));
  float inside = exp(-0.5 * pow((rho - uRimPeak) / (uRimWidth * 3.2), 2.0)) * 0.1; // wider soft shoulder
  float ra = atan(q.y, q.x);
  vec3 rp = vec3(cos(ra) * 1.6, sin(ra) * 1.6, uTime * 0.22 + flow);
  float st = max(snoise(rp), 0.0) + 0.6 * max(snoise(rp * 2.3 + vec3(4.0, -2.0, 0.0)), 0.0);
  float around = 0.45 + uRimMottle * 1.8 * pow(st, 1.3);
  // a little brighter on the upper right, like the reference's key reflection
  around *= 1.0 + 0.35 * dot(normalize(q + 1e-5), vec2(0.6, 0.8));
  // the hottest streaks go white (specular), the rest keep the film colour
  vec3 rimTint = mix(mix(vec3(1.0), film, uRimSat), vec3(1.35), smoothstep(0.6, 1.9, around));
  float toward = sl > 1e-3 ? dot(normalize(q + 1e-5), uSpot / sl) : 0.0;
  float dirGain = mix(1.0, 0.35 + 1.3 * smoothstep(-0.6, 0.9, toward), uRimDir * min(sl * 2.0, 1.0));
  // broken rim: gated so some stretches fade almost to nothing, others sparkle
  vec3 rim = uRim * uRimNorm * (band + inside) * max(around, 0.05) * dirGain * rimTint;
  // inner refraction arcs: a second, broken, smeared band a little inside the rim
  float arcBand = exp(-0.5 * pow((rho - (uRimPeak - 0.11 + 0.02 * w2)) / (uRimWidth * 0.45), 2.0));
  float arcs = pow(max(snoise(vec3(cos(ra) * 2.4, sin(ra) * 2.4, uTime * 0.3 - flow + 2.0)), 0.0), 1.4);
  rim += uRim * uRimNorm * 0.55 * arcBand * arcs * mix(vec3(1.0), film, uRimSat * 0.6) * dirGain;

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
  spec *= film * fres * uSpecGain;

  // crisp glints: short hot streaks on the rim, sharper and narrower than the rim band
  float glint = 0.0;
  float gband = exp(-0.5 * pow((rho - (uRimPeak - 0.006)) / (uRimWidth * 0.55), 2.0));
  for (int i = 0; i < 5; i++) {
    float ga = uGlintP[i].x + 0.12 * sin(uTime * 0.35 * uGlintP[i].w + uGlintPhase[i]);
    float da = atan(sin(ra - ga), cos(ra - ga));
    float along = exp(-0.5 * pow(da / uGlintP[i].y, 2.0));
    float tw = 0.45 + 0.55 * max(sin(uTime * uGlintP[i].w + uGlintPhase[i]), 0.0);
    glint += along * uGlintP[i].z * tw;
  }
  glint *= gband;
  spec += glint * uGlintGain * mix(vec3(1.0), film, uGlintTint);

  gl_FragColor = vec4(inner + rim + spec, 1.0);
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
