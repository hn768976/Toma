import * as THREE from "three";

/**
 * Deterministic HDR post chain, all driven by explicit render(frame) calls:
 *   scene (half-float, view depth in alpha, mipmapped)
 *   -> depth-of-field gather (Vogel disc, CoC from depth)
 *   -> bloom (threshold + 6-level down/up chain)
 *   -> final: exposure, tone map, grade, vignette, chromatic aberration,
 *      film grain (hash of pixel+frame), +-1/255 dither, linear->sRGB.
 * Every length is expressed as a fraction of the frame height, so 1080p and
 * 4K renders of the same composition look identical apart from resolution.
 */
export type PostLook = {
  exposure: number;
  toneMap: 0 | 1 | 2; // 0 none (clamp), 1 ACES fitted, 2 soft shoulder
  shoulder: number; // for toneMap 2: value where the shoulder starts
  contrast: number;
  pivot: number;
  saturation: number;
  lift: [number, number, number]; // added to shadows (linear)
  gain: [number, number, number]; // multiplies everything (linear)
  // depth of field
  focusDistance: number; // world units along view
  cocScale: number; // CoC (fraction of height) per unit |1 - f/z|
  maxCoc: number; // fraction of height
  nearCocMul: number; // extra multiplier for objects closer than focus
  bokehSoftness: number; // 0 = flat disc, 1+ = gaussian-ish
  /**
   * Tilted focal plane (tilt-shift / Scheimpflug lens), fixed to the camera:
   * a sharp line running from (xBottom, bottom) to (xTop, top) in screen UV,
   * blur growing linearly (slope, CoC per frame-height of distance) outside a
   * dead zone. Final CoC = max(depth CoC * depthWeight, tilt CoC).
   */
  tilt: { xBottom: number; xTop: number; halfWidth: number; slopeLeft: number; slopeRight: number; depthWeight: number };
  // bloom
  bloomThreshold: number;
  bloomKnee: number;
  bloomStrength: number;
  bloomRadius: number; // 0..1 how much wide levels contribute
  bloomTint: [number, number, number];
  // lens
  vignette: number;
  vignetteSoftness: number;
  vignetteRoundness: number;
  chromatic: number; // fraction of height at the corners
  sharpen: number; // unsharp-mask amount (0 = off), matches crisp/sharpened sources
  sharpenRadius: number; // in px at 1080p; overshoot is limited to the local max (halo only on the dark side)
  // texture
  grain: number; // amplitude in sRGB (0..1)
  grainSize: number; // grain cell size in px at 1080p
  dither: boolean;
};

const fsVert = /* glsl */ `
out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const dofFrag = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D tColor; uniform vec2 uRes;
uniform float uFocus, uCocScale, uMaxCoc, uNearMul, uSoft;
uniform vec4 uTilt; uniform vec2 uTiltSlope;
const int N = 56;
float cocPx(float z, vec2 uv){
  float c = (1.0 - uFocus / max(z, 1e-3));
  c = c < 0.0 ? -c * uNearMul : c;
  c *= uCocScale * uTilt.w;
  float lineX = mix(uTilt.x, uTilt.y, uv.y);
  float dx = (uv.x - lineX) * uRes.x / uRes.y;
  float dist = max(abs(dx) - uTilt.z, 0.0);
  float t = dist * (dx > 0.0 ? uTiltSlope.y : uTiltSlope.x);
  return min(max(c, t), uMaxCoc) * uRes.y;
}
void main(){
  vec4 c0 = textureLod(tColor, vUv, 0.0);
  float coc = cocPx(c0.a, vUv);
  if (coc < 0.6) { outColor = vec4(c0.rgb, c0.a); return; }
  float lod = max(0.0, log2(coc * 2.2 / sqrt(float(N))));
  vec3 acc = vec3(0.0); float wsum = 0.0;
  for (int i = 0; i < N; i++) {
    float fi = float(i) + 0.5;
    float r = sqrt(fi / float(N));
    float a = fi * 2.39996323;
    vec2 off = vec2(cos(a), sin(a)) * r * coc;
    vec2 suv = vUv + off / uRes;
    vec4 s = textureLod(tColor, suv, lod);
    float sc = cocPx(s.a, suv);
    // a sample only contributes if its own blur reaches this pixel
    float reach = clamp((sc - r * coc) / 1.5 + 1.0, 0.0, 1.0);
    float w = exp(-uSoft * r * r * 2.0) * mix(1.0, reach, 0.85);
    acc += s.rgb * w; wsum += w;
  }
  outColor = vec4(acc / max(wsum, 1e-4), c0.a);
}`;

