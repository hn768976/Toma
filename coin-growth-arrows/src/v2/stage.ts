import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  CatmullRomCurve3,
  AdditiveBlending,
  Color,
  CylinderGeometry,
  DataTexture,
  LinearFilter,
  NoColorSpace,
  RGBAFormat,
  UnsignedByteType,
  DirectionalLight,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Euler,
  Vector2,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { COIN, FPS, SLAB, SPREAD, STACKS, TIMING } from "../config";
import { ARROWS_V2 } from "./config";
import { cameraAt, stackTopAt } from "../CoinWorld";
import { clamp, easeOutCubic, lerp } from "../engine/random";
import { ARROW_BOTTOM_Y, ARROW_HEAD_BASE_Y, ARROW_TIP_Y, SHAFT_HW, makeArrowAlphaMap, makeArrowEmissiveMap, makeArrowGeometry } from "./arrowAssets";
import { buildCoinsV2, CoinAssets } from "./coinAssets";
import { LOOK2, RigPalette } from "./config";

// Layer for objects that must not show up in <ContactShadows> (the floating arrows).
export const LAYER_NO_CONTACT = 1;

const lin = (hex: string) => new Color(hex); // three converts sRGB hex → linear working space

// ---------- pedestal (built in the slab's local space, near corner at maxX / maxZ) ----------
const quarterTube = (
  center: Vector3, // a point on the bevel's axis
  axis: Vector3, // unit axis
  length: number,
  d1: Vector3, // the two unit directions spanning the quarter circle
  d2: Vector3,
  r: number,
  seg = 8,
  steps = 1,
) => {
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let s = 0; s <= steps; s++) {
    for (let k = 0; k <= seg; k++) {
      uv.push(k / seg, s / steps);
      const a = (k / seg) * (Math.PI / 2);
      const n = d1.clone().multiplyScalar(Math.cos(a)).addScaledVector(d2, Math.sin(a));
      const p = center.clone().addScaledVector(axis, (s / steps) * length).addScaledVector(n, r);
      pos.push(p.x, p.y, p.z);
      nrm.push(n.x, n.y, n.z);
    }
  }
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < seg; k++) {
      const a = s * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return fixWinding(g);
};

// make triangle winding agree with the supplied normals (front faces outward)
const fixWinding = (g: BufferGeometry) => {
  const p = g.attributes.position as BufferAttribute;
  const n = g.attributes.normal as BufferAttribute;
  const ix = g.index!.array as unknown as number[];
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), fn = new Vector3(), vn = new Vector3();
  const out: number[] = [];
  for (let t = 0; t < ix.length; t += 3) {
    a.fromBufferAttribute(p, ix[t]);
    b.fromBufferAttribute(p, ix[t + 1]);
    c.fromBufferAttribute(p, ix[t + 2]);
    fn.subVectors(b, a).cross(c.clone().sub(a));
    vn.fromBufferAttribute(n, ix[t]);
    if (fn.dot(vn) < 0) out.push(ix[t], ix[t + 2], ix[t + 1]);
    else out.push(ix[t], ix[t + 1], ix[t + 2]);
  }
  g.setIndex(out);
  return g;
};

const cornerOctant = (center: Vector3, r: number, seg = 8) => {
  // the sphere patch with +x, +y, +z components
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * (Math.PI / 2); // from +y down to the equator
    for (let k = 0; k <= seg; k++) {
      const ph = (k / seg) * (Math.PI / 2); // +z → +x
      const n = new Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
      const q = center.clone().addScaledVector(n, r);
      pos.push(q.x, q.y, q.z);
      nrm.push(n.x, n.y, n.z);
      uv.push(i / seg, k / seg); // u: top (0) → equator (1), as across the edge tubes
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let k = 0; k < seg; k++) {
      const a = i * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return fixWinding(g);
};

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// a side face with a soft vertical gradient in its vertex colours
const sideFace = (w: number, h: number, top: Color, bottom: Color) => {
  const g = new PlaneGeometry(w, h, 1, 24);
  g.translate(0, -h / 2, 0); // top edge at y = 0
  const p = g.attributes.position as BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    const y = -p.getY(i); // depth below the top edge
    c.copy(top).lerp(bottom, Math.pow(smooth(0, 4.2, y), 0.75));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new BufferAttribute(col, 3));
  return g;
};

