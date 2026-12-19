// Glass slab geometry, the additive "front coat" (fresnel rim, thin emissive edge, highlight
// sweep) and the shared helpers for the transmission materials.
import {
  CustomBlending,
  OneFactor,
  ZeroFactor,
  BufferGeometry,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  FrontSide,
  Material,
  Shape,
  ShaderMaterial,
  SRGBColorSpace,
  Uniform,
  Vector2,
} from "three";
import { COLORS2, LOOK2 } from "./look2";

export const slabDims = (w: number) => ({
  radius: 0.04 * w, // corner radius ~4% of the width
  depth: 0.015 * w, // slab depth ~1.5% of the width
  bevel: 0.0035 * w,
});

const geoCache = new Map<string, BufferGeometry>();
// A thin rounded slab: extruded rounded rectangle with a small bevel on the face edges.
// (drei <RoundedBox> / RoundedBoxGeometry use one radius for every edge, capped at half the
// depth, so they cannot give a 4%-of-width corner on a 1.5%-deep slab.)
export const slabGeometry = (w: number, h: number) => {
  const key = `${w.toFixed(3)}x${h.toFixed(3)}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const { radius, depth, bevel } = slabDims(w);
  const r = radius - bevel;
  const hw = w / 2 - bevel;
  const hh = h / 2 - bevel;
  const s = new Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const core = depth - 2 * bevel;
  const g = new ExtrudeGeometry(s, {
    depth: core,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, -core / 2); // centred: front face at +depth/2, back face at -depth/2
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  g.computeBoundingSphere();
  geoCache.set(key, g);
  return g;
};

// soft diagonal body gradient (lighter top-left, as in the reference), shared by all panels
let bodyGrad: CanvasTexture | null = null;
export const bodyGradient = () => {
  if (bodyGrad) return bodyGrad;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext("2d")!;
  const lg = g.createLinearGradient(0, 0, 256, 256);
  lg.addColorStop(0, "rgb(255,255,255)");
  lg.addColorStop(0.5, "rgb(178,178,178)");
  lg.addColorStop(1, "rgb(122,122,122)");
  g.fillStyle = lg;
  g.fillRect(0, 0, 256, 256);
  bodyGrad = new CanvasTexture(cv);
  bodyGrad.colorSpace = SRGBColorSpace;
  bodyGrad.needsUpdate = true;
  return bodyGrad;
};

// ---- front coat: drawn additively over the slab and the UI inside it ----
export const coatMaterial = (w: number, h: number, rimScale = 1) => {
  const { radius, depth } = slabDims(w);
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // additive light, but alpha untouched (the layered DOF composites premultiplied bins)
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    side: FrontSide,
    uniforms: {
      uRim: new Uniform(new Color(COLORS2.rim)),
      uHalf: new Uniform(new Vector2(w / 2, h / 2)),
      uRadius: new Uniform(radius),
      uFront: new Uniform(depth / 2),
      uEdgeW: new Uniform(slabDims(w).bevel * 0.5),
      uRimHDR: new Uniform(LOOK2.rimHDR * rimScale),
      uFresnel: new Uniform(LOOK2.fresnel * rimScale),
      uSweep: new Uniform(LOOK2.sweep),
      uSweepPos: new Uniform(0),
      uOpacity: new Uniform(1),
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal; varying vec3 vN; varying vec3 vWorld;
      void main() {
        vLocal = position;
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uRim; uniform vec2 uHalf; uniform float uRadius, uFront, uEdgeW, uRimHDR, uFresnel, uSweep, uSweepPos, uOpacity;
      varying vec3 vLocal; varying vec3 vN; varying vec3 vWorld;
      float sdRound(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main() {
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 N = normalize(vN);
        float ndv = abs(dot(N, V));
        float d = sdRound(vLocal.xy, uHalf, uRadius); // <0 inside, 0 on the outline
        float onFront = smoothstep(uFront * 0.6, uFront * 0.98, vLocal.z);
        float aa = max(fwidth(d), 1e-5);
        // thin bright edge line just inside the outline, plus a faint inner glow
        // one even line over the bevel itself (no second inner arc at the corners)
        float line = 1.0 - smoothstep(uEdgeW - aa, uEdgeW + aa, abs(d + uEdgeW));
        float glow = exp(min(d, 0.0) / (uEdgeW * 9.0)) * 0.12;
        float fres = pow(1.0 - ndv, 3.0);
        // broad soft highlight band that slides across the glass as the camera drifts
        float s = (vWorld.x * 0.8 + vWorld.y * 0.6) - uSweepPos;
        float sweep = exp(-s * s / 1.6) * onFront;
        // light direction: edges facing the key (upper left) about 1.6x the lower-right ones
        vec2 dirn = normalize(vLocal.xy + 1e-4);
        float keyF = 0.75 + 0.45 * clamp(dot(dirn, normalize(vec2(-1.0, 1.0))), -1.0, 1.0);
        vec3 c = uRim * (line * uRimHDR * keyF + glow) * mix(0.55, 1.0, onFront)
               + uRim * fres * uFresnel * keyF * 0.35 * (1.0 - onFront)
               + vec3(0.85, 0.95, 1.0) * sweep * uSweep;
        gl_FragColor = vec4(c * uOpacity, 1.0);
      }`,
  });
};

// MeshTransmissionMaterial reads its `buffer` with texture2D (no blur control). The shared
// buffer here is mipmapped, so patch the lookup to an explicit LOD (frosted-glass blur).
export const patchTransmissionLod = (m: Material, lod: Uniform<number>) => {
  const mm = m as Material & { __lodPatched?: boolean };
  if (mm.__lodPatched) return;
  mm.__lodPatched = true;
  const orig = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (shader, renderer) => {
    orig(shader, renderer);
    shader.uniforms.bufferLod = lod;
    shader.fragmentShader = shader.fragmentShader
      .replace("uniform sampler2D buffer;", "uniform sampler2D buffer;\nuniform float bufferLod;")
      .replace("return texture2D(buffer, fragCoord.xy);", "return textureLod(buffer, fragCoord.xy, bufferLod);");
  };
  m.customProgramCacheKey = () => "mtm-shared-lod";
  m.needsUpdate = true;
};
