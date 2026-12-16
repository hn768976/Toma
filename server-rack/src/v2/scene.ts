// V2 revision of the server-rack scene. Same rack layout, camera path and depth of field as V1
// (../scene.ts); changes: dark graphite / black metal drive trays (powder-coated upper fronts,
// brushed lower fronts, perforated mesh vent panels, crisp bevels, metal latches), charcoal rack
// frame and dark metal handles, a status + an activity LED per drive with seeded blink patterns,
// a neat cable bundle along the top rail instead of the orange latch, darker cool lighting with
// blue rim light and light haze, and a second rack row receding in soft focus on the left.
import * as THREE from "three";
import { Builder } from "../engine/Stage";
import { hash01, mulberry32 } from "../engine/random";
import { GlbPart, parseGlb } from "../engine/glb";
import caddyGlb from "../models/caddy_v2";
import server1uGlb from "../models/server1u";
import { CAMERA, RACK } from "../config";
import { CABLES, DURATION_IN_FRAMES, FPS, LAYOUT, LEDS, NEIGHBOURS, PALETTE, RackPalette } from "./config";
import { LOOK, RackLook } from "./look";

const c = (hex: string) => new THREE.Color(hex);
const smooth = (t: number) => t * t * (3 - 2 * t);

// ---------- procedural textures (canvas, seeded) ----------
// multi-scale value noise; `streak` adds per-column streaks (brushed metal along v)
const noiseTex = (size: number, streak: number, fine: number, seed: number) => {
  const r = mulberry32(seed);
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(size, size);
  const grid = (n: number) => Array.from({ length: n * n }, () => r());
  const lv = [grid(4), grid(16), grid(64)];
  const sample = (arr: number[], n: number, x: number, y: number) => {
    const fx = (x / size) * n;
    const fy = (y / size) * n;
    const x0 = Math.floor(fx) % n;
    const y0 = Math.floor(fy) % n;
    const x1 = (x0 + 1) % n;
    const y1 = (y0 + 1) % n;
    const tx = smooth(fx - Math.floor(fx));
    const ty = smooth(fy - Math.floor(fy));
    const a = arr[y0 * n + x0] * (1 - tx) + arr[y0 * n + x1] * tx;
    const b = arr[y1 * n + x0] * (1 - tx) + arr[y1 * n + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
  const col = Array.from({ length: size }, () => r());
  const col2 = Array.from({ length: size }, () => r());
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = streak * (0.6 * (col[x] - 0.5) + 0.4 * (col2[(x * 7) % size] - 0.5));
    const v = 0.5 + 0.22 * (sample(lv[0], 4, x, y) - 0.5) + 0.14 * (sample(lv[1], 16, x, y) - 0.5) + 0.08 * (sample(lv[2], 64, x, y) - 0.5) + s + fine * (r() - 0.5);
    const o = (y * size + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.max(0, Math.min(255, Math.round(v * 255)));
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

// perforated sheet: staggered round holes (one tile = 2 x 2 holes)
const perfTex = () => {
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#c8ccd2";
  g.fillRect(0, 0, S, S);
  g.fillStyle = "#000000";
  const r = S * 0.17;
  for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.75, 0.25 - 0.5], [0.25, 0.75 + 0.5]] as const) {
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      g.beginPath();
      g.arc((x + dx) * S, (y + dy) * S, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const softDot = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.3)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
};

// LED lens: hot core, saturated rim (the instance colour carries the hue and HDR intensity)
const lensTex = () => {
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 40;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(32, 20, 2, 32, 20, 30);
  grad.addColorStop(0, "rgb(255,255,255)");
  grad.addColorStop(0.45, "rgb(150,150,150)");
  grad.addColorStop(1, "rgb(70,70,70)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 40);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  return t;
};
const bboxUv = (geo: THREE.BufferGeometry) => {
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) - b.min.x) / Math.max(1e-6, b.max.x - b.min.x);
    uv[i * 2 + 1] = (p.getY(i) - b.min.y) / Math.max(1e-6, b.max.y - b.min.y);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
};

// planar UVs from the front plane (x, y in metres / tile size); GLB parts have no UVs
const planarUv = (geo: THREE.BufferGeometry, tileX: number, tileY: number) => {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    // fronts project on (x, y); side faces on (z, y); top/bottom faces on (x, z)
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const u = ax > 0.6 ? p.getZ(i) : p.getX(i);
    const v = ay > 0.6 ? p.getZ(i) : p.getY(i);
    uv[i * 2] = u / tileX;
    uv[i * 2 + 1] = v / tileY;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
};

// ---------- environment: dark cool room with an overhead strip (for bevel reflections) ----------
const buildEnv = (renderer: THREE.WebGLRenderer, P: RackPalette) => {
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { top: { value: c(P.envTop) }, bottom: { value: c(P.envBottom) } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
        fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*0.5+0.5,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,2.0))*0.45, 1.0);} ",
      }),
    ),
  );
  const box = (col: string, k: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  box(P.rim, 4.0, 10, 0.8, [0, 7, 1.5]); // overhead cool strip: crisp highlights on lips and rails
  box(P.key, 1.6, 6, 3, [-3, 3, 5]); // soft front-left panel: gentle gradient on the fronts
  box(P.rim, 2.0, 1.0, 6, [7, 0.5, -2]); // cool strip right-behind: side trims
  box(P.card, 1.5, 5, 2.5, [-6, 0.8, 3.2]); // soft card the tray fronts mirror towards the camera (sheen)
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(envScene, 0.02).texture;
  pm.dispose();
  return tex;
};

