import * as THREE from "three";

/**
 * Everything in this scene is light (additive), so depth of field can be done
 * exactly by rendering the scene in depth slices and blurring each slice by its
 * own circle of confusion (see dofPass.ts). Every material weights its
 * fragments into the current slice with a tent function in inverse depth, so
 * neighbouring slices cross-fade and there are no visible steps.
 */
export const SLICE = {
  uSliceC: { value: 0 }, // slice centre in 1/depth
  uSliceS: { value: 1 }, // slice spacing in 1/depth
  uSliceEdge: { value: 0 }, // -1 first slice (open towards far), +1 last (open towards near), 0 inner
  uSliceAll: { value: 1 }, // 1 = no slicing (weight 1)
  uFocus: { value: 12 },
  uFade: { value: 0.045 },
  uRes: { value: new THREE.Vector2(1920, 1080) },
  uPxScale: { value: 1 },
};

const SLICE_GLSL = /* glsl */ `
uniform float uSliceC, uSliceS, uSliceEdge, uSliceAll, uFocus, uFade;
float sliceWeight(float depth){
  if (uSliceAll > 0.5) return 1.0;
  float inv = 1.0 / max(depth, 0.05);
  float t = (inv - uSliceC) / uSliceS;
  if (uSliceEdge < -0.5 && t < 0.0) t = 0.0;
  if (uSliceEdge > 0.5 && t > 0.0) t = 0.0;
  return max(0.0, 1.0 - abs(t));
}
float hazeFade(float depth){
  // distance haze beyond the focus plane, and a soft fade right at the lens
  return exp(-uFade * max(0.0, depth - uFocus)) * smoothstep(0.6, 2.2, depth);
}
`;

export interface PanelParams {
  size: [number, number];
  radius: number;
  border: number;
  frameI: number;
  fillI: number;
  textI: number;
  frameColor: THREE.Color;
  fillColor: THREE.Color;
  textColor: THREE.Color;
  textBright: THREE.Color;
  margin: [number, number];
  cut: number; // fraction of text lines shown (from the top)
}