export type PedestalTop = { geometry: BufferGeometry; matrix: Matrix4 };

const buildPedestal = (p: RigPalette) => {
  const b = LOOK2.bevelRadius;
  const th = SLAB.thickness;
  const { minX, maxX, minZ, maxZ } = SLAB;
  const slab = new Group();
  slab.name = "pedestal";
  slab.rotation.y = SLAB.yaw;
  const cLocal = new Vector3(maxX, 0, maxZ).applyAxisAngle(new Vector3(0, 1, 0), SLAB.yaw);
  slab.position.set(SLAB.corner[0] - cLocal.x, 0, SLAB.corner[1] - cLocal.z);
  slab.updateMatrixWorld(true);

  // top: deep blue, darker toward the back (vertex colours × the reflector's colour)
  const tw = maxX - b - minX, td = maxZ - b - minZ;
  // built in the XY plane (normal +z) because MeshReflectorMaterial takes the mirror
  // plane's normal as the mesh's local +z; the mesh matrix turns it flat onto the slab
  const topGeom = new PlaneGeometry(tw, td, 90, 24);
  topGeom.translate(minX + tw / 2, -(minZ + td / 2), 0);
  {
    const pp = topGeom.attributes.position as BufferAttribute;
    const col = new Float32Array(pp.count * 3);
    const front = lin(p.pedTopFront), back = lin(p.pedTopBack);
    const c = new Color();
    for (let i = 0; i < pp.count; i++) {
      const lx = pp.getX(i), lz = -pp.getY(i);
      const d = Math.hypot(maxX - lx, (maxZ - lz) * 1.6);
      c.copy(front).lerp(back, smooth(2, 34, d));
      col.set([c.r, c.g, c.b], i * 3);
    }
    topGeom.setAttribute("color", new BufferAttribute(col, 3));
  }
  const top: PedestalTop = {
    geometry: topGeom,
    matrix: slab.matrixWorld.clone().multiply(new Matrix4().makeRotationX(-Math.PI / 2)),
  };

  const sideMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.6 });
  const front = new Mesh(sideFace(maxX - b - minX, th - b, lin(p.pedSideTop), lin(p.pedSideBottom)), sideMat);
  front.position.set((minX + maxX - b) / 2, -b, maxZ);
  slab.add(front);
  const sideMatR = sideMat.clone();
  sideMatR.envMapIntensity = 0.95; // lit mid-blue like the reference, not crushed to black
  const right = new Mesh(sideFace(maxZ - b - minZ, th - b, lin(p.pedSideTop), lin(p.pedSideBottom)), sideMatR);
  right.rotation.y = Math.PI / 2;
  right.position.set(maxX, -b, (minZ + maxZ - b) / 2);
  slab.add(right);

  // bevels: a thin rounded edge in the pedestal material (lit by the rig, specular gradient),
  // plus a thin emissive line riding on the bevel's crest (2–3×, the soft cyan glow line)
  const bevelMat = new MeshStandardMaterial({ color: lin(p.pedSideTop), roughness: 0.4, metalness: 0.3 });
  // soft glow band across the top fillets: a smooth bump peaking on the crest (review r4: the
  // front edge should read as a soft bright bevel band, not a hairline)
  const band = (() => {
    const n = 64;
    const data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const g = Math.round(255 * Math.exp(-Math.pow((i / (n - 1) - 0.5) / 0.22, 2)));
      data.set([g, g, g, 255], i * 4);
    }
    const t = new DataTexture(data, n, 1, RGBAFormat, UnsignedByteType);
    t.colorSpace = NoColorSpace;
    t.magFilter = t.minFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  })();
  const bandMat = (k: number) =>
    new MeshStandardMaterial({ color: lin(p.pedSideTop), roughness: 0.4, metalness: 0.3, emissive: lin(p.bevel), emissiveMap: band, emissiveIntensity: k });
  const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
  slab.add(new Mesh(quarterTube(new Vector3(minX, -b, maxZ - b), X, maxX - b - minX, Y, Z, b, 12, 1), bandMat(LOOK2.bevelBand)));
  slab.add(new Mesh(quarterTube(new Vector3(maxX - b, -b, minZ), Z, maxZ - b - minZ, Y, X, b, 12, 1), bandMat(LOOK2.bevelBand * 0.7)));
  slab.add(new Mesh(quarterTube(new Vector3(maxX - b, -th, maxZ - b), Y, th - b, Z, X, b, 8, 1), bevelMat));
  slab.add(new Mesh(cornerOctant(new Vector3(maxX - b, -b, maxZ - b), b, 12), bandMat(LOOK2.bevelBand * 0.85)));
  // Thin emissive lines on the bevel crests. The front-left (bright) and right (dimmer) lines
  // are joined by a quarter-circle arc along the corner sphere's crest whose emission grades
  // from one level to the other: one continuous line, no gap, no overlap hot spot (review r3).
  const lineMat = (k: number, map?: DataTexture) =>
    new MeshStandardMaterial({
      color: new Color(0, 0, 0),
      roughness: 1,
      metalness: 0,
      emissive: lin(p.bevel),
      emissiveIntensity: k,
      emissiveMap: map ?? null,
    });
  const lr = LOOK2.bevelLineRadius;
  const crest = b * Math.SQRT1_2; // the bevel's 45° crest: half the line stands proud of it
  const line = (from: Vector3, axis: Vector3, len: number, k: number) => {
    const g = new CylinderGeometry(lr, lr, len, 8, 1, true);
    g.translate(0, len / 2, 0);
    const m = new Mesh(g, lineMat(k));
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis);
    m.position.copy(from);
    slab.add(m);
  };
  line(new Vector3(minX, -b + crest, maxZ - b + crest), X, maxX - b - minX, LOOK2.bevelEmissive);
  line(new Vector3(maxX - b + crest, -b + crest, minZ), Z, maxZ - b - minZ, LOOK2.bevelEmissiveDim);
  {
    const c = new Vector3(maxX - b, -b + crest, maxZ - b);
    const pts: Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * (Math.PI / 2); // +z (front-left line's end) → +x (right line's end)
      pts.push(new Vector3(c.x + crest * Math.sin(t), c.y, c.z + crest * Math.cos(t)));
    }
    const n = 64;
    const data = new Uint8Array(n * 4);
    const kEnd = LOOK2.bevelEmissiveDim / LOOK2.bevelEmissive;
    for (let i = 0; i < n; i++) {
      const g = Math.round(255 * (1 + (kEnd - 1) * smooth(0, 1, i / (n - 1))));
      data.set([g, g, g, 255], i * 4);
    }
    const map = new DataTexture(data, n, 1, RGBAFormat, UnsignedByteType); // u runs along the arc
    map.colorSpace = NoColorSpace;
    map.magFilter = map.minFilter = LinearFilter;
    map.needsUpdate = true;
    const arc = new TubeGeometry(new CatmullRomCurve3(pts), 24, lr, 8, false);
    slab.add(new Mesh(arc, lineMat(LOOK2.bevelEmissive, map)));
  }
  slab.traverse((o) => {
    o.receiveShadow = true;
  });
  return { slab, top };
};

