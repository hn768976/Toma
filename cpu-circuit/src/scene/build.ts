import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  BOARD_SIZE,
  BOARD_TILE,
  CHIP_E,
  CHIP_N,
  CHIP_SW,
  COLORS,
  DOT_COUNT,
  DUST_COUNT,
  FAN_SPEED_DEG_PER_S,
  IC_AREA,
  IC_CELL,
  SEED,
} from "../config";
import { interp } from "../camera";
import { LOOK } from "../look";
import { mulberry32 } from "../random";
import { makeBoardTextures, makeDotSprite, makeFanTexture, makeScreenTexture } from "./textures";
import { buildLanes, buildTraces, corridorDistance } from "./traces";

const hdr = (c: [number, number, number], k: number) => new THREE.Color(c[0] * k, c[1] * k, c[2] * k);

// keep-out rectangles (chips) as [cx, cz, half]
const KEEP_OUT: [number, number, number][] = [
  [0, 0, 1.45],
  [CHIP_E.x, CHIP_E.z, 0.8],
  [CHIP_SW.x, CHIP_SW.z, 0.8],
  [CHIP_N.x, CHIP_N.z, 0.8],
];
const inKeepOut = (x: number, z: number, m = 0) =>
  KEEP_OUT.some(([cx, cz, h]) => Math.abs(x - cx) < h + m && Math.abs(z - cz) < h + m);

