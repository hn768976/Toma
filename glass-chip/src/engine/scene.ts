// The glass-chip scene: a translucent printed substrate with a ring of glowing
// pins, a square die on top, a circuit board below and floating dust, all on a
// turntable in a fixed studio (fixed camera and light).
// Everything is a pure function of time t (seconds): no clocks, no runtime randomness.
import * as THREE from "three";
import { CAMERA, CHIP, DURATION_IN_FRAMES, GROUND, LOOP_SECONDS, PARTICLES, Palette } from "../config";
import { LOOK } from "../look";
import { createComposer } from "./post";
import { mulberry32, range } from "./rng";
import { makeDieTexture, makePrintTexture, makeTraceTexture, roundedRectLength, roundedRectPoint, roundedRectTangent } from "./textures";

const deg = Math.PI / 180;

const maskTexture = (canvas: HTMLCanvasElement, renderer: THREE.WebGLRenderer) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

const NOISE = /* glsl */ `
float vhash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(vhash(i), vhash(i + vec2(1,0)), u.x), mix(vhash(i + vec2(0,1)), vhash(i + vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.07; a *= 0.5; } return s; }
// C4-symmetric fbm so the turntable loop is seamless
float fbm4(vec2 p){ return 0.25 * (fbm(p) + fbm(vec2(-p.y, p.x)) + fbm(-p) + fbm(vec2(p.y, -p.x))); }
float sdRoundRect(vec2 p, float h, float r){ vec2 q = abs(p) - vec2(h - r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
`;