// ---------- coin shader additions ----------
// 1) Only emissives may bloom (threshold 1.0): the coins' reflected radiance rolls off smoothly
//    above a knee toward 0.97, hue-preserving (all channels by the same factor). No plateau:
//    highlights keep their gradient and their blue-silver tint (review r4: a per-channel
//    shoulder whitened them into flat 240 blobs).
// 2) Edge zone: the 120 reeds are drawn as fine dark grooves in the metal colour, faded by
//    the screen-space reed pitch (derivatives) so they read as regular grooves up close and
//    blend to their average before they can alias or crawl. (A procedural reed *normal*
//    smeared the strip reflections into streaks.) The geometry's own reed facets are shaded
//    smooth (coinAssets.ts).
const coinShader = (m: MeshPhysicalMaterial, reeds: boolean) => {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      "{ float m = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); float k = COIN_KNEE; float w = 0.97 - k; float mc = m <= k ? m : k + w * (m - k) / (m - k + w); outgoingLight *= mc / max(m, 1e-5); }\n#include <opaque_fragment>",
    );
    sh.fragmentShader = sh.fragmentShader.replace("COIN_KNEE", LOOK2.coinKnee.toFixed(3));
    if (!reeds) return;
    sh.uniforms.uReedN = { value: LOOK2.reedCount };
    sh.uniforms.uReedAmp = { value: LOOK2.reedNormalAmp };
    sh.uniforms.uCoinT = { value: COIN.thickness };
    sh.uniforms.uWobble = { value: LOOK2.coinWobble };
    sh.uniforms.uSeamAO = { value: LOOK2.coinSeamAO };
    sh.vertexShader = sh.vertexShader
      .replace("void main() {", "varying vec3 vReedP;\nvarying vec3 vWobble;\nuniform float uWobble;\nvoid main() {")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vReedP = position;
        // per-coin "out of round": a small random normal offset seeded by the instance's
        // position, so the reflected bright/dark bands sit at a different place on each coin
        vWobble = vec3(0.0);
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          vec3 hw = fract(sin(vec3(dot(ip, vec3(12.9898, 78.233, 37.719)), dot(ip, vec3(39.346, 11.135, 83.155)), dot(ip, vec3(73.156, 52.235, 9.151)))) * 43758.5453);
          vWobble = normalize(normalMatrix * vec3(hw.x - 0.5, (hw.y - 0.5) * 0.12, hw.z - 0.5)) * uWobble;
        #endif`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", "uniform float uReedN, uReedAmp, uCoinT, uSeamAO;\nvarying vec3 vReedP;\nvarying vec3 vWobble;\nvoid main() {")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n        normal = normalize(normal + vWobble);")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          // reeds as fine dark grooves in the metal colour (= its reflectance): crisp, evenly
          // spaced lines that don't smear the reflections. Below ~3 px per reed they blend to
          // their average darkening, so nothing can alias or crawl at preview sizes.
          float rr = length(vReedP.xz);
          float pitch = 6.2831853 * rr / uReedN;               // one reed, object units
          float perPx = length(fwidth(vReedP.xz)) / pitch;     // reeds per pixel
          float aa = 1.0 - smoothstep(0.3, 0.45, perPx);       // a pure sine: band-limited, fades near Nyquist
          float h = vReedP.y / uCoinT;
          float band = smoothstep(0.06, 0.14, h) * (1.0 - smoothstep(0.86, 0.94, h));
          float ph = atan(vReedP.z, vReedP.x) * uReedN / 6.2831853;
          float groove = 0.5 + 0.5 * cos(6.2831853 * ph);
          // when a reed spans ≥ ~6 px, sharpen the sine into narrow grooves between flat lands
          groove = mix(groove, smoothstep(0.45, 0.85, groove), 1.0 - smoothstep(0.1, 0.17, perPx));
          diffuseColor.rgb *= 1.0 - uReedAmp * band * mix(0.5, groove, aa);
          // occlusion in the seam between stacked coins: a thin dark line at the wall's ends
          diffuseColor.rgb *= mix(uSeamAO, 1.0, smoothstep(0.0, 0.1, h) * smoothstep(1.0, 0.9, h));
        }`,
      );
  };
  m.customProgramCacheKey = () => (reeds ? "coin-reeds" : "coin-softlimit") + LOOK2.coinKnee;
};

// ---------- arrow face shading (review r3) ----------
// The emission alone read as a flat card. Add a gentle left→right falloff across the face
// (key light from the left) and a brighter rim just inside the outline of head and stem, which
// also lights the extruded walls and bevels: the arrow reads as a bevelled solid. The overall
// brightness, the alpha fade and the geometry are unchanged.
const arrowShading = (m: MeshStandardMaterial) => {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uArrowShade = { value: LOOK2.arrowShade };
    sh.uniforms.uArrowRim = { value: LOOK2.arrowRim };
    sh.vertexShader = sh.vertexShader
      .replace("void main() {", "varying vec2 vArrowP;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vArrowP = position.xy;");
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", "uniform float uArrowShade, uArrowRim;\nvarying vec2 vArrowP;\nvoid main() {")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          vec2 q = vec2(abs(vArrowP.x), vArrowP.y);
          float d;
          if (q.y >= ${ARROW_HEAD_BASE_Y.toFixed(3)}) {
            // inside distance to the head's slanted edges and (outside the stem) its base
            vec2 n = normalize(vec2(0.82, 0.5));
            d = -dot(q, n);
            if (q.x > ${SHAFT_HW.toFixed(3)}) d = min(d, q.y - (${ARROW_HEAD_BASE_Y.toFixed(3)}));
          } else {
            d = ${SHAFT_HW.toFixed(3)} - q.x;
          }
          float rim = 1.0 - smoothstep(0.0, 0.07, max(d, 0.0));
          float shade = 1.0 - uArrowShade * (vArrowP.x + 0.5);
          // the interior dims a little and the rim stays at full: a rim *boost* would vanish
          // in the tone curve's shoulder, a slight interior dip survives it
          totalEmissiveRadiance *= shade * mix(1.0 - uArrowRim, 1.04, rim);
        }`,
      );
  };
  m.customProgramCacheKey = () => "arrow-shading";
};