export const buildScene = (renderer: THREE.WebGLRenderer) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LOOK.fog.color);
  scene.fog = new THREE.FogExp2(LOOK.fog.color, LOOK.fog.density);

  // environment for reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  pmrem.dispose();

  // ------------------------------------------------------------ lights
  scene.add(new THREE.HemisphereLight(LOOK.hemi.sky, LOOK.hemi.ground, LOOK.hemi.intensity));
  const key = new THREE.DirectionalLight(LOOK.key.color, LOOK.key.intensity);
  key.position.set(...LOOK.key.dir);
  scene.add(key);
  const fan = new THREE.PointLight(LOOK.fanLight.color, LOOK.fanLight.intensity, LOOK.fanLight.distance, 2);
  fan.position.set(0, LOOK.fanLight.height, 0);
  scene.add(fan);
  for (const [x, z] of [
    [1.35, 0],
    [-1.35, 0],
    [0, 1.35],
    [0, -1.35],
  ]) {
    const l = new THREE.PointLight(LOOK.pinLight.color, LOOK.pinLight.intensity, LOOK.pinLight.distance, 2);
    l.position.set(x * 1.4, 0.45, z * 1.4);
    scene.add(l);
  }
  const blueLights = [
    [1.7, 0.05],
    [0.08, -1.8],
  ].map(([x, z]) => {
    const l = new THREE.PointLight(LOOK.blueLight.color, LOOK.blueLight.intensity, LOOK.blueLight.distance, 2);
    l.position.set(x, 0.25, z);
    scene.add(l);
    return l;
  });
  // coloured spill from the glowing bundles onto the board (gated by trace activity)
  const spill = (
    [
      [-2.4, -0.7, "orange"],
      [-4.2, -1.1, "orange"],
      [-0.7, 2.4, "orange"],
      [-1.1, 4.2, "orange"],
      [3.2, 2.6, "blue"],
      [5.0, 0.4, "blue"],
    ] as [number, number, "orange" | "blue"][]
  ).map(([x, z, c]) => {
    const l = new THREE.PointLight(LOOK.traceSpill[c], 0, LOOK.traceSpill.distance, 2);
    l.position.set(x, 0.35, z);
    scene.add(l);
    return { l, c };
  });
  const nl = new THREE.PointLight(LOOK.nChipLight.color, LOOK.nChipLight.intensity, LOOK.nChipLight.distance, 2);
  nl.position.set(CHIP_N.x, 0.45, CHIP_N.z);
  scene.add(nl);

  // ------------------------------------------------------------ board
  const { albedo, emissive } = makeBoardTextures();
  const rep = BOARD_SIZE / BOARD_TILE;
  albedo.repeat.set(rep, rep);
  emissive.repeat.set(rep, rep);
  const boardMat = new THREE.MeshStandardMaterial({
    map: albedo,
    emissiveMap: emissive,
    emissive: new THREE.Color(1, 1, 1),
    emissiveIntensity: LOOK.boardLineGlow,
    roughness: 0.82,
    metalness: 0.0,
    envMapIntensity: 0.0,
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_SIZE, BOARD_SIZE), boardMat);
  board.rotation.x = -Math.PI / 2;
  scene.add(board);

  // ------------------------------------------------------------ ICs + pins
  const rand = mulberry32(SEED + 7);
  type Box = { x: number; z: number; w: number; d: number; h: number };
  const ics: Box[] = [];
  for (let gx = -IC_AREA; gx < IC_AREA; gx += IC_CELL)
    for (let gz = -IC_AREA; gz < IC_AREA; gz += IC_CELL) {
      const r = rand();
      if (r < 0.2) continue;
      const multi = rand() < 0.3;
      const n = multi ? 2 + Math.floor(rand() * 3) : 1;
      const sz = multi ? 0.07 + rand() * 0.07 : 0.1 + rand() * 0.24;
      const aspect = rand() < 0.5 ? 1 : 0.45 + rand() * 0.4;
      const horiz = rand() < 0.5;
      for (let k = 0; k < n; k++) {
        const w = horiz ? sz : sz * aspect;
        const d = horiz ? sz * aspect : sz;
        const x = gx + IC_CELL / 2 + (multi ? (k % 2) * (w + 0.03) - 0.06 : (rand() - 0.5) * 0.12);
        const z = gz + IC_CELL / 2 + (multi ? Math.floor(k / 2) * (d + 0.03) - 0.06 : (rand() - 0.5) * 0.12);
        if (inKeepOut(x, z, Math.max(w, d) / 2)) continue;
        if (corridorDistance(x, z) < Math.max(w, d) / 2 + 0.02) continue;
        ics.push({ x, z, w, d, h: 0.025 + rand() * (multi ? 0.03 : 0.06) });
      }
    }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const icMat = new THREE.MeshStandardMaterial({
    color: COLORS.ic,
    roughness: 0.38,
    metalness: 0.55,
    envMapIntensity: LOOK.envIntensity,
  });
  const icMesh = new THREE.InstancedMesh(boxGeo, icMat, ics.length);
  const m4 = new THREE.Matrix4();
  const tmpC = new THREE.Color();
  ics.forEach((b, i) => {
    m4.makeScale(b.w, b.h, b.d).setPosition(b.x, b.h / 2, b.z);
    icMesh.setMatrixAt(i, m4);
    const v = 0.75 + rand() * 0.6;
    icMesh.setColorAt(i, tmpC.set(COLORS.ic).multiplyScalar(v));
  });
  scene.add(icMesh);

  // pins on the larger ICs
  const pins: number[][] = [];
  for (const b of ics) {
    if (Math.max(b.w, b.d) < 0.15) continue;
    const both = Math.abs(b.w - b.d) < 0.02;
    const sides: [number, number][] = b.w >= b.d || both ? [[0, 1], [0, -1]] : [];
    if (b.d > b.w || both) sides.push([1, 0], [-1, 0]);
    for (const [sx, sz] of sides) {
      const along = sx === 0 ? b.w : b.d;
      const n = Math.floor((along - 0.04) / 0.035);
      for (let i = 0; i < n; i++) {
        const o = -along / 2 + 0.035 + i * 0.035;
        const px = sx === 0 ? b.x + o : b.x + sx * (b.w / 2 + 0.018);
        const pz = sz === 0 ? b.z + o : b.z + sz * (b.d / 2 + 0.018);
        pins.push([px, pz, sx === 0 ? 0.012 : 0.036, sx === 0 ? 0.036 : 0.012]);
      }
    }
  }
  const pinMat = new THREE.MeshStandardMaterial({ color: "#8d939e", roughness: 0.35, metalness: 0.85 });
  const pinMesh = new THREE.InstancedMesh(boxGeo, pinMat, pins.length);
  pins.forEach(([x, z, w, d], i) => {
    m4.makeScale(w, 0.008, d).setPosition(x, 0.004, z);
    pinMesh.setMatrixAt(i, m4);
  });
  scene.add(pinMesh);

  // ------------------------------------------------------------ glowing SMD dots
  const dots: [number, number, number, number][] = []; // x, z, colour (0 amber / 1 cyan), level
  while (dots.length < DOT_COUNT) {
    const x = (rand() * 2 - 1) * IC_AREA;
    const z = (rand() * 2 - 1) * IC_AREA;
    if (inKeepOut(x, z, 0.05)) continue;
    const cyan = rand() < 0.42 ? 1 : 0;
    const lvl = 0.25 + Math.pow(rand(), 1.6) * 1.0;
    const row = rand() < 0.45 ? 2 + Math.floor(rand() * 4) : 1;
    const horiz = rand() < 0.5;
    for (let k = 0; k < row; k++)
      dots.push([horiz ? x + k * 0.04 : x, horiz ? z : z + k * 0.04, cyan, lvl]);
  }
  const dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1), fog: true });
  const dotMesh = new THREE.InstancedMesh(boxGeo, dotMat, dots.length);
  dots.forEach(([x, z, c, l], i) => {
    m4.makeScale(0.022, 0.012, 0.014).setPosition(x, 0.006, z);
    dotMesh.setMatrixAt(i, m4);
    const col = c ? COLORS.dotCyan : COLORS.dotAmber;
    dotMesh.setColorAt(i, hdr(col, l * LOOK.dotIntensity));
  });
  scene.add(dotMesh);

  // ------------------------------------------------------------ traces
  const lanes = buildLanes();
  const traces = buildTraces(lanes);
  scene.add(traces.mesh);

  // ------------------------------------------------------------ central chip
  const chip = new THREE.Group();
  scene.add(chip);
  const darkMat = new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.45, metalness: 0.5 });
  const subMat = new THREE.MeshStandardMaterial({ color: "#1d1a19", roughness: 0.55, metalness: 0.35 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    chip.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(2.22, 0.04, 2.22), subMat, 0, 0.02, 0);
  // Pin comb and light band are vertical emissive planes facing outward: edge-on
  // (invisible) from the top-down start, a bright comb from low angles — as in the reference.
  const pinGlowMat = new THREE.MeshBasicMaterial({
    color: hdr(COLORS.pinGlow, LOOK.pinIntensity),
    side: THREE.DoubleSide,
  });
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const npins = 34;
  const chipPins = new THREE.InstancedMesh(planeGeo, pinGlowMat, npins * 4 * 2);
  const q = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  let pi = 0;
  const sideRot = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
  for (let sd = 0; sd < 4; sd++)
    for (const [dist, h] of [
      [1.11, 0.075],
      [1.08, 0.09],
    ])
      for (let i = 0; i < npins; i++) {
        const o = -0.95 + (i / (npins - 1)) * 1.9;
        const x = sd === 0 || sd === 1 ? o : sd === 2 ? dist : -dist;
        const z = sd === 0 ? dist : sd === 1 ? -dist : o;
        q.setFromAxisAngle(yAxis, sideRot[sd]);
        m4.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(0.024, h, 1));
        chipPins.setMatrixAt(pi++, m4);
      }
  chip.add(chipPins);
  // glowing light band under the plate (4 outward-facing planes)
  const bandMat = new THREE.MeshBasicMaterial({
    color: hdr([1.0, 0.55, 0.2], LOOK.pinIntensity * 1.2),
    side: THREE.DoubleSide,
  });
  for (let sd = 0; sd < 4; sd++) {
    const m = new THREE.Mesh(planeGeo, bandMat);
    const d = 1.06;
    m.position.set(sd === 2 ? d : sd === 3 ? -d : 0, 0.088, sd === 0 ? d : sd === 1 ? -d : 0);
    m.rotation.y = sideRot[sd];
    m.scale.set(2.12, 0.05, 1);
    chip.add(m);
  }
  add(new THREE.BoxGeometry(2.1, 0.05, 2.1), darkMat, 0, 0.088, 0);
  const plateMat = new THREE.MeshStandardMaterial({
    color: "#3c2419",
    emissive: new THREE.Color(0.05, 0.018, 0.007),
    roughness: 0.42,
    metalness: 0.55,
    envMapIntensity: LOOK.lidEnv,
  });
  add(new THREE.BoxGeometry(2.11, 0.05, 2.11), plateMat, 0, 0.125, 0);
  // lid skirt with blue light slots
  add(new THREE.BoxGeometry(1.96, 0.07, 1.96), darkMat, 0, 0.188, 0);
  const stripMat = new THREE.MeshBasicMaterial({ color: hdr(COLORS.lidStrip, LOOK.stripIntensity) });
  for (const [x, z, w, d] of [
    [0, 0.982, 1.4, 0.006],
    [0, -0.982, 1.4, 0.006],
    [0.982, 0, 0.006, 1.4],
    [-0.982, 0, 0.006, 1.4],
  ])
    add(new THREE.BoxGeometry(w, 0.045, d), stripMat, x, 0.19, z);
  // lid top: rounded slab with a round fan opening
  const shape = new THREE.Shape();
  const hs = 0.93;
  const rr = 0.09;
  shape.moveTo(-hs + rr, -hs);
  shape.lineTo(hs - rr, -hs);
  shape.quadraticCurveTo(hs, -hs, hs, -hs + rr);
  shape.lineTo(hs, hs - rr);
  shape.quadraticCurveTo(hs, hs, hs - rr, hs);
  shape.lineTo(-hs + rr, hs);
  shape.quadraticCurveTo(-hs, hs, -hs, hs - rr);
  shape.lineTo(-hs, -hs + rr);
  shape.quadraticCurveTo(-hs, -hs, -hs + rr, -hs);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.56, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const lidGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 48,
  });
  lidGeo.rotateX(-Math.PI / 2);
  const lidMat = new THREE.MeshStandardMaterial({
    color: "#2a1e1d",
    roughness: 0.42,
    metalness: 0.7,
    envMapIntensity: LOOK.lidEnv,
  });
  const lid = new THREE.Mesh(lidGeo, lidMat);
  lid.position.set(0, 0.225, 0);
  chip.add(lid);
  // recess wall (warm lit) and fan
  const wallMat = new THREE.MeshStandardMaterial({
    color: "#3a1a10",
    emissive: new THREE.Color(0.55, 0.16, 0.05),
    roughness: 0.5,
    metalness: 0.3,
    side: THREE.BackSide,
  });
  add(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 64, 1, true), wallMat, 0, 0.29, 0);
  const fanMat = new THREE.MeshBasicMaterial({
    map: makeFanTexture(),
    color: new THREE.Color(LOOK.fanIntensity, LOOK.fanIntensity, LOOK.fanIntensity),
  });
  const fanDisc = new THREE.Mesh(new THREE.CircleGeometry(0.555, 96), fanMat);
  fanDisc.rotation.x = -Math.PI / 2;
  fanDisc.position.set(0, 0.245, 0);
  chip.add(fanDisc);
  const hubMat = new THREE.MeshStandardMaterial({
    color: "#262c36",
    roughness: 0.35,
    metalness: 0.6,
    envMapIntensity: 0.3,
  });
  const hub = add(new THREE.CylinderGeometry(0.15, 0.16, 0.05, 48), hubMat, 0, 0.27, 0);
  hub.castShadow = false;

  // ------------------------------------------------------------ secondary chips
  const smallPinMat = new THREE.MeshBasicMaterial({ color: hdr(COLORS.pinGlow, LOOK.smallPinIntensity) });
  const smallBandMat = new THREE.MeshBasicMaterial({ color: hdr([1.0, 0.7, 0.4], LOOK.smallPinIntensity) });
  const nTopMat = new THREE.MeshStandardMaterial({
    color: "#2a0f0a",
    emissive: new THREE.Color(0.07, 0.012, 0.004), // dark red-black body; the octagon core carries the glow
    roughness: 0.55,
    metalness: 0.4,
    envMapIntensity: LOOK.lidEnv,
  });
  // secondary chips: dark matte grey top around the screen (no metallic sheen)
  const smallLidMat = new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.7, metalness: 0.15, envMapIntensity: 0.05 });
  const smallChip = (x: number, z: number, screenSeed: number | null) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pkg = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.09, 1.02, 2, 0.02), smallLidMat);
    pkg.position.y = 0.045;
    g.add(pkg);
    // warm pin glow on 4 sides
    const sp = new THREE.InstancedMesh(boxGeo, smallPinMat, 4 * 18);
    let k = 0;
    for (let s = 0; s < 4; s++)
      for (let i = 0; i < 18; i++) {
        const o = -0.42 + (i / 17) * 0.84;
        const [px, pz, w, d] =
          s === 0
            ? [o, 0.55, 0.014, 0.1]
            : s === 1
              ? [o, -0.55, 0.014, 0.1]
              : s === 2
                ? [0.55, o, 0.1, 0.014]
                : [-0.55, o, 0.1, 0.014];
        m4.makeScale(w, 0.014, d).setPosition(px, 0.02, pz);
        sp.setMatrixAt(k++, m4);
      }
    g.add(sp);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.02, 0.98), smallBandMat);
    band.position.y = 0.03;
    g.add(band);
    const top = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.08, 0.9, 2, 0.02), screenSeed === null ? nTopMat : smallLidMat);
    top.position.y = 0.12;
    g.add(top);
    if (screenSeed !== null) {
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.64, 0.64),
        new THREE.MeshBasicMaterial({
          map: makeScreenTexture(screenSeed),
          color: new THREE.Color(LOOK.screenIntensity, LOOK.screenIntensity, LOOK.screenIntensity),
        }),
      );
      scr.rotation.x = -Math.PI / 2;
      scr.position.y = 0.163;
      g.add(scr);
    }
    scene.add(g);
    return g;
  };
  smallChip(CHIP_E.x, CHIP_E.z, 1);
  smallChip(CHIP_SW.x, CHIP_SW.z, 2);
  const nChip = smallChip(CHIP_N.x, CHIP_N.z, null);
  // octagonal hot light + red glow plate on the north chip
  const glowPlate = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.09, 0.025) }),
  );
  glowPlate.rotation.x = -Math.PI / 2;
  glowPlate.rotation.z = Math.PI / 8;
  glowPlate.position.y = 0.162;
  nChip.add(glowPlate);
  const oct = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8),
    new THREE.MeshBasicMaterial({ color: hdr([1.0, 0.86, 0.66], LOOK.nLightIntensity) }),
  );
  oct.rotation.y = Math.PI / 8;
  oct.position.y = 0.175;
  nChip.add(oct);

  // ------------------------------------------------------------ dust
  const dRand = mulberry32(SEED + 31);
  const dust = Array.from({ length: DUST_COUNT }, () => ({
    x: (dRand() * 2 - 1) * 7,
    y: 0.15 + dRand() * 4.5,
    z: (dRand() * 2 - 1) * 7,
    vx: (dRand() - 0.5) * 0.08,
    vy: (dRand() - 0.3) * 0.05,
    vz: (dRand() - 0.5) * 0.08,
  }));
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST_COUNT * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustSprite = makeDotSprite();
  const dustMat = new THREE.PointsMaterial({
    size: LOOK.dust.size,
    map: dustSprite,
    color: new THREE.Color(0.85, 0.9, 1.0).multiplyScalar(LOOK.dust.intensity),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: true,
  });
  const dustPts = new THREE.Points(dustGeo, dustMat);
  // a few large, faint out-of-focus motes close to the camera path
  const bigCount = Math.round(DUST_COUNT * LOOK.dust.bigShare);
  const bigGeo = new THREE.BufferGeometry();
  bigGeo.setAttribute("position", dustGeo.getAttribute("position"));
  bigGeo.setDrawRange(0, bigCount);
  const bigMat = dustMat.clone();
  bigMat.size = LOOK.dust.bigSize;
  bigMat.color = new THREE.Color(0.85, 0.9, 1.0).multiplyScalar(LOOK.dust.bigIntensity);
  const bigPts = new THREE.Points(bigGeo, bigMat);
  bigPts.frustumCulled = false;
  scene.add(bigPts);
  dustGeo.setDrawRange(bigCount, DUST_COUNT - bigCount);
  dustPts.frustumCulled = false;
  scene.add(dustPts);

  const wrap = (v: number, lo: number, hi: number) => lo + ((((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));

  // ------------------------------------------------------------ per-frame update
  const update = (t: number) => {
    traces.mat.uniforms.uTime.value = t;
    (scene.fog as THREE.FogExp2).density = interp(LOOK.fog.densityKeys, t);
    fan.intensity = interp(LOOK.fanLight.intensityKeys, t);
    // blue spill only while the blue bundles are lit
    const on = Math.min(1, Math.max(0, (t - 1.8) / 0.8)) * Math.min(1, Math.max(0, (10.1 - t) / 1.2));
    blueLights.forEach((l) => (l.intensity = LOOK.blueLight.intensity * on));
    const onO = Math.min(1, Math.max(0, (t - 1.0) / 1.0)) * Math.min(1, Math.max(0, (10.3 - t) / 1.5));
    spill.forEach(({ l, c }) => (l.intensity = LOOK.traceSpill.intensity * (c === "orange" ? onO : on)));
    fanDisc.rotation.z = (FAN_SPEED_DEG_PER_S * Math.PI * t) / 180;
    dust.forEach((p, i) => {
      dustPos[i * 3] = wrap(p.x + p.vx * t, -7, 7);
      dustPos[i * 3 + 1] = wrap(p.y + p.vy * t, 0.15, 4.65);
      dustPos[i * 3 + 2] = wrap(p.z + p.vz * t, -7, 7);
    });
    dustGeo.attributes.position.needsUpdate = true;
  };

  return { scene, update, stats: { ics: ics.length, pins: pins.length, dots: dots.length, lanes: lanes.length } };
};