const prefilterFrag = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold, uKnee;
void main(){
  vec3 c = vec3(0.0);
  c += texture(tSrc, vUv + uTexel * vec2(-1.0,-1.0)).rgb;
  c += texture(tSrc, vUv + uTexel * vec2( 1.0,-1.0)).rgb;
  c += texture(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
  c += texture(tSrc, vUv + uTexel * vec2( 1.0, 1.0)).rgb;
  c *= 0.25;
  float br = max(c.r, max(c.g, c.b));
  float rq = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  rq = (rq * rq) / (4.0 * uKnee + 1e-5);
  float w = max(rq, br - uThreshold) / max(br, 1e-5);
  outColor = vec4(c * w, 1.0);
}`;

const downFrag = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D tSrc; uniform vec2 uTexel;
void main(){
  vec3 a = texture(tSrc, vUv + uTexel*vec2(-2.0, 2.0)).rgb;
  vec3 b = texture(tSrc, vUv + uTexel*vec2( 0.0, 2.0)).rgb;
  vec3 c = texture(tSrc, vUv + uTexel*vec2( 2.0, 2.0)).rgb;
  vec3 d = texture(tSrc, vUv + uTexel*vec2(-2.0, 0.0)).rgb;
  vec3 e = texture(tSrc, vUv).rgb;
  vec3 f = texture(tSrc, vUv + uTexel*vec2( 2.0, 0.0)).rgb;
  vec3 g = texture(tSrc, vUv + uTexel*vec2(-2.0,-2.0)).rgb;
  vec3 h = texture(tSrc, vUv + uTexel*vec2( 0.0,-2.0)).rgb;
  vec3 i = texture(tSrc, vUv + uTexel*vec2( 2.0,-2.0)).rgb;
  vec3 j = texture(tSrc, vUv + uTexel*vec2(-1.0, 1.0)).rgb;
  vec3 k = texture(tSrc, vUv + uTexel*vec2( 1.0, 1.0)).rgb;
  vec3 l = texture(tSrc, vUv + uTexel*vec2(-1.0,-1.0)).rgb;
  vec3 m = texture(tSrc, vUv + uTexel*vec2( 1.0,-1.0)).rgb;
  vec3 o = e*0.125 + (a+c+g+i)*0.03125 + (b+d+f+h)*0.0625 + (j+k+l+m)*0.125;
  outColor = vec4(o, 1.0);
}`;

const upFrag = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D tSrc; uniform sampler2D tBase; uniform vec2 uTexel; uniform float uWeight;
void main(){
  vec3 s = vec3(0.0);
  s += texture(tSrc, vUv + uTexel*vec2(-1.0,-1.0)).rgb;
  s += texture(tSrc, vUv + uTexel*vec2( 0.0,-1.0)).rgb*2.0;
  s += texture(tSrc, vUv + uTexel*vec2( 1.0,-1.0)).rgb;
  s += texture(tSrc, vUv + uTexel*vec2(-1.0, 0.0)).rgb*2.0;
  s += texture(tSrc, vUv).rgb*4.0;
  s += texture(tSrc, vUv + uTexel*vec2( 1.0, 0.0)).rgb*2.0;
  s += texture(tSrc, vUv + uTexel*vec2(-1.0, 1.0)).rgb;
  s += texture(tSrc, vUv + uTexel*vec2( 0.0, 1.0)).rgb*2.0;
  s += texture(tSrc, vUv + uTexel*vec2( 1.0, 1.0)).rgb;
  outColor = vec4(texture(tBase, vUv).rgb + s / 16.0 * uWeight, 1.0);
}`;

const finalFrag = /* glsl */ `
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D tColor; uniform sampler2D tBloom;
uniform vec2 uRes; uniform float uFrame;
uniform float uSharpen, uSharpenR, uExposure, uShoulder, uContrast, uPivot, uSat, uBloom, uVig, uVigSoft, uVigRound, uCA, uGrain, uGrainSize, uDither;
uniform int uToneMap;
uniform vec3 uLift, uGain, uBloomTint;

vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
vec3 soft(vec3 x, float k){
  vec3 o;
  for (int i=0;i<3;i++){ float v=x[i]; o[i] = v < k ? v : k + (1.0-k) * (1.0 - exp(-(v-k)/(1.0-k))); }
  return o;
}
float toSrgb1(float c){ c = clamp(c,0.0,1.0); return c <= 0.0031308 ? c*12.92 : 1.055*pow(c,1.0/2.4)-0.055; }
vec3 toSrgb(vec3 c){ return vec3(toSrgb1(c.r), toSrgb1(c.g), toSrgb1(c.b)); }
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

void main(){
  vec2 uv = vUv;
  vec2 cc = uv - 0.5; cc.x *= uRes.x / uRes.y;
  float r2 = dot(cc, cc);
  vec2 dir = cc / max(sqrt(r2), 1e-4);
  vec2 caOff = dir * uCA * r2 / 1.0; caOff.x *= uRes.y / uRes.x;
  vec3 col;
  col.r = texture(tColor, uv - caOff).r;
  col.g = texture(tColor, uv).g;
  col.b = texture(tColor, uv + caOff).b;
  if (uSharpen > 0.0) {
    vec2 px = uSharpenR / uRes * (uRes.y / 1080.0);
    vec3 a = texture(tColor, uv + vec2(px.x, 0.0)).rgb, b = texture(tColor, uv - vec2(px.x, 0.0)).rgb;
    vec3 c = texture(tColor, uv + vec2(0.0, px.y)).rgb, d = texture(tColor, uv - vec2(0.0, px.y)).rgb;
    vec3 e = texture(tColor, uv + px * 0.7071).rgb, f = texture(tColor, uv - px * 0.7071).rgb;
    vec3 g = texture(tColor, uv + vec2(px.x, -px.y) * 0.7071).rgb, h = texture(tColor, uv + vec2(-px.x, px.y) * 0.7071).rgb;
    vec3 blur = (a + b + c + d + e + f + g + h) * 0.125;
    vec3 mx = max(max(max(a, b), max(c, d)), max(max(e, f), max(g, h)));
    col = clamp(col + (col - blur) * uSharpen, vec3(0.0), max(mx, col));
  }
  col += texture(tBloom, uv).rgb * uBloom * uBloomTint;
  col *= uExposure;
  // grade in linear
  col = col * uGain + uLift * (1.0 - clamp(col, 0.0, 1.0));
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(l), col, uSat), 0.0);
  col = uPivot * pow(max(col / uPivot, 0.0), vec3(uContrast));
  if (uToneMap == 1) col = aces(col);
  else if (uToneMap == 2) col = soft(col, uShoulder);
  // vignette
  vec2 vc = (uv - 0.5) * vec2(mix(1.0, uRes.x / uRes.y, uVigRound), 1.0);
  float vig = 1.0 - uVig * smoothstep(0.25, 0.25 + uVigSoft, length(vc) * 1.0);
  col *= vig;
  vec3 s = toSrgb(col);
  // film grain: fixed cell size relative to 1080p, faded out in pure black
  float scale = uRes.y / 1080.0;
  vec2 gp = floor(gl_FragCoord.xy / (uGrainSize * scale));
  float g = h12(gp + vec2(mod(uFrame, 97.0) * 17.31, mod(uFrame, 89.0) * 9.73)) +
            h12(gp * 1.37 + vec2(uFrame * 0.61, 3.1)) - 1.0;
  float ls = dot(s, vec3(0.2126, 0.7152, 0.0722));
  s += g * uGrain * smoothstep(0.0, 0.06, ls) * (1.0 - smoothstep(0.92, 1.0, ls));
  // +-1/255 triangular dither, never on pure black or pure white
  if (uDither > 0.5) {
    float d = h12(gl_FragCoord.xy + 0.37 * mod(uFrame, 61.0)) + h12(gl_FragCoord.yx * 1.13 + 7.0) - 1.0;
    float m = step(0.5/255.0, ls) * (1.0 - step(1.0 - 0.5/255.0, ls));
    s += d / 255.0 * m;
  }
  outColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

