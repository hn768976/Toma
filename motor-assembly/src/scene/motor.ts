import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COUNTS, DURATION_IN_FRAMES, FPS, LAYOUT, Palette, TIMING } from "../config";
import { LOOK } from "../look";
import { smoothstep } from "../engine/easing";
import { mulberry32 } from "../engine/rng";
import { makeGlowMaterial, makeHoloMaterial, makeHudMaterial, makePartMaterial } from "./materials";

const C = (hex: string) => new THREE.Color(hex);

/* ------------------------------------------------------------------ geometry */

/** Geometry helpers. Everything is built along +X (the assembly axis). */
function lathe(profile: [number, number][], segments = 96) {
  // profile: [radius, x]
  const pts = profile.map(([r, x]) => new THREE.Vector2(r, x));
  const g = new THREE.LatheGeometry(pts, segments);
  g.rotateZ(-Math.PI / 2); // lathe Y axis -> +X
  return g;
}

/** Flat ring with rounded/chamfered edges, from x0 to x1. */
function ringGeo(rOut: number, rIn: number, x0: number, x1: number, chamfer = 0.02, seg = 96) {
  const c = Math.min(chamfer, (x1 - x0) / 3, (rOut - rIn) / 3);
  return lathe(
    [
      [rIn, x0 + c],
      [rIn + c, x0],
      [rOut - c, x0],
      [rOut, x0 + c],
      [rOut, x1 - c],
      [rOut - c, x1],
      [rIn + c, x1],
      [rIn, x1 - c],
      [rIn, x0 + c],
    ],
    seg,
  );
}

/** Extruded shape along +X from x0 (thickness t). */
function extrudeX(shape: THREE.Shape, x0: number, t: number, bevel = 0.015) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: t - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 64,
  });
  g.translate(0, 0, bevel);
  g.rotateY(Math.PI / 2); // +Z -> +X
  g.translate(x0, 0, 0);
  return g;
}

function circlePath(r: number, cx = 0, cy = 0, holes = false) {
  const p = new THREE.Path();
  p.absarc(cx, cy, r, 0, Math.PI * 2, holes);
  return p;
}

function gearShape(rRoot: number, rTip: number, teeth: number, rHole: number) {
  const s = new THREE.Shape();
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const phase = i % 4;
    const r = phase === 1 || phase === 2 ? rTip : rRoot;
    const da = phase === 1 ? 0.18 : phase === 2 ? -0.18 : 0;
    const aa = a + (da * Math.PI * 2) / steps;
    if (i === 0) s.moveTo(Math.cos(aa) * r, Math.sin(aa) * r);
    else s.lineTo(Math.cos(aa) * r, Math.sin(aa) * r);
  }
  s.holes.push(circlePath(rHole, 0, 0, true));
  return s;
}