// ---------- where an arrow's stem fade must end (review r5) ----------
const stemFadeTop = (a: { x: number; z: number; scale: number }, stack: { x: number; z: number; count: number }) => {
  const top = stack.count * COIN.thickness;
  const cam = cameraAt(8).pos;
  const ax = a.x * SPREAD, az = a.z * SPREAD;
  const dA = Math.hypot(cam.x - ax, cam.z - az);
  let h = top;
  for (const s2 of STACKS) {
    if (s2 === stack) continue;
    const sx = s2.x * SPREAD, sz = s2.z * SPREAD;
    const dS = Math.hypot(cam.x - sx, cam.z - sz);
    if (dS <= dA + 0.3) continue; // only stacks behind the arrow
    // lateral offset of the stack from the camera→arrow line of sight
    const vx = (ax - cam.x) / dA, vz = (az - cam.z) / dA;
    const lat = Math.abs((sx - cam.x) * vz - (sz - cam.z) * vx) * (dA / dS);
    if (lat > COIN.radius * (dA / dS) + 0.2 * a.scale) continue; // the stem does not cross it
    // height on the arrow's plane that lines up with that stack's top rim (front edge)
    const rimTop = s2.count * COIN.thickness;
    const dRim = dS - COIN.radius;
    h = Math.max(h, cam.y + (rimTop - cam.y) * (dA / dRim) + 0.05);
  }
  return h;
};

