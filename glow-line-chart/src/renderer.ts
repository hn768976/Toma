// WebGL2 renderer (three.js): instanced splats -> half-float target ->
// 3-level bloom -> finish (vignette, soft clip, grain, dither) -> canvas.
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  GLSL3,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NoBlending,
  NoToneMapping,
  OrthographicCamera,
  RawShaderMaterial,
  RGBAFormat,
  Scene,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  DynamicDrawUsage,
  DoubleSide,
} from 'three';
import {LOOK} from './look';
import {FLOATS_PER_INSTANCE, SplatBuffer} from './scene';

const MAX_INSTANCES = 40000;

const splatVert = /* glsl */ `
precision highp float;
in vec2 position;
#define corner position
in vec4 iA; in vec4 iB; in vec4 iC; in vec4 iD;
uniform vec2 uRes;
out vec2 vQ; out vec4 vA; out vec4 vB; out vec4 vC; out vec4 vD; out float vLen;
void main(){
  vec2 p0 = iA.xy, p1 = iA.zw;
  float hw = iB.x, coc = iB.y, R = iB.z; int shape = int(iB.w + 0.5);
  vec2 pos;
  if (shape <= 1) {
    vec2 d = p1 - p0; float len = length(d);
    vec2 dir = len > 1e-4 ? d / len : vec2(1.0, 0.0);
    vec2 nrm = vec2(-dir.y, dir.x);
    float ext = hw + coc + 2.0;
    float along = corner.x < 0.0 ? -ext : len + ext;
    pos = p0 + dir * along + nrm * corner.y * ext;
    vQ = vec2(along, corner.y * ext); // in segment frame
    vLen = len;
  } else {
    float ext = (shape == 2 ? R + hw + coc : R) + 3.0;
    pos = p0 + corner * ext;
    vQ = corner * ext;
    vLen = 0.0;
  }
  vA = iA; vB = iB; vC = iC; vD = iD;
  vec2 ndc = vec2(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
}`;

const splatFrag = /* glsl */ `
precision highp float;
in vec2 vQ; in vec4 vA; in vec4 vB; in vec4 vC; in vec4 vD; in float vLen;
uniform float uPx; uniform float uBokehEdge; uniform float uBlurKeep;
out vec4 outColor;
// coverage of a bar of half width hw blurred by a disc of radius c,
// approximately energy preserving
float gKeep;
float profile(float d, float hw, float c){
  float inner = max(hw - c, 0.0) - 0.5;
  float outer = hw + c + 0.5;
  float k = 1.0 - smoothstep(inner, outer, d);
  float plateau = pow((hw + 0.5) / max(hw + 0.5, c + 0.5), gKeep);
  return k * plateau;
}
void main(){
  float hw = vB.x, c = vB.y, R = vB.z; int shape = int(vB.w + 0.5);
  gKeep = vD.z > 0.0 ? vD.z : uBlurKeep;
  float cov = 0.0;
  if (shape <= 1) {
    // perpendicular profile x complementary soft ends: neighbouring pieces
    // overlap with ramps that sum to 1, so joints never double up.
    float t = clamp(vQ.x, 0.0, vLen);
    float r = max(hw + c, 0.75);
    float ends = clamp(vQ.x / r * 0.5 + 0.5, 0.0, 1.0) * clamp((vLen - vQ.x) / r * 0.5 + 0.5, 0.0, 1.0);
    cov = profile(abs(vQ.y), hw, c) * ends;
    if (shape == 1) {
      float period = max(vD.y, 0.5);
      float pat = 0.5 + 0.5 * cos(6.2831853 * (vD.x + t / period));
      pat = smoothstep(0.15, 0.85, pat) * 1.15;
      float blurMix = smoothstep(0.08 * period, 0.4 * period, c);
      cov *= mix(pat, 0.55, blurMix);
    }
  } else if (shape == 2) {
    float rho = length(vQ);
    float ring = profile(abs(rho - R), hw, c);
    float fill = vD.x * (1.0 - smoothstep(R - 1.0 - c, R + c, rho));
    float rOut = R + hw + c;
    float disc = 1.0 - smoothstep(max(R + hw - c, 0.0) - 0.5, rOut + 0.5, rho);
    float ringArea = 6.2831853 * R * 2.0 * hw + vD.x * 3.14159 * R * R;
    float discAmt = pow(min(1.0, ringArea / (3.14159 * rOut * rOut)), gKeep) * 1.9;
    float w = smoothstep(0.35 * R, 1.2 * R, c);
    cov = mix(ring + fill, disc * discAmt, w);
  } else {
    vec2 p = abs(vQ);
    float hex = max(p.x, 0.5 * p.x + 0.8660254 * p.y) - R * 0.8660254;
    float circ = length(vQ) - R;
    float sd = mix(circ, hex, smoothstep(5.0 * uPx, 14.0 * uPx, R));
    float e = mix(0.7, uBokehEdge * uPx, smoothstep(5.0 * uPx, 14.0 * uPx, R));
    cov = 1.0 - smoothstep(-e, e, sd);
  }
  outColor = vec4(vC.rgb * vC.a * cov, 1.0);
}`;