const FOG = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uFogStart;
uniform float uSideFalloff;
uniform float uLightCentre;
uniform vec2 uResolution;
// the studio light sits behind the chip: haze is brightest at screen centre, dimmer at the sides
float sideLight(){ return 1.0 - uSideFalloff * smoothstep(0.08, 0.5, abs(gl_FragCoord.x / uResolution.x - uLightCentre)); }
vec3 applyFog(vec3 c, float dist){
  float f = 1.0 - exp(-pow(max(dist - uFogStart, 0.0) * uFogDensity, 2.0));
  return mix(c, uFogColor * sideLight(), clamp(f, 0.0, 1.0));
}
`;

const VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vNormalW;
void main(){
  vec4 local = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
  #endif
  vLocal = local.xyz;
  vec4 w = modelMatrix * local;
  vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export class ChipEngine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  turntable = new THREE.Group();
  camera: THREE.PerspectiveCamera;
  post: ReturnType<typeof createComposer>;
  particles: THREE.Points;
  dustScene = new THREE.Scene();
  private pxW: number;
  private pxH: number;
  private dieBox: THREE.Box3;
  particleSeeds: { p: THREE.Vector3; r: number; ph: number; s: number; bob: number; k: number }[] = [];
  common: Record<string, THREE.IUniform>;
  private tmp = new THREE.Object3D();
  private up = new THREE.Vector3(0, 1, 0);

  constructor(canvas: HTMLCanvasElement, pxWidth: number, pxHeight: number, palette: Palette) {
    this.pxW = pxWidth;
    this.pxH = pxHeight;
    // opaque die block in turntable space: dust behind it is hidden (the overlay has no depth test)
    const dh = CHIP.die.half;
    this.dieBox = new THREE.Box3(new THREE.Vector3(-dh, 0, -dh), new THREE.Vector3(dh, CHIP.bottom + CHIP.thickness + 0.014 + CHIP.die.height, dh));
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(1);
    renderer.setSize(pxWidth, pxHeight, false);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the grade pass encodes sRGB itself
    renderer.toneMapping = THREE.NoToneMapping;
    this.renderer = renderer;
    this.camera = new THREE.PerspectiveCamera(CAMERA.fovDeg, pxWidth / pxHeight, 0.5, 80);
    const f = LOOK.fog.color;
    this.scene.background = new THREE.Color(f, f, f);
    this.scene.add(this.turntable);

    // fixed studio camera
    const [tx, ty, tz] = CAMERA.target;
    const az = CAMERA.azimuthDeg * deg;
    const el = CAMERA.elevationDeg * deg;
    const d = CAMERA.distance;
    this.camera.position.set(tx + d * Math.cos(el) * Math.sin(az), ty + d * Math.sin(el), tz + d * Math.cos(el) * Math.cos(az));
    this.camera.lookAt(tx, ty, tz);
    this.camera.updateMatrixWorld();

    this.common = {
      uFogColor: { value: new THREE.Vector3(f, f, f) },
      uFogDensity: { value: LOOK.fog.density },
      uFogStart: { value: LOOK.fog.start },
      uSideFalloff: { value: LOOK.fog.sideFalloff },
      uLightCentre: { value: LOOK.fog.lightCentre },
      uTraceFade: { value: new THREE.Vector2(...LOOK.fog.farTraceFade) },
      uResolution: { value: new THREE.Vector2(pxWidth, pxHeight) },
      // horizontal direction from the camera into the scene (for the back light)
      uViewDir: { value: new THREE.Vector2(-Math.sin(az), -Math.cos(az)) },
      uTarget: { value: new THREE.Vector2(tx, tz) },
    };

    this.buildGround();
    this.buildSubstrate();
    this.buildPins();
    this.buildDie();
    this.particles = this.buildParticles();

    this.post = createComposer(renderer, this.scene, this.camera, pxWidth, pxHeight, LOOK, palette, this.dustScene);
  }

  // ---------------------------------------------------------------- board
  buildGround() {
    const g = LOOK.ground;
    const tex = maskTexture(makeTraceTexture(), this.renderer);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...this.common,
        tTraces: { value: tex },
        uHalf: { value: GROUND.half },
        uBase: { value: g.base },
        uTrace: { value: g.trace },
        uMottle: { value: g.mottle },
        uGlow: { value: new THREE.Vector4(g.glowNear, g.glowNearRadius, g.glowWide, g.glowWideRadius) },
        uUnder: { value: g.underChip },
        uBack: { value: new THREE.Vector3(g.backLight, g.backLightStart, g.backLightEnd) },
        uNear: { value: g.nearDarken },
        uChip: { value: new THREE.Vector2(CHIP.half, CHIP.radius) },
      },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        ${NOISE}
        ${FOG}
        uniform sampler2D tTraces;
        uniform float uHalf, uBase, uTrace, uMottle, uUnder, uNear;
        uniform vec4 uGlow;
        uniform vec3 uBack;
        uniform vec2 uChip, uViewDir, uTarget, uTraceFade;
        varying vec3 vWorld;
        varying vec3 vLocal;
        void main(){
          vec2 p = vLocal.xz;                       // board coordinates (turn with the table)
          vec2 uv = (p + uHalf) / (2.0 * uHalf);
          float inside = step(abs(p.x), uHalf) * step(abs(p.y), uHalf);
          float m = texture2D(tTraces, uv).r * inside;
          // far traces melt into the haze (no ghosted structure behind the chip)
          float depth = dot(vWorld.xz - uTarget, uViewDir);
          m *= 1.0 - 0.93 * smoothstep(uTraceFade.x, uTraceFade.y, depth);
          float alb = mix(uBase, uTrace, m);
          // multi-scale mottling (large blotches + medium pattern)
          alb *= 1.0 + (fbm4(p * 0.6) - 0.5) * 2.0 * uMottle + (fbm4(p * 6.0) - 0.5) * uMottle * 0.3;
          // studio light (fixed): the board brightens away from the camera, darkens towards it
          float back = uBack.x * smoothstep(uBack.y, uBack.z, depth) * sideLight();
          float nearF = 1.0 - uNear * smoothstep(0.3, 3.0, -depth);
          // glow spilled by the pins around the chip footprint
          float d = sdRoundRect(p, uChip.x, uChip.y);
          float glow = uGlow.x * exp(-max(d, 0.0) / uGlow.y) + uGlow.z * exp(-max(d, 0.0) / uGlow.w);
          float under = uUnder * (1.0 - smoothstep(-0.25, 0.0, d));
          vec3 col = vec3(alb * (nearF + back + under) + glow * (0.3 + 0.7 * alb / uBase) * 0.25);
          gl_FragColor = vec4(applyFog(col, distance(cameraPosition, vWorld)), 1.0);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), mat);
    this.turntable.add(mesh);
  }

  // ---------------------------------------------------------------- glass
  roundedShape(hx: number, hz: number, r: number) {
    const s = new THREE.Shape();
    s.moveTo(-hx + r, -hz);
    s.lineTo(hx - r, -hz);
    s.absarc(hx - r, -hz + r, r, -Math.PI / 2, 0, false);
    s.lineTo(hx, hz - r);
    s.absarc(hx - r, hz - r, r, 0, Math.PI / 2, false);
    s.lineTo(-hx + r, hz);
    s.absarc(-hx + r, hz - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-hx, -hz + r);
    s.absarc(-hx + r, -hz + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  }

  glassTopMaterial(tex: THREE.Texture, o: { dark: number; bright: number; band: number; printDark: number; printBright: number; alphaDark: number; alphaBright: number; half: number }) {
    const L = LOOK.substrate;
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        ...this.common,
        tPrint: { value: tex },
        uDark: { value: o.dark },
        uBright: { value: o.bright },
        uBand: { value: o.band },
        uPrintDark: { value: o.printDark },
        uPrintBright: { value: o.printBright },
        uAlpha: { value: new THREE.Vector2(o.alphaDark, o.alphaBright) },
        uSplit: { value: new THREE.Vector3(L.split, L.splitSoftness, L.bandWidth) },
        uHalfSize: { value: o.half },
      },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        ${NOISE}
        ${FOG}
        uniform sampler2D tPrint;
        uniform float uDark, uBright, uBand, uPrintDark, uPrintBright, uHalfSize;
        uniform vec2 uAlpha;
        uniform vec3 uSplit;
        varying vec3 vWorld;
        varying vec3 vLocal;
        void main(){
          vec2 uv = (vLocal.xz + uHalfSize) / (2.0 * uHalfSize);
          float pr = texture2D(tPrint, uv).r;
          float sx = gl_FragCoord.x / uResolution.x;
          // the glass reflects a studio that is dark on the left and bright on the right
          float right = smoothstep(uSplit.x, uSplit.x + uSplit.y * 2.0, sx);
          float band = exp(-pow((sx - uSplit.x - uSplit.z * 0.6) / uSplit.z, 2.0));
          float base = mix(uDark, uBright, right);
          base = mix(base, uBand, band * 0.85);
          base *= 1.0 + (fbm4(vLocal.xz * 9.0) - 0.5) * 0.1;   // slight surface variation
          float ink = mix(uPrintDark, uPrintBright, right);
          vec3 col = vec3(mix(base, ink, pr * mix(1.0, 0.45, right)));
          float a = mix(mix(uAlpha.x, uAlpha.y, right), 1.0, pr * 0.6);
          gl_FragColor = vec4(applyFog(col, distance(cameraPosition, vWorld)), a);
        }
      `,
    });
  }

  glassSideMaterial(base: number, rim: number, alpha: number) {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { ...this.common, uBase: { value: base }, uRim: { value: rim }, uA: { value: alpha } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        ${FOG}
        uniform float uBase, uRim, uA;
        varying vec3 vWorld;
        varying vec3 vNormalW;
        void main(){
          vec3 v = normalize(cameraPosition - vWorld);
          vec3 n = normalize(vNormalW);
          float fres = pow(1.0 - abs(dot(n, v)), 3.0);
          float up = smoothstep(0.2, 0.9, n.y);   // bevels facing up catch the light
          float k = max(fres * 0.5, up);
          vec3 col = vec3(mix(uBase, uRim, k));
          gl_FragColor = vec4(applyFog(col, distance(cameraPosition, vWorld)), mix(uA, 0.95, k));
        }
      `,
    });
  }

  buildSubstrate() {
    const L = LOOK.substrate;
    const h = CHIP.half;
    const bev = 0.012;
    const geo = new THREE.ExtrudeGeometry(this.roundedShape(h - bev, h - bev, CHIP.radius - bev), {
      depth: CHIP.thickness - 2 * bev,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 3,
      curveSegments: 16,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, CHIP.bottom + bev, 0);
    const tex = maskTexture(makePrintTexture(), this.renderer);
    const top = this.glassTopMaterial(tex, {
      dark: L.darkSide,
      bright: L.brightSide,
      band: L.band,
      printDark: L.printDark,
      printBright: L.printBright,
      alphaDark: L.alphaDark,
      alphaBright: L.alphaBright,
      half: h,
    });
    const mesh = new THREE.Mesh(geo, [top, this.glassSideMaterial(L.side, L.rim, L.sideAlpha)]);
    mesh.renderOrder = 2;
    this.turntable.add(mesh);
  }

  // ---------------------------------------------------------------- glowing pins
  buildPins() {
    const h = CHIP.half - 0.02;
    const rr = CHIP.radius - 0.02;
    const len = roundedRectLength(h, rr);
    const n = 4 * Math.round(len / 4 / CHIP.pinPitch); // multiple of 4: C4-symmetric
    const pitch = len / n;
    // rectangular pads (the reference's pins read as small bright blocks with clear gaps)
    const geo = new THREE.BoxGeometry(CHIP.pinWidth * 0.85, CHIP.bottom * 0.92, CHIP.pinWidth * 0.6);
    geo.translate(0, CHIP.bottom / 2, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...this.common, uCore: { value: LOOK.pins.core } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        ${FOG}
        uniform float uCore;
        varying vec3 vWorld;
        varying vec3 vLocal;
        void main(){
          // pads are brightest in the middle of their height
          float v = 0.45 + 0.55 * sin(clamp(vLocal.y / ${CHIP.bottom.toFixed(4)}, 0.0, 1.0) * 3.14159);
          gl_FragColor = vec4(applyFog(vec3(uCore * v), distance(cameraPosition, vWorld)), 1.0);
        }
      `,
    });
    const inst = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5) * pitch;
      const [x, z] = roundedRectPoint(d, h, rr);
      const [tx, tz] = roundedRectTangent(d, h, rr);
      this.tmp.position.set(x, 0, z);
      this.tmp.rotation.set(0, -Math.atan2(tz, tx), 0);
      this.tmp.updateMatrix();
      inst.setMatrixAt(i, this.tmp.matrix);
    }
    inst.renderOrder = 1;
    this.turntable.add(inst);
    // dark core under the substrate between the pins
    const gapGeo = new THREE.ExtrudeGeometry(this.roundedShape(h - 0.03, h - 0.03, rr - 0.03), { depth: CHIP.bottom, bevelEnabled: false, curveSegments: 16 });
    gapGeo.rotateX(-Math.PI / 2);
    const gapMat = new THREE.ShaderMaterial({
      uniforms: { ...this.common, uC: { value: LOOK.pins.gap } },
      vertexShader: VERT,
      fragmentShader: `${FOG}\nuniform float uC; varying vec3 vWorld; void main(){ gl_FragColor = vec4(applyFog(vec3(uC), distance(cameraPosition, vWorld)), 1.0); }`,
    });
    this.turntable.add(new THREE.Mesh(gapGeo, gapMat));
  }

  // ---------------------------------------------------------------- die
  buildDie() {
    const D = CHIP.die;
    const L = LOOK.die;
    const y0 = CHIP.bottom + CHIP.thickness;
    const bev = 0.006;
    const geo = new THREE.ExtrudeGeometry(this.roundedShape(D.half - bev, D.half - bev, D.radius), {
      depth: D.height - 2 * bev,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
      curveSegments: 8,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y0 + 0.014 + bev, 0);
    const tex = maskTexture(makeDieTexture(), this.renderer);
    const top = this.glassTopMaterial(tex, {
      dark: L.darkSide,
      bright: L.brightSide,
      band: LOOK.substrate.band,
      printDark: L.print,
      printBright: L.print * 0.8,
      alphaDark: 0.96,
      alphaBright: 0.6,
      half: D.half,
    });
    const mesh = new THREE.Mesh(geo, [top, this.glassSideMaterial(L.side * 0.55, L.side, 0.92)]);
    mesh.renderOrder = 4;
    this.turntable.add(mesh);

    // gull-wing legs along all four sides (C4)
    const legMat = new THREE.ShaderMaterial({
      uniforms: { ...this.common, uC: { value: L.leg } },
      vertexShader: VERT,
      fragmentShader: `${FOG}\nuniform float uC; varying vec3 vWorld; varying vec3 vNormalW; void main(){ float s = 0.55 + 0.45 * max(vNormalW.y, 0.0); gl_FragColor = vec4(applyFog(vec3(uC * s), distance(cameraPosition, vWorld)), 1.0); }`,
    });
    const legGeo = new THREE.BoxGeometry(0.008, 0.016, 0.04);
    const mats: THREE.Matrix4[] = [];
    const nLeg = Math.floor((2 * D.half - 0.1) / D.legPitch);
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < nLeg; i++) {
        const x = -((nLeg - 1) / 2) * D.legPitch + i * D.legPitch;
        const p = new THREE.Vector3(x, y0 + 0.008, D.half + 0.014).applyAxisAngle(new THREE.Vector3(0, 1, 0), (k * Math.PI) / 2);
        this.tmp.position.copy(p);
        this.tmp.rotation.set(0, (k * Math.PI) / 2, 0);
        this.tmp.updateMatrix();
        mats.push(this.tmp.matrix.clone());
      }
    }
    const inst = new THREE.InstancedMesh(legGeo, legMat, mats.length);
    mats.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.renderOrder = 3;
    this.turntable.add(inst);
  }

  // ---------------------------------------------------------------- dust
  // Dust is drawn in its own scene after the depth-of-field pass, as soft round
  // sprites whose size is the specks's own circle of confusion. (Run through the
  // DOF pass, tiny dark specks turn into hollow rings.)
  buildParticles() {
    const r = mulberry32(PARTICLES.seed);
    const base: { p: THREE.Vector3; r: number; ph: number; s: number; bob: number }[] = [];
    for (let i = 0; i < PARTICLES.perQuadrant; i++) {
      base.push({
        p: new THREE.Vector3(range(r, -1.9, 1.9), range(r, 0.3, 1.7), range(r, -1.9, 1.9)), // in view, spread in depth: some sharp, some soft
        r: range(r, 0.04, 0.14),
        ph: range(r, 0, Math.PI * 2),
        s: range(r, 0.006, 0.012) * (r() < 0.25 ? 1.8 : 1),
        bob: range(r, 0.02, 0.08),
      });
    }
    // replicate 4x rotated by 90° so the field maps onto itself after a quarter turn
    for (let k = 0; k < 4; k++) {
      for (const b of base) {
        this.particleSeeds.push({ ...b, k });
      }
    }
    const n = this.particleSeeds.length;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(this.particleSeeds.map((p) => p.s)), 1));
    geo.setAttribute("aVis", new THREE.BufferAttribute(new Float32Array(n), 1));
    const d = LOOK.dof;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...this.common,
        uC: { value: LOOK.particles.color },
        uFocus: { value: d.focusDistance },
        uRange: { value: d.focusRange },
        uBlur: { value: LOOK.particles.blur },
        uPxPerUnit: { value: this.pxH / (2 * Math.tan((CAMERA.fovDeg * deg) / 2)) },
        uK: { value: this.pxW / 1920 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute float aVis;
        uniform float uFocus, uRange, uBlur, uPxPerUnit, uK;
        varying float vCore; varying float vAlpha; varying vec3 vWorld;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vWorld = position;
          float z = -mv.z;
          float core = aSize * uPxPerUnit / z;                        // speck radius in px
          float coc = uBlur * uK * max(0.0, abs(z - uFocus) - 0.25 * uRange);
          float rad = sqrt(core * core + coc * coc) + 0.75 * uK;      // never thinner than ~1.5 px
          vCore = core / rad;
          vAlpha = aVis * clamp(core / rad * 2.2, 0.3, 1.0); // soft blobs stay visible (as in the reference)
          gl_PointSize = 2.0 * rad * 2.0;                             // sprite covers 2x radius
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `${FOG}
        uniform float uC; varying float vCore; varying float vAlpha; varying vec3 vWorld;
        void main(){
          float r = length(gl_PointCoord - 0.5) * 4.0;               // 1.0 = speck radius
          float a = exp(-1.8 * r * r) * vAlpha;
          if (a < 0.002) discard;
          gl_FragColor = vec4(applyFog(vec3(uC), distance(cameraPosition, vWorld) * 0.9), a);
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.dustScene.add(pts);
    return pts;
  }

  // ---------------------------------------------------------------- per frame
  setTime(t: number, frame: number) {
    const w = (2 * Math.PI) / LOOP_SECONDS;
    this.turntable.rotation.y = -((CAMERA.turnDegPerLoop * deg) * t) / LOOP_SECONDS;
    this.turntable.updateMatrixWorld(true);
    const pos = this.particles.geometry.attributes.position as THREE.BufferAttribute;
    const vis = this.particles.geometry.attributes.aVis as THREE.BufferAttribute;
    const camLocal = this.turntable.worldToLocal(this.camera.position.clone());
    const ray = new THREE.Ray();
    this.particleSeeds.forEach((s, i) => {
      // small closed orbits (one cycle per loop) in the quadrant's own frame
      const a = s.ph + w * t;
      const p = this.tmp.position.set(s.p.x + Math.cos(a) * s.r, s.p.y + Math.sin(a * 2) * s.bob, s.p.z + Math.sin(a) * s.r);
      p.applyAxisAngle(this.up, (s.k * Math.PI) / 2);
      // hidden if the die (opaque) or the board (y < 0) sits between it and the camera
      ray.origin.copy(camLocal);
      ray.direction.copy(p).sub(camLocal);
      const len = ray.direction.length();
      ray.direction.divideScalar(len);
      const hit = ray.intersectBox(this.dieBox, new THREE.Vector3());
      const behind = hit !== null && hit.distanceTo(camLocal) < len;
      vis.setX(i, behind ? 0 : 1);
      p.applyMatrix4(this.turntable.matrixWorld);
      pos.setXYZ(i, p.x, p.y, p.z);
    });
    pos.needsUpdate = true;
    vis.needsUpdate = true;
    // grain/dither seed repeats every loop as well
    this.post.grade.uniforms.get("uFrame")!.value = ((frame % DURATION_IN_FRAMES) + DURATION_IN_FRAMES) % DURATION_IN_FRAMES;
  }

  render(t: number, frame: number) {
    this.setTime(t, frame);
    this.post.composer.render(0);
    this.renderer.getContext().finish();
  }

  dispose() {
    this.post.composer.dispose();
    this.renderer.dispose();
  }
}