// ---------- arrow halo (review r4) ----------
// The reference has a soft cyan halo hugging the whole arrowhead outline. Bloom only caught the
// white-hot tip (raising the emission washes the heads pastel), so each arrow carries its own
// additive halo quad just behind it: an exponential falloff of the distance to the arrow's
// outline, full around the head and fading down the stem, exactly zero at the quad's edges.
const arrowHalo = (p: RigPalette) => {
  const g = new PlaneGeometry(2.4, 4.4); // x ±1.2, y from +0.9 (above the tip) down to -3.5
  g.translate(0, -1.3, 0);
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uC: { value: lin(p.arrowStem).lerp(lin(p.arrowTip), 0.5) }, uK: { value: 0 }, uW: { value: LOOK2.arrowHaloWidth } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uC; uniform float uK, uW;
      varying vec2 vP;
      void main() {
        vec2 q = vec2(abs(vP.x), vP.y);
        // outside distance to the head triangle (apex 0,0; base y=${ARROW_HEAD_BASE_Y.toFixed(3)}, half-width 0.5)
        vec2 e = vec2(0.5, ${ARROW_HEAD_BASE_Y.toFixed(3)});
        vec2 h = q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0);
        float inside = (q.y < 0.0 && q.y > ${ARROW_HEAD_BASE_Y.toFixed(3)} && q.x < 0.5 * (q.y / ${ARROW_HEAD_BASE_Y.toFixed(3)})) ? -1.0 : 1.0;
        float dHead = min(length(h), length(vec2(max(q.x - 0.5, 0.0), q.y - (${ARROW_HEAD_BASE_Y.toFixed(3)})))) * inside;
        vec2 bq = abs(vec2(q.x, q.y + 1.71)) - vec2(${SHAFT_HW.toFixed(3)}, 0.89);
        float dShaft = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0);
        float d = max(min(dHead, dShaft), 0.0);
        float stem = smoothstep(-1.5, ${ARROW_HEAD_BASE_Y.toFixed(3)} + 0.1, vP.y); // full at the head, fading down the stem
        float a = exp(-d / uW) * (1.0 - smoothstep(0.0, 0.02, -min(dHead, dShaft)));  // outside the silhouette only
        float edge = smoothstep(1.2, 0.95, abs(vP.x)) * smoothstep(0.9, 0.65, vP.y) * smoothstep(-3.5, -3.2, vP.y);
        gl_FragColor = vec4(uC * a * stem * edge * uK, 1.0);
      }`,
  });
  const mesh = new Mesh(g, mat);
  mesh.position.z = -0.14; // just behind the arrow body
  mesh.renderOrder = 9;
  mesh.layers.set(LAYER_NO_CONTACT);
  return { mesh, mat };
};

// ---------- the stage: everything except the pedestal top, environment and post ----------
export type Stage = {
  root: Group;
  top: PedestalTop;
  keyLight: DirectionalLight;
  update: (frame: number, camera: Camera) => void;
  dispose: () => void;
};

export const createStage = (p: RigPalette, assets: CoinAssets): Stage => {
  const root = new Group();
  const { slab, top } = buildPedestal(p);
  root.add(slab);

  // the one real light: a soft shadow-casting key matched to the KEY Lightformer
  const keyLight = new DirectionalLight(lin(p.key), LOOK2.keyLightIntensity);
  keyLight.position.set(...LOOK2.keyLightPos);
  keyLight.target.position.set(0.5, 1.5, -0.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(LOOK2.shadowMapSize, LOOK2.shadowMapSize);
  keyLight.shadow.radius = LOOK2.shadowRadius;
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.015;
  const sc = keyLight.shadow.camera;
  sc.left = -9;
  sc.right = 9;
  sc.top = 9;
  sc.bottom = -9;
  sc.near = 2;
  sc.far = 45;
  sc.updateProjectionMatrix();
  root.add(keyLight, keyLight.target);

  // ---- coins: one InstancedMesh per roughness variant, three material groups each ----
  const coins = buildCoinsV2();
  const R = LOOK2.coinRoughness;
  const variants = LOOK2.coinVariants;
  const coinMats: Material[] = [];
  const meshes: { mesh: InstancedMesh; ids: number[] }[] = [];
  for (let v = 0; v < variants; v++) {
    const dr = variants > 1 ? lerp(-LOOK2.coinRoughnessJitter, LOOK2.coinRoughnessJitter, v / (variants - 1)) : 0;
    const mk = (rough: number, scratch: boolean) => {
      const m = new MeshPhysicalMaterial({
        color: lin(p.coin),
        metalness: 1,
        roughness: rough + dr,
        envMapIntensity: LOOK2.envMapIntensityCoins,
      });
      coinShader(m, !scratch);
      if (scratch && assets.scratch) {
        m.normalMap = assets.scratch;
        m.normalScale = new Vector2(LOOK2.scratchNormalScale, LOOK2.scratchNormalScale);
      }
      coinMats.push(m);
      return m;
    };
    const mats = [mk(R.face, true), mk(R.rim, true), mk(R.edge, false)];
    const ids = coins.map((c, i) => (c.variant === v ? i : -1)).filter((i) => i >= 0);
    if (!ids.length) continue;
    const mesh = new InstancedMesh(assets.geometry, mats, ids.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.name = `coins-v${v}`;
    root.add(mesh);
    meshes.push({ mesh, ids });
  }

  // ---- contact line (review r5): a thin dark ring hugging each stack's base on the pedestal
  // top, fading to exactly zero inside and outside (the coin hides the inner part) ----
  {
    const ringGeom = new PlaneGeometry(COIN.radius * 2.6, COIN.radius * 2.6);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uK: { value: LOOK2.contactLine }, uR: { value: COIN.radius } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uK, uR; varying vec2 vP;
        void main() {
          float r = length(vP) / uR;
          float a = smoothstep(0.9, 1.0, r) * (1.0 - smoothstep(1.0, 1.22, r));
          gl_FragColor = vec4(0.0, 0.01, 0.04, a * uK);
        }`,
    });
    for (const st of STACKS) {
      const m = new Mesh(ringGeom, ringMat);
      m.position.set(st.x * SPREAD, 0.004, st.z * SPREAD);
      m.renderOrder = 2;
      m.layers.set(LAYER_NO_CONTACT);
      root.add(m);
    }
  }

  // ---- arrows: extruded, bevelled, emissive tip → stem fade ----
  const arrowGeom = makeArrowGeometry();
  const emap = makeArrowEmissiveMap(p);
  const amaps: ReturnType<typeof makeArrowAlphaMap>[] = [];
  const arrows = ARROWS_V2.map((a) => {
    const stack = [...STACKS].sort((s1, s2) => Math.hypot(s1.x - a.x, s1.z - a.z) - Math.hypot(s2.x - a.x, s2.z - a.z))[0];
    // the stem's gradient spans only its visible part: it reaches exactly zero at the top surface
    // of its own stack, or higher if the stem would otherwise be drawn across a stack standing
    // behind it (review r5: the front arrow's stem crossed the rear stack's coin edges as a
    // see-through rectangle). That height is where the rear stack's top lines up with the stem
    // from the hero camera (t = 8 s): the fade then ends before the stem reaches any coin.
    const fadeTop = stemFadeTop(a, stack);
    const vStart = clamp(1 - (a.tip - fadeTop) / (a.scale * (ARROW_TIP_Y - ARROW_BOTTOM_Y)), 0, 0.6);
    const amap = makeArrowAlphaMap(256, vStart);
    amaps.push(amap);
    const mat = new MeshStandardMaterial({
      color: lin(p.arrowBody), // dark body: the colour comes from the emission, not a lit pastel surface
      roughness: 0.5,
      metalness: 0.0,
      emissive: new Color(1, 1, 1),
      emissiveMap: emap,
      emissiveIntensity: LOOK2.arrowEmissive,
      alphaMap: amap,
      transparent: true,
      depthWrite: false,
      envMapIntensity: 0.12,
    });
    arrowShading(mat);
    const mesh = new Mesh(arrowGeom, mat);
    mesh.renderOrder = 10;
    mesh.layers.set(LAYER_NO_CONTACT);
    mesh.name = `arrow-${a.order}`;
    root.add(mesh);
    const halo = arrowHalo(p);
    mesh.add(halo.mesh);
    return { cfg: a, mesh, mat, stack, halo };
  });
  const sortedArrows = [...arrows].sort((a, b) => a.cfg.order - b.cfg.order);

  const dummy = new Object3D();
  const q = new Quaternion();
  const e = new Euler();
  const up = new Vector3(0, 1, 0);

  const update = (frame: number, camera: Camera) => {
    const t = frame / FPS;
    // coins: each drops onto its stack with a small settle bounce (as in version 1)
    for (const { mesh, ids } of meshes) {
      ids.forEach((ci, k) => {
        const c = coins[ci];
        let y = c.y;
        let visible = true;
        if (c.landT > 0) {
          const u = (t - (c.landT - TIMING.coinDrop)) / TIMING.coinDrop;
          if (u < 0) visible = false;
          else if (u < 1) {
            const fall = 1 - easeOutCubic(u * 1.15);
            const bounce = u > 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) * 0.06 : 0;
            y = c.y + Math.max(0, fall) * TIMING.dropHeight + bounce;
          }
        }
        // tilt about the coin's centre, lifted so the lowest rim point stays on the coin below
        const lift = Math.sin(Math.max(Math.abs(c.tiltX), Math.abs(c.tiltZ))) * COIN.radius * 0.5;
        dummy.position.set(c.x, y + (c.landT > 0 ? lift : 0), c.z);
        e.set(c.tiltX, 0, c.tiltZ);
        dummy.quaternion.setFromEuler(e).multiply(q.setFromAxisAngle(up, c.rot));
        dummy.scale.setScalar(visible ? 1 : 1e-4);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    // arrows ride on their stacks, rise, then breathe ±10 %
    sortedArrows.forEach((a, idx) => {
      const start = TIMING.arrowsStart + idx * TIMING.arrowStagger;
      const appear = clamp((t - start) / TIMING.arrowRise);
      const fadeIn = clamp((t - start) / (TIMING.arrowRise * 0.4));
      const grow = appear * appear * (3 - 2 * appear);
      const s = a.cfg.scale * lerp(0.35, 1, grow);
      const st = a.stack;
      const tipY = stackTopAt(st, t) + (a.cfg.tip - st.count * COIN.thickness) * (s / a.cfg.scale);
      a.mesh.position.set(a.cfg.x * SPREAD, tipY, a.cfg.z * SPREAD);
      a.mesh.scale.setScalar(s);
      a.mesh.rotation.set(
        0,
        Math.atan2(camera.position.x - a.cfg.x * SPREAD, camera.position.z - a.cfg.z * SPREAD) + LOOK2.arrowFacingOffset,
        0,
      );
      a.mesh.visible = appear > 0;
      const ph = (t - start - TIMING.arrowRise) / TIMING.pulsePeriod;
      const breath = t > start + TIMING.arrowRise ? 1 + LOOK2.arrowBreath * Math.sin(ph * Math.PI * 2 + idx * 0.9) : 1;
      a.mat.opacity = fadeIn;
      a.mat.emissiveIntensity = LOOK2.arrowEmissive * breath * fadeIn;
      a.halo.mat.uniforms.uK.value = LOOK2.arrowHalo * breath * fadeIn;
    });
  };

  const dispose = () => {
    arrowGeom.dispose();
    emap.dispose();
    amaps.forEach((m) => m.dispose());
    arrows.forEach((a) => {
      a.halo.mesh.geometry.dispose();
      a.halo.mat.dispose();
    });
    coinMats.forEach((m) => m.dispose());
  };
  return { root, top, keyLight, update, dispose };
};