const quadVert = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const downFrag = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; out vec4 outColor;
void main(){
  vec3 c = texture(uTex, vUv + uTexel * vec2(-0.5,-0.5)).rgb + texture(uTex, vUv + uTexel * vec2(0.5,-0.5)).rgb
         + texture(uTex, vUv + uTexel * vec2(-0.5,0.5)).rgb + texture(uTex, vUv + uTexel * vec2(0.5,0.5)).rgb;
  outColor = vec4(c * 0.25, 1.0);
}`;

const blurFrag = /* glsl */ `
precision highp float;
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir; out vec4 outColor;
void main(){
  // 9-tap gaussian using linear sampling (sigma ~ 2.5 texels)
  vec3 c = texture(uTex, vUv).rgb * 0.2270270;
  c += texture(uTex, vUv + uDir * 1.3846154).rgb * 0.3162162;
  c += texture(uTex, vUv - uDir * 1.3846154).rgb * 0.3162162;
  c += texture(uTex, vUv + uDir * 3.2307692).rgb * 0.0702703;
  c += texture(uTex, vUv - uDir * 3.2307692).rgb * 0.0702703;
  outColor = vec4(c, 1.0);
}`;

const finalFrag = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform sampler2D uScene; uniform sampler2D uB1; uniform sampler2D uB2; uniform sampler2D uB3;
uniform vec3 uBloom; uniform float uExposure; uniform float uVignette; uniform float uGrain;
uniform float uDither; uniform float uShoulder; uniform float uFrame; uniform vec2 uRes;
uniform vec3 uHaze; uniform float uHazeGlow; uniform vec2 uVigShape;
out vec4 outColor;
float hash(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
vec3 shoulder(vec3 c){
  // soft highlight roll-off above uShoulder, keeps 0 at 0
  vec3 x = max(c - uShoulder, 0.0);
  return min(c, uShoulder) + x / (1.0 + x / (1.0 - uShoulder));
}
void main(){
  vec3 c = texture(uScene, vUv).rgb;
  c += texture(uB1, vUv).rgb * uBloom.x + texture(uB2, vUv).rgb * uBloom.y + texture(uB3, vUv).rgb * uBloom.z;
  c *= uExposure;
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float vig = 1.0 - uVignette * smoothstep(0.35, 1.15, length(q * uVigShape));
  // faint navy atmosphere: brighter where the wide glow is, fading to the corners
  vec3 wide = texture(uB3, vUv).rgb;
  float wl = dot(wide, vec3(0.2126, 0.7152, 0.0722));
  c += uHaze * (1.0 + uHazeGlow * wl) * (1.0 - smoothstep(0.25, 1.2, length(q)));
  c *= vig;
  c = shoulder(c);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float live = smoothstep(0.0, 0.004, lum); // pure black stays pure black
  vec2 px = floor(vUv * uRes);
  float g = hash(vec3(px, uFrame)) - 0.5;
  float d = hash(vec3(px + 17.0, uFrame + 3.0)) - 0.5;
  // grain follows the pixel's own colour (navy stays navy), none in pure black
  vec3 tint = c / max(max(c.r, max(c.g, c.b)), 1e-4);
  c += tint * g * uGrain * 2.0 * live;
  c += (c / max(lum, 1e-4)) * d * uDither * 2.0 * live;
  outColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const makeTarget = (w: number, h: number) =>
  new WebGLRenderTarget(w, h, {
    type: HalfFloatType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });

export class ChartRenderer {
  renderer: WebGLRenderer;
  w: number;
  h: number;
  geo: InstancedBufferGeometry;
  attr: InstancedBufferAttribute[];
  splatScene = new Scene();
  quadScene = new Scene();
  cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  rtScene: WebGLRenderTarget;
  levels: {a: WebGLRenderTarget; b: WebGLRenderTarget}[];
  quad: Mesh;
  matDown: RawShaderMaterial;
  matBlur: RawShaderMaterial;
  matFinal: RawShaderMaterial;
  matSplat: RawShaderMaterial;
  buffer = new SplatBuffer(MAX_INSTANCES);

  constructor(canvas: HTMLCanvasElement, w: number, h: number, pxScale: number) {
    this.w = w;
    this.h = h;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.autoClear = true;
    this.renderer.setClearColor(0x000000, 1);

    // instanced quad
    this.geo = new InstancedBufferGeometry();
    this.geo.setAttribute(
      'position',
      new Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], 2),
    );
    this.attr = ['iA', 'iB', 'iC', 'iD'].map((name, i) => {
      const a = new InstancedBufferAttribute(new Float32Array(MAX_INSTANCES * 4), 4);
      a.setUsage(DynamicDrawUsage);
      this.geo.setAttribute(name, a);
      void i;
      return a;
    });
    this.matSplat = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: splatVert,
      fragmentShader: splatFrag,
      uniforms: {
        uRes: {value: new Vector2(w, h)},
        uPx: {value: pxScale},
        uBokehEdge: {value: LOOK.bokehEdge},
        uBlurKeep: {value: LOOK.blurKeep},
      },
      blending: AdditiveBlending,
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const splats = new Mesh(this.geo, this.matSplat);
    splats.frustumCulled = false;
    this.splatScene.add(splats);

    const tri = new BufferGeometry();
    tri.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const mk = (frag: string, uniforms: Record<string, {value: unknown}>) =>
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: quadVert,
        fragmentShader: frag,
        uniforms,
        blending: NoBlending,
        depthTest: false,
        depthWrite: false,
      });
    this.matDown = mk(downFrag, {uTex: {value: null}, uTexel: {value: new Vector2()}});
    this.matBlur = mk(blurFrag, {uTex: {value: null}, uDir: {value: new Vector2()}});
    this.matFinal = mk(finalFrag, {
      uScene: {value: null},
      uB1: {value: null},
      uB2: {value: null},
      uB3: {value: null},
      uBloom: {value: [LOOK.bloomCore, LOOK.bloomMid, LOOK.bloomWide]},
      uExposure: {value: LOOK.exposure},
      uVignette: {value: LOOK.vignette},
      uVigShape: {value: new Vector2(LOOK.vignetteShape[0], LOOK.vignetteShape[1])},
      uGrain: {value: LOOK.grain},
      uDither: {value: LOOK.dither},
      uShoulder: {value: LOOK.softClip},
      uFrame: {value: 0},
      uRes: {value: new Vector2(w, h)},
      uHaze: {value: LOOK.haze},
      uHazeGlow: {value: LOOK.hazeGlow},
    });
    this.quad = new Mesh(tri, this.matFinal);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.rtScene = makeTarget(w, h);
    this.levels = [2, 4, 8].map((d) => ({
      a: makeTarget(Math.ceil(w / d), Math.ceil(h / d)),
      b: makeTarget(Math.ceil(w / d), Math.ceil(h / d)),
    }));
  }

  private pass(mat: RawShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.cam);
  }

  render(frame: number) {
    const {buffer} = this;
    const n = buffer.count;
    for (let k = 0; k < 4; k++) {
      const arr = this.attr[k].array as Float32Array;
      for (let i = 0; i < n; i++) {
        const src = i * FLOATS_PER_INSTANCE + k * 4;
        arr[i * 4] = buffer.data[src];
        arr[i * 4 + 1] = buffer.data[src + 1];
        arr[i * 4 + 2] = buffer.data[src + 2];
        arr[i * 4 + 3] = buffer.data[src + 3];
      }
      this.attr[k].needsUpdate = true;
      this.attr[k].clearUpdateRanges();
      this.attr[k].addUpdateRange(0, n * 4);
    }
    this.geo.instanceCount = n;

    // 1. splats
    this.renderer.setRenderTarget(this.rtScene);
    this.renderer.clear();
    this.renderer.render(this.splatScene, this.cam);

    // 2. bloom pyramid
    let src = this.rtScene;
    for (const lv of this.levels) {
      this.matDown.uniforms.uTex.value = src.texture;
      (this.matDown.uniforms.uTexel.value as Vector2).set(1 / src.width, 1 / src.height);
      this.pass(this.matDown, lv.a);
      this.matBlur.uniforms.uTex.value = lv.a.texture;
      (this.matBlur.uniforms.uDir.value as Vector2).set(1 / lv.a.width, 0);
      this.pass(this.matBlur, lv.b);
      this.matBlur.uniforms.uTex.value = lv.b.texture;
      (this.matBlur.uniforms.uDir.value as Vector2).set(0, 1 / lv.a.height);
      this.pass(this.matBlur, lv.a);
      src = lv.a;
    }

    // 3. finish to canvas
    const u = this.matFinal.uniforms;
    u.uScene.value = this.rtScene.texture;
    u.uB1.value = this.levels[0].a.texture;
    u.uB2.value = this.levels[1].a.texture;
    u.uB3.value = this.levels[2].a.texture;
    u.uFrame.value = frame;
    this.pass(this.matFinal, null);
    this.renderer.getContext().finish();
  }

  dispose() {
    this.rtScene.dispose();
    for (const l of this.levels) {
      l.a.dispose();
      l.b.dispose();
    }
    this.renderer.dispose();
  }
}