const makeRT = (w: number, h: number, mip = false) =>
  new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    colorSpace: THREE.NoColorSpace,
    depthBuffer: mip,
    generateMipmaps: mip,
    minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
  });

const mat = (frag: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: fsVert,
    fragmentShader: frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

export class PostPipeline {
  renderer: THREE.WebGLRenderer;
  w: number;
  h: number;
  rtScene: THREE.WebGLRenderTarget;
  rtDof: THREE.WebGLRenderTarget;
  bloomDown: THREE.WebGLRenderTarget[] = [];
  bloomUp: THREE.WebGLRenderTarget[] = [];
  quad: THREE.Mesh;
  quadScene = new THREE.Scene();
  quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  dofMat: THREE.ShaderMaterial;
  preMat: THREE.ShaderMaterial;
  downMat: THREE.ShaderMaterial;
  upMat: THREE.ShaderMaterial;
  finalMat: THREE.ShaderMaterial;

  constructor(renderer: THREE.WebGLRenderer, w: number, h: number) {
    this.renderer = renderer;
    this.w = w;
    this.h = h;
    this.rtScene = makeRT(w, h, true);
    this.rtDof = makeRT(w, h);
    let bw = Math.max(1, Math.round(w / 2));
    let bh = Math.max(1, Math.round(h / 2));
    for (let i = 0; i < 6; i++) {
      this.bloomDown.push(makeRT(bw, bh));
      this.bloomUp.push(makeRT(bw, bh));
      bw = Math.max(1, Math.round(bw / 2));
      bh = Math.max(1, Math.round(bh / 2));
    }
    const u = (v: unknown) => ({ value: v });
    this.dofMat = mat(dofFrag, {
      tColor: u(null), uRes: u(new THREE.Vector2(w, h)), uFocus: u(1), uCocScale: u(0),
      uMaxCoc: u(0.02), uNearMul: u(1), uSoft: u(0.5), uTilt: u(new THREE.Vector4(0.5, 0.5, 10, 1)), uTiltSlope: u(new THREE.Vector2(0, 0)),
    });
    this.preMat = mat(prefilterFrag, { tSrc: u(null), uTexel: u(new THREE.Vector2()), uThreshold: u(1), uKnee: u(0.5) });
    this.downMat = mat(downFrag, { tSrc: u(null), uTexel: u(new THREE.Vector2()) });
    this.upMat = mat(upFrag, { tSrc: u(null), tBase: u(null), uTexel: u(new THREE.Vector2()), uWeight: u(1) });
    this.finalMat = mat(finalFrag, {
      tColor: u(null), tBloom: u(null), uRes: u(new THREE.Vector2(w, h)), uFrame: u(0),
      uExposure: u(1), uShoulder: u(0.8), uContrast: u(1), uPivot: u(0.18), uSat: u(1), uBloom: u(0),
      uSharpen: u(0), uSharpenR: u(1), uVig: u(0), uVigSoft: u(0.6), uVigRound: u(0.5), uCA: u(0), uGrain: u(0), uGrainSize: u(1.5), uDither: u(1),
      uToneMap: u(0), uLift: u(new THREE.Vector3()), uGain: u(new THREE.Vector3(1, 1, 1)), uBloomTint: u(new THREE.Vector3(1, 1, 1)),
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.dofMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  private pass(m: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, look: PostLook, frame: number) {
    const r = this.renderer;
    r.setRenderTarget(this.rtScene);
    r.clear(true, true, true);
    r.render(scene, camera);

    // depth of field
    const d = this.dofMat.uniforms;
    d.tColor.value = this.rtScene.texture;
    d.uFocus.value = look.focusDistance;
    d.uCocScale.value = look.cocScale;
    d.uMaxCoc.value = look.maxCoc;
    d.uNearMul.value = look.nearCocMul;
    d.uSoft.value = look.bokehSoftness;
    d.uTilt.value.set(look.tilt.xBottom, look.tilt.xTop, look.tilt.halfWidth, look.tilt.depthWeight);
    d.uTiltSlope.value.set(look.tilt.slopeLeft, look.tilt.slopeRight);
    this.pass(this.dofMat, this.rtDof);

    // bloom
    let src = this.rtDof.texture;
    const p = this.preMat.uniforms;
    p.tSrc.value = src;
    p.uTexel.value.set(1 / this.w, 1 / this.h);
    p.uThreshold.value = look.bloomThreshold;
    p.uKnee.value = look.bloomKnee;
    this.pass(this.preMat, this.bloomDown[0]);
    for (let i = 1; i < this.bloomDown.length; i++) {
      const prev = this.bloomDown[i - 1];
      this.downMat.uniforms.tSrc.value = prev.texture;
      this.downMat.uniforms.uTexel.value.set(1 / prev.width, 1 / prev.height);
      this.pass(this.downMat, this.bloomDown[i]);
    }
    const n = this.bloomDown.length;
    src = this.bloomDown[n - 1].texture;
    for (let i = n - 2; i >= 0; i--) {
      const lower = i === n - 2 ? this.bloomDown[n - 1] : this.bloomUp[i + 1];
      this.upMat.uniforms.tSrc.value = lower.texture;
      this.upMat.uniforms.tBase.value = this.bloomDown[i].texture;
      this.upMat.uniforms.uTexel.value.set(1 / lower.width, 1 / lower.height);
      this.upMat.uniforms.uWeight.value = look.bloomRadius;
      this.pass(this.upMat, this.bloomUp[i]);
    }
    void src;

    const f = this.finalMat.uniforms;
    f.tColor.value = this.rtDof.texture;
    f.tBloom.value = this.bloomUp[0].texture;
    f.uFrame.value = frame;
    f.uExposure.value = look.exposure;
    f.uToneMap.value = look.toneMap;
    f.uShoulder.value = look.shoulder;
    f.uContrast.value = look.contrast;
    f.uPivot.value = look.pivot;
    f.uSat.value = look.saturation;
    f.uLift.value.set(...look.lift);
    f.uGain.value.set(...look.gain);
    f.uBloom.value = look.bloomStrength;
    f.uBloomTint.value.set(...look.bloomTint);
    f.uVig.value = look.vignette;
    f.uVigSoft.value = look.vignetteSoftness;
    f.uVigRound.value = look.vignetteRoundness;
    f.uCA.value = look.chromatic;
    f.uSharpen.value = look.sharpen;
    f.uSharpenR.value = look.sharpenRadius;
    f.uGrain.value = look.grain;
    f.uGrainSize.value = look.grainSize;
    f.uDither.value = look.dither ? 1 : 0;
    this.pass(this.finalMat, null);
  }

  dispose() {
    [this.rtScene, this.rtDof, ...this.bloomDown, ...this.bloomUp].forEach((t) => t.dispose());
    [this.dofMat, this.preMat, this.downMat, this.upMat, this.finalMat].forEach((m) => m.dispose());
  }
}