function stadiumCurve(halfLen: number, radius: number, cx: number) {
  const pts: THREE.Vector3[] = [];
  const nStraight = 40;
  const nArc = 40;
  for (let i = 0; i < nStraight; i++) pts.push(new THREE.Vector3(cx - halfLen + (2 * halfLen * i) / nStraight, radius, 0));
  for (let i = 0; i < nArc; i++) {
    const a = Math.PI / 2 - (Math.PI * i) / nArc;
    pts.push(new THREE.Vector3(cx + halfLen + Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  for (let i = 0; i < nStraight; i++) pts.push(new THREE.Vector3(cx + halfLen - (2 * halfLen * i) / nStraight, -radius, 0));
  for (let i = 0; i < nArc; i++) {
    const a = -Math.PI / 2 - (Math.PI * i) / nArc;
    pts.push(new THREE.Vector3(cx - halfLen + Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  return new THREE.CatmullRomCurve3(pts, true, "centripetal");
}

/* ------------------------------------------------------------- environment */

function buildEnvironment(renderer: THREE.WebGLRenderer, pal: Palette, stripGain: number) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(50, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTop: { value: C(pal.envTop) }, uBot: { value: C(pal.envBottom) } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
      fragmentShader: `uniform vec3 uTop; uniform vec3 uBot; varying vec3 vP; void main(){ float t = smoothstep(-0.35, 0.8, vP.y); gl_FragColor = vec4(mix(uBot, uTop, t), 1.0);} `,
    }),
  );
  env.add(sky);
  // soft-box strips: give chrome its bright streaks
  const stripMat = new THREE.MeshBasicMaterial({ color: C(pal.envStrip).multiplyScalar(stripGain), side: THREE.DoubleSide });
  const strips: [number, number, number, number, number][] = [
    // x, y, z, w, h
    [-10, 22, 14, 14, 2.2],
    [12, 16, -18, 16, 1.4],
    [-24, 8, -6, 1.5, 10],
  ];
  for (const [x, y, z, w, h] of strips) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stripMat);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  return tex;
}

/* --------------------------------------------------------------- canvases */

function canvasTex(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { canvas, ctx, tex };
}

function drawBlueprint(ctx: CanvasRenderingContext2D, size: number, color: string) {
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  const lw = size / 300;
  const circle = (r: number, x = c, y = c) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ctx.lineWidth = lw * 9;
  ctx.globalAlpha = 0.55;
  // gasket outline with three lobes
  const R = size * 0.3;
  ctx.beginPath();
  for (let i = 0; i <= 720; i++) {
    const a = (i / 720) * Math.PI * 2;
    const lobe = Math.pow(Math.max(0, Math.cos(3 * (a - Math.PI / 2))), 6);
    const r = R + lobe * size * 0.13;
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = lw * 5;
  circle(R * 0.86);
  circle(R * 0.55);
  circle(R * 0.47);
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = c + Math.cos(a) * (R + size * 0.08);
    const y = c + Math.sin(a) * (R + size * 0.08);
    circle(size * 0.035, x, y);
    circle(size * 0.055, x, y);
  }
  ctx.lineWidth = lw * 2.5;
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * R * 0.2, c + Math.sin(a) * R * 0.2);
    ctx.lineTo(c + Math.cos(a) * R * 0.86, c + Math.sin(a) * R * 0.86);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawRuler(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = h * 0.02;
  ctx.beginPath();
  ctx.moveTo(w * 0.02, h * 0.15);
  ctx.lineTo(w * 0.98, h * 0.15);
  ctx.stroke();
  for (let i = 0; i < COUNTS.rulerTicks; i++) {
    const x = w * 0.04 + (i * (w * 0.92)) / (COUNTS.rulerTicks - 1);
    const long = i % 4 === 0;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.15);
    ctx.lineTo(x, h * (long ? 0.95 : 0.6));
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------- scene */

export interface MotorSceneOptions {
  palette: Palette;
}

/** Camera progress 0..1 from the measured speed profile (precomputed, frame based). */
const CAM_PROGRESS: number[] = (() => {
  const v = (t: number) => {
    if (t <= TIMING.camAccelEnd) {
      const k = smoothstep(0, TIMING.camAccelEnd, t);
      return TIMING.camStartSpeed + (1 - TIMING.camStartSpeed) * k;
    }
    if (t >= TIMING.camStop) return 0;
    const k = (t - TIMING.camAccelEnd) / (TIMING.camStop - TIMING.camAccelEnd);
    return Math.pow(1 - k, 1.15);
  };
  const out: number[] = [0];
  let acc = 0;
  for (let f = 1; f < DURATION_IN_FRAMES; f++) {
    // trapezoid integration on a fine sub-step
    for (let s = 0; s < 10; s++) {
      const t0 = (f - 1 + s / 10) / FPS;
      const t1 = (f - 1 + (s + 1) / 10) / FPS;
      acc += ((v(t0) + v(t1)) / 2) * (t1 - t0);
    }
    out.push(acc);
  }
  return out.map((x) => x / acc);
})();

export function camProgress(frame: number) {
  const f = Math.max(0, Math.min(DURATION_IN_FRAMES - 1, frame));
  const i = Math.floor(f);
  const j = Math.min(DURATION_IN_FRAMES - 1, i + 1);
  return CAM_PROGRESS[i] + (CAM_PROGRESS[j] - CAM_PROGRESS[i]) * (f - i);
}

export async function buildMotorScene(renderer: THREE.WebGLRenderer, width: number, height: number, opts: MotorSceneOptions) {
  const pal = opts.palette;
  const L = LOOK;
  const rng = mulberry32(1337);
  const scene = new THREE.Scene();
  scene.background = C(pal.background);
  scene.fog = new THREE.FogExp2(C(pal.background), L.fog.density);
  scene.environment = buildEnvironment(renderer, pal, L.lights.envStripSoft);
  // chrome and dark metal get a separate environment with hot soft-box strips,
  // so they show crisp speculars without the strips lighting the plastic
  const envHot = buildEnvironment(renderer, pal, L.lights.envStripHot);
  scene.environmentIntensity = L.lights.envIntensity;

  const camera = new THREE.PerspectiveCamera(LAYOUT.camKeys[0].fov, width / height, 0.1, 200);

  /* lights */
  const hemi = new THREE.HemisphereLight(C(pal.fillSky), C(pal.fillGround), L.lights.fillIntensity);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(C(pal.keyLight), L.lights.keyIntensity);
  key.position.set(...L.lights.keyDir).multiplyScalar(10);
  scene.add(key);
  const rim = new THREE.DirectionalLight(C(pal.rimLight), L.lights.rimIntensity);
  rim.position.set(...L.lights.rimDir).multiplyScalar(10);
  scene.add(rim);

  /* materials */
  const partMat = makePartMaterial({
    color: C(pal.part),
    stripe: C(pal.partStripe),
    stripeStrength: L.materials.stripeStrength,
    roughness: L.materials.partRoughness,
    clearcoat: L.materials.partClearcoat,
  });
  // a little self-light keeps the plastic vivid in shade, like the reference
  partMat.emissive.copy(C(pal.part)).multiplyScalar(L.materials.partGlow);
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: C(pal.metalDark),
    roughness: L.materials.metalRoughness,
    metalness: L.materials.metalMetalness,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
  });
  metalMat.envMap = envHot;
  metalMat.envMapIntensity = L.lights.metalEnv;
  const shaftMat = new THREE.MeshPhysicalMaterial({ color: C(pal.shaft), roughness: 0.3, metalness: 0.7 });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: C(pal.chromeTint),
    roughness: L.materials.chromeRoughness,
    metalness: 1.0,
  });
  chromeMat.envMap = envHot;
  chromeMat.envMapIntensity = L.lights.chromeEnv;
  const bossMat = new THREE.MeshPhysicalMaterial({ color: C(pal.boss), roughness: 0.35, metalness: 0.6 });
  const slotMat = new THREE.MeshStandardMaterial({
    color: C(pal.metalDark).multiplyScalar(0.25),
    emissive: C(pal.slotGlow),
    emissiveIntensity: 0.9,
    roughness: 0.6,
  });
  const whiteSlabMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: C(pal.holoBright),
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const asm = new THREE.Group();
  scene.add(asm);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = asm) => {
    const mesh = new THREE.Mesh(g, m);
    parent.add(mesh);
    return mesh;
  };

  /* shaft */
  const shaft = new THREE.CylinderGeometry(0.26, 0.26, 8.6, 48);
  shaft.rotateZ(-Math.PI / 2);
  shaft.translate(3.7, 0, 0);
  add(shaft, shaftMat);

  /* blue end cap + chrome washer */
  add(lathe([[0, -1.2], [0.16, -1.17], [0.26, -1.07], [0.29, -0.92], [0.29, -0.42], [0, -0.42]], 64), partMat);
  add(ringGeo(0.34, 0.2, -0.46, -0.38, 0.02), chromeMat);

  /* flange plate with bolt holes */
  {
    const s = new THREE.Shape();
    s.absarc(0, 0, 1.36, 0, Math.PI * 2, false);
    s.holes.push(circlePath(0.44, 0, 0, true));
    for (let i = 0; i < COUNTS.flangeHoles; i++) {
      const a = (i / COUNTS.flangeHoles) * Math.PI * 2 + Math.PI / 8;
      s.holes.push(circlePath(0.085, Math.cos(a) * 1.06, Math.sin(a) * 1.06, true));
    }
    add(extrudeX(s, -0.26, 0.16, 0.02), metalMat);
    // inner raised hub
    add(ringGeo(0.62, 0.3, -0.34, -0.1, 0.03), metalMat);
    // pins
    for (let i = 0; i < COUNTS.flangePins; i++) {
      const a = (i / COUNTS.flangePins) * Math.PI * 2 + Math.PI / 4;
      const pin = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 20);
      pin.rotateZ(-Math.PI / 2);
      pin.translate(0.15, Math.cos(a) * 1.18, Math.sin(a) * 1.18);
      add(pin, chromeMat);
    }
  }

  /* inner dark sleeve (seen through the first hologram) + bright slabs */
  add(ringGeo(0.62, 0.26, 0.2, 2.2, 0.04), metalMat);
  for (let i = 0; i < COUNTS.innerSlabs; i++) {
    const a = (i / COUNTS.innerSlabs) * Math.PI * 2 + 0.4;
    const slab = new THREE.BoxGeometry(0.34, 0.03, 0.07);
    slab.translate(1.55 + (i % 2) * 0.35, 0.67, 0);
    slab.rotateX(a);
    add(slab, whiteSlabMat);
  }

  /* blue rings, chrome bearing ring, gear, big thin disc */
  add(ringGeo(1.3, 0.95, 2.26, 2.48, 0.045), partMat);
  add(ringGeo(1.36, 1.27, 2.49, 2.55, 0.01), chromeMat);
  add(ringGeo(1.12, 0.78, 2.57, 2.77, 0.035), partMat);
  const gear = add(extrudeX(gearShape(0.52, 0.62, COUNTS.gearTeeth, 0.27), 2.78, 0.34, 0.012), partMat);
  add(ringGeo(1.62, 1.36, 3.28, 3.34, 0.01), metalMat);
  add(ringGeo(1.64, 1.6, 3.27, 3.35, 0.008), partMat);

  /* rotor: end flanges with bolt ring, body, dark bars */
  add(ringGeo(0.9, 0.26, 3.62, 3.86, 0.04), partMat);
  for (let i = 0; i < COUNTS.rotorBolts; i++) {
    const a = (i / COUNTS.rotorBolts) * Math.PI * 2 + 0.2;
    const b = new THREE.SphereGeometry(0.065, 24, 12);
    b.scale(0.6, 1, 1);
    b.translate(3.6, Math.cos(a) * 0.68, Math.sin(a) * 0.68);
    add(b, chromeMat);
  }
  add(lathe([[0.26, 3.86], [0.76, 3.86], [0.78, 3.9], [0.78, 5.66], [0.76, 5.7], [0.26, 5.7]], 96), partMat);
  add(ringGeo(0.84, 0.26, 5.7, 5.84, 0.03), partMat);
  for (let i = 0; i < COUNTS.rotorBars; i++) {
    const a = (i / COUNTS.rotorBars) * Math.PI * 2;
    const bar = new RoundedBoxGeometry(1.45, 0.2, 0.26, 3, 0.07);
    bar.translate(4.78, 0.79, 0);
    bar.rotateX(a);
    add(bar, metalMat);
  }

  /* bearing sleeve, collar with lugs, chrome rings, boss */
  add(ringGeo(0.36, 0.25, 6.0, 6.5, 0.03), chromeMat);
  add(ringGeo(0.96, 0.4, 6.5, 6.84, 0.05), partMat);
  for (let i = 0; i < COUNTS.collarLugs; i++) {
    const a = (i / COUNTS.collarLugs) * Math.PI * 2 + Math.PI / 4;
    const lug = new RoundedBoxGeometry(0.3, 0.26, 0.24, 3, 0.06);
    lug.translate(6.67, 1.0, 0);
    lug.rotateX(a);
    add(lug, partMat);
  }
  const bossGrp = new THREE.Group();
  bossGrp.position.x = LAYOUT.bossShift;
  asm.add(bossGrp);
  const torusA = new THREE.TorusGeometry(0.86, 0.022, 16, 128);
  torusA.rotateY(Math.PI / 2);
  torusA.translate(7.02, 0, 0);
  add(torusA, chromeMat, bossGrp);
  const torusB = new THREE.TorusGeometry(0.96, 0.018, 16, 128);
  torusB.rotateY(Math.PI / 2 + 0.08);
  torusB.translate(7.18, 0, 0);
  add(torusB, chromeMat, bossGrp);
  add(lathe([[0.26, 6.92], [0.44, 6.95], [0.47, 7.02], [0.47, 7.5], [0.6, 7.56], [0.6, 7.62], [0.26, 7.62]], 96), bossMat, bossGrp);
  add(ringGeo(0.5, 0.44, 7.0, 7.06, 0.01), chromeMat, bossGrp);

  const housingGrp = new THREE.Group();
  housingGrp.position.x = LAYOUT.housingShift;
  asm.add(housingGrp);
  /* housing: big drum with recessed face, bolts, side slots */
  add(
    lathe(
      [
        [0.62, 7.66],
        [1.0, 7.66],
        [1.05, 7.6],
        [1.12, 7.58],
        [1.72, 7.58],
        [1.765, 7.61],
        [1.77, 7.66],
        [1.77, 9.4],
        [0.62, 9.4],
      ],
      128,
    ),
    metalMat,
    housingGrp,
  );
  add(ringGeo(1.12, 1.06, 7.56, 7.64, 0.01), chromeMat, housingGrp);
  for (let i = 0; i < COUNTS.housingBolts; i++) {
    const a = (i / COUNTS.housingBolts) * Math.PI * 2 + 0.3;
    const b = new THREE.SphereGeometry(0.075, 24, 12);
    b.scale(0.55, 1, 1);
    b.translate(7.57, Math.cos(a) * 1.38, Math.sin(a) * 1.38);
    add(b, chromeMat, housingGrp);
  }
  for (let i = 0; i < COUNTS.housingSlots; i++) {
    const a = (i / COUNTS.housingSlots) * Math.PI * 2 + 0.15;
    const slot = new RoundedBoxGeometry(0.7, 0.09, 0.26, 3, 0.03);
    slot.translate(7.95 + (i % 2) * 0.5, 1.768, 0); // sunk into the drum: reads as a groove
    slot.rotateX(a);
    add(slot, slotMat, housingGrp);
  }

  /* chrome wire loop (rotates about the axis) */
  const wire = new THREE.Group();
  asm.add(wire);
  add(new THREE.TubeGeometry(stadiumCurve(3.55, 1.2, 3.55), 600, 0.027, 12, true), chromeMat, wire);

  /* holographic shells */
  const holoMats: THREE.ShaderMaterial[] = [];
  const glow = (r: number, x0: number, x1: number, intensity: number) => {
    const g = new THREE.CylinderGeometry(r, r, x1 - x0, 96, 1, true);
    g.rotateZ(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, 0);
    const m = add(g, makeGlowMaterial(C(pal.holo), intensity, L.fog.density));
    m.renderOrder = 9;
  };
  const holo = (r: number, x0: number, x1: number, seed: number, grid: number, intensity = 1, fill = 0.05, width = 0.1, cols = COUNTS.holoColumns, segsPerUnit = COUNTS.holoSegments * 0.5, grad = 0) => {
    const len = x1 - x0;
    const g = new THREE.CylinderGeometry(r, r, len, 160, 1, true);
    g.rotateZ(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, 0);
    // flip v so it runs with +X
    const mat = makeHoloMaterial({
      color: C(pal.holo),
      bright: C(pal.holoBright),
      cols,
      fill,
      width,
      segs: segsPerUnit * len,
      grad,
      length: len,
      seed,
      grid,
      intensity: L.materials.holoIntensity * intensity,
      fresnel: L.materials.holoFresnel,
      fogColorDensity: L.fog,
    });
    holoMats.push(mat);
    const m = add(g, mat);
    m.renderOrder = 10;
    return m;
  };
  holo(0.8, 0.15, 2.28, 11, 0.0, 5.0, 0.03, 0.05, 560, 2.4, 1.0);
  glow(0.78, 0.15, 2.28, 0.75);
  glow(1.0, 3.45, 6.25, 0.08);
  holo(0.64, 0.3, 2.1, 23, 0.0, 0.55);
  holo(1.03, 3.45, 6.25, 37, 0.7, 0.75, 0.03, 0.05, 560, 2.4, 0.0);
  holo(0.8, 3.92, 5.64, 41, 0.6, 0.12);

  /* floor */
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uFloor: { value: C(pal.floor) },
      uFar: { value: C(pal.floorFar) },
      uHatch: { value: C(pal.floorHatch) },
      uLine: { value: C(pal.floorLine) },
      uFog: { value: C(pal.background) },
      uFogDensity: { value: L.fog.density },
      uGain: { value: L.floorGain },
      uWeave: { value: L.floorWeave },
    },
    vertexShader: `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFloor, uFar, uHatch, uLine, uFog; uniform float uFogDensity; uniform float uGain; uniform float uWeave;
      varying vec3 vW; varying float vD;
      float aaLine(float v, float w){ float fw = fwidth(v); return 1.0 - smoothstep(w, w + fw * 1.25, abs(fract(v) - 0.5)); }
      void main(){
        // light pool in front of the assembly, darker away from it
        float pool = exp(-pow(max(vW.z - 1.6, 0.0) / 6.0, 2.0)) * smoothstep(-3.0, 1.0, vW.z);
        vec3 col = mix(uFar, uFloor * 1.3, pool);
        // soft contact shadow under the assembly
        float sh = exp(-vW.z * vW.z / 3.2) * smoothstep(-2.0, 0.0, vW.x) * smoothstep(10.5, 8.5, vW.x);
        col *= 1.0 - 0.2 * sh;
        // hatched tiles behind the assembly
        float behind = smoothstep(-1.1, -1.5, vW.z);
        float hatch = aaLine((vW.x + vW.z) * 7.0, 0.3);
        vec3 hcol = mix(uHatch * 1.05, uLine * 1.05, hatch);
        col = mix(col, hcol, behind);
        // fine woven (carbon-like) texture over the whole floor
        float wa = aaLine((vW.x + vW.z) * 11.0, 0.18);
        float wb = aaLine((vW.x - vW.z) * 11.0, 0.18);
        float cell = step(0.5, fract((vW.x + vW.z) * 5.5)) == step(0.5, fract((vW.x - vW.z) * 5.5)) ? 1.0 : 0.0;
        col *= 1.0 + uWeave * (0.55 * cell - 0.25 + 0.35 * max(wa, wb));
        // tile seams (3 unit grid)
        float seam = max(aaLine(vW.x / 3.0 + 0.5, 0.485), aaLine(vW.z / 3.0 + 0.5, 0.485));
        col = mix(col, mix(uLine, uHatch * 0.35, behind), seam * (0.35 + 0.55 * behind));
        float fog = 1.0 - exp(-uFogDensity * uFogDensity * vD * vD);
        gl_FragColor = vec4(mix(col * uGain, uFog, fog), 1.0);
      }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = LAYOUT.floorY;
  scene.add(floor);

  /* HUD: blueprint outline floating in front of the flange */
  {
    const { ctx, tex } = canvasTex(2048, 2048);
    drawBlueprint(ctx, 2048, pal.hudWhite);
    tex.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9), makeHudMaterial(tex, 0.3));
    m.position.set(-1.6, 0.75, 0.75);
    m.rotation.y = -Math.PI / 2;
    m.renderOrder = 20;
    scene.add(m);
  }
  const onFloor = (mesh: THREE.Mesh, x: number, z: number, rotZ = 0) => {
    mesh.rotation.set(-Math.PI / 2, 0, rotZ);
    mesh.position.set(x, LAYOUT.floorY + 0.004, z);
    mesh.renderOrder = 5;
    scene.add(mesh);
  };
  /* HUD: ruler ticks */
  {
    const { ctx, tex } = canvasTex(2048, 256);
    drawRuler(ctx, 2048, 256, pal.hudWhite);
    tex.needsUpdate = true;
    onFloor(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), makeHudMaterial(tex, 0.9, 2.6)), -0.75, -1.2, Math.PI / 2);
  }
  /* HUD: counting number */
  const num = canvasTex(1024, 256);
  const numMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), makeHudMaterial(num.tex, 1, 2.4));
  onFloor(numMesh, 2.5, 0.55, -0.42);
  let lastNum = "";
  const drawNumber = (s: string) => {
    if (s === lastNum) return;
    lastNum = s;
    const { ctx, canvas } = num;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = pal.hudNumber;
    ctx.font = "170px 'HudMono'";
    ctx.textBaseline = "middle";
    const chars = s.split("");
    let x = 60;
    for (const ch of chars) {
      ctx.lineWidth = 7;
      ctx.strokeStyle = pal.hudNumber;
      ctx.strokeText(ch, x, 128);
      ctx.fillText(ch, x, 128);
      x += ch === "." ? 80 : 118;
    }
    num.tex.needsUpdate = true;
  };
  /* HUD: dash indicator lines (cyan bars slide along thin lines) */
  const dash = canvasTex(2048, 1024);
  const dashMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), makeHudMaterial(dash.tex, 1, 2.4));
  onFloor(dashMesh, 5.75, 0.8);
  const dashSeeds = Array.from({ length: COUNTS.dashLines }, () => [rng(), rng(), rng()]);
  const drawDashes = (t: number) => {
    const { ctx, canvas } = dash;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < COUNTS.dashLines; i++) {
      const y = h * (0.14 + i * 0.24);
      const [s0, s1, s2] = dashSeeds[i];
      const x0 = w * (0.02 + 0.1 * s0);
      const x1 = w * 0.97;
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = pal.hudCyan;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
      ctx.fillStyle = pal.hudWhite;
      ctx.beginPath();
      ctx.arc(x1, y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.hudCyan;
      const p = 0.5 + 0.5 * Math.sin(t * (0.6 + s1 * 0.8) + s2 * 6.28);
      const bx = x0 + (x1 - x0) * (0.12 + 0.45 * p);
      const bl = w * (0.08 + 0.1 * s1);
      ctx.beginPath();
      ctx.roundRect(bx, y - 20, bl, 40, 20);
      ctx.fill();
    }
    dash.tex.needsUpdate = true;
  };

  // camera keys mapped onto the progress curve, Catmull-Rom between them
  const keys = LAYOUT.camKeys.map((k) => ({
    p: camProgress(k.at),
    v: [...k.target, ...k.offset, k.fov],
  }));
  const camAt = (p: number) => {
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const k0 = keys[Math.max(0, i - 1)];
    const k1 = keys[i];
    const k2 = keys[i + 1];
    const k3 = keys[Math.min(keys.length - 1, i + 2)];
    const u = Math.min(1, Math.max(0, (p - k1.p) / (k2.p - k1.p)));
    return k1.v.map((_, j) => {
      const m1 = ((k2.v[j] - k0.v[j]) / Math.max(1e-6, k2.p - k0.p)) * (k2.p - k1.p);
      const m2 = ((k3.v[j] - k1.v[j]) / Math.max(1e-6, k3.p - k1.p)) * (k2.p - k1.p);
      const u2 = u * u;
      const u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * k1.v[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2.v[j] + (u3 - u2) * m2;
    });
  };
  const target = new THREE.Vector3();

  const update = (frame: number) => {
    const t = frame / FPS;
    const c = camAt(camProgress(frame));
    target.set(c[0], c[1], c[2]);
    camera.position.set(c[0] + c[3], c[1] + c[4], c[2] + c[5]);
    camera.fov = c[6];
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    camera.updateMatrixWorld();

    wire.rotation.x = LAYOUT.wireStart + t * TIMING.wireSpin;
    gear.rotation.x = t * TIMING.gearSpin;
    for (const m of holoMats) {
      m.uniforms.uTime.value = t;
      m.uniforms.uScroll.value = TIMING.holoScroll;
    }
    const step = Math.floor(t / TIMING.numberStep);
    drawNumber((TIMING.numberStart + step * TIMING.numberDelta).toFixed(2));
    drawDashes(t);
    const dIn = smoothstep(TIMING.dashesIn[0], TIMING.dashesIn[1], t);
    (dashMesh.material as THREE.MeshBasicMaterial).opacity = dIn;
  };

  const focusDistance = () => camera.position.distanceTo(target);
  return { scene, camera, update, focusDistance };
}