export function makePanelMaterial(atlas: THREE.Texture, p: PanelParams) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...SLICE,
      uAtlas: { value: atlas },
      uWin: { value: new THREE.Vector4(0, 0, 0.1, 0.1) },
      uSize: { value: new THREE.Vector2(...p.size) },
      uRadius: { value: p.radius },
      uBorder: { value: p.border },
      uFrameI: { value: p.frameI },
      uFillI: { value: p.fillI },
      uTextI: { value: p.textI },
      uFrameColor: { value: p.frameColor },
      uFillColor: { value: p.fillColor },
      uTextColor: { value: p.textColor },
      uTextBright: { value: p.textBright },
      uMargin: { value: new THREE.Vector2(...p.margin) },
      uCut: { value: p.cut },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vDepth;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${SLICE_GLSL}
      uniform sampler2D uAtlas; uniform vec4 uWin; uniform vec2 uSize; uniform float uRadius, uBorder, uFrameI, uFillI, uTextI, uCut, uOpacity;
      uniform vec3 uFrameColor, uFillColor, uTextColor, uTextBright; uniform vec2 uMargin;
      varying vec2 vUv; varying float vDepth;
      void main(){
        float w = sliceWeight(vDepth) * hazeFade(vDepth) * uOpacity;
        if (w <= 0.0) discard;
        vec2 p = (vUv - 0.5) * uSize;
        vec2 q = abs(p) - (uSize * 0.5 - uRadius);
        float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
        float fw = max(fwidth(sd), 1e-5);
        float border = 1.0 - smoothstep(uBorder * 0.5, uBorder * 0.5 + fw, abs(sd + uBorder * 0.5));
        float inside = 1.0 - smoothstep(-fw, 0.0, sd);
        vec2 tuv = (p + uSize * 0.5 - uMargin) / (uSize - 2.0 * uMargin);
        float text = 0.0;
        if (tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0 && (1.0 - tuv.y) < uCut) {
          vec2 a = vec2(mix(uWin.x, uWin.z, tuv.x), 1.0 - mix(uWin.y, uWin.w, 1.0 - tuv.y));
          text = texture2D(uAtlas, a).a;
        }
        vec3 tc = mix(uTextColor, uTextBright, smoothstep(0.75, 1.0, text));
        vec3 c = uFrameColor * border * uFrameI + uFillColor * inside * uFillI + tc * text * uTextI;
        gl_FragColor = vec4(c * w, 1.0);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export interface LineSeg {
  a: [number, number, number];
  b: [number, number, number];
  color: THREE.Color; // already includes intensity
  width: number; // px at 1080p
  dash: number; // world period, 0 = solid
  duty: number;
}

/** Screen-space-width ("fat") lines, instanced, clipped at the near plane. */
export function makeLines(segs: LineSeg[]) {
  const base = new THREE.InstancedBufferGeometry();
  base.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3));
  base.setIndex([0, 1, 2, 2, 1, 3]);
  const n = segs.length;
  const A = new Float32Array(n * 3);
  const B = new Float32Array(n * 3);
  const Cc = new Float32Array(n * 3);
  const P = new Float32Array(n * 3);
  segs.forEach((s, i) => {
    A.set(s.a, i * 3);
    B.set(s.b, i * 3);
    Cc.set([s.color.r, s.color.g, s.color.b], i * 3);
    P.set([s.width, s.dash, s.duty], i * 3);
  });
  base.setAttribute("aA", new THREE.InstancedBufferAttribute(A, 3));
  base.setAttribute("aB", new THREE.InstancedBufferAttribute(B, 3));
  base.setAttribute("aColor", new THREE.InstancedBufferAttribute(Cc, 3));
  base.setAttribute("aP", new THREE.InstancedBufferAttribute(P, 3));
  base.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...SLICE, uNear: { value: 0.2 }, uOpacity: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aA; attribute vec3 aB; attribute vec3 aColor; attribute vec3 aP;
      uniform vec2 uRes; uniform float uPxScale; uniform float uNear;
      varying vec3 vColor; varying float vSide; varying float vHalf; varying float vDepth; varying float vAlong; varying vec2 vDash;
      void main(){
        vec4 va = modelViewMatrix * vec4(aA, 1.0);
        vec4 vb = modelViewMatrix * vec4(aB, 1.0);
        float len = length(aB - aA);
        float s0 = 0.0; float s1 = 1.0;
        if (va.z > -uNear && vb.z > -uNear) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        if (va.z > -uNear) { float t = (-uNear - va.z) / (vb.z - va.z); va = mix(va, vb, t); s0 = t; }
        if (vb.z > -uNear) { float t = (-uNear - vb.z) / (va.z - vb.z); vb = mix(vb, va, t); s1 = 1.0 - t; }
        vec4 ca = projectionMatrix * va;
        vec4 cb = projectionMatrix * vb;
        vec2 sa = ca.xy / ca.w * uRes * 0.5;
        vec2 sb = cb.xy / cb.w * uRes * 0.5;
        vec2 d = sb - sa;
        float dl = length(d);
        vec2 dir = dl > 1e-4 ? d / dl : vec2(1.0, 0.0);
        vec2 nrm = vec2(-dir.y, dir.x);
        float s = position.x;
        vec4 c = mix(ca, cb, s);
        float wpx = max(aP.x * uPxScale, 1.0);
        float half_ = wpx * 0.5 + 1.0;
        c.xy += (nrm * position.y * half_ + dir * (s * 2.0 - 1.0) * half_) * 2.0 / uRes * c.w;
        gl_Position = c;
        vColor = aColor * min(1.0, aP.x * uPxScale);
        vSide = position.y * half_;
        vHalf = wpx * 0.5;
        vDepth = -mix(va.z, vb.z, s);
        vAlong = mix(s0, s1, s) * len;
        vDash = aP.yz;
      }`,
    fragmentShader: /* glsl */ `
      ${SLICE_GLSL}
      uniform float uOpacity;
      varying vec3 vColor; varying float vSide; varying float vHalf; varying float vDepth; varying float vAlong; varying vec2 vDash;
      void main(){
        float w = sliceWeight(vDepth) * hazeFade(vDepth) * uOpacity;
        if (w <= 0.0) discard;
        float cov = clamp(vHalf + 0.5 - abs(vSide), 0.0, 1.0);
        float dash = 1.0;
        if (vDash.x > 0.0) {
          float f = fract(vAlong / vDash.x);
          float aw = fwidth(vAlong / vDash.x);
          dash = 1.0 - smoothstep(vDash.y - aw, vDash.y + aw, f);
        }
        gl_FragColor = vec4(vColor * cov * dash * w, 1.0);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(base, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/** Full-screen background gradient with a soft haze bloom behind the cluster. */
export function makeBackgroundMaterial(c: { edge: THREE.Color; centre: THREE.Color; low: THREE.Color; gain: number }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uEdge: { value: c.edge },
      uCentre: { value: c.centre },
      uLow: { value: c.low },
      uGain: { value: c.gain },
      uHaze: { value: new THREE.Vector2(0.62, 1.05) }, // light from the top, like the reference
      uAspect: { value: 16 / 9 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uEdge, uCentre, uLow; uniform float uGain, uAspect; uniform vec2 uHaze; varying vec2 vUv;
      void main(){
        vec2 d = (vUv - uHaze) * vec2(uAspect, 1.0);
        float h = exp(-(d.x * d.x * 0.35 + d.y * d.y * 1.2));
        vec3 c = mix(uEdge, uCentre, h);
        c = mix(uLow, c, smoothstep(0.0, 0.55, vUv.y));
        gl_FragColor = vec4(c * uGain, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
}