// deep dark gradient behind everything (not flat black)
const backdrop = (P: RackPalette) =>
  new THREE.Mesh(
    new THREE.SphereGeometry(5, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { top: { value: c(P.bgTop) }, bottom: { value: c(P.bgBottom) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
      fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = smoothstep(-0.4, 0.7, vP.y); gl_FragColor = vec4(mix(bottom, top, h), 1.0);} ",
    }),
  );

type Led = { mesh: THREE.InstancedMesh; idx: number; col: THREE.Color; kind: "status" | "activity"; mode: number; rate: number; duty: number; phase: number; level: number };

// ---------- the scene ----------
// P: colour scheme (PALETTE = neutral dark metal under cool light; PALETTE_CRIMSON = the 02 variant)
export const makeRackBuilderV2 = (P: RackPalette = PALETTE, L: RackLook = LOOK): Builder => ({ renderer }) => {
  const scene = new THREE.Scene();
  scene.background = c(P.bgBottom);
  scene.fog = new THREE.FogExp2(c(P.fog), L.fogDensity);
  scene.environment = buildEnv(renderer, P);
  scene.environmentIntensity = L.envIntensity;
  scene.add(backdrop(P));

  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 16 / 9, 0.01, 6);

  // lights: dim cool key, cool blue rim from above-behind (lips, rails) and right-behind (trims)
  scene.add(new THREE.HemisphereLight(c(P.envTop), c(P.envBottom), L.hemiIntensity));
  const key = new THREE.DirectionalLight(c(P.key), L.keyIntensity);
  key.position.set(-1.0, 0.6, 0.8);
  scene.add(key);
  const rimTop = new THREE.DirectionalLight(c(P.rim), L.rimTopIntensity);
  rimTop.position.set(0.25, 1.0, -0.35);
  scene.add(rimTop);
  const rimLeft = new THREE.DirectionalLight(c(P.rimLeft), L.rimLeftIntensity);
  rimLeft.position.set(-1.0, 0.5, 0.25); // grazing ~15-20 deg off the rack face: lips, rails, top edges
  scene.add(rimLeft);
  const rimSide = new THREE.DirectionalLight(c(P.rim), L.rimSideIntensity);
  rimSide.position.set(1.0, 0.25, -0.45);
  scene.add(rimSide);

  // textures
  const brushed = noiseTex(256, 0.5, 0.04, 0x0b5a);
  const powder = noiseTex(256, 0.0, 0.35, 0x0b5b);
  const perf = perfTex();
  const lens = lensTex();

  const U = RACK.unit;
  // the V2 row is wider than V1 (extra bays), so it runs on past the right edge of the frame and
  // never ends in view during the camera move
  const W = RACK.chassisWidth + LAYOUT.extraBays * RACK.bayPitch;
  const BAYS = RACK.bays + LAYOUT.extraBays;
  const pitch = RACK.bayPitch;

  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const mCharcoal = std({ color: c(P.charcoal), metalness: 0.85, roughness: 0.38, roughnessMap: brushed });
  const mBack = std({ color: c("#030406"), metalness: 0.3, roughness: 0.9 });
  const mHandle = std({ color: c(P.handle), metalness: 0.92, roughness: 0.3 });

  // ---- Sculta models: V2 drive tray and the 1U server front ----
  const materialFor = (part: GlbPart): THREE.Material | null => {
    switch (part.material) {
      case "head":
        planarUv(part.geometry, 0.0012, 0.0012);
        return std({ color: c(P.graphite), metalness: 0.6, roughness: 0.42, roughnessMap: powder, bumpMap: powder, bumpScale: 0.12 }); // fine metallic powder coat: soft sheen
      case "body":
        planarUv(part.geometry, 0.02, 0.08);
        return std({ color: c(P.brushed), metalness: 0.85, roughness: 0.3, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.25 });
      case "mesh":
        planarUv(part.geometry, 0.0032, 0.0032);
        return std({ color: c(P.mesh), map: perf, metalness: 0.85, roughness: 0.4, bumpMap: perf, bumpScale: 1.2 });
      case "cavity": return std({ color: c("#010102"), metalness: 0.0, roughness: 1.0 });
      case "grip": return std({ color: c(P.charcoal), metalness: 0.9, roughness: 0.3 });
      case "trim": return std({ color: c(P.trimDark), metalness: 0.95, roughness: 0.38 });
      case "strip": return std({ color: c("#050607"), metalness: 0.5, roughness: 0.5 });
      case "latch": return std({ color: c(P.latchDark), metalness: 0.85, roughness: 0.55 });
      case "foot": return std({ color: c(P.charcoal), metalness: 0.85, roughness: 0.35 });
      case "led_status":
      case "led_act":
      case "led_s":
        bboxUv(part.geometry);
        return new THREE.MeshBasicMaterial({ color: 0xffffff, map: lens });
      // 1U server front: dark charcoal panel, dark bay; the orange latch is removed
      case "panel":
        planarUv(part.geometry, 0.08, 0.08);
        return std({ color: c("#121417"), metalness: 0.8, roughness: 0.5, roughnessMap: brushed });
      case "bay": return std({ color: c("#0c0e11"), metalness: 0.5, roughness: 0.8 });
      case "rail": return std({ color: c(P.charcoal), metalness: 0.9, roughness: 0.28 });
      case "latch_tab":
      case "latch_server":
        return null;
      default: return std({ color: part.color, metalness: part.metallic, roughness: part.roughness });
    }
  };
  const instanceParts = (parts: GlbPart[], matrices: THREE.Matrix4[], skip: string[] = []) => {
    const byName: Record<string, THREE.InstancedMesh> = {};
    for (const part of parts) {
      if (skip.includes(part.material)) continue;
      const mat = materialFor(part);
      if (!mat) continue;
      const m = new THREE.InstancedMesh(part.geometry, mat, matrices.length);
      matrices.forEach((mt, i) => m.setMatrixAt(i, mt));
      m.instanceMatrix.needsUpdate = true;
      scene.add(m);
      byName[part.material] = m;
    }
    return byName;
  };

  let yAcc = 0;
  const chassisY: number[] = [];
  RACK.stack.forEach((s) => {
    chassisY.push(yAcc);
    yAcc += s.u * U;
  });
  const yOff = -(chassisY[RACK.mainIndex] + U);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const driveStacks = RACK.stack.map((s, i) => ({ ...s, y: chassisY[i] + yOff })).filter((s) => s.type === "drives");
  const caddyMatrices: THREE.Matrix4[] = [];
  const x0 = 0.008;
  driveStacks.forEach((s) => {
    const H = s.u * U;
    const y0 = s.y;
    const back = new THREE.Mesh(box, mBack);
    back.scale.set(W, H, 0.004);
    back.position.set(W / 2, y0 + H / 2, -0.012);
    scene.add(back);
    for (const yy of [y0 + 0.0018, y0 + H - 0.0018]) {
      const rail = new THREE.Mesh(box, mCharcoal);
      rail.scale.set(W, 0.0036, 0.014);
      rail.position.set(W / 2, yy, -0.0065);
      scene.add(rail);
    }
    for (let i = 0; i < BAYS; i++) caddyMatrices.push(new THREE.Matrix4().makeTranslation(x0 + (i + 0.5) * pitch, y0 + 0.0035, 0.0005));
    for (const side of [-1, 1]) {
      const ex = side < 0 ? -0.011 : W + 0.011;
      const ear = new THREE.Mesh(box, mCharcoal);
      ear.scale.set(0.02, H - 0.001, 0.004);
      ear.position.set(ex, y0 + H / 2, 0.0);
      scene.add(ear);
      if (side < 0) {
        // dark metal pull handle on the rack ear
        const path = new THREE.CurvePath<THREE.Vector3>();
        const zf = 0.024;
        const a = y0 + 0.012;
        const b = y0 + H - 0.012;
        const r = 0.008;
        path.add(new THREE.LineCurve3(new THREE.Vector3(ex, a, 0), new THREE.Vector3(ex, a, zf - r)));
        path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(ex, a, zf - r), new THREE.Vector3(ex, a, zf), new THREE.Vector3(ex, a + r, zf)));
        path.add(new THREE.LineCurve3(new THREE.Vector3(ex, a + r, zf), new THREE.Vector3(ex, b - r, zf)));
        path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(ex, b - r, zf), new THREE.Vector3(ex, b, zf), new THREE.Vector3(ex, b, zf - r)));
        path.add(new THREE.LineCurve3(new THREE.Vector3(ex, b, zf - r), new THREE.Vector3(ex, b, 0)));
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 64, 0.0046, 16, false), mHandle));
      }
    }
  });
  const caddy = instanceParts(parseGlb(caddyGlb), caddyMatrices);

  // ---- LEDs: a status LED and an activity LED on every drive, each with its own seeded pattern ----
  const leds: Led[] = [];
  const pickCol = (h: number, blue: number, amber: number) => c(h < amber ? P.ledAmber : h < amber + blue ? P.ledBlue : P.ledGreen);
  const addLeds = (mesh: THREE.InstancedMesh, n: number, salt: number, scale = 1) => {
    for (let i = 0; i < n; i++) {
      const k = salt * 10007 + i;
      leds.push({ mesh, idx: i, kind: "status", col: pickCol(hash01(k * 3 + 1), LEDS.statusBlue, LEDS.statusAmber), mode: 0, rate: 0, duty: 0, phase: 0, level: LEDS.statusIntensity * scale * (0.8 + 0.2 * hash01(k * 5 + 2)) });
    }
  };
  const addActivity = (mesh: THREE.InstancedMesh, n: number, salt: number, scale = 1) => {
    for (let i = 0; i < n; i++) {
      const k = salt * 10007 + i;
      const m = hash01(k * 7 + 3);
      leds.push({
        mesh,
        idx: i,
        kind: "activity",
        col: pickCol(hash01(k * 11 + 4), LEDS.activityBlue, LEDS.activityAmber),
        // 0 busy bursts, 1 regular blink, 2 mostly on with drop-outs, 3 idle (occasional blip)
        mode: m < 0.08 ? 4 : m < 0.38 ? 0 : m < 0.62 ? 1 : m < 0.82 ? 2 : 3,
        rate: 2.5 + 8.0 * hash01(k * 13 + 5), // changes per second (at most ~10: every LED state lasts 3+ frames)
        duty: 0.3 + 0.4 * hash01(k * 17 + 6),
        phase: hash01(k * 19 + 7),
        level: LEDS.activityIntensity * scale * (0.75 + 0.25 * hash01(k * 23 + 8)),
      });
    }
  };
  addLeds(caddy["led_status"], caddyMatrices.length, 1);
  addActivity(caddy["led_act"], caddyMatrices.length, 2);

  // 1U servers: no orange latch (removed); status LED kept
  const serverMatrices: THREE.Matrix4[] = [];
  RACK.stack.forEach((s, i) => {
    if (s.type !== "server") return;
    const y0 = chassisY[i] + yOff;
    const back = new THREE.Mesh(box, mBack);
    back.scale.set(W, U, 0.004);
    back.position.set(W / 2, y0 + U / 2, -0.012);
    scene.add(back);
    serverMatrices.push(new THREE.Matrix4().makeTranslation(0, y0, 0));
    serverMatrices.push(new THREE.Matrix4().makeTranslation(RACK.chassisWidth, y0, 0)); // the 1U front continues
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(box, mCharcoal);
      ear.scale.set(0.02, U - 0.001, 0.004);
      ear.position.set(side < 0 ? -0.011 : W + 0.011, y0 + U / 2, 0);
      scene.add(ear);
    }
  });
  const servers = instanceParts(parseGlb(server1uGlb), serverMatrices, ["latch", "latch_tab"]);
  addLeds(servers["led_s"], serverMatrices.length, 3);

  // ---- neat cable bundle along the top rail (between the main chassis and the 1U server) ----
  const topRailY = chassisY[RACK.mainIndex] + yOff + 2 * U; // top edge of the main 2U chassis
  const bundleY = topRailY + 0.0075;
  const bundleZ = 0.0175;
  const cr = CABLES.radius;
  const xa = L.cableStartX; // 01: runs on past both edges of the frame; 02: starts inside a cable manager
  const xb = W + 0.9;
  const nTies = Math.floor((xb - xa) / CABLES.tieSpacing);
  const mCable = std({ color: c(P.cable), metalness: 0.1, roughness: L.cableRoughness });
  const mCableAlt = std({ color: c(P.cableAlt), metalness: 0.1, roughness: L.cableRoughness });
  // hexagonal bundle cross-section: centre + ring of six
  const offs: [number, number][] = [[0, 0], ...Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3) * 2.05 * cr, Math.sin((k * Math.PI) / 3) * 2.05 * cr] as [number, number])];
  offs.slice(0, CABLES.count).forEach(([oy, oz], k) => {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 600; s++) {
      const x = xa + ((xb - xa) * s) / 600;
      // a slight sag between ties, a little twist so the bundle does not look extruded
      const u = ((x - xa) / CABLES.tieSpacing) % 1;
      const sag = 0.002 * Math.sin(Math.PI * u);
      const tw = 0.04 * Math.sin(x * 6 + k);
      pts.push(new THREE.Vector3(x, bundleY + oy * Math.cos(tw) - oz * Math.sin(tw) - sag, bundleZ + oz * Math.cos(tw) + oy * Math.sin(tw)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 1600, cr, 12, false), k === 2 || k === 5 ? mCableAlt : mCable));
  });
  const mTie = std({ color: c(P.tie), metalness: 0.2, roughness: 0.7 });
  for (let t = 0; t <= nTies; t++) {
    const x = xa + t * CABLES.tieSpacing;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(3.25 * cr, 0.45 * cr, 8, 24), mTie);
    tie.rotation.y = Math.PI / 2;
    tie.scale.set(1, 1, 1.6);
    tie.position.set(x, bundleY, bundleZ);
    scene.add(tie);
  }

  // ---- rack posts (charcoal) ----
  const postH = yAcc + 0.4;
  if (L.cableManager) {
    // vertical cable manager at the left post: the bundle drops into it instead of crossing the aisle
    const mgr = new THREE.Mesh(box, mCharcoal);
    mgr.scale.set(0.032, postH, 0.034);
    mgr.position.set(xa + 0.004, yOff + yAcc / 2, 0.016);
    scene.add(mgr);
  }
  // 02: matte near-black posts (the metallic charcoal read as a pale stripe under the crimson look)
  const mPost = L.matteBackground ? std({ color: c("#0e0f11"), metalness: 0.3, roughness: 0.8 }) : mCharcoal;
  for (const x of [-0.032, W + 0.032]) {
    const post = new THREE.Mesh(box, mPost);
    post.scale.set(0.018, postH, 0.03);
    post.position.set(x, yOff + yAcc / 2, -0.004);
    scene.add(post);
  }
  // cabinet frame beyond the right end + the next cabinet's side (neutral dark metal)
  const frame = new THREE.Mesh(box, mCharcoal);
  frame.scale.set(0.03, postH, 0.06);
  frame.position.set(W + 0.07, yOff + yAcc / 2, 0.01);
  scene.add(frame);

  // ---- second rack row: cabinets continuing to the left, in soft focus, with blinking LEDs ----
  const nb = NEIGHBOURS;
  const nbTrayMat = L.matteBackground
    ? std({ color: c("#0c0e11").multiplyScalar(L.neighbourAlbedo), metalness: 0.2, roughness: 0.85 }) // 02: matte, so it sits behind the hero rack
    : std({ color: c("#0c0e11").multiplyScalar(L.neighbourAlbedo), metalness: 0.7, roughness: 0.5, roughnessMap: brushed }); // darker than the hero trays
  const nbTrayGeo = new THREE.BoxGeometry(pitch * 0.9, 2 * U - 0.008, 0.012);
  const nbLedGeo = new THREE.BoxGeometry(0.002, 0.0012, 0.001);
  const trays: THREE.Matrix4[] = [];
  const ledS: THREE.Matrix4[] = [];
  const ledA: THREE.Matrix4[] = [];
  const mainY = chassisY[RACK.mainIndex] + yOff;
  const lefts = [
    ...Array.from({ length: nb.cabinets }, (_, k) => -0.075 - (k + 1) * (nb.width + 0.03)),
    ...Array.from({ length: nb.right }, (_, k) => W + 0.09 + k * (nb.width + 0.03)),
  ];
  for (const left of lefts) { // left edge of each neighbouring cabinet
    const xs = left + 0.04;
    for (const px of [left + 0.012, left + nb.width + 0.015]) {
      const post = new THREE.Mesh(box, mPost);
      post.scale.set(0.022, postH, 0.035);
      post.position.set(px, yOff + yAcc / 2, -0.004);
      scene.add(post);
    }
    for (let ch = 0; ch < nb.chassis; ch++) {
      const y0 = mainY + (ch - nb.chassis / 2) * 2 * U;
      const back = new THREE.Mesh(box, mBack);
      back.scale.set(nb.width - 0.05, 2 * U, 0.004);
      back.position.set(xs + (nb.width - 0.05) / 2, y0 + U, -0.012);
      scene.add(back);
      const rail = new THREE.Mesh(box, mCharcoal);
      rail.scale.set(nb.width - 0.05, 0.003, 0.012);
      rail.position.set(xs + (nb.width - 0.05) / 2, y0 + 2 * U - 0.0015, -0.005);
      scene.add(rail);
      for (let i = 0; i < RACK.bays; i++) {
        const x = xs + (i + 0.5) * pitch;
        trays.push(new THREE.Matrix4().makeTranslation(x, y0 + U, 0.002));
        ledS.push(new THREE.Matrix4().makeTranslation(x - 0.006, y0 + 2 * U - 0.007, 0.0085));
        ledA.push(new THREE.Matrix4().makeTranslation(x - 0.0025, y0 + 2 * U - 0.007, 0.0085));
      }
    }
  }
  const nbTrays = new THREE.InstancedMesh(nbTrayGeo, nbTrayMat, trays.length);
  trays.forEach((m, i) => nbTrays.setMatrixAt(i, m));
  scene.add(nbTrays);
  const nbS = new THREE.InstancedMesh(nbLedGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), ledS.length);
  ledS.forEach((m, i) => nbS.setMatrixAt(i, m));
  scene.add(nbS);
  const nbA = new THREE.InstancedMesh(nbLedGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), ledA.length);
  ledA.forEach((m, i) => nbA.setMatrixAt(i, m));
  scene.add(nbA);
  const nbScale = LEDS.neighbourIntensity / LEDS.activityIntensity;
  addLeds(nbS, ledS.length, 4, nbScale);
  addActivity(nbA, ledA.length, 5, nbScale);

  // ---- light haze in depth: soft cool sprites, very faint ----
  const dot = softDot();
  for (const [x, y, z, s] of [[-0.35, 0.05, 0.12, 0.7], [-0.9, -0.05, 0.1, 1.1], [0.2, 0.12, 0.08, 0.5], [-0.15, -0.14, 0.1, 0.6]] as const) {
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c(P.rim).multiplyScalar(L.hazeStrength), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
    h.scale.set(s, s * 0.7, 1);
    h.position.set(x, y, z);
    scene.add(h);
  }
  // fine dust catching the rim light (fixed seeded positions, slow frame-driven drift)
  const rng = mulberry32(0x5eed02);
  const dustN = 220;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustN * 3);
  const dustBase = Array.from({ length: dustN }, () => [rng() * 0.9 - 0.25, rng() * 0.4 - 0.2, rng() * 0.16 + 0.01, rng()]);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: c(P.rim).multiplyScalar(0.35), size: 0.0006, sizeAttenuation: true, transparent: true, opacity: 0.45, depthWrite: false })));

  const vFrom = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
  const P0 = vFrom(CAMERA.from.pos);
  const P1 = vFrom(CAMERA.to.pos);
  const T0 = vFrom(CAMERA.from.target);
  const T1 = vFrom(CAMERA.to.target);
  const look = { ...L.post, dof: { ...L.post.dof } };
  const tmp = new THREE.Color();
  const meshes = new Set(leds.map((l) => l.mesh));

  const ledOn = (l: Led, tSec: number) => {
    if (l.kind === "status") return 1;
    const k = l.idx * 131 + l.rate * 17;
    switch (l.mode) {
      case 0: {
        // bursts: a few hundred ms of fast 2-6 Hz flicker, then quiet
        const win = Math.floor(tSec * 1.2 + l.phase * 7);
        if (hash01(k + win * 13) < 0.5) return 0;
        const f = 2 + 4 * l.duty;
        return (tSec * f + l.phase) % 1 < 0.5 ? 1 : 0;
      }
      case 1: return (tSec * (0.5 + 0.5 * l.phase) + l.phase) % 1 < l.duty ? 1 : 0; // slow 0.5-1 Hz blink
      case 2: return hash01(k * 3 + Math.floor(tSec * l.rate + l.phase * 30)) < 0.45 ? 1 : 0; // random busy
      case 4: return hash01(k * 7 + Math.floor(tSec * 15)) < 0.55 ? 1 : 0; // fast busy (state every 2 frames)
      default: return (tSec / (2 + 3 * l.phase) + l.phase) % 1 < 0.08 ? 1 : 0; // idle blip
    }
  };

  const update = (frame: number) => {
    const t = frame / (DURATION_IN_FRAMES - 1);
    camera.position.lerpVectors(P0, P1, t);
    const tgt = new THREE.Vector3().lerpVectors(T0, T1, t);
    camera.lookAt(tgt);
    look.dof.focusDistance = camera.position.distanceTo(tgt) * 0.97;
    const tSec = frame / FPS;
    for (const l of leds) {
      const on = ledOn(l, tSec);
      l.mesh.setColorAt(l.idx, tmp.copy(l.col).multiplyScalar(on ? l.level * L.ledScale : LEDS.offLevel));
    }
    for (const m of meshes) m.instanceColor!.needsUpdate = true;
    for (let i = 0; i < dustN; i++) {
      const d = dustBase[i];
      dustPos[i * 3] = d[0] + 0.004 * Math.sin(frame * 0.02 + d[3] * 6.28);
      dustPos[i * 3 + 1] = d[1] + frame * 0.00003 * (0.5 + d[3]);
      dustPos[i * 3 + 2] = d[2];
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  return { scene, camera, look, update: (f) => update(f) };
};
