// GLSL for the globe, the background and the finishing effect.
// 3D simplex noise: Ashima Arts / Stefan Gustavson (MIT licence).
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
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
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*snoise(p); p*=2.03; a*=0.5; } return s; }
`;

export const GLOBE_VS = /* glsl */ `
varying vec3 vObj; varying vec3 vN; varying vec3 vW;
void main(){
  vObj = normalize(position);
  vN = normalize(mat3(modelMatrix)*normal);
  vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const GLOBE_FS = /* glsl */ `
uniform sampler2D uLand;
uniform vec3 cOcean, cOceanDeep, cLandDark, cLand, cLandBright, cIce, cRim, cFill, cKey;
uniform vec3 uKeyDir, uFillDir;
uniform float uKey, uWrap, uFill, uAmb, uRimPow, uRim, uRimTop, uHaze, uExposure, uContrast, uAlpha;
varying vec3 vObj; varying vec3 vN; varying vec3 vW;
${NOISE}
void main(){
  vec3 p = normalize(vObj);
  float lat = asin(clamp(p.y,-1.0,1.0));
  float lon = atan(p.x, p.z);
  vec2 uv = vec2(lon/6.2831853+0.5, 0.5+lat/3.1415926);
  float land = texture2D(uLand, uv).r;
  // terrain detail at several scales
  float t1 = fbm(p*3.2);
  float t2 = fbm(p*11.0+7.3);
  float t3 = snoise(p*48.0);
  float terr = t1*0.4 + t2*0.45 + t3*0.25;
  vec3 lc = mix(cLandDark, cLand, smoothstep(-0.45, 0.35, terr*uContrast));
  lc = mix(lc, cLandBright, smoothstep(0.15, 0.75, t2*0.8 + t1*0.5) * 0.75);
  float alat = abs(lat)*57.2958;
  lc = mix(lc, cIce, smoothstep(60.0, 72.0, alat) * smoothstep(-0.3,0.4,t2+0.4));
  vec3 oc = mix(cOceanDeep, cOcean, 0.55 + 0.45*fbm(p*5.0+2.0));
  // shallow water near coasts (soft mask edge)
  float shore = smoothstep(0.05, 0.5, land) * (1.0 - smoothstep(0.5, 0.95, land));
  oc = mix(oc, cLand*0.6, shore*0.5);
  vec3 alb = mix(oc, lc, smoothstep(0.45, 0.7, land));
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vW);
  float kd = max((dot(n, normalize(uKeyDir)) + uWrap)/(1.0+uWrap), 0.0);
  float fd = max(dot(n, normalize(uFillDir)), 0.0);
  vec3 col = alb * (cKey*kd*uKey + cFill*fd*uFill*2.0 + uAmb);
  // land catches a soft pale highlight toward the key light
  float landM = smoothstep(0.45, 0.7, land);
  float ndv0 = max(dot(n, normalize(cameraPosition - vW)), 0.0);
  col += mix(cLandBright, cIce, 0.35) * landM * pow(kd, 3.0) * smoothstep(0.0, 0.6, t2+0.3) * 0.22 * uKey;
  // glassy dark side: a cool blue inner glow instead of black
  col += cFill * (1.0 - kd) * 0.10 * (0.5 + 0.5*pow(1.0 - ndv0, 0.7));
  // ocean sheen toward the key light
  vec3 h = normalize(normalize(uKeyDir)+v);
  col += cRim * pow(max(dot(n,h),0.0), 40.0) * 0.25 * (1.0 - smoothstep(0.4,0.7,land));
  float ndv = max(dot(n, v), 0.0);
  float fr = pow(1.0 - ndv, uRimPow);
  // rim follows the key light (brightest on the upper-left limb, faint on the lower right)
  float top = mix(1.0 - uRimTop, 1.0 + uRimTop, smoothstep(-0.5, 0.9, dot(n, normalize(uKeyDir))));
  col += cRim * fr * uRim * top;
  col += cRim * pow(1.0 - ndv, 1.2) * uHaze * 0.35 * top;
  // glassy: the disc goes semi-transparent, the lit rim stays opaque
  float al = mix(uAlpha, 1.0, fr);
  gl_FragColor = vec4(col*uExposure, al);
}`;

export const FULLSCREEN_VS = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const BG_FS = /* glsl */ `
uniform vec3 cA, cB, cNeb, cNeb2, cStar, cHalo;
uniform float uAspect, uT, uPan, uNeb, uStarD, uStarB, uExposure, uBotDark;
uniform vec2 uGlobeC; uniform float uGlobeR;
uniform float uHalo, uHaloW, uHaloWide, uHaloWideS, uRing;
varying vec2 vUv;
${NOISE}
float h21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p+23.45); return fract(p.x*p.y); }
vec3 stars(vec2 q, float cells, float seed){
  vec2 g = q*cells; vec2 id = floor(g); vec2 f = fract(g);
  float r = h21(id+seed);
  vec2 c = vec2(h21(id+seed+3.1), h21(id+seed+7.7))*0.8+0.1;
  float d = length(f-c);
  float on = step(1.0-uStarD*0.12, r); // sparse: most cells are empty, so no visible lattice
  float tw = 0.75 + 0.25*sin(uT*(1.0+3.0*h21(id+9.0)) + r*30.0);
  float b = 0.35 + 0.65*pow(h21(id+seed+1.7), 2.0);
  return cStar * on * b * tw * smoothstep(0.09, 0.0, d) * uStarB;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y); // y down
  vec2 q = vec2((uv.x - uPan)*uAspect, uv.y); // world-ish coords that pan with the camera
  vec3 col = mix(cA, cB, smoothstep(0.0, 1.0, uv.x*0.75 + uv.y*0.45));
  float n1 = fbm(vec3(q*1.6, 1.7));
  float n2 = fbm(vec3(q*3.4+5.0, 4.2));
  float neb = smoothstep(-0.1, 0.8, n1) * (0.6 + 0.4*n2);
  col = mix(col, cNeb, neb*0.75*uNeb);
  // blue-violet cloud banks, heaviest toward the upper right
  float n3 = fbm(vec3(q*2.2+11.0, 8.3));
  col = mix(col, cNeb2, smoothstep(-0.05, 0.75, n3)*0.85*uNeb*smoothstep(0.1, 1.0, uv.x)*(1.0-0.8*uv.y));
  col = mix(col, cNeb, smoothstep(0.2, 0.9, n1)*0.35*uNeb*smoothstep(0.4, 1.0, uv.y)*(1.0-uv.x));
  // fine dust
  col += cStar * 0.012 * uStarB * smoothstep(0.55, 0.95, snoise(vec3(q*60.0, 2.0))) * (0.4 + neb);
  col += stars(q, 180.0, 0.0) + stars(q, 90.0, 4.0)*0.6;
  // rare larger soft glowing stars
  { vec2 g2 = q*22.0; vec2 id = floor(g2); vec2 f = fract(g2); float r = h21(id+31.0);
    vec2 cc = vec2(h21(id+5.3), h21(id+8.1))*0.6+0.2; float d = length(f-cc);
    col += cStar * step(0.985, r) * (0.3*smoothstep(0.15, 0.0, d) + 0.5*smoothstep(0.04, 0.0, d)) * 0.15 * uStarB; }
  col *= 1.0 - uBotDark*smoothstep(0.55, 1.0, uv.y); // darker toward the bottom of frame
  // atmosphere halo around the globe (screen-space)
  vec2 gp = vec2((uv.x - uGlobeC.x)*uAspect, uv.y - uGlobeC.y);
  float d = length(gp) - uGlobeR;
  float outside = step(0.0, d);
  float halo = exp(-max(d,0.0)/uHaloW) * uHalo + exp(-max(d,0.0)/uHaloWide) * uHaloWideS;
  float topb = 0.25 + 1.1*smoothstep(-0.4, 0.9, dot(normalize(gp), normalize(vec2(-0.85, -0.45)))); // halo hugs the lit upper-left limb
  col += cHalo * halo * topb * outside;
  col += cHalo * uRing * exp(-pow((d - uGlobeR*0.035)/(uGlobeR*0.006), 2.0));
  gl_FragColor = vec4(col*uExposure, 1.0);
}`;

export const HUD_FS = /* glsl */ `
uniform sampler2D uHud; uniform float uOpacity, uExposure, uBottomFade, uGlow;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(uHud, vUv, 0.6); // slightly soft (the reference HUD is not razor sharp)
  // soft glow from blurred mip levels (premultiplied)
  vec4 g = texture2D(uHud, vUv, 3.0)*0.55 + texture2D(uHud, vUv, 4.5)*0.45;
  c += g*uGlow;
  c.a = min(c.a, 1.0);
  float o = uOpacity*(1.0 - uBottomFade*smoothstep(0.35, 0.0, vUv.y)); // lower HUD panels sit dimmer
  gl_FragColor = vec4(c.rgb*uExposure*o, c.a*o);
}`;

// pmndrs postprocessing effect: vignette + film grain + ±1/255 dither (after tone mapping)
export const FINISH_FS = /* glsl */ `
uniform float uVig, uVigR, uVigS, uGrain, uDither, uSeed, uAspect, uSoft;
uniform vec3 uLift;
// integer hash (no visible lattice, unlike fract/dot hashes)
float hh(vec2 p){
  uvec2 q = uvec2(ivec2(floor(p)) + 65536);
  uint h = q.x*1597334677u ^ q.y*3812015801u;
  h = (h ^ (h >> 16u))*2246822519u; h ^= h >> 13u; h *= 3266489917u; h ^= h >> 16u;
  return float(h)*(1.0/4294967295.0);
}
// value-noise grain on a ~2-pixel (1080p) cell, smoothly interpolated: soft, film/compression-like
float grainN(vec2 p, float seed){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  vec2 o = vec2(seed*37.0, seed*91.0);
  float a = hh(i+o), b = hh(i+o+vec2(1,0)), c = hh(i+o+vec2(0,1)), d = hh(i+o+vec2(1,1));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
vec3 toS(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.0)), vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
vec3 toL(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
  // lens softness: mix with a small 8-tap blur of the input (the reference is soft)
  vec2 o = texelSize*1.6;
  vec3 bl = texture2D(inputBuffer, uv+vec2(o.x,0.0)).rgb + texture2D(inputBuffer, uv-vec2(o.x,0.0)).rgb
          + texture2D(inputBuffer, uv+vec2(0.0,o.y)).rgb + texture2D(inputBuffer, uv-vec2(0.0,o.y)).rgb
          + texture2D(inputBuffer, uv+o).rgb + texture2D(inputBuffer, uv-o).rgb
          + texture2D(inputBuffer, uv+vec2(o.x,-o.y)).rgb + texture2D(inputBuffer, uv-vec2(o.x,-o.y)).rgb;
  vec3 lin = mix(inputColor.rgb, bl*0.125, uSoft);
  vec3 s = toS(clamp(lin, 0.0, 1.0));
  vec2 d = (uv - 0.5)*vec2(uAspect, 1.0)/uAspect*1.414;
  float r = length((uv-0.5)*vec2(1.0, 1.0/uAspect)*1.414);
  s *= 1.0 - uVig*smoothstep(uVigR-uVigS, uVigR+uVigS, r);
  s = uLift + s*(1.0 - uLift); // lifted, tinted black floor (the reference never reaches true black)
  vec2 px = gl_FragCoord.xy;
  float gs = resolution.y/540.0; // grain cell ≈ 2 px at 1080p, 4 px at 4K (same look at both)
  float g = (grainN(px/gs, uSeed) + grainN(px/gs + 17.0, uSeed + 5.0) - 1.0)*1.7;
  float lum = dot(s, vec3(0.2126,0.7152,0.0722));
  s += g * uGrain * smoothstep(0.0, 0.04, lum);
  float n1 = hh(px + uSeed*131.0), n2 = hh(px.yx + uSeed*71.0 + 7.0);
  s += (n1 + n2 - 1.0) * uDither; // triangular ±1/255 dither, per pixel
  outputColor = vec4(toL(clamp(s, 0.0, 1.0)), inputColor.a);
}`;
