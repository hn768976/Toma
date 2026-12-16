// GLSL for cells and the layered depth-of-field compositor (WebGL 2 / GLSL 3).

// 3D simplex noise — Ashima Arts / Stefan Gustavson (MIT).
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
`;

// Base geometry is a unit capsule whose cylinder spans y in [-1, 1].
// The vertex shader re-lengthens it (uHalfLen), bends it, adds lumps and fins.
export const CELL_VERT = /* glsl */ `
${NOISE}
uniform float uRadius;
uniform float uHalfLen;
uniform float uBend;
uniform float uSeed;
uniform float uLumpAmp;
uniform float uLumpFreq;
uniform float uFin; // > 0 for the spiky (ciliated) kind
varying vec3 vObj;
varying vec3 vNormalV;
varying vec3 vViewPos;
void main(){
  vec3 p = position;
  float ay = abs(p.y);
  float yy = ay <= 1.0 ? p.y * uHalfLen : sign(p.y) * (uHalfLen + (ay - 1.0));
  vec3 q = vec3(p.x, yy, p.z) * uRadius;
  vec3 n = normal;
  // ciliated fringe: radial fins, ringed along the body
  if (uFin > 0.0) {
    float th = atan(p.z, p.x);
    // fine, slightly uneven cilia: many thin spikes with noise-varied length
    float fin = pow(max(0.0, cos(th * 46.0 + yy * 5.7 + uSeed)), 26.0) * pow(max(0.0, cos(yy * 19.0 + th * 4.0 + uSeed)), 3.0) * (0.55 + 0.45 * snoise(vec3(th * 6.0, yy * 6.0, uSeed)));
    float body = smoothstep(uHalfLen + 1.05, uHalfLen + 0.25, abs(yy));
    q += n * uRadius * 0.07 * sin(yy * 9.0 + uSeed) * body; // segmented body
    q += n * uRadius * uFin * fin * body;
  }
  float lump = snoise(q / max(uRadius, 0.001) * 0.5 * uLumpFreq + uSeed);
  q += n * uRadius * uLumpAmp * lump;
  // bend along the long axis
  q.x += uBend * (q.y * q.y);
  vObj = q / max(uRadius, 0.001);
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  vViewPos = mv.xyz;
  vNormalV = normalize(normalMatrix * n);
  gl_Position = projectionMatrix * mv;
}
`;

export const CELL_FRAG = /* glsl */ `
${NOISE}
uniform vec3 uInner;
uniform vec3 uRim;
uniform vec3 uFog;
uniform vec3 uKeyDir;
uniform float uKeyAmount;
uniform float uRimPower;
uniform float uAlphaCenter;
uniform float uAlphaRim;
uniform float uMottleAmp;
uniform float uMottleFreq;
uniform float uBumpAmp;
uniform float uBumpFreq;
uniform float uFogStart;
uniform float uFogDensity;
uniform float uOpacity;
uniform float uSeed;
uniform float uRimGlow;
uniform float uOutline;
uniform vec3 uRimGlowColor;
varying vec3 vObj;
varying vec3 vNormalV;
varying vec3 vViewPos;
void main(){
  vec3 N = normalize(vNormalV);
  // fine bump: perturb the shading normal with a noise gradient
  vec3 P = vObj * uBumpFreq + uSeed * 1.7;
  float e = 0.15;
  float n0 = snoise(P);
  vec3 g = vec3(snoise(P + vec3(e,0,0)) - n0, snoise(P + vec3(0,e,0)) - n0, snoise(P + vec3(0,0,e)) - n0) / e;
  vec3 V = normalize(-vViewPos);
  // fade the bump out toward the silhouette so edges stay smooth
  float face = smoothstep(0.05, 0.45, abs(dot(N, V)));
  N = normalize(N - uBumpAmp * 0.12 * face * g);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fr = pow(1.0 - ndv, uRimPower);
  vec3 col = mix(uInner, uRim, fr);
  float key = dot(N, normalize(uKeyDir)) * 0.5 + 0.5;
  col *= mix(1.0 - uKeyAmount, 1.0 + uKeyAmount, key);
  // medium-scale mottling (denser blotches inside the body)
  float m = snoise(vObj * uMottleFreq + uSeed * 3.1) * 0.6 + snoise(vObj * uMottleFreq * 2.1 - uSeed) * 0.4;
  col *= 1.0 - uMottleAmp * smoothstep(-0.2, 0.9, m) * (1.0 - fr);
  // backlit translucency: a pale band just inside the silhouette
  float band = smoothstep(0.0, 1.0, fr); // gradual fade from the darker centre to a lighter rim
  col = mix(col, uRimGlowColor, uRimGlow * band);
  // a thin denser outline at the very silhouette (membrane seen edge-on)
  float edge = smoothstep(0.86, 0.97, fr);
  col = mix(col, uInner * 0.85, uOutline * edge);
  float a = uOpacity; // solid body; softness comes from shading and the DOF blur only
  float depth = -vViewPos.z;
  float fog = 1.0 - exp(-uFogDensity * max(0.0, depth - uFogStart));
  col = mix(col, uFog, fog);
  gl_FragColor = vec4(col * a, a);
}
`;

export const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const COPY_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uTexel; // source texel size
varying vec2 vUv;
void main(){
  // 2x2 box via 4 bilinear taps = 4x4 tent: a clean half-res downsample
  vec4 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5,-0.5));
  c += texture2D(tSrc, vUv + uTexel * vec2(0.5,-0.5));
  c += texture2D(tSrc, vUv + uTexel * vec2(-0.5,0.5));
  c += texture2D(tSrc, vUv + uTexel * vec2(0.5,0.5));
  gl_FragColor = c * 0.25;
}
`;

export const BLUR_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uDir; // texel step in the blur direction
uniform float uSigma; // in texels
varying vec2 vUv;
void main(){
  vec4 acc = vec4(0.0); float wsum = 0.0;
  int r = int(ceil(uSigma * 3.0));
  for (int i = -14; i <= 14; i++) {
    if (i < -r || i > r) continue;
    float fi = float(i);
    float w = exp(-0.5 * fi * fi / (uSigma * uSigma));
    acc += texture2D(tSrc, vUv + uDir * fi) * w; wsum += w;
  }
  gl_FragColor = acc / wsum;
}
`;

export const BG_FRAG = /* glsl */ `
uniform vec3 uBg;
varying vec2 vUv;
void main(){ gl_FragColor = vec4(uBg, 1.0); }
`;

export const LAYER_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform float uFade; // 0..1: defocused layers dissolve into the medium
uniform float uSolid; // 1 for near-camera layers: re-solidify blurred coverage
uniform vec3 uFog;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(tSrc, vUv);
  // defocused layers get lighter in colour (toward the medium); they stay solid:
  // the blurred coverage is re-solidified so cores are opaque and only edges stay soft
  c.rgb = mix(c.rgb, uFog * c.a, uFade);
  float a2 = mix(c.a, smoothstep(0.0, 0.55, c.a), uSolid);
  c = c.a > 1e-4 ? vec4(c.rgb * (a2 / c.a), a2) : vec4(0.0);
  gl_FragColor = c;
}
`;

export const FINAL_FRAG = /* glsl */ `
uniform sampler2D tSrc;
uniform float uExposure;
uniform int uTone;
uniform float uGrain;
uniform float uVignette;
uniform float uFrame;
uniform vec2 uRes;
uniform sampler2D tDiffuse;
uniform float uDiffusion;
varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
float lin2srgb(float c){ return c <= 0.0031308 ? 12.92*c : 1.055*pow(c, 1.0/2.4)-0.055; }
float hash(vec3 p){ p = fract(p*vec3(443.897,441.423,437.195)); p += dot(p, p.yzx+19.19); return fract((p.x+p.y)*p.z); }
void main(){
  vec3 c = mix(texture2D(tSrc, vUv).rgb, texture2D(tDiffuse, vUv).rgb, uDiffusion) * uExposure;
  if (uTone == 1) c = aces(c);
  vec2 d = vUv - 0.5; d.x *= uRes.x / uRes.y;
  c *= 1.0 - uVignette * smoothstep(0.35, 1.1, length(d));
  vec3 s = vec3(lin2srgb(c.r), lin2srgb(c.g), lin2srgb(c.b));
  vec2 px = floor(vUv * uRes);
  // film grain (resolution-independent amplitude) + triangular +/-1/255 dither
  float g = (hash(vec3(px, uFrame)) + hash(vec3(px + 17.0, uFrame + 3.0)) - 1.0) * 1.7320508;
  float dth = hash(vec3(px * 1.37, uFrame * 0.73 + 11.0)) - hash(vec3(px * 0.71 + 5.0, uFrame * 1.31));
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  float keep = step(0.002, lum) * step(lum, 0.998); // no noise on pure black / white
  s += (g * uGrain + dth) / 255.0 * keep;
  gl_FragColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}
`;
